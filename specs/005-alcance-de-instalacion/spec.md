---
id: '005'
title: 'Alcance de instalación: proyecto o global'
status: in-progress
phase: 2
created: '2026-12-04'
---
# Alcance de instalación: proyecto o global

## Problema

«Ejecuté `specflow init --agents claude` en mi carpeta personal (~). Como en ~ la carpeta `.claude/` del "proyecto" es la misma que la de usuario (`~/.claude/`), specflow se volvió global: los skills y comandos `/specflow:*` se cargaban en todos mis proyectos, y `~/.mcp.json` registró el MCP en todas partes.» Con Codex (`~/.codex/config.toml`) y Gemini (`~/.gemini/settings.json`) pasaría lo mismo. Hoy `init` no distingue entre instalar en un proyecto o para el usuario, y no protege `$HOME`.

## Resultado esperado

- `specflow init` interactivo pregunta primero **«Alcance de instalación»**: **Proyecto** (por defecto) o **Global**.
- **Proyecto**: escribe solo dentro de la raíz del proyecto. Si la raíz, resuelta con `realpath`, es `realpath(os.homedir())` o una carpeta que la contiene (`/`, `/home`…), falla sin escribir nada con un error que sugiere entrar a un proyecto o usar `--scope global`. Si además `~/specflow.config.json` existe (instalación accidental previa), el error lista los archivos que specflow generó ahí para que el usuario los borre a mano; specflow no borra nada.
- **Global**: escribe en la configuración de usuario de cada agente (tabla de rutas abajo). No crea `specflow.config.json`, `specs/` ni `PROGRESS.md` en `~`. Guarda los agentes elegidos en `$XDG_CONFIG_HOME/specflow/config.json` (por defecto `~/.config/specflow/config.json`).
- **Sin duplicados**: un agente no puede quedar instalado a la vez en el proyecto y en global. `init`/`sync` con alcance proyecto fallan si alguno de los agentes pedidos ya está en la config de usuario; `init`/`sync` con alcance global fallan si la carpeta actual es un proyecto con `specflow.config.json` que ya incluye alguno de esos agentes. El error nombra los agentes en conflicto y cómo quitarlos de un alcance.
- Flag `--scope project|global` (por defecto `project`) para uso no interactivo (CI y agentes).
- `specflow sync [--scope project|global]`: en proyecto lee `specflow.config.json` y aplica la misma protección de `$HOME`; en global regenera los agentes guardados en la config de usuario.
- El MCP instalado globalmente opera sobre el proyecto abierto: el servidor ya resuelve la raíz con los roots del cliente → `$CLAUDE_PROJECT_DIR` → cwd.

### Rutas globales por agente

| Agente | Skills / comandos | Guía | MCP |
| --- | --- | --- | --- |
| Claude Code | `~/.claude/skills/specflow/`, `~/.claude/commands/specflow/*.md` | — (la aporta el skill) | `~/.claude.json` → `mcpServers.specflow` (fusión JSON, sin depender del binario `claude`) |
| Codex | `~/.agents/skills/specflow/` (ruta de usuario de la doc. oficial) | bloque en `~/.codex/AGENTS.md` | `~/.codex/config.toml`, tabla `mcp_servers.specflow` |
| Gemini CLI | `~/.gemini/commands/specflow/*.toml` | bloque en `~/.gemini/GEMINI.md` | `~/.gemini/settings.json` |
| Cursor | `~/.cursor/commands/specflow-*.md` | sin archivo (las User Rules viven en la nube): se avisa para pegarla a mano | `~/.cursor/mcp.json` sin `--root ${workspaceFolder}`; se avisa que el soporte global de Cursor tiene fallos reportados |

## Criterios de aceptación

