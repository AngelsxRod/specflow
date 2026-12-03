---
title: Cursor
description: Reglas, comandos y MCP de specflow para Cursor.
---

:::note
Primero instala el comando `specflow` ([instalación](/specflow/guias/instalacion/)): los comandos y el servidor MCP lo usan.
:::

```bash
specflow init --agents cursor
```

| Archivo | Contenido |
| --- | --- |
| `.cursor/rules/specflow.mdc` | Regla siempre activa con el flujo SDD |
| `.cursor/commands/specflow-<paso>.md` | Comandos `/specflow-specify`, `/specflow-plan`… |
| `.cursor/mcp.json` | Servidor `specflow` con `--root ${workspaceFolder}` |

Activa el servidor en **Settings → MCP** la primera vez.

## Uso

Escribe `/specflow-specify` seguido de la mejora, o pide «¿cuál es el siguiente paso de las specs?».
