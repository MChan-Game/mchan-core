# Ficha del proyecto — mchan-core

> Ficha viva. Claude la lee al empezar cada sesión (importada desde `CLAUDE.md`). Sin secretos.

## Qué es

Paquete común (`@mchan/core`) que usan el portal y todos los juegos: marcas, estilos, pantallas comunes en React, idiomas, filtro de contenido, contrato portal–juego, SDK y cliente de servidor. **Cualquier cambio afecta a todos.**

- **Repositorio:** MChan-Game/mchan-core — **público temporalmente** (plan Free de GitHub); al pasar a GitHub Team volver a privado, crear el secreto `MCHAN_CORE_TOKEN` y la regla `mchan-standard`.
- **Versión:** v0.8.0 (etiquetas v0.2.1 … v0.8.0). Historial en `CHANGELOG.md`.
- Se instala con `npm install github:MChan-Game/mchan-core#vX.Y.Z` (actualiza el lockfile).

## Qué contiene

- `brands/` — `mchan`, `fredolsen`, `pikabu` (`brand.json` + logos). `npm run brands` genera `src/brand/brands.generated.ts`.
- `src/contract` — `game.json` (`gameManifestSchema`), sesión (`signSession`/`verifySession`), resultados, rutas del portal.
- `src/sdk` — `getSession`, `portalUrl`, `backToPortal`, `fetchRanking`, `fetchAchievements`.
- `src/server` — `createPortalClient().reportResult()`, `verifySession`.
- `src/react` — `MchanProvider`, `useMchan`, `GameShell` (rules, settings, hideHeader, headerExtra), `EntryScreen` (cover, onQuick/onCreate/onJoin/onSolo, extraActions, extra), `WaitingRoom`, `GameScreen`, `ResultsScreen` (ranking, achievements, stats, highlights, shareText), `toast`/`Toaster`, `Button`…
- `src/react/SharedScreen.tsx` — modo pantalla compartida (tele/PC no jugadora + móviles): código, QR (`QrCode`), jugadores, empezar y sitio para la partida; `joinUrl` en `src/sdk`.
- `src/cards` (`SpanishSuit`, `SPANISH_SUITS`, `SPANISH_RANKS`) y `src/react/SpanishCard.tsx` — baraja española en SVG para juegos de cartas (arte `mchan-art`).
- `src/i18n`, `src/filter`, `src/ranking` (ELO), `styles/mchan.css` (clases `mc-*`).
- `bin/mchan-check.mjs` — comprobador del estándar (game.json, core, colores salvo ficheros `mchan-art`, idiomas, workspaces).
- `claude/skills/nuevo-juego` — copia antigua; la oficial está en MChan-Game/mchan-claude.

## Cómo trabajar

`npm run typecheck && npm test && npm run build`, subir `version`, `CHANGELOG.md`, etiquetar `vX.Y.Z`, y actualizar plantilla, portal y juegos.

## Pendiente

- [ ] Volver a privado (GitHub Team).
- [ ] Texto del botón «solo» configurable (hoy siempre «Contra la máquina»; los juegos de un jugador usan `extraActions`).
- [ ] Cronología/repetición de partidas comunes.
- [x] `mchan-check` exige `PROYECTO.md` (v0.5.0).
