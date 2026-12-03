---
title: Codex CLI
description: Usa specflow en Codex como plugin o con skills, AGENTS.md y MCP del proyecto.
---

:::note
Primero instala el comando `specflow` ([instalación](/specflow/guias/instalacion/)): los comandos y el servidor MCP lo usan.
:::

## Opción A: plugin (recomendada)

```bash
codex plugin marketplace add AngelsxRod/specflow
codex plugin add specflow@specflow
```

El plugin comparte carpeta con el de Claude Code (`plugins/specflow`) y aporta la skill **specflow**, los comandos de cada paso y el servidor MCP.

## Opción B: archivos del proyecto

```bash
specflow init --agents codex
```

| Archivo | Contenido |
| --- | --- |
| `.agents/skills/specflow/` | La skill y las instrucciones de cada paso |
| `AGENTS.md` | Un bloque entre `<!-- specflow:start -->` y `<!-- specflow:end -->` con las reglas del flujo; el resto del archivo no se toca |
| `.codex/config.toml` | Tabla `[mcp_servers.specflow]` (solo se añade si no existe) |

Codex solo lee `.codex/config.toml` de proyectos marcados como confiables. Si prefieres configurarlo globalmente:

```bash
codex mcp add specflow -- specflow mcp
```

## Uso

Pide el paso en lenguaje natural («especifica la mejora X», «¿cuál es el siguiente paso de las specs?») o menciona la skill con `$specflow`. Codex leerá las instrucciones del paso y usará las herramientas MCP o, si no están, `specflow … --json`.
