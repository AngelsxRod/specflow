import type { Agent, Scope, Workflow } from "@specflow/core";
import { agentGuide, skillMarkdown, withArgs } from "./content.ts";
import { type FileAction, MCP_SERVER } from "./types.ts";

export function commandMarkdown(w: Workflow): string {
  const hint = w.argumentHint ? `argument-hint: ${JSON.stringify(w.argumentHint)}\n` : "";
  return `---\ndescription: ${JSON.stringify(w.description)}\n${hint}---\n\n${w.body}\n`;
}

export function geminiToml(w: Workflow): string {
  const prompt = withArgs(w.body, "{{args}}");
  if (prompt.includes("'''")) throw new Error(`El workflow ${w.name} contiene '''.`);
  return `description = ${JSON.stringify(w.description)}\nprompt = '''\n${prompt}\n'''\n`;
}

function skillFiles(base: string, workflows: Workflow[]): FileAction[] {
  return [
    {
      kind: "write",
      path: `${base}/SKILL.md`,
      content: skillMarkdown(workflows, (n) => `workflows/${n}.md`),
    },
    ...workflows.map<FileAction>((w) => ({
      kind: "write",
      path: `${base}/workflows/${w.name}.md`,
      content: `# ${w.name}\n\n${w.description}\n\n${withArgs(w.body, "lo que pidió el usuario")}\n`,
    })),
  ];
}

const codexToml = `[mcp_servers.specflow]
command = "${MCP_SERVER.command}"
args = [${MCP_SERVER.args.map((a) => JSON.stringify(a)).join(", ")}]
`;

/**
 * Files `specflow init` writes for each agent. Paths are relative to the project root
 * (`project`) or to the user's home folder (`global`).
 */
export function projectFiles(
  agent: Agent,
  workflows: Workflow[],
  scope: Scope = "project",
): FileAction[] {
  const global = scope === "global";
  switch (agent) {
    case "claude":
      return [
        ...skillFiles(".claude/skills/specflow", workflows),
        ...workflows.map<FileAction>((w) => ({
          kind: "write",
          path: `.claude/commands/specflow/${w.name}.md`,
          content: commandMarkdown(w),
        })),
        { kind: "json-mcp", path: global ? ".claude.json" : ".mcp.json", server: MCP_SERVER },
      ];
    case "codex":
      return [
        ...skillFiles(".agents/skills/specflow", workflows),
        {
          kind: "block",
          path: global ? ".codex/AGENTS.md" : "AGENTS.md",
          content: agentGuide(scope),
        },
        {
          kind: "toml-table",
          path: ".codex/config.toml",
          table: "mcp_servers.specflow",
          content: codexToml,
        },
      ];
    case "gemini":
      return [
        ...workflows.map<FileAction>((w) => ({
          kind: "write",
          path: `.gemini/commands/specflow/${w.name}.toml`,
          content: geminiToml(w),
        })),
        {
          kind: "block",
          path: global ? ".gemini/GEMINI.md" : "GEMINI.md",
          content: agentGuide(scope),
        },
        { kind: "json-mcp", path: ".gemini/settings.json", server: MCP_SERVER },
      ];
    case "cursor":
      return [
        // Cursor keeps user rules in its cloud settings, not in a file.
        ...(global
          ? []
          : [
              {
                kind: "write",
                path: ".cursor/rules/specflow.mdc",
                content: `---\ndescription: Flujo Spec-Driven Development con specflow\nalwaysApply: true\n---\n\n${agentGuide()}\n`,
              } satisfies FileAction,
            ]),
        ...workflows.map<FileAction>((w) => ({
          kind: "write",
          path: `.cursor/commands/specflow-${w.name}.md`,
          content: `${withArgs(w.body, "el texto que el usuario escribió después del comando")}\n`,
        })),
        {
          kind: "json-mcp",
          path: ".cursor/mcp.json",
          server: global
            ? MCP_SERVER
            : // biome-ignore lint/suspicious/noTemplateCurlyInString: Cursor expands ${workspaceFolder}.
              { ...MCP_SERVER, args: [...MCP_SERVER.args, "--root", "${workspaceFolder}"] },
        },
      ];
  }
}

/** Warnings to show after installing `agent` with `scope` (things specflow cannot do for you). */
export function scopeNotes(agent: Agent, scope: Scope): string[] {
  if (scope !== "global" || agent !== "cursor") return [];
  return [
    "Cursor guarda las reglas de usuario en su configuración (Settings → Rules), no en un archivo: pega ahí la guía de specflow si quieres que se aplique siempre.",
    "El MCP global de Cursor (~/.cursor/mcp.json) tiene fallos reportados; si no aparece, instala specflow en el proyecto con --scope project.",
  ];
}
