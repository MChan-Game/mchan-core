import { afterEach, describe, expect, it, vi } from 'vitest';
import { cachedPortalBrand, fetchPortalBrand, getBrand } from '../src/index.js';

// Navegador mínimo: sessionStorage, localStorage y fetch
function browser(body: unknown, ok = true) {
  const local = new Map<string, string>();
  Object.assign(globalThis, {
    sessionStorage: { getItem: () => null, setItem: () => undefined },
    localStorage: { getItem: (k: string) => local.get(k) ?? null, setItem: (k: string, v: string) => void local.set(k, v) },
    fetch: vi.fn(async () => ({ ok, json: async () => body })),
  });
}
afterEach(() => { for (const k of ['sessionStorage', 'localStorage', 'fetch']) delete (globalThis as Record<string, unknown>)[k]; });

// Una empresa creada en la central: no está en el core
const empresa = { ...getBrand('mchan'), id: 'naviera-sol', name: 'Naviera Sol Games', shortName: 'Naviera Sol' };

describe('marca del portal', () => {
  it('toma la marca completa de /api/portal y la guarda para la próxima vez', async () => {
    browser({ brand: 'naviera-sol', brandData: empresa });
    expect(await fetchPortalBrand()).toMatchObject({ id: 'naviera-sol', name: 'Naviera Sol Games' });
    expect((globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]![0]).toBe('/api/portal');
    expect(cachedPortalBrand('naviera-sol')?.name).toBe('Naviera Sol Games');
    // La guardada es de otra empresa: no vale
    expect(cachedPortalBrand('otra')).toBeNull();
  });
  it('portal antiguo, sin respuesta o con datos rotos: null (se usa la del core)', async () => {
    browser({ brand: 'mchan' });
    expect(await fetchPortalBrand()).toBeNull();
    browser({ brandData: { id: 'x' } });
    expect(await fetchPortalBrand()).toBeNull();
    browser({}, false);
    expect(await fetchPortalBrand()).toBeNull();
  });
});
