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

/** Every agent of the `universal` group reads the skill from this shared folder. */
const UNIVERSAL_SKILL = ".agents/skills/specflow";

function opencodeCommand(w: Workflow): string {
  return `---\ndescription: ${JSON.stringify(w.description)}\n---\n\n${w.body}\n`;
}

const codexToml = `[mcp_servers.specflow]
command = "${MCP_SERVER.command}"
args = [${MCP_SERVER.args.map((a) => JSON.stringify(a)).join(", ")}]
`;

/**
 * How the selector groups an agent: `universal` agents read the shared `.agents/skills` folder,
 * `additional` ones need their own folder and `manual` covers agents specflow does not configure.
 */
export type AgentGroup = "universal" | "additional" | "manual";

/** One row of the agent table: everything specflow needs to know to install an agent. */
export interface AgentDef {
  id: Agent;
  label: string;
  group: AgentGroup;
  /** Where its skill or rules live, shown next to the name in the selector. */
  location: Record<Scope, string>;
  /** Files to write, relative to the project root (`project`) or the home folder (`global`). */
  files(workflows: Workflow[], scope: Scope): FileAction[];
  /** Warnings to show after installing (things specflow cannot do for you). */
  notes?(scope: Scope): string[];
}

/** The agents specflow can install. Adding an agent is adding a row here. */
export const AGENT_TABLE: AgentDef[] = [
  {
    id: "codex",
    label: "Codex CLI",
    group: "universal",
    location: { project: ".agents/skills", global: "~/.agents/skills" },
    files: (workflows, scope) => [
      ...skillFiles(UNIVERSAL_SKILL, workflows),
      {
        kind: "block",
        path: scope === "global" ? ".codex/AGENTS.md" : "AGENTS.md",
        content: agentGuide(scope),
      },
      {
        kind: "toml-table",
        path: ".codex/config.toml",
        table: "mcp_servers.specflow",
        content: codexToml,
      },
    ],
  },
  {
    id: "opencode",
    label: "OpenCode",
    group: "universal",
    location: { project: ".agents/skills", global: "~/.agents/skills" },
    files: (workflows, scope) => {
      const dir = scope === "global" ? ".config/opencode" : ".opencode";
      return [
        ...skillFiles(UNIVERSAL_SKILL, workflows),
        ...workflows.map<FileAction>((w) => ({
          kind: "write",
          path: `${dir}/commands/specflow-${w.name}.md`,
          content: opencodeCommand(w),
        })),
        {
          kind: "block",
          path: scope === "global" ? ".config/opencode/AGENTS.md" : "AGENTS.md",
          content: agentGuide(scope),
        },
        {
          kind: "json-set",
          path: scope === "global" ? ".config/opencode/opencode.json" : "opencode.json",
          keys: ["mcp", "servers", "specflow"],
          value: { type: "local", command: [MCP_SERVER.command, ...MCP_SERVER.args] },
        },
      ];
    },
  },
  {
    id: "gemini",
    label: "Gemini CLI",
    group: "universal",
    location: { project: ".agents/skills", global: "~/.agents/skills" },
    files: (workflows, scope) => [
      ...skillFiles(UNIVERSAL_SKILL, workflows),
      ...workflows.map<FileAction>((w) => ({
        kind: "write",
        path: `.gemini/commands/specflow/${w.name}.toml`,
        content: geminiToml(w),
      })),
      {
        kind: "block",
        path: scope === "global" ? ".gemini/GEMINI.md" : "GEMINI.md",
        content: agentGuide(scope),
      },
      { kind: "json-mcp", path: ".gemini/settings.json", server: MCP_SERVER },
    ],
  },
  {
    id: "claude",
    label: "Claude Code",
    group: "additional",
    location: { project: ".claude/skills", global: "~/.claude/skills" },
    files: (workflows, scope) => [
      ...skillFiles(".claude/skills/specflow", workflows),
      ...workflows.map<FileAction>((w) => ({
        kind: "write",
        path: `.claude/commands/specflow/${w.name}.md`,
        content: commandMarkdown(w),
      })),
      {
        kind: "json-mcp",
        path: scope === "global" ? ".claude.json" : ".mcp.json",
        server: MCP_SERVER,
      },
    ],
  },
  {
    id: "cursor",
    label: "Cursor",
    group: "additional",
    location: { project: ".cursor/rules", global: "~/.cursor/commands" },
    files: (workflows, scope) => [
      // Cursor keeps user rules in its cloud settings, not in a file.
      ...(scope === "global"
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
        server:
          scope === "global"
            ? MCP_SERVER
            : // biome-ignore lint/suspicious/noTemplateCurlyInString: Cursor expands ${workspaceFolder}.
              { ...MCP_SERVER, args: [...MCP_SERVER.args, "--root", "${workspaceFolder}"] },
      },
    ],
    notes: (scope) =>
      scope === "global"
        ? [
            "Cursor guarda las reglas de usuario en su configuración (Settings → Rules), no en un archivo: pega ahí la guía de specflow si quieres que se aplique siempre.",
            "El MCP global de Cursor (~/.cursor/mcp.json) tiene fallos reportados; si no aparece, instala specflow en el proyecto con --scope project.",
          ]
        : [],
  },
  {
    id: "manual",
    label: "Otro agente (manual)",
    group: "manual",
    location: { project: ".agents/skills", global: "~/.agents/skills" },
    files: (workflows) => skillFiles(UNIVERSAL_SKILL, workflows),
    notes: (scope) => [
      `Otro agente: la skill quedó en ${scope === "global" ? "~/.agents/skills/specflow" : ".agents/skills/specflow"}. Si tu agente no lee esa carpeta, cópiala a la suya.`,
      'Para las herramientas MCP, registra en tu agente un servidor stdio con el comando «specflow» y los argumentos ["mcp"] (guía: https://angelsxrod.github.io/specflow/agentes/otros/).',
    ],
  },
];

