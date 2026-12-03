---
title: Formato de las specs
description: Estructura de spec.md, plan.md, tasks.md, PROGRESS.md y specflow.config.json.
---

## specflow.config.json

```json
{
  "specsDir": "specs",
  "progressFile": "PROGRESS.md",
  "lang": "es",
  "agents": ["claude", "codex"]
}
```

## Carpeta de una spec

```
specs/
  001-sin-autocompletado/
    spec.md     qué y por qué
    plan.md     cómo (al empezar)
    tasks.md    una casilla por commit
```

El id es correlativo y lo asigna specflow.

## spec.md

```markdown
---
id: "001"
title: Sin autocompletado
status: draft          # draft | approved | in-progress | done
phase: 1               # opcional
ticket: DRASKI-70      # opcional
created: "2026-12-03"
---

# Sin autocompletado

## Problema
## Resultado esperado
## Criterios de aceptación

- [ ] **CA-1** Ningún formulario muestra sugerencias del navegador.
- [x] **CA-2** Una regla de lint lo impide en formularios nuevos.

## Fuera de alcance
## Seguridad (OWASP)
## Impacto
## Contexto
## Preguntas abiertas

- [ ] ¿Login mantiene el autocompletado de contraseñas?
```

Reglas que valida `specflow check`:

| Código | Nivel | Regla |
| --- | --- | --- |
| `frontmatter` | error | El frontmatter cumple el esquema |
| `id-mismatch` | error | El id coincide con la carpeta |
| `missing-section` | error | Están las secciones obligatorias (todas menos *Contexto*) |
| `no-criteria` | error | Hay al menos un criterio `- [ ] **CA-n** …` |
| `duplicate-criterion` | error | Los ids de criterio no se repiten |
| `placeholder-criterion` | aviso | El criterio todavía es texto de plantilla |
| `open-questions` | aviso | Preguntas abiertas en una spec ya aprobada |
| `missing-plan` / `missing-tasks` | error | `plan.md` y `tasks.md` existen en `in-progress` y `done` |
| `unverified-criteria` / `pending-tasks` | error | Nada pendiente en `done` |
| `ready-to-verify` | aviso | Todas las tareas hechas pero la spec sigue `in-progress` |

En inglés (`lang: en`) las secciones son *Problem*, *Expected outcome*, *Acceptance criteria*, *Out of scope*, *Security (OWASP)*, *Impact*, *Context* y *Open questions*, y los criterios usan `AC-n`. Se acepta cualquier prefijo de 2 a 4 letras mayúsculas.

## tasks.md

Cualquier lista de casillas cuenta como tarea, numeradas en orden de aparición:

```markdown
- [x] feat: desactiva el autocompletado en el formulario base — CA-1
- [ ] chore: agrega la regla de lint — CA-2
- [ ] Verificar: pruebas, lint y tipos en verde
```

## PROGRESS.md

Texto libre más un bloque que specflow reescribe:

```markdown
<!-- specflow:status:start -->
| ID | Título | Fase | Ticket | Estado | Criterios | Tareas |
| --- | --- | --- | --- | --- | --- | --- |
| [001](specs/001-sin-autocompletado/spec.md) | Sin autocompletado | 1 | — | En curso | 1/2 | 1/3 |
<!-- specflow:status:end -->
```
