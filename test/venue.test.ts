import { describe, expect, it } from 'vitest';
import { LANGS, VENUE_KINDS, VENUE_PRESETS, VENUE_TERMS, createTranslator, getBrand, missingVenueTerms, venueOf, venueTerms } from '../src/index.js';

describe('uso (vocabulario por tipo de instalación)', () => {
  it('cada tipo tiene todas las palabras en los cuatro idiomas', () => {
    for (const k of VENUE_KINDS) {
      if (k === 'custom') continue;
      for (const l of LANGS) for (const t of VENUE_TERMS) expect(VENUE_PRESETS[k][l][t], `${k}.${l}.${t}`).toBeTruthy();
    }
  });
  it('sin uso es barco, como hasta ahora', () => {
    const t = createTranslator('es');
    expect(t('ranking.voyage')).toBe('Esta travesía');
    expect(t('search.onboard')).toBe('Jugadores de este barco que también quieren jugar');
    expect(getBrand('fredolsen').venue?.kind).toBe('ship');
  });
  it('los textos cambian con el tipo y las palabras propias pisan las del tipo', () => {
    expect(createTranslator('es', undefined, venueOf('hotel'))('ranking.voyage')).toBe('Esta semana');
    expect(createTranslator('en', undefined, venueOf('vehicle'))('search.onboard')).toBe('Players on this vehicle who also want to play');
    const avion = createTranslator('es', undefined, venueOf('plane'));
    expect(avion('ranking.voyage')).toBe('Este vuelo');
    expect(avion('search.onboard')).toBe('Jugadores de este vuelo que también quieren jugar');
    expect(venueOf('plane').connectivity).toBe('intermittent');
    const bus = venueOf('vehicle', { es: { site: 'Guagua', here: 'de esta guagua' } });
    const t = createTranslator('es', { es: { hi: '¡Hola, {@player_}! Juega en tu {@site_}' }, en: {}, de: {}, pt: {} }, bus);
    expect(t('hi')).toBe('¡Hola, viajero! Juega en tu guagua');
    expect(t('search.onboard')).toBe('Jugadores de esta guagua que también quieren jugar');
    // En alemán no se pasa a minúscula
    expect(venueTerms(venueOf('ship'), 'de').site).toBe('Schiff');
    expect(createTranslator('de', { es: {}, en: {}, de: { x: '{@site_}' }, pt: {} })('x')).toBe('Schiff');
  });
  it('un uso «custom» debe traer todas sus palabras', () => {
    expect(missingVenueTerms(venueOf('ship'))).toEqual([]);
    const c = venueOf('custom', { es: { site: 'Clínica' } });
    expect(c.connectivity).toBe('online');
    expect(missingVenueTerms(c).length).toBe(LANGS.length * VENUE_TERMS.length - 1);
    expect(venueTerms(c, 'es').site).toBe('Clínica');
    expect(venueTerms(c, 'es').session).toBe('Jornada');
  });
});