export const agentIds = (table: AgentDef[] = AGENT_TABLE): Agent[] => table.map((a) => a.id);

function findAgent(id: Agent, table: AgentDef[]): AgentDef {
  const agent = table.find((a) => a.id === id);
  if (!agent) {
    throw new Error(`Agente desconocido «${id}». Usa: ${agentIds(table).join(", ")}.`);
  }
  return agent;
}

/** Parses `--agents a,b,c` (or a config list) and rejects agents that are not in the table. */
export function parseAgentList(value: string | Agent[], table: AgentDef[] = AGENT_TABLE): Agent[] {
  const ids = typeof value === "string" ? value.split(",") : value;
  const agents = [...new Set(ids.map((a) => a.trim()).filter(Boolean))];
  for (const id of agents) findAgent(id, table);
  return agents;
}

/** Files `specflow init` writes for one agent (relative to the project root or the home folder). */
export function projectFiles(
  agent: Agent,
  workflows: Workflow[],
  scope: Scope = "project",
  table: AgentDef[] = AGENT_TABLE,
): FileAction[] {
  return findAgent(agent, table).files(workflows, scope);
}

/** Warnings to show after installing `agent` with `scope`. */
export function scopeNotes(agent: Agent, scope: Scope, table: AgentDef[] = AGENT_TABLE): string[] {
  return findAgent(agent, table).notes?.(scope) ?? [];
}

/**
 * Files for several agents at once. Universal agents share the skill and some share a guide file
 * (`AGENTS.md`), so repeated actions are written once.
 */
export function installFiles(
  agents: Agent[],
  workflows: Workflow[],
  scope: Scope = "project",
  table: AgentDef[] = AGENT_TABLE,
): FileAction[] {
  const byPath = new Map<string, FileAction>();
  for (const action of agents.flatMap((a) => projectFiles(a, workflows, scope, table))) {
    const seen = byPath.get(action.path);
    if (!seen) byPath.set(action.path, action);
    else if (JSON.stringify(seen) !== JSON.stringify(action)) {
      throw new Error(`Dos agentes escriben ${action.path} con contenido distinto.`);
    }
  }
  return [...byPath.values()];
}
