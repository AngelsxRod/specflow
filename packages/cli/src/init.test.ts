import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { init } from "./init.ts";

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
