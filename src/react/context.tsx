import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { applyBrand, getBrand, type Brand } from '../brand/index.js';
import { createTranslator, isLang, type GameMessages, type Lang, type Translate } from '../i18n/index.js';
import { createFilter, type ContentFilter } from '../filter/index.js';
import { gameManifestSchema, type GameManifest } from '../contract/index.js';
import { cachedPortalBrand, fetchPortalBrand, getSession, type SessionInfo } from '../sdk/index.js';

/** Preferencias del jugador, iguales en todos los juegos */
export interface Prefs {
  sound: boolean;
  music: boolean;
  reduceMotion: boolean;
  highContrast: boolean;
}
const DEFAULT_PREFS: Prefs = { sound: true, music: true, reduceMotion: false, highContrast: false };

const load = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
};
const save = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* sin almacenamiento */
  }
};

export interface MchanContext {
  brand: Brand;
  manifest: GameManifest;
  lang: Lang;
  setLang(l: Lang): void;
  t: Translate;
  /** Nombre del juego en el idioma actual */
  gameName: string;
  session: SessionInfo;
  filter: ContentFilter;
  prefs: Prefs;
  setPrefs(p: Partial<Prefs>): void;
}

const Ctx = createContext<MchanContext | null>(null);

export interface MchanProviderProps {
  /** Contenido de game.json */
  manifest: unknown;
  /** Textos propios del juego en los cuatro idiomas */
  messages?: Partial<GameMessages>;
  /** Marca por defecto si el portal no indica otra (normalmente import.meta.env.VITE_BRAND) */
  brand?: string;
  /** Palabras extra que bloquear (además de las del core) */
  extraWords?: string[];
  children: ReactNode;
}

/** Proveedor común: marca, idioma, sesión, filtro y preferencias. Envuelve toda la app del juego */
export function MchanProvider({ manifest: rawManifest, messages, brand: brandId, extraWords, children }: MchanProviderProps) {
  const manifest = useMemo(() => gameManifestSchema.parse(rawManifest), [rawManifest]);
  const session = useMemo(() => getSession({ brand: brandId }), [brandId]);
  const brandKey = session.dev ? brandId : session.session.brand;
  // La marca del portal manda (una empresa creada en la central no está en el core); mientras llega,
  // la última que dio o la del core con ese id
  const [portalBrand, setPortalBrand] = useState<Brand | null>(() => (session.dev ? null : cachedPortalBrand(session.session.brand)));
  useEffect(() => {
    if (session.dev) return;
    let live = true;
    void fetchPortalBrand().then((b) => live && b && setPortalBrand(b));
    return () => {
      live = false;
    };
  }, [session]);
  const brand = useMemo(() => portalBrand ?? getBrand(brandKey), [portalBrand, brandKey]);

  const [lang, setLangState] = useState<Lang>(() => {
    const saved = load<{ v?: string }>('mchan:lang', {}).v;
    const l = isLang(saved) ? saved : session.session.lang;
    return brand.languages.includes(l) ? l : brand.defaultLanguage;
  });
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    save('mchan:lang', { v: l });
  }, []);

  const [prefs, setPrefsState] = useState<Prefs>(() => load('mchan:prefs', DEFAULT_PREFS));
  const setPrefs = useCallback((p: Partial<Prefs>) => {
    setPrefsState((cur) => {
      const next = { ...cur, ...p };
      save('mchan:prefs', next);
      return next;
    });
  }, []);

  useEffect(() => applyBrand(brand), [brand]);
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.toggleAttribute('data-reduce-motion', prefs.reduceMotion);
    root.toggleAttribute('data-high-contrast', prefs.highContrast);
  }, [lang, prefs.reduceMotion, prefs.highContrast]);

  const t = useMemo(() => createTranslator(lang, messages, brand.venue), [lang, messages, brand.venue]);
  const filter = useMemo(() => createFilter(extraWords), [extraWords]);
  const gameName = manifest.name[lang];
  useEffect(() => {
    document.title = `${gameName} · ${brand.name}`;
  }, [gameName, brand.name]);

  const value = useMemo<MchanContext>(
    () => ({ brand, manifest, lang, setLang, t, gameName, session, filter, prefs, setPrefs }),
    [brand, manifest, lang, setLang, t, gameName, session, filter, prefs, setPrefs],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Acceso al contexto común desde cualquier componente del juego */
export function useMchan(): MchanContext {
  const c = useContext(Ctx);
  if (!c) throw new Error('useMchan() debe usarse dentro de <MchanProvider>');
  return c;
}
