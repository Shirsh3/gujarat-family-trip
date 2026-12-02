# Finance Manager Android app

Native Android client for the multi-user Finance Manager backend. This is an Android-first implementation, not a WebView.

## Implemented in this branch

- Finance email/password sign-in against the existing Finance auth API.
- One-time per-device credential registration; the backend stores only a SHA-256 token hash.
- Device credentials and queued transaction candidates encrypted with an Android Keystore AES-GCM key.
- Account creation, transaction creation, account/transaction overview and SMS review inbox.
- User-confirmed SMS actions: confirm into the ledger, mark as duplicate, undo duplicate, or ignore.
- Explicit READ_SMS / RECEIVE_SMS permission request, user-initiated scan of up to 500 inbox messages and a receiver for new SMS.
- On-device parsing and local exact replay suppression. Only structured candidate fields are sent to the backend.
- WorkManager retry with network constraints; periodic sync is scheduled after device pairing.
- Device revocation on sign-out.

## Configure and run

1. Use a private test backend that has the Finance schema applied, including finance-migrations/0004_finance_android_devices.sql.
2. Build and install the debug APK on a test device.
3. Enter the backend origin, for example https://finance.example.com (do not append /finance or an API path).
4. Sign in with a Finance Manager email/password account and tap Sign in and pair this phone.
5. Grant SMS permissions only if you want automatic scanning. Tap Scan recent inbox messages for a historical scan.
6. Refresh the account overview to load accounts, transactions and the SMS review inbox.

From this directory with JDK 17 and Android SDK 35 installed:

    gradle assembleDebug

APK output: app/build/outputs/apk/debug/app-debug.apk. The feature-branch GitHub Actions workflow also uploads the debug APK as the finance-companion-debug-apk artifact after a successful build. Treat that artifact as a test build, not a production release.

## Privacy and security boundaries

- SMS parsing is performed on-device. The app does not upload raw message bodies, OTPs, phone numbers, full account/card numbers, contacts or unrelated messages.
- The server receives amount, direction, masked account suffix, a sanitised sender hint, parsed merchant text and timestamp only.
- SMS candidates enter a review inbox; they do not post to the ledger until the user confirms the account and action.
- Suspected duplicates are never silently discarded. User decisions are reversible for duplicate links.
- Local candidate queue and device token are encrypted with Android Keystore AES-GCM.
- HTTPS is mandatory; cleartext API URLs are rejected by the client.
- Device token can be revoked by signing out; users should also revoke lost devices from the Finance device-management endpoint/UI.
- No analytics, ads, contacts, call log, location or notification-listener permission is included.

## Important limitations

This is an MVP implementation, not a security-audited financial application. The SMS parser is heuristic and needs a broader bank-format test corpus. It can miss alerts or misclassify a message; users must review every candidate. The app currently has basic account and transaction entry, but not full editing, statement reconciliation, paired transfer workflows, exports, budgets, investment valuations or a complete reporting suite.

Google Play restricts SMS permissions. SMS-based money management may qualify for an exception, but approval is not guaranteed; the Play Console declaration and review must be completed before Play distribution. A private debug APK is for controlled testing only.
