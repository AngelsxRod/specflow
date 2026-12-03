---
title: Servidor MCP
description: Herramientas, prompts y recursos del servidor MCP de specflow.
---

```bash
npx -y specflow mcp [--root <dir>]
```

Transporte stdio. La raíz del proyecto se elige en este orden: `--root`, la primera *root* `file://` que anuncie el cliente, `$CLAUDE_PROJECT_DIR` y el directorio de trabajo.

## Herramientas

| Herramienta | Argumentos | Qué hace |
| --- | --- | --- |
| `spec_list` | — | Lista las specs con estado, criterios y tareas |
| `spec_get` | `id` | Resumen y contenido de `spec.md` |
| `spec_create` | `slug`, `title?`, `phase?`, `ticket?` | Crea una spec en `draft` |
| `spec_scaffold` | `id`, `file` (`plan`\|`tasks`) | Crea `plan.md` o `tasks.md` |
| `spec_check` | `id?` | Errores y avisos de estructura |
| `spec_set_status` | `id`, `status` | Cambia el estado si se cumplen las condiciones |
| `task_next` | `id?` | Siguiente tarea o siguiente paso |
| `task_complete` | `id`, `index`, `done?` | Marca o desmarca una tarea |
| `criteria_mark` | `id`, `criterion`, `done?` | Marca o desmarca un criterio (`CA-2`) |
| `progress_sync` | — | Regenera la tabla de `PROGRESS.md` |

Las herramientas de solo lectura declaran `readOnlyHint`. Los errores (spec inexistente, transición no permitida) vuelven como resultado con `isError: true`, con un mensaje en español.

## Prompts

`specify`, `plan`, `tasks`, `implement`, `verify` y `status`, con un argumento opcional `input`. Son las mismas instrucciones que los comandos de cada agente.

## Recursos

`specflow://workflow/<paso>`: el Markdown de cada paso.

## Seguridad

- Solo lee y escribe dentro de la raíz del proyecto; cualquier ruta que intente salir (`..`) se rechaza.
- Los slugs e ids se validan con zod antes de tocar el disco.
- No ejecuta comandos ni hace peticiones de red.
