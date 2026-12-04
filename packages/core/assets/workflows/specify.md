---
name: specify
description: Crea o completa la spec de una mejora (qué y por qué) antes de escribir código.
argument-hint: "<descripción de la mejora>"
---

# Especificar

Objetivo: convertir la petición del usuario en una spec revisable. **No escribas código en este paso.**

Petición: $ARGUMENTS

1. Revisa las specs existentes (`spec_list` o `specflow list --json`) para no duplicar una mejora que ya tiene spec.
2. Crea la spec con `spec_create` (o `specflow new <slug> --title "<título>"`). El slug va en minúsculas con guiones.
3. Abre `spec.md` y complétalo:
   - **Problema** con las palabras del usuario.
   - **Resultado esperado**: comportamiento, no implementación.
   - **Criterios de aceptación** numerados (`CA-1`, `CA-2`…), cada uno comprobable con una prueba, un comando o un paso manual.
   - **Fuera de alcance**, **Seguridad (OWASP)** e **Impacto**, aunque sea para decir «sin impacto».
   - **Preguntas abiertas**: todo lo que no puedas decidir solo, cada una con sus opciones (`- [ ] ¿…? Opciones: A (recomendada) · B`). No inventes respuestas.
4. Valida con `spec_check` (o `specflow check <id>`) y corrige los errores.
5. Presenta al usuario un resumen breve y **pregunta con opciones**: usa tu herramienta de preguntas (`AskUserQuestion` en Claude Code, `request_user_input` en Codex, `question` en OpenCode) con una pregunta por decisión, de 2 a 4 opciones y la recomendada primero con «(Recomendado)»; sin herramienta, opciones numeradas. Si el usuario no entiende una pregunta, reformúlala con opciones más concretas.
6. Anota cada respuesta en la spec (`- [x] ¿…? Respuesta`), ajusta lo que cambie y vuelve a validar.
7. Cuando no queden preguntas abiertas, ofrece la aprobación también como pregunta (Aprobar / Revisar antes). Solo si el usuario elige aprobar, ejecuta `specflow approve <id>` (o `spec_set_status` a `approved`); si no, la spec queda en `draft`.
