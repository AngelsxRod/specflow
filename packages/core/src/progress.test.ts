import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { format } from "prettier";
import { describe, expect, it } from "vitest";
import { loadProject } from "./config.ts";
import { markdownTable, syncProgress } from "./progress.ts";
import { createSpec } from "./specs.ts";

describe("PROGRESS.md and Prettier", () => {
  it("writes a table Prettier leaves untouched, and is stable", async () => {
    const project = loadProject(mkdtempSync(join(tmpdir(), "specflow-progress-")));
    createSpec(project, { slug: "sin-autocompletado", title: "Sin autocompletado del navegador" });
    createSpec(project, {
      slug: "validacion",
      title: "Validación propia, sin saltos de altura",
      phase: 1,
      ticket: "UX-02",
    });
    syncProgress(project);
    const text = readFileSync(project.progressFile, "utf8");
    expect(await format(text, { parser: "markdown" })).toBe(text);
    syncProgress(project);
    expect(readFileSync(project.progressFile, "utf8")).toBe(text);
  });

  it("rewrites an old unaligned table without duplicating it", () => {
    const project = loadProject(mkdtempSync(join(tmpdir(), "specflow-progress-")));
    createSpec(project, { slug: "uno", title: "Uno" });
    writeFileSync(
      project.progressFile,
      "# PROGRESS\n\n<!-- specflow:status:start -->\n| ID | Título |\n| --- | --- |\n<!-- specflow:status:end -->\n\n## Notas\n",
    );
    syncProgress(project);
    const text = readFileSync(project.progressFile, "utf8");
    expect(text.match(/specflow:status:start/g)).toHaveLength(1);
    expect(text).toContain("<!-- specflow:status:start -->\n\n| ID ");
    expect(text).toContain("|\n\n<!-- specflow:status:end -->\n\n## Notas\n");
  });

  it("pads columns to the widest cell, with accents counted once", () => {
    expect(markdownTable(["ID", "Título"], [["1", "Validación"]])).toBe(
      "| ID  | Título     |\n| --- | ---------- |\n| 1   | Validación |",
    );
  });
});
