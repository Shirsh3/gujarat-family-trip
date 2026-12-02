-- Device credentials and local-first SMS transaction review inbox.
-- Device tokens are returned once and stored only as SHA-256 hashes.
CREATE TABLE IF NOT EXISTS finance_devices (
 id TEXT PRIMARY KEY,
 owner_user_id TEXT NOT NULL,
 device_name TEXT NOT NULL CHECK(length(device_name) BETWEEN 1 AND 80),
 token_hash TEXT NOT NULL UNIQUE,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 last_seen_at TEXT,
 revoked_at TEXT,
 FOREIGN KEY(owner_user_id) REFERENCES finance_users(user_id)
);
CREATE INDEX IF NOT EXISTS idx_finance_devices_owner ON finance_devices(owner_user_id,created_at DESC);
CREATE TABLE IF NOT EXISTS finance_sms_events (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 owner_user_id TEXT NOT NULL,
 device_id TEXT NOT NULL,
 source_fingerprint TEXT NOT NULL,
 amount_paise INTEGER NOT NULL CHECK(amount_paise > 0),
 direction TEXT NOT NULL CHECK(direction IN ('debit','credit')),
 account_last4 TEXT CHECK(account_last4 IS NULL OR length(account_last4)=4),
 sender_hint TEXT NOT NULL DEFAULT '',
 merchant TEXT NOT NULL DEFAULT '',
 occurred_at TEXT NOT NULL,
 transaction_date TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'needs_review' CHECK(status IN ('needs_review','confirmed','duplicate','ignored')),
 review_reason TEXT NOT NULL DEFAULT 'SMS candidate requires user confirmation',
 canonical_transaction_id INTEGER,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 UNIQUE(owner_user_id,source_fingerprint),
 FOREIGN KEY(owner_user_id) REFERENCES finance_users(user_id),
 FOREIGN KEY(device_id) REFERENCES finance_devices(id),
 FOREIGN KEY(canonical_transaction_id) REFERENCES finance_transactions(id)
);
CREATE INDEX IF NOT EXISTS idx_finance_sms_events_owner_status ON finance_sms_events(owner_user_id,status,occurred_at DESC);
CREATE TRIGGER finance_sms_events_owner_insert BEFORE INSERT ON finance_sms_events
WHEN NOT EXISTS (SELECT 1 FROM finance_devices d WHERE d.id=NEW.device_id AND d.owner_user_id=NEW.owner_user_id AND d.revoked_at IS NULL)
BEGIN SELECT RAISE(ABORT,'invalid finance device owner'); END;
