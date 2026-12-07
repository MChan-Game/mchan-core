import { LANGS, type Lang } from './langs.js';
import { CORE_MESSAGES } from './messages.js';
import { venueVars, type Venue } from '../venue/index.js';

export { LANGS, LANG_NAMES, isLang, browserLang, type Lang } from './langs.js';
export { CORE_MESSAGES, type CoreKey, type Messages } from './messages.js';

/** Textos de un juego: un diccionario por idioma (los cuatro obligatorios) */
export type GameMessages = Record<Lang, Record<string, string>>;
export type Vars = Record<string, string | number>;
export type Translate = (key: string, vars?: Vars) => string;

// {nombre} o, para el vocabulario del uso, {@site} / {@site_}
const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(@?\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s);

/**
 * Traductor que mezcla los textos del core con los del juego (los del juego ganan).
 * Si falta una clave cae al español y, si tampoco está, devuelve la clave.
 * `venue` (el uso de la marca) rellena `{@site}`, `{@thisSession}`…; sin él, vocabulario de barco.
 */
export function createTranslator(lang: Lang, game?: Partial<GameMessages>, venue?: Venue): Translate {
  const dict: Record<string, string> = { ...CORE_MESSAGES.es, ...game?.es, ...CORE_MESSAGES[lang], ...game?.[lang] };
  const terms = venueVars(venue, lang);
  return (key, vars) => fill(dict[key] ?? key, { ...terms, ...vars });
}

/** Claves que faltan en algún idioma respecto a la unión de todos. Vacío = completo */
export function missingKeys(messages: Partial<Record<Lang, Record<string, string>>>): { lang: Lang; key: string }[] {
  const all = new Set<string>();
  for (const l of LANGS) Object.keys(messages[l] ?? {}).forEach((k) => all.add(k));
  const out: { lang: Lang; key: string }[] = [];
  for (const l of LANGS) for (const k of all) if (!messages[l]?.[k]) out.push({ lang: l, key: k });
  return out;
}
