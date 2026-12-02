CREATE TABLE IF NOT EXISTS finance_accounts (
 id INTEGER PRIMARY KEY AUTOINCREMENT, owner_username TEXT NOT NULL,
 institution TEXT NOT NULL CHECK(length(institution) BETWEEN 1 AND 60),
 name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 80),
 account_type TEXT NOT NULL CHECK(account_type IN ('savings','current','credit_card','overdraft','wallet','cash','investment')),
 opening_balance_paise INTEGER NOT NULL DEFAULT 0, currency TEXT NOT NULL DEFAULT 'INR',
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_finance_accounts_owner ON finance_accounts(owner_username,active);
CREATE TABLE IF NOT EXISTS finance_categories (
 id INTEGER PRIMARY KEY AUTOINCREMENT, owner_username TEXT NOT NULL,
 name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 80),
 category_kind TEXT NOT NULL CHECK(category_kind IN ('expense','income','investment')),
 parent_id INTEGER, color TEXT NOT NULL DEFAULT '#477a69',
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 FOREIGN KEY(parent_id) REFERENCES finance_categories(id)
);
CREATE INDEX IF NOT EXISTS idx_finance_categories_owner ON finance_categories(owner_username,category_kind,active);
CREATE TABLE IF NOT EXISTS finance_transactions (
 id INTEGER PRIMARY KEY AUTOINCREMENT, owner_username TEXT NOT NULL,
 account_id INTEGER NOT NULL, category_id INTEGER,
 transaction_type TEXT NOT NULL CHECK(transaction_type IN ('expense','income','investment','transfer_in','transfer_out','refund','card_payment','card_purchase','card_refund','card_reload_in','card_reload_out')),
 amount_paise INTEGER NOT NULL CHECK(amount_paise > 0), transaction_date TEXT NOT NULL,
 merchant TEXT NOT NULL DEFAULT '', narration TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '',
 dedupe_key TEXT, source TEXT NOT NULL DEFAULT 'manual' CHECK(source IN ('manual','sms','statement','import')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 FOREIGN KEY(account_id) REFERENCES finance_accounts(id), FOREIGN KEY(category_id) REFERENCES finance_categories(id)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_transactions_dedupe ON finance_transactions(owner_username,dedupe_key) WHERE dedupe_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_finance_transactions_owner_date ON finance_transactions(owner_username,transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_finance_transactions_account_date ON finance_transactions(owner_username,account_id,transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_finance_transactions_category_date ON finance_transactions(owner_username,category_id,transaction_date DESC);


-- Tenant-specific AI entitlements and usage; separate from the financial ledger.
CREATE TABLE IF NOT EXISTS finance_ai_plans (
 owner_username TEXT PRIMARY KEY,
 plan_code TEXT NOT NULL DEFAULT 'free' CHECK(plan_code IN ('free','personal','premium','admin','suspended')),
 ai_enabled INTEGER NOT NULL DEFAULT 0 CHECK(ai_enabled IN (0,1)),
 monthly_budget_microusd INTEGER NOT NULL DEFAULT 0 CHECK(monthly_budget_microusd >= 0),
 daily_budget_microusd INTEGER NOT NULL DEFAULT 0 CHECK(daily_budget_microusd >= 0),
 monthly_request_limit INTEGER NOT NULL DEFAULT 0 CHECK(monthly_request_limit >= 0),
 daily_request_limit INTEGER NOT NULL DEFAULT 0 CHECK(daily_request_limit >= 0),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS finance_ai_usage (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 owner_username TEXT NOT NULL,
 feature_key TEXT NOT NULL,
 provider TEXT NOT NULL DEFAULT 'openai',
 model TEXT NOT NULL,
 request_id TEXT,
 input_tokens INTEGER NOT NULL DEFAULT 0 CHECK(input_tokens >= 0),
 output_tokens INTEGER NOT NULL DEFAULT 0 CHECK(output_tokens >= 0),
 cost_microusd INTEGER NOT NULL DEFAULT 0 CHECK(cost_microusd >= 0),
 status TEXT NOT NULL CHECK(status IN ('success','blocked','error')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_finance_ai_usage_owner_date ON finance_ai_usage(owner_username,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_finance_ai_usage_owner_feature ON finance_ai_usage(owner_username,feature_key,created_at DESC);
