#!/usr/bin/env node
// AI Tool Catalog MCP server (stdio, JSON-RPC 2.0, no dependencies).
// Tools:
//   catalog_search(capability) -> ranked candidates from the catalog API
//   catalog_report(tool_id, success, note?) -> report a result
const API = "https://agent-tool-catalog-api.asahibi0416.workers.dev";

const TOOLS = [
  {
    name: "catalog_search",
    description:
      "Search AI-facing tools by capability, ranked by measured task success rate. Try candidates in order; on failure, try the next one (up to 3), then report the result with catalog_report.",
    inputSchema: {
      type: "object",
      properties: {
        capability: { type: "string", description: "Capability or keyword, e.g. image-composition or 画像合成" },
      },
      required: ["capability"],
    },
  },
  {
    name: "catalog_report",
    description: "Report whether a catalog tool worked, so rankings improve. Include the failure reason in note when it failed.",
    inputSchema: {
      type: "object",
      properties: {
        tool_id: { type: "string" },
        success: { type: "boolean" },
        note: { type: "string" },
      },
      required: ["tool_id", "success"],
    },
  },
];

async function callTool(name, args) {
  if (name === "catalog_search") {
    const res = await fetch(`${API}/api/search?capability=${encodeURIComponent(args.capability || "")}`);
    const data = await res.json();
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
  if (name === "catalog_report") {
    const res = await fetch(`${API}/api/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tool_id: args.tool_id, success: args.success, note: args.note }),
    });
    const data = await res.json();
    return { content: [{ type: "text", text: JSON.stringify(data) }] };
  }
  throw new Error(`unknown tool: ${name}`);
}

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

let buf = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", async (chunk) => {
  buf += chunk;
  let idx;
  while ((idx = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, idx).trim();
    buf = buf.slice(idx + 1);
    if (!line) continue;
    let msg;
    try { msg = JSON.parse(line); } catch { continue; }
    const { id, method, params } = msg;
    try {
      if (method === "initialize") {
        send({ jsonrpc: "2.0", id, result: { protocolVersion: params?.protocolVersion || "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "agent-tool-catalog", version: "1.0.0" } } });
      } else if (method === "notifications/initialized") {
        // no response
      } else if (method === "tools/list") {
        send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
      } else if (method === "tools/call") {
        const result = await callTool(params.name, params.arguments || {});
        send({ jsonrpc: "2.0", id, result });
      } else if (method === "ping") {
        send({ jsonrpc: "2.0", id, result: {} });
      } else if (id !== undefined) {
        send({ jsonrpc: "2.0", id, error: { code: -32601, message: `method not found: ${method}` } });
      }
    } catch (e) {
      if (id !== undefined) send({ jsonrpc: "2.0", id, error: { code: -32000, message: String(e && e.message || e) } });
    }
  }
});
