# Finance Manager setup

The Finance Manager UI lives at /finance/ in the existing Gujarat Family Yatra Worker. Its API is authenticated with the existing private-site session, and records are scoped to the signed-in username.

## Dedicated finance database (required)
Financial data must not share the trip database. In Cloudflare Dashboard, create a new D1 database named personal-finance. Add a Worker D1 binding named FINANCE_DB pointing to that database. Add the same binding to wrangler.jsonc with the real database ID and migrations_dir set to ./finance-migrations. Apply finance-migrations/0001_finance_core.sql to this new database, then redeploy.

Do not reuse the DB binding or gujarat-trip-reviews database.

## First use
Sign in to the existing private family site, then open /finance/. Add each bank account and card separately, then create categories and add transactions. Use nicknames and last four digits only; never store passwords, OTPs, PINs or CVVs.

## P0 scope
Manual accounts, categories and transaction entry; cash-book history; monthly income, expense and investment totals; category-wise spending. Transfers, credit-card payments and reloads are distinct types and excluded from purchase-expense totals. SMS capture, Gmail sync, statement import, balance reconciliation and AI summaries are future phases.
