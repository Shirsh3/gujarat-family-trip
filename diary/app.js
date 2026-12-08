const META_DB = "private-diary-file-access-v1";
const META_STORE = "handles";
const HANDLE_KEY = "primary";
const LEGACY_DB = "private-diary-v1";
const LEGACY_STORE = "vault";
const LEGACY_KEY = "primary";
const KDF_ITERATIONS = 310000;
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

const $ = (id) => document.getElementById(id);
const gate = $("gate");
const diary = $("diary");
const form = $("unlock-form");
const passphraseInput = $("passphrase");
const confirmWrap = $("confirm-wrap");
const confirmInput = $("confirm-passphrase");
const gateTitle = $("gate-title");
const gateCopy = $("gate-copy");
const unlockButton = $("unlock-button");
const gateError = $("gate-error");
const entryForm = $("entry-form");
const entryText = $("entry-text");
const entryMood = $("entry-mood");
const entriesList = $("entries-list");
const emptyState = $("empty-state");
const entryCount = $("entry-count");
const saveStatus = $("save-status");
const entryDialog = $("entry-dialog");
const createFileButton = $("create-file-button");
const openFileButton = $("open-file-button");
const reconnectButton = $("reconnect-file-button");
const migrateButton = $("migrate-button");
const fileStatus = $("file-status");

let fileHandle = null;
let vaultRecord = null;
let vaultKey = null;
let entries = [];
let selectedEntryId = null;
let isNewVault = false;
let isLegacyMigration = false;

function randomBytes(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}
function toBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
function fromBase64(value) {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}
async function deriveVaultKey(passphrase, salt) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: KDF_ITERATIONS, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}
async function encryptEntries(key, data, salt) {
  const iv = randomBytes(12);
  const plaintext = encoder.encode(JSON.stringify(data));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
  return {
    format: "private-diary",
    version: 2,
    kdf: "PBKDF2-SHA-256",
    iterations: KDF_ITERATIONS,
    cipher: "AES-256-GCM",
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext))
  };
}
function validateEnvelope(record) {
  if (!record || record.format !== "private-diary" || ![1, 2].includes(record.version)
    || record.kdf !== "PBKDF2-SHA-256" || record.iterations !== KDF_ITERATIONS
    || typeof record.salt !== "string" || typeof record.iv !== "string"
    || typeof record.ciphertext !== "string") {
    throw new Error("This is not a supported encrypted diary file.");
  }
}
async function decryptEntries(key, record) {
  const legacyV1 = !record?.format && record?.version === 1
    && record?.kdf === "PBKDF2-SHA-256" && record?.iterations === KDF_ITERATIONS
    && typeof record?.salt === "string" && typeof record?.iv === "string"
    && typeof record?.ciphertext === "string";
  if (!legacyV1) validateEnvelope(record);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(record.iv) },
    key,
    fromBase64(record.ciphertext)
  );
  const parsed = JSON.parse(decoder.decode(plaintext));
  if (!Array.isArray(parsed) || parsed.some((item) => !item || typeof item.id !== "string" || typeof item.content !== "string")) {
    throw new Error("The encrypted diary contains an invalid data format.");
  }
  return parsed;
}

function openMetadataDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(META_DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(META_STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open browser permission metadata."));
  });
}
async function readSavedHandle() {
  const db = await openMetadataDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(META_STORE, "readonly").objectStore(META_STORE).get(HANDLE_KEY);
    request.onsuccess = () => { db.close(); resolve(request.result || null); };
    request.onerror = () => { db.close(); reject(request.error || new Error("Could not read the saved file reference.")); };
  });
}
async function saveHandle(handle) {
  try {
    const db = await openMetadataDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(META_STORE, "readwrite");
      tx.objectStore(META_STORE).put(handle, HANDLE_KEY);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error || new Error("Could not remember the file reference."));
      tx.onabort = () => reject(tx.error || new Error("Could not remember the file reference."));
    });
    db.close();
  } catch {
    // The diary still works for this session; the user can select the file again next time.
  }
}
async function clearSavedHandle() {
  try {
    const db = await openMetadataDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(META_STORE, "readwrite");
      tx.objectStore(META_STORE).delete(HANDLE_KEY);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {}
}
async function readLegacyVault() {
  return new Promise((resolve) => {
    const request = indexedDB.open(LEGACY_DB);
    request.onerror = () => resolve(null);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(LEGACY_STORE)) { db.close(); resolve(null); return; }
      const get = db.transaction(LEGACY_STORE, "readonly").objectStore(LEGACY_STORE).get(LEGACY_KEY);
      get.onsuccess = () => { db.close(); resolve(get.result || null); };
      get.onerror = () => { db.close(); resolve(null); };
    };
  });
}
async function deleteLegacyVault() {
  return new Promise((resolve) => {
    const request = indexedDB.open(LEGACY_DB);
    request.onerror = () => resolve();
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(LEGACY_STORE)) { db.close(); resolve(); return; }
      const tx = db.transaction(LEGACY_STORE, "readwrite");
      tx.objectStore(LEGACY_STORE).delete(LEGACY_KEY);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); resolve(); };
    };
  });
}

