---
title: CLI
description: Todos los comandos de specflow.
---

```bash
specflow [opciones globales] <comando>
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
| `init [-s project\|global] [-a claude,codex,gemini,cursor] [-l es\|en] [--specs-dir specs] [-y]` | Con alcance `project` (por defecto) crea la configuración, la carpeta de specs, `PROGRESS.md` y los archivos de cada agente. Con `global` instala los agentes en tu configuración de usuario. Idempotente |
| `sync [-s project\|global]` | Regenera los archivos de los agentes del alcance indicado (por defecto `project`) |
| `progress` | Reescribe la tabla de estado de `PROGRESS.md` |
| `mcp [--root <dir>]` | Inicia el servidor MCP por stdio |

### Alcance de instalación

`-s, --scope` decide dónde escribe `init`:

- **`project`** (por defecto): solo dentro de la raíz del proyecto. Se niega si la raíz es tu carpeta personal (`$HOME`) o una carpeta que la contiene (`/`, `/home`…), también a través de enlaces simbólicos: los archivos de los agentes se aplicarían a todos tus proyectos. Si encuentra restos de una instalación así, los lista para que los borres.
- **`global`**: escribe en la configuración de usuario de cada agente (ver [Instalación](/specflow/guias/instalacion/#alcance-proyecto-o-global)) y guarda los agentes en `$XDG_CONFIG_HOME/specflow/config.json` (por defecto `~/.config/specflow/config.json`). No crea `specflow.config.json`, `specs/` ni `PROGRESS.md`.

Un agente se instala en un solo alcance: `init` y `sync` fallan sin escribir nada si el agente ya está en el otro. Con `--json`, `init` y `sync` devuelven `{ scope, files, notes }` (`init` añade `config`); `notes` lleva los avisos, por ejemplo lo que Cursor no permite instalar en global.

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
specflow next --json
```

```json
{
  "hint": "Implementa la tarea 2 de 001.",
  "spec": { "id": "001", "title": "Sin autocompletado", "status": "in-progress", "...": "..." },
  "task": { "index": 2, "line": 5, "done": false, "text": "feat: desactiva el autocompletado — CA-1" }
}
```
