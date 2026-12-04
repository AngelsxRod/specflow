import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import * as clack from "@clack/prompts";
import { type ApplyResult, applyActions, projectFiles, scopeNotes } from "@specflow/adapters";
import {
  AGENTS,
  type Agent,
  CONFIG_FILE,
  type Config,
  configSchema,
  isHomeOrAncestor,
  type Lang,
  loadProject,
  loadUserConfig,
  loadWorkflows,
  SCOPES,
  type Scope,
  safeJoin,
  syncProgress,
  userConfigFile,
  writeConfig,
  writeUserConfig,
} from "@specflow/core";

export interface InitOptions {
  agents?: string;
  lang?: string;
  specsDir?: string;
  scope?: string;
  yes?: boolean;
}

export interface InstallResult {
  scope: Scope;
  config: { agents: Agent[] } & Partial<Config>;
  files: ApplyResult[];
  notes: string[];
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

export function parseScope(value: string | undefined): Scope {
  if (value === undefined) return "project";
  if (!SCOPES.includes(value as Scope)) {
    throw new Error(`Alcance desconocido «${value}». Usa: ${SCOPES.join(", ")}.`);
  }
  return value as Scope;
}

const projectConfigAgents = (root: string): Agent[] =>
  existsSync(safeJoin(root, CONFIG_FILE)) ? loadProject(root).config.agents : [];

/** What an accidental project install left in the home folder, for the user to delete. */
function homeLeftovers(home: string): string[] {
  if (!existsSync(safeJoin(home, CONFIG_FILE))) return [];
  const project = loadProject(home);
  const found = new Set<string>([CONFIG_FILE]);
  for (const path of [project.config.specsDir, project.config.progressFile]) {
    if (existsSync(safeJoin(home, path))) found.add(path);
  }
  const workflows = loadWorkflows();
  for (const agent of project.config.agents) {
    for (const action of projectFiles(agent, workflows)) {
      if (!existsSync(safeJoin(home, action.path))) continue;
      if (action.kind !== "write") {
        found.add(`${action.path} (quita solo la parte de specflow)`);
        continue;
      }
      const parts = action.path.split("/");
      const owned = parts.indexOf("specflow");
      found.add(owned === -1 ? action.path : `${parts.slice(0, owned + 1).join("/")}/`);
    }
  }
  return [...found].map((p) => `~/${p}`);
}

/** Project installs never go to the home folder (or above): the files would apply everywhere. */
export function assertProjectRoot(root: string): void {
  if (!isHomeOrAncestor(root)) return;
  const leftovers = homeLeftovers(homedir());
  throw new Error(
    [
      `No se puede instalar specflow con alcance proyecto en ${root}: es tu carpeta personal o la contiene, y los archivos de los agentes se aplicarían a todos tus proyectos.`,
      "Entra a la carpeta de un proyecto, o usa --scope global para instalarlo en la configuración de usuario de cada agente.",
      ...(leftovers.length
        ? [
            "Tu carpeta personal tiene restos de una instalación anterior con alcance proyecto; bórralos a mano:",
            ...leftovers.map((p) => `  ${p}`),
          ]
        : []),
    ].join("\n"),
  );
}

/** An agent is installed in one scope only: in the project or globally, never both. */
export function assertNoConflict(scope: Scope, root: string, agents: Agent[]): void {
  const other = scope === "project" ? loadUserConfig().agents : projectConfigAgents(root);
  const clash = agents.filter((agent) => other.includes(agent));
  if (clash.length === 0) return;
  const names = clash.join(", ");
  throw new Error(
    scope === "project"
      ? `${names} ya está instalado con alcance global (${userConfigFile()}). Un agente no puede estar en el proyecto y en global a la vez: elige otros agentes o quítalo del alcance global (borra sus archivos y quítalo de ese archivo).`
      : `Este proyecto (${root}) ya tiene ${names} con alcance proyecto. Un agente no puede estar en el proyecto y en global a la vez: ejecuta el comando desde otra carpeta o quita esos agentes de ${CONFIG_FILE}.`,
  );
}

interface Answers {
  scope?: Scope;
  agents?: Agent[];
  lang?: Lang;
}

async function ask(options: InitOptions): Promise<Answers> {
  clack.intro("specflow init");
  const scope =
    options.scope !== undefined
      ? parseScope(options.scope)
      : await clack.select<Scope>({
          message: "Alcance de instalación",
          options: [
            { value: "project", label: "Proyecto", hint: "solo en esta carpeta" },
            { value: "global", label: "Global", hint: "configuración de usuario de cada agente" },
          ],
          initialValue: "project",
        });
  if (clack.isCancel(scope)) process.exit(1);
  const taken = scope === "project" ? loadUserConfig().agents : [];
  const agents = await clack.multiselect<Agent>({
    message: "¿Con qué agentes vas a trabajar?",
    options: AGENTS.map((value) => ({
      value,
      label: AGENT_LABELS[value],
      ...(taken.includes(value) ? { disabled: true, hint: "ya instalado en global" } : {}),
    })),
    required: false,
  });
  if (clack.isCancel(agents)) process.exit(1);
  if (scope === "global") return { scope, agents };
  const lang = await clack.select<Lang>({
    message: "Idioma de las plantillas",
    options: [
      { value: "es", label: "Español" },
      { value: "en", label: "English" },
    ],
    initialValue: (options.lang as Lang | undefined) ?? "es",
  });
  if (clack.isCancel(lang)) process.exit(1);
  return { scope, agents, lang };
}

/** Regenerates the agent files of `agents` under `base` (the project root or the home folder). */
export function syncAgents(base: string, agents: Agent[], scope: Scope = "project") {
  const workflows = loadWorkflows();
  return applyActions(
    base,
    agents.flatMap((agent) => projectFiles(agent, workflows, scope)),
  );
}

const notesFor = (agents: Agent[], scope: Scope) =>
  agents.flatMap((agent) => scopeNotes(agent, scope));

function installGlobal(root: string, agents: Agent[]): InstallResult {
  assertNoConflict("global", root, agents);
  const files = syncAgents(homedir(), agents, "global");
  writeUserConfig({ agents });
  return { scope: "global", config: { agents }, files, notes: notesFor(agents, "global") };
}

export async function init(root: string, options: InitOptions): Promise<InstallResult> {
  const flagScope = parseScope(options.scope);
  const interactive = !options.yes && options.agents === undefined && process.stdin.isTTY;
  const answers = interactive ? await ask(options) : {};
  const scope = answers.scope ?? flagScope;
  const flagAgents = options.agents !== undefined ? parseAgents(options.agents) : undefined;

  if (scope === "global") {
    const result = installGlobal(root, answers.agents ?? flagAgents ?? loadUserConfig().agents);
    if (interactive) {
      clack.outro(
        "Listo. Para usar specflow en un proyecto, ejecuta allí «specflow init» sin agentes: crea las specs y PROGRESS.md.",
      );
    }
    return result;
  }

  assertProjectRoot(root);
  mkdirSync(root, { recursive: true });
  const current = loadProject(root).config;
  const config = configSchema.parse({
    ...current,
    ...(options.specsDir ? { specsDir: options.specsDir } : {}),
    ...(options.lang ? { lang: options.lang } : {}),
    ...(flagAgents !== undefined ? { agents: flagAgents } : {}),
    ...answers,
  });
  assertNoConflict("project", root, config.agents);
  const files = syncAgents(root, config.agents);
  writeConfig(root, config);

  const project = loadProject(root);
  mkdirSync(project.specsDir, { recursive: true });
  const keep = safeJoin(project.specsDir, ".gitkeep");
  if (!existsSync(keep)) writeFileSync(keep, "");
  syncProgress(project);
  if (interactive) clack.outro("Listo. Crea tu primera spec con «specflow new <slug>».");
  return { scope: "project", config, files, notes: [] };
}

/** `specflow sync`: regenerates the agent files of the given scope. */
export function sync(root: string, scope: Scope): Omit<InstallResult, "config"> {
  if (scope === "global") {
    const { agents } = loadUserConfig();
    assertNoConflict("global", root, agents);
    return {
      scope,
      files: syncAgents(homedir(), agents, "global"),
      notes: notesFor(agents, "global"),
    };
  }
  assertProjectRoot(root);
  const { agents } = loadProject(root).config;
  assertNoConflict("project", root, agents);
  return { scope, files: syncAgents(root, agents), notes: [] };
}
