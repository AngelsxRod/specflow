---
id: '007'
title: Preguntas al usuario con opciones
status: in-progress
phase: 2
created: '2026-12-04'
---
# Preguntas al usuario con opciones

## Problema

«Quiero que las preguntas no las haga así, de que yo las responda por chat, sino que sea como lo que hace Claude Code o Codex, que pregunta y da opciones; así es más fácil responder.» Hoy los pasos de specflow le dicen al agente «presenta las preguntas abiertas» o «pregunta al usuario», y el agente las escribe en el chat: el usuario tiene que redactar la respuesta y a veces no entiende la pregunta (pasó con la spec 006).

## Resultado esperado

- Cuando un paso necesita una decisión del usuario (preguntas abiertas de una spec, aprobarla, revisar el plan, algo que la spec no contempla, el siguiente paso), el agente la hace con su herramienta de preguntas con opciones: `AskUserQuestion` en Claude Code, `request_user_input` en Codex (cuando está disponible), `question` en OpenCode u otra equivalente.
- Cada pregunta trata una sola decisión, tiene de 2 a 4 opciones concretas con una explicación corta, y la recomendada va primera con «(Recomendado)». Se agrupan como mucho 4 preguntas por vez.
- Si el agente no tiene esa herramienta, escribe la pregunta con opciones numeradas para que baste responder con un número.
- Cada respuesta se anota en la spec (`- [x] ¿…? Respuesta`) antes de seguir.
- Las preguntas abiertas de una spec se escriben ya con sus opciones, para que cualquier agente (o persona) pueda presentarlas así.

## Criterios de aceptación

- [ ] **CA-1** La guía común (`agentGuide`), y con ella `SKILL.md`, `AGENTS.md`, `GEMINI.md` y la regla de Cursor, incluye la regla de preguntar con opciones, con los nombres de las herramientas y el modo sin herramienta (prueba de adapters).
- [ ] **CA-2** Los pasos `specify`, `plan`, `implement` y `status` piden preguntar con opciones en cada punto donde necesitan una decisión del usuario, y `specify` pide anotar las respuestas en la spec y ofrecer la aprobación como pregunta (prueba sobre `loadWorkflows()`).
- [ ] **CA-3** Las plantillas `es` y `en` de `spec.md` muestran una pregunta abierta con opciones, y `specflow check` sigue detectando las preguntas abiertas sin marcar (prueba de core).
- [ ] **CA-4** `pnpm gen:plugins` regenera los plugins con los pasos nuevos y la CI no encuentra diferencias.
- [ ] **CA-5** La guía del flujo de la documentación explica cómo pregunta el agente.

## Fuera de alcance

- Preguntas desde el servidor MCP (elicitation): las hace el agente con sus propias herramientas.
- Cambiar el formato de la spec más allá del ejemplo de la plantilla.

## Seguridad (OWASP)

Sin impacto: solo cambia el texto de las instrucciones para los agentes; no hay código nuevo ni datos.

## Impacto

| Área | Cambio |
| --- | --- |
| API | Sin cambios |
| Datos / migraciones | Sin cambios |
| Interfaz | Los agentes preguntan con opciones en lugar de texto libre |
| Documentación | Guía del flujo |
| Permisos | Sin cambios |

## Contexto

- Pasos: `packages/core/assets/workflows/{specify,plan,implement,status}.md` (fuente única de skills, comandos, prompts MCP y plugins).
- Guía común: `agentGuide()` en `packages/adapters/src/content.ts`.
- Plantillas: `packages/core/assets/templates/{es,en}/spec.md`; recuento de preguntas abiertas en `packages/core/src/check.ts`.
- Herramientas: `AskUserQuestion` (Claude Code), `request_user_input` (Codex; hoy solo en modo Plan, o con `default_mode_request_user_input`), `question` (OpenCode, doc. oficial de herramientas).

## Preguntas abiertas

- [x] ¿Cómo debe preguntar el agente? Con su herramienta de preguntas con opciones, como Claude Code o Codex; si no la tiene, con opciones numeradas.
