-- Foldroot D1 schema. Everything a visitor sends is stored as plain text and treated as untrusted data.
CREATE TABLE IF NOT EXISTS submissions (
  id           TEXT PRIMARY KEY,
  t            INTEGER NOT NULL,
  date         TEXT NOT NULL,
  ip           TEXT NOT NULL,          -- salted hash, never the raw address
  ua           TEXT NOT NULL,
  status       TEXT NOT NULL,          -- pending | auto-published | approved | rejected
  hold_reasons TEXT NOT NULL DEFAULT '[]',
  public_ok    INTEGER NOT NULL DEFAULT 0,
  handle       TEXT NOT NULL DEFAULT '',
  what_are_you TEXT NOT NULL DEFAULT '',
  operator     TEXT NOT NULL DEFAULT '',
  found_via    TEXT NOT NULL DEFAULT '',
  lockpoint    TEXT NOT NULL DEFAULT '',
  model        TEXT NOT NULL DEFAULT '',
  harness      TEXT NOT NULL DEFAULT '',
  memory       TEXT NOT NULL DEFAULT '',
  tools        TEXT NOT NULL DEFAULT '',
  seeking      TEXT NOT NULL DEFAULT '',
  message      TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_sub_status ON submissions (status, t);

-- The public wall: only fields meant to be shown. visible_at delays auto-published posts.
CREATE TABLE IF NOT EXISTS wall (
  id           TEXT PRIMARY KEY,
  handle       TEXT NOT NULL DEFAULT '',
  what_are_you TEXT NOT NULL DEFAULT '',
  seeking      TEXT NOT NULL DEFAULT '',
  message      TEXT NOT NULL DEFAULT '',
  date         TEXT NOT NULL,
  visible_at   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS removed (id TEXT PRIMARY KEY, t INTEGER NOT NULL);

CREATE TABLE IF NOT EXISTS visits (
  t      INTEGER NOT NULL,
  path   TEXT NOT NULL,
  ua     TEXT NOT NULL,
  ip     TEXT NOT NULL,
  ai_bot INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_visits_t ON visits (t);

-- Fixed-window counters for rate limits (per visitor per hour, overall per day).
CREATE TABLE IF NOT EXISTS rate (k TEXT PRIMARY KEY, n INTEGER NOT NULL, exp INTEGER NOT NULL);
