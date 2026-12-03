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
   - **Preguntas abiertas**: todo lo que no puedas decidir solo. No inventes respuestas.
4. Valida con `spec_check` (o `specflow check <id>`) y corrige los errores.
5. Presenta al usuario un resumen breve y las preguntas abiertas. La spec queda en `draft` hasta que el usuario la apruebe (`specflow approve <id>`).
