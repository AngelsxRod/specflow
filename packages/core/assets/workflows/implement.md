---
name: implement
description: Implementa la siguiente tarea pendiente de una spec en curso, respetando la spec.
argument-hint: "[id de la spec]"
---

# Implementar

Spec (opcional): $ARGUMENTS

1. Obtén la siguiente tarea con `task_next` (o `specflow next --json`). Si se indicó un id, trabaja solo en esa spec.
2. Lee la spec, el plan y la tarea. Implementa **solo** lo que la tarea pide.
3. Si aparece algo que la spec no contempla, **detente** y pregunta al usuario con opciones (tu herramienta de preguntas o, sin ella, opciones numeradas), con la recomendada primero: por ejemplo, ampliar la spec / dejarlo fuera de alcance / resolverlo en otra spec. Anota la decisión en la spec antes de seguir. Nunca dejes la spec y el código diciendo cosas distintas.
4. Ejecuta las pruebas relacionadas, haz el commit de la tarea y márcala con `task_complete` (o `specflow done-task <id> <n>`).
5. Repite mientras queden tareas y el usuario no indique lo contrario. Al terminar, pasa al paso de verificación.
