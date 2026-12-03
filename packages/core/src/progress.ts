import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { renderTemplate } from "./assets.ts";
import type { Project } from "./config.ts";
import type { Lang } from "./schema.ts";
import { listSpecs, type Spec } from "./specs.ts";

const START = "<!-- specflow:status:start -->";
const END = "<!-- specflow:status:end -->";

const STATUS_LABELS: Record<Lang, Record<Spec["meta"]["status"], string>> = {
  es: { draft: "Borrador", approved: "Aprobada", "in-progress": "En curso", done: "Hecha" },
  en: { draft: "Draft", approved: "Approved", "in-progress": "In progress", done: "Done" },
};

const HEADERS: Record<Lang, string> = {
  es: "| ID | Título | Fase | Ticket | Estado | Criterios | Tareas |",
  en: "| ID | Title | Phase | Ticket | Status | Criteria | Tasks |",
};

export function ratio(done: number, total: number): string {
  return total === 0 ? "—" : `${done}/${total}`;
}

export function statusTable(specs: Spec[], lang: Lang): string {
  const rows = specs.map((s) => {
    const link = `[${s.id}](${s.dir}/spec.md)`;
    const criteria = ratio(s.criteria.filter((c) => c.done).length, s.criteria.length);
    const tasks = s.tasks ? ratio(s.tasks.filter((t) => t.done).length, s.tasks.length) : "—";
    return `| ${link} | ${s.meta.title} | ${s.meta.phase ?? "—"} | ${s.meta.ticket ?? "—"} | ${STATUS_LABELS[lang][s.meta.status]} | ${criteria} | ${tasks} |`;
  });
  return [HEADERS[lang], "| --- | --- | --- | --- | --- | --- | --- |", ...rows].join("\n");
}

/** Rewrites the status block of the progress file, creating the file if needed. */
export function syncProgress(project: Project): string {
  const lang = project.config.lang;
  const current = existsSync(project.progressFile)
    ? readFileSync(project.progressFile, "utf8")
    : renderTemplate(lang, "progress");
  const block = `${START}\n${statusTable(listSpecs(project), lang)}\n${END}`;
  const next =
    current.includes(START) && current.includes(END)
      ? current.replace(new RegExp(`${START}[\\s\\S]*?${END}`), block)
      : `${current.trimEnd()}\n\n${block}\n`;
  writeFileSync(project.progressFile, next);
  return project.progressFile;
}
