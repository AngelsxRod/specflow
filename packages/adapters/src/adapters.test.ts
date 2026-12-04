import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadWorkflows } from "@specflow/core";
import { format } from "prettier";
import { describe, expect, it } from "vitest";
import {
  AGENT_TABLE,
  type AgentDef,
  agentIds,
  installFiles,
  parseAgentList,
  projectFiles,
  scopeNotes,
} from "./agents.ts";
import { applyActions } from "./apply.ts";
import { agentGuide, skillMarkdown } from "./content.ts";
import { pluginFiles } from "./plugins.ts";

const workflows = loadWorkflows();

describe("projectFiles", () => {
  it.each(agentIds())("generates stable files for %s", (agent) => {
    const files = projectFiles(agent, workflows);
    expect(files.map((f) => `${f.kind} ${f.path}`)).toMatchSnapshot();
  });

  it.each(agentIds())("generates stable global files for %s", (agent) => {
    const files = projectFiles(agent, workflows, "global");
    expect(files.map((f) => `${f.kind} ${f.path}`)).toMatchSnapshot();
  });

  it("writes a global guide that only applies to specflow projects", () => {
    const guide = projectFiles("codex", workflows, "global").find((f) => f.kind === "block");
    expect(guide?.path).toBe(".codex/AGENTS.md");
    expect(guide?.kind === "block" && guide.content).toContain("En los proyectos que tengan");
    const cursorMcp = projectFiles("cursor", workflows, "global").find(
      (f) => f.kind === "json-mcp",
    );
    expect(cursorMcp?.kind === "json-mcp" && cursorMcp.server.args).toEqual(["mcp"]);
  });

  it("warns about what Cursor cannot install globally", () => {
    expect(scopeNotes("cursor", "global")).toHaveLength(2);
    expect(scopeNotes("cursor", "project")).toEqual([]);
    expect(scopeNotes("claude", "global")).toEqual([]);
  });

  it("derives everything from the agent table", () => {
    const fake: AgentDef = {
      id: "prueba",
      label: "Agente de prueba",
      group: "additional",
      location: { project: ".prueba", global: "~/.prueba" },
      files: () => [{ kind: "write", path: ".prueba/specflow.md", content: "x" }],
      notes: () => ["nota"],
    };
    const table = [...AGENT_TABLE, fake];
    expect(agentIds(table)).toContain("prueba");
    expect(parseAgentList("claude, prueba", table)).toEqual(["claude", "prueba"]);
    expect(() => parseAgentList("prueba")).toThrow(/Agente desconocido «prueba»/);
    expect(projectFiles("prueba", workflows, "project", table)).toEqual(
      fake.files(workflows, "project"),
    );
    expect(scopeNotes("prueba", "global", table)).toEqual(["nota"]);
  });

  it("translates the arguments placeholder for each agent", () => {
    const gemini = projectFiles("gemini", workflows).find((f) => f.path.endsWith("specify.toml"));
    expect(gemini?.kind === "write" && gemini.content).toContain("{{args}}");
    const cursor = projectFiles("cursor", workflows).find((f) => f.path.endsWith("specify.md"));
    expect(cursor?.kind === "write" && cursor.content).not.toContain("$ARGUMENTS");
  });
});

describe("applyActions", () => {
  it("is idempotent and keeps existing settings", () => {
    const root = mkdtempSync(join(tmpdir(), "specflow-adapters-"));
    writeFileSync(
      join(root, ".mcp.json"),
      JSON.stringify({ mcpServers: { other: { command: "x" } } }),
    );
    writeFileSync(join(root, "AGENTS.md"), "# Reglas propias\n");

    const actions = [...projectFiles("claude", workflows), ...projectFiles("codex", workflows)];
    const first = applyActions(root, actions);
    expect(first.find((r) => r.path === ".mcp.json")?.status).toBe("updated");
    expect(applyActions(root, actions).every((r) => r.status === "unchanged")).toBe(true);

    const mcp = JSON.parse(readFileSync(join(root, ".mcp.json"), "utf8"));
    expect(Object.keys(mcp.mcpServers)).toEqual(["other", "specflow"]);
    const agents = readFileSync(join(root, "AGENTS.md"), "utf8");
    expect(agents.startsWith("# Reglas propias")).toBe(true);
    expect(agents.match(/specflow:start/g)).toHaveLength(1);
    expect(readFileSync(join(root, ".codex/config.toml"), "utf8")).toContain(
      "[mcp_servers.specflow]",
    );
  });

  it("keeps the rest of the user's settings when installing globally", () => {
    const home = mkdtempSync(join(tmpdir(), "specflow-home-"));
    writeFileSync(join(home, ".claude.json"), JSON.stringify({ numStartups: 3, projects: {} }));
    const actions = projectFiles("claude", workflows, "global");
    applyActions(home, actions);
    const settings = JSON.parse(readFileSync(join(home, ".claude.json"), "utf8"));
    expect(settings).toMatchObject({ numStartups: 3, projects: {} });
    expect(settings.mcpServers.specflow).toEqual({ command: "specflow", args: ["mcp"] });
    expect(applyActions(home, actions).every((r) => r.status === "unchanged")).toBe(true);
  });

  it("writes nothing when a settings file is not valid JSON", () => {
    const root = mkdtempSync(join(tmpdir(), "specflow-adapters-"));
    mkdirSync(join(root, ".gemini"));
    writeFileSync(join(root, ".gemini/settings.json"), "{ roto");
    expect(() => applyActions(root, projectFiles("gemini", workflows))).toThrow(
      /No se pudo leer .gemini\/settings.json como JSON/,
    );
    expect(existsSync(join(root, ".gemini/commands"))).toBe(false);
    expect(existsSync(join(root, "GEMINI.md"))).toBe(false);
  });

  it("sets nested JSON keys and keeps the rest of opencode.json", () => {
    const root = mkdtempSync(join(tmpdir(), "specflow-adapters-"));
    writeFileSync(
      join(root, "opencode.json"),
      JSON.stringify({ theme: "x", mcp: { servers: { otro: { type: "local", command: ["o"] } } } }),
    );
    const actions = projectFiles("opencode", workflows);
    expect(applyActions(root, actions).find((r) => r.path === "opencode.json")?.status).toBe(
      "updated",
    );
    const config = JSON.parse(readFileSync(join(root, "opencode.json"), "utf8"));
    expect(config.theme).toBe("x");
    expect(Object.keys(config.mcp.servers)).toEqual(["otro", "specflow"]);
    expect(config.mcp.servers.specflow).toEqual({ type: "local", command: ["specflow", "mcp"] });
    expect(applyActions(root, actions).every((r) => r.status === "unchanged")).toBe(true);
  });

  it("refuses to write outside the project", () => {
    const root = mkdtempSync(join(tmpdir(), "specflow-adapters-"));
    expect(() => applyActions(root, [{ kind: "write", path: "../x", content: "" }])).toThrow();
  });
});

