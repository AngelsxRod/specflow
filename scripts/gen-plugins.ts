/**
 * Regenerates the plugin folders published from this repository (Claude Code, Codex and
 * Gemini CLI) from the workflows in packages/core/assets. CI fails if the output drifts.
 */
import { readFileSync, rmSync } from "node:fs";
import { applyActions, pluginFiles } from "../packages/adapters/src/index.ts";
import { loadWorkflows } from "../packages/core/src/index.ts";

const root = new URL("..", import.meta.url).pathname;
const pkg = JSON.parse(readFileSync(`${root}packages/cli/package.json`, "utf8"));

// Start clean so files of removed workflows do not linger.
for (const dir of ["plugins/specflow/commands", "plugins/gemini/commands"]) {
  rmSync(`${root}${dir}`, { recursive: true, force: true });
}

const results = applyActions(
  root,
  pluginFiles(loadWorkflows(), { version: pkg.version, description: pkg.description }),
);
for (const result of results) {
  if (result.status !== "unchanged") console.log(`${result.status.padEnd(9)} ${result.path}`);
}
