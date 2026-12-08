const DB_NAME = "private-diary-v1";
const STORE_NAME = "vault";
const VAULT_KEY = "primary";
const KDF_ITERATIONS = 310000;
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

let vaultKey = null;
let entries = [];
let selectedEntryId = null;
let isNewVault = false;

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open local storage."));
  });
}

async function readVault() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(VAULT_KEY);
    request.onsuccess = () => { db.close(); resolve(request.result || null); };
    request.onerror = () => { db.close(); reject(request.error || new Error("Could not read the local vault.")); };
  });
}

async function writeVault(record) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(record, VAULT_KEY);
    transaction.oncomplete = () => { db.close(); resolve(); };
    transaction.onerror = () => { db.close(); reject(transaction.error || new Error("Could not save the encrypted vault.")); };
    transaction.onabort = () => { db.close(); reject(transaction.error || new Error("The save was cancelled.")); };
  });
}

function randomBytes(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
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
  return { version: 1, kdf: "PBKDF2-SHA-256", iterations: KDF_ITERATIONS, salt: toBase64(salt), iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(ciphertext)), updatedAt: new Date().toISOString() };
}

async function decryptEntries(key, record) {
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(record.iv) }, key, fromBase64(record.ciphertext));
  const parsed = JSON.parse(decoder.decode(plaintext));
  if (!Array.isArray(parsed)) throw new Error("The diary vault has an invalid data format.");
  return parsed;
}

function toBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
function fromBase64(value) {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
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
    ? "Enter your passphrase to unlock your encrypted diary on this device."
    : "Your diary is encrypted on this device. Choose a strong passphrase to create your private vault.";
  confirmWrap.classList.toggle("hidden", exists);
  confirmInput.required = !exists;
  unlockButton.textContent = exists ? "Unlock my diary" : "Create my private vault";
  passphraseInput.autocomplete = exists ? "current-password" : "new-password";
}
async function initializeGate() {
  try {
    const existing = await readVault();
    updateGateForExistingVault(Boolean(existing));
    if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  } catch (error) {
    showError(error.message || "Local storage is unavailable in this browser.");
    unlockButton.disabled = true;
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError("");
  const passphrase = passphraseInput.value;
  if (passphrase.length < 10) return showError("Use a passphrase with at least 10 characters.");
  unlockButton.disabled = true;
  unlockButton.textContent = isNewVault ? "Creating encrypted vault…" : "Unlocking…";
  try {
    const existing = await readVault();
    if (!existing) {
      if (passphrase !== confirmInput.value) throw new Error("The passphrases do not match.");
      const salt = randomBytes(16);
      vaultKey = await deriveVaultKey(passphrase, salt);
      entries = [];
      await writeVault(await encryptEntries(vaultKey, entries, salt));
    } else {
      const salt = fromBase64(existing.salt);
      vaultKey = await deriveVaultKey(passphrase, salt);
      entries = await decryptEntries(vaultKey, existing);
    }
    passphraseInput.value = "";
    confirmInput.value = "";
    gate.classList.add("hidden");
    diary.classList.remove("hidden");
    $("today-label").textContent = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date());
    renderEntries();
    entryText.focus();
  } catch (error) {
    vaultKey = null;
    showError(error instanceof DOMException && error.name === "OperationError" ? "That passphrase did not unlock this vault. Please try again." : (error.message || "Could not unlock the diary."));
  } finally {
    unlockButton.disabled = false;
    unlockButton.textContent = isNewVault ? "Create my private vault" : "Unlock my diary";
  }
});

async function persistEntries() {
  if (!vaultKey) throw new Error("The diary is locked.");
  const record = await readVault();
  if (!record) throw new Error("The encrypted vault could not be found.");
  const encrypted = await encryptEntries(vaultKey, entries, fromBase64(record.salt));
  await writeVault(encrypted);
}

entryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const content = entryText.value.trim();
  if (!content) return;
  const button = entryForm.querySelector('button[type="submit"]');
  button.disabled = true;
  saveStatus.textContent = "Encrypting and saving on this device…";
  const now = new Date().toISOString();
  entries.unshift({ id: crypto.randomUUID(), content, mood: entryMood.value, createdAt: now, updatedAt: now });
  try {
    await persistEntries();
    entryText.value = "";
    entryMood.value = "";
    saveStatus.textContent = "Saved securely on this device.";
    renderEntries();
  } catch (error) {
    entries.shift();
    saveStatus.textContent = error.message || "Could not save your entry.";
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
  if (!selectedEntryId || !confirm("Delete this diary entry permanently from this device?")) return;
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
}
$("lock-button").addEventListener("click", lockDiary);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && vaultKey) lockDiary();
});
window.addEventListener("pagehide", () => {
  vaultKey = null;
  entries = [];
});

initializeGate();
