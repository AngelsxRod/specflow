#!/usr/bin/env node
import { resolve } from "node:path";
import { agentIds } from "@specflow/adapters";
import {
  checkProject,
  checkSpec,
  completeTask,
  createSpec,
  getSpec,
  listSpecs,
  loadProject,
  markCriterion,
  nextStep,
  SCOPES,
  SPEC_STATUSES,
  type SpecStatus,
  scaffold,
  setStatus,
  syncProgress,
} from "@specflow/core";
import { startStdioServer, summarize } from "@specflow/mcp";
import { Command, Option } from "commander";
import pkg from "../package.json" with { type: "json" };
import { type InstallResult, init, parseScope, sync } from "./init.ts";
import { issuesText, printJson, specsTable } from "./output.ts";

const program = new Command()
  .name("specflow")
  .description("Spec-Driven Development para agentes de IA")
  .version(pkg.version)
  .option("-C, --cwd <dir>", "raíz del proyecto", process.cwd())
  .option("--json", "salida en JSON (para agentes)");

const root = () => resolve(program.opts<{ cwd: string }>().cwd);
const json = () => Boolean(program.opts<{ json?: boolean }>().json);
const project = () => loadProject(root());

const scopeOption = () =>
  new Option("-s, --scope <alcance>", "proyecto o configuración de usuario de cada agente").choices(
    SCOPES,
  );

/** Human output of `init` and `sync`: changed files and warnings. */
function installText(result: Omit<InstallResult, "config">): string[] {
  return [
    ...result.files.map((f) => `  ${f.status.padEnd(9)} ${f.path}`),
    ...result.notes.map((n) => `Aviso: ${n}`),
  ];
}

/** Prints `value` as JSON or `text()` for humans. */
function out(value: unknown, text: () => string): void {
  if (json()) printJson(value);
  else console.log(text());
}

program
  .command("init")
  .description(
    "prepara el proyecto: configuración, carpeta de specs, PROGRESS.md y archivos de cada agente",
  )
  .option("-a, --agents <lista>", agentIds().join(","))
  .option("-l, --lang <lang>", "idioma de las plantillas (es|en)")
  .option("--specs-dir <dir>", "carpeta de las specs (por defecto specs)")
  .addOption(scopeOption())
  .option("-y, --yes", "no preguntar")
  .action(async (options) => {
    const result = await init(root(), options);
    out(result, () =>
      [
        `Configuración guardada (alcance: ${result.scope === "global" ? "global" : "proyecto"}, agentes: ${result.config.agents.join(", ") || "ninguno"}).`,
        ...installText(result),
      ].join("\n"),
    );
  });

program
  .command("sync")
  .description("regenera los archivos de los agentes configurados (tras actualizar specflow)")
  .addOption(scopeOption().default("project"))
  .action((options) => {
    const result = sync(root(), parseScope(options.scope));
    out(result, () => installText(result).join("\n") || "Nada que sincronizar.");
  });

program
  .command("new <slug>")
  .description("crea una spec nueva en estado draft")
  .option("-t, --title <título>")
  .option("-p, --phase <n>", "fase", (v) => Number.parseInt(v, 10))
  .option("--ticket <id>", "ticket externo (Jira, Linear, Orbit…)")
  .action((slug, options) => {
    const spec = createSpec(project(), { slug, ...options });
    out(summarize(spec), () => `Creada ${spec.dir}/spec.md`);
  });

program
  .command("list")
  .alias("ls")
  .description("lista las specs")
  .action(() => {
    const specs = listSpecs(project());
    out(specs.map(summarize), () => specsTable(specs));
  });

program
  .command("status")
  .description("lista las specs y sugiere el siguiente paso")
  .action(() => {
    const p = project();
    const specs = listSpecs(p);
    const next = nextStep(p);
    out(
      { specs: specs.map(summarize), next: next.hint },
      () => `${specsTable(specs)}\n\n→ ${next.hint}`,
    );
  });

