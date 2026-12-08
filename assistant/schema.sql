CREATE TABLE IF NOT EXISTS assistant_budget (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  amount INTEGER NOT NULL CHECK (amount >= 0)
);
