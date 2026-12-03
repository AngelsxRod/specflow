---
title: Claude Code
description: Usa specflow en Claude Code como plugin o con archivos del proyecto.
---

:::note
Primero instala el comando `specflow` ([instalación](/specflow/guias/instalacion/)): los comandos y el servidor MCP lo usan.
:::

Hay dos formas. Elige **una**: si usas ambas verás los comandos dos veces.

## Opción A: plugin (recomendada)

Instálalo una vez y lo tendrás en todos tus proyectos:

```text
/plugin marketplace add AngelsxRod/specflow
/plugin install specflow@specflow
```

Desde la terminal también funciona: `claude plugin install specflow --marketplace AngelsxRod/specflow`.

El plugin trae:

- Comandos `/specflow:specify`, `/specflow:plan`, `/specflow:tasks`, `/specflow:implement`, `/specflow:verify` y `/specflow:status`.
- La skill **specflow**, que Claude activa sola cuando hablas de specs.
- El servidor MCP `specflow` (`specflow mcp`), que usa la carpeta del proyecto abierto.

Después, en cada proyecto: `specflow init --yes` para crear la configuración y la carpeta de specs.

## Opción B: archivos del proyecto

Útil si quieres que todo el equipo lo tenga sin instalar nada:

```bash
specflow init --agents claude
```

| Archivo | Contenido |
| --- | --- |
| `.claude/commands/specflow/*.md` | Los comandos `/specflow:<paso>` |
| `.claude/skills/specflow/` | La skill y las instrucciones de cada paso |
| `.mcp.json` | Entrada `specflow` (se conservan tus otros servidores) |

Claude Code pedirá aprobar el servidor MCP del proyecto la primera vez.

## Uso

```text
/specflow:specify quitar el autocompletado de todos los formularios
/specflow:status
```
