// Baraja española de 40 cartas: palos y números comunes a cualquier juego de cartas
export type SpanishSuit = 'oros' | 'copas' | 'espadas' | 'bastos';
export const SPANISH_SUITS: readonly SpanishSuit[] = ['oros', 'copas', 'espadas', 'bastos'];
/** 1 = as, 10 = sota, 11 = caballo, 12 = rey (sin 8 ni 9) */
export const SPANISH_RANKS: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
