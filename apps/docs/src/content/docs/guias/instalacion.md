---
title: Instalación
description: Prepara un proyecto para trabajar con specflow.
---

## Requisitos

- Node.js 24 o superior.
- Un agente de IA: Claude Code, Codex CLI, OpenCode, Gemini CLI, Cursor u otro compatible con MCP (opcional: la CLI funciona sola).

## 1. Instala el comando `specflow`

specflow no necesita npm. Elige una opción:

### Con curl (Linux y macOS)

```bash
curl -fsSL https://raw.githubusercontent.com/AngelsxRod/specflow/master/install.sh | sh
```

Descarga la última versión de [GitHub Releases](https://github.com/AngelsxRod/specflow/releases), **verifica su SHA-256** y deja:

| Ruta | Contenido |
| --- | --- |
| `~/.specflow/lib/` | `specflow.mjs` (todo empaquetado, sin `node_modules`) y las plantillas |
| `~/.local/bin/specflow` | El comando |

Si `~/.local/bin` no está en tu PATH, el instalador te dice cómo añadirlo. Otras opciones:

```bash
# versión concreta
curl -fsSL https://raw.githubusercontent.com/AngelsxRod/specflow/master/install.sh | sh -s -- --version v0.1.0
# otras carpetas
curl -fsSL …/install.sh | SPECFLOW_HOME=~/apps/specflow SPECFLOW_BIN_DIR=~/bin sh
```

Para actualizar, vuelve a ejecutar el mismo comando. Para desinstalar: `rm -rf ~/.specflow ~/.local/bin/specflow`.

### Clonando el repositorio

Útil para probar cambios o en Windows:

```bash
git clone https://github.com/AngelsxRod/specflow
cd specflow
pnpm install && pnpm build
./install.sh --local .
```

En Windows, en lugar del último paso, ejecuta `node <ruta>\packages\cli\dist\index.mjs` o crea un alias.

### Descarga manual

Descarga `specflow.tar.gz` de la [última release](https://github.com/AngelsxRod/specflow/releases/latest), comprueba el checksum con `sha256sum -c specflow.tar.gz.sha256`, descomprímelo y ejecuta `node specflow/specflow.mjs`.

:::caution[Agentes de escritorio y PATH]
Los agentes arrancan el servidor MCP con el comando `specflow mcp`. Si tu editor (por ejemplo Cursor abierto desde el menú) no hereda el PATH de tu terminal, cambia `"command": "specflow"` por la ruta completa: `~/.local/bin/specflow`.
:::

## 2. Inicializa el proyecto

En la raíz de tu repositorio:

```bash
specflow init
```

El asistente pregunta primero el **alcance de instalación** (Proyecto o Global), después qué agentes usas y el idioma de las plantillas. En el [selector de agentes](/specflow/referencia/cli/#selector-de-agentes) los agentes universales (Codex CLI, OpenCode y Gemini CLI, que leen `.agents/skills`) van siempre incluidos; los demás se eligen uno a uno. Sin preguntas:

```bash
specflow init --agents codex,opencode,gemini,claude,cursor --lang es --yes
```

Esto crea:

| Archivo | Para qué |
| --- | --- |
| `specflow.config.json` | Carpeta de specs, archivo de progreso, idioma y agentes |
| `specs/` | Una carpeta por spec: `001-<slug>/spec.md`, `plan.md`, `tasks.md` |
| `PROGRESS.md` | Índice del trabajo; la tabla la mantiene `specflow progress` |
| Archivos del agente | Comandos, skills, reglas y configuración MCP (ver cada agente) |

`init` es idempotente: puedes repetirlo para añadir agentes. Tras actualizar specflow, ejecuta `specflow sync` para regenerar los archivos de los agentes.

### Alcance: proyecto o global

Con **Proyecto** (por defecto, `--scope project`) todo queda dentro del repositorio. specflow se niega a hacerlo en tu carpeta personal o en una que la contenga: allí `.claude/`, `.codex/` o `.gemini/` son tu configuración de usuario y specflow acabaría activo en todos tus proyectos.

Con **Global** (`--scope global`) los comandos, la skill y el MCP quedan disponibles en todos tus proyectos:

```bash
specflow init --scope global --agents claude,codex
```

| Agente | Skill y comandos | Guía | MCP |
| --- | --- | --- | --- |
| Claude Code | `~/.claude/skills/specflow/`, `~/.claude/commands/specflow/` | — (la da la skill) | `~/.claude.json` (`mcpServers.specflow`) |
| Codex CLI | `~/.agents/skills/specflow/` | `~/.codex/AGENTS.md` | `~/.codex/config.toml` |
| OpenCode | `~/.agents/skills/specflow/`, `~/.config/opencode/commands/` | `~/.config/opencode/AGENTS.md` | `~/.config/opencode/opencode.json` |
| Gemini CLI | `~/.agents/skills/specflow/`, `~/.gemini/commands/specflow/` | `~/.gemini/GEMINI.md` | `~/.gemini/settings.json` |
| Cursor | `~/.cursor/commands/` | — (pégala en Settings → Rules) | `~/.cursor/mcp.json` |
| Otro agente (manual) | `~/.agents/skills/specflow/` | — | a mano: comando `specflow`, argumentos `["mcp"]` |

specflow solo toca su propia entrada en esos archivos y guarda tu elección en `~/.config/specflow/config.json`; `specflow sync --scope global` la regenera. El servidor MCP global trabaja sobre el proyecto que tengas abierto. En cada proyecto, ejecuta `specflow init` **sin agentes** para crear `specs/` y `PROGRESS.md`. Un mismo agente no puede estar instalado en global y en el proyecto a la vez.

:::caution[Cursor]
Cursor guarda las reglas de usuario en su configuración, no en un archivo, y su `~/.cursor/mcp.json` global tiene fallos reportados. Si el MCP no aparece, instala Cursor con alcance proyecto.
:::

### Proyectos con Prettier

specflow escribe sus bloques (`AGENTS.md`, `GEMINI.md`) y la tabla de `PROGRESS.md` con el formato que deja Prettier, así que formatear no cambia nada y `specflow sync` o `specflow progress` no dejan diferencias. Los archivos que specflow genera completos conviene excluirlos en `.prettierignore`:

```text
.claude/skills/specflow
.claude/commands/specflow
.agents/skills/specflow
.mcp.json
```

## 3. Crea tu primera spec

Pídeselo a tu agente con el comando del paso **specify** (por ejemplo `/specflow:specify quitar el autocompletado de los formularios`) o desde la terminal:

```bash
specflow new sin-autocompletado --title "Sin autocompletado" --phase 1
```

## 4. Sigue el flujo

```bash
specflow status    # tabla de specs y siguiente paso
```

Continúa con [El flujo SDD](/specflow/guias/flujo/).
