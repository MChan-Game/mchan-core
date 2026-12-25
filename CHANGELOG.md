# Cambios

## v0.18.0

- **Duelos para juegos de un jugador:** `createDuels` en `@mchan/core/server` y `useDuel` + `DuelScreens` en `@mchan/core/react`. Dos jugadores reciben el mismo reto a la vez, cada uno en su móvil, y gana quien más puntos saca. Lleva las salas con código, «Busca Rivales», la máquina, el marcador del rival, la espera, los resultados con empates y abandonos, la revancha y el envío al portal. El juego pone el reto, los puntos y cómo juega la máquina. Sin WebSocket: una sola ruta (`POST /api/duel`) consultada cada segundo.
- `ResultsScreen` admite `headline` (p. ej. «¡Empate!») y el podio respeta `position`: dos primeros empatados salen los dos con el 1.
- **Ranking de la semana** en la hoja de Ranking (`RankingScope` admite `week`). Con un portal anterior esa pestaña sale vacía.

## v0.17.0

- **La marca de la empresa, no la de MChan:** `MchanProvider` pide al portal la marca completa (`brandData` de `/api/portal`, la que llega de la central) y la usa en el título, colores, logo e idiomas. Así una empresa creada en la central sale con su nombre aunque no esté en `brands/`. Se guarda para la próxima vez y, mientras llega, se usa la última recibida o la del core con ese id. `fetchPortalBrand`, `cachedPortalBrand` y `PORTAL_API.portal`. Compatible: con un portal anterior o sin respuesta, todo sigue igual. Los juegos no cambian nada: basta con subir el core.

## v0.16.0

- **Una imagen para todas las instalaciones:** el portal abre el juego con `#session=…&portal=<su dirección>` y `portalUrl()` la usa cuando el juego no se construyó con `VITE_PORTAL_URL` (que sigue mandando si está). Así la imagen publicada en el registro sirve en cualquier barco. Solo acepta http(s) y se queda con el origen. Compatible: con un portal anterior todo sigue igual.

## v0.15.0

- Marca **Tagoror** (`brands/tagoror`): la sala de ZD Tech Solutions. Símbolo de círculo de piedras con el agua en el centro, letra Baloo 2 y colores atlánticos (azul mar, agua, tea).

## v0.14.1

- `ResultRow.position` (opcional): el puesto del jugador cuando no es el de la lista. En partidas por equipos o con empate, todos los que ganan llevan el 1, y la imagen para compartir les dice «¡Victoria!». También sale en la lista de resultados.
- La imagen no enseña puntuaciones negativas (ni el cero).

## v0.14.0

- **Imagen para compartir:** «Compartir resultado» abre en `ResultsScreen` una imagen vertical (1080 × 1350) con la marca, el juego, el jugador con su insignia, su puesto, su puntuación y los logros de la partida. Se comparte con la hoja del móvil o se guarda; a bordo, sin https, solo se puede guardar. No salen los rivales. Se dibuja en el móvil, sin servidor, y los juegos no cambian nada: el jugador se reconoce por `id` o `portalId`. Un espectador sigue compartiendo el texto. `ShareSheet` en `@mchan/core/react`, `renderShareCard` y `shareFile` en `@mchan/core`, textos `share.*` en es/en/de/pt.
- La marca puede llevar `website` (opcional): la web pública del cliente, que sale al pie de la imagen y en el texto compartido.
- La fila propia se marca en los resultados también cuando el juego usa `portalId`.
- El logo horizontal de MChan ya no se corta cuando su letra no está disponible.

## v0.13.0

- **Insignias:** un jugador con cuenta elige en el portal un logro y lo luce junto a su avatar. `Avatar` acepta `badge`; `WaitingRoom`, `SharedScreen`, `ResultsScreen` y `RankingSheet` la enseñan solos, sin cambios en el juego, si el `id` de los jugadores es el del portal (si es propio del juego, se pasa `portalId`). `useBadges` en `@mchan/core/react`, `fetchBadges` en el SDK, tipo `PlayerBadge`, `RankingEntry.badge` y ruta `PORTAL_API.badges(ids)`. Compatible: con un portal anterior no sale ninguna.

## v0.12.0

- **Logros acumulados:** un logro del `game.json` puede llevar `goal: { stat, count }` con `stat` = `matches` (partidas jugadas), `wins` (ganadas, posición 1) o `points` (puntos sumados). El portal lo desbloquea solo al llegar a la meta, sin que el juego lo mande. `ACHIEVEMENT_STATS`, `achievementGoalSchema` y la ruta `PORTAL_API.totals(gameId, playerId)` (`{ matches, wins, points }`). Compatible: los logros sin `goal` siguen igual.

## v0.11.0

- Nuevo tipo de uso `plane` (aerolíneas): avión, matrícula, vuelo, pasajeros y tripulación en los cuatro idiomas; conexión con cortes, como los barcos.

## v0.10.0

- **Uso genérico:** el portal ya no es solo para barcos. Cada marca lleva `venue` (opcional): tipo de instalación (`ship`, `vehicle`, `hotel`, `venue`, `event`, `custom`), conexión (`intermittent`, `online`, `cloud`) y palabras propias por idioma. `VENUE_PRESETS` trae el vocabulario de cada tipo en es/en/de/pt (instalación, identificador, sesión, «esta sesión», «de aquí», jugador, personal); `venueTerms`, `venueVars`, `venueOf` y `missingVenueTerms` en `@mchan/core`.
- Los textos usan `{@site}`, `{@thisSession}`, `{@here}`… (con `_` al final, en minúscula salvo en alemán). `createTranslator(lang, juego, venue)` los rellena y `MchanProvider` pasa el `venue` de la marca. `ranking.voyage` y `search.onboard` ya no dicen «barco» ni «travesía» a mano.
- Compatible: sin `venue` todo sigue siendo de barco. Los nombres del contrato (`voyageId`, ámbito `voyage`, `features.voyages`) no cambian; ahora significan «sesión». `fredolsen` declara `venue: ship`.

