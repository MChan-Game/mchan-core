import { describe, expect, it } from 'vitest';
import { fitSize, mostReadable, shareFile, shareHeadline, shareValue, sizedSvg } from '../src/share/card.js';
import { brandIds, getBrand } from '../src/index.js';

describe('imagen para compartir', () => {
  it('solo hay victoria si había rivales', () => {
    expect(shareHeadline(1, 4)).toBe('win');
    expect(shareHeadline(2, 4)).toBe('place');
    expect(shareHeadline(1, 1)).toBe('score');
  });

  it('la cifra solo sale si es positiva', () => {
    expect(shareValue('highscore', 84, 'm')).toBe('84 m');
    expect(shareValue('elo', 30)).toBe('30');
    expect([shareValue('elo', 0), shareValue('elo', -175), shareValue('elo')]).toEqual([undefined, undefined, undefined]);
  });

  it('el texto largo se encoge hasta caber y nunca baja del mínimo', () => {
    expect(fitSize(200, 900, 64)).toBe(64);
    expect(fitSize(2000, 900, 64)).toBe(45);
    expect(fitSize(9000, 900, 64)).toBe(24);
  });

  it('los logos de todas las marcas llevan tamaño para el canvas', () => {
    for (const id of brandIds()) {
      const s = sizedSvg(getBrand(id).logoHorizontalSvg)!;
      expect(s.ratio, id).toBeGreaterThan(1);
      expect(decodeURIComponent(s.src), id).toMatch(/<svg[^>]* width="\d+" height="\d+"/);
    }
    expect(sizedSvg('<svg></svg>')).toBeNull();
    const own = decodeURIComponent(sizedSvg('<svg width="10" height="5" viewBox="0 0 20 10"></svg>')!.src);
    expect(own.match(/ width=/g)).toHaveLength(1);
  });

  it('el titular usa el color de marca que mejor se lee', () => {
    const { colors: f } = getBrand('fredolsen');
    const { colors: m } = getBrand('mchan');
    expect(mostReadable([f.accent, f.highlight], f.background)).toBe(f.highlight);
    expect(mostReadable([m.accent, m.highlight], m.background)).toBe(m.accent);
  });

  it('la imagen se convierte en un fichero JPEG', async () => {
    const f = shareFile(`data:image/jpeg;base64,${btoa('hola')}`, 'stop.jpg');
    expect([f.name, f.type, await f.text()]).toEqual(['stop.jpg', 'image/jpeg', 'hola']);
  });
});
