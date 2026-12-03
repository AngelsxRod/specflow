import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { relative } from "node:path";
import matter from "gray-matter";
import { renderTemplate } from "./assets.ts";
import type { Project } from "./config.ts";
import {
  type Checkbox,
  type Criterion,
  parseCheckboxes,
  parseCriteria,
  sectionRange,
  setCheckbox,
} from "./markdown.ts";
import { safeJoin } from "./paths.ts";
import {
  type Frontmatter,
  frontmatterSchema,
  type Lang,
  type SpecStatus,
  slugSchema,
} from "./schema.ts";
import { detectLang, SECTIONS } from "./sections.ts";

export class SpecflowError extends Error {}

export interface Spec {
  id: string;
  slug: string;
  /** Folder relative to the project root, with forward slashes. */
  dir: string;
  lang: Lang;
  meta: Frontmatter;
  /** Frontmatter validation errors; empty when valid. */
  metaErrors: string[];
  body: string;
  criteria: Criterion[];
  openQuestions: Checkbox[];
  hasPlan: boolean;
  tasks: Checkbox[] | null;
}

const DIR_NAME = /^(\d{3,})-([a-z0-9-]+)$/;

function specFolders(project: Project): { id: string; slug: string; name: string }[] {
  if (!existsSync(project.specsDir)) return [];
  return readdirSync(project.specsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      const match = DIR_NAME.exec(entry.name);
      return match ? [{ id: match[1] as string, slug: match[2] as string, name: entry.name }] : [];
    })
    .sort((a, b) => Number(a.id) - Number(b.id));
}

function readSpec(project: Project, folder: { id: string; slug: string; name: string }): Spec {
  const abs = safeJoin(project.specsDir, folder.name);
  const file = safeJoin(abs, "spec.md");
  const parsed = matter(existsSync(file) ? readFileSync(file, "utf8") : "", {});
  const result = frontmatterSchema.safeParse(parsed.data);
  const body = parsed.content;
  const lang = detectLang(body, project.config.lang);
  const names = SECTIONS[lang];
  const tasksFile = safeJoin(abs, "tasks.md");
  const criteriaRange = sectionRange(body, names.criteria);
  const questionsRange = sectionRange(body, names.questions);

  return {
    id: folder.id,
    slug: folder.slug,
    dir: relative(project.root, abs).split("\\").join("/"),
    lang,
    meta: result.success
      ? result.data
      : { id: folder.id, title: String(parsed.data.title ?? folder.slug), status: "draft" },
    metaErrors: result.success
      ? []
      : result.error.issues.map((i) => `${i.path.join(".") || "frontmatter"}: ${i.message}`),
    body,
    criteria: criteriaRange ? parseCriteria(body, criteriaRange) : [],
    openQuestions: questionsRange
      ? parseCheckboxes(body, questionsRange).filter((q) => !q.done)
      : [],
    hasPlan: existsSync(safeJoin(abs, "plan.md")),
    tasks: existsSync(tasksFile) ? parseCheckboxes(readFileSync(tasksFile, "utf8")) : null,
  };
}

export function listSpecs(project: Project): Spec[] {
  return specFolders(project).map((folder) => readSpec(project, folder));
}

/** Accepts "001", "1" or the folder name "001-slug". */
export function getSpec(project: Project, ref: string): Spec {
  const wanted = ref.trim();
  const folder = specFolders(project).find(
    (f) => f.name === wanted || (/^\d+$/.test(wanted) && Number(f.id) === Number(wanted)),
  );
  if (!folder) throw new SpecflowError(`No existe la spec «${ref}».`);
  return readSpec(project, folder);
}

export function specPath(project: Project, spec: Spec, file = "spec.md"): string {
  return safeJoin(project.root, spec.dir, file);
}

export interface CreateSpecInput {
  slug: string;
  title?: string;
  phase?: number;
  ticket?: string;
}

export function createSpec(project: Project, input: CreateSpecInput): Spec {
  const slug = slugSchema.parse(input.slug);
  const folders = specFolders(project);
  if (folders.some((f) => f.slug === slug)) {
    throw new SpecflowError(`Ya existe una spec con el slug «${slug}».`);
  }
  const next = folders.reduce((max, f) => Math.max(max, Number(f.id)), 0) + 1;
  const id = String(next).padStart(3, "0");
  const title = input.title?.trim() || slug.replace(/-/g, " ");
  const meta = frontmatterSchema.parse({
    id,
    title,
    status: "draft",
    phase: input.phase,
    ticket: input.ticket,
    created: new Date().toISOString().slice(0, 10),
  });
  const dir = safeJoin(project.specsDir, `${id}-${slug}`);
  mkdirSync(dir, { recursive: true });
  const body = renderTemplate(project.config.lang, "spec", { title });
  writeFileSync(safeJoin(dir, "spec.md"), matter.stringify(body, stripUndefined(meta)));
  return getSpec(project, id);
}

