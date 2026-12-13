const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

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
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" }
  });
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function decodeBase64(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function encryptToken(token, secret) {
  const keyBytes = decodeBase64(secret);
  if (keyBytes.byteLength !== 32) throw new Error("KITE_TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
  const key = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(token));
  const combined = new Uint8Array(iv.length + ciphertext.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(ciphertext), iv.length);
  return btoa(String.fromCharCode(...combined));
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
    throw new Error("Zerodha token exchange failed. Restart login from the application and try again.");
  }
  return payload.data;
}

async function storeSession(session, env) {
  const encryptedToken = await encryptToken(session.access_token, env.KITE_TOKEN_ENCRYPTION_KEY);
  const expiresAt = new Date();
  expiresAt.setHours(23, 59, 59, 999);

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
    expiresAt.toISOString()
  ).run();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "kite-mcp-auth", storage: "shared-d1", callbackPath: "/zerodha/callback" });
    }

    if (url.pathname === "/zerodha/callback" && request.method === "GET") {
      const kiteStatus = url.searchParams.get("status");
      const requestToken = url.searchParams.get("request_token");

      if (kiteStatus !== "success" || !requestToken) {
        return html("Zerodha login not completed", "Login was cancelled or Zerodha did not return an authentication token. Return to the analyst application and start login again.", 400);
      }

      if (!env.KITE_API_KEY || !env.KITE_API_SECRET || !env.KITE_TOKEN_ENCRYPTION_KEY || !env.KITE_DB) {
        return html("Setup incomplete", "The callback is reachable, but server-side credentials, encryption or D1 storage are not configured. No token has been stored.", 503);
      }

      try {
        const session = await exchangeRequestToken(requestToken, env);
        await storeSession(session, env);
        return html("Zerodha connected", "Authentication succeeded. Your encrypted session token has been stored in the database. You can close this page and return to your AI Investment Analyst.");
      } catch (error) {
        return html("Connection failed", error.message || "Unable to complete Zerodha authentication. Please restart login.", 502);
      }
    }

    return json({ error: "Not found" }, 404);
  }
};
