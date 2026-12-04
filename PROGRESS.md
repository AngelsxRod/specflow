# PROGRESS

> Índice del trabajo guiado por specs. Lo mantiene `specflow progress` (no edites la tabla a mano).
> Flujo: especificar → aprobar → planificar → dividir en tareas → implementar → verificar.

## Objetivo

Llevar specflow de la versión inicial (CLI, MCP y plugins funcionando en local) a una herramienta publicada y probada en un proyecto real.

## Decisiones tomadas

- Fuente única de los pasos: `packages/core/assets/workflows/*.md`; los plugins se generan con `pnpm gen:plugins`.
- Solo se publica el paquete `specflow`; `core`, `adapters` y `mcp` van empaquetados dentro.
- Documentación, plantillas y mensajes en español; plantillas en inglés en paralelo.

## Estado

<!-- specflow:status:start -->
| ID | Título | Fase | Ticket | Estado | Criterios | Tareas |
| --- | --- | --- | --- | --- | --- | --- |
| [001](specs/001-publicar-en-npm/spec.md) | Publicar el paquete en npm | 1 | — | Borrador | 0/5 | — |
| [002](specs/002-plantillas-personalizables/spec.md) | Plantillas personalizables por proyecto | 2 | — | Borrador | 0/5 | — |
| [003](specs/003-adoptar-en-el-master/spec.md) | Adoptar specflow en el-master-app | 2 | — | Borrador | 0/4 | — |
| [004](specs/004-distribuir-sin-npm/spec.md) | Distribuir specflow sin npm | 1 | — | Hecha | 6/6 | 7/7 |
| [005](specs/005-alcance-de-instalacion/spec.md) | Alcance de instalación: proyecto o global | 2 | — | En curso | 0/9 | 0/5 |
| [006](specs/006-selector-de-agentes/spec.md) | Selector de agentes y soporte de OpenCode | 2 | — | Aprobada | 0/10 | — |
<!-- specflow:status:end -->

## Notas para la siguiente sesión

- Empezar por la spec 001: responder sus preguntas abiertas y aprobarla.
