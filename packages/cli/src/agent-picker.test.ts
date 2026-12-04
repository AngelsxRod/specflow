import { PassThrough } from "node:stream";
import { stripVTControlCharacters } from "node:util";
import { AGENT_TABLE, type AgentDef } from "@specflow/adapters";
import { describe, expect, it } from "vitest";
import { AgentPicker, PICKER_HELP, pickAgents, pickerItems, renderPicker } from "./agent-picker.ts";

const text = (picker: AgentPicker, state: "active" | "submit" = "active") =>
  stripVTControlCharacters(renderPicker(picker, state, "¿Agentes?"));

describe("AgentPicker", () => {
  it("shows the universal group and the additional agents with their folders", () => {
    const out = text(new AgentPicker(pickerItems("project")));
    expect(out).toContain("Universal (.agents/skills) · siempre incluidos");
    expect(out).toMatch(/◼ Codex CLI\n.*◼ OpenCode\n.*◼ Gemini CLI/);
    expect(out).toContain("Agentes adicionales");
    expect(out).toContain("› ◻ Claude Code (.claude/skills)");
    expect(out).toContain("◻ Cursor (.cursor/rules)");
    expect(out).toContain("◻ Otro agente (manual) — skill en .agents/skills, MCP a mano");
    expect(out).toContain(PICKER_HELP);
    expect(out.indexOf("Universal")).toBeLessThan(out.indexOf("Agentes adicionales"));
  });

  it("shows the user's folders with the global scope", () => {
    const out = text(new AgentPicker(pickerItems("global")));
    expect(out).toContain("Universal (~/.agents/skills)");
    expect(out).toContain("Claude Code (~/.claude/skills)");
  });

  it("always includes the universal agents", () => {
    const picker = new AgentPicker(pickerItems("project"));
    expect(picker.value).toEqual(["codex", "opencode", "gemini"]);
    picker.toggleAll();
    picker.toggleAll();
    expect(picker.value).toEqual(["codex", "opencode", "gemini"]);
    expect(picker.choices.map((i) => i.id)).toEqual(["claude", "cursor", "manual"]);
  });

  it("moves, selects, selects all and summarizes", () => {
    const picker = new AgentPicker(pickerItems("project"));
    picker.move(1);
    picker.toggle();
    expect(picker.value).toContain("cursor");
    picker.move(-1);
    picker.move(-1);
    expect(picker.focused?.id).toBe("manual");
    picker.toggleAll();
    expect(picker.value).toEqual(["codex", "opencode", "gemini", "claude", "cursor", "manual"]);
    picker.toggleAll();
    expect(picker.value).toEqual(["codex", "opencode", "gemini"]);
    picker.toggle();
    expect(picker.summary()).toBe(
      "Seleccionados: Codex CLI, OpenCode, Gemini CLI, Otro agente (manual)",
    );
    expect(text(picker, "submit")).toContain("Seleccionados: Codex CLI, OpenCode");
  });

  it("filters by name, id or folder", () => {
    const picker = new AgentPicker(pickerItems("project"));
    picker.setQuery("claude");
    expect(picker.visible.map((i) => i.id)).toEqual(["claude"]);
    expect(text(picker)).not.toContain("Universal");
    picker.setQuery(".cursor");
    expect(picker.focused?.id).toBe("cursor");
    picker.setQuery("CODEX");
    expect(picker.choices).toEqual([]);
    picker.setQuery("zzz");
    expect(text(picker)).toContain("Ningún agente coincide con «zzz»");
  });

  it("disables agents installed in the other scope", () => {
    const picker = new AgentPicker(pickerItems("project", ["codex", "claude"]));
    expect(picker.value).toEqual(["opencode", "gemini"]);
    expect(picker.choices.map((i) => i.id)).toEqual(["cursor", "manual"]);
    expect(text(picker)).toContain(
      "Claude Code (.claude/skills) · ya instalado en el otro alcance",
    );
  });

  it("lists any agent added to the table", () => {
    const fake: AgentDef = {
      id: "prueba",
      label: "Agente de prueba",
      group: "additional",
      location: { project: ".prueba", global: "~/.prueba" },
      files: () => [],
    };
    const out = text(new AgentPicker(pickerItems("project", [], [...AGENT_TABLE, fake])));
    expect(out).toContain("Agente de prueba (.prueba)");
  });
});

describe("pickAgents", () => {
  it("drives the prompt with the keyboard", async () => {
    const input = new PassThrough();
    const output = new PassThrough();
    let screen = "";
    output.on("data", (chunk) => {
      screen += chunk;
    });
    const result = pickAgents({ scope: "project", input, output });
    const press = async (keys: string) => {
      input.write(keys);
      await new Promise((r) => setTimeout(r, 10));
    };
    await press("cur"); // search
    await press(" "); // select Cursor
    await press("\x7f\x7f\x7f"); // clear the search
    await press("\x1b[A"); // up: wraps to "Otro agente"
    await press(" ");
    await press("\r");
    expect(await result).toEqual(["codex", "opencode", "gemini", "cursor", "manual"]);
    expect(stripVTControlCharacters(screen)).toContain(
      "Seleccionados: Codex CLI, OpenCode, Gemini CLI, Cursor, Otro agente (manual)",
    );
  });

  it("selects everything with ctrl+a", async () => {
    const input = new PassThrough();
    const result = pickAgents({ scope: "global", input, output: new PassThrough() });
    input.write("\x01");
    await new Promise((r) => setTimeout(r, 10));
    input.write("\r");
    expect(await result).toEqual(["codex", "opencode", "gemini", "claude", "cursor", "manual"]);
  });
});
