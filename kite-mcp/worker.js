const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff"
};

const CALLBACK_PATH = "/zerodha/callback";
const STATE_TTL_SECONDS = 300;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function html(title, message, status = 200) {
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><style>
body{font:16px system-ui,sans-serif;max-width:620px;margin:12vh auto;padding:24px;color:#172033}
main{border:1px solid #d8dee9;border-radius:16px;padding:28px}
h1{font-size:1.4rem}p{line-height:1.6;color:#475569}
</style></head><body><main><h1>${title}</h1><p>${message}</p></main></body></html>`, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff"
    }
  });
}

function base64Url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function decodeBase64(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function encryptToken(token, encodedKey) {
  const keyBytes = decodeBase64(encodedKey);
  if (keyBytes.byteLength !== 32) throw new Error("Encryption key configuration is invalid.");
  const key = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(token)
  );
  const combined = new Uint8Array(iv.length + ciphertext.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(ciphertext), iv.length);
  return btoa(String.fromCharCode(...combined));
}

function nextKiteExpiry(now = new Date()) {
  // Kite access tokens expire at 06:00 Asia/Kolkata (00:30 UTC).
  const expiry = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 30, 0, 0));
  if (now.getTime() >= expiry.getTime()) expiry.setUTCDate(expiry.getUTCDate() + 1);
  return expiry.toISOString();
}

async function createLoginState(env) {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const state = base64Url(bytes);
  const stateHash = await sha256Hex(state);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + STATE_TTL_SECONDS * 1000).toISOString();

  await env.KITE_DB.prepare(
    "INSERT INTO kite_login_states (state_hash, expires_at, created_at) VALUES (?, ?, ?)"
  ).bind(stateHash, expiresAt, now.toISOString()).run();

  return state;
}

async function consumeLoginState(state, env) {
  if (!state || state.length > 128) return false;
  const stateHash = await sha256Hex(state);
  const now = new Date().toISOString();
  const record = await env.KITE_DB.prepare(
    "SELECT state_hash FROM kite_login_states WHERE state_hash = ? AND expires_at > ?"
  ).bind(stateHash, now).first();

  if (!record) return false;

  await env.KITE_DB.prepare(
    "DELETE FROM kite_login_states WHERE state_hash = ?"
  ).bind(stateHash).run();

  return true;
}

async function exchangeRequestToken(requestToken, env) {
  const checksum = await sha256Hex(env.KITE_API_KEY + requestToken + env.KITE_API_SECRET);
  const body = new URLSearchParams({
    api_key: env.KITE_API_KEY,
    request_token: requestToken,
    checksum
  });

  const response = await fetch("https://api.kite.trade/session/token", {
    method: "POST",
    headers: {
      "X-Kite-Version": "3",
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body,
    signal: AbortSignal.timeout(15000)
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.status !== "success" || !payload?.data?.access_token) {
    throw new Error("Zerodha token exchange failed. Restart login and try again.");
  }
  return payload.data;
}

async function storeSession(session, env) {
  const encryptedToken = await encryptToken(session.access_token, env.KITE_TOKEN_ENCRYPTION_KEY);
  const expiresAt = nextKiteExpiry();

  await env.KITE_DB.prepare(`
    INSERT INTO kite_sessions (id, encrypted_access_token, user_id, user_name, login_time, expires_at, updated_at)
    VALUES (1, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
      encrypted_access_token = excluded.encrypted_access_token,
      user_id = excluded.user_id,
      user_name = excluded.user_name,
      login_time = excluded.login_time,
      expires_at = excluded.expires_at,
      updated_at = CURRENT_TIMESTAMP
  `).bind(
    encryptedToken,
    session.user_id || null,
    session.user_name || null,
    session.login_time || new Date().toISOString(),
    expiresAt
  ).run();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "kite-mcp-auth", storage: "d1", login: "enabled" });
    }

    if (url.pathname === "/zerodha/login" && request.method === "GET") {
      if (!env.KITE_API_KEY || !env.KITE_DB) {
        return html("Setup incomplete", "The API key or database binding is not configured.", 503);
      }

      try {
        const state = await createLoginState(env);
        const redirectParams = new URLSearchParams({ state }).toString();
        const loginUrl = new URL("https://kite.zerodha.com/connect/login");
        loginUrl.searchParams.set("v", "3");
        loginUrl.searchParams.set("api_key", env.KITE_API_KEY);
        loginUrl.searchParams.set("redirect_params", redirectParams);
        return Response.redirect(loginUrl.toString(), 302);
      } catch {
        return html("Unable to start login", "The login session could not be initialized. Please try again later.", 500);
      }
    }

    if (url.pathname === CALLBACK_PATH && request.method === "GET") {
      const kiteStatus = url.searchParams.get("status");
      const requestToken = url.searchParams.get("request_token");
      const state = url.searchParams.get("state");

      if (kiteStatus !== "success" || !requestToken || !state) {
        return html("Zerodha login not completed", "Login was cancelled or the callback did not contain the expected parameters. Start login again.", 400);
      }

      if (!env.KITE_API_KEY || !env.KITE_API_SECRET || !env.KITE_TOKEN_ENCRYPTION_KEY || !env.KITE_DB) {
        return html("Setup incomplete", "Server-side credentials, encryption or database storage are not configured. No token has been stored.", 503);
      }

      try {
        const validState = await consumeLoginState(state, env);
        if (!validState) {
          return html("Login session expired", "This login link is invalid, expired or has already been used. Start a fresh login.", 400);
        }

        const session = await exchangeRequestToken(requestToken, env);
        await storeSession(session, env);
        return html("Zerodha connected", "Authentication succeeded. Your access token has been encrypted and stored. You can close this page and return to your AI Investment Analyst.");
      } catch {
        return html("Connection failed", "Unable to complete Zerodha authentication. No credential details were displayed. Please restart login.", 502);
      }
    }

    return json({ error: "Not found" }, 404);
  }
};
