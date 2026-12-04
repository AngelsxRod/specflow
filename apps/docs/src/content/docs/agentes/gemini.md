---
title: Gemini CLI
description: Usa specflow en Gemini CLI como extensión o con archivos del proyecto.
---

:::note
Primero instala el comando `specflow` ([instalación](/specflow/guias/instalacion/)): los comandos y el servidor MCP lo usan.
:::

## Opción A: extensión

La extensión vive en `plugins/gemini` del repositorio:

```bash
git clone https://github.com/AngelsxRod/specflow ~/.specflow
gemini extensions link ~/.specflow/plugins/gemini
```

Aporta los comandos `/specflow:<paso>`, el contexto `GEMINI.md` con las reglas del flujo y el servidor MCP. Para actualizarla: `git -C ~/.specflow pull`.

## Opción B: archivos del proyecto

```bash
specflow init --agents gemini
```

| Archivo | Contenido |
| --- | --- |
| `.agents/skills/specflow/` | La skill, compartida con los demás agentes universales (Gemini CLI lee `.agents/skills`) |
| `.gemini/commands/specflow/*.toml` | Los comandos `/specflow:<paso>` (el texto del usuario llega como `{{args}}`) |
| `GEMINI.md` | Bloque con las reglas del flujo |
| `.gemini/settings.json` | `mcpServers.specflow` (se conservan tus otros ajustes) |

## Uso

```text
/specflow:specify agregar un datepicker propio
/specflow:status
```
