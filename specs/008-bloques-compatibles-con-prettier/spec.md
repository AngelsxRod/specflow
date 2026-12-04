---
id: '008'
title: Bloques y tablas compatibles con Prettier
status: draft
phase: 2
ticket: el-master
created: '2026-12-04'
---
# Bloques y tablas compatibles con Prettier

## Problema

Encontrado al migrar el-master-app (spec 003). Ese proyecto formatea Markdown con Prettier al hacer commit y su CI ejecuta `prettier --check`. Prettier añade una línea en blanco después de `<!-- specflow:start -->` y antes de `<!-- specflow:end -->`, y alinea las columnas de la tabla de `PROGRESS.md`. Después, cada `specflow sync` o `specflow progress` deshace esos cambios y deja diferencias en Git aunque nada haya cambiado. En el-master se resolvió a mano con `<!-- prettier-ignore-start/end -->`.

## Resultado esperado

Los bloques y tablas que specflow escribe dentro de archivos del usuario quedan igual después de pasar Prettier, así que `specflow sync` y `specflow progress` no generan diferencias en proyectos que usan Prettier.

## Criterios de aceptación

- [ ] **CA-1** El bloque de `AGENTS.md`/`GEMINI.md` sobrevive a `prettier --write` sin cambios y `specflow sync` sigue dejando todo `unchanged` (prueba con Prettier).
- [ ] **CA-2** La tabla de `PROGRESS.md` sobrevive a `prettier --write` sin cambios y `specflow progress` no modifica el archivo (prueba con Prettier).
- [ ] **CA-3** Los proyectos con el bloque antiguo se actualizan al formato nuevo en el siguiente `sync`/`progress`, sin duplicar el bloque.

## Fuera de alcance

- Formatear con Prettier los archivos que specflow controla por completo (skills, comandos): basta con listarlos en `.prettierignore`.

## Seguridad (OWASP)

Sin impacto: solo cambia el formato del texto que specflow escribe.

## Impacto

| Área | Cambio |
| --- | --- |
| API | Sin cambios |
| Datos / migraciones | Bloques existentes reescritos al formato nuevo |
| Interfaz | Sin cambios |
| Documentación | Nota sobre Prettier en la guía de instalación |
| Permisos | Sin cambios |

## Contexto

- `upsertBlock` en `packages/adapters/src/apply.ts` y `statusTable`/`syncProgress` en `packages/core/src/progress.ts`.
- el-master-app: `AGENTS.md` y `PROGRESS.md` con `<!-- prettier-ignore-start/end -->` como solución provisional.

## Preguntas abiertas

- [ ] ¿Cómo se hace compatible? Opciones: escribir el formato que deja Prettier, con líneas en blanco dentro del bloque y la tabla alineada (recomendada) · envolver los bloques con `<!-- prettier-ignore-start/end -->` · solo documentarlo
