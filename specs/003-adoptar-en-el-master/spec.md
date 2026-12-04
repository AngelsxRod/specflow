---
id: '003'
title: Adoptar specflow en el-master-app
status: in-progress
phase: 2
created: '2026-12-03'
---

# Adoptar specflow en el-master-app

## Problema

el-master-app ya trabaja con SDD a mano (`PROGRESS.md` y `docs/specs/<id>/spec.md` con IDs `UX-xx` y `SEC-xx`), sin validación ni comandos para los agentes. Es el primer proyecto real donde probar specflow.

## Resultado esperado

el-master-app usa specflow para sus specs de mejoras de UI/UX y seguridad, con Claude Code y Codex, sin perder el historial ni los IDs que ya usa en tickets.

## Criterios de aceptación

- [x] **CA-1** Las specs existentes migran al formato de specflow conservando su contenido y el ID original en `ticket`: `docs/specs/ux-01-autocompletado/` pasa a `docs/specs/001-ux-01-autocompletado/` con `ticket: UX-01`.
- [x] **CA-2** `specflow check` pasa sin errores en el repositorio migrado.
- [x] **CA-3** `PROGRESS.md` conserva sus secciones propias y la tabla de estado la genera `specflow progress`.
- [ ] **CA-4** Una fase completa (Fase 1 de mejoras de formularios) se trabaja de principio a fin con los comandos de specflow, y se anotan los problemas encontrados como specs nuevas aquí.

## Fuera de alcance

- Cambiar las convenciones de commits o de PR de el-master-app.
- Plantillas propias por proyecto (spec 002): la migración no las necesita.

## Seguridad (OWASP)

Sin impacto en specflow. En el-master-app, las specs `SEC-xx` siguen siendo la referencia de seguridad.

## Impacto

| Área | Cambio |
| --- | --- |
| specflow | Sin cambios: se usan las plantillas y secciones incluidas (las de el-master ya coinciden) |
| el-master-app | Carpeta de specs, `specflow.config.json` y archivos de agentes |

## Contexto

el-master-app guarda las specs en `docs/specs/<id>-<slug>/` con criterios `CA-n`, el mismo formato de casillas que specflow.

## Preguntas abiertas

- [x] ¿Se renombran las carpetas `ux-01-…` al formato numérico `001-…`, o specflow debe aceptar IDs con prefijo? Se renombran a `001-ux-01-…` y el ID original va en `ticket`.
- [x] ¿Depende de la spec 002? No: las secciones de el-master ya coinciden con las de specflow; la 002 queda para después.
