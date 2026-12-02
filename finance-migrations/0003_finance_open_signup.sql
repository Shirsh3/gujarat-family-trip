-- Open Finance registration with credentials isolated from family-trip accounts.
ALTER TABLE finance_users ADD COLUMN display_name TEXT;
ALTER TABLE finance_users ADD COLUMN password_salt TEXT;
ALTER TABLE finance_users ADD COLUMN password_hash TEXT;
ALTER TABLE finance_users ADD COLUMN iterations INTEGER NOT NULL DEFAULT 100000;
ALTER TABLE finance_users ADD COLUMN active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1));
CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_users_email ON finance_users(lower(auth_username));
CREATE TABLE IF NOT EXISTS finance_auth_attempts (
 action TEXT NOT NULL,
 ip_hash TEXT NOT NULL,
 window_bucket INTEGER NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(action,ip_hash,window_bucket)
);
CREATE INDEX IF NOT EXISTS idx_finance_auth_attempts_bucket ON finance_auth_attempts(window_bucket);
