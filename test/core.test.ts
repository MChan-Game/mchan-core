import { describe, expect, it } from 'vitest';
import {
  CORE_MESSAGES,
  LANGS,
  brandCssVars,
  brandIds,
  createFilter,
  createTranslator,
  eloDeltas,
  formatValue,
  gameManifestSchema,
  getBrand,
  missingKeys,
  normalizeWord,
  sortRanking,
} from '../src/index.js';
import { createPortalClient, signSession, verifySession } from '../src/server/index.js';

const manifest = {
  id: 'demo',
  version: '0.1.0',
  name: { es: 'Demo', en: 'Demo', de: 'Demo', pt: 'Demo' },
  description: { es: 'd', en: 'd', de: 'd', pt: 'd' },
  icon: '🎲',
  cover: 'cover.svg',
  players: { min: 1, max: 4 },
  modes: ['quick', 'solo'],
  ranking: { type: 'highscore' },
};

describe('marcas', () => {
  it('incluye mchan y fredolsen con todos los colores', () => {
    expect(brandIds()).toEqual(expect.arrayContaining(['mchan', 'fredolsen']));
    const fo = getBrand('fredolsen');
    expect(fo.colors.primary).toMatch(/^#/);
    expect(fo.logoSvg).toContain('<svg');
    expect(fo.features.voyages).toBe(true);
  });
  it('cae en la marca por defecto si no existe', () => {
    expect(getBrand('nope').id).toBe('mchan');
  });
  it('genera las variables CSS', () => {
    const v = brandCssVars(getBrand('fredolsen'));
    expect(v['--brand-primary']).toBe(getBrand('fredolsen').colors.primary);
    expect(v['--brand-accent-text']).toBeDefined();
    expect(v['--brand-font-display']).toContain('Plus Jakarta Sans');
  });
});

describe('idiomas', () => {
  it('los textos del core están completos en los cuatro idiomas', () => {
    expect(missingKeys(CORE_MESSAGES)).toEqual([]);
    expect(LANGS).toEqual(['es', 'en', 'de', 'pt']);
  });
  it('el juego sobrescribe y rellena variables', () => {
    const t = createTranslator('de', { es: { hi: 'Hola {n}' }, en: {}, de: { hi: 'Hallo {n}' }, pt: {} });
    expect(t('hi', { n: 3 })).toBe('Hallo 3');
    expect(t('wait.start')).toBe('Starten');
    expect(t('no.existe')).toBe('no.existe');
  });
  it('detecta claves sin traducir', () => {
    expect(missingKeys({ es: { a: '1', b: '2' }, en: { a: '1' }, de: { a: '1', b: '2' }, pt: { a: '1', b: '2' } })).toEqual([{ lang: 'en', key: 'b' }]);
  });
});

describe('filtro de contenido', () => {
  const f = createFilter(['barcoteca']);
  it('bloquea palabras en los cuatro idiomas y trucos leet', () => {
    expect(f.isClean('eres un gilipollas')).toBe(false);
    expect(f.isClean('what the fuck')).toBe(false);
    expect(f.isClean('du Arschloch')).toBe(false);
    expect(f.isClean('que merda')).toBe(false);
    expect(f.isClean('p0lllla')).toBe(false);
    expect(f.clean('hola mierda adiós')).toBe('hola ****** adiós');
  });
  it('no bloquea palabras normales que contienen otras', () => {
    expect(f.isClean('computadora y disputa')).toBe(true);
    expect(f.isClean('Buenas tardes, ¿jugamos?')).toBe(true);
    expect(f.isClean('Scunthorpe classic assess')).toBe(true);
  });
  it('acepta palabras extra del cliente', () => {
    expect(f.isClean('BARCOTECA')).toBe(false);
  });
  it('normaliza acentos y repeticiones', () => {
    expect(normalizeWord('Coooñ0')).toBe('cono');
  });
});

describe('contrato', () => {
  it('valida un game.json correcto y rellena valores por defecto', () => {
    const m = gameManifestSchema.parse(manifest);
    expect(m.achievements).toEqual([]);
    expect(m.server).toBe(false);
  });
  it('rechaza nombres sin los cuatro idiomas y tipos de ranking desconocidos', () => {
    expect(gameManifestSchema.safeParse({ ...manifest, name: { es: 'Demo' } }).success).toBe(false);
    expect(gameManifestSchema.safeParse({ ...manifest, ranking: { type: 'general' } }).success).toBe(false);
  });
  it('acepta logros acumulados con meta y rechaza metas inválidas', () => {
    const name = { es: 'Diez victorias', en: 'Ten wins', de: 'Zehn Siege', pt: 'Dez vitórias' };
    const m = gameManifestSchema.parse({ ...manifest, achievements: [{ id: 'diez', name, icon: '🏆', goal: { stat: 'wins', count: 10 } }] });
    expect(m.achievements[0]!.goal).toEqual({ stat: 'wins', count: 10 });
    expect(gameManifestSchema.safeParse({ ...manifest, achievements: [{ id: 'x', name, icon: '🏆', goal: { stat: 'kills', count: 1 } }] }).success).toBe(false);
    expect(gameManifestSchema.safeParse({ ...manifest, achievements: [{ id: 'x', name, icon: '🏆', goal: { stat: 'wins', count: 0 } }] }).success).toBe(false);
  });
});

describe('ranking', () => {
  it('ELO: suma cero y el ganador sube', () => {
    const d = eloDeltas([
      { id: 'a', elo: 1000 },
      { id: 'b', elo: 1000 },
      { id: 'c', elo: 1000 },
    ]);
    expect(d.a).toBeGreaterThan(0);
    expect(d.c).toBeLessThan(0);
    expect(d.a! + d.b! + d.c!).toBe(0);
  });
  it('ordena según el tipo', () => {
    const rows = [{ value: 30 }, { value: 10 }, { value: 20 }];
    expect(sortRanking('highscore', rows).map((r) => r.value)).toEqual([30, 20, 10]);
    expect(sortRanking('time', rows).map((r) => r.value)).toEqual([10, 20, 30]);
    expect(formatValue('time', 83_400)).toBe('1:23.4');
  });
});

describe('sesión y resultados', () => {
  const session = { playerId: 'p1', alias: 'Ana', avatar: '🐬', guest: true, lang: 'pt' as const, brand: 'fredolsen', voyageId: 'v1', exp: Date.now() + 60_000 };
  it('firma y verifica; rechaza tokens manipulados o caducados', () => {
    const tok = signSession(session, 'secreto');
    expect(verifySession(tok, 'secreto')?.alias).toBe('Ana');
    expect(verifySession(tok, 'otro')).toBeNull();
    expect(verifySession(tok.replace(/^./, 'x'), 'secreto')).toBeNull();
    expect(verifySession(signSession({ ...session, exp: Date.now() - 1 }, 'secreto'), 'secreto')).toBeNull();
  });
  it('envía el resultado al portal con la clave del juego', async () => {
    let sent: { url: string; init: RequestInit } | null = null;
    const client = createPortalClient({
      portalUrl: 'http://portal',
      gameId: 'demo',
      gameKey: 'k',
      fetch: (async (url: string, init: RequestInit) => ((sent = { url, init }), new Response('{}'))) as unknown as typeof fetch,
    });
    const ok = await client.reportResult({ matchId: 'match-1', mode: 'solo', endedAt: Date.now(), voyageId: null, players: [{ playerId: 'p1', position: 1, score: 50, isBot: false, achievements: [] }] });
    expect(ok).toBe(true);
    expect(sent!.url).toBe('http://portal/api/games/demo/results');
    expect((sent!.init.headers as Record<string, string>).authorization).toBe('Bearer k');
  });
});

describe('pantalla compartida', () => {
  it('joinUrl arma el enlace de unión', async () => {
    const { joinUrl } = await import('../src/sdk/index.js');
    expect(joinUrl('ab12', { base: 'https://juego.mchan.es/regata/' })).toBe('https://juego.mchan.es/regata/?join=AB12');
    expect(joinUrl('XY', { base: 'https://a.es/', param: 'sala' })).toBe('https://a.es/?sala=XY');
    expect(joinUrl('XY', { base: '/juego' })).toBe('/juego?join=XY');
  });
  it('qrMatrix genera un QR cuadrado con los marcadores de esquina', async () => {
    const { qrMatrix } = await import('../src/react/qr.js');
    const m = qrMatrix('https://juego.mchan.es/?join=AB12');
    expect(m.length).toBeGreaterThanOrEqual(21);
    expect(m.every((r) => r.length === m.length)).toBe(true);
    expect(m[0].slice(0, 7).every(Boolean)).toBe(true);
  });
});

describe('insignias', () => {
  it('fetchBadges pide varias a la vez y no falla con un portal anterior', async () => {
    const { fetchBadges } = await import('../src/sdk/index.js');
    const real = globalThis.fetch;
    const urls: string[] = [];
    const luce = { p1: { icon: '🏆', name: { es: 'Campeón', en: 'Champion', de: 'Champion', pt: 'Campeão' } } };
    try {
      globalThis.fetch = (async (u: string) => { urls.push(String(u)); return new Response(JSON.stringify(luce)); }) as typeof fetch;
      expect(await fetchBadges([])).toEqual({});
      expect(await fetchBadges(['p1', 'p 2'])).toEqual(luce);
      expect(urls).toEqual(['/api/players/badges?ids=p1,p%202']);
      globalThis.fetch = (async () => new Response('<html>', { status: 200 })) as typeof fetch;
      expect(await fetchBadges(['p1'])).toEqual({});
    } finally {
      globalThis.fetch = real;
    }
  });
});
