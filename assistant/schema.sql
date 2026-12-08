CREATE TABLE IF NOT EXISTS usage (
  browser TEXT PRIMARY KEY NOT NULL,
  network TEXT NOT NULL,
  day TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS usage_by_day_network ON usage(day, network);
