---
id: '004'
title: Distribuir specflow sin npm
status: done
phase: 1
created: '2026-12-03'
---

# Distribuir specflow sin npm

## Problema

`npx specflow` falla con 404 porque el paquete no está publicado en npm. El usuario quiere instalarlo sin depender de npm: clonando el repositorio o con un `curl`.

## Resultado esperado

- `curl -fsSL https://raw.githubusercontent.com/AngelsxRod/specflow/master/install.sh | sh` instala la última versión y deja el comando `specflow` en el PATH.
- Cada versión (`v*`) publica en GitHub Releases un paquete autocontenido (`specflow.tar.gz`, sin `node_modules`) con su checksum.
- Quien clone el repositorio puede compilar e instalar su copia local con el mismo script.
- Los agentes arrancan el MCP con `specflow mcp`, sin `npx`.

## Criterios de aceptación

- [x] **CA-1** `dist/index.mjs` funciona copiado a una carpeta sin `node_modules` (CLI y MCP).
- [x] **CA-2** El workflow de release genera `specflow.tar.gz` y `specflow.tar.gz.sha256` y los adjunta a la release del tag.
- [x] **CA-3** `install.sh` comprueba Node.js 24+, descarga la versión pedida (o la última), verifica el SHA-256 y falla sin instalar nada si no coincide.
- [x] **CA-4** `install.sh --local <repo>` instala la compilación local de un clon.
- [x] **CA-5** Los archivos de agentes, los plugins y la documentación usan `specflow` en lugar de `npx specflow`.
- [x] **CA-6** `specflow init` funciona aunque la carpeta del proyecto no exista.

## Fuera de alcance

- Publicar en npm (spec 001).
- Instalador para Windows nativo (se documenta el método por clonación).

## Seguridad (OWASP)

A08 (integridad): el instalador verifica el SHA-256 publicado junto a la release y descarga solo por HTTPS desde github.com. El script no usa `sudo` y escribe solo en `~/.specflow` y `~/.local/bin` (configurables). El workflow de release tiene solo `contents: write`.

## Impacto

| Área | Cambio |
| --- | --- |
| CLI | Todas las dependencias se empaquetan en `dist/index.mjs` |
| Adaptadores y plugins | Comando MCP `specflow mcp` |
| CI | Workflow `release.yml` |
| Documentación | Instalación por `curl` y por clonación |

## Contexto

`packages/cli/tsdown.config.ts`, `packages/adapters/src/types.ts` (`MCP_SERVER`), `apps/docs/src/content/docs/guias/instalacion.md`.

## Preguntas abiertas

- [x] ¿Sin npm? Sí: GitHub Releases + `install.sh`, o clonar el repositorio.
