CREATE TABLE IF NOT EXISTS kite_sessions (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  encrypted_access_token TEXT NOT NULL,
  user_id TEXT,
  user_name TEXT,
  login_time TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