describe("Prettier", () => {
  it("leaves the agent guide block untouched", async () => {
    const root = mkdtempSync(join(tmpdir(), "specflow-prettier-"));
    writeFileSync(join(root, "AGENTS.md"), "# Reglas propias\n");
    const actions = projectFiles("codex", workflows).filter((f) => f.kind === "block");
    applyActions(root, actions);
    const text = readFileSync(join(root, "AGENTS.md"), "utf8");
    expect(await format(text, { parser: "markdown" })).toBe(text);
    expect(applyActions(root, actions).every((r) => r.status === "unchanged")).toBe(true);
  });

  it("rewrites an old block to the new layout without duplicating it", () => {
    const root = mkdtempSync(join(tmpdir(), "specflow-prettier-"));
    writeFileSync(
      join(root, "AGENTS.md"),
      "# Reglas\n\n<!-- specflow:start -->\nviejo\n<!-- specflow:end -->\n\nfinal\n",
    );
    applyActions(
      root,
      projectFiles("codex", workflows).filter((f) => f.kind === "block"),
    );
    const text = readFileSync(join(root, "AGENTS.md"), "utf8");
    expect(text.match(/specflow:start/g)).toHaveLength(1);
    expect(text).toContain("<!-- specflow:start -->\n\n## Spec-Driven Development");
    expect(text).not.toContain("viejo");
    expect(text.endsWith("<!-- specflow:end -->\n\nfinal\n")).toBe(true);
  });
});

describe("agentGuide", () => {
  it("tells every agent to ask with options", () => {
    const guides = [
      agentGuide(),
      agentGuide("global"),
      skillMarkdown(workflows, (n) => n),
      ...["claude", "cursor"].flatMap((agent) =>
        projectFiles(agent, workflows)
          .filter((f) => f.kind === "write" && /SKILL\.md$|\.mdc$/.test(f.path))
          .map((f) => (f.kind === "write" ? f.content : "")),
      ),
    ];
    for (const text of guides) {
      expect(text).toContain("pregunta con opciones");
      expect(text).toMatch(/AskUserQuestion[\s\S]*request_user_input[\s\S]*question/);
      expect(text).toContain("«(Recomendado)»");
      expect(text).toContain("opciones numeradas");
    }
  });
});

describe("installFiles", () => {
  it("writes the universal skill once and nothing in the agents' own skill folders", () => {
    const files = installFiles(["codex", "opencode", "gemini"], workflows);
    const paths = files.map((f) => f.path);
    expect(paths.filter((p) => p === ".agents/skills/specflow/SKILL.md")).toHaveLength(1);
    expect(paths.filter((p) => p === "AGENTS.md")).toHaveLength(1);
    expect(
      paths.some((p) => p.startsWith(".opencode/skills") || p.startsWith(".gemini/skills")),
    ).toBe(false);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("fails when two agents would write different content to the same file", () => {
    const clash = (id: string, content: string): AgentDef => ({
      id,
      label: id,
      group: "additional",
      location: { project: "x", global: "x" },
      files: () => [{ kind: "write", path: "x.md", content }],
    });
    const table = [clash("a", "uno"), clash("b", "dos")];
    expect(() => installFiles(["a", "b"], workflows, "project", table)).toThrow(/x.md/);
  });
});

describe("pluginFiles", () => {
  it("produces valid manifests for every plugin host", () => {
    const files = pluginFiles(workflows, { version: "0.1.0", description: "d" });
    const manifests = files.filter((f) => f.kind === "write" && f.path.endsWith(".json"));
    for (const m of manifests)
      if (m.kind === "write") expect(() => JSON.parse(m.content)).not.toThrow();
    expect(files.map((f) => f.path)).toMatchSnapshot();
  });
});