- [ ] **CA-1** `specflow init --scope project` en una carpeta normal se comporta como hoy; los tests actuales de `init` siguen pasando.
- [ ] **CA-2** `init` y `sync` con alcance proyecto cuya raíz resuelve a `$HOME` o a una carpeta que la contiene (también a través de un enlace simbólico) fallan sin escribir nada y el mensaje sugiere entrar a un proyecto o usar `--scope global`; si existe `~/specflow.config.json`, el mensaje lista los archivos generados. Test con `HOME` temporal.
- [ ] **CA-3** `specflow init --scope global --agents claude,codex,gemini,cursor` (test con `HOME` temporal) escribe solo las rutas de la tabla y `~/.config/specflow/config.json`, y no crea `specflow.config.json`, `specs/` ni `PROGRESS.md`.
- [ ] **CA-4** La fusión en `~/.claude.json`, `~/.gemini/settings.json`, `~/.cursor/mcp.json`, `~/.codex/config.toml`, `~/.codex/AGENTS.md` y `~/.gemini/GEMINI.md` conserva el contenido ajeno; una segunda ejecución deja todo `unchanged`; si un JSON existente no se puede leer, falla sin escribir.
- [ ] **CA-5** `specflow sync --scope global` regenera los agentes guardados en la config de usuario.
- [ ] **CA-6** Con Cursor en alcance global, la salida muestra el aviso de User Rules y del MCP global.
- [ ] **CA-7** En modo interactivo, «Alcance de instalación» es la primera pregunta y Proyecto es la opción por defecto.
- [ ] **CA-8** Instalar un agente en alcance proyecto cuando ya está en global (y al revés, desde un proyecto que ya lo tiene) falla sin escribir nada y nombra los agentes en conflicto. Test con `HOME` temporal.
- [ ] **CA-9** La referencia de la CLI en `apps/docs/src/content/docs/referencia/` documenta `--scope`, la protección de `$HOME` y las rutas globales.

## Fuera de alcance

- Selector de agentes con grupos y búsqueda, y soporte de OpenCode (spec 006).
- Comando `uninstall` o borrado automático de instalaciones previas.
- Rutas específicas de Windows más allá de lo que da `os.homedir()`.

## Seguridad (OWASP)

- **A01 (control de acceso)**: en global solo se escribe en una lista fija de rutas bajo `os.homedir()` y `$XDG_CONFIG_HOME`, validadas con `safeJoin`; nunca fuera de esas bases.
- **A05 (configuración)**: la protección de `$HOME` evita instalar globalmente por accidente. La fusión de archivos del usuario (`~/.claude.json`, `settings.json`, `config.toml`) toca solo la entrada `specflow` y no escribe si el archivo existente no se puede interpretar, para no corromper configuración ajena.

## Impacto

| Área | Cambio |
| --- | --- |
| API | CLI: `--scope` en `init` y `sync`; prompt «Alcance de instalación». Adapters: archivos por agente según el alcance |
| Datos / migraciones | Nueva config de usuario `~/.config/specflow/config.json`; sin migración |
| Interfaz | Nueva primera pregunta en `specflow init` |
| Documentación | Referencia de la CLI y guía de instalación |
| Permisos | Escritura en la configuración de usuario de cada agente solo con `--scope global` |

## Contexto

- `packages/cli/src/init.ts` (`init`, `ask`, `syncAgents`) y `packages/cli/src/index.ts` (comandos `init` y `sync`).
- `packages/adapters/src/agents.ts` (`projectFiles`) y `packages/adapters/src/apply.ts` (`applyActions`, `safeJoin`).
- `packages/mcp/src/server.ts`: resolución de la raíz del proyecto.
- Fuentes de las rutas: docs de MCP de Claude Code (alcance de usuario en `~/.claude.json`), docs de skills de Codex (`$HOME/.agents/skills`, `~/.codex/AGENTS.md`), foro de Cursor (comandos en `~/.cursor/commands`, reglas globales sin archivo, fallos de `~/.cursor/mcp.json`).

## Preguntas abiertas

- [x] ¿Cómo sabe `sync` global qué agentes regenerar? Con la config de usuario `~/.config/specflow/config.json`.
- [x] ¿Cómo se registra el MCP de Claude en global? Editando `~/.claude.json` (solo `mcpServers.specflow`).
- [x] ¿Cursor en global? Parcial: comandos y MCP, con aviso para la regla.
- [x] ¿Qué hacer con la instalación accidental en ~? Solo detectarla y avisar.
- [x] ¿Se protegen también los ancestros de `$HOME`? Sí: `$HOME` y cualquier carpeta que lo contenga.
- [x] ¿Proyecto y global a la vez para el mismo agente? Se impide.
