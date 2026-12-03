import type { Project } from "./config.ts";
import { headings } from "./markdown.ts";
import { SECTIONS } from "./sections.ts";
import { listSpecs, type Spec } from "./specs.ts";

export interface Issue {
  spec: string;
  level: "error" | "warning";
  code: string;
  message: string;
}

export function checkSpec(spec: Spec): Issue[] {
  const issues: Issue[] = [];
  const add = (level: Issue["level"], code: string, message: string) =>
    issues.push({ spec: spec.id, level, code, message });

  for (const error of spec.metaErrors) add("error", "frontmatter", error);
  if (spec.meta.id !== spec.id) {
    add(
      "error",
      "id-mismatch",
      `El id del frontmatter (${spec.meta.id}) no coincide con la carpeta.`,
    );
  }

  const present = new Set(headings(spec.body).map((h) => h.toLowerCase()));
  for (const name of SECTIONS[spec.lang].required) {
    if (!present.has(name.toLowerCase()))
      add("error", "missing-section", `Falta la sección «${name}».`);
  }

  if (spec.criteria.length === 0) {
    add("error", "no-criteria", "No hay criterios de aceptación con formato «- [ ] **CA-1** …».");
  }
  const seen = new Set<string>();
  for (const criterion of spec.criteria) {
    if (seen.has(criterion.id))
      add("error", "duplicate-criterion", `${criterion.id} está repetido.`);
    seen.add(criterion.id);
    if (criterion.text.length === 0 || criterion.text.startsWith("<")) {
      add("warning", "placeholder-criterion", `${criterion.id} todavía es texto de plantilla.`);
    }
  }

  const status = spec.meta.status;
  if (status !== "draft" && spec.openQuestions.length) {
    add("warning", "open-questions", `La spec está «${status}» con preguntas abiertas.`);
  }
  if ((status === "in-progress" || status === "done") && !spec.hasPlan) {
    add("error", "missing-plan", "Falta plan.md para una spec en curso o terminada.");
  }
  if ((status === "in-progress" || status === "done") && !spec.tasks) {
    add("error", "missing-tasks", "Falta tasks.md para una spec en curso o terminada.");
  }
  if (status === "done") {
    const pending = spec.criteria.filter((c) => !c.done);
    if (pending.length) {
      add(
        "error",
        "unverified-criteria",
        `Terminada con criterios sin verificar: ${pending.map((c) => c.id).join(", ")}.`,
      );
    }
    if (spec.tasks?.some((t) => !t.done))
      add("error", "pending-tasks", "Terminada con tareas pendientes.");
  }
  if (status === "in-progress" && spec.tasks?.length && spec.tasks.every((t) => t.done)) {
    add("warning", "ready-to-verify", "Todas las tareas están hechas: verifica y cierra la spec.");
  }
  return issues;
}

export function checkProject(project: Project): Issue[] {
  return listSpecs(project).flatMap(checkSpec);
}
