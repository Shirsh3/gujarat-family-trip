# My Diary — V1 foundation

A separate, mobile-first diary application within the Gujarat Family Trip repository. The diary is designed as a local-first application; it does not use the trip application's D1 database.

## Current implementation

- Separate route: `/diary/`
- Encrypted local vault stored in IndexedDB
- AES-256-GCM authenticated encryption
- PBKDF2-SHA-256 passphrase-derived key (310,000 iterations)
- Random 16-byte salt and fresh 12-byte IV per save
- Create, unlock, lock, read and delete diary entries
- Optional mood per entry
- No diary plaintext, passphrase or encryption key is sent to a server
- No third-party analytics, fonts, scripts or image dependencies

## Current limitations

- This is the first foundation milestone, not the complete diary product.
- Voice recording/transcription, biometric unlock, AI analysis and Google Drive backup are not implemented yet.
- Browser biometric unlock needs a compatible WebAuthn/passkey PRF implementation and a tested recovery flow.
- Voice transcription must be verified as local before enabling microphone capture. Browser speech recognition may send audio to a remote service, so it is intentionally not used here.
- Clearing browser data or losing the device can permanently remove the vault. Keep the passphrase safe. Google Drive backup is planned for a later version.
- The vault protects stored data at rest. It cannot protect against a compromised device, malicious browser extensions, or malicious JavaScript served to the page.

## Run locally

Serve the repository root over HTTPS (or localhost), then open `/diary/`. Web Crypto and IndexedDB require a secure context in supported browsers.

## Encryption format

The IndexedDB record contains only:
- format version and KDF identifier
- PBKDF2 iteration count
- random salt
- AES-GCM IV
- encrypted JSON payload
- update timestamp

The passphrase and derived key are never persisted. Each save uses a new random IV. AES-GCM authentication detects incorrect passphrases and ciphertext tampering.
