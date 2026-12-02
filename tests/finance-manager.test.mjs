import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const worker=read("../worker.js"),migration=read("../finance-migrations/0001_finance_core.sql"),identityMigration=read("../finance-migrations/0002_finance_user_identity.sql"),authIdentityMigration=read("../migrations/0005_trip_user_identity.sql"),app=read("../finance/app.js");
test("Finance API requires the authenticated session and shared D1 binding",()=>{assert.match(worker,/handleFinanceApi/);assert.match(worker,/env\.FINANCE_DB/);assert.match(worker,/\/api\/finance\/bootstrap/);});
test("Shared tenant identity is immutable and derived from authenticated session",()=>{assert.match(identityMigration,/CREATE TABLE IF NOT EXISTS finance_users/);assert.match(identityMigration,/user_id TEXT PRIMARY KEY/);assert.match(authIdentityMigration,/ALTER TABLE trip_users ADD COLUMN user_id TEXT/);assert.match(worker,/financeUserId\(env\.FINANCE_DB,user\.user_id,user\.username\)/);assert.doesNotMatch(worker,/body\.owner(User|Username)|b\.owner(User|Username)/);});
test("Finance API queries use internal user ID",()=>{const api=worker.slice(worker.indexOf("async function handleFinanceApi"),worker.indexOf("\nexport default {"));assert.match(api,/WHERE owner_user_id=\?/);assert.match(api,/owner_user_id,account_id/);});
test("AI usage reads use internal user ID",()=>{assert.match(worker,/finance_ai_usage WHERE owner_user_id=\?/);assert.match(worker,/finance_ai_plans WHERE owner_user_id=\?/);});
test("Finance schema uses integer paise and duplicate protection",()=>{for(const t of ["finance_accounts","finance_categories","finance_transactions"])assert.match(migration,new RegExp("CREATE TABLE IF NOT EXISTS "+t));assert.match(migration,/amount_paise INTEGER/);assert.match(migration,/dedupe_key/);assert.doesNotMatch(migration,/DROP TABLE|TRUNCATE|DELETE FROM/i);});
test("Finance UI has cash book, account and category workflows",()=>{for(const s of ["Cash book","Accounts","Categories","/api/finance/transactions","transfer_out","card_payment"])assert.ok(app.includes(s));});

test("Finance signup is separate from trip-site accounts and uses a dedicated session cookie",()=>{assert.match(worker,/\/api\/finance\/auth\/register/);assert.match(worker,/finance_session/);assert.match(worker,/finance_auth_attempts/);assert.match(worker,/currentFinanceUser\(request,env\)/);assert.match(worker,/url\.pathname\.startsWith\("\/finance\//);});
test("Finance signup enforces email and strong password requirements",()=>{assert.match(worker,/12–128 characters/);assert.match(worker,/password\.length<12/);assert.match(worker,/lower\(auth_username\)/);});

test("Finance frontend bundles React locally and does not load code from a third-party CDN",()=>{assert.doesNotMatch(app,/https:\/\/esm\.sh/);assert.match(read("../finance/index.html"),/app\.bundle\.js/);});

const androidMigration=read("../finance-migrations/0004_finance_android_devices.sql");
const androidApi=read("../android-companion/app/src/main/java/com/finance/companion/FinanceApi.kt");
const androidStore=read("../android-companion/app/src/main/java/com/finance/companion/SmsStore.kt");
const androidWorker=read("../android-companion/app/src/main/java/com/finance/companion/SmsSyncWorker.kt");
test("Android device tokens are tenant-bound, hashed at rest and revocable",()=>{
 assert.match(androidMigration,/CREATE TABLE IF NOT EXISTS finance_devices/);
 assert.match(androidMigration,/token_hash TEXT NOT NULL UNIQUE/);
 assert.match(worker,/finance_devices WHERE token_hash=\?/);
 assert.match(worker,/revoked_at IS NULL/);
 assert.match(worker,/finance_devices SET revoked_at/);
});
test("SMS ingestion accepts only structured events and never stores raw SMS bodies",()=>{
 assert.match(worker,/handleFinanceDeviceIngest/);
 assert.match(worker,/finance_sms_events/);
 assert.match(worker,/source_fingerprint/);
 assert.doesNotMatch(androidApi,/messageBody|Telephony\.Sms\.BODY/);
 assert.match(androidApi,/occurredAtMillis/);
});
test("SMS candidates require user confirmation and support reversible duplicate decisions",()=>{
 assert.match(worker,/status==="duplicate"/);
 assert.match(worker,/Confirmed by user/);
 assert.match(worker,/Restored for review/);
 assert.match(worker,/canonical_transaction_id/);
});
test("Android stores the candidate queue encrypted and retries sync in the background",()=>{
 assert.match(androidStore,/SecureStore\.put/);
 assert.match(androidWorker,/Result\.retry\(\)/);
 assert.match(androidApi,/events\.chunked\(50\)/);
});
