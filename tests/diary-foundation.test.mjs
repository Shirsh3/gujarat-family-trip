import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("diary shell provides a mobile viewport and local entry workflow", async () => {
  const html = await read("../diary/index.html");
  assert.match(html, /name="viewport"/);
  assert.match(html, /id="entry-form"/);
  assert.match(html, /id="entry-text"/);
  assert.match(html, /id="entry-mood"/);
  assert.match(html, /\/diary\/app\.js/);
});

test("diary vault uses authenticated encryption and a passphrase-derived key", async () => {
  const app = await read("../diary/app.js");
  assert.match(app, /AES-GCM/);
  assert.match(app, /PBKDF2/);
  assert.match(app, /KDF_ITERATIONS = 310000/);
  assert.match(app, /crypto\.getRandomValues/);
  assert.match(app, /indexedDB\.open/);
  assert.doesNotMatch(app, /localStorage/);
});

test("diary client does not silently call remote AI or browser speech services", async () => {
  const app = await read("../diary/app.js");
  assert.doesNotMatch(app, /fetch\s*\(/);
  assert.doesNotMatch(app, /SpeechRecognition|webkitSpeechRecognition/);
});

test("diary route bypass is narrowly scoped and receives a restrictive CSP", async () => {
  const worker = await read("../worker.js");
  assert.match(worker, /url\.pathname === "\/diary" \|\| url\.pathname\.startsWith\("\/diary\/"\)/);
  assert.match(worker, /Content-Security-Policy/);
  assert.match(worker, /frame-ancestors 'none'/);
});
