import { existsSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, relative, resolve } from "node:path";

export class PathEscapeError extends Error {}

/** Resolves `segments` under `base` and refuses anything that escapes it. */
export function safeJoin(base: string, ...segments: string[]): string {
  const root = resolve(base);
  const target = resolve(root, ...segments);
  const rel = relative(root, target);
  if (rel.startsWith("..") || isAbsolute(rel)) {
    throw new PathEscapeError(`Ruta fuera del proyecto: ${segments.join("/")}`);
  }
  return target;
}

function real(path: string): string {
  const full = resolve(path);
  return existsSync(full) ? realpathSync(full) : full;
}

/**
 * True when `dir` is the user's home folder or contains it (`/`, `/home`…). Agent files written
 * there would apply to every project, so project installs refuse it. Symlinks are resolved.
 */
export function isHomeOrAncestor(dir: string, home: string = homedir()): boolean {
  const rel = relative(real(dir), real(home));
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}
