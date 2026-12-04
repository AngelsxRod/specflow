# specflow

**Spec-Driven Development para agentes de IA.** Especifica primero, implementa después, con el mismo flujo en Claude Code, Codex CLI, Gemini CLI, Cursor o cualquier cliente MCP.

```
specify → (aprobar) → plan → tasks → implement → verify
```

- **Specs en Markdown** dentro de tu repo: `specs/<id>-<slug>/{spec,plan,tasks}.md` y un `PROGRESS.md` de índice.
- **Transiciones comprobadas**: no se aprueba una spec con preguntas abiertas ni se cierra con criterios sin verificar.
- **Una fuente, muchos agentes**: los pasos se escriben una vez y se traducen a comandos, skills, reglas y prompts MCP.
- **CLI con `--json`** para agentes y **servidor MCP** con herramientas tipadas.

📖 Documentación: https://angelsxrod.github.io/specflow/

## Instalación

Sin npm. Con curl (Linux y macOS), verificando el SHA-256 de la release:

```bash
curl -fsSL https://raw.githubusercontent.com/AngelsxRod/specflow/master/install.sh | sh
```

O clonando el repositorio:

```bash
git clone https://github.com/AngelsxRod/specflow && cd specflow
pnpm install && pnpm build && ./install.sh --local .
```

Requisito: Node.js 24 o superior. Más opciones en la [guía de instalación](https://angelsxrod.github.io/specflow/guias/instalacion/).

## Inicio rápido

```bash
specflow init                  # elige tus agentes
specflow new sin-autocompletado --title "Sin autocompletado"
specflow status
```

O desde tu agente: `/specflow:specify quitar el autocompletado de los formularios`.

## Instalar en tu agente

| Agente | Plugin | Por proyecto |
| --- | --- | --- |
| Claude Code | `/plugin marketplace add AngelsxRod/specflow` y `/plugin install specflow@specflow` | `specflow init --agents claude` |
| Codex CLI | `codex plugin marketplace add AngelsxRod/specflow` y `codex plugin add specflow@specflow` | `specflow init --agents codex` |
| OpenCode | — | `specflow init --agents opencode` |
| Gemini CLI | `gemini extensions link <repo>/plugins/gemini` | `specflow init --agents gemini` |
| Cursor | — | `specflow init --agents cursor` |
| Otros (MCP) | `specflow mcp --root <proyecto>` | `specflow init --agents manual` (skill en `.agents/skills`) |

Detalles en la [documentación de cada agente](https://angelsxrod.github.io/specflow/agentes/claude-code/).

## CLI

| Comando | Qué hace |
| --- | --- |
| `init`, `sync` | Prepara el proyecto (o, con `--scope global`, tu configuración de usuario) y regenera los archivos de los agentes |
| `new <slug>` | Crea una spec en `draft` |
| `list`, `status`, `show <id>` | Consulta |
| `add <id> plan\|tasks` | Crea el plan o las tareas |
| `check [id]` | Valida la estructura |
| `approve`, `start`, `finish <id>` | Cambia el estado con comprobaciones |
| `next`, `done-task`, `check-criterion` | Avanza tareas y criterios |
| `progress` | Actualiza `PROGRESS.md` |
| `mcp` | Servidor MCP por stdio |

Referencia completa: [CLI](https://angelsxrod.github.io/specflow/referencia/cli/) · [MCP](https://angelsxrod.github.io/specflow/referencia/mcp/) · [Formato](https://angelsxrod.github.io/specflow/referencia/formato/).

## Desarrollo

Requisitos: Node.js 24 y pnpm 11.

```bash
pnpm install
pnpm test && pnpm lint && pnpm check-types && pnpm build
pnpm gen:plugins   # tras cambiar un workflow
pnpm docs:dev
```

| Paquete | Contenido |
| --- | --- |
| `packages/core` | Modelos, specs, validación, plantillas y workflows |
| `packages/adapters` | Archivos de cada agente y plugins |
| `packages/mcp` | Servidor MCP |
| `packages/cli` | Paquete publicado `specflow` |
| `apps/docs` | Documentación (Astro Starlight) |

specflow se desarrolla con specflow: ver [`PROGRESS.md`](PROGRESS.md) y [`specs/`](specs/).

## Licencia

MIT
