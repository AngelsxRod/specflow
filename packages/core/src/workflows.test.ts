import { describe, expect, it } from "vitest";
import { loadWorkflows } from "./assets.ts";

const workflows = Object.fromEntries(loadWorkflows().map((w) => [w.name, w.body]));

describe("workflows", () => {
  it.each(["specify", "plan", "implement", "status"])("%s asks the user with options", (name) => {
    expect(workflows[name]).toMatch(/pregunta[s]? (al usuario )?con opciones/);
  });

  it("specify records the answers and offers the approval as a question", () => {
    expect(workflows.specify).toContain("AskUserQuestion");
    expect(workflows.specify).toContain("opciones numeradas");
    expect(workflows.specify).toContain("- [x] ¿…? Respuesta");
    expect(workflows.specify).toContain("Aprobar / Revisar antes");
  });
});
