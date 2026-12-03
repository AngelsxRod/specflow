---
name: verify
description: Comprueba cada criterio de aceptación de una spec y la cierra.
argument-hint: "<id de la spec>"
---

# Verificar

Spec: $ARGUMENTS

1. Lee la spec y recorre cada criterio de aceptación (`CA-x`).
2. Comprueba cada uno con la evidencia que el propio criterio indica: prueba automatizada, comando o paso manual. Ejecuta las pruebas, el lint y la verificación de tipos del proyecto.
3. Marca solo los criterios comprobados con `criteria_mark` (o `specflow check-criterion <id> CA-x`). Si uno falla, déjalo sin marcar y explica por qué.
4. Cuando todos los criterios y tareas estén marcados, cierra la spec con `spec_set_status` (`done`) o `specflow finish <id>`.
5. Actualiza el índice con `progress_sync` (o `specflow progress`) y resume al usuario qué se verificó, con la salida de los comandos.
