# Selector de agentes y soporte de OpenCode — Plan

> Referencia: [spec](./spec.md).

## Enfoque

- **Tabla de agentes** (`AGENT_TABLE` en `packages/adapters/src/agents.ts`): cada entrada tiene `id`, `label`, `group` (`universal`, `additional` o `manual`), `location` por alcance (lo que se muestra junto al nombre), `files(workflows, scope)` y `notes(scope)`. `projectFiles`, `scopeNotes`, `parseAgentList` (para `--agents` y la config) y el selector se derivan de ella y aceptan la tabla como parámetro, así un agente nuevo es una entrada más. El esquema de core pasa a aceptar ids de agente como texto (slug); la validación contra la tabla la hace `parseAgentList`, porque core no conoce los adaptadores.
- **Agentes universales** (leen `.agents/skills`, confirmado en la doc. oficial): Codex, OpenCode y Gemini CLI. Reciben el skill solo en `.agents/skills/specflow` (`~/.agents/skills/specflow` en global), más sus comandos, guía y MCP. **Cursor** queda en «Agentes adicionales» (`.cursor/rules`): su documentación de skills no se pudo verificar (la URL oficial redirige a otro dominio), así que conserva sus archivos actuales. **Claude Code** también es adicional (`.claude/skills`).
- **Sin duplicados**: `installFiles(agents, …)` junta las acciones de todos los agentes y quita las repetidas por ruta (el skill universal, el bloque de `AGENTS.md` de Codex y OpenCode); si dos agentes escribieran la misma ruta con contenido distinto, falla.
- **OpenCode**: comandos `/specflow-<paso>` en `.opencode/commands/` (global `~/.config/opencode/commands/`) con frontmatter `description` y `$ARGUMENTS`; guía en `AGENTS.md` (global `~/.config/opencode/AGENTS.md`); MCP en `opencode.json` (global `~/.config/opencode/opencode.json`) bajo `mcp.servers.specflow` = `{ "type": "local", "command": ["specflow", "mcp"] }`, la forma de la doc. actual. Nueva acción `json-set` que fija una clave anidada y conserva el resto.
- **Otro agente (manual)**: id `manual`; solo el skill en `.agents/skills` y una nota con cómo registrar `specflow mcp` a mano.
- **Selector propio sobre `@clack/core`** (`packages/cli/src/agent-picker.ts`). `@clack/prompts` 1.9.0 tiene `groupMultiselect` (sin búsqueda) y `autocompleteMultiselect` (sin grupos ni ctrl+a). Un prompt propio que extiende `Prompt` de `@clack/core` (misma familia, sin dependencia nueva de terceros; ya se instala con `@clack/prompts`, pasa a `devDependencies` directa) da grupos, búsqueda, atajos y el resumen. La lógica (filtro, cursor, selección, ctrl+a, grupo fijo) vive en un modelo puro `AgentPicker` probado sin terminal; el render es una función pura. Los agentes universales aparecen marcados y fijos; los ya instalados en el otro alcance aparecen deshabilitados.

## Archivos

| Archivo | Cambio |
| --- | --- |
| `packages/core/src/schema.ts` | `agentSchema` como slug; fuera `AGENTS` |
| `packages/adapters/src/agents.ts` | `AGENT_TABLE`, `installFiles`, `parseAgentList`, OpenCode, manual |
| `packages/adapters/src/types.ts`, `apply.ts` | Acción `json-set` |
| `packages/cli/src/agent-picker.ts` | Selector |
| `packages/cli/src/init.ts` | Usa la tabla y el selector |
| `packages/cli/package.json` | `@clack/core` |
| Documentación | Página de OpenCode, selector, «Otro agente», tabla de rutas |

## Pruebas

- CA-1, CA-2, CA-3: modelo `AgentPicker` y `renderPicker` (grupos, rutas, filtro, ↑↓, espacio, ctrl+a, enter, resumen, universales fijos) y una prueba del prompt con un stream simulado.
- CA-4, CA-5: `init --agents opencode` en proyecto y en global con `HOME` temporal; `opencode.json` previo se conserva; segunda ejecución `unchanged`.
- CA-6: una tabla con un agente de prueba: aparece en el selector, en `parseAgentList` y en `projectFiles`.
- CA-7: snapshots de claude, codex y cursor sin cambios; los de gemini cambian solo por el skill universal.
- CA-9, CA-10: `init --agents manual` y `--agents codex,opencode,gemini`.
- CA-8: revisión de la documentación y `pnpm docs:build`.

## Riesgos

- OpenCode cambió la forma de `mcp` entre versiones (`mcp.<nombre>` → `mcp.servers.<nombre>`); se sigue la doc. actual y se documenta.
- El render del prompt depende del ancho de la terminal; se prueba el texto sin colores.
