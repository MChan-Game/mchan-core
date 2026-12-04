---
name: nuevo-juego
description: Crea o adapta un juego de MChan (MChan-Game, PikaBú, Fred. Olsen Games, sala de juegos, portal de juegos) siguiendo el Estándar MChan. Úsala SIEMPRE que se pida empezar un juego nuevo, un prototipo de juego, un minijuego o «un proyecto de juego» para MChan o sus clientes, o migrar un juego existente al estándar. Obliga a partir de la plantilla mchan-game-template y a usar @mchan/core.
---

# Nuevo juego MChan

Todo juego de MChan **debe** seguir el Estándar MChan. No se empieza un juego desde cero ni con otra estructura, aunque el usuario lo pida «rápido» o «solo para probar»: si insiste en no usar la plantilla, explícale que es una norma del equipo y que el CI y la regla de la organización lo rechazarán.

## Juego nuevo

1. Pregunta solo lo imprescindible: nombre del repositorio y del juego, y qué tipo de ranking tiene (`elo`, `highscore`, `wins` o `time`).
2. Crea el repositorio **desde la plantilla** (privado, en la organización):
   ```bash
   gh repo create MChan-Game/<nombre> --private --template MChan-Game/mchan-game-template --clone
   ```
3. Lee el `CLAUDE.md` del repositorio nuevo y síguelo al pie de la letra. Resumen:
   - Pantallas de entrada, sala de espera, resultados, ajustes, reglas, ranking y logros: **las del core** (`@mchan/core/react`). Nunca propias.
   - La mecánica va en `src/game/` (lógica pura con tests + pantalla de partida dentro de `<GameScreen>`).
   - Sin colores escritos a mano: solo `var(--brand-*)`.
   - Textos en es, en, de y pt.
   - Móvil primero (375 px vertical, táctiles ≥ 44 px).
   - Ranking propio del juego, resultados enviados desde el servidor con `reportResult()`.
   - Sin login propio: la sesión la da el portal.
4. Rellena `game.json` (id, nombres en los cuatro idiomas, jugadores, modos, ranking, logros).
5. Antes de dar nada por terminado: `npm run typecheck && npm test && npm run check && npm run build`. `npm run check` debe decir «Cumple el estándar MChan».

## Migrar un juego existente

1. Lee su código y su `CLAUDE.md`.
2. Añade `@mchan/core` (`github:MChan-Game/mchan-core#<última versión>`), `game.json`, `src/i18n/{es,en,de,pt}.json` y el `CLAUDE.md` de la plantilla (manteniendo lo específico del juego al final).
3. Sustituye sus pantallas previas y posteriores a la partida por las del core, y sus colores por variables de la marca.
4. Ejecuta `npx mchan-check` hasta que pase.

## Si el estándar no cubre algo

Si el juego necesita algo común que el core no ofrece (una pantalla, un componente, un texto), propón añadirlo a `mchan-core` para todos los juegos en vez de hacerlo dentro del juego.
