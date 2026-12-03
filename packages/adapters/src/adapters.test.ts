import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AGENTS, loadWorkflows } from "@specflow/core";
import { describe, expect, it } from "vitest";
import { projectFiles } from "./agents.ts";
import { applyActions } from "./apply.ts";
import { pluginFiles } from "./plugins.ts";

const workflows = loadWorkflows();

describe("projectFiles", () => {
  it.each(AGENTS)("generates stable files for %s", (agent) => {
    const files = projectFiles(agent, workflows);
    expect(files.map((f) => `${f.kind} ${f.path}`)).toMatchSnapshot();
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

  it("refuses to write outside the project", () => {
    const root = mkdtempSync(join(tmpdir(), "specflow-adapters-"));
    expect(() => applyActions(root, [{ kind: "write", path: "../x", content: "" }])).toThrow();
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
