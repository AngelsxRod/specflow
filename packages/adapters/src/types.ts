export type FileAction =
  /** Replace the whole file: specflow owns it. */
  | { kind: "write"; path: string; content: string }
  /** Insert or replace a marked block in a shared Markdown file (AGENTS.md, GEMINI.md…). */
  | { kind: "block"; path: string; content: string }
  /** Add `mcpServers.specflow` to a JSON settings file, keeping everything else. */
  | { kind: "json-mcp"; path: string; server: McpServer }
  /** Set a nested key (`["mcp", "servers", "specflow"]`) in a JSON file, keeping everything else. */
  | { kind: "json-set"; path: string; keys: string[]; value: unknown }
  /** Append a TOML table if it is not there yet. */
  | { kind: "toml-table"; path: string; table: string; content: string };

export interface McpServer {
  command: string;
  args: string[];
}

/** Uses the installed `specflow` command (install.sh or a global link), not npx. */
export const MCP_SERVER: McpServer = { command: "specflow", args: ["mcp"] };
