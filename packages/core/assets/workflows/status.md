---
name: status
description: Muestra el estado de todas las specs y propone el siguiente paso.
argument-hint: ""
---

# Estado

1. Obtén el estado con `spec_list` (o `specflow status --json`).
2. Muestra una tabla breve: id, título, estado, criterios cumplidos y tareas hechas.
3. Señala los problemas de `spec_check` (o `specflow check`) si los hay.
4. Propón **un** siguiente paso concreto: aprobar una spec en `draft` (si no tiene preguntas abiertas), planificar una `approved`, continuar la tarea pendiente de una `in-progress` o verificar una con todas sus tareas hechas.
