---
title: Otros agentes (MCP)
description: Conecta cualquier cliente MCP o agente que lea AGENTS.md.
---

## Cualquier cliente MCP

Con el comando `specflow` instalado ([instalación](/specflow/guias/instalacion/)), el servidor habla MCP por stdio:

```json
{
  "mcpServers": {
    "specflow": {
      "command": "specflow",
      "args": ["mcp", "--root", "/ruta/al/proyecto"]
    }
  }
}
```

Si omites `--root`, specflow usa la primera *root* que anuncie el cliente, luego `$CLAUDE_PROJECT_DIR` y por último el directorio de trabajo.

Algunos clientes usan otra clave (por ejemplo VS Code: `"servers"` en `.vscode/mcp.json`); el comando y los argumentos son los mismos.

El servidor expone:

- **Herramientas** para leer y cambiar specs ([referencia MCP](/specflow/referencia/mcp/)).
- **Prompts** `specify`, `plan`, `tasks`, `implement`, `verify` y `status`: en muchos clientes aparecen como comandos.
- **Recursos** `specflow://workflow/<paso>` con las instrucciones de cada paso.

## Otro agente en el selector

En `specflow init`, la opción **Otro agente (manual)** (`--agents manual`) instala la skill en `.agents/skills/specflow/` (o `~/.agents/skills/specflow/` con `--scope global`), la carpeta compartida que leen muchos agentes, como Amp. Si el tuyo usa otra carpeta, copia la skill allí. Después registra el servidor MCP como se explica arriba: comando `specflow`, argumentos `["mcp"]`.

## Agentes que leen AGENTS.md

Muchos agentes (GitHub Copilot, Jules, Amp, Aider con configuración, etc.) leen `AGENTS.md`. Con `specflow init --agents codex` se añade allí el bloque con las reglas del flujo; el agente puede usar la CLI con `--json` aunque no tenga MCP.
