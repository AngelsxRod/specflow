---
id: '006'
title: Selector de agentes y soporte de OpenCode
status: draft
phase: 2
created: '2026-12-04'
---
# Selector de agentes y soporte de OpenCode

## Problema

El selector de `specflow init` es un multiselect plano con cuatro agentes (claude, codex, gemini, cursor) que no dice dónde escribe cada uno ni que varios agentes comparten la carpeta `.agents/skills`. El usuario quiere un selector «al estilo `npx skills add`»: con búsqueda, un grupo **Universal (`.agents/skills`)** siempre incluido y un grupo de **Agentes adicionales** con la ruta junto a cada nombre. También quiere soporte para **OpenCode** y que sumar un agente nuevo sea «solo una entrada en una tabla».

## Resultado esperado

- `specflow init` interactivo muestra, después de la pregunta de alcance (spec 005), un multiselect con búsqueda:
  - Grupo **Universal (`.agents/skills`)**: siempre incluido; lista los agentes que leen esa carpeta.
  - Grupo **Agentes adicionales**: se eligen uno a uno; cada opción muestra su ruta, por ejemplo `Claude Code (.claude/skills)`.
  - Atajos: ↑↓ mover, espacio seleccionar, ctrl+a seleccionar todo, enter confirmar; escribir filtra la lista.
  - Al confirmar, un resumen «Seleccionados: …».
- Las rutas mostradas dependen del alcance: en global se muestran las de usuario (`~/.claude/skills`…).
- **OpenCode** se suma a claude, codex, gemini y cursor: skill, comandos `/specflow-*` y MCP en `opencode.json` (proyecto) o `~/.config/opencode/` (global).
- Cada agente se describe con **una entrada en una tabla** (nombre, etiqueta, grupo, rutas por alcance, formato de comandos, guía y MCP); `projectFiles`, el selector, `--agents`, la validación del esquema y la documentación se derivan de esa tabla.
- `--agents a,b,c` sigue funcionando sin menú; acepta `opencode`.

## Criterios de aceptación

- [ ] **CA-1** El selector muestra los grupos Universal y Agentes adicionales, con la ruta junto a cada agente adicional (prueba del render del prompt).
- [ ] **CA-2** Escribir texto filtra las opciones; ↑↓, espacio, ctrl+a y enter hacen lo descrito; al confirmar se imprime «Seleccionados: …» (prueba del prompt con entradas simuladas).
- [ ] **CA-3** Los agentes universales quedan incluidos aunque el usuario no marque ninguno adicional.
- [ ] **CA-4** `specflow init --agents opencode --yes` crea `.agents/skills/specflow/` (o la ruta que confirme el plan), los comandos de OpenCode y la entrada `mcp.specflow` en `opencode.json` sin borrar el resto; una segunda ejecución deja todo `unchanged`.
- [ ] **CA-5** Con `--scope global`, OpenCode escribe en `~/.config/opencode/` (test con `HOME` temporal).
- [ ] **CA-6** Añadir un agente de prueba a la tabla basta para que aparezca en el selector, en `--agents`, en el esquema de la config y en `projectFiles` (test que lo comprueba).
- [ ] **CA-7** `--agents a,b,c` no abre el menú; los snapshots de los agentes actuales no cambian salvo lo que la spec pide.
- [ ] **CA-8** La documentación de referencia lista OpenCode, el selector y la tabla de rutas por agente y alcance.

## Fuera de alcance

- Agentes distintos de OpenCode (Amp, Windsurf, Copilot…), salvo mostrarlos en el grupo Universal si se decide así (ver preguntas).
- Plugins del repo (`plugins/`, `.claude-plugin/`) para OpenCode.
- Cambios en el alcance de instalación (spec 005).

## Seguridad (OWASP)

- **A01**: las rutas de la tabla son relativas a la raíz del proyecto o a `homedir()` y pasan por `safeJoin`; una entrada de la tabla no puede escribir fuera.
- **A05**: la fusión en `opencode.json` toca solo `mcp.specflow` y no escribe si el JSON existente no se puede interpretar.
- **A06 (dependencias)**: si el selector necesita otra librería, se elige una mantenida y se fija su versión; preferible un prompt propio sobre `@clack/core`, que ya se instala como dependencia de `@clack/prompts` y pasaría a ser directa.

## Impacto

| Área | Cambio |
| --- | --- |
| API | `--agents` acepta `opencode`; el esquema `agentSchema` se genera desde la tabla |
| Datos / migraciones | `specflow.config.json` y la config de usuario pueden incluir `opencode`; sin migración |
| Interfaz | Nuevo selector con grupos, búsqueda y resumen |
| Documentación | Referencia de la CLI y guía de agentes |
| Permisos | Escritura en `opencode.json`, `.opencode/` y `~/.config/opencode/` |

## Contexto

- `packages/cli/src/init.ts` (`ask`, `AGENT_LABELS`, `parseAgents`), `packages/core/src/schema.ts` (`AGENTS`), `packages/adapters/src/agents.ts` (`projectFiles`, un `switch` por agente) y los snapshots de `packages/adapters`.
- `@clack/prompts` 1.9.0 tiene `groupMultiselect` (grupos, sin búsqueda) y `autocompleteMultiselect` (búsqueda, sin grupos); ninguno tiene ctrl+a ni grupo fijo. El plan decidirá entre un prompt propio sobre `@clack/core` u otra librería, y lo justificará.
- Quién lee `.agents/skills` (fuentes no oficiales coinciden, falta confirmar en la doc. de cada agente durante el plan): Codex (oficial), Amp, OpenCode, Cursor y Gemini CLI. Claude Code no la lee (usa `.claude/skills`).
- OpenCode: MCP en `opencode.json` bajo `mcp.<nombre>` con `"type": "local"` y `command` como array; comandos en `.opencode/commands/*.md`; skills en `.opencode/skills/`; config global en `~/.config/opencode/`.
- Depende de la spec 005 (alcance): se implementa después.

## Preguntas abiertas

- [ ] ¿El grupo Universal muestra solo los agentes que specflow configura (Codex, OpenCode, Cursor, Gemini CLI) o también otros que leen la carpeta aunque specflow no les escriba comandos ni MCP (Amp…)?
- [ ] Elegir un agente universal, ¿instala además sus comandos, guía y MCP, o el grupo Universal solo pone el skill en `.agents/skills` y los extras van aparte?
- [ ] Si un agente lee `.agents/skills` **y** su carpeta propia (OpenCode `.opencode/skills`, Gemini `.gemini/skills`), ¿escribimos solo en `.agents/skills` para no duplicar el skill?
- [ ] ¿Se acepta un prompt propio sobre `@clack/core` (sin dependencia nueva) como alternativa preferida, o prefieres probar primero otra librería?