export type ScaffoldFile = "plan" | "tasks";

export function scaffold(project: Project, ref: string, file: ScaffoldFile): string {
  const spec = getSpec(project, ref);
  const target = specPath(project, spec, `${file}.md`);
  if (existsSync(target)) throw new SpecflowError(`${file}.md ya existe en ${spec.dir}.`);
  writeFileSync(target, renderTemplate(spec.lang, file, { title: spec.meta.title }));
  return target;
}

function writeMeta(project: Project, spec: Spec, meta: Frontmatter, body = spec.body): void {
  writeFileSync(specPath(project, spec), matter.stringify(body, stripUndefined(meta)));
}

function stripUndefined<T extends object>(value: T): Record<string, unknown> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined));
}

/** Why `spec` cannot move to `status`; empty when allowed. */
export function transitionBlockers(spec: Spec, status: SpecStatus): string[] {
  const blockers: string[] = [];
  if (spec.metaErrors.length) blockers.push("El frontmatter no es válido.");
  if (status === "approved") {
    if (spec.criteria.length === 0) blockers.push("La spec no tiene criterios de aceptación.");
    if (spec.openQuestions.length) {
      blockers.push(`Quedan ${spec.openQuestions.length} preguntas abiertas sin resolver.`);
    }
  }
  if (status === "in-progress") {
    if (spec.meta.status === "draft") blockers.push("La spec debe estar aprobada.");
    if (!spec.hasPlan) blockers.push("Falta plan.md.");
    if (!spec.tasks) blockers.push("Falta tasks.md.");
  }
  if (status === "done") {
    const pendingCriteria = spec.criteria.filter((c) => !c.done).map((c) => c.id);
    if (pendingCriteria.length)
      blockers.push(`Criterios sin verificar: ${pendingCriteria.join(", ")}.`);
    const pendingTasks = (spec.tasks ?? []).filter((t) => !t.done).length;
    if (pendingTasks) blockers.push(`Quedan ${pendingTasks} tareas pendientes.`);
  }
  return blockers;
}

export function setStatus(project: Project, ref: string, status: SpecStatus, force = false): Spec {
  const spec = getSpec(project, ref);
  const blockers = transitionBlockers(spec, status);
  if (blockers.length && !force) {
    throw new SpecflowError(`No se puede pasar a «${status}»:\n- ${blockers.join("\n- ")}`);
  }
  writeMeta(project, spec, { ...spec.meta, status });
  return getSpec(project, ref);
}

export function markCriterion(
  project: Project,
  ref: string,
  criterionId: string,
  done = true,
): Spec {
  const spec = getSpec(project, ref);
  const criterion = spec.criteria.find((c) => c.id === criterionId.toUpperCase());
  if (!criterion)
    throw new SpecflowError(`La spec ${spec.id} no tiene el criterio ${criterionId}.`);
  writeMeta(project, spec, spec.meta, setCheckbox(spec.body, criterion.line, done));
  return getSpec(project, ref);
}

export function completeTask(project: Project, ref: string, index: number, done = true): Spec {
  const spec = getSpec(project, ref);
  const task = spec.tasks?.find((t) => t.index === index);
  if (!task) throw new SpecflowError(`La spec ${spec.id} no tiene la tarea ${index}.`);
  const file = specPath(project, spec, "tasks.md");
  writeFileSync(file, setCheckbox(readFileSync(file, "utf8"), task.line, done));
  return getSpec(project, ref);
}

export interface NextStep {
  spec?: Spec;
  task?: Checkbox;
  /** Short instruction for the human or agent. */
  hint: string;
}

/** The first pending task of the in-progress specs, or what to do instead. */
export function nextStep(project: Project, ref?: string): NextStep {
  const specs = ref ? [getSpec(project, ref)] : listSpecs(project);
  const byPhase = [...specs].sort(
    (a, b) => (a.meta.phase ?? 0) - (b.meta.phase ?? 0) || Number(a.id) - Number(b.id),
  );
  for (const spec of byPhase.filter((s) => s.meta.status === "in-progress")) {
    const task = spec.tasks?.find((t) => !t.done);
    if (task) return { spec, task, hint: `Implementa la tarea ${task.index} de ${spec.id}.` };
    return { spec, hint: `Todas las tareas de ${spec.id} están hechas: verifica sus criterios.` };
  }
  const approved = byPhase.find((s) => s.meta.status === "approved");
  if (approved)
    return { spec: approved, hint: `Planifica la spec ${approved.id} (plan.md y tasks.md).` };
  const draft = byPhase.find((s) => s.meta.status === "draft");
  if (draft) {
    return {
      spec: draft,
      hint: draft.openQuestions.length
        ? `Resuelve las preguntas abiertas de ${draft.id} y apruébala.`
        : `Revisa la spec ${draft.id} y apruébala.`,
    };
  }
  return { hint: "No hay trabajo pendiente. Crea una spec nueva con «specflow new»." };
}
