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

async function importAquilaKey(encodedKey, usages) {
  if (!encodedKey) throw new Error("AQUILA encryption key is not configured.");
  const keyBytes = decodeBase64(encodedKey);
  if (keyBytes.byteLength !== 32) throw new Error("AQUILA encryption key must decode to 32 bytes.");
  return crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, usages);
}

async function decryptCredential(encodedValue, encodedKey) {
  if (!encodedValue) throw new Error("Encrypted AQUILA credential is not configured.");
  const combined = decodeBase64(encodedValue);
  if (combined.byteLength < 29) throw new Error("Encrypted AQUILA credential is malformed.");
  const iv = combined.slice(0, 12);
  const ciphertext = combined.slice(12);
  const key = await importAquilaKey(encodedKey, ["decrypt"]);
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
  return new TextDecoder().decode(plaintext);
}

async function aquilaCredentials(env) {
  const [apiKey, apiSecret] = await Promise.all([
    decryptCredential(env.AQUILA_ENCRYPTED_API_KEY, env.AQUILA_CREDENTIALS_KEY),
    decryptCredential(env.AQUILA_ENCRYPTED_API_SECRET, env.AQUILA_CREDENTIALS_KEY)
  ]);
  return { apiKey, apiSecret };
}

async function encryptToken(token, encodedKey) {
  const key = await importAquilaKey(encodedKey, ["encrypt"]);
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

async function decryptToken(encodedToken, encodedKey) {
  const combined = decodeBase64(encodedToken);
  if (combined.byteLength < 29) throw new Error("Stored session token is malformed.");
  const iv = combined.slice(0, 12);
  const ciphertext = combined.slice(12);
  const key = await importAquilaKey(encodedKey, ["decrypt"]);
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
  return new TextDecoder().decode(plaintext);
}

function dashboardAuth(request, env) {
  const expectedPassword = env.AQUILA_DASHBOARD_PASSWORD;
  if (!expectedPassword) {
    return new Response("Dashboard password is not configured.", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }
    });
  }
  const authorization = request.headers.get("Authorization") || "";
  const expected = "Basic " + btoa("aquila:" + expectedPassword);
  if (authorization !== expected) {
    return new Response("Authentication required.", {
      status: 401,
      headers: {
        "www-authenticate": 'Basic realm="AQUILA Portfolio", charset="UTF-8"',
        "cache-control": "no-store",
        "content-type": "text/plain; charset=utf-8"
      }
    });
  }
  return null;
}

async function getStoredAccessToken(env) {
  const row = await env.KITE_DB.prepare(
    "SELECT encrypted_access_token, expires_at FROM kite_sessions WHERE id = 1"
  ).first();
  if (!row?.encrypted_access_token) throw new Error("No Zerodha session is stored. Please reconnect.");
  if (!row.expires_at || new Date(row.expires_at).getTime() <= Date.now()) {
    throw new Error("Zerodha session has expired. Please reconnect.");
  }
  return decryptToken(row.encrypted_access_token, env.AQUILA_CREDENTIALS_KEY);
}