program
  .command("show <id>")
  .description("muestra una spec")
  .action((id) => {
    const spec = getSpec(project(), id);
    out(
      { ...summarize(spec), body: spec.body },
      () => `# ${spec.id} · ${spec.meta.title} (${spec.meta.status})\n${spec.body}`,
    );
  });

program
  .command("add <id> <archivo>")
  .description("crea plan.md o tasks.md desde la plantilla")
  .action((id, file) => {
    if (file !== "plan" && file !== "tasks") throw new Error("El archivo debe ser plan o tasks.");
    const path = scaffold(project(), id, file);
    out({ path }, () => `Creado ${path}`);
  });

program
  .command("check [id]")
  .description("valida la estructura de una spec o de todas (sale con 1 si hay errores)")
  .action((id) => {
    const p = project();
    const issues = id ? checkSpec(getSpec(p, id)) : checkProject(p);
    out(issues, () => issuesText(issues));
    if (issues.some((i) => i.level === "error")) process.exitCode = 1;
  });

function statusCommand(name: string, status: SpecStatus, description: string) {
  program
    .command(`${name} <id>`)
    .description(description)
    .option("-f, --force", "ignorar las comprobaciones")
    .action((id, options) => {
      const spec = setStatus(project(), id, status, options.force);
      out(summarize(spec), () => `${spec.id} → ${status}`);
    });
}
statusCommand("approve", "approved", "aprueba una spec (decisión del usuario)");
statusCommand("start", "in-progress", "marca una spec como en curso (exige plan.md y tasks.md)");
statusCommand("finish", "done", "cierra una spec (exige criterios y tareas marcados)");

program
  .command("set-status <id>")
  .description("cambia el estado de una spec")
  .addOption(new Option("-s, --status <estado>").choices(SPEC_STATUSES).makeOptionMandatory())
  .option("-f, --force", "ignorar las comprobaciones")
  .action((id, options) => {
    const spec = setStatus(project(), id, options.status, options.force);
    out(summarize(spec), () => `${spec.id} → ${options.status}`);
  });

program
  .command("next [id]")
  .description("siguiente tarea pendiente o qué hacer a continuación")
  .action((id) => {
    const step = nextStep(project(), id);
    out(
      { hint: step.hint, spec: step.spec ? summarize(step.spec) : null, task: step.task ?? null },
      () =>
        step.task ? `${step.spec?.id} · tarea ${step.task.index}: ${step.task.text}` : step.hint,
    );
  });

program
  .command("done-task <id> <n>")
  .description("marca una tarea de tasks.md como hecha")
  .option("--undo", "desmarcarla")
  .action((id, n, options) => {
    const spec = completeTask(project(), id, Number.parseInt(n, 10), !options.undo);
    out(summarize(spec), () => `Tarea ${n} de ${spec.id} ${options.undo ? "pendiente" : "hecha"}.`);
  });

program
  .command("check-criterion <id> <criterio>")
  .description("marca un criterio de aceptación como verificado (por ejemplo CA-2)")
  .option("--undo", "desmarcarlo")
  .action((id, criterion, options) => {
    const spec = markCriterion(project(), id, criterion, !options.undo);
    out(
      summarize(spec),
      () =>
        `${criterion.toUpperCase()} de ${spec.id} ${options.undo ? "pendiente" : "verificado"}.`,
    );
  });

program
  .command("progress")
  .description("regenera la tabla de estado de PROGRESS.md")
  .action(() => {
    const path = syncProgress(project());
    out({ path }, () => `Actualizado ${path}`);
  });

program
  .command("mcp")
  .description("inicia el servidor MCP por stdio")
  .option("--root <dir>", "raíz del proyecto (por defecto, la que indique el cliente)")
  .action(async (options) => {
    await startStdioServer({
      root: options.root ? resolve(options.root) : undefined,
      version: pkg.version,
    });
  });

program.parseAsync().catch((error: unknown) => {
  console.error(`specflow: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
