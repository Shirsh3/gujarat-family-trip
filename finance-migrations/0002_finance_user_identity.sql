-- Stable internal identity for each authenticated Finance user.
-- user_id is issued by the shared authentication service; all users share this D1.
CREATE TABLE IF NOT EXISTS finance_users (
 user_id TEXT PRIMARY KEY,
 auth_username TEXT NOT NULL,
 legacy_backfilled_at TEXT,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_finance_users_auth_username ON finance_users(auth_username);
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

-- Enforce tenant ownership at the database boundary as well as in API queries.
CREATE TRIGGER finance_accounts_owner_insert BEFORE INSERT ON finance_accounts
WHEN NEW.owner_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM finance_users WHERE user_id=NEW.owner_user_id)
BEGIN SELECT RAISE(ABORT,'invalid finance owner'); END;
CREATE TRIGGER finance_categories_owner_insert BEFORE INSERT ON finance_categories
WHEN NEW.owner_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM finance_users WHERE user_id=NEW.owner_user_id)
 OR (NEW.parent_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_categories WHERE id=NEW.parent_id AND owner_user_id=NEW.owner_user_id))
BEGIN SELECT RAISE(ABORT,'invalid finance category owner'); END;
CREATE TRIGGER finance_transactions_owner_insert BEFORE INSERT ON finance_transactions
WHEN NEW.owner_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM finance_users WHERE user_id=NEW.owner_user_id)
 OR NOT EXISTS (SELECT 1 FROM finance_accounts WHERE id=NEW.account_id AND owner_user_id=NEW.owner_user_id)
 OR (NEW.category_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM finance_categories WHERE id=NEW.category_id AND owner_user_id=NEW.owner_user_id))
BEGIN SELECT RAISE(ABORT,'invalid finance transaction owner'); END;
CREATE TRIGGER finance_ai_plans_owner_insert BEFORE INSERT ON finance_ai_plans
WHEN NEW.owner_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM finance_users WHERE user_id=NEW.owner_user_id)
BEGIN SELECT RAISE(ABORT,'invalid finance AI plan owner'); END;
CREATE TRIGGER finance_ai_usage_owner_insert BEFORE INSERT ON finance_ai_usage
WHEN NEW.owner_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM finance_users WHERE user_id=NEW.owner_user_id)
BEGIN SELECT RAISE(ABORT,'invalid finance AI usage owner'); END;
