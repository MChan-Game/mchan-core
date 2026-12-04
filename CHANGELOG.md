# Cambios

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
