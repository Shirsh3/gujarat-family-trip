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


async function kiteGet(env, path, params = {}) {
  const credentials = await aquilaCredentials(env);
  const accessToken = await getStoredAccessToken(env);
  const url = new URL("https://api.kite.trade" + path);
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) value.forEach((item) => url.searchParams.append(key, String(item)));
    else if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }
  const response = await fetch(url, {
    method: "GET",
    headers: { "X-Kite-Version": "3", "Authorization": "token " + credentials.apiKey + ":" + accessToken },
    signal: AbortSignal.timeout(15000)
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.status !== "success") {
    if (response.status === 403 || payload?.error_type === "TokenException") {
      throw new Error("Zerodha session is invalid or expired. Please reconnect.");
    }
    throw new Error("Zerodha API request failed for " + path + ".");
  }
  return payload.data;
}

const READ_ONLY_ENDPOINTS = {
  profile: () => ["/user/profile", {}],
  margins: () => ["/user/margins", {}],
  positions: () => ["/portfolio/positions", {}],
  orders: () => ["/orders", {}],
  trades: () => ["/trades", {}],
  mutualFundHoldings: () => ["/mf/holdings", {}],
  mutualFundOrders: () => ["/mf/orders", {}],
  mutualFundSips: () => ["/mf/sips", {}],
  gtt: () => ["/gtt/triggers", {}],
  auctions: () => ["/portfolio/holdings/auctions", {}]
};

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


async function getHistoricalPrices(env, symbol, exchange, days) {
  if (!/^[A-Z0-9&._-]{1,30}$/.test(symbol) || !/^(NSE|BSE)$/.test(exchange)) {
    throw new Error("Invalid instrument selection.");
  }
  const safeDays = Math.min(365, Math.max(30, Number(days) || 90));
  const instrumentResponse = await fetch("https://api.kite.trade/instruments/" + exchange, {
    headers: {
      "X-Kite-Version": "3",
      "Authorization": "token " + (await aquilaCredentials(env)).apiKey + ":" + (await getStoredAccessToken(env))
    },
    signal: AbortSignal.timeout(15000)
  });
  if (!instrumentResponse.ok) throw new Error("Unable to retrieve Zerodha instrument list.");
  const csv = await instrumentResponse.text();
  const instrumentLine = csv.split(/\r?\n/).find((line) => {
    const fields = line.split(",");
    return fields[2] === symbol && fields[11] === exchange && fields[9] === "EQ";
  });
  if (!instrumentLine) throw new Error("Historical chart is available only for listed equity instruments.");
  const instrumentToken = instrumentLine.split(",")[0];
  const to = new Date();
  const from = new Date(to.getTime() - safeDays * 86400000);
  const params = new URLSearchParams({ from: from.toISOString().slice(0,10), to: to.toISOString().slice(0,10), interval: "day" });
  const credentials = await aquilaCredentials(env);
  const accessToken = await getStoredAccessToken(env);
  const historyResponse = await fetch("https://api.kite.trade/instruments/historical/" + instrumentToken + "/day?" + params, {
    headers: { "X-Kite-Version": "3", "Authorization": "token " + credentials.apiKey + ":" + accessToken },
    signal: AbortSignal.timeout(15000)
  });
  const payload = await historyResponse.json().catch(() => null);
  if (!historyResponse.ok || payload?.status !== "success" || !Array.isArray(payload?.data?.candles)) {
    throw new Error("Unable to fetch historical prices. Check that historical data is enabled for your Zerodha API app.");
  }
  return {
    symbol, exchange, days: safeDays,
    candles: payload.data.candles.map((c) => ({ date: c[0], close: Number(c[4]) })),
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
<section style="margin-bottom:18px"><h2>Historical price chart</h2><div style="padding:18px 20px">
<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px">
<select id="chartSymbol" aria-label="Holding" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;min-width:180px"></select>
<select id="chartDays" aria-label="Chart range" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px"><option value="30">1 month</option><option value="90" selected>3 months</option><option value="180">6 months</option><option value="365">1 year</option></select>
<button id="loadChart" type="button">Load chart</button></div>
<div id="chartStatus" class="status" style="padding:8px 0">Load holdings to choose a stock.</div>
<div style="width:100%;overflow:hidden"><svg id="priceChart" viewBox="0 0 900 300" role="img" aria-label="Historical daily closing prices" style="width:100%;height:auto;display:block"></svg></div>
<div id="chartMeta" class="small"></div></div></section>
<section style="margin-bottom:18px"><h2>Account intelligence · read-only</h2><div style="padding:18px 20px">
<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
<select id="resourceSelect" aria-label="Account data" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;min-width:220px">
<option value="positions">Positions</option><option value="profile">Account profile</option><option value="margins">Funds and margins</option>
<option value="orders">Today's orders</option><option value="trades">Today's trades</option><option value="mutualFundHoldings">Mutual fund holdings</option>
<option value="mutualFundOrders">Mutual fund orders</option><option value="mutualFundSips">Mutual fund SIPs</option><option value="gtt">GTT triggers</option><option value="auctions">Holding auctions</option>
</select><button id="loadResource" type="button">Load data</button></div>
<div id="resourceStatus" class="status" style="padding:12px 0">Choose a data view and load it.</div>
<pre id="resourceOutput" style="margin:0;max-height:360px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;background:#f8fafc;border-radius:10px;padding:14px;font:12px ui-monospace,monospace"></pre>
<div class="small">This explorer only calls GET endpoints. It cannot place, modify or cancel orders or GTTs.</div></div></section>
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
  const chartSelect=document.getElementById('chartSymbol');
  const previous=chartSelect.value;
  chartSelect.innerHTML=data.holdings.map(h=>'<option value="'+encodeURIComponent(h.exchange+'|'+h.tradingsymbol)+'">'+String(h.tradingsymbol).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+' ('+h.exchange+')</option>').join('');
  if(previous && [...chartSelect.options].some(o=>o.value===previous)) chartSelect.value=previous;
  if(data.holdings.length) await loadHistory();

  document.getElementById('updated').textContent='Last refreshed: '+new Date(data.fetchedAt).toLocaleString('en-IN')+'. Values are based on Zerodha holdings data. Read-only utility.';
 }catch(error){status.textContent=error.message;document.getElementById('rows').innerHTML='';}
 finally{button.disabled=false;}
}

