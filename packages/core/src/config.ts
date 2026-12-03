import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { safeJoin } from "./paths.ts";
import { type Config, configSchema } from "./schema.ts";

export const CONFIG_FILE = "specflow.config.json";

export interface Project {
  root: string;
  config: Config;
  specsDir: string;
  progressFile: string;
}

export function loadProject(root: string): Project {
  const file = safeJoin(root, CONFIG_FILE);
  const raw = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  const config = configSchema.parse(raw);
  return {
    root,
    config,
    specsDir: safeJoin(root, config.specsDir),
    progressFile: safeJoin(root, config.progressFile),
  };
}

export function writeConfig(root: string, config: Config): void {
  writeFileSync(safeJoin(root, CONFIG_FILE), `${JSON.stringify(config, null, 2)}\n`);
}
