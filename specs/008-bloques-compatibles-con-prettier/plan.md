# Bloques y tablas compatibles con Prettier — Plan

> Referencia: [spec](./spec.md).

## Enfoque

- **Bloque** (`upsertBlock` en `packages/adapters/src/apply.ts`): se escribe `<!-- specflow:start -->`, línea en blanco, contenido, línea en blanco y `<!-- specflow:end -->`, que es lo que deja Prettier (separa el comentario HTML del Markdown con una línea en blanco). La sustitución entre marcadores sigue igual, así que los bloques antiguos se reescriben al formato nuevo en el siguiente `sync` (CA-3).
- **Tabla** (`statusTable` y `syncProgress` en `packages/core/src/progress.ts`): las columnas se rellenan con espacios hasta el ancho de la celda más larga y la fila separadora usa tantos guiones como ese ancho (mínimo 3), como Prettier. El ancho se mide en caracteres visibles (puntos de código tras normalizar NFC). La tabla va separada de los marcadores por líneas en blanco.
- **Pruebas con Prettier real**: `prettier` (versión fijada) como `devDependency` de la raíz; las pruebas formatean la salida con `prettier.format(…, { parser: "markdown" })` y exigen que no cambie.

## Archivos

| Archivo | Cambio |
| --- | --- |
| `packages/adapters/src/apply.ts` | Bloque con líneas en blanco |
| `packages/core/src/progress.ts` | Tabla alineada y separada de los marcadores |
| `package.json`, `pnpm-lock.yaml` | `prettier` para las pruebas |
| `PROGRESS.md`, `AGENTS.md` de este repo | Regenerados al formato nuevo |
| `apps/docs/src/content/docs/guias/instalacion.md` | Nota sobre Prettier |

## Pruebas

- CA-1: `applyActions` con un bloque, `prettier.format` no cambia el archivo y una segunda ejecución da `unchanged`.
- CA-2: `syncProgress` con varias specs (títulos con tildes), `prettier.format` no cambia el archivo y un segundo `syncProgress` no lo modifica.
- CA-3: un archivo con el bloque o la tabla en el formato antiguo se reescribe al nuevo y sigue habiendo un solo bloque.

## Riesgos

- Títulos con emojis o caracteres de ancho doble: Prettier los mide distinto. Se documenta; el caso normal (español) queda cubierto por las pruebas.
