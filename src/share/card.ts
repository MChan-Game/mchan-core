// Imagen para compartir una victoria o una puntuación en redes. Se dibuja en el móvil del jugador, sin servidor.
import type { Brand } from '../brand/types.js';
import type { RankingType } from '../contract/index.js';
import { formatValue } from '../ranking/index.js';

export const SHARE_WIDTH = 1080;
export const SHARE_HEIGHT = 1350;

/** Lo que sale en la imagen. Solo datos del propio jugador: nunca los de sus rivales */
export interface ShareCard {
  brand: Brand;
  gameName: string;
  gameIcon: string;
  alias: string;
  avatar: string;
  /** Insignia que luce (emoji) */
  badge?: string;
  /** «¡Victoria!», «2.º puesto»… */
  headline: string;
  /** Cifra grande, ya formateada («1.250», «84 m») */
  value?: string;
  /** Logros de la partida: caben tres */
  achievements?: { icon: string; name: string }[];
  /** Reto al que la ve («¿Me superas?») */
  challenge: string;
  /** Con confeti y rayos */
  celebrate?: boolean;
}

/** Tamaño de letra con el que un texto cabe en `max` px (`measure`: ancho a 100 px de letra) */
export function fitSize(widthAt100: number, max: number, size: number, min = 24) {
  return Math.max(min, Math.min(size, Math.floor((max / Math.max(1, widthAt100)) * 100)));
}

/** Titular según el puesto: solo se gana si había alguien más */
export function shareHeadline(position: number, players: number): 'win' | 'place' | 'score' {
  if (players < 2) return 'score';
  return position === 1 ? 'win' : 'place';
}

/** Cifra de la imagen. Un cero o una puntuación negativa no se presumen: no salen */
export function shareValue(type: RankingType, value?: number, unit = ''): string | undefined {
  return value !== undefined && value > 0 ? [formatValue(type, value), unit].filter(Boolean).join(' ') : undefined;
}

