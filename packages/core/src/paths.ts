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
