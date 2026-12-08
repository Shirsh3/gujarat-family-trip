# My Diary — encrypted phone-file foundation

The diary is a PWA whose primary data store is a user-selected encrypted file on the device. On Android, use current Chrome (File System Access API is available from Chrome 132).

## Storage design

- Diary entries are serialized and encrypted in memory with AES-256-GCM before writing to the selected `.diary` file.
- The file is chosen by the user, ideally in Android Documents.
- PBKDF2-SHA-256 with 310,000 iterations derives the encryption key from the user's passphrase; a random 16-byte salt and fresh 12-byte IV are used.
- IndexedDB stores only a structured-clone FileSystemFileHandle reference. It does not store diary text, ciphertext, recordings or attachments.
- The PWA shell is cached by a service worker. Diary content is not cached by the service worker.
- The old IndexedDB vault can be explicitly migrated into a newly selected encrypted file. The legacy record is deleted only after the encrypted file write succeeds.

## Permission and recovery behavior

Chrome may require the user to reconnect the file after reopening the PWA. Use the reconnect button or select the file again. If the file is moved or deleted, select its new location. Keep a separate copy of the encrypted file if you want a backup; this version does not upload data anywhere.

## Security boundaries

The server delivers the PWA shell only. It does not receive diary entries or keys during normal operation. A compromised device, malicious extension, or malicious JavaScript update could still expose data after unlock. The selected file is encrypted at rest, but anyone with the passphrase and file can decrypt it.

## Current scope

Implemented: create/open/reconnect encrypted file, unlock/lock, create/read/delete entries, mood tags, offline shell cache, explicit migration from the old browser vault.

Not yet implemented: voice recording/transcription, edit-entry flow, native biometric unlock, local AI, encrypted attachment support, automated backup/restore.
