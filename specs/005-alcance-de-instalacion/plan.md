# Alcance de instalación: proyecto o global — Plan

> Referencia: [spec](./spec.md).

## Enfoque

- **Un tipo `Scope` (`"project" | "global"`)** en core. `projectFiles(agent, workflows, scope)` devuelve rutas relativas a una base: la raíz del proyecto o `os.homedir()`. `applyActions(base, …)` sigue usando `safeJoin`, así que en global nada sale de `~`.
- **Rutas globales** según la tabla de la spec. En global la guía (`~/.codex/AGENTS.md`, `~/.gemini/GEMINI.md`) dice «en los proyectos con `specflow.config.json`…» en vez de «este proyecto…». Cursor global omite la regla y el `--root ${workspaceFolder}`; `scopeNotes()` devuelve los avisos que imprime la CLI.
- **Escritura en dos fases.** `applyActions` calcula primero todos los contenidos y solo después escribe: si un JSON existente no se puede interpretar, falla con un mensaje claro (`No se pudo leer … como JSON`) y no escribe nada.
- **Guardia de `$HOME`** en core: `isHomeOrAncestor(dir)` compara `realpath(dir)` con `realpath(homedir())` (si `dir` no existe se usa `resolve`). `homeInstallLeftovers(home)` lista lo que una instalación accidental dejó en `~` para el mensaje de error.
- **Config de usuario** en core: `userConfigFile()` = `$XDG_CONFIG_HOME/specflow/config.json` (por defecto `~/.config/specflow/config.json`), con `loadUserConfig()` / `writeUserConfig()` y esquema `{ agents }`.
- **Conflictos** (CA-8): en proyecto, error si algún agente pedido está en la config de usuario; en global, error si la carpeta actual tiene `specflow.config.json` con alguno de esos agentes. Se comprueba antes de escribir.
- **CLI.** `init` y `sync` aceptan `--scope project|global` (por defecto `project`, validado con `Option.choices`). En interactivo, la primera pregunta es el alcance (`clack.select`, Proyecto por defecto); en global no se pregunta el idioma. `init` global escribe la config de usuario y los archivos de los agentes en `~`, nunca `specflow.config.json`, `specs/` ni `PROGRESS.md`. La salida incluye `scope` y `notes`.

## Archivos

| Archivo | Cambio |
| --- | --- |
| `packages/core/src/schema.ts` | `SCOPES`, `Scope`, `userConfigSchema` |
| `packages/core/src/paths.ts` | `isHomeOrAncestor` |
| `packages/core/src/user-config.ts` | Config de usuario |
| `packages/adapters/src/agents.ts` | Rutas por alcance, `scopeNotes` |
| `packages/adapters/src/content.ts` | `agentGuide(scope)` |
| `packages/adapters/src/apply.ts` | Escritura en dos fases y error de JSON legible |
| `packages/cli/src/init.ts` | Alcance, guardia, conflictos, init/sync global |
| `packages/cli/src/index.ts` | `--scope` en `init` y `sync` |
| `apps/docs/src/content/docs/referencia/cli.md`, `guias/instalacion.md` | Documentación |

## Pruebas

- CA-1: los tests actuales de `init` y los snapshots de proyecto no cambian.
- CA-2: `init` y `sync` con raíz `HOME`, con un enlace simbólico a `HOME` y con el padre de `HOME` fallan y no crean archivos; con `~/specflow.config.json` el error lista lo que hay que borrar.
- CA-3: `init --scope global` con `HOME` y `XDG_CONFIG_HOME` temporales; se comprueba la lista exacta de archivos y que no existen `specflow.config.json`, `specs/` ni `PROGRESS.md`.
- CA-4: archivos de usuario previos (`.claude.json` con otras claves, `settings.json`, `config.toml`, `AGENTS.md`) se conservan; segunda ejecución `unchanged`; JSON roto → error y nada escrito.
- CA-5: `sync --scope global` tras borrar un archivo lo recrea.
- CA-6: `notes` contiene los avisos de Cursor.
- CA-7: prueba del `ask` con `@clack/prompts` simulado (`vi.mock`): el primer prompt es el select de alcance con `initialValue: "project"`.
- CA-8: conflicto en ambos sentidos.
- CA-9: revisión de la documentación.

## Riesgos

- `~/.claude.json` lo reescribe Claude Code: solo se toca `mcpServers.specflow` y se conserva el formato JSON; se prueba con contenido previo.
- `os.homedir()` en tests: se usa `vi.stubEnv("HOME", …)` y se restaura.
