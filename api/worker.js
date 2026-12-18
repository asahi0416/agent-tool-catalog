// Cloudflare Workers: catalog search + feedback API
// Bindings: DB (D1). Catalog data is read from the static tools.json.
//
// GET  /api/search?capability=<text>
//   -> { results: [ { id, name, capabilities, invoke, verified, success_rate, reports } ] }
//      Sorted by success rate (desc). Tools with no reports come last.
// POST /api/report  { "tool_id": "...", "success": true, "note": "..." }
//   -> { ok: true }

const CATALOG_URL = "https://asahi0416.github.io/agent-tool-catalog/catalog/tools.json";

async function loadCatalog() {
  const res = await fetch(CATALOG_URL);
  return res.json();
}

async function statsFor(env, ids) {
  const map = {};
  if (!ids.length) return map;
  const placeholders = ids.map(() => "?").join(",");
  const { results } = await env.DB.prepare(
    `SELECT tool_id, SUM(success) AS s, COUNT(*) AS n FROM reports WHERE tool_id IN (${placeholders}) GROUP BY tool_id`
  ).bind(...ids).all();
  for (const r of results) map[r.tool_id] = { success: r.s, total: r.n };
  return map;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" } });
    }

    if (url.pathname === "/api/search" && request.method === "GET") {
      const q = (url.searchParams.get("capability") || "").toLowerCase();
      const catalog = await loadCatalog();
      const matched = catalog.tools.filter(t =>
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.capabilities.some(c => c.toLowerCase().includes(q)) ||
        (t.keywords || []).some(k => k.toLowerCase().includes(q))
      );
      const stats = await statsFor(env, matched.map(t => t.id));
      const results = matched.map(t => {
        const s = stats[t.id] || { success: 0, total: 0 };
        const rate = s.total === 0 ? null : s.success / s.total;
        return { id: t.id, name: t.name, capabilities: t.capabilities, invoke: t.invoke, verified: t.verified, success_rate: rate, reports: s.total };
      }).sort((a, b) => {
        if (a.success_rate === null && b.success_rate === null) return 0;
        if (a.success_rate === null) return 1;
        if (b.success_rate === null) return -1;
        return b.success_rate - a.success_rate;
      });
      return Response.json({ results }, { headers: { "Access-Control-Allow-Origin": "*" } });
    }

    if (url.pathname === "/api/report" && request.method === "POST") {
      const body = await request.json().catch(() => null);
      if (!body || typeof body.tool_id !== "string" || typeof body.success !== "boolean") {
        return Response.json({ ok: false, error: "tool_id (string) and success (boolean) are required" }, { status: 400 });
      }
      await env.DB.prepare(
        "INSERT INTO reports (tool_id, success, note, created_at) VALUES (?, ?, ?, ?)"
      ).bind(body.tool_id, body.success ? 1 : 0, body.note || null, new Date().toISOString()).run();
      return Response.json({ ok: true }, { headers: { "Access-Control-Allow-Origin": "*" } });
    }

    return Response.json({ ok: false, error: "not found" }, { status: 404 });
  }
};
