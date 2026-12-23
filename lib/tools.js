// Step 4: the MCP server with the two actions, and the client that calls them after approval.
// The server runs inside the app and has no web address, so nothing can reach the tools without approval.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

const entryShape = {
  date: z.string().max(20),
  top_themes: z.array(z.string().max(200)).max(5),
  weekly_pulse: z.string().max(4000),
  identified_fee_issue: z.string().max(600),
  explanation_bullets: z.array(z.string().max(400)).max(6),
  source_links: z.array(z.url()).max(4),
  last_checked: z.string().max(30),
};
export const Entry = z.object(entryShape);
export const Email = z.object({ subject: z.string().max(200), body: z.string().max(8000) });

// Sends one action to the script in the owner's Google account (see google/Code.gs).
async function callGoogle(action, data) {
  const response = await fetch(process.env.GOOGLE_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: process.env.GOOGLE_SCRIPT_SECRET, action, data }),
    signal: AbortSignal.timeout(25000),
  });
  const result = await response.json().catch(() => null);
  if (!result?.ok) throw new Error(result?.error ?? "Google didn't confirm the action.");
  return result;
}

export function createServer(google = callGoogle) {
  const server = new McpServer({ name: "product-pulse", version: "1.0.0" });
  const respond = async (action, data) => ({ content: [{ type: "text", text: JSON.stringify(await google(action, data)) }] });

  server.registerTool("append_to_doc", { description: "Add this week's pulse and fee explanation to the end of the product log in Google Docs.", inputSchema: entryShape }, (entry) => respond("append_to_doc", entry));
  server.registerTool("create_email_draft", { description: "Create a Gmail draft with the pulse and fee explanation. It is never sent.", inputSchema: Email.shape }, (email) => respond("create_email_draft", email));
  return server;
}

// Runs the approved actions one by one. One failing doesn't stop the other.
export async function runApproved(calls, server = createServer()) {
  const client = new Client({ name: "approval-step", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  try {
    const results = [];
    for (const { name, arguments: args } of calls) {
      const result = await client.callTool({ name, arguments: args });
      const text = result.content?.[0]?.text ?? "";
      results.push(result.isError ? { name, ok: false, error: text } : { name, ok: true, ...JSON.parse(text) });
    }
    return results;
  } finally {
    await client.close();
  }
}
