import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { safeJoin } from "@specflow/core";
import type { FileAction } from "./types.ts";

const BLOCK_START = "<!-- specflow:start -->";
const BLOCK_END = "<!-- specflow:end -->";

export type ApplyResult = { path: string; status: "created" | "updated" | "unchanged" };

function upsertBlock(current: string, content: string): string {
  // Blank lines around the content: the layout Prettier leaves, so formatting changes nothing.
  const block = `${BLOCK_START}\n\n${content}\n\n${BLOCK_END}`;
  if (current.includes(BLOCK_START) && current.includes(BLOCK_END)) {
    return current.replace(new RegExp(`${BLOCK_START}[\\s\\S]*?${BLOCK_END}`), block);
  }
  return current.trim() ? `${current.trimEnd()}\n\n${block}\n` : `${block}\n`;
}

function parseJson(path: string, text: string | undefined): Record<string, unknown> {
  if (!text?.trim()) return {};
  try {
    const value = JSON.parse(text);
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch {}
  throw new Error(`No se pudo leer ${path} como JSON; corrígelo y vuelve a intentarlo.`);
}

export function renderAction(action: FileAction, current: string | undefined): string {
  switch (action.kind) {
    case "write":
      return action.content;
    case "block":
      return upsertBlock(current ?? "", action.content);
    case "json-mcp": {
      const json = parseJson(action.path, current);
      json.mcpServers = { ...((json.mcpServers as object) ?? {}), specflow: action.server };
      return `${JSON.stringify(json, null, 2)}\n`;
    }
    case "json-set": {
      const json = parseJson(action.path, current);
      let node: Record<string, unknown> = json;
      for (const key of action.keys.slice(0, -1)) {
        const child = node[key];
        node[key] = child && typeof child === "object" && !Array.isArray(child) ? { ...child } : {};
        node = node[key] as Record<string, unknown>;
      }
      node[action.keys.at(-1) as string] = action.value;
      return `${JSON.stringify(json, null, 2)}\n`;
    }
    case "toml-table": {
      const text = current ?? "";
      if (text.includes(`[${action.table}]`)) return text;
      return text.trim() ? `${text.trimEnd()}\n\n${action.content}` : action.content;
    }
  }
}

/**
 * Writes the actions under `root`, never outside it. Idempotent. Every file is rendered before
 * anything is written, so an unreadable settings file aborts the whole run.
 */
export function applyActions(root: string, actions: FileAction[]): ApplyResult[] {
  const planned = actions.map((action) => {
    const target = safeJoin(root, action.path);
    const current = existsSync(target) ? readFileSync(target, "utf8") : undefined;
    return { action, target, current, next: renderAction(action, current) };
  });
  return planned.map(({ action, target, current, next }) => {
    if (next === current) return { path: action.path, status: "unchanged" };
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, next);
    return { path: action.path, status: current === undefined ? "created" : "updated" };
  });
}
