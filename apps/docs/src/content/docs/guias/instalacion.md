---
title: Instalación
description: Prepara un proyecto para trabajar con specflow.
---

## Requisitos

- Node.js 24 o superior.
- Un agente de IA: Claude Code, Codex CLI, Gemini CLI, Cursor u otro compatible con MCP (opcional: la CLI funciona sola).

## 1. Inicializa el proyecto

En la raíz de tu repositorio:

```bash
npx specflow init
```

El asistente pregunta qué agentes usas y el idioma de las plantillas. Sin preguntas:

```bash
npx specflow init --agents claude,codex,gemini,cursor --lang es --yes
```

Esto crea:

| Archivo | Para qué |
| --- | --- |
| `specflow.config.json` | Carpeta de specs, archivo de progreso, idioma y agentes |
| `specs/` | Una carpeta por spec: `001-<slug>/spec.md`, `plan.md`, `tasks.md` |
| `PROGRESS.md` | Índice del trabajo; la tabla la mantiene `specflow progress` |
| Archivos del agente | Comandos, skills, reglas y configuración MCP (ver cada agente) |

`init` es idempotente: puedes repetirlo para añadir agentes. Tras actualizar specflow, ejecuta `npx specflow sync` para regenerar los archivos de los agentes.

## 2. Crea tu primera spec

Pídeselo a tu agente con el comando del paso **specify** (por ejemplo `/specflow:specify quitar el autocompletado de los formularios`) o desde la terminal:

```bash
npx specflow new sin-autocompletado --title "Sin autocompletado" --phase 1
```

## 3. Sigue el flujo

```bash
npx specflow status    # tabla de specs y siguiente paso
```

Continúa con [El flujo SDD](/specflow/guias/flujo/).

:::note[¿Todavía no está en npm?]
Mientras el paquete no esté publicado, clona el repositorio, ejecuta `pnpm install && pnpm build` y usa `node <ruta>/packages/cli/dist/index.mjs` en lugar de `npx specflow`.
:::
