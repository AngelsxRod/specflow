import { existsSync, mkdirSync, mkdtempSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isHomeOrAncestor } from "./paths.ts";
import { loadUserConfig, userConfigFile, writeUserConfig } from "./user-config.ts";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isHomeOrAncestor", () => {
  const base = mkdtempSync(join(tmpdir(), "specflow-home-"));
  const home = join(base, "home", "ana");
  mkdirSync(join(home, "proyecto"), { recursive: true });
  const link = join(base, "enlace");
  symlinkSync(home, link);

  it("detects the home folder, its ancestors and symlinks to it", () => {
    expect(isHomeOrAncestor(home, home)).toBe(true);
    expect(isHomeOrAncestor(`${home}/`, home)).toBe(true);
    expect(isHomeOrAncestor(dirname(home), home)).toBe(true);
    expect(isHomeOrAncestor("/", home)).toBe(true);
    expect(isHomeOrAncestor(link, home)).toBe(true);
  });

  it("accepts projects inside home and unrelated or missing folders", () => {
    expect(isHomeOrAncestor(join(home, "proyecto"), home)).toBe(false);
    expect(isHomeOrAncestor(join(home, "no-existe"), home)).toBe(false);
    expect(isHomeOrAncestor(join(base, "otra"), home)).toBe(false);
  });
});

describe("user config", () => {
  it("lives in XDG_CONFIG_HOME and defaults to ~/.config", () => {
    const home = mkdtempSync(join(tmpdir(), "specflow-user-"));
    vi.stubEnv("HOME", home);
    vi.stubEnv("XDG_CONFIG_HOME", "");
    expect(userConfigFile()).toBe(join(home, ".config/specflow/config.json"));
    expect(loadUserConfig()).toEqual({ agents: [] });

    writeUserConfig({ agents: ["claude"] });
    expect(existsSync(join(home, ".config/specflow/config.json"))).toBe(true);
    expect(loadUserConfig().agents).toEqual(["claude"]);

    vi.stubEnv("XDG_CONFIG_HOME", join(home, "xdg"));
    expect(userConfigFile()).toBe(join(home, "xdg/specflow/config.json"));
  });
});
