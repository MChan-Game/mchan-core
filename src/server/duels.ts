import { randomBytes, randomUUID } from 'node:crypto';
import type { DuelPlayer, DuelState, GameManifest, GameMode, ResultReport } from '../contract/index.js';
import { defaultFilter } from '../filter/index.js';
import { createMatchmaker, matchmakingOptions } from './matchmaker.js';
import { verifySession } from './index.js';

/**
 * Duelos: dos jugadores reciben el mismo reto a la vez, cada uno en su móvil, y gana el que más puntos saca.
 * Para juegos que ya arbitran una partida individual. Aquí van las salas, «Busca Rivales», los bots, la revancha
 * y el envío al portal; el juego solo dice cuál es el reto y cuántos puntos lleva cada uno.
 */

/** Un paso del bot: a los `at` ms de empezar lleva `score` puntos. El último es su final */
export interface BotPlan {
  steps: { at: number; score: number }[];
  detail?: unknown;
}

export interface DuelsOptions<C> {
  manifest: GameManifest;
  /** Secreto de las sesiones del portal; sin él todos juegan como invitados y nada puntúa */
  sessionSecret?: string;
  portal?: { reportResult(r: Omit<ResultReport, 'gameId'>): Promise<boolean> } | null;
  /** El reto, el mismo para los dos. `options`: lo elegido en la sala (sin validar) o undefined en la partida rápida */
  create(options: unknown): C;
  /** Lo que puede ver el navegador del reto (modo, escena…) */
  info(challenge: C): unknown;
  /** Cómo juega la máquina este reto */
  bot(challenge: C): BotPlan;
  /** Tope de una ronda: quien no haya acabado se queda con lo que lleve */
  maxMs: number;
  now?(): number;
}

/** Final de un jugador */
export interface DuelFinish {
  score: number;
  achievements?: string[];
  /** Dato del juego para enseñar en los resultados */
  detail?: unknown;
}

/** Partida de un jugador dentro del duelo: el juego la guarda con la suya */
export interface DuelRun<C> {
  challenge: C;
  progress(score: number): void;
  finish(r: DuelFinish): void;
}

