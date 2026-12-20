import { afterEach, describe, expect, it } from 'vitest';
import { getSession, portalUrl } from '../src/sdk/index.js';

// Navegador mínimo: location, history y sessionStorage
function browser(hash: string) {
  const store = new Map<string, string>();
  const loc = { hash, pathname: '/', search: '' };
  Object.assign(globalThis, {
    location: loc,
    history: { replaceState: () => { loc.hash = ''; } },
    sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) },
    localStorage: { getItem: () => null, setItem: () => undefined },
  });
}
afterEach(() => { for (const k of ['location', 'history', 'sessionStorage', 'localStorage']) delete (globalThis as Record<string, unknown>)[k]; });

describe('dirección del portal en tiempo de ejecución', () => {
  it('la toma del enlace con el que el portal abre el juego', () => {
    browser(`#session=x.y&portal=${encodeURIComponent('http://192.168.1.20:9080/lo-que-sea')}`);
    getSession();
    expect(portalUrl()).toBe('http://192.168.1.20:9080');
  });
  it('no acepta otra cosa que http(s)', () => {
    browser(`#session=x.y&portal=${encodeURIComponent('javascript:alert(1)')}`);
    getSession();
    expect(portalUrl()).toBe('');
  });
  it('sin portal en el enlace: mismo origen', () => {
    browser('#session=x.y');
    getSession();
    expect(portalUrl()).toBe('');
  });
});
