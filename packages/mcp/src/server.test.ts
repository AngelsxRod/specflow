import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { createServer } from "./server.ts";

async function connect() {
  const root = mkdtempSync(join(tmpdir(), "specflow-mcp-"));
  const server = createServer({ root, version: "test" });
  const client = new Client({ name: "test", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const result = await client.callTool({ name, arguments: args });
    const text = (result.content as { text: string }[])[0]?.text ?? "";
    return { isError: Boolean(result.isError), text, json: () => JSON.parse(text) };
  };
  return { client, call };
}

describe("MCP server", () => {
  it("exposes the tools, prompts and workflow resources", async () => {
    const { client } = await connect();
    const tools = (await client.listTools()).tools.map((t) => t.name);
    expect(tools).toEqual(
      expect.arrayContaining([
        "spec_list",
        "spec_create",
        "spec_check",
        "task_next",
        "criteria_mark",
      ]),
    );
    const prompts = (await client.listPrompts()).prompts.map((p) => p.name);
    expect(prompts).toEqual(["specify", "plan", "tasks", "implement", "verify", "status"]);
    const prompt = await client.getPrompt({
      name: "specify",
      arguments: { input: "quitar autocompletado" },
    });
    expect(JSON.stringify(prompt.messages)).toContain("quitar autocompletado");
    const resources = (await client.listResources()).resources.map((r) => r.uri);
    expect(resources).toContain("specflow://workflow/verify");
  });

  it("creates, lists and checks specs", async () => {
    const { call } = await connect();
    const created = await call("spec_create", { slug: "datepicker", title: "DatePicker" });
    expect(created.json()).toMatchObject({ id: "001", status: "draft" });
    expect((await call("spec_list")).json()).toHaveLength(1);
    const issues = (await call("spec_check", { id: "001" })).json();
    expect(issues.some((i: { code: string }) => i.code === "placeholder-criterion")).toBe(true);
    expect((await call("task_next")).json().hint).toMatch(/preguntas abiertas/);
  });

  it("returns tool errors instead of crashing", async () => {
    const { call } = await connect();
    const missing = await call("spec_get", { id: "999" });
    expect(missing.isError).toBe(true);
    expect(missing.text).toMatch(/No existe/);
    const outside = await call("spec_create", { slug: "../../etc" });
    expect(outside.isError).toBe(true);
  });
});