interface Who {
  id: string;
  alias: string;
  avatar: string;
  voyageId: string | null;
  /** ¿Sesión firmada del portal? Solo esos cuentan para el ranking */
  verified: boolean;
}
interface Seat extends Who {
  key: string;
  seenAt: number;
  search: { until: number; timedOut: boolean } | null;
  room: Room<unknown> | null;
}
interface Member {
  seat: Seat | null;
  id: string;
  alias: string;
  avatar: string;
  score: number;
  done: boolean;
  /** Se fue o perdió la conexión a mitad: pierde el duelo */
  left: boolean;
  achievements: string[];
  detail: unknown;
  again: boolean;
  begunAt: number;
  run: number;
  plan: BotPlan | null;
}
interface Room<C> {
  code: string;
  mode: GameMode;
  host: string;
  members: Member[];
  options: unknown;
  phase: 'lobby' | 'playing' | 'done';
  round: number;
  challenge: C | null;
  matchId: string;
  startedAt: number;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Sin noticias del móvil durante este tiempo, se da por ido */
const GONE_MS = 20_000;
/** Margen para volver a pedir el mismo reto (un doble clic, una recarga del componente) */
const REBEGIN_MS = 3_000;
const BOTS: [string, string][] = [
  ['Inti', '🤖'],
  ['Nube', '👾'],
  ['Teno', '🦾'],
  ['Guaya', '🛸'],
];

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

export function createDuels<C>(opts: DuelsOptions<C>) {
  const now = opts.now ?? Date.now;
  const seats = new Map<string, Seat>();
  const rooms = new Map<string, Room<C>>();
  const roomOf = (s: Seat) => s.room as Room<C> | null;

  const member = (seat: Seat): Member => ({
    seat, id: seat.id, alias: seat.alias, avatar: seat.avatar, score: 0, done: false, left: false, achievements: [], detail: null, again: false, begunAt: 0, run: 0, plan: null,
  });
  const newRoom = (mode: GameMode, host: string, options?: unknown): Room<C> => {
    let code: string;
    do code = Array.from(randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join('');
    while (rooms.has(code));
    // El reto se crea ya para enseñar los ajustes; al empezar se cambia por uno nuevo
    const room: Room<C> = { code, mode, host, members: [], options, phase: 'lobby', round: 0, challenge: opts.create(options), matchId: '', startedAt: 0 };
    rooms.set(code, room);
    return room;
  };
  const sit = (room: Room<C>, seat: Seat) => {
    room.members.push(member(seat));
    seat.room = room as Room<unknown>;
    seat.search = null;
  };
  const start = (room: Room<C>) => {
    room.challenge = opts.create(room.options);
    room.round += 1;
    room.phase = 'playing';
    room.matchId = randomUUID();
    room.startedAt = now();
    for (const m of room.members) Object.assign(m, { score: 0, done: false, left: false, achievements: [], detail: null, again: false, begunAt: 0, plan: m.seat ? null : opts.bot(room.challenge), run: m.run + 1 });
  };

  const mm = createMatchmaker<{ id: string; seat: Seat }>({
    ...matchmakingOptions(opts.manifest),
    min: 2,
    max: 2,
    onMatch(players) {
      const room = newRoom('quick', players[0]!.seat.id);
      for (const p of players) sit(room, p.seat);
      start(room);
    },
    onTimeout: ({ seat }) => void (seat.search && (seat.search.timedOut = true)),
  });
  const search = (seat: Seat) => {
    seat.search = { until: 0, timedOut: false };
    const st = mm.join({ id: seat.key, seat });
    if (seat.search) seat.search.until = st.until ?? 0;
  };

  /** Puestos: más puntos, mejor; quien abandona va detrás. Con los mismos puntos, empate */
  const positions = (room: Room<C>) => {
    const better = (a: Member, b: Member) => (a.left !== b.left ? b.left : a.score > b.score);
    return new Map(room.members.map((m) => [m, 1 + room.members.filter((o) => better(o, m)).length]));
  };

  const close = (room: Room<C>) => {
    room.phase = 'done';
    const pos = positions(room);
    const counted = room.members.filter((m) => m.seat?.verified);
    if (!opts.portal || !counted.length) return;
    void opts.portal
      .reportResult({
        matchId: room.matchId,
        mode: room.mode,
        endedAt: now(),
        voyageId: counted[0]!.seat!.voyageId,
        players: room.members.map((m) => ({ playerId: m.id, position: pos.get(m)!, score: m.score, isBot: !m.seat?.verified, achievements: m.seat?.verified ? m.achievements : [] })),
      })
      .then((ok) => ok || console.warn(`El portal no aceptó el resultado de ${room.matchId}`));
  };
  const review = (room: Room<C>) => {
    if (room.phase !== 'playing') return;
    const t = now() - room.startedAt;
    for (const m of room.members) {
      if (m.done || !m.plan) continue;
      // Cuando ya han acabado las personas no se espera a la máquina
      const rush = room.members.every((o) => o.done || o.plan);
      const past = m.plan.steps.filter((s) => rush || s.at <= t);
      m.score = past.at(-1)?.score ?? 0;
      if (past.length === m.plan.steps.length) {
        m.done = true;
        m.detail = m.plan.detail ?? null;
      }
    }
    if (t > opts.maxMs) for (const m of room.members) m.done = true;
    if (room.members.every((m) => m.done)) close(room);
  };

  const leave = (seat: Seat) => {
    mm.leave(seat.key);
    seats.delete(seat.key);
    const room = roomOf(seat);
    seat.room = null;
    if (!room) return;
    const me = room.members.find((m) => m.seat === seat)!;
    if (room.phase === 'lobby') room.members = room.members.filter((m) => m !== me);
    else {
      if (!me.done) me.done = me.left = true;
      me.again = false;
      me.run += 1;
      review(room);
    }
    const rest = room.members.filter((m) => m.seat && seats.has(m.seat.key));
    if (!rest.length) rooms.delete(room.code);
    else if (!rest.some((m) => m.id === room.host)) room.host = rest[0]!.id;
  };

  const timer = setInterval(() => {
    const old = now() - GONE_MS;
    for (const s of [...seats.values()]) if (s.seenAt < old) leave(s);
    for (const r of rooms.values()) review(r);
  }, 1_000);
  timer.unref?.();

  const identify = (body: Record<string, unknown>): Who => {
    const token = str(body.token, 4096);
    const s = token && opts.sessionSecret ? verifySession(token, opts.sessionSecret) : null;
    if (s) return { id: s.playerId, alias: s.alias, avatar: s.avatar, voyageId: s.voyageId, verified: true };
    // Sin sesión se juega igual, pero con un id propio: nadie puede hacerse pasar por otro
    const g = (body.guest ?? {}) as Record<string, unknown>;
    const alias = str(g.alias, 20).trim();
    return { id: `guest-${randomUUID()}`, alias: alias && defaultFilter.isClean(alias) ? alias : 'Invitado', avatar: str(g.avatar, 64) || '🙂', voyageId: null, verified: false };
  };
  const enter = (body: Record<string, unknown>): Seat => {
    const who = identify(body);
    // La misma persona en otra pestaña: se queda con la última
    if (who.verified) for (const s of [...seats.values()]) if (s.id === who.id) leave(s);
    const seat: Seat = { ...who, key: randomBytes(16).toString('hex'), seenAt: now(), search: null, room: null };
    seats.set(seat.key, seat);
    return seat;
  };

  const state = (seat: Seat): DuelState => {
    const room = roomOf(seat);
    if (!room) {
      const st = mm.status('default');
      const left = (at: number | null | undefined) => (at ? Math.max(0, at - Date.now()) : null);
      return { phase: 'search', waiting: st.waiting, startsIn: left(st.startsAt), left: left(seat.search?.until), timedOut: !!seat.search?.timedOut };
    }
    review(room);
    const pos = positions(room);
    const done = room.phase === 'done';
    return {
      phase: room.phase,
      code: room.code,
      mode: room.mode,
      me: seat.id,
      host: room.host,
      round: room.round,
      info: opts.info(room.challenge!),
      players: room.members.map(
        (m): DuelPlayer => ({
          id: m.id, alias: m.alias, avatar: m.avatar, isBot: !m.seat, online: !m.seat || (seats.has(m.seat.key) && now() - m.seat.seenAt < 5_000),
          score: m.score, done: m.done, left: m.left, again: m.again,
          ...(done ? { position: pos.get(m)!, detail: m.detail, achievements: m.achievements } : {}),
        }),
      ),
      canRematch: done && room.members.length === 2 && room.members.every((m) => !m.seat || seats.has(m.seat.key)),
    };
  };

  return {
    /** POST /api/duel: todas las acciones del navegador en una sola ruta */
    handle(body: Record<string, unknown>): { status: number; body: unknown } {
      const ok = (seat: Seat) => ({ status: 200, body: { key: seat.key, state: state(seat) } });
      const fail = (status: number, error: string) => ({ status, body: { error } });
      const { action } = body;
      if (action === 'quick') {
        const seat = enter(body);
        search(seat);
        return ok(seat);
      }
      if (action === 'create' || action === 'bots') {
        const seat = enter(body);
        const room = newRoom(action === 'bots' ? 'solo' : 'create', seat.id, body.options);
        sit(room, seat);
        if (action === 'bots') {
          const [alias, avatar] = BOTS[Math.floor(Math.random() * BOTS.length)]!;
          room.members.push({ ...member(seat), seat: null, id: `bot-${room.code}`, alias, avatar });
          start(room);
        }
        return ok(seat);
      }
      if (action === 'join') {
        const room = rooms.get(str(body.code, 12).toUpperCase());
        if (!room) return fail(404, 'room');
        const seat = enter(body);
        // Al entrar se cierra su sitio anterior, y con él quizá la sala
        if (!rooms.has(room.code) || room.phase !== 'lobby' || room.members.length >= 2) {
          leave(seat);
          return fail(409, 'full');
        }
        sit(room, seat);
        return ok(seat);
      }

      const seat = seats.get(str(body.key, 64));
      if (!seat) return fail(404, 'gone');
      seat.seenAt = now();
      const room = roomOf(seat);
      const me = room?.members.find((m) => m.seat === seat);
      if (action === 'leave') {
        leave(seat);
        return { status: 200, body: {} };
      }
      if (action === 'retry' && !room) search(seat);
      if (action === 'start' && room?.phase === 'lobby' && room.host === seat.id && room.members.length === 2) start(room);
      if (action === 'options' && room?.phase === 'lobby' && room.host === seat.id) {
        room.options = body.options;
        room.challenge = opts.create(room.options);
      }
      if (action === 'rematch' && room?.phase === 'done' && me) {
        me.again = true;
        const all = room.members.length === 2 && room.members.every((m) => !m.seat || (m.again && seats.has(m.seat.key)));
        if (all) start(room);
      }
      return ok(seat);
    },

    /** El juego abre la partida de un jugador del duelo. null si no toca jugar o ya la abrió */
    begin(key: unknown): DuelRun<C> | null {
      const seat = seats.get(str(key, 64));
      const room = seat && roomOf(seat);
      const me = room?.members.find((m) => m.seat === seat);
      if (!room || !me || room.phase !== 'playing' || me.done || (me.begunAt && now() - me.begunAt > REBEGIN_MS)) return null;
      me.begunAt ||= now();
      const run = ++me.run;
      const live = () => me.run === run && !me.done && room.phase === 'playing';
      return {
        challenge: room.challenge!,
        progress: (score) => void (live() && (me.score = score)),
        finish(r) {
          if (!live()) return;
          Object.assign(me, { score: r.score, achievements: r.achievements ?? [], detail: r.detail ?? null, done: true });
          review(room);
        },
      };
    },
    /** Para los tests y al cerrar el servidor */
    stop() {
      clearInterval(timer);
      mm.clear();
    },
  };
}

export type Duels<C> = ReturnType<typeof createDuels<C>>;
