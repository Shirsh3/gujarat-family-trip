-- Stable internal identity for each authenticated Finance user.
-- user_id is issued by the shared authentication service; all users share this D1.
CREATE TABLE IF NOT EXISTS finance_users (
 user_id TEXT PRIMARY KEY,
 auth_username TEXT NOT NULL UNIQUE,
 legacy_backfilled_at TEXT,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
ALTER TABLE finance_accounts ADD COLUMN owner_user_id TEXT;
ALTER TABLE finance_categories ADD COLUMN owner_user_id TEXT;
ALTER TABLE finance_transactions ADD COLUMN owner_user_id TEXT;
ALTER TABLE finance_ai_plans ADD COLUMN owner_user_id TEXT;
ALTER TABLE finance_ai_usage ADD COLUMN owner_user_id TEXT;
CREATE INDEX IF NOT EXISTS idx_finance_accounts_user ON finance_accounts(owner_user_id,active);
CREATE INDEX IF NOT EXISTS idx_finance_categories_user ON finance_categories(owner_user_id,category_kind,active);
CREATE INDEX IF NOT EXISTS idx_finance_transactions_user_date ON finance_transactions(owner_user_id,transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_finance_ai_plans_user ON finance_ai_plans(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_finance_ai_usage_user_date ON finance_ai_usage(owner_user_id,created_at DESC);
