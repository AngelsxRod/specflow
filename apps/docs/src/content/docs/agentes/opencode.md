---
title: OpenCode
description: Usa specflow en OpenCode con la skill compartida, comandos y MCP.
---

:::note
Primero instala el comando `specflow` ([instalación](/specflow/guias/instalacion/)): los comandos y el servidor MCP lo usan.
:::

OpenCode es un agente **universal**: lee la skill de la carpeta compartida `.agents/skills`, así que `specflow init` la escribe una sola vez aunque elijas también Codex o Gemini CLI.

```bash
specflow init --agents opencode
```

| Archivo | Contenido |
| --- | --- |
| `.agents/skills/specflow/` | La skill y las instrucciones de cada paso (compartida con los demás agentes universales) |
| `.opencode/commands/specflow-*.md` | Los comandos `/specflow-<paso>` (el texto del usuario llega como `$ARGUMENTS`) |
| `AGENTS.md` | Bloque con las reglas del flujo; el resto del archivo no se toca |
| `opencode.json` | `mcp.servers.specflow` (`"type": "local"`, `"command": ["specflow", "mcp"]`); se conservan tus otros ajustes |

Con `--scope global` los mismos archivos van a `~/.agents/skills/specflow/` y `~/.config/opencode/` (`commands/`, `AGENTS.md` y `opencode.json`).

:::caution[Versiones de OpenCode]
specflow usa la forma actual de la configuración MCP (`mcp.servers.<nombre>`). Si tu versión de OpenCode espera los servidores directamente bajo `mcp`, mueve la entrada `specflow` a mano o regístrala con `opencode mcp add specflow -- specflow mcp`.
:::

## Uso

```text
/specflow-specify agregar un datepicker propio
/specflow-status
```
