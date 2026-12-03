import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { safeJoin } from "@specflow/core";
import type { FileAction } from "./types.ts";

const BLOCK_START = "<!-- specflow:start -->";
const BLOCK_END = "<!-- specflow:end -->";

export type ApplyResult = { path: string; status: "created" | "updated" | "unchanged" };

function upsertBlock(current: string, content: string): string {
  const block = `${BLOCK_START}\n${content}\n${BLOCK_END}`;
  if (current.includes(BLOCK_START) && current.includes(BLOCK_END)) {
    return current.replace(new RegExp(`${BLOCK_START}[\\s\\S]*?${BLOCK_END}`), block);
  }
  return current.trim() ? `${current.trimEnd()}\n\n${block}\n` : `${block}\n`;
}

export function renderAction(action: FileAction, current: string | undefined): string {
  switch (action.kind) {
    case "write":
      return action.content;
    case "block":
      return upsertBlock(current ?? "", action.content);
    case "json-mcp": {
      const json = current?.trim() ? JSON.parse(current) : {};
      json.mcpServers = { ...(json.mcpServers ?? {}), specflow: action.server };
      return `${JSON.stringify(json, null, 2)}\n`;
    }
    case "toml-table": {
      const text = current ?? "";
      if (text.includes(`[${action.table}]`)) return text;
      return text.trim() ? `${text.trimEnd()}\n\n${action.content}` : action.content;
    }
  }
}

/** Writes the actions under `root`, never outside it. Idempotent. */
export function applyActions(root: string, actions: FileAction[]): ApplyResult[] {
  return actions.map((action) => {
    const target = safeJoin(root, action.path);
    const current = existsSync(target) ? readFileSync(target, "utf8") : undefined;
    const next = renderAction(action, current);
    if (next === current) return { path: action.path, status: "unchanged" };
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, next);
    return { path: action.path, status: current === undefined ? "created" : "updated" };
  });
}
