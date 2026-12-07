# mchan-core

Paquete común de todos los juegos MChan (marca blanca, pantallas comunes, idiomas, filtro, contrato con el portal). Lo usan el portal y todos los juegos: **cualquier cambio afecta a todos**.

**Ficha del proyecto:** @PROYECTO.md — qué es, estado, arquitectura, decisiones y pendientes. Mantenerla al día en cada cambio importante.

## Normas

- Comentarios en español, breves.
- Nada específico de un juego ni de un cliente en `src/`. Lo de cada cliente va en `brands/<id>/`.
- `src/index.ts` no puede importar React ni Node: debe funcionar en cualquier juego, también en JavaScript sin React. React solo en `src/react`, Node solo en `src/server`.
- Estilos: solo variables `--brand-*` en `styles/mchan.css`, prefijo de clase `mc-`, diseño primero para móvil en vertical, elementos táctiles ≥ 44 px.
- Nada de «barco», «travesía», «pasajero» o «tripulación» escritos a mano en los textos: usar `{@site}`, `{@thisSession}`, `{@player}`, `{@staff}`… (`src/venue`), que dependen del uso de la marca.
- Todo texto nuevo en los cuatro idiomas (`src/i18n/messages.ts`); el test lo comprueba.
- Cambiar el contrato (`src/contract`) obliga a revisar el portal y `bin/mchan-check.mjs`.
- `src/brand/brands.generated.ts` se genera solo (`npm run brands`); no editarlo.

## Antes de publicar

`npm run typecheck && npm test && npm run build`, subir `version`, apuntar en `CHANGELOG.md` y etiquetar `vX.Y.Z`. Cambio incompatible = versión mayor.
