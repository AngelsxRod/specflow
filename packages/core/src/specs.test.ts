import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { checkSpec } from "./check.ts";
import { loadProject, type Project } from "./config.ts";
import { safeJoin } from "./paths.ts";
import { syncProgress } from "./progress.ts";
import {
  completeTask,
  createSpec,
  getSpec,
  listSpecs,
  markCriterion,
  nextStep,
  scaffold,
  setStatus,
  specPath,
} from "./specs.ts";

let project: Project;

beforeEach(() => {
  project = loadProject(mkdtempSync(join(tmpdir(), "specflow-")));
});

/** Replaces the template placeholders with a realistic, approvable spec body. */
function fillSpec(id: string): void {
  const file = specPath(project, getSpec(project, id));
  const text = readFileSync(file, "utf8")
    .replace(
      "- [ ] **CA-1** <Comprobable con una prueba, un comando o un paso manual concreto.>",
      "- [ ] **CA-1** El formulario no muestra autocompletado.\n- [ ] **CA-2** Los errores no cambian la altura.",
    )
    .replace(
      "- [ ] <¿Pregunta que debe responder el usuario antes de aprobar? Opciones: A (recomendada) · B · C>",
      "- [x] ¿Aplica al login? Sí.",
    );
  writeFileSync(file, text);
}

describe("specs", () => {
  it("creates sequential specs from the template", () => {
    const first = createSpec(project, { slug: "sin-autocompletado", title: "Sin autocompletado" });
    const second = createSpec(project, { slug: "datepicker", phase: 2 });
    expect(first.id).toBe("001");
    expect(first.dir).toBe("specs/001-sin-autocompletado");
    expect(first.meta).toMatchObject({ title: "Sin autocompletado", status: "draft" });
    expect(second.id).toBe("002");
    expect(second.meta.phase).toBe(2);
    expect(listSpecs(project).map((s) => s.id)).toEqual(["001", "002"]);
    expect(getSpec(project, "1").slug).toBe("sin-autocompletado");
  });

  it("rejects invalid or duplicated slugs", () => {
    createSpec(project, { slug: "uno" });
    expect(() => createSpec(project, { slug: "uno" })).toThrow(/Ya existe/);
    expect(() => createSpec(project, { slug: "../fuera" })).toThrow();
  });

  it("walks a spec through the whole lifecycle", () => {
    createSpec(project, { slug: "flujo" });
    expect(() => setStatus(project, "001", "approved")).toThrow(/Preguntas abiertas/);

    fillSpec("001");
    expect(setStatus(project, "001", "approved").meta.status).toBe("approved");
    expect(() => setStatus(project, "001", "in-progress")).toThrow(/plan.md/);

    scaffold(project, "001", "plan");
    scaffold(project, "001", "tasks");
    expect(setStatus(project, "001", "in-progress").meta.status).toBe("in-progress");

    const next = nextStep(project);
    expect(next.task?.index).toBe(1);
    completeTask(project, "001", 1);
    completeTask(project, "001", 2);
    expect(nextStep(project).hint).toMatch(/verifica/);

    expect(() => setStatus(project, "001", "done")).toThrow(/CA-1, CA-2/);
    markCriterion(project, "001", "CA-1");
    markCriterion(project, "001", "ca-2");
    const done = setStatus(project, "001", "done");
    expect(done.meta.status).toBe("done");
    expect(checkSpec(done).filter((i) => i.level === "error")).toEqual([]);
  });

  it("reports structural problems", () => {
    const spec = createSpec(project, { slug: "rota" });
    const file = specPath(project, spec);
    writeFileSync(file, "---\nid: 7\ntitle: Rota\nstatus: done\n---\n\n## Problema\n\nAlgo\n");
    const codes = checkSpec(getSpec(project, "001")).map((i) => i.code);
    expect(codes).toEqual(
      expect.arrayContaining(["id-mismatch", "missing-section", "no-criteria", "missing-plan"]),
    );
  });

  it("keeps the progress table in sync", () => {
    createSpec(project, { slug: "uno", title: "Primera" });
    const file = syncProgress(project);
    const text = readFileSync(file, "utf8");
    expect(text).toContain(
      "| [001](specs/001-uno/spec.md) | Primera | —    | —      | Borrador | 0/1       | —      |",
    );
    syncProgress(project);
    expect(readFileSync(file, "utf8").match(/specflow:status:start/g)).toHaveLength(1);
  });
});

describe("safeJoin", () => {
  it("refuses paths outside the base", () => {
    expect(() => safeJoin("/tmp/a", "../b")).toThrow(/fuera del proyecto/);
    expect(safeJoin("/tmp/a", "b/c")).toBe("/tmp/a/b/c");
  });
});

describe("open questions with options", () => {
  it("the template shows options and still counts as an open question", () => {
    const spec = createSpec(project, { slug: "con-opciones" });
    const text = readFileSync(specPath(project, spec), "utf8");
    expect(text).toMatch(/- \[ \] <¿.+\? Opciones: A \(recomendada\) · B · C>/);
    expect(getSpec(project, spec.id).openQuestions).toHaveLength(1);
    expect(() => setStatus(project, spec.id, "approved")).toThrow();
  });
});
