---
name: specflow
description: Spec-Driven Development con specflow. Úsala cuando el usuario quiera especificar, planificar, dividir en tareas, implementar o verificar una mejora con specs (spec.md, plan.md, tasks.md), cuando mencione SDD, specs o PROGRESS.md, o cuando el proyecto tenga specflow.config.json.
---

# specflow

Este proyecto trabaja con specs: ningún cambio de comportamiento se implementa sin una spec aprobada.

- Specs en la carpeta configurada en `specflow.config.json` (por defecto `specs/<id>-<slug>/`): `spec.md` (qué y por qué), `plan.md` (cómo) y `tasks.md` (una casilla por commit). `PROGRESS.md` es el índice.
- Estados: `draft` → `approved` (lo decide el usuario) → `in-progress` → `done`.
- Pasos: specify → plan → tasks → implement → verify. Usa los comandos `specflow` del agente o las herramientas MCP `specflow` (`spec_list`, `spec_get`, `spec_create`, `spec_check`, `task_next`…); si no hay MCP, la CLI: `npx specflow <comando> --json`.
- Si algo no está en la spec, actualiza primero la spec y pregunta; nunca dejes spec y código diciendo cosas distintas.
- Marca tareas y criterios solo cuando estén comprobados, y ejecuta `specflow check` antes de cerrar.

## Pasos

Lee el archivo del paso que corresponda y síguelo al pie de la letra.

| Paso | Para qué | Instrucciones |
| --- | --- | --- |
| specify | Crea o completa la spec de una mejora (qué y por qué) antes de escribir código. | [specify](../../commands/specify.md) |
| plan | Escribe el plan técnico de una spec aprobada después de explorar el código. | [plan](../../commands/plan.md) |
| tasks | Divide el plan de una spec en tareas pequeñas, una por commit. | [tasks](../../commands/tasks.md) |
| implement | Implementa la siguiente tarea pendiente de una spec en curso, respetando la spec. | [implement](../../commands/implement.md) |
| verify | Comprueba cada criterio de aceptación de una spec y la cierra. | [verify](../../commands/verify.md) |
| status | Muestra el estado de todas las specs y propone el siguiente paso. | [status](../../commands/status.md) |

Si no sabes en qué paso estás, ejecuta primero el paso **status**.
