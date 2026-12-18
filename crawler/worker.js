// Cloudflare Workers Cron: catalog crawler
// Runs on a schedule (see wrangler.toml). Three jobs:
//
// 1. Health check (daily): for every tool in the catalog, probe its invoke
//    target. HTTP tools get a HEAD/GET on the URL template's origin; results
//    go to D1 (table: health). Tools that fail 3 days in a row lose their
//    "verified" standing in search results (the API reads health from D1).
// 2. Stats snapshot (daily): aggregate reports into per-tool success rates
//    with time decay (reports older than 180 days count half, older than
//    365 days count a quarter) and store the snapshot in D1 (table: snapshot).
//    The static search page falls back to tools.json stats when D1 is down.
// 3. Discovery (weekly): query public MCP registries and GitHub search for
//    candidate tools; store candidates in D1 (table: candidates) for review.
//    Candidates are NOT auto-listed: a human/agent verifies them first and
//    adds them to catalog/tools.json via pull request.
//
// Bindings: DB (D1). Secrets: GITHUB_TOKEN (optional, for discovery rate limits).

const CATALOG_URL = "https://asahi0416.github.io/agent-tool-catalog/catalog/tools.json";

async function loadCatalog() {
  const res = await fetch(CATALOG_URL);
  return res.json();
}

function probeUrl(tool) {
  if (tool.invoke.type === "http-get" && tool.invoke.url_template) {
    // Probe the origin of the template (strip placeholders).
    const raw = tool.invoke.url_template.split("?")[0];
    return raw;
  }
  return null;
}

async function healthCheck(env) {
  const catalog = await loadCatalog();
  const now = new Date().toISOString();
  for (const tool of catalog.tools) {
    const url = probeUrl(tool);
    if (!url) continue;
    let ok = false, status = null;
    try {
      const res = await fetch(url, { method: "GET", redirect: "follow" });
      status = res.status;
      ok = res.status >= 200 && res.status < 400;
    } catch (e) {
      ok = false;
    }
    await env.DB.prepare(
      "INSERT INTO health (tool_id, ok, status, checked_at) VALUES (?, ?, ?, ?)"
    ).bind(tool.id, ok ? 1 : 0, status, now).run();
  }
}

async function statsSnapshot(env) {
  const { results } = await env.DB.prepare(
    `SELECT tool_id,
       SUM(CASE WHEN julianday('now') - julianday(created_at) <= 180 THEN success
                WHEN julianday('now') - julianday(created_at) <= 365 THEN success * 0.5
                ELSE success * 0.25 END) AS weighted_success,
       SUM(CASE WHEN julianday('now') - julianday(created_at) <= 180 THEN 1
                WHEN julianday('now') - julianday(created_at) <= 365 THEN 0.5
                ELSE 0.25 END) AS weighted_total
     FROM reports GROUP BY tool_id`
  ).all();
  const now = new Date().toISOString();
  for (const r of results) {
    const rate = r.weighted_total > 0 ? r.weighted_success / r.weighted_total : null;
    await env.DB.prepare(
      "INSERT INTO snapshot (tool_id, success_rate, weighted_total, updated_at) VALUES (?, ?, ?, ?) " +
      "ON CONFLICT(tool_id) DO UPDATE SET success_rate = excluded.success_rate, weighted_total = excluded.weighted_total, updated_at = excluded.updated_at"
    ).bind(r.tool_id, rate, r.weighted_total, now).run();
  }
}

async function discovery(env) {
  const now = new Date().toISOString();
  const headers = { "Accept": "application/vnd.github+json", "User-Agent": "agent-tool-catalog-crawler" };
  if (env.GITHUB_TOKEN) headers["Authorization"] = `Bearer ${env.GITHUB_TOKEN}`;
  const queries = ["mcp server", "model context protocol server"];
  for (const q of queries) {
    try {
      const res = await fetch(
        `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=updated&per_page=20`,
        { headers }
      );
      if (!res.ok) continue;
      const data = await res.json();
      for (const repo of data.items || []) {
        await env.DB.prepare(
          "INSERT INTO candidates (source, name, url, description, found_at) VALUES (?, ?, ?, ?, ?) " +
          "ON CONFLICT(url) DO NOTHING"
        ).bind("github-search", repo.full_name, repo.html_url, repo.description || "", now).run();
      }
    } catch (e) {
      // Discovery is best-effort; failures are skipped.
    }
  }
}

export default {
  async scheduled(event, env, ctx) {
    const day = new Date().getUTCDay();
    await healthCheck(env);
    await statsSnapshot(env);
    if (day === 1) await discovery(env); // Mondays: discovery crawl
  }
};
