import { sessionSchema, PORTAL_API, type PlayerBadge, type RankingEntry, type RankingScope, type Session } from '../contract/index.js';
import { browserLang, type Lang } from '../i18n/langs.js';
import type { Brand } from '../brand/types.js';

/** SDK del navegador: sesión del portal, rankings y vuelta al portal */

const STORE = 'mchan:session';
const GUEST = 'mchan:guest';
const PORTAL = 'mchan:portal';

/** Lee el cuerpo de un token «cuerpo.firma» sin verificarlo (lo verifica el servidor) */
export function decodeSessionToken(token: string): Session | null {
  try {
    const body = token.split('.')[0] ?? '';
    const json = atob(body.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(json, (c) => c.charCodeAt(0));
    const parsed = sessionSchema.safeParse(JSON.parse(new TextDecoder().decode(bytes)));
    return parsed.success && parsed.data.exp > Date.now() ? parsed.data : null;
  } catch {
    return null;
  }
}

const safeGet = (k: string) => {
  try {
    return sessionStorage.getItem(k);
  } catch {
    return null;
  }
};
const safeSet = (k: string, v: string) => {
  try {
    sessionStorage.setItem(k, v);
  } catch {
    /* sin almacenamiento */
  }
};

export interface SessionInfo {
  session: Session;
  /** Token firmado para enviárselo al servidor del juego (null en modo desarrollo) */
  token: string | null;
  /** true si no viene del portal (desarrollo local) */
  dev: boolean;
}

/**
 * Sesión del jugador. El portal abre el juego con `#session=<token>&portal=<su dirección>`; las guardamos y limpiamos la URL.
 * Sin portal (desarrollo) se crea un invitado local para poder probar el juego.
 */
export function getSession(opts: { brand?: string; lang?: Lang } = {}): SessionInfo {
  if (typeof location !== 'undefined') {
    const m = location.hash.match(/session=([^&]+)/);
    if (m?.[1]) {
      safeSet(STORE, m[1]);
      const p = location.hash.match(/portal=([^&]+)/)?.[1];
      const url = p ? safePortal(decodeURIComponent(p)) : null;
      if (url) safeSet(PORTAL, url);
      history.replaceState(null, '', location.pathname + location.search);
    }
  }
  const token = safeGet(STORE);
  const s = token && decodeSessionToken(token);
  if (s) return { session: s, token, dev: false };

  let guest: { id: string; alias: string } | null = null;
  try {
    guest = JSON.parse(localStorage.getItem(GUEST) ?? 'null');
    if (!guest) {
      guest = { id: `dev-${Math.random().toString(36).slice(2, 10)}`, alias: `Jugador${Math.floor(Math.random() * 900 + 100)}` };
      localStorage.setItem(GUEST, JSON.stringify(guest));
    }
  } catch {
    guest = { id: 'dev-local', alias: 'Jugador' };
  }
  return {
    session: {
      playerId: guest.id,
      alias: guest.alias,
      avatar: '🙂',
      guest: true,
      lang: opts.lang ?? browserLang() ?? 'es',
      brand: opts.brand ?? 'mchan',
      voyageId: null,
      exp: Date.now() + 86_400_000,
    },
    token: null,
    dev: true,
  };
}

/** Solo http(s), sin ruta: el origen del portal */
function safePortal(raw: string): string | null {
  try {
    const u = new URL(raw);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.origin : null;
  } catch {
    return null;
  }
}

/**
 * URL base del portal. La grabada al construir (`VITE_PORTAL_URL`) manda; si no hay, la que dio
 * el portal al abrir el juego (así una misma imagen sirve en todas las instalaciones).
 * Vacío = mismo origen (el juego se sirve bajo el portal).
 */
export function portalUrl(): string {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  return env?.VITE_PORTAL_URL || safeGet(PORTAL) || '';
}

/** Vuelve a la portada del portal */
export function backToPortal() {
  location.href = portalUrl() || '/';
}

/** Ranking del juego. Devuelve [] si el portal no responde (p. ej. en desarrollo) */
export async function fetchRanking(gameId: string, scope: RankingScope): Promise<RankingEntry[]> {
  try {
    const res = await fetch(portalUrl() + PORTAL_API.ranking(gameId, scope));
    if (!res.ok) return [];
    return (await res.json()) as RankingEntry[];
  } catch {
    return [];
  }
}

/** Logros que ya tiene el jugador en este juego */
export async function fetchAchievements(gameId: string, playerId: string): Promise<string[]> {
  try {
    const res = await fetch(portalUrl() + PORTAL_API.achievements(gameId, playerId));
    if (!res.ok) return [];
    return (await res.json()) as string[];
  } catch {
    return [];
  }
}

/** Insignias que lucen estos jugadores. Devuelve {} si el portal no responde o es anterior a v0.13.0 */
export async function fetchBadges(playerIds: string[]): Promise<Record<string, PlayerBadge>> {
  if (!playerIds.length) return {};
  try {
    const res = await fetch(portalUrl() + PORTAL_API.badges(playerIds.slice(0, 50)));
    if (!res.ok) return {};
    return (await res.json()) as Record<string, PlayerBadge>;
  } catch {
    return {};
  }
}

/**
 * Enlace para que un móvil se una a la sala (QR de la pantalla compartida y botón «Invitar»).
 * Por defecto: la página actual con `?join=CÓDIGO`. `param` permite otro nombre (p. ej. `sala`).
 */
export function joinUrl(code: string, opts: { base?: string; param?: string } = {}): string {
  const base = opts.base ?? (typeof location !== 'undefined' ? `${location.origin}${location.pathname}` : '/');
  const url = new URL(base, 'http://x');
  url.searchParams.set(opts.param ?? 'join', code.toUpperCase());
  return /^https?:/i.test(base) ? url.toString() : `${url.pathname}${url.search}`;
}

const BRAND_CACHE = 'mchan:brand';

/** ¿Parece una marca completa? (lo mínimo para pintar sin romper) */
const isBrand = (b: unknown): b is Brand => {
  const x = b as Partial<Brand> | null;
  return !!x && typeof x.id === 'string' && typeof x.name === 'string' && !!x.colors && typeof x.colors.primary === 'string' && Array.isArray(x.languages);
};

/** Última marca que dio el portal para este id (para no pintar otra mientras llega) */
export function cachedPortalBrand(id: string): Brand | null {
  try {
    const b: unknown = JSON.parse(localStorage.getItem(BRAND_CACHE) ?? 'null');
    return isBrand(b) && b.id === id ? b : null;
  } catch {
    return null;
  }
}

/**
 * Marca completa que usa el portal (la de la empresa, que llega de la central). Se guarda para la próxima vez.
 * Devuelve null si el portal no responde o es anterior y no la da.
 */
export async function fetchPortalBrand(): Promise<Brand | null> {
  try {
    const res = await fetch(portalUrl() + PORTAL_API.portal);
    if (!res.ok) return null;
    const { brandData } = (await res.json()) as { brandData?: unknown };
    if (!isBrand(brandData)) return null;
    try {
      localStorage.setItem(BRAND_CACHE, JSON.stringify(brandData));
    } catch {
      /* sin almacenamiento */
    }
    return brandData;
  } catch {
    return null;
  }
}
