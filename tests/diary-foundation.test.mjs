import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("diary shell exposes create, open and reconnect phone-file actions", async () => {
  const html = await read("../diary/index.html");
  assert.match(html, /name="viewport"/);
  assert.match(html, /id="entry-form"/);
  assert.match(html, /id="create-file-button"/);
  assert.match(html, /id="open-file-button"/);
  assert.match(html, /id="reconnect-file-button"/);
  assert.match(html, /manifest\.webmanifest/);
});

test("diary uses an encrypted user-selected file as its primary data store", async () => {
  const app = await read("../diary/app.js");
  assert.match(app, /showSaveFilePicker/);
  assert.match(app, /showOpenFilePicker/);
  assert.match(app, /createWritable/);
  assert.match(app, /AES-GCM/);
  assert.match(app, /PBKDF2/);
  assert.match(app, /KDF_ITERATIONS = 310000/);
  assert.match(app, /crypto\.getRandomValues/);
  assert.doesNotMatch(app, /localStorage/);
  assert.doesNotMatch(app, /indexedDB\.open\(DB_NAME/);
});

test("IndexedDB stores only the file handle reference, not diary entries", async () => {
  const app = await read("../diary/app.js");
  assert.match(app, /private-diary-file-access-v1/);
  assert.match(app, /objectStore\(META_STORE\)\.put\(handle, HANDLE_KEY\)/);
  assert.doesNotMatch(app, /objectStore\(STORE_NAME\)\.put/);
  assert.match(app, /deleteLegacyVault/);
});

test("diary client does not silently call remote AI or browser speech services", async () => {
  const app = await read("../diary/app.js");
  assert.doesNotMatch(app, /fetch\s*\(/);
  assert.doesNotMatch(app, /SpeechRecognition|webkitSpeechRecognition/);
});

test("PWA shell caches only static application assets", async () => {
  const sw = await read("../diary/sw.js");
  assert.match(sw, /SHELL = \["\/", "\/index\.html", "\/styles\.css", "\/app\.js"/);
  assert.match(sw, /request\.method !== "GET"/);
  assert.doesNotMatch(sw, /\/api\/|method:\s*["']POST/i);
});

test("standalone diary worker sends restrictive security headers", async () => {
  const worker = await read("../diary-worker.js");
  assert.match(worker, /Content-Security-Policy/);
  assert.match(worker, /frame-ancestors 'none'/);
});
