-- Crawler tables (Cloudflare D1). Apply alongside api/schema.sql.
CREATE TABLE IF NOT EXISTS health (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tool_id TEXT NOT NULL,
  ok INTEGER NOT NULL,
  status INTEGER,
  checked_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_health_tool ON health (tool_id, checked_at);

CREATE TABLE IF NOT EXISTS snapshot (
  tool_id TEXT PRIMARY KEY,
  success_rate REAL,
  weighted_total REAL NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS candidates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  name TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  description TEXT,
  found_at TEXT NOT NULL,
  reviewed INTEGER NOT NULL DEFAULT 0
);