async function getPortfolioHoldings(env) {
  const credentials = await aquilaCredentials(env);
  const accessToken = await getStoredAccessToken(env);
  const response = await fetch("https://api.kite.trade/portfolio/holdings", {
    method: "GET",
    headers: {
      "X-Kite-Version": "3",
      "Authorization": "token " + credentials.apiKey + ":" + accessToken
    },
    signal: AbortSignal.timeout(15000)
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.status !== "success" || !Array.isArray(payload?.data)) {
    if (response.status === 403 || payload?.error_type === "TokenException") {
      throw new Error("Zerodha session is invalid or expired. Please reconnect.");
    }
    throw new Error("Unable to fetch holdings from Zerodha. Please retry.");
  }

  const holdings = payload.data.map((item) => {
    const quantity = Number(item.quantity || 0);
    const averagePrice = Number(item.average_price || 0);
    const lastPrice = Number(item.last_price || 0);
    const investedValue = quantity * averagePrice;
    const currentValue = quantity * lastPrice;
    return {
      tradingsymbol: item.tradingsymbol,
      exchange: item.exchange,
      quantity,
      averagePrice,
      lastPrice,
      investedValue,
      currentValue,
      pnl: Number.isFinite(Number(item.pnl)) ? Number(item.pnl) : currentValue - investedValue,
      dayChange: Number(item.day_change || 0),
      dayChangePercentage: Number(item.day_change_percentage || 0)
    };
  });

  const totals = holdings.reduce((acc, item) => {
    acc.investedValue += item.investedValue;
    acc.currentValue += item.currentValue;
    acc.pnl += item.pnl;
    return acc;
  }, { investedValue: 0, currentValue: 0, pnl: 0 });

  return {
    holdings,
    totals,
    holdingsCount: holdings.length,
    fetchedAt: new Date().toISOString()
  };
}

function portfolioDashboardHtml() {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AQUILA Portfolio</title><style>
:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#f5f7fb;color:#172033;font:15px system-ui,-apple-system,sans-serif}
main{max-width:1120px;margin:36px auto;padding:0 20px}.top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
h1{margin:0;font-size:28px}.muted{color:#64748b}.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:24px 0}
.card,section{background:white;border:1px solid #e2e8f0;border-radius:14px;padding:20px}.label{color:#64748b;font-size:13px}.value{font-size:25px;font-weight:700;margin-top:8px}
button{background:#172033;color:white;border:0;border-radius:9px;padding:11px 16px;font-weight:600;cursor:pointer}button:disabled{opacity:.6}
section{padding:0;overflow:hidden}section h2{font-size:18px;margin:0;padding:18px 20px;border-bottom:1px solid #e2e8f0}
table{width:100%;border-collapse:collapse;white-space:nowrap}th,td{text-align:right;padding:13px 16px;border-bottom:1px solid #eef2f7}th:first-child,td:first-child{text-align:left}th{font-size:12px;color:#64748b;background:#fafbfc}
.positive{color:#07804b}.negative{color:#c0392b}.status{padding:14px 20px;color:#64748b}
.tablewrap{overflow-x:auto}.small{font-size:12px;color:#64748b;margin:16px 2px}
@media(max-width:700px){.cards{grid-template-columns:1fr}.value{font-size:22px}main{margin:22px auto}}
</style></head><body><main>
<div class="top"><div><h1>AQUILA Portfolio</h1><div class="muted">Read-only Zerodha holdings</div></div><button id="refresh">Refresh holdings</button></div>
<div class="cards">
<div class="card"><div class="label">Current value</div><div class="value" id="current">—</div></div>
<div class="card"><div class="label">Invested value</div><div class="value" id="invested">—</div></div>
<div class="card"><div class="label">Total P&amp;L</div><div class="value" id="pnl">—</div><div class="label" id="count"></div></div>
</div>
<section><h2>Equity holdings</h2><div class="status" id="status">Loading holdings…</div><div class="tablewrap"><table><thead><tr><th>Instrument</th><th>Qty</th><th>Avg. price</th><th>Last price</th><th>Current value</th><th>P&amp;L</th></tr></thead><tbody id="rows"></tbody></table></div></section>
<div class="small" id="updated">Values are based on Zerodha's latest holdings response. No trading actions are available.</div>
</main><script>
const money = n => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(n||0);
const fmt = n => new Intl.NumberFormat('en-IN',{maximumFractionDigits:2}).format(n||0);
async function load(){
 const button=document.getElementById('refresh'), status=document.getElementById('status');
 button.disabled=true;status.textContent='Fetching holdings from Zerodha…';
 try{
  const response=await fetch('/api/portfolio/holdings',{cache:'no-store'});
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||'Unable to load portfolio.');
  document.getElementById('current').textContent=money(data.totals.currentValue);
  document.getElementById('invested').textContent=money(data.totals.investedValue);
  const pnl=document.getElementById('pnl');pnl.textContent=money(data.totals.pnl);
  pnl.className='value '+(data.totals.pnl>=0?'positive':'negative');
  document.getElementById('count').textContent=data.holdingsCount+' holdings';
  document.getElementById('rows').innerHTML=data.holdings.map(h=>'<tr>'+
   '<td><strong>'+String(h.tradingsymbol).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</strong><div class="label">'+h.exchange+'</div></td>'+
   '<td>'+fmt(h.quantity)+'</td><td>'+money(h.averagePrice)+'</td><td>'+money(h.lastPrice)+'</td><td>'+money(h.currentValue)+'</td>'+
   '<td class="'+(h.pnl>=0?'positive':'negative')+'">'+money(h.pnl)+'</td></tr>').join('');
  status.textContent=data.holdingsCount?'Showing '+data.holdingsCount+' holdings.':'No equity holdings found.';
  document.getElementById('updated').textContent='Last refreshed: '+new Date(data.fetchedAt).toLocaleString('en-IN')+'. Values are based on Zerodha holdings data. Read-only utility.';
 }catch(error){status.textContent=error.message;document.getElementById('rows').innerHTML='';}
 finally{button.disabled=false;}
}
document.getElementById('refresh').addEventListener('click',load);load();
</script></body></html>`;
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

async function exchangeRequestToken(requestToken, env, credentials) {
  const checksum = await sha256Hex(credentials.apiKey + requestToken + credentials.apiSecret);
  const body = new URLSearchParams({
    api_key: credentials.apiKey,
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
  const encryptedToken = await encryptToken(session.access_token, env.AQUILA_CREDENTIALS_KEY);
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

    if ((url.pathname === "/dashboard" || url.pathname === "/api/portfolio/holdings") && request.method === "GET") {
      const authFailure = dashboardAuth(request, env);
      if (authFailure) return authFailure;

      if (!env.KITE_DB || !env.AQUILA_CREDENTIALS_KEY || !env.AQUILA_ENCRYPTED_API_KEY || !env.AQUILA_ENCRYPTED_API_SECRET) {
        return json({ error: "AQUILA portfolio configuration is incomplete." }, 503);
      }

      if (url.pathname === "/dashboard") {
        return new Response(portfolioDashboardHtml(), {
          headers: {
            "content-type": "text/html; charset=utf-8",
            "cache-control": "no-store",
            "x-content-type-options": "nosniff",
            "content-security-policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'"
          }
        });
      }

      try {
        return json(await getPortfolioHoldings(env));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unable to load portfolio.";
        const status = message.includes("expired") || message.includes("reconnect") ? 401 : 502;
        return json({ error: message }, status);
      }
    }

    if (url.pathname === "/zerodha/login" && request.method === "GET") {
      const missing = [];
      if (!env.AQUILA_ENCRYPTED_API_KEY) missing.push("AQUILA_ENCRYPTED_API_KEY");
      if (!env.AQUILA_ENCRYPTED_API_SECRET) missing.push("AQUILA_ENCRYPTED_API_SECRET");
      if (!env.AQUILA_CREDENTIALS_KEY) missing.push("AQUILA_CREDENTIALS_KEY");
      if (!env.KITE_DB) missing.push("KITE_DB (D1 binding)");
      if (missing.length) {
        return html("Setup incomplete", "Missing Worker configuration: " + missing.join(", ") + ". Check Production secrets and D1 bindings.", 503);
      }

      try {
        const credentials = await aquilaCredentials(env);
        const state = await createLoginState(env);
        const redirectParams = new URLSearchParams({ state }).toString();
        const loginUrl = new URL("https://kite.zerodha.com/connect/login");
        loginUrl.searchParams.set("v", "3");
        loginUrl.searchParams.set("api_key", credentials.apiKey);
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

      if (!env.AQUILA_ENCRYPTED_API_KEY || !env.AQUILA_ENCRYPTED_API_SECRET || !env.AQUILA_CREDENTIALS_KEY || !env.KITE_DB) {
        return html("Setup incomplete", "AQUILA credentials, encryption or database storage are not configured. No token has been stored.", 503);
      }

      try {
        const validState = await consumeLoginState(state, env);
        if (!validState) {
          return html("Login session expired", "This login link is invalid, expired or has already been used. Start a fresh login.", 400);
        }

        const credentials = await aquilaCredentials(env);
        const session = await exchangeRequestToken(requestToken, env, credentials);
        await storeSession(session, env);
        return html("Zerodha connected", "Authentication succeeded. Your access token has been encrypted and stored. You can close this page and return to your AI Investment Analyst.");
      } catch {
        return html("Connection failed", "Unable to complete Zerodha authentication. No credential details were displayed. Please restart login.", 502);
      }
    }

    return json({ error: "Not found" }, 404);
  }
};
