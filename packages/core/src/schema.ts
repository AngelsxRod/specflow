import { z } from "zod";

export const SPEC_STATUSES = ["draft", "approved", "in-progress", "done"] as const;
export const specStatusSchema = z.enum(SPEC_STATUSES);
export type SpecStatus = z.infer<typeof specStatusSchema>;

export const LANGS = ["es", "en"] as const;
export const langSchema = z.enum(LANGS);
export type Lang = z.infer<typeof langSchema>;

/**
 * Agent id (`claude`, `codex`…). The list of known agents lives in the adapters' agent table,
 * which validates ids when installing.
 */
export const agentSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Id de agente no válido");
export type Agent = z.infer<typeof agentSchema>;

/** Where `init` installs the agent files: inside a project or in the user's agent settings. */
export const SCOPES = ["project", "global"] as const;
export const scopeSchema = z.enum(SCOPES);
export type Scope = z.infer<typeof scopeSchema>;

/** Spec ids are zero-padded sequence numbers ("001"). */
export const specIdSchema = z
  .string()
  .regex(/^\d{3,}$/, "El id debe ser numérico, por ejemplo 001");
export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Usa minúsculas, números y guiones")
  .max(60);

export const frontmatterSchema = z.object({
  // YAML may read unquoted values as numbers or dates; normalize them.
  id: z.preprocess((v) => (typeof v === "number" ? String(v).padStart(3, "0") : v), specIdSchema),
  title: z.string().min(1).max(160),
  status: specStatusSchema,
  phase: z.number().int().min(0).optional(),
  ticket: z.string().max(60).optional(),
  created: z
    .preprocess((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v), z.string())
    .optional(),
});
export type Frontmatter = z.infer<typeof frontmatterSchema>;

export const configSchema = z.object({
  specsDir: z.string().default("specs"),
  progressFile: z.string().default("PROGRESS.md"),
  lang: langSchema.default("es"),
  agents: z.array(agentSchema).default([]),
});
export type Config = z.infer<typeof configSchema>;

/** Agents installed with `--scope global`, kept in the user's config folder. */
export const userConfigSchema = z.object({
  agents: z.array(agentSchema).default([]),
});
export type UserConfig = z.infer<typeof userConfigSchema>;
