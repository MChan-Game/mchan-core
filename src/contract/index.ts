import { z } from 'zod';
import { LANGS, type Lang } from '../i18n/langs.js';

/** Texto en los cuatro idiomas base */
const localized = z.object(Object.fromEntries(LANGS.map((l) => [l, z.string().min(1)])) as Record<(typeof LANGS)[number], z.ZodString>);

export const RANKING_TYPES = ['elo', 'highscore', 'wins', 'time'] as const;
export type RankingType = (typeof RANKING_TYPES)[number];

/**
 * Meta de un logro acumulado: lo desbloquea el portal cuando el jugador llega a `count`
 * en ese juego (partidas jugadas, ganadas o puntos sumados), sin que el juego haga nada.
 */
export const ACHIEVEMENT_STATS = ['matches', 'wins', 'points'] as const;
export type AchievementStat = (typeof ACHIEVEMENT_STATS)[number];
export const achievementGoalSchema = z.object({ stat: z.enum(ACHIEVEMENT_STATS), count: z.number().int().min(1).max(1_000_000) });
export type AchievementGoal = z.infer<typeof achievementGoalSchema>;

export const GAME_MODES = ['quick', 'create', 'join', 'solo'] as const;
export type GameMode = (typeof GAME_MODES)[number];

/** Ficha del juego (game.json en la raíz de cada juego) */
export const gameManifestSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]{1,30}$/, 'id en minúsculas, sin espacios'),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  name: localized,
  description: localized,
  icon: z.string().min(1),
  /** Imagen de portada (ruta pública); vacío = se muestra el icono */
  cover: z.string().default(''),
  players: z.object({ min: z.number().int().min(1), max: z.number().int().min(1) }).refine((p) => p.max >= p.min, 'max < min'),
  /** Modos que ofrece la pantalla de entrada, en el orden fijo del core */
  modes: z.array(z.enum(GAME_MODES)).min(1),
  ranking: z.object({ type: z.enum(RANKING_TYPES), unit: z.string().optional() }),
  /** Logros: los manda el juego al acabar la partida o, con `goal`, los da el portal al llegar a la meta */
  achievements: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]+$/), name: localized, icon: z.string(), goal: achievementGoalSchema.optional() })).default([]),
  minAge: z.number().int().min(0).default(0),
  chat: z.boolean().default(false),
  /** ¿Tiene servidor propio? Sin él, sus resultados no entran en rankings competitivos */
  server: z.boolean().default(false),
  /** «Busca Rivales» (modo quick): espera, margen para que lleguen más y si se ofrecen bots */
  matchmaking: z
    .object({
      waitMinutes: z.number().positive().max(60).default(3),
      gatherSeconds: z.number().min(0).max(120).default(10),
      bots: z.boolean().default(false),
    })
    .default({}),
});
export type GameManifest = z.infer<typeof gameManifestSchema>;

/** Sesión que el portal entrega al juego al abrirlo */
export const sessionSchema = z.object({
  /** Id del jugador en el portal (invitado o cuenta) */
  playerId: z.string().min(1),
  alias: z.string().min(1).max(20),
  avatar: z.string().max(64).default('🙂'),
  guest: z.boolean(),
  lang: z.enum(LANGS),
  brand: z.string().min(1),
  /** Sesión abierta al entrar (travesía, trayecto, semana… según el uso; null si no hay). El nombre se mantiene por compatibilidad */
  voyageId: z.string().nullable().default(null),
  /** Caducidad en ms desde 1970 */
  exp: z.number().int(),
});
export type Session = z.infer<typeof sessionSchema>;

/** Resultado de una partida que el servidor del juego envía al portal */
export const resultReportSchema = z.object({
  gameId: z.string(),
  /** Id único de la partida: un reenvío con el mismo id no cuenta dos veces */
  matchId: z.string().min(6),
  mode: z.enum(GAME_MODES),
  endedAt: z.number().int(),
  voyageId: z.string().nullable().default(null),
  players: z
    .array(
      z.object({
        playerId: z.string(),
        /** 1 = ganador */
        position: z.number().int().min(1),
        /** Puntos (highscore), milisegundos (time)… según el tipo de ranking */
        score: z.number().optional(),
        isBot: z.boolean().default(false),
        achievements: z.array(z.string()).default([]),
      }),
    )
    .min(1),
});
export type ResultReport = z.infer<typeof resultReportSchema>;

/** Insignia que un jugador con cuenta ha elegido lucir junto a su avatar */
export interface PlayerBadge {
  icon: string;
  name: Record<Lang, string>;
}

/** Una fila de ranking tal como la devuelve el portal */
export interface RankingEntry {
  playerId: string;
  alias: string;
  avatar: string;
  /** Valor según el tipo: ELO, puntos, victorias o milisegundos */
  value: number;
  games: number;
  /** Insignia elegida (portales desde core v0.13.0) */
  badge?: PlayerBadge;
}
export type RankingScope = 'voyage' | 'week' | 'month' | 'global';

/** Un jugador de un duelo, tal como lo ve el navegador */
export interface DuelPlayer {
  id: string;
  alias: string;
  avatar: string;
  isBot: boolean;
  online: boolean;
  /** Puntos que lleva; al acabar, los finales */
  score: number;
  done: boolean;
  /** Abandonó a mitad */
  left: boolean;
  /** Ha pedido la revancha */
  again: boolean;
  /** Solo al terminar el duelo */
  position?: number;
  detail?: unknown;
  achievements?: string[];
}

/** Estado de un duelo (`createDuels` en el servidor, `useDuel` en el navegador). Los tiempos son ms que faltan */
export type DuelState =
  | { phase: 'search'; waiting: number; startsIn: number | null; left: number | null; timedOut: boolean }
  | {
      phase: 'lobby' | 'playing' | 'done';
      code: string;
      mode: GameMode;
      me: string;
      host: string;
      /** Sube en cada revancha */
      round: number;
      /** Lo público del reto: lo define cada juego */
      info: unknown;
      players: DuelPlayer[];
      canRematch: boolean;
    };

/** Rutas del API del portal que usan los juegos */
export const PORTAL_API = {
  results: (gameId: string) => `/api/games/${gameId}/results`,
  ranking: (gameId: string, scope: RankingScope) => `/api/games/${gameId}/ranking?scope=${scope}`,
  achievements: (gameId: string, playerId: string) => `/api/games/${gameId}/achievements/${playerId}`,
  /** Totales del jugador en el juego (partidas, ganadas, puntos) para el progreso de los logros acumulados */
  totals: (gameId: string, playerId: string) => `/api/games/${gameId}/totals/${playerId}`,
  /** Insignias elegidas de varios jugadores (hasta 50): `{ [playerId]: PlayerBadge }` */
  badges: (playerIds: string[]) => `/api/players/badges?ids=${playerIds.map(encodeURIComponent).join(',')}`,
  /** Datos del portal; `brandData` es la marca completa (la de una empresa creada en la central no está en el core) */
  portal: '/api/portal',
} as const;
