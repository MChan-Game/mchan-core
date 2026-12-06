import type { GameManifest } from '../contract/index.js';

/**
 * «Busca Rivales»: junta a los jugadores que pulsan el botón y arranca la partida sola.
 * Cada barco tiene su propio servidor en su red interna, así que todos los de una cola
 * están en el mismo barco. `key` separa colas dentro del juego (p. ej. variantes).
 */

export interface SearchStatus {
  /** Jugadores buscando en esta cola */
  waiting: number;
  min: number;
  max: number;
  /** Cuándo arranca la partida (ms) si ya hay mínimo; null si faltan jugadores */
  startsAt: number | null;
  /** Hasta cuándo sigue buscando este jugador (ms) */
  until?: number;
}

export interface MatchmakerOptions<P extends { id: string }> {
  min: number;
  max: number;
  /** Tiempo máximo buscando antes de avisar al jugador (ms) */
  waitMs: number;
  /** Con el mínimo alcanzado, espera esto por si llegan más (ms) */
  gatherMs?: number;
  /** Partida formada: crea la sala con estos jugadores */
  onMatch(players: P[], key: string): void;
  /** Se acabó la espera sin rivales: ofrécele jugar con bots o seguir buscando */
  onTimeout(player: P, key: string): void;
  /** Cambió la cola: avisa a los que esperan */
  onUpdate?(key: string, status: SearchStatus, players: P[]): void;
}

type Timer = ReturnType<typeof setTimeout>;
interface Entry<P> {
  player: P;
  until: number;
  timer: Timer;
}
interface Queue<P> {
  entries: Entry<P>[];
  startsAt: number | null;
  gather?: Timer;
}

export function createMatchmaker<P extends { id: string }>(opts: MatchmakerOptions<P>) {
  const gatherMs = opts.gatherMs ?? 10_000;
  const queues = new Map<string, Queue<P>>();
  const where = new Map<string, string>();

  const queue = (key: string) => {
    let q = queues.get(key);
    if (!q) queues.set(key, (q = { entries: [], startsAt: null }));
    return q;
  };
  const status = (key: string): SearchStatus => {
    const q = queues.get(key);
    return { waiting: q?.entries.length ?? 0, min: opts.min, max: opts.max, startsAt: q?.startsAt ?? null };
  };
  const notify = (key: string) => {
    const q = queues.get(key);
    if (q) opts.onUpdate?.(key, status(key), q.entries.map((e) => e.player));
  };
  const stopGather = (q: Queue<P>) => {
    if (q.gather) clearTimeout(q.gather);
    q.gather = undefined;
    q.startsAt = null;
  };
  const drop = (id: string) => {
    const key = where.get(id);
    if (key === undefined) return null;
    where.delete(id);
    const q = queues.get(key)!;
    const i = q.entries.findIndex((e) => e.player.id === id);
    const [e] = q.entries.splice(i, 1);
    clearTimeout(e!.timer);
    if (q.entries.length < opts.min) stopGather(q);
    if (q.entries.length === 0) {
      stopGather(q);
      queues.delete(key);
    }
    return { key, entry: e! };
  };
  const launch = (key: string) => {
    const q = queues.get(key);
    if (!q) return;
    stopGather(q);
    while (q.entries.length >= opts.min) {
      const group = q.entries.slice(0, opts.max).map((e) => e.player);
      for (const p of group) drop(p.id);
      opts.onMatch(group, key);
    }
    if (queues.has(key)) review(key);
    else notify(key);
  };
  /** Decide si arrancar ya, programar el arranque o seguir esperando */
  const review = (key: string) => {
    const q = queues.get(key);
    if (!q) return;
    if (q.entries.length >= opts.max) return launch(key);
    if (q.entries.length >= opts.min && !q.gather) {
      if (gatherMs <= 0) return launch(key);
      q.startsAt = Date.now() + gatherMs;
      q.gather = setTimeout(() => launch(key), gatherMs);
    }
    notify(key);
  };

  return {
    /** Entra en la cola (si ya estaba, vuelve a empezar la espera) */
    join(player: P, key = 'default'): SearchStatus {
      drop(player.id);
      const until = Date.now() + opts.waitMs;
      const timer = setTimeout(() => {
        const gone = drop(player.id);
        if (!gone) return;
        opts.onTimeout(player, gone.key);
        notify(gone.key);
      }, opts.waitMs);
      queue(key).entries.push({ player, until, timer });
      where.set(player.id, key);
      review(key);
      return { ...status(key), until };
    },
    /** Sale de la cola (cancelar o desconexión). true si estaba */
    leave(id: string): boolean {
      const gone = drop(id);
      if (gone) notify(gone.key);
      return !!gone;
    },
    status,
    isSearching: (id: string) => where.has(id),
    /** Vacía todas las colas (al cerrar el servidor) */
    clear() {
      for (const id of [...where.keys()]) drop(id);
    },
  };
}

export type Matchmaker<P extends { id: string }> = ReturnType<typeof createMatchmaker<P>>;

/** Opciones del emparejador sacadas del game.json */
export function matchmakingOptions(manifest: GameManifest) {
  const m = manifest.matchmaking;
  return {
    min: Math.max(2, manifest.players.min),
    max: manifest.players.max,
    waitMs: Math.round(m.waitMinutes * 60_000),
    gatherMs: Math.round(m.gatherSeconds * 1000),
    bots: m.bots,
  };
}
