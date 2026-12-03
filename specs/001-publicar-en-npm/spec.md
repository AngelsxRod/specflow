---
id: '001'
title: Publicar el paquete en npm
status: draft
phase: 1
created: '2026-12-03'
---

# Publicar el paquete en npm

## Problema

Los plugins y los archivos que genera `specflow init` arrancan el servidor MCP con `npx -y specflow mcp`, pero el paquete todavía no está en npm. Hoy hay que clonar el repositorio y usar `node packages/cli/dist/index.mjs`.

## Resultado esperado

`npx specflow` y `npx -y specflow mcp` funcionan en cualquier máquina con Node.js 24. Cada versión se publica desde GitHub Actions con procedencia (provenance) y queda registrada en un changelog.

## Criterios de aceptación

- [ ] **CA-1** `npm view specflow version` devuelve la versión publicada y `npx specflow --version` coincide.
- [ ] **CA-2** El paquete publicado contiene solo `dist/` y `README.md` (`npm pack --dry-run`), y `dist/assets` incluye workflows y plantillas.
- [ ] **CA-3** La publicación corre en GitHub Actions al fusionar un PR de versión de Changesets, con `npm publish --provenance`.
- [ ] **CA-4** La versión de los manifiestos de plugins coincide con la del paquete (`pnpm gen:plugins` en el flujo de versión).
- [ ] **CA-5** En un proyecto limpio, el plugin de Claude Code y el de Codex arrancan el MCP sin pasos manuales.

## Fuera de alcance

- Publicar los paquetes internos (`@specflow/*`): siguen empaquetados dentro de `specflow`.
- Registro de la extensión en una galería de Gemini.

## Seguridad (OWASP)

A08 (integridad): publicación solo desde CI con provenance y token de npm con permiso de publicación únicamente para este paquete, guardado como secreto del repositorio. A06: revisar `pnpm audit --prod` antes de cada versión.

## Impacto

| Área | Cambio |
| --- | --- |
| CI | Nuevo workflow de release con Changesets |
| Paquete | Campos `publishConfig`, `files` y `bin` revisados |
| Documentación | Quitar el aviso «¿Todavía no está en npm?» |
| Plugins | Versión sincronizada |

## Contexto

`packages/cli/package.json`, `scripts/gen-plugins.ts`, `.github/workflows/ci.yml`. El nombre `specflow` estaba libre en npm el 2026-12-03.

## Preguntas abiertas

- [ ] ¿Publicar como `specflow` o con scope (`@angelsxrod/specflow`)?
- [ ] ¿Versión inicial `0.1.0` o `1.0.0`?
