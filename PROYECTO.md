# Ficha del proyecto — mchan-core

> Ficha viva. Claude la lee al empezar cada sesión (importada desde `CLAUDE.md`). Sin secretos.

## Qué es

Paquete común (`@mchan/core`) que usan el portal y todos los juegos: marcas, estilos, pantallas comunes en React, idiomas, filtro de contenido, contrato portal–juego, SDK y cliente de servidor. **Cualquier cambio afecta a todos.**

- **Repositorio:** MChan-Game/mchan-core — **público temporalmente** (plan Free de GitHub); al pasar a GitHub Team volver a privado, crear el secreto `MCHAN_CORE_TOKEN` y la regla `mchan-standard`.
- **Versión:** v0.18.0 (duelos para juegos de un jugador y ranking semanal); antes v0.17.0 (etiquetas v0.2.1 … v0.16.0; la v0.12.0 añade los logros acumulados, la v0.13.0 las insignias junto al avatar, la v0.14.0 la imagen para compartir el resultado, la v0.16.0 `portalUrl()` en tiempo de ejecución y la v0.17.0 la marca completa del portal, para las empresas creadas en la central). Historial en `CHANGELOG.md`.
- Se instala con `npm install github:MChan-Game/mchan-core#vX.Y.Z` (actualiza el lockfile).

## Qué contiene

- `brands/` — `mchan`, `fredolsen`, `pikabu` (`brand.json` + logos). `npm run brands` genera `src/brand/brands.generated.ts`.
- `src/contract` — `game.json` (`gameManifestSchema`), sesión (`signSession`/`verifySession`), resultados, rutas del portal.
- `src/sdk` — `getSession`, `portalUrl`, `backToPortal`, `fetchRanking`, `fetchAchievements`, `fetchPortalBrand`/`cachedPortalBrand` (la marca la da el portal: `MchanProvider` la usa antes que la de `brands/`).
- `src/server` — `createPortalClient().reportResult()`, `verifySession`, `createMatchmaker`/`matchmakingOptions` («Busca Rivales»).
- `src/server/duels.ts` y `src/react/duel.tsx` — duelos: `createDuels({ manifest, create, info, bot, maxMs… })`, `handle(body)` para `POST /api/duel` y `begin(key)` al abrir la partida de cada uno (`progress`, `finish`). Los usan SearchLO, Destello y Toca Rápido.
- `src/react` — `MchanProvider`, `useMchan`, `GameShell` (rules, settings, hideHeader, headerExtra), `EntryScreen` (cover, onQuick/onCreate/onJoin/onSolo, extraActions, extra), `WaitingRoom`, `SearchScreen`, `GameScreen`, `ResultsScreen` (ranking, achievements, stats, highlights, shareText), `toast`/`Toaster`, `Button`…
- `src/react/SharedScreen.tsx` — modo pantalla compartida (tele/PC no jugadora + móviles): código, QR (`QrCode`), jugadores, empezar y sitio para la partida; `joinUrl` en `src/sdk`.
- `src/cards` (`SpanishSuit`, `SPANISH_SUITS`, `SPANISH_RANKS`) y `src/react/SpanishCard.tsx` — baraja española en SVG para juegos de cartas (arte `mchan-art`).
- `src/venue` — uso de la marca (barco, vehículo, hotel, local, evento o propio): vocabulario en los cuatro idiomas y conexión. Los textos usan `{@site}`, `{@thisSession}`…
- `src/i18n`, `src/filter`, `src/ranking` (ELO), `styles/mchan.css` (clases `mc-*`).
- `bin/mchan-check.mjs` — comprobador del estándar (game.json, core, colores salvo ficheros `mchan-art`, idiomas, workspaces).
- `claude/skills/nuevo-juego` — copia antigua; la oficial está en MChan-Game/mchan-claude.

## Cómo trabajar

`npm run typecheck && npm test && npm run build`, subir `version`, `CHANGELOG.md`, etiquetar `vX.Y.Z`, y actualizar plantilla, portal y juegos.

## Pendiente

- [ ] «Busca Rivales»: adoptarlo en la plantilla y en cada juego (PikaBú y La Pocha cambian su versión propia por la común; Los Chinos lo añade). Decidido: solo jugadores del mismo barco (cada barco tiene su servidor en su red interna); si nadie llega, seguir esperando los minutos del `game.json` y luego ofrecer bots.
- [ ] Volver a privado (GitHub Team).
- [ ] Texto del botón «solo» configurable (hoy siempre «Contra la máquina»; los juegos de un jugador usan `extraActions`).
- [ ] Cronología/repetición de partidas comunes.
- [x] `mchan-check` exige `PROYECTO.md` (v0.5.0).
