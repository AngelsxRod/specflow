---
title: CLI
description: Todos los comandos de specflow.
---

```bash
npx specflow [opciones globales] <comando>
```

## Opciones globales

| Opción | Descripción |
| --- | --- |
| `-C, --cwd <dir>` | Raíz del proyecto (por defecto, el directorio actual) |
| `--json` | Salida en JSON. Úsala desde agentes y scripts |
| `-V, --version` | Versión |

Los errores se escriben en stderr y el proceso sale con código `1`.

## Proyecto

| Comando | Qué hace |
| --- | --- |
| `init [-a claude,codex,gemini,cursor] [-l es\|en] [--specs-dir specs] [-y]` | Crea la configuración, la carpeta de specs, `PROGRESS.md` y los archivos de cada agente. Idempotente |
| `sync` | Regenera los archivos de los agentes configurados |
| `progress` | Reescribe la tabla de estado de `PROGRESS.md` |
| `mcp [--root <dir>]` | Inicia el servidor MCP por stdio |

## Specs

| Comando | Qué hace |
| --- | --- |
| `new <slug> [-t título] [-p fase] [--ticket id]` | Crea `specs/<id>-<slug>/spec.md` en `draft` |
| `list` (`ls`) | Tabla de specs |
| `status` | Tabla de specs y siguiente paso sugerido |
| `show <id>` | Muestra una spec |
| `add <id> plan\|tasks` | Crea `plan.md` o `tasks.md` desde la plantilla |
| `check [id]` | Valida una spec o todas; sale con `1` si hay errores |

`<id>` acepta `001`, `1` o el nombre de la carpeta (`001-sin-autocompletado`).

## Estados

| Comando | Transición | Comprobaciones |
| --- | --- | --- |
| `approve <id>` | → `approved` | Hay criterios y no quedan preguntas abiertas |
| `start <id>` | → `in-progress` | Spec aprobada, existen `plan.md` y `tasks.md` |
| `finish <id>` | → `done` | Todos los criterios y tareas marcados |
| `set-status <id> -s <estado>` | Cualquiera | Las del estado destino |

Todos aceptan `-f, --force` para saltarse las comprobaciones.

## Tareas y criterios

| Comando | Qué hace |
| --- | --- |
| `next [id]` | Siguiente tarea pendiente, o qué hacer si no hay ninguna |
| `done-task <id> <n> [--undo]` | Marca la tarea `n` de `tasks.md` |
| `check-criterion <id> <CA-x> [--undo]` | Marca un criterio de aceptación como verificado |

## Ejemplo para agentes

```bash
npx specflow next --json
```

```json
{
  "hint": "Implementa la tarea 2 de 001.",
  "spec": { "id": "001", "title": "Sin autocompletado", "status": "in-progress", "...": "..." },
  "task": { "index": 2, "line": 5, "done": false, "text": "feat: desactiva el autocompletado — CA-1" }
}
```
