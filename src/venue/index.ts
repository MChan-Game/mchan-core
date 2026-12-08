import { LANGS, type Lang } from '../i18n/langs.js';

/**
 * Tipo de uso de una instalación del portal: dónde están los jugadores.
 * El código es el mismo para todos; solo cambian el vocabulario y la conexión.
 */
export const VENUE_KINDS = ['ship', 'plane', 'vehicle', 'hotel', 'venue', 'event', 'custom'] as const;
export type VenueKind = (typeof VENUE_KINDS)[number];

/**
 * Palabras que dependen del uso. En los textos se escriben como `{@site}`, `{@thisSession}`…
 * - site / sites: la instalación (barco, avión, autobús, hotel, local…)
 * - siteCode: su identificador (IMO, matrícula, código…)
 * - session / sessions: el periodo con ranking propio (travesía, trayecto, estancia…)
 * - thisSession: «Esta travesía», «Este trayecto» (con su artículo, que cambia con el género)
 * - here: «de este barco», «de este hotel» (para frases como «Jugadores {@here}»)
 * - player / players: quién juega (pasajero, viajero, huésped…)
 * - staff: quién gestiona la instalación (tripulación, personal…)
 */
export const VENUE_TERMS = ['site', 'sites', 'siteCode', 'session', 'sessions', 'thisSession', 'here', 'player', 'players', 'staff'] as const;
export type VenueTerm = (typeof VENUE_TERMS)[number];
export type VenueVocabulary = Record<VenueTerm, string>;

/** Cómo se conecta la instalación con la central */
export type VenueConnectivity =
  /** Con cortes (barco, autobús): se actualiza en su ventana o cuando se pide */
  | 'intermittent'
  /** Siempre conectada (hotel, local): se actualiza en cuanto hay versión nueva */
  | 'online'
  /** Sin equipo propio: la instalación vive en la nube */
  | 'cloud';

/** Uso de una marca: tipo, conexión y, si hace falta, palabras propias que pisan las del tipo */
export interface Venue {
  kind: VenueKind;
  connectivity: VenueConnectivity;
  /** Palabras propias por idioma (obligatorias todas con kind «custom») */
  terms?: Partial<Record<Lang, Partial<VenueVocabulary>>>;
}

type Presets = Record<Exclude<VenueKind, 'custom'>, Record<Lang, VenueVocabulary>>;

