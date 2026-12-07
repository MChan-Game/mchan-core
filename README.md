# @mchan/core

Núcleo común de todos los juegos MChan. Ver el documento **Estándar MChan**.

| Importación | Qué trae |
|---|---|
| `@mchan/core` | Marcas (`getBrand`, `applyBrand`), idiomas (`createTranslator`), filtro de chat (`createFilter`), contrato (`gameManifestSchema`, `sessionSchema`, `resultReportSchema`), ranking (`eloDeltas`, `sortRanking`) y SDK del navegador (`getSession`, `fetchRanking`, `backToPortal`). Sin React: sirve en cualquier juego. |
| `@mchan/core/react` | Pantallas comunes: `MchanProvider`, `GameShell`, `EntryScreen`, `WaitingRoom`, `GameScreen`, `ResultsScreen` y hojas inferiores. |
| `@mchan/core/server` | Para el servidor del juego (Node): `verifySession`, `signSession`, `createPortalClient().reportResult()`. |
| `@mchan/core/styles.css` | Estilos comunes (solo variables `--brand-*`). |
| `npx mchan-check` | Comprueba que un juego cumple el estándar. Lo ejecuta el CI de cada juego. |

## Instalar en un juego

```bash
npm install github:MChan-Game/mchan-core#v0.1.0
```

Los juegos nuevos no lo instalan a mano: se crean desde [`mchan-game-template`](https://github.com/MChan-Game/mchan-game-template).

## Skill de Claude «nuevo-juego» (obligatoria en cada equipo)

Hace que Claude cree siempre los juegos desde la plantilla y siga el estándar. Instalar una vez por equipo:

```bash
mkdir -p ~/.claude/skills/nuevo-juego && cp claude/skills/nuevo-juego/SKILL.md ~/.claude/skills/nuevo-juego/
```

## Busca Rivales (obligatorio en juegos multijugador)

Botón común de la entrada (modo `quick`) que junta a los jugadores de la instalación (barco, hotel…) que quieren jugar con desconocidos, sin crear sala. Las salas con código quedan para jugar con amigos y familia. Cada barco tiene su propio servidor del juego en su red interna, así que una cola solo reúne a gente del mismo barco.

1. `game.json`: añade `"quick"` a `modes` y, si quieres, `"matchmaking": { "waitMinutes": 3, "gatherSeconds": 10, "bots": true }` (espera máxima, margen para que lleguen más al alcanzar el mínimo, y si se ofrece jugar con bots al agotarse la espera).
2. Servidor (`@mchan/core/server`):
   ```ts
   const opts = matchmakingOptions(manifest);
   const mm = createMatchmaker<Jugador>({
     ...opts,
     onMatch: (jugadores) => crearSalaYEmpezar(jugadores),
     onTimeout: (j) => emitir(j, 'search:timeout'),
     onUpdate: (_k, estado, jugadores) => jugadores.forEach((j) => emitir(j, 'search:status', estado)),
   });
   // al pulsar el botón: mm.join(jugador) · al cancelar o desconectarse: mm.leave(jugador.id)
   ```
3. Cliente: `EntryScreen onQuick` envía la búsqueda y, mientras dura, muestra `SearchScreen` (`waiting`, `startsAt`, `until`, `players`, `timedOut`, `onCancel`, `onRetry`, `onBots`). Al formarse la partida, la sala arranca sola: sin sala de espera ni anfitrión.

El mínimo es el de `players.min` (al menos 2) y la partida arranca al llenar `players.max` o al acabar el margen. `mchan-check` avisa si un juego multijugador con servidor no tiene el modo `quick`.

## Añadir un cliente (marca blanca)

1. Copia `brands/mchan` a `brands/<cliente>` y cambia `brand.json` (el `id` debe coincidir con la carpeta) y los logos SVG. Pon su uso en `venue`: `{ "kind": "hotel", "connectivity": "online" }` (tipos `ship`, `vehicle`, `hotel`, `venue`, `event`, `custom`; sin `venue` es barco). Con `custom`, o para cambiar alguna palabra, añade `terms` por idioma (`site`, `sites`, `siteCode`, `session`, `sessions`, `thisSession`, `here`, `player`, `players`, `staff`).
2. Publica una versión nueva del core.
3. Despliega portal y juegos con `BRAND=<cliente>` (`VITE_BRAND` en los clientes Vite).

Ningún juego cambia.

## Textos que dependen del uso

Ningún texto dice «barco», «travesía» o «pasajero» a mano: se escribe `{@site}`, `{@thisSession}`, `{@player}`… y el traductor pone la palabra del uso de la marca (`{@site_}` en minúscula: «Juega en tu {@site_}» → «Juega en tu barco» / «tu hotel»). Sirve en los textos del core y en los de cada juego.

## Desarrollo

```bash
npm install
npm test        # vitest
npm run typecheck
npm run build   # genera dist/ (también se ejecuta al instalarlo desde GitHub)
```

Publicar una versión: sube `version` en `package.json`, apunta el cambio en `CHANGELOG.md`, y crea la etiqueta `vX.Y.Z` (`git tag v0.2.0 && git push --tags`). Un cambio que rompe a los juegos sube la versión mayor.