function setFileStatus(message, isError = false) {
  fileStatus.textContent = message;
  fileStatus.classList.toggle("error", isError);
}
function showError(message) { gateError.textContent = message; }
function formatDate(value, options = { dateStyle: "medium", timeStyle: "short" }) {
  return new Intl.DateTimeFormat(undefined, options).format(new Date(value));
}
function escapeText(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}
function updateGateForExistingVault(exists) {
  isNewVault = !exists;
  gateTitle.innerHTML = exists ? "Welcome<br><em>back.</em>" : "Your thoughts,<br><em>your space.</em>";
  gateCopy.textContent = exists
    ? "Enter your passphrase to unlock the encrypted diary file on your phone."
    : "Create an encrypted diary file in your phone's Documents folder. Your entries will be saved directly to that file.";
  confirmWrap.classList.toggle("hidden", exists);
  confirmInput.required = !exists;
  unlockButton.textContent = exists ? "Unlock my diary file" : "Create encrypted diary";
  passphraseInput.autocomplete = exists ? "current-password" : "new-password";
  form.classList.remove("hidden");
}
function showDiary() {
  passphraseInput.value = "";
  confirmInput.value = "";
  gate.classList.add("hidden");
  diary.classList.remove("hidden");
  $("today-label").textContent = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  renderEntries();
  entryText.focus();
}
function checkFileApi() {
  return typeof window.showOpenFilePicker === "function" && typeof window.showSaveFilePicker === "function";
}
async function chooseNewFile() {
  if (!checkFileApi()) throw new Error("This browser does not support direct file access. Please use an up-to-date version of Chrome on Android.");
  const handle = await window.showSaveFilePicker({
    suggestedName: "my-diary.diary",
    types: [{ description: "Encrypted diary file", accept: { "application/octet-stream": [".diary"] } }]
  });
  if ((await handle.getFile()).size > 0) throw new Error("That file already contains data. Choose Open existing diary file instead.");
  fileHandle = handle;
  vaultRecord = null;
  isLegacyMigration = false;
  await saveHandle(handle);
  setFileStatus("New diary file selected. It will be encrypted before the first save.");
  updateGateForExistingVault(false);
}
async function chooseExistingFile() {
  if (!checkFileApi()) throw new Error("This browser does not support direct file access. Please use an up-to-date version of Chrome on Android.");
  const [handle] = await window.showOpenFilePicker({
    multiple: false,
    mode: "readwrite",
    types: [{ description: "Encrypted diary file", accept: { "application/octet-stream": [".diary", ".json"] } }]
  });
  const record = await readEncryptedFile(handle);
  fileHandle = handle;
  vaultRecord = record;
  isLegacyMigration = false;
  await saveHandle(handle);
  setFileStatus("Encrypted diary file connected.");
  updateGateForExistingVault(true);
}
async function readEncryptedFile(handle) {
  const file = await handle.getFile();
  if (file.size > MAX_FILE_BYTES) throw new Error("The selected diary file is larger than the 50 MB safety limit.");
  if (!file.size) throw new Error("This diary file is empty. Create a new diary file instead.");
  const record = JSON.parse(await file.text());
  validateEnvelope(record);
  return record;
}
async function writeEncryptedFile(handle, record) {
  const permission = await handle.queryPermission({ mode: "readwrite" });
  if (permission !== "granted") {
    const error = new Error("Reconnect the diary file before saving. Chrome needs your permission to write to it.");
    error.code = "FILE_PERMISSION_REQUIRED";
    throw error;
  }
  const writable = await handle.createWritable({ keepExistingData: false });
  try {
    await writable.write(JSON.stringify(record));
    await writable.close();
  } catch (error) {
    try { await writable.abort(); } catch {}
    throw error;
  }
}
async function reconnectFile() {
  if (!fileHandle) fileHandle = await readSavedHandle();
  if (!fileHandle) return chooseExistingFile();
  const permission = await fileHandle.requestPermission({ mode: "readwrite" });
  if (permission !== "granted") throw new Error("File permission was not granted. Choose the diary file again.");
  if (vaultRecord === null && !isNewVault) vaultRecord = await readEncryptedFile(fileHandle);
  await saveHandle(fileHandle);
  reconnectButton.classList.add("hidden");
  setFileStatus("Diary file reconnected. You can continue.");
  if (vaultRecord) updateGateForExistingVault(true);
}
async function initializeGate() {
  if (!checkFileApi()) {
    setFileStatus("Direct file access is unavailable in this browser. Use Chrome 132 or later on Android.", true);
    createFileButton.disabled = true;
    openFileButton.disabled = true;
    return;
  }
  try {
    const saved = await readSavedHandle();
    if (saved) {
      fileHandle = saved;
      const permission = await saved.queryPermission({ mode: "readwrite" });
      if (permission === "granted") {
        vaultRecord = await readEncryptedFile(saved);
        setFileStatus("Your encrypted diary file is connected.");
        updateGateForExistingVault(true);
        return;
      }
      reconnectButton.classList.remove("hidden");
      setFileStatus("A diary file was previously connected. Reconnect it to continue.");
    } else {
      setFileStatus("Choose a location in Documents when creating your diary file.");
    }
    const legacy = await readLegacyVault();
    if (legacy) {
      migrateButton.classList.remove("hidden");
      setFileStatus("An older browser vault was found. You can move it into an encrypted phone file.");
    }
  } catch (error) {
    reconnectButton.classList.remove("hidden");
    setFileStatus(error.message || "Reconnect or select your encrypted diary file.", true);
  }
}
createFileButton.addEventListener("click", async () => {
  showError("");
  try { await chooseNewFile(); }
  catch (error) { if (error.name !== "AbortError") setFileStatus(error.message || "Could not create a diary file.", true); }
});
openFileButton.addEventListener("click", async () => {
  showError("");
  try { await chooseExistingFile(); }
  catch (error) { if (error.name !== "AbortError") setFileStatus(error.message || "Could not open the diary file.", true); }
});
reconnectButton.addEventListener("click", async () => {
  showError("");
  try { await reconnectFile(); }
  catch (error) { setFileStatus(error.message || "Could not reconnect the diary file.", true); }
});
migrateButton.addEventListener("click", async () => {
  showError("");
  try {
    const legacy = await readLegacyVault();
    if (!legacy) throw new Error("The older browser vault could not be found.");
    const handle = await window.showSaveFilePicker({
      suggestedName: "my-diary.diary",
      types: [{ description: "Encrypted diary file", accept: { "application/octet-stream": [".diary"] } }]
    });
    if ((await handle.getFile()).size > 0) throw new Error("Choose a new empty file for migration; an existing file will not be overwritten.");
    fileHandle = handle;
    vaultRecord = legacy;
    isLegacyMigration = true;
    isNewVault = false;
    await saveHandle(handle);
    setFileStatus("Destination selected. Enter your old vault passphrase to migrate it.");
    updateGateForExistingVault(true);
    gateCopy.textContent = "Enter the passphrase for your older browser vault. It will be re-encrypted into the phone file.";
  } catch (error) {
    if (error.name !== "AbortError") setFileStatus(error.message || "Could not start migration.", true);
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError("");
  const passphrase = passphraseInput.value;
  if (passphrase.length < 10) return showError("Use a passphrase with at least 10 characters.");
  if (!fileHandle) return showError("First create or open your diary file.");
  unlockButton.disabled = true;
  unlockButton.textContent = isNewVault ? "Creating encrypted file…" : (isLegacyMigration ? "Migrating encrypted vault…" : "Unlocking…");
  try {
    if (isNewVault) {
      if (passphrase !== confirmInput.value) throw new Error("The passphrases do not match.");
      const salt = randomBytes(16);
      vaultKey = await deriveVaultKey(passphrase, salt);
      entries = [];
      const encrypted = await encryptEntries(vaultKey, entries, salt);
      await writeEncryptedFile(fileHandle, encrypted);
      vaultRecord = encrypted;
    } else {
      const salt = fromBase64(vaultRecord.salt);
      const oldKey = await deriveVaultKey(passphrase, salt);
      entries = await decryptEntries(oldKey, vaultRecord);
      if (isLegacyMigration) {
        const newSalt = randomBytes(16);
        vaultKey = await deriveVaultKey(passphrase, newSalt);
        const migrated = await encryptEntries(vaultKey, entries, newSalt);
        await writeEncryptedFile(fileHandle, migrated);
        vaultRecord = migrated;
        await deleteLegacyVault();
        isLegacyMigration = false;
        migrateButton.classList.add("hidden");
      } else {
        vaultKey = oldKey;
      }
    }
    showDiary();
  } catch (error) {
    vaultKey = null;
    if (error.code === "FILE_PERMISSION_REQUIRED") reconnectButton.classList.remove("hidden");
    showError(error instanceof DOMException && error.name === "OperationError"
      ? "That passphrase did not unlock this encrypted diary file."
      : (error.message || "Could not unlock the diary."));
  } finally {
    unlockButton.disabled = false;
    unlockButton.textContent = isNewVault ? "Create encrypted diary" : "Unlock my diary file";
  }
});

async function persistEntries() {
  if (!vaultKey || !fileHandle || !vaultRecord) throw new Error("The diary file is not connected.");
  const encrypted = await encryptEntries(vaultKey, entries, fromBase64(vaultRecord.salt));
  await writeEncryptedFile(fileHandle, encrypted);
  vaultRecord = encrypted;
}
entryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const content = entryText.value.trim();
  if (!content) return;
  const button = entryForm.querySelector('button[type="submit"]');
  button.disabled = true;
  saveStatus.textContent = "Encrypting and saving to your phone…";
  const now = new Date().toISOString();
  entries.unshift({ id: crypto.randomUUID(), content, mood: entryMood.value, createdAt: now, updatedAt: now });
  try {
    await persistEntries();
    entryText.value = "";
    entryMood.value = "";
    saveStatus.textContent = "Saved to your encrypted diary file on this phone.";
    renderEntries();
  } catch (error) {
    entries.shift();
    saveStatus.textContent = error.message || "Could not save your entry.";
    if (error.code === "FILE_PERMISSION_REQUIRED") {
      lockDiary();
      reconnectButton.classList.remove("hidden");
    }
  } finally {
    button.disabled = false;
  }
});
function renderEntries() {
  entriesList.replaceChildren();
  entryCount.textContent = entries.length + (entries.length === 1 ? " entry" : " entries");
  emptyState.classList.toggle("hidden", entries.length > 0);
  for (const entry of [...entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "entry-card";
    button.innerHTML = '<span class="entry-card-top"><span>' + escapeText(formatDate(entry.createdAt)) + '</span>' + (entry.mood ? '<span class="mood-tag">' + escapeText(entry.mood) + '</span>' : "") + '</span><p>' + escapeText(entry.content) + '</p>';
    button.addEventListener("click", () => openEntry(entry.id));
    entriesList.append(button);
  }
}
function openEntry(id) {
  const entry = entries.find((item) => item.id === id);
  if (!entry) return;
  selectedEntryId = id;
  $("dialog-date").textContent = formatDate(entry.createdAt);
  $("dialog-title").textContent = entry.mood || "A journal entry";
  $("dialog-mood").textContent = entry.mood ? "Mood · " + entry.mood : "";
  $("dialog-content").textContent = entry.content;
  entryDialog.showModal();
}
$("delete-entry").addEventListener("click", async () => {
  if (!selectedEntryId || !confirm("Delete this diary entry permanently from the encrypted file on this phone?")) return;
  const previous = entries;
  entries = entries.filter((entry) => entry.id !== selectedEntryId);
  try {
    await persistEntries();
    entryDialog.close();
    selectedEntryId = null;
    renderEntries();
  } catch (error) {
    entries = previous;
    alert(error.message || "Could not delete this entry.");
    if (error.code === "FILE_PERMISSION_REQUIRED") {
      lockDiary();
      reconnectButton.classList.remove("hidden");
    }
  }
});
function lockDiary() {
  vaultKey = null;
  entries = [];
  selectedEntryId = null;
  diary.classList.add("hidden");
  gate.classList.remove("hidden");
  updateGateForExistingVault(true);
  saveStatus.textContent = "";
  entriesList.replaceChildren();
  passphraseInput.focus();
  if (fileHandle) {
    fileHandle.queryPermission({ mode: "readwrite" }).then((permission) => {
      reconnectButton.classList.toggle("hidden", permission === "granted");
    }).catch(() => reconnectButton.classList.remove("hidden"));
  }
}
$("lock-button").addEventListener("click", lockDiary);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && vaultKey) lockDiary();
});
window.addEventListener("pagehide", () => {
  vaultKey = null;
  entries = [];
});
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
initializeGate();
