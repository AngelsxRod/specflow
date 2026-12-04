---
name: status
description: Muestra el estado de todas las specs y propone el siguiente paso.
argument-hint: ""
---

# Estado

1. Obtén el estado con `spec_list` (o `specflow status --json`).
2. Muestra una tabla breve: id, título, estado, criterios cumplidos y tareas hechas.
3. Señala los problemas de `spec_check` (o `specflow check`) si los hay.
4. Propón el siguiente paso como **pregunta con opciones** (tu herramienta de preguntas o, sin ella, opciones numeradas): de 2 a 4 pasos concretos, el recomendado primero con «(Recomendado)». Por ejemplo: aprobar una spec en `draft` sin preguntas abiertas, responder las preguntas de otra, planificar una `approved`, continuar la tarea pendiente de una `in-progress` o verificar una con todas sus tareas hechas.
