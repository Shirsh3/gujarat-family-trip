# Finance Manager: account-agnostic ingestion and duplicate model

## Product rule
Finance Manager is a general-purpose multi-user product. It must not contain bank names, account identifiers, default categories, or assumptions copied from one operator's personal finances. Each tenant configures their own institutions and accounts.

## Unified account model
A tenant has one ledger containing all of their sources: bank/current/savings accounts, credit and charge cards, wallets and prepaid accounts, cash accounts, and investment accounts. Every source event is linked to an account only when identity confidence is sufficient. Unknown or ambiguous events go to the user's review inbox rather than being silently assigned to the wrong account.

## Source ingestion
1. Android companion requests explicit SMS permissions after a clear disclosure.
2. Financial alert detection and parsing happen on-device first.
3. The companion sends only structured, minimal transaction candidates over HTTPS after device pairing is implemented.
4. The Worker authenticates the device and derives the tenant from its device registration. A client cannot submit an owner ID.
5. The ingestion service normalises the event and creates/updates a ledger record or places it in review.

Raw SMS bodies, OTPs, unrelated personal messages, full account/card numbers, and contact data must never be sent to the server. The first Android scanner prototype currently parses and stores candidates locally only; it is not yet paired or synced.

## Duplicate and related-transaction semantics
Never auto-delete a suspected duplicate.
- Exact source replay: idempotent ingestion fingerprint prevents a second posting.
- Cross-channel exact match: candidate match using tenant, amount, currency, date, direction, account identity and bank reference hash where available.
- Fuzzy match: candidate review only; never suppress automatically based only on amount/date.
- User-confirmed duplicate: retain the source event and link it to the canonical transaction; exclude it from ledger totals.
- Undo duplicate: restore its prior state and recompute aggregates.
- Related transactions: preserve both records and link them (e.g. card purchase and later card payment); card payment is a liability settlement, not another expense.
- Own-account transfer: preserve both account legs, link them with one transfer ID, and exclude both legs from income/expense totals.

## Review states
Allowed review states: auto_posted, needs_review, confirmed, duplicate, ignored, failed_parse. Users can edit account, date, amount, merchant, category and transaction type. All edits and duplicate decisions should be auditable. Low-confidence events should not silently change a reconciled balance.

## Account identity
Use institution/sender hints and masked account suffixes only. A sender ID is not proof of the institution. Allow a user to map an unknown sender/account hint to an account. Store no full card or account number.

## AI boundary
Deterministic parsing, idempotency, account matching and all arithmetic run without AI. AI may be enabled per user for optional categorisation and insights, using minimised fields or aggregates. AI cannot create payment instructions or mutate a confirmed ledger without user approval.

## Mobile app direction
The Android companion is a native app separate from the PWA: user-initiated historical scan, new-message receiver, local-only parsing and a small on-device queue, pairing and revocation, encrypted device token storage, background sync with retry/backoff once ingestion API is available, status and permission controls, and no unrelated SMS access or analytics.

Google Play treats SMS permissions as restricted/sensitive. SMS-based money management is a potentially eligible use case but requires the appropriate declaration and review. Private APK testing is separate from Play Store publication.
