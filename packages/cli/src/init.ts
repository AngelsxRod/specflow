import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import * as clack from "@clack/prompts";
import { applyActions, projectFiles } from "@specflow/adapters";
import {
  AGENTS,
  type Agent,
  type Config,
  configSchema,
  type Lang,
  loadProject,
  loadWorkflows,
  safeJoin,
  syncProgress,
  writeConfig,
} from "@specflow/core";

export interface InitOptions {
  agents?: string;
  lang?: string;
  specsDir?: string;
  yes?: boolean;
}

const AGENT_LABELS: Record<Agent, string> = {
  claude: "Claude Code",
  codex: "Codex CLI",
  gemini: "Gemini CLI",
  cursor: "Cursor",
};

function parseAgents(value: string): Agent[] {
  const agents = value
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean);
  for (const agent of agents) {
    if (!AGENTS.includes(agent as Agent)) {
      throw new Error(`Agente desconocido «${agent}». Usa: ${AGENTS.join(", ")}.`);
    }
  }
  return agents as Agent[];
}

async function ask(options: InitOptions): Promise<Partial<Config>> {
  clack.intro("specflow init");
  const agents = await clack.multiselect({
    message: "¿Con qué agentes vas a trabajar?",
    options: AGENTS.map((value) => ({ value, label: AGENT_LABELS[value] })),
    required: false,
  });
  if (clack.isCancel(agents)) process.exit(1);
  const lang = await clack.select({
    message: "Idioma de las plantillas",
    options: [
      { value: "es", label: "Español" },
      { value: "en", label: "English" },
    ],
    initialValue: (options.lang as Lang | undefined) ?? "es",
  });
  if (clack.isCancel(lang)) process.exit(1);
  return { agents, lang };
}

/** Regenerates the agent files listed in the config (also used by `specflow sync`). */
export function syncAgents(root: string, agents: Agent[]) {
  const workflows = loadWorkflows();
  return applyActions(
    root,
    agents.flatMap((agent) => projectFiles(agent, workflows)),
  );
}

export async function init(root: string, options: InitOptions) {
  mkdirSync(root, { recursive: true });
  const current = loadProject(root).config;
  const interactive = !options.yes && options.agents === undefined && process.stdin.isTTY;
  const answers = interactive ? await ask(options) : {};
  const config = configSchema.parse({
    ...current,
    ...(options.specsDir ? { specsDir: options.specsDir } : {}),
    ...(options.lang ? { lang: options.lang } : {}),
    ...(options.agents !== undefined ? { agents: parseAgents(options.agents) } : {}),
    ...answers,
  });
  writeConfig(root, config);

  const project = loadProject(root);
  mkdirSync(project.specsDir, { recursive: true });
  const keep = safeJoin(project.specsDir, ".gitkeep");
  if (!existsSync(keep)) writeFileSync(keep, "");
  syncProgress(project);
  const results = syncAgents(root, config.agents);
  if (interactive) clack.outro("Listo. Crea tu primera spec con «specflow new <slug>».");
  return { config, files: results };
}
