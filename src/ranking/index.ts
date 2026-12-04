import type { RankingType } from '../contract/index.js';

export const START_ELO = 1000;

/**
 * Variación de ELO de una partida multijugador: cada pareja cuenta como un enfrentamiento
 * y gana quien quedó mejor. `ranking` va del primero al último.
 */
export function eloDeltas(ranking: { id: string; elo: number }[], k = 32): Record<string, number> {
  const out: Record<string, number> = Object.fromEntries(ranking.map((p) => [p.id, 0]));
  const n = ranking.length;
  if (n < 2) return out;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = ranking[i]!;
      const b = ranking[j]!;
      const expA = 1 / (1 + 10 ** ((b.elo - a.elo) / 400));
      const d = (k / (n - 1)) * (1 - expA);
      out[a.id]! += d;
      out[b.id]! -= d;
    }
  }
  for (const id in out) out[id] = Math.round(out[id]!);
  return out;
}

/** ¿El valor `a` es mejor que `b` para este tipo de ranking? */
export const isBetter = (type: RankingType, a: number, b: number) => (type === 'time' ? a < b : a > b);

/** Ordena filas de mejor a peor según el tipo de ranking */
export function sortRanking<T extends { value: number }>(type: RankingType, rows: T[]): T[] {
  return [...rows].sort((x, y) => (type === 'time' ? x.value - y.value : y.value - x.value));
}

/** Formatea un valor para mostrarlo (tiempos en m:ss.d) */
export function formatValue(type: RankingType, v: number): string {
  if (type !== 'time') return String(Math.round(v));
  const s = v / 1000;
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
}