/** El SVG de la marca con tamaño fijo: sin él, algunos navegadores no lo pintan en un canvas */
export function sizedSvg(svg: string): { src: string; ratio: number } | null {
  const box = /viewBox=["']\s*[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(svg);
  const w = Number(box?.[1]);
  const h = Number(box?.[2]);
  if (!w || !h) return null;
  const sized = svg.replace(/<svg([^>]*)>/, (_, attrs: string) => `<svg${attrs.replace(/\s(width|height)=["'][^"']*["']/g, '')} width="${w * 4}" height="${h * 4}">`);
  return { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sized)}`, ratio: w / h };
}

const luminance = (hex: string) => {
  const n = /^#[0-9a-f]{6}$/i.test(hex) ? parseInt(hex.slice(1), 16) : 0;
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => (v / 255) ** 2.2);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
/** El color que más contrasta con el fondo (el primero si empatan) */
export function mostReadable(options: string[], background: string): string {
  const bg = luminance(background);
  const contrast = (c: string) => (Math.max(luminance(c), bg) + 0.05) / (Math.min(luminance(c), bg) + 0.05);
  return options.reduce((best, c) => (contrast(c) > contrast(best) ? c : best));
}

const clear = (color: string) => (/^#[0-9a-f]{6}$/i.test(color) ? `${color}00` : 'transparent');

const loadImage = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

function draw(ctx: CanvasRenderingContext2D, c: ShareCard, logo: { img: HTMLImageElement; ratio: number } | null) {
  const { colors, fonts } = c.brand;
  const W = SHARE_WIDTH;
  const H = SHARE_HEIGHT;
  const mid = W / 2;
  const glow = (x: number, y: number, r: number, color: string, alpha: number) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, clear(color));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  };
  const text = (s: string, y: number, size: number, o: { font?: string; weight?: number; color?: string; max?: number; x?: number; alpha?: number } = {}) => {
    const { font = fonts.body, weight = 700, color = colors.text, max = W - 160, x = mid, alpha = 1 } = o;
    ctx.font = `${weight} 100px ${font}`;
    ctx.font = `${weight} ${fitSize(ctx.measureText(s).width, max, size)}px ${font}`;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
    ctx.globalAlpha = 1;
  };
  const pill = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  const disc = (x: number, y: number, r: number, color: string) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };

  // Fondo con la luz de la marca
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, W, H);
  const faceY = 560;
  glow(mid, faceY, 700, colors.highlight, 0.28);
  glow(W, H, 800, colors.accent, 0.4);
  glow(0, 0, 700, colors.primary, 0.9);

  if (c.celebrate) {
    // Rayos detrás del avatar
    ctx.save();
    ctx.translate(mid, faceY);
    ctx.fillStyle = colors.text;
    ctx.globalAlpha = 0.05;
    for (let i = 0; i < 14; i++) {
      ctx.rotate((Math.PI * 2) / 14);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-90, -1100);
      ctx.lineTo(90, -1100);
      ctx.fill();
    }
    ctx.restore();
    // Confeti siempre igual (sin azar), fuera del centro para no tapar el texto
    const confetti = [colors.accent, colors.highlight, colors.success, colors.text];
    for (let i = 0; i < 70; i++) {
      const x = (i * 397) % W;
      const y = (i * 211) % 900;
      if (Math.abs(x - mid) < 330) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(i * 1.3);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = confetti[i % confetti.length]!;
      ctx.fillRect(-9, -5, 18 + (i % 3) * 5, 10);
      ctx.restore();
    }
  }

  // Marca
  if (logo) {
    const w = Math.min(460, 96 * logo.ratio);
    ctx.drawImage(logo.img, mid - w / 2, 70, w, w / logo.ratio);
  } else text(c.brand.name, 118, 56, { font: fonts.display, weight: 800 });
  text(`${c.gameIcon} ${c.gameName}`, 232, 52, { color: colors.textMuted });

  // Jugador
  const R = 170;
  disc(mid, faceY - 60, R + 14, colors.accent);
  disc(mid, faceY - 60, R, colors.surface);
  text(c.avatar, faceY - 48, 190, { max: R * 1.5 });
  if (c.badge) {
    disc(mid + 128, faceY - 178, 62, colors.highlight);
    disc(mid + 128, faceY - 178, 54, colors.surface);
    text(c.badge, faceY - 173, 60, { x: mid + 128, max: 80 });
  }
  text(c.alias, 728, 64);

  // Resultado
  text(c.headline, 850, 128, { font: fonts.display, weight: 800, color: mostReadable([colors.accent, colors.highlight], colors.background) });
  let y = 985;
  if (c.value) {
    text(c.value, y, 112, { font: fonts.display, weight: 800 });
    y += 115;
  }
  for (const a of (c.achievements ?? []).slice(0, c.value ? 1 : 2)) {
    const label = `${a.icon}  ${a.name}`;
    ctx.font = `700 40px ${fonts.body}`;
    const w = Math.min(W - 160, ctx.measureText(label).width + 80);
    pill(mid - w / 2, y - 40, w, 80, 40);
    ctx.fillStyle = colors.surfaceAlt;
    ctx.fill();
    text(label, y + 2, 40, { max: w - 60 });
    y += 100;
  }

  // Pie: el reto y dónde se juega
  text(c.challenge, c.brand.website ? 1215 : 1250, 50, { weight: 700 });
  if (c.brand.website) text(c.brand.website.replace(/^https?:\/\/(www\.)?|\/$/g, ''), 1285, 42, { color: colors.accent });
}

/** Dibuja la imagen y la devuelve como JPEG en una `data:` URL (las `blob:` las frena la CSP de algunos juegos). null si el navegador no puede */
export async function renderShareCard(card: ShareCard): Promise<string | null> {
  try {
    const { fonts } = card.brand;
    // Las letras de la marca se cargan bajo demanda: sin esperar, saldrían con la del sistema
    await Promise.all([document.fonts?.load(`800 100px ${fonts.display}`), document.fonts?.load(`700 100px ${fonts.body}`)]).catch(() => undefined);
    const svg = sizedSvg(card.brand.logoHorizontalSvg || card.brand.logoSvg);
    const img = svg && (await loadImage(svg.src));
    const paint = (logo: Parameters<typeof draw>[2]) => {
      const canvas = document.createElement('canvas');
      canvas.width = SHARE_WIDTH;
      canvas.height = SHARE_HEIGHT;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      draw(ctx, card, logo);
      return canvas.toDataURL('image/jpeg', 0.92);
    };
    try {
      return paint(svg && img ? { img, ratio: svg.ratio } : null);
    } catch {
      // Un logo con contenido externo bloquea el canvas: se repite con el nombre de la marca
      return paint(null);
    }
  } catch {
    return null;
  }
}

/** La imagen como fichero, para la hoja de compartir del móvil */
export function shareFile(dataUrl: string, name: string): File {
  const bin = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
  return new File([Uint8Array.from(bin, (ch) => ch.charCodeAt(0))], name, { type: 'image/jpeg' });
}
