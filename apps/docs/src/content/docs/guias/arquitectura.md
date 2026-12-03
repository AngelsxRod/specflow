---
title: Arquitectura y contribución
description: Cómo está construido specflow y cómo añadir un agente nuevo.
---

## Stack

| Área | Herramienta |
| --- | --- |
| Lenguaje | TypeScript estricto, ESM, Node.js 24 |
| Monorepo | pnpm workspaces + Turborepo |
| CLI | commander + @clack/prompts |
| MCP | @modelcontextprotocol/sdk (stdio) |
| Validación | zod (compartido entre CLI y MCP) |
| Markdown | gray-matter + parser propio de casillas |
| Build | tsdown (un único `dist/index.mjs` con los assets copiados) |
| Pruebas | Vitest (incluye snapshots de lo que recibe cada agente y un cliente MCP en memoria) |
| Lint y formato | Biome |
| Documentación | Astro Starlight |

## Paquetes

```
packages/
  core/       modelos, lectura y escritura de specs, validación, progreso
    assets/   templates/{es,en}/*.md y workflows/*.md  ← fuente única de los pasos
  adapters/   traduce workflows a archivos de cada agente y a los plugins
  mcp/        servidor MCP sobre core
  cli/        paquete publicado «specflow»: comandos + `specflow mcp`
apps/docs/    este sitio
plugins/      generados con `pnpm gen:plugins` (no editar a mano)
```

Dependencias: `cli → mcp → core`, `cli → adapters → core`. Solo `cli` se publica; los demás se empaquetan dentro.

## Comandos de desarrollo

```bash
pnpm install
pnpm test          # Vitest
pnpm lint          # Biome
pnpm check-types   # tsc en cada paquete
pnpm build         # dist de la CLI
pnpm gen:plugins   # regenera plugins/, .claude-plugin/ y .agents/
pnpm docs:dev      # sitio de documentación
```

La CI falla si `pnpm gen:plugins` produce cambios: después de tocar un workflow, regenera y commitea los plugins.

## Cambiar un paso del flujo

1. Edita `packages/core/assets/workflows/<paso>.md` (frontmatter `name`, `description`, `argument-hint`; `$ARGUMENTS` marca el texto del usuario).
2. `pnpm gen:plugins` y `pnpm test -u` si cambia la lista de archivos.
3. En los proyectos: `npx specflow sync`.

## Añadir un agente

1. Añádelo a `AGENTS` en `packages/core/src/schema.ts`.
2. Implementa su caso en `projectFiles()` de `packages/adapters/src/agents.ts` usando las acciones existentes:
   - `write`: archivo propiedad de specflow.
   - `block`: bloque marcado dentro de un Markdown compartido.
   - `json-mcp`: añade `mcpServers.specflow` a un JSON.
   - `toml-table`: añade una tabla TOML si no existe.
3. Si tiene formato de plugin, añádelo a `pluginFiles()` en `plugins.ts`.
4. Actualiza los snapshots y escribe su página en `apps/docs/src/content/docs/agentes/`.

## Cómo se desarrolla specflow

Con specflow. Las mejoras viven en [`specs/`](https://github.com/AngelsxRod/specflow/tree/master/specs) y `PROGRESS.md` es el índice. Commits en Conventional Commits con descripción en español.
