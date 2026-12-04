---
title: El flujo SDD
description: Los seis pasos, los estados de una spec y las reglas que hacen que funcione.
---

En Spec-Driven Development la **spec es la fuente de verdad**. Tú decides el *qué* (apruebas la spec y respondes sus preguntas); el agente propone el *cómo* (plan y tareas) y lo implementa.

## Estados

```
draft ──approve──▶ approved ──start──▶ in-progress ──finish──▶ done
```

| Estado | Significa | Para avanzar |
| --- | --- | --- |
| `draft` | Spec en redacción | Criterios de aceptación y sin preguntas abiertas → `specflow approve` |
| `approved` | El usuario aprobó el qué | `plan.md` y `tasks.md` creados → `specflow start` |
| `in-progress` | Se está implementando | Todas las tareas y criterios marcados → `specflow finish` |
| `done` | Verificada y cerrada | — |

Las transiciones se comprueban: specflow no deja aprobar una spec con preguntas abiertas ni cerrar una con criterios sin verificar (salvo con `--force`).

## Los pasos

| Paso | Quién | Resultado |
| --- | --- | --- |
| **specify** | Agente redacta, usuario revisa | `spec.md` en `draft`, con preguntas abiertas |
| *aprobar* | **Usuario** | `approved` |
| **plan** | Agente | `plan.md` tras explorar el código |
| **tasks** | Agente | `tasks.md`, una casilla por commit; spec `in-progress` |
| **implement** | Agente | Commits, tareas marcadas |
| **verify** | Agente, usuario revisa | Criterios marcados con evidencia; spec `done` |
| **status** | Cualquiera | Tabla de estado y siguiente paso |

Cada paso es un comando en tu agente (`/specflow:<paso>` en Claude Code y Gemini, un comando en Cursor, una skill en Codex) y un prompt del servidor MCP.

## Cómo te pregunta el agente

Cada vez que un paso necesita una decisión tuya (las preguntas abiertas de una spec, aprobarla, revisar el plan, algo que la spec no contempla o el siguiente paso), el agente te pregunta **con opciones** en lugar de pedirte que escribas la respuesta:

- Usa la herramienta de preguntas de tu agente: `AskUserQuestion` en Claude Code, `request_user_input` en Codex (hoy solo en modo Plan) o `question` en OpenCode.
- Una decisión por pregunta, de 2 a 4 opciones con una explicación corta, y la recomendada primero con «(Recomendado)». Siempre puedes escribir otra respuesta.
- Si el agente no tiene esa herramienta, escribe la pregunta con opciones numeradas: basta con responder `1`, `2`…
- Cada respuesta queda anotada en la spec (`- [x] ¿…? Respuesta`), y la aprobación también se ofrece como pregunta (Aprobar / Revisar antes).

Por eso las preguntas abiertas se escriben ya con sus opciones:

```markdown
- [ ] ¿Se renombran las carpetas `ux-01-…` al formato `001-…`? Opciones: renombrar y guardar el ID en `ticket` (recomendada) · aceptar IDs con prefijo
```

## Una sesión típica

1. Abre una sesión limpia y pide: «Trabajemos la siguiente spec» (o ejecuta el paso **status**).
2. Si la spec está en `draft`, elige una opción en cada pregunta abierta y apruébala.
3. Revisa el plan antes de que empiece a programar: es el momento barato para corregir el rumbo.
4. Deja que implemente tarea por tarea. Si aparece algo nuevo, **se actualiza la spec primero**.
5. Verifica, cierra la spec y actualiza `PROGRESS.md` (`specflow progress`).

## Reglas

- **La spec manda.** Si el código y la spec no coinciden, uno de los dos está mal; nunca se dejan distintos.
- **Una spec (o fase) por sesión.** El contexto no se mezcla y cada PR es revisable.
- **Criterios comprobables.** Cada `CA-x` dice cómo se verifica: prueba, comando o paso manual.
- **Seguridad siempre.** Toda spec tiene su sección OWASP, aunque sea para decir «sin impacto».
- **Ideas nuevas, specs nuevas.** No se cuelan en la spec en curso.
