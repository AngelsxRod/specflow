import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const prompts = vi.hoisted(() => ({
  intro: vi.fn(),
  outro: vi.fn(),
  isCancel: vi.fn(() => false),
  select: vi.fn(),
  multiselect: vi.fn(),
}));
vi.mock("@clack/prompts", () => prompts);
const picker = vi.hoisted(() => ({ pickAgents: vi.fn() }));
vi.mock("./agent-picker.ts", () => picker);

const { init } = await import("./init.ts");

beforeEach(() => {
  vi.stubEnv("HOME", mkdtempSync(join(tmpdir(), "specflow-home-")));
  vi.stubEnv("XDG_CONFIG_HOME", "");
  Object.defineProperty(process.stdin, "isTTY", { value: true, configurable: true });
  for (const fn of [...Object.values(prompts), picker.pickAgents]) fn.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
  Object.defineProperty(process.stdin, "isTTY", { value: undefined, configurable: true });
});

describe("interactive init", () => {
  it("asks for the install scope first, with Proyecto as the default", async () => {
    prompts.select.mockResolvedValueOnce("project").mockResolvedValueOnce("es");
    picker.pickAgents.mockResolvedValueOnce(["claude"]);
    const root = mkdtempSync(join(tmpdir(), "specflow-init-"));
    const result = await init(root, {});

    const first = prompts.select.mock.calls[0]?.[0];
    expect(first).toMatchObject({ message: "Alcance de instalación", initialValue: "project" });
    expect(first.options.map((o: { label: string }) => o.label)).toEqual(["Proyecto", "Global"]);
    expect(prompts.select.mock.invocationCallOrder[0]).toBeLessThan(
      picker.pickAgents.mock.invocationCallOrder[0] ?? 0,
    );
    expect(picker.pickAgents).toHaveBeenCalledWith({ scope: "project", taken: [] });
    expect(result).toMatchObject({ scope: "project", config: { agents: ["claude"] } });
  });

  it("skips the language question for a global install", async () => {
    prompts.select.mockResolvedValueOnce("global");
    picker.pickAgents.mockResolvedValueOnce(["codex"]);
    const result = await init(mkdtempSync(join(tmpdir(), "specflow-cwd-")), {});
    expect(prompts.select).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ scope: "global", config: { agents: ["codex"] } });
  });
});
