import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  checkProject,
  checkSpec,
  completeTask,
  createSpec,
  getSpec,
  listSpecs,
  loadProject,
  loadWorkflows,
  markCriterion,
  nextStep,
  type Project,
  SPEC_STATUSES,
  type Spec,
  scaffold,
  setStatus,
  syncProgress,
} from "@specflow/core";
import { z } from "zod";

export interface ServerOptions {
  /** Project root. When omitted, the client's first root, then $CLAUDE_PROJECT_DIR, then cwd. */
  root?: string;
  version?: string;
}

/** Compact, JSON-friendly view of a spec for agents. */
export function summarize(spec: Spec) {
  return {
    id: spec.id,
    title: spec.meta.title,
    status: spec.meta.status,
    phase: spec.meta.phase ?? null,
    ticket: spec.meta.ticket ?? null,
    dir: spec.dir,
    criteria: spec.criteria.map((c) => ({ id: c.id, done: c.done, text: c.text })),
    openQuestions: spec.openQuestions.map((q) => q.text),
    hasPlan: spec.hasPlan,
    tasks: spec.tasks?.map((t) => ({ index: t.index, done: t.done, text: t.text })) ?? null,
  };
}

const ok = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});

const fail = (error: unknown) => ({
  isError: true,
  content: [
    { type: "text" as const, text: error instanceof Error ? error.message : String(error) },
  ],
});

const specRef = z.string().describe('Id de la spec: "001", "1" o el nombre de su carpeta.');

export function createServer(options: ServerOptions = {}): McpServer {
  const server = new McpServer(
    { name: "specflow", version: options.version ?? "0.0.0" },
    {
      instructions:
        "specflow gestiona specs (spec.md, plan.md, tasks.md). Flujo: specify → plan → tasks → implement → verify. No implementes nada sin una spec aprobada por el usuario.",
    },
  );

  let resolvedRoot = options.root;
  async function project(): Promise<Project> {
    if (!resolvedRoot) {
      if (server.server.getClientCapabilities()?.roots) {
        const { roots } = await server.server.listRoots().catch(() => ({ roots: [] }));
        const first = roots.find((r) => r.uri.startsWith("file://"));
        if (first) resolvedRoot = fileURLToPath(first.uri);
      }
      resolvedRoot ??= process.env.CLAUDE_PROJECT_DIR || process.cwd();
    }
    return loadProject(resolvedRoot);
  }

  /** Runs a tool body and turns thrown errors into MCP tool errors. */
  const run =
    <A>(fn: (p: Project, args: A) => unknown) =>
    async (args: A) => {
      try {
        return ok(await fn(await project(), args));
      } catch (error) {
        return fail(error);
      }
    };

  server.registerTool(
    "spec_list",
    {
      title: "Listar specs",
      description: "Lista todas las specs con estado, criterios y tareas.",
      annotations: { readOnlyHint: true },
    },
    run((p) => listSpecs(p).map(summarize)),
  );

  server.registerTool(
    "spec_get",
    {
      title: "Leer spec",
      description: "Devuelve el contenido de spec.md y el resumen de la spec.",
      inputSchema: { id: specRef },
      annotations: { readOnlyHint: true },
    },
    run((p, { id }: { id: string }) => {
      const spec = getSpec(p, id);
      return { ...summarize(spec), body: spec.body };
    }),
  );

  server.registerTool(
    "spec_create",
    {
      title: "Crear spec",
      description: "Crea specs/<id>-<slug>/spec.md desde la plantilla, en estado draft.",
      inputSchema: {
        slug: z.string().describe("Minúsculas y guiones, por ejemplo sin-autocompletado."),
        title: z.string().optional(),
        phase: z.number().int().min(0).optional(),
        ticket: z.string().optional(),
      },
    },
    run((p, input: { slug: string; title?: string; phase?: number; ticket?: string }) =>
      summarize(createSpec(p, input)),
    ),
  );

  server.registerTool(
    "spec_scaffold",
    {
      title: "Crear plan o tareas",
      description: "Crea plan.md o tasks.md de una spec desde la plantilla.",
      inputSchema: { id: specRef, file: z.enum(["plan", "tasks"]) },
    },
    run((p, { id, file }: { id: string; file: "plan" | "tasks" }) => ({
      path: scaffold(p, id, file),
    })),
  );

  server.registerTool(
    "spec_check",
    {
      title: "Validar specs",
      description: "Valida la estructura de una spec (o de todas) y devuelve errores y avisos.",
      inputSchema: { id: specRef.optional() },
      annotations: { readOnlyHint: true },
    },
    run((p, { id }: { id?: string }) => (id ? checkSpec(getSpec(p, id)) : checkProject(p))),
  );

  server.registerTool(
    "spec_set_status",
    {
      title: "Cambiar estado",
      description:
        "Cambia el estado de una spec. «approved» solo cuando el usuario lo haya pedido. Falla si no se cumplen las condiciones del estado.",
      inputSchema: { id: specRef, status: z.enum(SPEC_STATUSES) },
    },
    run((p, { id, status }: { id: string; status: (typeof SPEC_STATUSES)[number] }) =>
      summarize(setStatus(p, id, status)),
    ),
  );

  server.registerTool(
    "task_next",
    {
      title: "Siguiente tarea",
      description: "Devuelve la siguiente tarea pendiente o qué hacer a continuación.",
      inputSchema: { id: specRef.optional() },
      annotations: { readOnlyHint: true },
    },
    run((p, { id }: { id?: string }) => {
      const step = nextStep(p, id);
      return {
        hint: step.hint,
        spec: step.spec ? summarize(step.spec) : null,
        task: step.task ?? null,
      };
    }),
  );

  server.registerTool(
    "task_complete",
    {
      title: "Completar tarea",
      description: "Marca (o desmarca) una tarea de tasks.md por su número.",
      inputSchema: { id: specRef, index: z.number().int().min(1), done: z.boolean().default(true) },
    },
    run((p, { id, index, done }: { id: string; index: number; done: boolean }) =>
      summarize(completeTask(p, id, index, done)),
    ),
  );

  server.registerTool(
    "criteria_mark",
    {
      title: "Marcar criterio",
      description: "Marca (o desmarca) un criterio de aceptación verificado, por ejemplo CA-2.",
      inputSchema: { id: specRef, criterion: z.string(), done: z.boolean().default(true) },
    },
    run((p, { id, criterion, done }: { id: string; criterion: string; done: boolean }) =>
      summarize(markCriterion(p, id, criterion, done)),
    ),
  );

  server.registerTool(
    "progress_sync",
    {
      title: "Actualizar PROGRESS.md",
      description: "Regenera la tabla de estado de PROGRESS.md.",
    },
    run((p) => ({ path: syncProgress(p) })),
  );

  for (const workflow of loadWorkflows()) {
    server.registerPrompt(
      workflow.name,
      {
        title: `specflow: ${workflow.name}`,
        description: workflow.description,
        argsSchema: { input: z.string().optional().describe(workflow.argumentHint) },
      },
      ({ input }) => ({
        messages: [
          {
            role: "user",
            content: { type: "text", text: workflow.body.split("$ARGUMENTS").join(input ?? "") },
          },
        ],
      }),
    );
    server.registerResource(
      `workflow-${workflow.name}`,
      `specflow://workflow/${workflow.name}`,
      { description: workflow.description, mimeType: "text/markdown" },
      (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: workflow.body }] }),
    );
  }

  return server;
}
