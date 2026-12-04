import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { init, sync } from "./init.ts";

let home: string;

beforeEach(() => {
  home = join(mkdtempSync(join(tmpdir(), "specflow-home-")), "ana");
  mkdirSync(home);
  vi.stubEnv("HOME", home);
  vi.stubEnv("XDG_CONFIG_HOME", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

/** Every file under `dir`, relative to it. */
function tree(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name).slice(dir.length + 1))
    .sort();
}

describe("init", () => {
  it("prepares the project for the selected agents and is idempotent", async () => {
    const root = mkdtempSync(join(tmpdir(), "specflow-init-"));
    const first = await init(root, { agents: "claude,cursor", lang: "en", yes: true });
    expect(first.config).toMatchObject({
      agents: ["claude", "cursor"],
      lang: "en",
      specsDir: "specs",
    });
    expect(JSON.parse(readFileSync(join(root, "specflow.config.json"), "utf8")).agents).toEqual([
      "claude",
      "cursor",
    ]);
    expect(existsSync(join(root, "specs/.gitkeep"))).toBe(true);
    expect(readFileSync(join(root, "PROGRESS.md"), "utf8")).toContain("## Goal");
    expect(existsSync(join(root, ".claude/commands/specflow/specify.md"))).toBe(true);
    expect(existsSync(join(root, ".cursor/rules/specflow.mdc"))).toBe(true);
    expect(existsSync(join(root, ".gemini"))).toBe(false);

    const second = await init(root, { yes: true });
    expect(second.config.agents).toEqual(["claude", "cursor"]);
    expect(second.files.every((f) => f.status === "unchanged")).toBe(true);
  });

  it("creates the project folder when it does not exist", async () => {
    const root = join(mkdtempSync(join(tmpdir(), "specflow-init-")), "nuevo");
    await init(root, { agents: "", yes: true });
    expect(existsSync(join(root, "specflow.config.json"))).toBe(true);
  });

  it("rejects unknown agents", async () => {
    const root = mkdtempSync(join(tmpdir(), "specflow-init-"));
    await expect(init(root, { agents: "copilot", yes: true })).rejects.toThrow(/desconocido/);
  });
});

describe("project scope protection", () => {
  it("refuses the home folder, its parents and symlinks to it without writing", async () => {
    const link = join(dirname(home), "enlace");
    symlinkSync(home, link);
    for (const root of [home, dirname(home), link]) {
      await expect(init(root, { agents: "claude", yes: true })).rejects.toThrow(
        /carpeta personal[\s\S]*--scope global/,
      );
      expect(() => sync(root, "project")).toThrow(/carpeta personal/);
    }
    expect(tree(home)).toEqual([]);
  });

  it("lists what an earlier accidental install left in the home folder", async () => {
    writeFileSync(
      join(home, "specflow.config.json"),
      JSON.stringify({ agents: ["claude", "cursor"] }),
    );
    mkdirSync(join(home, "specs"));
    mkdirSync(join(home, ".claude/skills/specflow"), { recursive: true });
    writeFileSync(join(home, ".claude/skills/specflow/SKILL.md"), "");
    writeFileSync(join(home, ".mcp.json"), "{}");
    const error = await init(home, { yes: true }).catch((e: Error) => e.message);
    expect(error).toContain("~/specflow.config.json");
    expect(error).toContain("~/specs");
    expect(error).toContain("~/.claude/skills/specflow/");
    expect(error).toContain("~/.mcp.json (quita solo la parte de specflow)");
    expect(error).not.toContain(".cursor");
  });
});

describe("global scope", () => {
  it("installs every agent in the user's settings and nothing in the project", async () => {
    const cwd = mkdtempSync(join(tmpdir(), "specflow-cwd-"));
    writeFileSync(join(home, ".claude.json"), JSON.stringify({ numStartups: 7 }));
    const result = await init(cwd, {
      scope: "global",
      agents: "claude,codex,gemini,cursor",
      yes: true,
    });
    expect(result.scope).toBe("global");
    expect(readdirSync(cwd)).toEqual([]);
    const files = tree(home);
    expect(files).not.toContain("specflow.config.json");
    expect(files).not.toContain("PROGRESS.md");
    expect(files.some((f) => f.startsWith("specs"))).toBe(false);
    expect(files).toEqual(
      expect.arrayContaining([
        ".claude.json",
        ".claude/skills/specflow/SKILL.md",
        ".claude/commands/specflow/specify.md",
        ".agents/skills/specflow/SKILL.md",
        ".codex/AGENTS.md",
        ".codex/config.toml",
        ".gemini/commands/specflow/specify.toml",
        ".gemini/GEMINI.md",
        ".gemini/settings.json",
        ".cursor/commands/specflow-specify.md",
        ".cursor/mcp.json",
        ".config/specflow/config.json",
      ]),
    );
    expect(files.some((f) => f.startsWith(".cursor/rules"))).toBe(false);
    expect(JSON.parse(readFileSync(join(home, ".claude.json"), "utf8"))).toMatchObject({
      numStartups: 7,
      mcpServers: { specflow: { command: "specflow", args: ["mcp"] } },
    });
    expect(JSON.parse(readFileSync(join(home, ".config/specflow/config.json"), "utf8"))).toEqual({
      agents: ["claude", "codex", "gemini", "cursor"],
    });
    expect(result.notes.join("\n")).toMatch(/Cursor guarda las reglas/);

    const again = await init(cwd, { scope: "global", yes: true });
    expect(again.config.agents).toEqual(["claude", "codex", "gemini", "cursor"]);
    expect(again.files.every((f) => f.status === "unchanged")).toBe(true);
  });

  it("sync regenerates the agents saved in the user config", async () => {
    const cwd = mkdtempSync(join(tmpdir(), "specflow-cwd-"));
    await init(cwd, { scope: "global", agents: "claude", yes: true });
    rmSync(join(home, ".claude/commands"), { recursive: true });
    const result = sync(cwd, "global");
    expect(result.files.filter((f) => f.status === "created")).toHaveLength(6);
    expect(existsSync(join(home, ".claude/commands/specflow/plan.md"))).toBe(true);
    expect(existsSync(join(home, ".codex"))).toBe(false);
  });

  it("works from the home folder", async () => {
    await init(home, { scope: "global", agents: "codex", yes: true });
    expect(existsSync(join(home, ".codex/AGENTS.md"))).toBe(true);
  });

  it("writes nothing when a settings file is broken", async () => {
    mkdirSync(join(home, ".gemini"));
    writeFileSync(join(home, ".gemini/settings.json"), "{ roto");
    await expect(
      init(home, { scope: "global", agents: "claude,gemini", yes: true }),
    ).rejects.toThrow(/como JSON/);
    expect(tree(home)).toEqual([".gemini/settings.json"]);
  });

  it("rejects unknown scopes", async () => {
    await expect(init(home, { scope: "todo", yes: true })).rejects.toThrow(/Alcance desconocido/);
  });
});

describe("one scope per agent", () => {
  it("refuses a project install of an agent that is installed globally", async () => {
    const project = mkdtempSync(join(tmpdir(), "specflow-init-"));
    await init(project, { scope: "global", agents: "claude", yes: true });
    await expect(init(project, { agents: "claude,codex", yes: true })).rejects.toThrow(
      /claude ya está instalado con alcance global/,
    );
    expect(readdirSync(project)).toEqual([]);
    await expect(init(project, { agents: "codex", yes: true })).resolves.toMatchObject({
      config: { agents: ["codex"] },
    });
  });

  it("refuses a global install of an agent the current project already has", async () => {
    const project = mkdtempSync(join(tmpdir(), "specflow-init-"));
    await init(project, { agents: "gemini", yes: true });
    await expect(init(project, { scope: "global", agents: "gemini", yes: true })).rejects.toThrow(
      /ya tiene gemini con alcance proyecto/,
    );
    expect(existsSync(join(home, ".gemini"))).toBe(false);
    expect(existsSync(join(home, ".config/specflow/config.json"))).toBe(false);
  });
});

describe("OpenCode", () => {
  it("installs the shared skill, commands, guide and MCP in the project", async () => {
    const root = mkdtempSync(join(tmpdir(), "specflow-init-"));
    writeFileSync(join(root, "opencode.json"), JSON.stringify({ model: "x" }));
    const first = await init(root, { agents: "opencode", yes: true });
    const files = tree(root);
    expect(files).toEqual(
      expect.arrayContaining([
        ".agents/skills/specflow/SKILL.md",
        ".opencode/commands/specflow-specify.md",
        "AGENTS.md",
        "opencode.json",
      ]),
    );
    expect(files.some((f) => f.startsWith(".opencode/skills"))).toBe(false);
    expect(readFileSync(join(root, ".opencode/commands/specflow-plan.md"), "utf8")).toMatch(
      /^---\ndescription: .+\n---\n\n# Planificar/,
    );
    expect(JSON.parse(readFileSync(join(root, "opencode.json"), "utf8"))).toEqual({
      model: "x",
      mcp: { servers: { specflow: { type: "local", command: ["specflow", "mcp"] } } },
    });
    expect(first.files.find((f) => f.path === "opencode.json")?.status).toBe("updated");

    const second = await init(root, { yes: true });
    expect(second.files.every((f) => f.status === "unchanged")).toBe(true);
  });

  it("installs in ~/.config/opencode with the global scope", async () => {
    await init(mkdtempSync(join(tmpdir(), "specflow-cwd-")), {
      scope: "global",
      agents: "opencode",
      yes: true,
    });
    expect(tree(home)).toEqual(
      expect.arrayContaining([
        ".agents/skills/specflow/SKILL.md",
        ".config/opencode/commands/specflow-specify.md",
        ".config/opencode/AGENTS.md",
        ".config/opencode/opencode.json",
        ".config/specflow/config.json",
      ]),
    );
  });

  it("shares one copy of the skill between universal agents", async () => {
    const root = mkdtempSync(join(tmpdir(), "specflow-init-"));
    const result = await init(root, { agents: "codex,opencode,gemini", yes: true });
    const skill = result.files.filter((f) => f.path === ".agents/skills/specflow/SKILL.md");
    expect(skill).toHaveLength(1);
    expect(tree(root).filter((f) => f.endsWith("SKILL.md"))).toEqual([
      ".agents/skills/specflow/SKILL.md",
    ]);
  });
});

describe("other agent (manual)", () => {
  it("installs only the shared skill and explains how to register the MCP", async () => {
    const root = mkdtempSync(join(tmpdir(), "specflow-init-"));
    const result = await init(root, { agents: "manual", yes: true });
    const agentFiles = tree(root).filter(
      (f) => !["specflow.config.json", "PROGRESS.md", "specs/.gitkeep"].includes(f),
    );
    expect(agentFiles.every((f) => f.startsWith(".agents/skills/specflow/"))).toBe(true);
    expect(agentFiles).toContain(".agents/skills/specflow/SKILL.md");
    expect(result.notes.join("\n")).toMatch(/specflow[\s\S]*\["mcp"\]/);
  });

  it("uses ~/.agents/skills with the global scope", async () => {
    const result = await init(mkdtempSync(join(tmpdir(), "specflow-cwd-")), {
      scope: "global",
      agents: "manual",
      yes: true,
    });
    expect(tree(home).filter((f) => !f.startsWith(".config/"))).toEqual(
      expect.arrayContaining([".agents/skills/specflow/SKILL.md"]),
    );
    expect(tree(home).every((f) => f.startsWith(".agents/") || f.startsWith(".config/"))).toBe(
      true,
    );
    expect(result.notes[0]).toContain("~/.agents/skills/specflow");
  });
});
