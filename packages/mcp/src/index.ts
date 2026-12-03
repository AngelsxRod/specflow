import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer, type ServerOptions } from "./server.ts";

export { createServer, type ServerOptions, summarize } from "./server.ts";

/** Starts the server on stdio. Logs go to stderr: stdout belongs to the protocol. */
export async function startStdioServer(options: ServerOptions = {}): Promise<void> {
  const server = createServer(options);
  await server.connect(new StdioServerTransport());
}
