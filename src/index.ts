// Núcleo común de los juegos MChan (sin React ni Node: sirve en cualquier juego)
export * from './brand/index.js';
export * from './i18n/index.js';
export * from './venue/index.js';
export * from './filter/index.js';
export * from './contract/index.js';
export * from './ranking/index.js';
export * from './sdk/index.js';
export { renderShareCard, shareFile, shareHeadline, SHARE_HEIGHT, SHARE_WIDTH, type ShareCard } from './share/card.js';
export { SPANISH_RANKS, SPANISH_SUITS, type SpanishSuit } from './cards/spanish.js';
