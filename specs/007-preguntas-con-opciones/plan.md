# Preguntas al usuario con opciones — Plan

> Referencia: [spec](./spec.md).

## Enfoque

- **Una regla común** en `agentGuide()` («Cómo preguntar»): herramienta de preguntas con opciones (`AskUserQuestion`, `request_user_input`, `question`), una decisión por pregunta, 2–4 opciones con explicación, la recomendada primera con «(Recomendado)», hasta 4 preguntas por vez; sin herramienta, opciones numeradas; anotar la respuesta en la spec. Como `skillMarkdown` y las guías de cada agente salen de `agentGuide()`, la regla llega a todos sin tocar cada adaptador.
- **Pasos**: cada punto donde un paso necesita una decisión remite a esa regla con una frase concreta (qué preguntar y qué opciones ofrecer). Los pasos son la fuente única: skills, comandos, prompts MCP y plugins se regeneran.
- **Plantillas**: la pregunta de ejemplo lleva opciones (`Opciones: A (recomendada) · B`), en `es` y `en`. `check.ts` cuenta casillas sin marcar en «Preguntas abiertas», así que no cambia.

## Archivos

| Archivo | Cambio |
| --- | --- |
| `packages/adapters/src/content.ts` | Regla «Cómo preguntar» |
| `packages/core/assets/workflows/{specify,plan,implement,status}.md` | Preguntas con opciones |
| `packages/core/assets/templates/{es,en}/spec.md` | Ejemplo con opciones |
| `plugins/**` | Regenerados |
| `apps/docs/src/content/docs/guias/flujo.md` | Cómo pregunta el agente |

## Pruebas

- CA-1: test de adapters sobre `agentGuide()`, `SKILL.md` y la regla de Cursor.
- CA-2: test de core sobre `loadWorkflows()`: cada paso nombra la regla en sus puntos de decisión.
- CA-3: test de core: `createSpec` con la plantilla nueva y `checkSpec` sigue avisando de la pregunta abierta.
- CA-4: `pnpm gen:plugins` + `git status` limpio tras el commit; CI.
- CA-5: `pnpm docs:build`.

## Riesgos

- `request_user_input` de Codex solo está en modo Plan: la regla dice «cuando esté disponible» y deja el modo con opciones numeradas.
