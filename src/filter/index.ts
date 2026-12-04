import { BLOCKED_WORDS } from './words.js';

export { BLOCKED_WORDS } from './words.js';

// Sustituciones típicas para esquivar filtros: 4 → a, 3 → e, 0 → o…
const LEET: Record<string, string> = { '4': 'a', '@': 'a', '3': 'e', '1': 'i', '!': 'i', '0': 'o', '5': 's', '$': 's', '7': 't' };

/** Normaliza una palabra para compararla: minúsculas, sin acentos, sin «leet» ni letras repetidas */
export function normalizeWord(w: string): string {
  return w
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[4@310!5$7]/g, (c) => LEET[c] ?? c)
    .replace(/[^a-zñ]/g, '')
    .replace(/(.)\1+/g, '$1');
}

export interface ContentFilter {
  /** ¿Contiene alguna palabra bloqueada? */
  isClean(text: string): boolean;
  /** Sustituye cada palabra bloqueada por asteriscos */
  clean(text: string): string;
}

/** Crea un filtro con las palabras de todos los idiomas más las del cliente */
export function createFilter(extraWords: string[] = []): ContentFilter {
  const exact = new Set<string>();
  const prefixes: string[] = [];
  for (const raw of [...Object.values(BLOCKED_WORDS).flat(), ...extraWords]) {
    const isPrefix = raw.endsWith('*');
    const w = normalizeWord(isPrefix ? raw.slice(0, -1) : raw);
    if (!w) continue;
    if (isPrefix) prefixes.push(w);
    else exact.add(w);
  }
  const blocked = (word: string) => {
    const n = normalizeWord(word);
    return !!n && (exact.has(n) || prefixes.some((p) => n.startsWith(p)));
  };
  // Palabras = trozos de letras, dígitos o símbolos «leet» (para pillar «p0ll4»)
  const WORD = /[\p{L}\d@$!]+/gu;
  return {
    isClean: (text) => !(text.match(WORD) ?? []).some(blocked),
    clean: (text) => text.replace(WORD, (w) => (blocked(w) ? '*'.repeat(w.length) : w)),
  };
}

/** Filtro por defecto (sin palabras extra del cliente) */
export const defaultFilter = createFilter();
