import type { Issue, Spec } from "@specflow/core";
import { ratio } from "@specflow/core";

export function printJson(value: unknown): void {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

export function table(rows: string[][]): string {
  const widths =
    rows[0]?.map((_, col) => Math.max(...rows.map((r) => (r[col] ?? "").length))) ?? [];
  return rows.map((r) => r.map((cell, col) => cell.padEnd(widths[col] ?? 0)).join("  ")).join("\n");
}

export function specsTable(specs: Spec[]): string {
  if (specs.length === 0) return "No hay specs. Crea una con «specflow new <slug>».";
  return table([
    ["ID", "ESTADO", "FASE", "CRITERIOS", "TAREAS", "TÍTULO"],
    ...specs.map((s) => [
      s.id,
      s.meta.status,
      String(s.meta.phase ?? "—"),
      ratio(s.criteria.filter((c) => c.done).length, s.criteria.length),
      s.tasks ? ratio(s.tasks.filter((t) => t.done).length, s.tasks.length) : "—",
      s.meta.title,
    ]),
  ]);
}

export function issuesText(issues: Issue[]): string {
  if (issues.length === 0) return "✔ Sin problemas.";
  return issues
    .map((i) => `${i.level === "error" ? "✖" : "⚠"} ${i.spec} [${i.code}] ${i.message}`)
    .join("\n");
}