/** Vocabulario de cada tipo en los cuatro idiomas */
export const VENUE_PRESETS: Presets = {
  ship: {
    es: { site: 'Barco', sites: 'Barcos', siteCode: 'IMO', session: 'Travesía', sessions: 'Travesías', thisSession: 'Esta travesía', here: 'de este barco', player: 'Pasajero', players: 'Pasajeros', staff: 'Tripulación' },
    en: { site: 'Ship', sites: 'Ships', siteCode: 'IMO', session: 'Voyage', sessions: 'Voyages', thisSession: 'This voyage', here: 'on this ship', player: 'Passenger', players: 'Passengers', staff: 'Crew' },
    de: { site: 'Schiff', sites: 'Schiffe', siteCode: 'IMO', session: 'Überfahrt', sessions: 'Überfahrten', thisSession: 'Diese Überfahrt', here: 'an Bord', player: 'Passagier', players: 'Passagiere', staff: 'Crew' },
    pt: { site: 'Navio', sites: 'Navios', siteCode: 'IMO', session: 'Viagem', sessions: 'Viagens', thisSession: 'Esta viagem', here: 'deste navio', player: 'Passageiro', players: 'Passageiros', staff: 'Tripulação' },
  },
  plane: {
    es: { site: 'Avión', sites: 'Aviones', siteCode: 'Matrícula', session: 'Vuelo', sessions: 'Vuelos', thisSession: 'Este vuelo', here: 'de este vuelo', player: 'Pasajero', players: 'Pasajeros', staff: 'Tripulación' },
    en: { site: 'Aircraft', sites: 'Aircraft', siteCode: 'Registration', session: 'Flight', sessions: 'Flights', thisSession: 'This flight', here: 'on this flight', player: 'Passenger', players: 'Passengers', staff: 'Cabin crew' },
    de: { site: 'Flugzeug', sites: 'Flugzeuge', siteCode: 'Kennzeichen', session: 'Flug', sessions: 'Flüge', thisSession: 'Dieser Flug', here: 'auf diesem Flug', player: 'Passagier', players: 'Passagiere', staff: 'Crew' },
    pt: { site: 'Avião', sites: 'Aviões', siteCode: 'Matrícula', session: 'Voo', sessions: 'Voos', thisSession: 'Este voo', here: 'deste voo', player: 'Passageiro', players: 'Passageiros', staff: 'Tripulação' },
  },
  vehicle: {
    es: { site: 'Vehículo', sites: 'Vehículos', siteCode: 'Matrícula', session: 'Trayecto', sessions: 'Trayectos', thisSession: 'Este trayecto', here: 'de este vehículo', player: 'Viajero', players: 'Viajeros', staff: 'Personal' },
    en: { site: 'Vehicle', sites: 'Vehicles', siteCode: 'Plate', session: 'Trip', sessions: 'Trips', thisSession: 'This trip', here: 'on this vehicle', player: 'Traveller', players: 'Travellers', staff: 'Staff' },
    de: { site: 'Fahrzeug', sites: 'Fahrzeuge', siteCode: 'Kennzeichen', session: 'Fahrt', sessions: 'Fahrten', thisSession: 'Diese Fahrt', here: 'in diesem Fahrzeug', player: 'Fahrgast', players: 'Fahrgäste', staff: 'Personal' },
    pt: { site: 'Veículo', sites: 'Veículos', siteCode: 'Matrícula', session: 'Trajeto', sessions: 'Trajetos', thisSession: 'Este trajeto', here: 'deste veículo', player: 'Viajante', players: 'Viajantes', staff: 'Equipa' },
  },
  hotel: {
    es: { site: 'Hotel', sites: 'Hoteles', siteCode: 'Código', session: 'Semana', sessions: 'Semanas', thisSession: 'Esta semana', here: 'de este hotel', player: 'Huésped', players: 'Huéspedes', staff: 'Personal' },
    en: { site: 'Hotel', sites: 'Hotels', siteCode: 'Code', session: 'Week', sessions: 'Weeks', thisSession: 'This week', here: 'at this hotel', player: 'Guest', players: 'Guests', staff: 'Staff' },
    de: { site: 'Hotel', sites: 'Hotels', siteCode: 'Code', session: 'Woche', sessions: 'Wochen', thisSession: 'Diese Woche', here: 'in diesem Hotel', player: 'Gast', players: 'Gäste', staff: 'Personal' },
    pt: { site: 'Hotel', sites: 'Hotéis', siteCode: 'Código', session: 'Semana', sessions: 'Semanas', thisSession: 'Esta semana', here: 'deste hotel', player: 'Hóspede', players: 'Hóspedes', staff: 'Equipa' },
  },
  venue: {
    es: { site: 'Local', sites: 'Locales', siteCode: 'Código', session: 'Jornada', sessions: 'Jornadas', thisSession: 'Hoy', here: 'de este local', player: 'Cliente', players: 'Clientes', staff: 'Personal' },
    en: { site: 'Venue', sites: 'Venues', siteCode: 'Code', session: 'Day', sessions: 'Days', thisSession: 'Today', here: 'at this venue', player: 'Customer', players: 'Customers', staff: 'Staff' },
    de: { site: 'Standort', sites: 'Standorte', siteCode: 'Code', session: 'Tag', sessions: 'Tage', thisSession: 'Heute', here: 'an diesem Standort', player: 'Gast', players: 'Gäste', staff: 'Personal' },
    pt: { site: 'Local', sites: 'Locais', siteCode: 'Código', session: 'Dia', sessions: 'Dias', thisSession: 'Hoje', here: 'deste local', player: 'Cliente', players: 'Clientes', staff: 'Equipa' },
  },
  event: {
    es: { site: 'Sala', sites: 'Salas', siteCode: 'Código', session: 'Evento', sessions: 'Eventos', thisSession: 'Este evento', here: 'de este evento', player: 'Asistente', players: 'Asistentes', staff: 'Organización' },
    en: { site: 'Room', sites: 'Rooms', siteCode: 'Code', session: 'Event', sessions: 'Events', thisSession: 'This event', here: 'at this event', player: 'Attendee', players: 'Attendees', staff: 'Organisers' },
    de: { site: 'Saal', sites: 'Säle', siteCode: 'Code', session: 'Veranstaltung', sessions: 'Veranstaltungen', thisSession: 'Diese Veranstaltung', here: 'bei dieser Veranstaltung', player: 'Teilnehmer', players: 'Teilnehmer', staff: 'Veranstalter' },
    pt: { site: 'Sala', sites: 'Salas', siteCode: 'Código', session: 'Evento', sessions: 'Eventos', thisSession: 'Este evento', here: 'deste evento', player: 'Participante', players: 'Participantes', staff: 'Organização' },
  },
};

/** Conexión habitual de cada tipo */
export const VENUE_CONNECTIVITY: Record<VenueKind, VenueConnectivity> = {
  ship: 'intermittent', plane: 'intermittent', vehicle: 'intermittent', hotel: 'online', venue: 'online', event: 'online', custom: 'online',
};

/** Uso por defecto (las marcas sin `venue` siguen siendo de barco, como hasta ahora) */
export const DEFAULT_VENUE: Venue = { kind: 'ship', connectivity: 'intermittent' };

/** Crea el uso de un tipo con su conexión habitual */
export const venueOf = (kind: VenueKind, terms?: Venue['terms']): Venue => ({ kind, connectivity: VENUE_CONNECTIVITY[kind], ...(terms ? { terms } : {}) });

/**
 * Vocabulario final en un idioma: las palabras propias pisan las del tipo.
 * «custom» parte del genérico «venue» por si falta alguna.
 */
export function venueTerms(venue: Venue | undefined, lang: Lang): VenueVocabulary {
  const v = venue ?? DEFAULT_VENUE;
  const base = VENUE_PRESETS[v.kind === 'custom' ? 'venue' : v.kind][lang];
  const own = Object.fromEntries(Object.entries(v.terms?.[lang] ?? {}).filter(([, s]) => typeof s === 'string' && s.trim()));
  return { ...base, ...own };
}

/** Variables para los textos: `{@site}`, `{@thisSession}`… y en minúscula `{@site_}` («barco») */
export function venueVars(venue: Venue | undefined, lang: Lang): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, s] of Object.entries(venueTerms(venue, lang))) {
    out[`@${k}`] = s;
    // En alemán los sustantivos van siempre en mayúscula
    out[`@${k}_`] = k === 'siteCode' || lang === 'de' ? s : s.charAt(0).toLocaleLowerCase(lang) + s.slice(1);
  }
  return out;
}

/** Palabras que faltan en un uso «custom» (vacío = completo) */
export function missingVenueTerms(venue: Venue): { lang: Lang; term: VenueTerm }[] {
  if (venue.kind !== 'custom') return [];
  const out: { lang: Lang; term: VenueTerm }[] = [];
  for (const l of LANGS) for (const t of VENUE_TERMS) if (!venue.terms?.[l]?.[t]?.trim()) out.push({ lang: l, term: t });
  return out;
}
