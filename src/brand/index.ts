import { BRAND_DATA } from './brands.generated.js';
import type { Brand, BrandColors } from './types.js';

export type { Brand, BrandColors } from './types.js';

export const DEFAULT_BRAND = 'mchan';

/** Ids de las marcas disponibles */
export const brandIds = (): string[] => Object.keys(BRAND_DATA);

/** Marca por id; si no existe, la de MChan */
export function getBrand(id?: string | null): Brand {
  return (id && BRAND_DATA[id]) || BRAND_DATA[DEFAULT_BRAND]!;
}

/** ¿Está activo este juego para la marca? */
export const brandHasGame = (brand: Brand, gameId: string) => brand.games === '*' || brand.games.includes(gameId);

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Variables CSS de la marca: --brand-primary, --brand-accent-text, --brand-font-display… */
export function brandCssVars(brand: Brand): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(brand.colors) as [keyof BrandColors, string][]) vars[`--brand-${kebab(k)}`] = v;
  vars['--brand-font-display'] = brand.fonts.display;
  vars['--brand-font-body'] = brand.fonts.body;
  vars['--brand-radius'] = brand.radius;
  return vars;
}

/** Aplica la marca al documento: variables CSS, fuentes, color del navegador y favicon */
export function applyBrand(brand: Brand, doc: Document = document) {
  const root = doc.documentElement;
  for (const [k, v] of Object.entries(brandCssVars(brand))) root.style.setProperty(k, v);
  root.dataset.brand = brand.id;

  const meta = doc.querySelector('meta[name="theme-color"]') ?? doc.head.appendChild(Object.assign(doc.createElement('meta'), { name: 'theme-color' }));
  meta.setAttribute('content', brand.colors.background);

  if (brand.fonts.googleFonts && !doc.getElementById('mchan-fonts')) {
    const link = Object.assign(doc.createElement('link'), {
      id: 'mchan-fonts',
      rel: 'stylesheet',
      href: `https://fonts.googleapis.com/css2?family=${brand.fonts.googleFonts}&display=swap`,
    });
    doc.head.appendChild(link);
  }

  if (brand.logoSvg) {
    const icon = doc.querySelector<HTMLLinkElement>('link[rel="icon"]') ?? doc.head.appendChild(Object.assign(doc.createElement('link'), { rel: 'icon' }));
    icon.href = `data:image/svg+xml,${encodeURIComponent(brand.logoSvg)}`;
  }
}
