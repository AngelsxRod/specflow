import type { Workflow } from "@specflow/core";
import { commandMarkdown, geminiToml } from "./agents.ts";
import { agentGuide, skillMarkdown } from "./content.ts";
import { type FileAction, MCP_SERVER } from "./types.ts";

export interface PluginMeta {
  version: string;
  description: string;
}

const author = { name: "AngelsxRod", url: "https://github.com/AngelsxRod" };
const repository = "https://github.com/AngelsxRod/specflow";
const keywords = ["spec-driven-development", "sdd", "specs", "planning", "workflow", "mcp"];

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** Every file of the plugins published from this repository, relative to the repo root. */
export function pluginFiles(workflows: Workflow[], meta: PluginMeta): FileAction[] {
  const base = "plugins/specflow";
  const common = {
    name: "specflow",
    version: meta.version,
    description: meta.description,
    author,
    homepage: repository,
    repository,
    license: "MIT",
    keywords,
  };
  return [
    // Claude Code and Codex share commands, skills and MCP config; each reads its own manifest.
    { kind: "write", path: `${base}/.claude-plugin/plugin.json`, content: json(common) },
    {
      kind: "write",
      path: `${base}/.codex-plugin/plugin.json`,
      content: json({
        ...common,
        skills: "./skills/",
        mcpServers: "./.mcp.json",
        interface: {
          displayName: "specflow",
          shortDescription: "Spec-Driven Development",
          longDescription:
            "Especifica, planifica, divide en tareas, implementa y verifica cada mejora con specs revisables (spec.md, plan.md, tasks.md).",
          developerName: "AngelsxRod",
          category: "Developer Tools",
          capabilities: ["Interactive", "Read", "Write"],
          defaultPrompt: [
            "Especifiquemos una mejora nueva.",
            "¿Cuál es el siguiente paso de las specs?",
          ],
          websiteURL: repository,
        },
      }),
    },
    {
      kind: "write",
      path: `${base}/.mcp.json`,
      content: json({ mcpServers: { specflow: MCP_SERVER } }),
    },
    ...workflows.map<FileAction>((w) => ({
      kind: "write",
      path: `${base}/commands/${w.name}.md`,
      content: commandMarkdown(w),
    })),
    {
      kind: "write",
      path: `${base}/skills/specflow/SKILL.md`,
      content: skillMarkdown(workflows, (n) => `../../commands/${n}.md`),
    },
    {
      kind: "write",
      path: ".claude-plugin/marketplace.json",
      content: json({
        name: "specflow",
        description: meta.description,
        owner: { name: author.name, url: author.url },
        plugins: [{ name: "specflow", source: `./${base}`, description: meta.description }],
      }),
    },
    {
      kind: "write",
      path: ".agents/plugins/marketplace.json",
      content: json({
        name: "specflow",
        interface: { displayName: "specflow" },
        plugins: [
          {
            name: "specflow",
            source: { source: "local", path: `./${base}` },
            policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" },
            category: "Developer Tools",
          },
        ],
      }),
    },
    // Gemini CLI extension.
    {
      kind: "write",
      path: "plugins/gemini/gemini-extension.json",
      content: json({
        name: "specflow",
        version: meta.version,
        description: meta.description,
        contextFileName: "GEMINI.md",
        mcpServers: { specflow: MCP_SERVER },
      }),
    },
    { kind: "write", path: "plugins/gemini/GEMINI.md", content: `${agentGuide()}\n` },
    ...workflows.map<FileAction>((w) => ({
      kind: "write",
      path: `plugins/gemini/commands/specflow/${w.name}.toml`,
      content: geminiToml(w),
    })),
  ];
}
