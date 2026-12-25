import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gameManifestSchema, type DuelState, type ResultReport } from '../src/index.js';
import { createDuels, signSession } from '../src/server/index.js';

const four = (s: string) => ({ es: s, en: s, de: s, pt: s });
const manifest = gameManifestSchema.parse({
  id: 'prueba', version: '1.0.0', name: four('Prueba'), description: four('x'), icon: '🎯', players: { min: 1, max: 2 },
  modes: ['quick', 'create', 'join', 'solo'], ranking: { type: 'highscore' }, matchmaking: { waitMinutes: 1, bots: true },
});
type Room = Exclude<DuelState, { phase: 'search' }>;

describe('Duelos (createDuels)', () => {
  let reports: Omit<ResultReport, 'gameId'>[];
  let duels: ReturnType<typeof build>;
  const build = () =>
    createDuels<{ n: number }>({
      manifest,
      sessionSecret: 's',
      portal: { reportResult: async (r) => (reports.push(r), true) },
      create: (o) => ({ n: typeof o === 'number' ? o : 7 }),
      info: (c) => c.n,
      bot: () => ({ steps: [{ at: 1_000, score: 10 }, { at: 60_000, score: 50 }], detail: 'bot' }),
      maxMs: 120_000,
    });
  const token = (id: string) => signSession({ playerId: id, alias: id, avatar: '🙂', guest: false, lang: 'es', brand: 'mchan', voyageId: null, exp: Date.now() + 9e6 }, 's');
  const act = (body: Record<string, unknown>) => duels.handle(body) as { status: number; body: { key: string; state: Room; error?: string } };
  const look = (key: string) => act({ action: 'state', key }).body.state;
  const pair = (options?: unknown) => {
    const a = act({ action: 'create', token: token('ana'), options }).body;
    const b = act({ action: 'join', token: token('beto'), code: a.state.code.toLowerCase() }).body;
    return [a.key, b.key] as const;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    reports = [];
    duels = build();
  });
  afterEach(() => {
    duels.stop();
    vi.useRealTimers();
  });

  it('sala privada: mismo reto, marcador en vivo, ganador y un solo resultado al portal', () => {
    const [a, b] = pair(3);
    expect(duels.begin(a)).toBeNull();
    act({ action: 'start', key: b });
    expect(look(a).phase).toBe('lobby');
    act({ action: 'start', key: a });
    const ra = duels.begin(a)!;
    const rb = duels.begin(b)!;
    expect(ra.challenge).toBe(rb.challenge);
    expect(ra.challenge.n).toBe(3);
    ra.progress(20);
    expect(look(b).players.find((p) => p.id === 'ana')!.score).toBe(20);
    ra.finish({ score: 40, achievements: ['x'] });
    expect(look(a).phase).toBe('playing');
    expect(look(b).players[0]!.position).toBeUndefined();
    rb.finish({ score: 90, detail: 'd' });
    ra.finish({ score: 999 });
    const end = look(a);
    expect(end.phase).toBe('done');
    expect(end.players.map((p) => [p.id, p.position, p.score])).toEqual([['ana', 2, 40], ['beto', 1, 90]]);
    expect(reports).toHaveLength(1);
    expect(reports[0]).toMatchObject({ mode: 'create', players: [{ playerId: 'ana', position: 2, score: 40, isBot: false, achievements: ['x'] }, { playerId: 'beto', position: 1 }] });
  });

  it('empate: los dos primeros; la revancha necesita a los dos', () => {
    const [a, b] = pair();
    act({ action: 'start', key: a });
    for (const k of [a, b]) duels.begin(k)!.finish({ score: 5 });
    expect(look(a).players.map((p) => p.position)).toEqual([1, 1]);
    act({ action: 'rematch', key: a });
    expect(look(b)).toMatchObject({ phase: 'done', canRematch: true });
    act({ action: 'rematch', key: b });
    expect(look(a)).toMatchObject({ phase: 'playing', round: 2 });
    expect(look(a).players.every((p) => p.score === 0 && !p.done)).toBe(true);
  });

  it('quien abandona pierde aunque lleve más puntos y ya no hay revancha', () => {
    const [a, b] = pair();
    act({ action: 'start', key: a });
    duels.begin(a)!.progress(500);
    act({ action: 'leave', key: a });
    duels.begin(b)!.finish({ score: 1 });
    const end = look(b);
    expect(end.players.find((p) => p.id === 'beto')!.position).toBe(1);
    expect(end.players.find((p) => p.id === 'ana')).toMatchObject({ position: 2, left: true });
    expect(end.canRematch).toBe(false);
  });

  it('un móvil que deja de dar señales se da por ido', () => {
    const [a, b] = pair();
    act({ action: 'start', key: a });
    for (let i = 0; i < 25; i++) {
      vi.advanceTimersByTime(1_000);
      look(b);
    }
    expect(act({ action: 'state', key: a }).status).toBe(404);
    duels.begin(b)!.finish({ score: 0 });
    expect(look(b).players.find((p) => p.id === 'beto')!.position).toBe(1);
  });

  it('contra la máquina: empieza ya, el bot avanza y no hace esperar', () => {
    const { key, state } = act({ action: 'bots', token: token('ana') }).body;
    expect(state.phase).toBe('playing');
    const run = duels.begin(key)!;
    vi.advanceTimersByTime(2_000);
    expect(look(key).players[1]).toMatchObject({ isBot: true, score: 10, done: false });
    run.finish({ score: 30 });
    expect(look(key)).toMatchObject({ phase: 'done', canRematch: true });
    expect(look(key).players[1]).toMatchObject({ score: 50, position: 1, detail: 'bot' });
    expect(reports[0]).toMatchObject({ mode: 'solo', players: [{ isBot: false }, { isBot: true }] });
    act({ action: 'rematch', key });
    expect(look(key).round).toBe(2);
  });

  it('partida rápida: junta a dos y, si no viene nadie, avisa y deja seguir buscando', () => {
    const a = act({ action: 'quick', token: token('ana') }).body;
    expect(a.state).toMatchObject({ phase: 'search', waiting: 1, timedOut: false });
    for (let i = 0; i < 61; i++) {
      vi.advanceTimersByTime(1_000);
      look(a.key);
    }
    expect(look(a.key)).toMatchObject({ phase: 'search', timedOut: true });
    act({ action: 'retry', key: a.key });
    act({ action: 'quick', token: token('beto') });
    expect(look(a.key)).toMatchObject({ phase: 'playing', mode: 'quick' });
  });

  it('sin sesión se juega con un id propio y no puntúa; un tercero no cabe', () => {
    const a = act({ action: 'create', guest: { id: 'ana', alias: 'Ana' } }).body;
    expect(a.state.me).toMatch(/^guest-/);
    const b = act({ action: 'join', code: a.state.code }).body;
    expect(act({ action: 'join', code: a.state.code })).toMatchObject({ status: 409 });
    expect(act({ action: 'join', code: 'NADA' })).toMatchObject({ status: 404 });
    act({ action: 'start', key: a.key });
    for (const k of [a.key, b.key]) duels.begin(k)!.finish({ score: 5 });
    expect(look(a.key).phase).toBe('done');
    expect(reports).toHaveLength(0);
  });

  it('pasado el tope, cada uno se queda con lo que lleve', () => {
    const [a, b] = pair();
    act({ action: 'start', key: a });
    duels.begin(a)!.progress(8);
    for (let i = 0; i < 122; i++) {
      vi.advanceTimersByTime(1_000);
      look(a), look(b);
    }
    expect(look(a)).toMatchObject({ phase: 'done' });
    expect(look(a).players[0]).toMatchObject({ score: 8, position: 1 });
  });
});
