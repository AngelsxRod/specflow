---
title: Preguntas frecuentes
description: Dudas comunes sobre specflow.
---

### ¿En qué se diferencia de Spec Kit, OpenSpec o Kiro?

La idea es la misma (spec antes que código). specflow pone el foco en:

- **Funcionar igual en varios agentes** con una sola fuente de instrucciones.
- **Transiciones comprobadas**: no se aprueba con preguntas abiertas ni se cierra con criterios sin verificar.
- **Archivos mínimos** (`spec`, `plan`, `tasks`, `PROGRESS.md`) y una sección OWASP obligatoria.

### ¿Necesito el servidor MCP?

No. Los comandos de cada agente indican usar las herramientas MCP si existen y, si no, `npx specflow … --json`. MCP da herramientas tipadas y menos errores de formato.

### ¿Puedo usar mis propias secciones?

Puedes añadir las que quieras; `check` solo exige las obligatorias. Plantillas personalizables por proyecto están en la hoja de ruta.

### ¿Qué pasa con mis archivos existentes (AGENTS.md, .mcp.json…)?

specflow no los reemplaza: inserta un bloque marcado en los Markdown y añade la clave `specflow` en los JSON y TOML. Repetir `init` o `sync` no duplica nada.

### ¿Cómo lo desinstalo de un proyecto?

Borra `specflow.config.json`, los archivos `specflow` de `.claude/`, `.agents/`, `.gemini/` y `.cursor/`, el bloque `<!-- specflow:start -->…<!-- specflow:end -->` de `AGENTS.md`/`GEMINI.md` y la entrada `specflow` de los archivos MCP. Tus specs quedan como Markdown normal.
