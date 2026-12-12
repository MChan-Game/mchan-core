import type { Lang } from '../i18n/langs.js';
import type { Venue } from '../venue/index.js';

/** Colores de una marca. Los juegos nunca usan colores propios: solo estas variables */
export interface BrandColors {
  primary: string;
  primaryText: string;
  accent: string;
  accentText: string;
  highlight: string;
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  danger: string;
  success: string;
}

/** Paquete de marca de un cliente (brands/<id>/brand.json) */
export interface Brand {
  id: string;
  /** Nombre del portal, p. ej. «Fred. Olsen Games» */
  name: string;
  shortName: string;
  colors: BrandColors;
  fonts: { display: string; body: string; googleFonts?: string };
  radius: string;
  languages: Lang[];
  defaultLanguage: Lang;
  /** Juegos activos para el cliente ("*" = todos) */
  games: '*' | string[];
  /** voyages: hay sesiones con ranking propio (travesías, trayectos, semanas… según `venue`) */
  features: { chat: boolean; voyages: boolean; prizes: boolean; emailAccounts: boolean };
  /** Uso: tipo de instalación, conexión y vocabulario. Sin él, barco (como hasta v0.9) */
  venue?: Venue;
  /** Web pública del cliente: sale en las imágenes que se comparten en redes */
  website?: string;
  legal: { privacyUrl: string; contact: string };
  logo: string;
  logoHorizontal: string;
  /** SVG incrustado al generar las marcas */
  logoSvg: string;
  logoHorizontalSvg: string;
}
