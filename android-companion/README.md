# Finance Companion (Android prototype)

This is a native Android companion for the multi-user Finance Manager. It is intentionally bank-agnostic.

## Current prototype

- Requests SMS permissions only after an in-app disclosure and user action.
- Scans up to 500 recent inbox messages when the user taps the scan button.
- Listens for newly received SMS messages.
- Parses candidate debit/credit alerts locally into structured fields.
- Stores only parsed fields on-device; it does not store or upload raw SMS bodies.
- Shows detected candidates with a confidence indicator.

## Not connected yet

This prototype does not pair with a Finance Manager account or sync transactions to Cloudflare. It is a local scanner preview. The next integration step is a one-time device-pairing flow and a device-scoped ingestion API. The server will receive structured transaction events, never the raw SMS body.

## Build

From this directory with JDK 17 and Android SDK 35 installed:

```bash
gradle assembleDebug
```

APK output: `app/build/outputs/apk/debug/app-debug.apk`

## Permissions and distribution

SMS content is highly sensitive. The app requests READ_SMS and RECEIVE_SMS only after a prominent disclosure and user action. Google Play restricts these permissions; SMS-based money management is a listed potentially eligible use case, but publication requires the applicable Play Console declaration/review and compliance. A private debug APK is suitable only for controlled testing.

## Privacy boundaries

- No SEND_SMS permission.
- No contacts, call-log, location or notification-listener permission.
- No raw SMS body is persisted.
- No third-party analytics or advertising SDK.
- Do not enable cloud sync until device pairing, revocation, transport security, data minimisation and retention controls are implemented.
