CREATE TABLE IF NOT EXISTS kite_sessions (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  encrypted_access_token TEXT NOT NULL,
  user_id TEXT,
  user_name TEXT,
  login_time TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS kite_login_states (
  state_hash TEXT PRIMARY KEY,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_kite_login_states_expires_at
  ON kite_login_states (expires_at);


-- Daily read-only portfolio snapshots for performance tracking.
CREATE TABLE IF NOT EXISTS aquila_portfolio_snapshots (
  snapshot_date TEXT PRIMARY KEY,
  invested_value REAL NOT NULL,
  current_value REAL NOT NULL,
  pnl REAL NOT NULL,
  holdings_count INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
