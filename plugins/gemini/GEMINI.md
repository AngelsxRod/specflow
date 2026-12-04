## Spec-Driven Development (specflow)

Este proyecto trabaja con specs: ningún cambio de comportamiento se implementa sin una spec aprobada.

- Specs en la carpeta configurada en `specflow.config.json` (por defecto `specs/<id>-<slug>/`): `spec.md` (qué y por qué), `plan.md` (cómo) y `tasks.md` (una casilla por commit). `PROGRESS.md` es el índice.
- Estados: `draft` → `approved` (lo decide el usuario) → `in-progress` → `done`.
- Pasos: specify → plan → tasks → implement → verify. Usa los comandos `specflow` del agente o las herramientas MCP `specflow` (`spec_list`, `spec_get`, `spec_create`, `spec_check`, `task_next`…); si no hay MCP, la CLI: `specflow <comando> --json`.
- Si algo no está en la spec, actualiza primero la spec y pregunta; nunca dejes spec y código diciendo cosas distintas.
- Cuando necesites una decisión del usuario, pregunta con opciones: usa tu herramienta de preguntas (`AskUserQuestion` en Claude Code, `request_user_input` en Codex cuando esté disponible, `question` en OpenCode). Una decisión por pregunta, de 2 a 4 opciones concretas con una explicación corta, la recomendada primero con «(Recomendado)» y como mucho 4 preguntas por vez. Si no tienes esa herramienta, escribe la pregunta con opciones numeradas para que baste responder con un número. Anota cada respuesta en la spec (`- [x] ¿…? Respuesta`) antes de seguir.
- Marca tareas y criterios solo cuando estén comprobados, y ejecuta `specflow check` antes de cerrar.
