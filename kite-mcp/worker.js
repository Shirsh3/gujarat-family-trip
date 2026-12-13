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
    // Do not log or return request tokens, API secrets, or access tokens.
    throw new Error("Zerodha token exchange failed. Restart login from the application and try again.");
  }
  return payload.data;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "kite-mcp-auth", callbackPath: "/zerodha/callback" });
    }

    if (url.pathname === "/zerodha/callback" && request.method === "GET") {
      const kiteStatus = url.searchParams.get("status");
      const requestToken = url.searchParams.get("request_token");

      if (kiteStatus !== "success" || !requestToken) {
        return html("Zerodha login not completed", "Login was cancelled or Zerodha did not return an authentication token. Return to the analyst application and start login again.", 400);
      }

      if (!env.KITE_API_KEY || !env.KITE_API_SECRET || !env.KITE_TOKENS) {
        return html("Setup incomplete", "The callback is reachable, but the server-side Zerodha credentials or token storage are not configured yet. No token has been stored.", 503);
      }

      try {
        const session = await exchangeRequestToken(requestToken, env);
        const expiresAt = new Date();
        expiresAt.setHours(23, 59, 59, 999);

        await env.KITE_TOKENS.put("kite:access_token", session.access_token, {
          expirationTtl: Math.max(60, Math.floor((expiresAt.getTime() - Date.now()) / 1000))
        });
        await env.KITE_TOKENS.put("kite:profile", JSON.stringify({
          user_id: session.user_id || null,
          user_name: session.user_name || null,
          login_time: session.login_time || new Date().toISOString()
        }), { expirationTtl: 60 * 60 * 24 });

        return html("Zerodha connected", "Authentication succeeded. Your session token has been stored securely on the server. You can close this page and return to your AI Investment Analyst.");
      } catch (error) {
        return html("Connection failed", error.message || "Unable to complete Zerodha authentication. Please restart login.", 502);
      }
    }

    return json({ error: "Not found" }, 404);
  }
};
