import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gameManifestSchema } from '../src/index.js';
import { createMatchmaker, matchmakingOptions } from '../src/server/index.js';

type P = { id: string };
const p = (id: string): P => ({ id });

function setup(min = 2, max = 4, gatherMs = 10_000) {
  const matches: string[][] = [];
  const timeouts: string[] = [];
  const mm = createMatchmaker<P>({
    min,
    max,
    waitMs: 180_000,
    gatherMs,
    onMatch: (ps) => matches.push(ps.map((x) => x.id)),
    onTimeout: (x) => timeouts.push(x.id),
  });
  return { mm, matches, timeouts };
}

describe('Busca Rivales (createMatchmaker)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('con menos del mínimo sigue esperando', () => {
    const { mm, matches } = setup();
    const s = mm.join(p('a'));
    expect(s).toMatchObject({ waiting: 1, startsAt: null });
    vi.advanceTimersByTime(60_000);
    expect(matches).toEqual([]);
  });

  it('al llegar al mínimo arranca tras el margen, con los que hayan llegado', () => {
    const { mm, matches } = setup();
    mm.join(p('a'));
    expect(mm.join(p('b')).startsAt).not.toBeNull();
    vi.advanceTimersByTime(5_000);
    mm.join(p('c'));
    vi.advanceTimersByTime(5_000);
    expect(matches).toEqual([['a', 'b', 'c']]);
    expect(mm.status('default').waiting).toBe(0);
  });

  it('con el máximo arranca al momento', () => {
    const { mm, matches } = setup(2, 3);
    ['a', 'b', 'c'].forEach((id) => mm.join(p(id)));
    expect(matches).toEqual([['a', 'b', 'c']]);
  });

  it('si alguien cancela y baja del mínimo, se para la cuenta atrás', () => {
    const { mm, matches } = setup();
    mm.join(p('a'));
    mm.join(p('b'));
    expect(mm.leave('b')).toBe(true);
    expect(mm.status('default').startsAt).toBeNull();
    vi.advanceTimersByTime(20_000);
    expect(matches).toEqual([]);
  });

  it('al agotar la espera avisa al jugador y lo saca de la cola', () => {
    const { mm, timeouts } = setup();
    mm.join(p('a'));
    vi.advanceTimersByTime(180_000);
    expect(timeouts).toEqual(['a']);
    expect(mm.isSearching('a')).toBe(false);
  });

  it('volver a buscar no duplica al jugador y las colas no se mezclan', () => {
    const { mm, matches } = setup();
    mm.join(p('a'));
    mm.join(p('a'));
    expect(mm.status('default').waiting).toBe(1);
    mm.join(p('b'), 'blitz');
    vi.advanceTimersByTime(20_000);
    expect(matches).toEqual([]);
  });

  it('las opciones salen del game.json', () => {
    const m = gameManifestSchema.parse({
      id: 'demo',
      version: '0.1.0',
      name: { es: 'D', en: 'D', de: 'D', pt: 'D' },
      description: { es: 'd', en: 'd', de: 'd', pt: 'd' },
      icon: '🎲',
      players: { min: 2, max: 6 },
      modes: ['quick'],
      ranking: { type: 'wins' },
      matchmaking: { waitMinutes: 5, bots: true },
    });
    expect(matchmakingOptions(m)).toEqual({ min: 2, max: 6, waitMs: 300_000, gatherMs: 10_000, bots: true });
  });
});
