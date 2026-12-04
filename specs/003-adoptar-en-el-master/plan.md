# Adoptar specflow en el-master-app — Plan

> Referencia: [spec](./spec.md). Repositorio: `~/Proyectos/draskint/el-master-app`, rama `docs/mejoras-ux-sdd`.

## Enfoque

- **Migración de las 18 specs** con un script de un solo uso (no se commitea): `git mv docs/specs/ux-01-autocompletado docs/specs/001-ux-01-autocompletado` (UX-01…UX-09 → 001–009, SEC-01…SEC-09 → 010–018, el orden de `PROGRESS.md`) y frontmatter con `id`, `title` (lo que va tras «—» en el título), `status: draft`, `phase` (el primer número de «Fase»), `ticket` (`UX-01`) y `created` (fecha del commit que creó la spec). El cuerpo se conserva; solo se quita la línea «Estado», que pasa al frontmatter. La línea de Fase/Orbit/Origen se queda porque guarda datos que el frontmatter no tiene (fases múltiples, Orbit, OWASP, origen).
- **specflow en el proyecto**: `specflow.config.json` con `specsDir: docs/specs`, `lang: es` y agentes `claude` y `codex` (`specflow init --agents claude,codex --yes`): skill, comandos y MCP de Claude Code; skill en `.agents/skills`, bloque en `AGENTS.md` y MCP en `.codex/config.toml` para Codex.
- **Prettier**: el-master formatea Markdown y JSON al hacer commit (lint-staged) y la CI ejecuta `format:check`. Los archivos que specflow regenera (`.claude/skills/specflow/`, `.claude/commands/specflow/`, `.agents/skills/specflow/`, `.mcp.json`) se añaden a `.prettierignore` para que `specflow sync` no deje diferencias. Los bloques que specflow mantiene dentro de archivos propios (`AGENTS.md`, la tabla de `PROGRESS.md`) se envuelven con `<!-- prettier-ignore-start/end -->`: Prettier añadía líneas en blanco y alineaba la tabla, y cada `specflow sync`/`progress` lo deshacía. Las specs y `PROGRESS.md` sí pasan por Prettier; se comprueba que specflow las sigue leyendo después.
- **PROGRESS.md**: la tabla «Tickets» hecha a mano se sustituye por el bloque `<!-- specflow:status:start/end -->` que genera `specflow progress` (con la columna Ticket = `UX-01`). El resto de secciones no cambia; el texto del flujo y `docs/specs/README.md` pasan a citar los comandos de specflow y el nuevo formato de carpeta.

## Archivos (en el-master-app)

| Archivo | Cambio |
| --- | --- |
| `docs/specs/<id>-<slug>/spec.md` | Carpeta renombrada y frontmatter |
| `specflow.config.json` | Nuevo |
| `.claude/skills/specflow/`, `.claude/commands/specflow/`, `.mcp.json` | Claude Code |
| `.agents/skills/specflow/`, `AGENTS.md`, `.codex/config.toml` | Codex |
| `.prettierignore` | Archivos generados por specflow |
| `PROGRESS.md`, `docs/specs/README.md` | Tabla generada y flujo con specflow |

## Pruebas

- CA-1: script de comparación: el cuerpo de cada spec migrada es igual al original salvo la línea «Estado»; `ticket` coincide con el ID original.
- CA-2: `specflow check` sin errores, también después de pasar Prettier.
- CA-3: `git diff` de `PROGRESS.md`: solo cambia la tabla de tickets y el texto del flujo; `specflow progress` es idempotente tras Prettier (sin cambios de contenido).
- CA-4: se cumple al trabajar la Fase 1 con los comandos de specflow; los problemas se anotan como specs nuevas en specflow.
- `pnpm format:check` en el-master en verde.

## Riesgos

- `PROGRESS.md` es temporal en el-master (se borra al cerrar la última fase): al borrarlo, `specflow progress` lo volvería a crear; se decidirá al cerrar.
- Prettier cambia las comillas del frontmatter (`'001'` → `"001"`) y alinea las tablas: specflow lo tolera, pero cada escritura de specflow vuelve a cambiarlo hasta el siguiente commit.
