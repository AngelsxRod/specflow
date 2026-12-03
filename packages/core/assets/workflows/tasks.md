---
name: tasks
description: Divide el plan de una spec en tareas pequeñas, una por commit.
argument-hint: "<id de la spec>"
---

# Dividir en tareas

Spec: $ARGUMENTS

1. Lee la spec y su `plan.md`. Si no hay plan, ejecuta primero el paso de planificación.
2. Crea `tasks.md` con `spec_scaffold` (archivo `tasks`) o `specflow add <id> tasks`.
3. Escribe una casilla por commit, en el orden en que se harán. Cada tarea indica el tipo de commit y los criterios que cubre (`— CA-2`).
4. La última tarea siempre es la verificación (pruebas, lint, tipos y comprobación manual de los criterios).
5. Marca la spec como en curso con `spec_set_status` (`in-progress`) o `specflow start <id>`. La herramienta exige que existan `plan.md` y `tasks.md`.
