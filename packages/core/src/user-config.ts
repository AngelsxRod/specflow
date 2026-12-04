import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname } from "node:path";
import { safeJoin } from "./paths.ts";
import { type UserConfig, userConfigSchema } from "./schema.ts";

/** `$XDG_CONFIG_HOME/specflow/config.json`, by default `~/.config/specflow/config.json`. */
export function userConfigFile(): string {
  const base = process.env.XDG_CONFIG_HOME || safeJoin(homedir(), ".config");
  return safeJoin(base, "specflow", "config.json");
}

export function loadUserConfig(): UserConfig {
  const file = userConfigFile();
  return userConfigSchema.parse(existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {});
}

export function writeUserConfig(config: UserConfig): string {
  const file = userConfigFile();
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);
  return file;
}