async function loadHistory(){
 const status=document.getElementById('chartStatus'),svg=document.getElementById('priceChart');
 const selected=document.getElementById('chartSymbol').value;
 if(!selected){status.textContent='No equity holdings available for charting.';svg.innerHTML='';return;}
 const [exchange,symbol]=selected.split('|');
 const days=document.getElementById('chartDays').value;
 status.textContent='Loading historical daily prices…';svg.innerHTML='';
 try{
  const response=await fetch('/api/portfolio/history?symbol='+encodeURIComponent(symbol)+'&exchange='+encodeURIComponent(exchange)+'&days='+days,{cache:'no-store'});
  const data=await response.json();if(!response.ok)throw new Error(data.error||'Unable to load chart.');
  const points=data.candles||[];if(points.length<2)throw new Error('Not enough historical price points to draw a chart.');
  const values=points.map(p=>p.close),min=Math.min(...values),max=Math.max(...values),pad=(max-min)*.12||1;
  const x=i=>48+i*(820/(points.length-1)),y=v=>260-((v-(min-pad))/(max-min+2*pad))*220;
  const poly=points.map((p,i)=>x(i).toFixed(1)+','+y(p.close).toFixed(1)).join(' ');
  const first=points[0],last=points[points.length-1],change=last.close-first.close,percent=first.close?change/first.close*100:0;
  svg.innerHTML='<line x1="48" y1="40" x2="48" y2="260" stroke="#cbd5e1"/><line x1="48" y1="260" x2="870" y2="260" stroke="#cbd5e1"/>'+
   '<polyline points="'+poly+'" fill="none" stroke="#2563eb" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'+
   '<text x="48" y="24" fill="#64748b" font-size="14">'+money(max)+'</text><text x="48" y="286" fill="#64748b" font-size="14">'+new Date(first.date).toLocaleDateString('en-IN')+'</text>'+
   '<text x="870" y="286" text-anchor="end" fill="#64748b" font-size="14">'+new Date(last.date).toLocaleDateString('en-IN')+'</text>';
  status.textContent=points.length+' daily closing-price points · '+days+' day range';
  document.getElementById('chartMeta').textContent='First close: '+money(first.close)+' · Latest close: '+money(last.close)+' · Price change: '+money(change)+' ('+percent.toFixed(2)+'%). This is the stock price history, not historical portfolio value or returns.';
 }catch(error){status.textContent=error.message;document.getElementById('chartMeta').textContent='';}
}
document.getElementById('loadChart').addEventListener('click',loadHistory);
document.getElementById('chartSymbol').addEventListener('change',loadHistory);
document.getElementById('chartDays').addEventListener('change',loadHistory);


async function loadResource(){
 const key=document.getElementById('resourceSelect').value;
 const status=document.getElementById('resourceStatus'),output=document.getElementById('resourceOutput');
 status.textContent='Loading '+key+' from Zerodha…';output.textContent='';
 try{
  const response=await fetch('/api/zerodha/'+encodeURIComponent(key),{cache:'no-store'});
  const data=await response.json();if(!response.ok)throw new Error(data.error||'Unable to load data.');
  output.textContent=JSON.stringify(data.data,null,2);
  status.textContent='Loaded successfully · '+new Date(data.fetchedAt).toLocaleString('en-IN');
 }catch(error){status.textContent=error.message;}
}
document.getElementById('loadResource').addEventListener('click',loadResource);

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

    if ((url.pathname === "/dashboard" || url.pathname.startsWith("/api/")) && request.method === "GET") {
      const authFailure = dashboardAuth(request, env);
      if (authFailure) return authFailure;

      if (!env.KITE_DB || !env.AQUILA_CREDENTIALS_KEY || !env.AQUILA_ENCRYPTED_API_KEY || !env.AQUILA_ENCRYPTED_API_SECRET) {
        return json({ error: "AQUILA portfolio configuration is incomplete." }, 503);
      }


      if (url.pathname.startsWith("/api/zerodha/")) {
        const key = url.pathname.slice("/api/zerodha/".length);
        const endpoint = READ_ONLY_ENDPOINTS[key];
        if (!endpoint) return json({ error: "Unknown read-only resource." }, 404);
        try {
          const [path, params] = endpoint();
          return json({ data: await kiteGet(env, path, params), fetchedAt: new Date().toISOString() });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unable to retrieve Zerodha data.";
          const status = message.includes("expired") || message.includes("reconnect") ? 401 : 502;
          return json({ error: message }, status);
        }
      }

      if (url.pathname === "/api/portfolio/history") {
        try {
          const symbol = url.searchParams.get("symbol") || "";
          const exchange = url.searchParams.get("exchange") || "NSE";
          const days = url.searchParams.get("days") || "90";
          return json(await getHistoricalPrices(env, symbol, exchange, days));
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unable to load historical prices.";
          const status = message.includes("expired") || message.includes("reconnect") ? 401 : 502;
          return json({ error: message }, status);
        }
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
