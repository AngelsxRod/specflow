---
name: plan
description: Escribe el plan técnico de una spec aprobada después de explorar el código.
argument-hint: "<id de la spec>"
---

# Planificar

Spec: $ARGUMENTS

1. Lee la spec (`spec_get` o `specflow show <id>`). Si su estado es `draft`, detente: pide al usuario que resuelva las preguntas abiertas y la apruebe.
2. Explora el código real relacionado con la spec: archivos, patrones existentes y utilidades que se puedan reutilizar.
3. Crea `plan.md` con `spec_scaffold` (archivo `plan`) o `specflow add <id> plan` y complétalo:
   - **Enfoque**: el diseño elegido y por qué; solo la opción recomendada.
   - **Archivos**: qué cambia en cada uno.
   - **Pruebas**: qué prueba cubre cada criterio de aceptación.
   - **Riesgos**: qué puede romperse y cómo se detecta.
4. Si al explorar descubres algo que contradice la spec, **actualiza primero la spec** y avisa al usuario.
5. Pide al usuario que revise el plan antes de pasar a las tareas.
