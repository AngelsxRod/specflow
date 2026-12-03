---
id: '002'
title: Plantillas personalizables por proyecto
status: draft
phase: 2
created: '2026-12-03'
---

# Plantillas personalizables por proyecto

## Problema

Las plantillas de `spec.md`, `plan.md` y `tasks.md` son fijas. Cada proyecto tiene secciones propias (por ejemplo el-master-app pide «Impacto» con filas de API, contratos, seed, manual y permisos) y hoy hay que editarlas a mano en cada spec.

## Resultado esperado

Un proyecto puede tener `.specflow/templates/<nombre>.md` que sustituye a la plantilla incluida, y declarar en `specflow.config.json` sus secciones obligatorias. `check` valida contra esa lista.

## Criterios de aceptación

- [ ] **CA-1** Si existe `.specflow/templates/spec.md`, `specflow new` la usa; si no, usa la del idioma configurado.
- [ ] **CA-2** `specflow.config.json` acepta `requiredSections` y `check` informa las que faltan según esa lista.
- [ ] **CA-3** `specflow templates eject` copia las plantillas incluidas a `.specflow/templates/` para editarlas.
- [ ] **CA-4** Las plantillas del proyecto se leen con `safeJoin` y nunca desde fuera de la raíz.
- [ ] **CA-5** Pruebas de core para plantilla propia, plantilla por defecto y secciones configuradas.

## Fuera de alcance

- Workflows personalizables (los pasos siguen siendo los de specflow).
- Motor de plantillas con lógica (solo variables `{{title}}`).

## Seguridad (OWASP)

A01/A05: las plantillas se leen solo dentro del proyecto; un enlace simbólico que apunte fuera se rechaza. Sin ejecución de código en plantillas.

## Impacto

| Área | Cambio |
| --- | --- |
| Core | Resolución de plantillas y esquema de configuración |
| CLI | Comando `templates eject` |
| MCP | `spec_create` usa la misma resolución |
| Documentación | Referencia de formato y CLI |

## Contexto

`packages/core/src/assets.ts` (`renderTemplate`), `sections.ts` (`SECTIONS`), `schema.ts` (`configSchema`).

## Preguntas abiertas

- [ ] ¿Las secciones obligatorias se infieren de los `##` de la plantilla del proyecto en lugar de configurarse aparte?
