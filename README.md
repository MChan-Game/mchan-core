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

## Añadir un cliente (marca blanca)

1. Copia `brands/mchan` a `brands/<cliente>` y cambia `brand.json` (el `id` debe coincidir con la carpeta) y los logos SVG.
2. Publica una versión nueva del core.
3. Despliega portal y juegos con `BRAND=<cliente>` (`VITE_BRAND` en los clientes Vite).

Ningún juego cambia.

## Desarrollo

```bash
npm install
npm test        # vitest
npm run typecheck
npm run build   # genera dist/ (también se ejecuta al instalarlo desde GitHub)
```

Publicar una versión: sube `version` en `package.json`, apunta el cambio en `CHANGELOG.md`, y crea la etiqueta `vX.Y.Z` (`git tag v0.2.0 && git push --tags`). Un cambio que rompe a los juegos sube la versión mayor.
