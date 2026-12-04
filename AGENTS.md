# Guía para agentes y colaboradores

## Proyecto

specflow: kit de Spec-Driven Development para agentes de IA (CLI, servidor MCP y plugins). Monorepo pnpm con Node.js 24 y TypeScript estricto (ESM).

- `packages/core`: modelos zod, lectura/escritura de specs, validación (`check.ts`), progreso. `assets/workflows/*.md` es la **fuente única** de los pasos; `assets/templates/{es,en}` las plantillas.
- `packages/adapters`: `projectFiles()` (archivos por agente) y `pluginFiles()` (plugins del repo).
- `packages/mcp`: servidor MCP sobre core.
- `packages/cli`: paquete publicado `specflow`; empaqueta los demás con tsdown.
- `apps/docs`: Astro Starlight, en español.
- `plugins/`, `.claude-plugin/`, `.agents/plugins/`: **generados** por `pnpm gen:plugins`; no se editan a mano.

## Comandos

```bash
pnpm test          # Vitest (snapshots en packages/adapters)
pnpm lint          # Biome (usa el binario de node_modules/.bin si un envoltorio oculta la salida)
pnpm check-types
pnpm build
pnpm gen:plugins   # obligatorio tras tocar un workflow; la CI comprueba que no haya diferencias
pnpm docs:build
```

## Reglas

- Este repo usa su propio flujo: mira `PROGRESS.md` y `specs/`. Nada de comportamiento nuevo sin una spec aprobada.
- Mensajes de usuario, documentación y plantillas en español (las plantillas `en` se mantienen en paralelo).
- Toda escritura en disco pasa por `safeJoin` (no salir de la raíz del proyecto).
- Si cambias la CLI o el MCP, actualiza `apps/docs/src/content/docs/referencia/`.
- Commits: Conventional Commits sin scope, descripción en español e imperativo (`feat: agrega …`), un commit por cambio lógico.

<!-- specflow:start -->

## Spec-Driven Development (specflow)

Este proyecto trabaja con specs: ningún cambio de comportamiento se implementa sin una spec aprobada.

- Specs en la carpeta configurada en `specflow.config.json` (por defecto `specs/<id>-<slug>/`): `spec.md` (qué y por qué), `plan.md` (cómo) y `tasks.md` (una casilla por commit). `PROGRESS.md` es el índice.
- Estados: `draft` → `approved` (lo decide el usuario) → `in-progress` → `done`.
- Pasos: specify → plan → tasks → implement → verify. Usa los comandos `specflow` del agente o las herramientas MCP `specflow` (`spec_list`, `spec_get`, `spec_create`, `spec_check`, `task_next`…); si no hay MCP, la CLI: `specflow <comando> --json`.
- Si algo no está en la spec, actualiza primero la spec y pregunta; nunca dejes spec y código diciendo cosas distintas.
- Cuando necesites una decisión del usuario, pregunta con opciones: usa tu herramienta de preguntas (`AskUserQuestion` en Claude Code, `request_user_input` en Codex cuando esté disponible, `question` en OpenCode). Una decisión por pregunta, de 2 a 4 opciones concretas con una explicación corta, la recomendada primero con «(Recomendado)» y como mucho 4 preguntas por vez. Si no tienes esa herramienta, escribe la pregunta con opciones numeradas para que baste responder con un número. Anota cada respuesta en la spec (`- [x] ¿…? Respuesta`) antes de seguir.
- Marca tareas y criterios solo cuando estén comprobados, y ejecuta `specflow check` antes de cerrar.

<!-- specflow:end -->