## v0.9.0

- «Busca Rivales» (antes «Jugar ya»): empareja a los jugadores del barco sin crear sala y arranca la partida sola. `createMatchmaker` y `matchmakingOptions` en `@mchan/core/server` (colas por clave, mínimo/máximo del `game.json`, margen para que lleguen más, espera máxima y aviso al agotarse). `SearchScreen` en `@mchan/core/react` (radar, cuántos buscan, cuenta atrás, cancelar, seguir buscando o jugar con bots). `game.json` acepta `matchmaking: { waitMinutes, gatherSeconds, bots }` (opcional). Textos `search.*` en es/en/de/pt. `mchan-check` avisa si un juego multijugador con servidor no ofrece el modo `quick`.

## v0.8.0

- Modo pantalla compartida (TV + móviles): `SharedScreen` en `@mchan/core/react` (código grande, QR, jugadores conectados, «Empezar» solo con conexión; en `playing`/`results` pinta los `children` del juego). `QrCode`/`qrMatrix` (SVG, dependencia `qrcode-generator`) y `joinUrl(code, { base, param })` en `@mchan/core`. Textos `shared.*` en es/en/de/pt. Primer usuario: Regata.

## v0.7.0

- Baraja española para juegos de cartas: `SpanishCard` en `@mchan/core/react` (SVG propio: marco con pintas, oros/copas/espadas/bastos y figuras) y `SpanishSuit`, `SPANISH_SUITS`, `SPANISH_RANKS` en `@mchan/core`. Nació en La Pocha 2.0.

## v0.6.0

- Diseño moderno en todas las pantallas comunes: fondo con luz de marca, superficies translúcidas con desenfoque, bordes finos, sombras en capas, botones tipo píldora con degradado y brillo, pestañas segmentadas, medallas en el ranking, podio animado, hojas y avisos de cristal y entrada escalonada. Todo con variables de marca; el alto contraste quita las transparencias.
- Nuevas variables `--mc-hair`, `--mc-glass`, `--mc-tint`, `--mc-shadow-sm/lg`, `--mc-r-sm/lg`, `--mc-ease` para que juegos y portal usen el mismo lenguaje.
- Marca `fredolsen`: tipografía Plus Jakarta Sans, fondo más profundo y logo provisional sin solapes.
- Entrada: con un número fijo de jugadores muestra «1 jugador» / «N jugadores».

## v0.5.0

- `mchan-check` exige `PROYECTO.md` (con «Qué es», «Estado» y «Pendiente», sin textos del modelo) y que `CLAUDE.md` lo importe con `@PROYECTO.md`.

## v0.4.0

- Avisos comunes: `toast(texto, { icon, kind })`. Los pinta `GameShell` debajo de la cabecera, con el estilo de la marca. Los juegos no deben tener avisos propios.
- `GameShell`: `settings` para las opciones propias del juego dentro de Ajustes («Opciones del juego»).
- Resultados: en móvil las estadísticas se ven como una tarjeta por jugador; la tabla solo en pantallas anchas.
- Marca nueva `pikabu` (fieltro verde y oro).

## v0.3.1

- Portada: los accesos (reglas, ranking, logros) van justo debajo de las acciones, sin hueco vacío.

## v0.3.0

- `ResultsScreen`: piezas comunes para el final de partida, plegadas en «Ver detalles»:
  - `stats` (`ResultStats`): tabla de estadísticas; el juego da columnas y valores.
  - `highlights`: momentos destacados ya traducidos.
  - `shareText`: botón común «Compartir resultado».
- Textos nuevos `results.details`, `results.highlights`, `results.stats`, `results.share` en los cuatro idiomas.

## v0.2.1

- `EntryScreen`: con `cover` propio (logo) la portada no pinta recuadro de color; el logo queda sobre el fondo de la página.
- `mchan-check`: acepta `@mchan/core` en los paquetes de un monorepo (`client/`, `server/`, `packages/shared/`).

## v0.2.0

- Huecos para juegos complejos (sin romper la API anterior):
  - `GameShell`: `headerExtra`.
  - `EntryScreen`: `player`, `extraActions`, `extra`.
  - `WaitingRoom`: `meId`, `myReady`/`onToggleReady`, `onRemove`, `canStart`, `maxPlayers`, `extraActions`, `aside`; jugadores con `online` y `subtitle`.
  - `ResultsScreen`: `children` (resumen propio) y `rematchLabel`.
- `mchan-check`: los ficheros de arte del juego marcados con `mchan-art` pueden tener colores propios (la interfaz no).

## v0.1.1

- Logo horizontal de Fred. Olsen sin recortar.
- `cover` opcional en game.json.

## v0.1.0

- Marcas `mchan` y `fredolsen` (colores de Fred. Olsen provisionales, a falta del manual de marca).
- Idiomas es/en/de/pt para los textos comunes.
- Filtro de palabras en los cuatro idiomas.
- Contrato portal–juego: `game.json`, sesión firmada y envío de resultados.
- Ranking por juego: `elo`, `highscore`, `wins`, `time`.
- Pantallas comunes en React: entrada, sala de espera, partida, resultados y hojas inferiores.
- `mchan-check`: comprobador del estándar para el CI de los juegos.
