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


-- AQUILA personal marketwatch (read-only; no order capability).
CREATE TABLE IF NOT EXISTS aquila_watchlists (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS aquila_watchlist_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  watchlist_id INTEGER NOT NULL REFERENCES aquila_watchlists(id) ON DELETE CASCADE,
  exchange TEXT NOT NULL,
  tradingsymbol TEXT NOT NULL,
  instrument_token TEXT NOT NULL,
  added_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(watchlist_id, exchange, tradingsymbol)
);

CREATE TABLE IF NOT EXISTS aquila_scan_setups(id TEXT PRIMARY KEY,name TEXT NOT NULL,config_json TEXT NOT NULL,enabled INTEGER NOT NULL DEFAULT 1,created_at TEXT DEFAULT CURRENT_TIMESTAMP,updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS aquila_system_state(key TEXT PRIMARY KEY,value TEXT NOT NULL,updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS aquila_scan_runs(id INTEGER PRIMARY KEY AUTOINCREMENT,setup_id TEXT NOT NULL,run_key TEXT NOT NULL,status TEXT NOT NULL,summary TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(setup_id,run_key));


-- AQUILA server-side cache for Zerodha instrument metadata and historical candles.
CREATE TABLE IF NOT EXISTS aquila_data_cache (
  cache_key TEXT PRIMARY KEY,
  cache_value TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_aquila_data_cache_expires_at
  ON aquila_data_cache (expires_at);
