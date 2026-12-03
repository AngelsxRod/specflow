import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import type { Lang } from "./schema.ts";

/**
 * Templates and workflows live in `packages/core/assets` while developing and are copied
 * next to the bundled CLI (`dist/assets`) on build.
 */
function findAssetsDir(): string {
  const candidates = [
    new URL("../assets/", import.meta.url),
    new URL("./assets/", import.meta.url),
  ];
  for (const url of candidates) {
    const dir = fileURLToPath(url);
    if (existsSync(`${dir}workflows`)) return dir;
  }
  throw new Error("No se encontraron los recursos de specflow (assets).");
}

let cached: string | undefined;
export function assetsDir(): string {
  cached ??= findAssetsDir();
  return cached;
}

export type TemplateName = "spec" | "plan" | "tasks" | "progress";

export function renderTemplate(
  lang: Lang,
  name: TemplateName,
  vars: Record<string, string> = {},
): string {
  const text = readFileSync(`${assetsDir()}templates/${lang}/${name}.md`, "utf8");
  return text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? "");
}

export interface Workflow {
  name: string;
  description: string;
  argumentHint: string;
  /** Markdown body. `$ARGUMENTS` marks where the user's input goes. */
  body: string;
}

export const WORKFLOW_ORDER = ["specify", "plan", "tasks", "implement", "verify", "status"];

export function loadWorkflows(): Workflow[] {
  const dir = `${assetsDir()}workflows/`;
  const workflows = readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const { data, content } = matter(readFileSync(dir + file, "utf8"));
      return {
        name: String(data.name),
        description: String(data.description),
        argumentHint: String(data["argument-hint"] ?? ""),
        body: content.trim(),
      };
    });
  return workflows.sort((a, b) => WORKFLOW_ORDER.indexOf(a.name) - WORKFLOW_ORDER.indexOf(b.name));
}
