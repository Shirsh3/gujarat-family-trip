# Finance Manager setup and architecture

## Deployment
Finance UI lives at /finance/ in the existing Gujarat Family Yatra Worker. It reuses the authenticated site session but uses one shared Finance D1 database named personal-finance for all users. The trip DB remains untouched. The Finance D1 binding FINANCE_DB and supplied database ID are configured in wrangler.jsonc.

The Finance migration directory now includes 0001–0004. Migration 0004 adds Android device credentials and the SMS review inbox. For a private test environment, apply migrations with: npx wrangler d1 migrations apply personal-finance --remote. Do not apply migrations to production until the schema and backup plan have been reviewed and explicitly approved. Deploy only after the matching schema is present.

## Multi-user tenant isolation
- Each authenticated user maps to an immutable internal `finance_users.user_id`; that UUID is the tenant ownership key. The UUID is created by the shared authentication service and remains stable if a username changes.
- Accounts, categories, transactions, AI plans and AI usage are scoped by `owner_user_id` in the shared database. Existing records are backfilled once to the authenticated user's UUID on their next Finance request.
- The server derives tenant identity from the verified session; never accept tenant, plan, role or limits from browser input.
- This is logical tenant isolation in one shared D1 database and one shared Worker deployment. No per-user database, Worker or infrastructure is provisioned.
- Before public SaaS launch, migrate usernames to immutable tenant/user UUIDs and add membership, provisioning and audit records. Enterprise per-customer D1 databases can be added later.

## AI is a separate billable subsystem
- Ledger APIs never invoke AI.
- Future AI endpoints must be under /api/finance/ai/* and use a separate policy/gateway module.
- finance_ai_plans stores per-tenant plan, enable/disable flag, daily/monthly USD micro-unit budgets and daily/monthly request ceilings.
- finance_ai_usage stores feature, provider, model, token counts, measured cost, request ID and outcome.
- AI must fail closed if no plan exists, AI is disabled or quota is exhausted.
- Check budgets server-side before each request; reserve budget to prevent concurrent overspend; settle actual provider usage afterwards. Record failed/blocked attempts as well.
- Meter each feature independently: categorisation, summaries, insights and chat. Only administrators can alter plans/limits, through audited server-side controls.
- No AI provider calls are included in P0. These tables are the foundation, not a claim that metering is already active.

## PII minimisation
- Do not send names, email, phone, account/card numbers, bank narration, transaction IDs, SMS bodies, balances or raw transaction rows to AI.
- Prefer local deterministic categorisation. For AI, send only purpose-built aggregates or coarse labels with identifiers removed (e.g. anonymised category totals). If a feature cannot work without merchant details, keep it local or require explicit opt-in for that feature.
- Never log prompt bodies or raw financial data. AI suggestions must not directly mutate ledger entries or initiate payments.
- Browser assets should be same-origin; do not add third-party analytics, trackers or telemetry.

## Local data and residency
"Local only" here means records remain in your Cloudflare account's private D1 environment and are not copied to third-party analytics. D1 is managed cloud storage, not storage on your Mac and not an India-only data-residency guarantee. Confirm Cloudflare's current data-location controls and terms before promising India residency.
- Use nicknames and last four digits only. Never store passwords, OTPs, PINs, CVVs or full card numbers.

## Open registration (beta)
- Finance has a separate email/password account system and a separate `finance_session` cookie. New Finance registrations do not create a Gujarat-trip website account.
- Registration uses a 12+ character password with uppercase, lowercase and a number. Passwords are PBKDF2-HMAC-SHA256 hashes with per-user random salts; raw passwords are never stored.
- Registration is open. Durable D1-backed IP-hash rate limits are applied to registration and sign-in attempts; raw IP addresses are not stored in the Finance rate-limit table.
- Email verification and self-service password reset are not implemented yet. Treat this as a controlled beta, use an email address you control, and do not invite the public until verification, recovery, abuse controls (e.g. Turnstile) and security review are complete.
- Existing private-site users can link their current Finance ledger to an email/password account during registration. Finance-only accounts do not gain access to the family trip site.

## Android-first client and SMS ingestion

- The native app lives under android-companion and uses the Finance email/password session for one-time device registration.
- The Worker issues a random device token once, stores only its SHA-256 hash, and derives the tenant from the paired device record on SMS ingestion. The client cannot submit an owner ID.
- Device tokens are revocable. The Android client stores its token and the local candidate queue encrypted with Android Keystore AES-GCM.
- The Android app uploads only structured candidates in batches of at most 50: amount in paise, debit/credit direction, masked account suffix, sanitised sender hint, parsed merchant and timestamp. Raw SMS content is never sent.
- All SMS candidates enter finance_sms_events with needs_review status. They do not affect ledger totals until the user confirms the account and transaction type.
- User-confirmed duplicate links are retained, and the review API supports undo. Suspected duplicates are not auto-deleted.
- Before public release, add full audit history, account matching rules, statement reconciliation, edit workflows, broader parser tests, device-management UI, threat modelling and an independent security review.
- Google Play SMS permission eligibility is not guaranteed. Complete the relevant Play Console declaration and review before distributing through Play.
