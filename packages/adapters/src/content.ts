import type { Scope, Workflow } from "@specflow/core";

/** Placeholder used in workflow bodies for the text the user typed after the command. */
export const ARGS = "$ARGUMENTS";

export function withArgs(body: string, replacement: string): string {
  return body.split(ARGS).join(replacement);
}

/** Always-on instructions for agents that read a context file (AGENTS.md, GEMINI.md, rules). */
export function agentGuide(scope: Scope = "project"): string {
  const intro =
    scope === "project"
      ? "Este proyecto trabaja con specs: ningún cambio de comportamiento se implementa sin una spec aprobada."
      : "En los proyectos que tengan `specflow.config.json` se trabaja con specs: ningún cambio de comportamiento se implementa sin una spec aprobada. En los demás, ignora esta sección.";
  return `## Spec-Driven Development (specflow)

${intro}

- Specs en la carpeta configurada en \`specflow.config.json\` (por defecto \`specs/<id>-<slug>/\`): \`spec.md\` (qué y por qué), \`plan.md\` (cómo) y \`tasks.md\` (una casilla por commit). \`PROGRESS.md\` es el índice.
- Estados: \`draft\` → \`approved\` (lo decide el usuario) → \`in-progress\` → \`done\`.
- Pasos: specify → plan → tasks → implement → verify. Usa los comandos \`specflow\` del agente o las herramientas MCP \`specflow\` (\`spec_list\`, \`spec_get\`, \`spec_create\`, \`spec_check\`, \`task_next\`…); si no hay MCP, la CLI: \`specflow <comando> --json\`.
- Si algo no está en la spec, actualiza primero la spec y pregunta; nunca dejes spec y código diciendo cosas distintas.
- Cuando necesites una decisión del usuario, pregunta con opciones: usa tu herramienta de preguntas (\`AskUserQuestion\` en Claude Code, \`request_user_input\` en Codex cuando esté disponible, \`question\` en OpenCode). Una decisión por pregunta, de 2 a 4 opciones concretas con una explicación corta, la recomendada primero con «(Recomendado)» y como mucho 4 preguntas por vez. Si no tienes esa herramienta, escribe la pregunta con opciones numeradas para que baste responder con un número. Anota cada respuesta en la spec (\`- [x] ¿…? Respuesta\`) antes de seguir.
- Marca tareas y criterios solo cuando estén comprobados, y ejecuta \`specflow check\` antes de cerrar.`;
}

export function skillMarkdown(
  workflows: Workflow[],
  workflowLink: (name: string) => string,
): string {
  const steps = workflows
    .map((w) => `| ${w.name} | ${w.description} | [${w.name}](${workflowLink(w.name)}) |`)
    .join("\n");
  return `---
name: specflow
description: Spec-Driven Development con specflow. Úsala cuando el usuario quiera especificar, planificar, dividir en tareas, implementar o verificar una mejora con specs (spec.md, plan.md, tasks.md), cuando mencione SDD, specs o PROGRESS.md, o cuando el proyecto tenga specflow.config.json.
---

# specflow

${agentGuide().replace(/^## .*\n\n/, "")}

## Pasos

Lee el archivo del paso que corresponda y síguelo al pie de la letra.

| Paso | Para qué | Instrucciones |
| --- | --- | --- |
${steps}

Si no sabes en qué paso estás, ejecuta primero el paso **status**.
`;
}
