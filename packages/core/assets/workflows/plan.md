---
name: plan
description: Escribe el plan técnico de una spec aprobada después de explorar el código.
argument-hint: "<id de la spec>"
---

# Planificar

Spec: $ARGUMENTS

1. Lee la spec (`spec_get` o `specflow show <id>`). Si su estado es `draft`, detente: haz al usuario las preguntas abiertas con opciones (ver el paso **specify**) y pídele la aprobación como pregunta (Aprobar / Revisar antes).
2. Explora el código real relacionado con la spec: archivos, patrones existentes y utilidades que se puedan reutilizar.
3. Crea `plan.md` con `spec_scaffold` (archivo `plan`) o `specflow add <id> plan` y complétalo:
   - **Enfoque**: el diseño elegido y por qué; solo la opción recomendada.
   - **Archivos**: qué cambia en cada uno.
   - **Pruebas**: qué prueba cubre cada criterio de aceptación.
   - **Riesgos**: qué puede romperse y cómo se detecta.
4. Si al explorar descubres algo que contradice la spec, **actualiza primero la spec** y pregunta al usuario con opciones qué hacer (por ejemplo: ajustar la spec / mantenerla y adaptar el plan).
5. Resume el plan y pregunta con opciones si se puede pasar a las tareas (Seguir con las tareas / Revisar el plan antes).
