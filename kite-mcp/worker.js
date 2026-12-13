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
</style></head><body>
<aside class="app-sidebar">
<div class="brand">AQUILA</div><div class="brand-sub">INVESTMENT TERMINAL</div>
<div class="nav-label">Workspace</div>
<button class="nav-link active" data-page="overview"><span class="nav-ico">⌂</span><span class="nav-text">Overview</span></button>
<button class="nav-link" data-page="market"><span class="nav-ico">◉</span><span class="nav-text">Marketwatch</span></button>
<button class="nav-link" data-page="charts"><span class="nav-ico">⌁</span><span class="nav-text">Charts</span></button>
<div class="nav-label">Investments</div>
<button class="nav-link" data-page="portfolio"><span class="nav-ico">▤</span><span class="nav-text">Portfolio</span></button>
<button class="nav-link" data-page="activity"><span class="nav-ico">⇄</span><span class="nav-text">Orders & trades</span></button>
<button class="nav-link" data-page="funds"><span class="nav-ico">₹</span><span class="nav-text">Funds & account</span></button>
<button class="nav-link" data-page="performance"><span class="nav-ico">⌁</span><span class="nav-text">Performance</span></button>
<div class="sidebar-foot">READ-ONLY MODE<br>All trading remains in Zerodha.</div>
</aside><main>
<div class="terminal-top"><div><div class="terminal-title" id="pageTitle">Overview</div><div class="terminal-sub">Market and portfolio intelligence · Read-only connection</div></div><button id="refresh">Refresh data</button></div>
<div class="market-strip">
<div class="market-tile"><div class="label">Connection</div><strong id="connectionState">Checking…</strong></div>
<div class="market-tile"><div class="label">Holdings</div><strong id="holdingCount">—</strong></div>
<div class="market-tile"><div class="label">Portfolio value</div><strong id="overviewValue">—</strong></div>
<div class="market-tile"><div class="label">Total P&amp;L</div><strong id="overviewPnl">—</strong></div>
</div><h1>${title}</h1><p>${message}</p></main></body></html>`, {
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

async function callAquilaText(env, instructions, input, maxTokens=700) {
  if(!env.OPENAI_API_KEY||typeof env.OPENAI_API_KEY.get!=="function")throw new Error("OpenAI Secret Store binding OPENAI_API_KEY is missing from this Worker.");
  let apiKey;
  try{apiKey=await env.OPENAI_API_KEY.get();}catch(error){console.error("AQUILA OpenAI Secret Store read failed:",error?.message||"unknown error");throw new Error("Could not read OPENAI_API_KEY from Cloudflare Secret Store. Verify the Worker binding and secret access.");}
  if(!apiKey)throw new Error("OPENAI_API_KEY was returned empty by Cloudflare Secret Store. Check the secret name and value.");
  const response=await fetch("https://api.openai.com/v1/responses",{
    method:"POST",headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json"},
    body:JSON.stringify({model:"gpt-4o-mini",instructions,input,max_output_tokens:maxTokens}),
    signal:AbortSignal.timeout(30000)
  });
  const payload=await response.json().catch(()=>null);
  if(!response.ok){
    const detail=String(payload?.error?.message||"No error details returned by OpenAI.").replace(/[\r\n]+/g," ").slice(0,260);
    console.error("AQUILA OpenAI request failed:",response.status,detail);
    if(response.status===429)throw new Error("OpenAI rate limit or quota reached (429): "+detail);
    if(response.status===401)throw new Error("OpenAI rejected the configured API key (401). Verify the shared Secret Store key.");
    throw new Error("OpenAI API request failed ("+response.status+"): "+detail);
  }
  const output=(payload?.output||[]).flatMap(item=>item.content||[]).filter(item=>item.type==="output_text").map(item=>item.text).join("\n").trim();
  if(!output)throw new Error("OpenAI returned no output text. Response status was successful but output was empty.");
  return output;
}
async function summarizeAquilaChat(env, body) {
  const messages=Array.isArray(body?.messages)?body.messages.slice(-24):[];
  if(!messages.length)throw new Error("There is no conversation to summarize.");
  const transcript=messages.map(m=>(m.role==="assistant"?"Assistant":"User")+": "+scrubPersonalData(String(m.content||"").slice(0,3000))).join("\n");
  const instructions="Create a compact memory summary for an ongoing investment-assistant conversation. Preserve the user's goals, preferences, constraints, important facts, unresolved questions and conclusions. Distinguish user-provided facts from assumptions. Do not invent financial data or give advice. Output plain text, ideally under 220 words, so it can be supplied as context in the next chat turns.";
  const summary=await callAquilaText(env,instructions,transcript,350);
  return {summary,createdAt:new Date().toISOString()};
}
async function ensureAquilaChatTable(env) {
 await env.KITE_DB.prepare(`CREATE TABLE IF NOT EXISTS aquila_ai_chat (id INTEGER PRIMARY KEY CHECK(id=1),summary TEXT NOT NULL DEFAULT '',messages_json TEXT NOT NULL DEFAULT '[]',exchange_count INTEGER NOT NULL DEFAULT 0,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`).run();
}
async function getAquilaChat(env) {
 await ensureAquilaChatTable(env);const row=await env.KITE_DB.prepare("SELECT summary,messages_json,exchange_count,updated_at FROM aquila_ai_chat WHERE id=1").first();
 if(!row)return {summary:"",messages:[],exchangeCount:0,updatedAt:null};
 let messages=[];try{messages=JSON.parse(row.messages_json||"[]");}catch{}
 return {summary:String(row.summary||""),messages:Array.isArray(messages)?messages.slice(-24):[],exchangeCount:Number(row.exchange_count)||0,updatedAt:row.updated_at||null};
}
async function saveAquilaChat(env,chat) {
 await ensureAquilaChatTable(env);const messages=Array.isArray(chat.messages)?chat.messages.slice(-24):[];
 await env.KITE_DB.prepare(`INSERT INTO aquila_ai_chat(id,summary,messages_json,exchange_count,updated_at) VALUES(1,?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET summary=excluded.summary,messages_json=excluded.messages_json,exchange_count=excluded.exchange_count,updated_at=CURRENT_TIMESTAMP`).bind(String(chat.summary||"").slice(0,5000),JSON.stringify(messages),Math.max(0,Number(chat.exchangeCount)||0)).run();
 return getAquilaChat(env);
}
async function summarizeAquilaMessages(env,messages) {
 const transcript=messages.map(m=>(m.role==="assistant"?"Assistant":"User")+": "+scrubPersonalData(String(m.content||"").slice(0,3000))).join("\n");
 return callAquilaText(env,"Create a compact memory summary for an ongoing investment-assistant conversation. Preserve goals, preferences, constraints, important facts, unresolved questions and conclusions. Distinguish user-provided facts from assumptions. Do not invent financial data. Output plain text under 220 words.",transcript,350);
}
function scrubPersonalData(value) {
 return String(value||"")
  .replace(/[A-Z]{5}[0-9]{4}[A-Z]/gi,"[REDACTED PAN]")
  .replace(/\b(?:\d[ -]*?){12}\b/g,"[REDACTED ID]")
  .replace(/\b\d{10}\b/g,"[REDACTED PHONE]")
  .replace(/\b(?:\+91[ -]?)?[6-9]\d{9}\b/g,"[REDACTED PHONE]")
  .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,"[REDACTED EMAIL]")
  .replace(/\b[a-z0-9._-]+@[a-z0-9.-]+\b/gi,"[REDACTED UPI]")
  .replace(/\b(?:account|acct|client|customer|demat|folio|ifsc|micr|aadhaar|aadhar|mobile|phone|email|address|dob|date of birth|pan)\s*(?:number|no\.?|id)?\s*[:#-]?\s*[A-Z0-9\/-]{4,}\b/gi,"[REDACTED PERSONAL FIELD]")
  .replace(/\b\d{9,18}\b/g,"[REDACTED NUMBER]");
}
async function askAquilaAI(env, body) {
 const question=String(body?.question||"").trim();if(!question||question.length>1200)throw new Error("Enter a question of up to 1,200 characters.");
 const live=await getPortfolioHoldings(env);
 const portfolio={mode:"LIVE — fetched from the authenticated Zerodha account",holdings:live.holdings.map(h=>({symbol:h.tradingsymbol,exchange:h.exchange,quantity:h.quantity,averagePrice:h.averagePrice,lastPrice:h.lastPrice,currentValue:h.currentValue,pnl:h.pnl})),totals:live.totals};
 const chat=await getAquilaChat(env),history=chat.messages.slice(-12);
 const instructions=["You are AQUILA AI Analyst, an educational, read-only investment research assistant.","Use supplied live portfolio context and conversation memory. Treat prior conversation as context, not verified financial data unless confirmed by current portfolio.","Use only supplied portfolio context for account-specific facts. Distinguish live data from missing metrics.","Explain holdings, allocation, concentration, gains/losses, risks and investing concepts. Do not invent sectors, prices, fundamentals, news, forecasts or missing metrics.","Never place or claim to execute orders. Do not guarantee returns or give categorical buy/sell instructions; present balanced considerations and risks.","For personalized investment recommendations or decision guidance, explicitly say: I'm not a financial advisor.","Personal identifiers have been removed from user text. Never ask for or infer personal identifiers. Do not expose credentials, tokens or account identifiers. Keep responses clear and practical."].join("\n");
 const input=["PORTFOLIO CONTEXT:\n"+JSON.stringify(portfolio),chat.summary?"CONVERSATION MEMORY SUMMARY:\n"+scrubPersonalData(chat.summary):"",history.length?"RECENT CONVERSATION:\n"+history.map(m=>(m.role==="assistant"?"Assistant":"User")+": "+scrubPersonalData(String(m.content||"").slice(0,2500))).join("\n"):"","LATEST USER QUESTION:\n"+scrubPersonalData(question)].filter(Boolean).join("\n\n");
 const answer=await callAquilaText(env,instructions,input,900);
 chat.messages.push({role:"user",content:question,at:new Date().toISOString()},{role:"assistant",content:answer,at:new Date().toISOString()});chat.messages=chat.messages.slice(-24);chat.exchangeCount+=1;let memoryUpdated=false;
 if(chat.exchangeCount%10===0&&chat.messages.length>4){try{chat.summary=await summarizeAquilaMessages(env,chat.messages.slice(0,-4));chat.messages=chat.messages.slice(-4);memoryUpdated=true;}catch(error){console.warn("AQUILA memory summary failed:",error);}}
 const saved=await saveAquilaChat(env,chat);return {answer,mode:"live",fetchedAt:new Date().toISOString(),chat:saved,memoryUpdated};
}
async function ensureDefaultWatchlist(env) {
  let row=await env.KITE_DB.prepare("SELECT id FROM aquila_watchlists ORDER BY id LIMIT 1").first();
  if(!row){await env.KITE_DB.prepare("INSERT INTO aquila_watchlists(name) VALUES ('My Watchlist')").run();row=await env.KITE_DB.prepare("SELECT id FROM aquila_watchlists ORDER BY id LIMIT 1").first();}
  return row.id;
}
async function searchInstruments(env, query, exchange="NSE") {
  const q=String(query||"").trim().toUpperCase();
  if(q.length<2||q.length>30)throw new Error("Enter at least 2 characters to search.");
  if(!["NSE","BSE","NFO","MCX","CDS","BFO"].includes(exchange))throw new Error("Unsupported exchange.");
  const credentials=await aquilaCredentials(env),token=await getStoredAccessToken(env);
  const response=await fetch("https://api.kite.trade/instruments/"+exchange,{headers:{"X-Kite-Version":"3","Authorization":"token "+credentials.apiKey+":"+token},signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error("Unable to retrieve instrument list from Zerodha.");
  const csv=await response.text(),lines=csv.split(/\r?\n/),results=[];
  for(let i=1;i<lines.length&&results.length<30;i++){
    const fields=lines[i].split(",");
    if(!fields[0]||!fields[2])continue;
    const symbol=fields[2].replace(/^"|"$/g,""),name=(fields[3]||"").replace(/^"|"$/g,"");
    if(symbol.includes(q)||name.toUpperCase().includes(q)){
      results.push({instrumentToken:fields[0],tradingsymbol:symbol,name,exchange:fields[11]||exchange,segment:fields[9]||"",instrumentType:fields[10]||""});
    }
  }
  return results;
}
async function getWatchlist(env) {
  const id=await ensureDefaultWatchlist(env);
  const result=await env.KITE_DB.prepare("SELECT id, exchange, tradingsymbol, instrument_token FROM aquila_watchlist_items WHERE watchlist_id=? ORDER BY id").bind(id).all();
  const items=result.results||[];
  if(!items.length)return {watchlistId:id,name:"My Watchlist",items:[],fetchedAt:new Date().toISOString()};
  const keys=items.map(x=>x.exchange+":"+x.tradingsymbol);
  const quotes=await kiteGet(env,"/quote", {i:keys});
  return {watchlistId:id,name:"My Watchlist",items:items.map(x=>({id:x.id,exchange:x.exchange,tradingsymbol:x.tradingsymbol,instrumentToken:x.instrument_token,quote:quotes?.[x.exchange+":"+x.tradingsymbol]||null})),fetchedAt:new Date().toISOString()};
}
async function addWatchlistItem(env, body) {
  const exchange=String(body.exchange||"").toUpperCase(),symbol=String(body.tradingsymbol||"").toUpperCase(),instrumentToken=String(body.instrument_token||"");
  if(!/^(NSE|BSE|NFO|MCX|CDS|BFO)$/.test(exchange)||!/^[A-Z0-9&._-]{1,30}$/.test(symbol)||!/^\d{1,12}$/.test(instrumentToken))throw new Error("Invalid instrument selection.");
  const id=await ensureDefaultWatchlist(env);
  await env.KITE_DB.prepare("INSERT OR IGNORE INTO aquila_watchlist_items(watchlist_id,exchange,tradingsymbol,instrument_token) VALUES(?,?,?,?)").bind(id,exchange,symbol,instrumentToken).run();
  return getWatchlist(env);
}
async function removeWatchlistItem(env, id) {
  if(!/^\d+$/.test(String(id)))throw new Error("Invalid watchlist item.");
  await env.KITE_DB.prepare("DELETE FROM aquila_watchlist_items WHERE id=?").bind(Number(id)).run();
  return getWatchlist(env);
}

function indiaDateKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}
async function savePortfolioSnapshot(env) {
  const portfolio = await getPortfolioHoldings(env);
  const snapshotDate = indiaDateKey();
  await env.KITE_DB.prepare(
    "INSERT INTO aquila_portfolio_snapshots (snapshot_date, invested_value, current_value, pnl, holdings_count, created_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(snapshot_date) DO UPDATE SET invested_value = excluded.invested_value, current_value = excluded.current_value, pnl = excluded.pnl, holdings_count = excluded.holdings_count, created_at = CURRENT_TIMESTAMP"
  ).bind(snapshotDate, portfolio.totals.investedValue, portfolio.totals.currentValue, portfolio.totals.pnl, portfolio.holdingsCount).run();
  return { snapshotDate, ...portfolio.totals, holdingsCount: portfolio.holdingsCount };
}
async function getPortfolioSnapshots(env) {
  const result = await env.KITE_DB.prepare(
    "SELECT snapshot_date, invested_value, current_value, pnl, holdings_count FROM aquila_portfolio_snapshots ORDER BY snapshot_date ASC LIMIT 730"
  ).all();
  return { snapshots: result.results || [], fetchedAt: new Date().toISOString() };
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
      instrumentToken: item.instrument_token || null,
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


async function getHistoricalPrices(env, instrumentToken, symbol, exchange, days, interval = "day", fromValue = "", toValue = "") {
  if (!/^\d{1,12}$/.test(String(instrumentToken)) || !/^[A-Z0-9&._-]{1,30}$/.test(symbol) || !/^[A-Z]{2,5}$/.test(exchange)) {
    throw new Error("This holding does not have a valid historical-data instrument token. Try an NSE/BSE equity holding.");
  }
  const allowedIntervals = new Set(["minute", "3minute", "5minute", "10minute", "15minute", "30minute", "60minute", "day"]);
  if (!allowedIntervals.has(interval)) throw new Error("Unsupported chart interval.");
  const maxDays = interval === "day" ? 3650 : 90;
  const validDateTime = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2}:\d{2})?$/.test(value)) return false;
    const parsed = new Date(value.replace(" ", "T") + "Z");
    return Number.isFinite(parsed.getTime());
  };
  let from, to;
  if (fromValue || toValue) {
    if (!fromValue || !toValue || !validDateTime(fromValue) || !validDateTime(toValue)) throw new Error("Choose a valid start and end date/time.");
    from = new Date(fromValue.replace(" ", "T") + "Z");
    to = new Date(toValue.replace(" ", "T") + "Z");
    if (from >= to) throw new Error("Start date/time must be earlier than end date/time.");
    if ((to - from) > maxDays * 86400000) throw new Error("Selected range exceeds the maximum of " + maxDays + " days for this interval.");
  } else {
    const safeDays = Math.min(maxDays, Math.max(1, Number(days) || 90));
    to = new Date(); from = new Date(to.getTime() - safeDays * 86400000);
  }
  const formatKiteDate = (date) => date.toISOString().slice(0,19).replace("T"," ");
  const params = { from: formatKiteDate(from), to: formatKiteDate(to), interval };
  const payload = await kiteGet(env, "/instruments/historical/" + instrumentToken + "/" + interval, params);
  if (!Array.isArray(payload?.candles)) throw new Error("Zerodha returned no historical candle data for this holding.");
  return {
    symbol, exchange, interval, from: params.from, to: params.to,
    candles: payload.candles.map((c) => ({ date: c[0], open: Number(c[1]), high: Number(c[2]), low: Number(c[3]), close: Number(c[4]), volume: Number(c[5] || 0) })),
    fetchedAt: new Date().toISOString()
  };
}

function portfolioDashboardHtml() {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AQUILA · Investment Intelligence</title><script src="https://cdn.jsdelivr.net/npm/d3@7"></script><style>
:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#f5f7fb;color:#172033;font:15px system-ui,-apple-system,sans-serif}
main{max-width:1120px;margin:36px auto;padding:0 20px}.top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
h1{margin:0;font-size:28px}.muted{color:#64748b}.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:24px 0}
.card,section{background:white;border:1px solid #e2e8f0;border-radius:14px;padding:20px}.label{color:#64748b;font-size:13px}.value{font-size:25px;font-weight:700;margin-top:8px}
button{background:#172033;color:white;border:0;border-radius:9px;padding:11px 16px;font-weight:600;cursor:pointer}button:disabled{opacity:.6}
section{padding:0;overflow:hidden}section h2{font-size:18px;margin:0;padding:18px 20px;border-bottom:1px solid #e2e8f0}
table{width:100%;border-collapse:collapse;white-space:nowrap}th,td{text-align:right;padding:13px 16px;border-bottom:1px solid #eef2f7}th:first-child,td:first-child{text-align:left}th{font-size:12px;color:#64748b;background:#fafbfc}
.positive{color:#07804b}.negative{color:#c0392b}.status{padding:14px 20px;color:#64748b}
.tablewrap{overflow-x:auto}.small{font-size:12px;color:#64748b;margin:16px 2px}
.chart-interval-select{min-width:142px;font-weight:650;color:#172033;background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:9px 30px 9px 11px;box-shadow:0 1px 2px rgba(15,23,42,.04)}.chart-interval-select:focus{outline:3px solid rgba(37,99,235,.16);border-color:#2563eb}.chart-interval-select optgroup{font-weight:700;color:#64748b}
.chartbox{padding:16px 20px;min-height:280px}.chartbox svg{width:100%;height:auto;display:block;overflow:visible}
.chart-zoom-controls{display:flex;align-items:center;gap:7px;padding:8px 20px 0}.chart-zoom-controls button{min-width:36px;height:32px;padding:0 10px;border:1px solid #d8e0ea;border-radius:7px;background:#fff;color:#172033;font-weight:700;cursor:pointer}.chart-zoom-controls button:hover{background:#f1f5f9;border-color:#94a3b8}.zoom-hint{font-size:11px;color:#64748b;margin-left:5px}#priceChart{touch-action:pan-y;cursor:crosshair}
.indicator-selector{margin:0 0 16px;padding:18px 20px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;box-shadow:0 4px 18px rgba(15,23,42,.035)}
.indicator-config{padding:14px 16px 16px;margin-bottom:18px;border:1px solid #e7edf5;border-radius:12px;background:linear-gradient(180deg,#fbfdff,#f7f9fc)}
.config-heading{font-size:13px;font-weight:700;color:#334155;letter-spacing:.02em;margin-bottom:12px}
.config-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px 14px}
.config-grid label{display:flex;flex-direction:column;gap:6px;font-size:12px;font-weight:600;color:#64748b}
.config-grid input{width:100%;min-width:0;padding:9px 10px;border:1px solid #d8e0ea;border-radius:8px;background:#fff;color:#172033;font:600 14px system-ui;outline:none}
.config-grid input:focus{border-color:#3b82f6;box-shadow:0 0 0 3px rgba(59,130,246,.12)}
.config-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px}
.config-actions .secondary{background:#e9eef5;color:#334155}
#configStatus{font-size:12px;color:#64748b}
.indicator-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}.aquila-unified-chart{overflow:hidden;border:1px solid #e5eaf1;border-radius:12px;background:#fff}
.unified-indicator-panel{border-top:1px solid #e8edf4;margin:0;padding:12px 16px 8px;background:#fff}
.unified-indicator-panel .label{font-size:11px;font-weight:700;color:#64748b;margin-bottom:5px}
.unified-indicator-panel svg{display:block;width:100%;height:auto;max-height:560px}

.preset-config{margin:0 0 14px;padding:14px 16px;border:1px solid #e5eaf1;border-radius:12px;background:#fbfcfe}
.preset-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px}
.preset-row{display:flex;align-items:center;gap:9px;padding:7px 9px;border:1px solid #e7edf4;border-radius:8px;background:#fff;font-size:12px;color:#344054}
.preset-row span{flex:1;min-width:0;font-weight:600}
.preset-row input[type=checkbox]{accent-color:#2563eb}
.preset-row input[type=color]{width:34px;height:28px;padding:2px;border:1px solid #d8e0ea;border-radius:6px;background:white;cursor:pointer}
.manual-heading{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#64748b;margin:16px 0 8px}
.preset-help{font-size:11px;color:#64748b;margin-top:9px}

.indicator-grid label{display:flex;align-items:center;gap:10px;min-height:48px;padding:10px 13px;border:1px solid #e5eaf1;border-radius:10px;background:#fbfcfe;font-size:13px;font-weight:600;color:#344054;cursor:pointer;transition:border-color .15s,background .15s,box-shadow .15s}
.indicator-grid label:hover{border-color:#b8c8dc;background:#f5f8fc}
.indicator-grid label:has(input:checked){border-color:#b7cdf4;background:#f2f6ff;box-shadow:inset 0 0 0 1px rgba(37,99,235,.08)}
.indicator-grid input{width:17px;height:17px;flex:0 0 auto;accent-color:#2563eb;cursor:pointer}
.chart-legend{padding:12px 16px 14px;border-top:1px solid #edf1f6;background:#fbfcfe}
.legend-item{padding:5px 9px;border:1px solid #e8edf4;border-radius:20px;background:#fff}
.legend-item i{height:3px;width:19px}
.indicator-panel{border:1px solid #e5eaf1;border-radius:12px;padding:12px 14px;margin:12px 0;background:#fff}
.indicator-panel h4{font-size:13px;color:#334155;margin:0 0 7px}
@media(max-width:640px){.indicator-selector{padding:12px}.config-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
.indicator-selector>div[style*='font-weight:600']{font-size:12px!important;text-transform:uppercase;letter-spacing:.08em;color:#64748b;margin:16px 0 8px!important}
.indicator-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:8px 14px;font-size:13px;color:#334155}
.indicator-grid label{display:flex;align-items:center;gap:9px;padding:9px 11px;border:1px solid #edf1f6;border-radius:9px;background:#fbfcfe;transition:border-color .15s,background .15s;cursor:pointer}.indicator-grid label:hover{border-color:#93c5fd;background:#f5f9ff}.indicator-grid input{accent-color:#2563eb;width:16px;height:16px}.chart-legend{display:flex;flex-wrap:wrap;gap:9px 16px;padding:0 20px 16px;color:#475569;font-size:12px}.legend-item,.panel-legend span{display:inline-flex;align-items:center;gap:7px}.legend-item i,.panel-legend i{display:inline-block;width:17px;height:3px;border-radius:4px}.panel-legend{display:flex;gap:14px;margin:0 0 4px;font-size:11px;color:#64748b}
.indicator-panel{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px 18px;margin:10px 0;box-shadow:0 2px 10px rgba(15,23,42,.025)}
.indicator-panel h4{margin:0 0 7px;font-size:13px;color:#172033;font-weight:700}
.indicator-panel svg{width:100%;height:auto;display:block}

.chartgrid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:18px 0}
select{padding:10px;border:1px solid #cbd5e1;border-radius:8px;background:white;color:#172033}
.metricgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;padding:18px 20px}
.metric{background:#f8fafc;border-radius:10px;padding:14px}.metric strong{display:block;font-size:20px;margin-top:6px}
.datatable{width:100%;border-collapse:collapse}.datatable td,.datatable th{text-align:left;padding:10px 12px;border-bottom:1px solid #eef2f7;white-space:normal}
@media(max-width:760px){.chartgrid{grid-template-columns:1fr}.metricgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}

.app-sidebar{position:fixed;inset:0 auto 0 0;width:236px;background:#111827;color:#e5e7eb;padding:22px 14px;z-index:20;display:flex;flex-direction:column}
.brand{font-size:23px;font-weight:800;letter-spacing:1.8px;padding:4px 12px 2px;color:#fff}
.brand-sub{font-size:11px;color:#9ca3af;padding:0 12px 25px;letter-spacing:.8px}
.nav-label{font-size:10px;text-transform:uppercase;letter-spacing:1.4px;color:#64748b;padding:16px 12px 7px}
.nav-link{border:0;background:transparent;color:#cbd5e1;text-align:left;width:100%;padding:11px 12px;border-radius:8px;display:flex;align-items:center;gap:10px;font-size:14px;font-weight:550}
.nav-link:hover,.nav-link.active{background:#263449;color:white}
.sidebar-foot{margin-top:auto;padding:12px;color:#94a3b8;font-size:11px;line-height:1.6}
body{padding-left:236px}
main{max-width:1440px;margin:26px auto;padding:0 26px}
.terminal-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:22px;gap:12px;flex-wrap:wrap}
.terminal-title{font-size:25px;font-weight:750}.terminal-sub{font-size:12px;color:#64748b;margin-top:3px}
.market-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:18px}
.market-tile{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:13px 15px}
.market-tile .label{font-size:11px;text-transform:uppercase;letter-spacing:.5px}.market-tile strong{display:block;font-size:17px;margin-top:5px}
.page-section{display:none}.page-section.active{display:block}
.ai-shell{padding:22px 24px;max-width:1000px;margin:0 auto}.ai-intro{color:#64748b;font-size:13px;line-height:1.65;margin:0 0 18px;max-width:760px}
.ai-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}.ai-model{display:inline-flex;align-items:center;gap:8px;color:#334155;font-size:12px;font-weight:650}.ai-model:before{content:"";width:8px;height:8px;border-radius:50%;background:#10a37f;box-shadow:0 0 0 3px #d1fae5}.ai-new-chat{background:#fff!important;color:#475569!important;border:1px solid #e2e8f0!important;padding:8px 12px!important;font-size:12px}
.ai-thread{display:flex;flex-direction:column;gap:25px;min-height:340px;max-height:640px;overflow:auto;padding:26px 24px;background:#fff;border:1px solid #e7ebf0;border-radius:16px;scroll-behavior:smooth}
.ai-message-row{display:flex;align-items:flex-start;gap:13px;width:100%;animation:aiFadeIn .28s ease-out}.ai-message-row.user{justify-content:flex-end}.ai-avatar{flex:0 0 30px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:14px;font-weight:750;background:#e8f5f1;color:#087f5b}.ai-message-row.user .ai-avatar{order:2;background:#e8eefc;color:#31558e}
.ai-message{max-width:min(88%,780px);padding:2px 0;line-height:1.78;white-space:normal;overflow-wrap:anywhere;color:#273449;font-size:14px}.ai-message.user{background:#f1f5f9;border-radius:18px;padding:11px 16px;color:#1e293b;max-width:78%;white-space:pre-wrap}.ai-message.assistant{align-self:flex-start;background:transparent;border:0;color:#273449}
.ai-message.assistant p{margin:0 0 13px}.ai-message.assistant p:last-child{margin-bottom:0}.ai-message.assistant strong{font-weight:750;color:#172033}.ai-message.assistant ul,.ai-message.assistant ol{padding-left:23px;margin:9px 0 15px}.ai-message.assistant li{margin:6px 0;padding-left:3px}.ai-message.assistant h3{font-size:15px;margin:19px 0 8px;color:#172033;font-weight:750}.ai-message.assistant h3:first-child{margin-top:0}.ai-message.assistant code{font-family:ui-monospace,monospace;background:#f1f5f9;padding:2px 5px;border-radius:5px;font-size:12px}.ai-message.assistant pre{background:#111827;color:#e5e7eb;border-radius:10px;padding:14px 16px;overflow:auto;margin:12px 0;font:12px/1.65 ui-monospace,monospace}.ai-message.assistant pre code{background:transparent;color:inherit;padding:0}.ai-message.assistant blockquote{border-left:3px solid #cbd5e1;padding:3px 0 3px 13px;margin:12px 0;color:#64748b}.ai-message.assistant a{color:#087f5b;text-decoration:underline}.ai-cursor{display:inline-block;width:7px;height:16px;margin-left:3px;vertical-align:-3px;background:#10a37f;border-radius:2px;animation:aiBlink .9s steps(2,start) infinite}
.ai-message-actions{display:flex;gap:8px;margin-top:12px}.ai-message-actions button{background:transparent!important;color:#64748b!important;padding:5px 8px!important;font-size:11px;border:1px solid #e8edf3!important;border-radius:8px!important}.ai-message-actions button:hover{background:#f8fafc!important;color:#334155!important}.ai-thinking{display:flex;align-items:center;gap:8px;padding:8px 0;color:#64748b;font-size:12px}.ai-thinking-dots{display:flex;gap:4px}.ai-thinking i{width:6px;height:6px;border-radius:50%;background:#10a37f;animation:aiPulse 1s infinite ease-in-out}.ai-thinking i:nth-child(2){animation-delay:.15s}.ai-thinking i:nth-child(3){animation-delay:.3s}
.ai-suggestions{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 4px}.ai-suggestions button{background:#fff!important;color:#475569!important;border:1px solid #e2e8f0!important;border-radius:20px!important;padding:8px 12px!important;font-size:12px!important;font-weight:550}.ai-suggestions button:hover{background:#f8fafc!important;border-color:#cbd5e1!important}
.ai-composer-wrap{position:sticky;bottom:0;background:linear-gradient(180deg,rgba(255,255,255,0),#fff 18%);padding:18px 0 4px}.ai-compose{display:flex;gap:10px;margin-top:0;align-items:flex-end;padding:9px 10px 9px 14px;border:1px solid #cbd5e1;border-radius:16px;background:#fff;box-shadow:0 5px 22px rgba(15,23,42,.06);transition:border-color .15s,box-shadow .15s}.ai-compose:focus-within{border-color:#94a3b8;box-shadow:0 0 0 3px rgba(100,116,139,.10)}.ai-compose textarea{flex:1;min-height:54px;max-height:180px;resize:vertical;padding:8px 2px;border:0;outline:0;box-shadow:none!important;font:14px/1.6 system-ui;background:transparent}.ai-compose textarea:focus{border:0;outline:0}.ai-mic{min-width:40px;height:40px;border:0;border-radius:10px;background:#f1f5f9;color:#334155;font-size:18px;cursor:pointer}.ai-mic[aria-pressed=true]{background:#fee2e2;color:#b91c1c}.ai-mic:disabled{opacity:.5;cursor:not-allowed}.ai-send{height:40px;width:42px;padding:0!important;border-radius:11px!important;background:#172033!important;display:grid;place-items:center;font-size:18px}.ai-send:disabled{opacity:.35}
.ai-note{font-size:11px;color:#94a3b8;margin-top:10px;text-align:center}.ai-disclaimer{font-size:11px;color:#94a3b8;margin-top:9px;text-align:center}
@keyframes aiFadeIn{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}@keyframes aiPulse{0%,80%,100%{opacity:.35;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}@keyframes aiBlink{to{visibility:hidden}}
@media(max-width:640px){.ai-shell{padding:14px 12px}.ai-thread{padding:16px 12px;min-height:260px;max-height:55vh}.ai-message{max-width:88%;font-size:13px}.ai-compose{gap:6px;padding:7px}.ai-suggestions{gap:6px}.ai-suggestions button{font-size:11px!important}}
.nav-link .nav-ico{width:18px;text-align:center;opacity:.85}
button.secondary{background:#e9eef5;color:#172033}
input,select{font:inherit}
@media(max-width:900px){.app-sidebar{width:70px;padding:18px 8px}.brand{font-size:14px;padding:5px}.brand-sub,.nav-label,.nav-link .nav-text,.sidebar-foot{display:none}.nav-link{justify-content:center;padding:13px 6px}body{padding-left:70px}main{padding:0 14px}.market-strip{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.app-sidebar{position:fixed;inset:auto 0 0;width:100%;height:62px;flex-direction:row;padding:5px 4px;justify-content:space-around}.brand,.brand-sub,.nav-label,.sidebar-foot{display:none}.nav-link{width:auto;flex:1;justify-content:center;padding:8px 2px}.nav-link .nav-text{display:block;font-size:10px}body{padding:0 0 68px}main{margin:15px auto;padding:0 10px}.market-strip{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:700px){.cards{grid-template-columns:1fr}.value{font-size:22px}main{margin:22px auto}}
</style></head><body>
<aside class="app-sidebar">
<div class="brand">AQUILA</div><div class="brand-sub">INVESTMENT TERMINAL</div>
<div class="nav-label">Workspace</div>
<button class="nav-link active" data-page="overview"><span class="nav-ico">⌂</span><span class="nav-text">Overview</span></button>
<button class="nav-link" data-page="market"><span class="nav-ico">◉</span><span class="nav-text">Marketwatch</span></button>
<button class="nav-link" data-page="charts"><span class="nav-ico">⌁</span><span class="nav-text">Charts &amp; indicators</span></button>
<div class="nav-label">Investments</div>
<button class="nav-link" data-page="portfolio"><span class="nav-ico">▤</span><span class="nav-text">Portfolio</span></button>
<button class="nav-link" data-page="activity"><span class="nav-ico">⇄</span><span class="nav-text">Orders &amp; trades</span></button>
<button class="nav-link" data-page="funds"><span class="nav-ico">₹</span><span class="nav-text">Funds &amp; account</span></button>
<button class="nav-link" data-page="performance"><span class="nav-ico">⌁</span><span class="nav-text">Performance</span></button>
<button class="nav-link" data-page="ai"><span class="nav-ico">✦</span><span class="nav-text">AI Analyst</span></button>
<div class="sidebar-foot">DEMO DATA / LIVE READ-ONLY<br>Trading remains in Zerodha.</div>
</aside><main>
<div class="terminal-top"><div><div class="terminal-title" id="pageTitle">Overview</div><div class="terminal-sub">Investment terminal · Read-only Zerodha connection</div></div>
<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label style="display:flex;align-items:center;gap:7px;background:white;border:1px solid #e2e8f0;border-radius:9px;padding:9px 12px;font-size:13px"><input type="checkbox" id="demoMode"> Demo data</label><button id="refresh">Refresh data</button></div></div>
<div id="demoBanner" style="background:#fff7ed;color:#9a3412;border:1px solid #fed7aa;border-radius:9px;padding:10px 14px;margin-bottom:14px;font-size:13px">DEMO MODE · All figures and market data are simulated examples, not real prices or your account.</div>
<div class="market-strip">
<div class="market-tile"><div class="label">Connection</div><strong id="connectionState">Demo mode</strong></div>
<div class="market-tile"><div class="label">Holdings</div><strong id="holdingCount">8</strong></div>
<div class="market-tile"><div class="label">Portfolio value</div><strong id="overviewValue">₹12,84,650</strong></div>
<div class="market-tile"><div class="label">Total P&amp;L</div><strong id="overviewPnl">+₹84,650</strong></div>
</div>

<div class="cards">
<div class="card"><div class="label">Current value</div><div class="value" id="current">—</div></div>
<div class="card"><div class="label">Invested value</div><div class="value" id="invested">—</div></div>
<div class="card"><div class="label">Total P&amp;L</div><div class="value" id="pnl">—</div><div class="label" id="count"></div></div>
</div>
<section style="margin-bottom:18px"><h2>Marketwatch</h2><div style="padding:18px 20px">
<div style="display:flex;gap:9px;flex-wrap:wrap;margin-bottom:14px">
<input id="instrumentQuery" placeholder="Search stocks, ETFs or contracts" style="flex:1;min-width:200px;padding:11px;border:1px solid #cbd5e1;border-radius:8px">
<select id="instrumentExchange"><option>NSE</option><option>BSE</option><option>NFO</option><option>MCX</option></select>
<button id="searchInstrument" type="button">Search instruments</button></div>
<div id="searchStatus" class="status" style="padding:6px 0">Search the Zerodha instrument master and add instruments to your watchlist.</div>
<div class="tablewrap"><table class="datatable"><thead id="searchHead"></thead><tbody id="searchRows"></tbody></table></div>
<h3 style="margin:22px 0 8px">My Watchlist</h3><div id="watchStatus" class="status" style="padding:6px 0">Loading watchlist…</div>
<div class="tablewrap"><table class="datatable"><thead><tr><th>Instrument</th><th>Last price</th><th>Change</th><th>Open</th><th>High</th><th>Low</th><th>Volume</th><th></th></tr></thead><tbody id="watchRows"></tbody></table></div>
<div class="small">Quotes are retrieved from your Zerodha account. This watchlist is personal to your AQUILA login. No order actions are available.</div>
</div></section>
<section style="margin-bottom:18px"><h2>Portfolio analytics · Allocation and P&amp;L</h2>
<div class="chartgrid">
<div><div class="label" style="padding:14px 20px 0">Portfolio allocation by current value</div><div class="chartbox"><svg id="allocationChart" viewBox="0 0 520 280" role="img" aria-label="Portfolio allocation chart"></svg></div></div>
<div><div class="label" style="padding:14px 20px 0">Unrealised profit and loss by holding</div><div class="chartbox"><svg id="pnlChart" viewBox="0 0 520 280" role="img" aria-label="Holding profit and loss chart"></svg></div></div>
</div></section>
<section style="margin-bottom:18px"><h2>Market history</h2><div style="padding:18px 20px">
<div class="chart-timebar" style="display:flex;gap:9px;flex-wrap:wrap;align-items:end;margin-bottom:14px;padding:12px;border:1px solid #e2e8f0;border-radius:10px;background:#fbfcfe">
<label style="display:flex;flex-direction:column;gap:5px;font-size:11px;font-weight:700;color:#64748b">Instrument<select id="chartSymbol" aria-label="Holding"></select></label>
<label style="display:flex;flex-direction:column;gap:5px;font-size:11px;font-weight:700;color:#64748b">Quick range<select id="chartQuickRange" aria-label="Quick date range"><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="90d" selected>Last 90 days</option><option value="6m">Last 6 months</option><option value="1y">Last 1 year</option><option value="custom">Custom</option></select></label>
<label style="display:flex;flex-direction:column;gap:5px;font-size:11px;font-weight:700;color:#64748b">From<input id="chartFrom" type="datetime-local" aria-label="Start date and time"></label>
<label style="display:flex;flex-direction:column;gap:5px;font-size:11px;font-weight:700;color:#64748b">To<input id="chartTo" type="datetime-local" aria-label="End date and time"></label>
<label style="display:flex;flex-direction:column;gap:5px;font-size:11px;font-weight:700;color:#64748b">Interval<select id="chartInterval" aria-label="Chart interval" class="chart-interval-select"><optgroup label="Intraday"><option value="minute">1 minute</option><option value="3minute">3 minutes</option><option value="5minute">5 minutes</option><option value="10minute">10 minutes</option><option value="15minute">15 minutes</option><option value="30minute">30 minutes</option><option value="60minute">1 hour</option></optgroup><optgroup label="Higher timeframes"><option value="120minute">2 hours</option><option value="180minute">3 hours</option><option value="240minute">4 hours</option><option value="360minute">6 hours</option></optgroup><optgroup label="Position"><option value="day">1 day</option></optgroup></select></label>
<button id="loadChart" type="button">Apply time filter</button></div>
<div id="chartRangeHint" class="small" style="margin:0 0 10px">Choose a quick range or set an exact date and time window. Intraday data is limited to 90 days.</div>
<div class="indicator-selector">
<div class="indicator-config">
 <div class="config-heading">Indicator parameters</div>
 <div class="config-grid">
  <label>RSI period<input id="cfgRsi" type="number" min="2" max="100" value="14"></label>
  <label>MACD fast<input id="cfgMacdFast" type="number" min="2" max="100" value="12"></label>
  <label>MACD slow<input id="cfgMacdSlow" type="number" min="3" max="200" value="26"></label>
  <label>MACD signal<input id="cfgMacdSignal" type="number" min="2" max="100" value="9"></label>
  <label>Bollinger period<input id="cfgBbPeriod" type="number" min="2" max="200" value="20"></label>
  <label>Bollinger deviation<input id="cfgBbDeviation" type="number" min="0.1" max="5" step="0.1" value="2"></label>
  <label>SMA period<input id="cfgSma" type="number" min="2" max="200" value="20"></label>
  <label>EMA period<input id="cfgEma" type="number" min="2" max="200" value="21"></label>
 </div>
 <div class="config-actions"><button id="saveIndicatorConfig" type="button">Save parameters</button><button id="resetIndicatorConfig" class="secondary" type="button">Reset</button><span id="configStatus" role="status"></span></div>
</div>
<div class="preset-config">
 <div class="config-heading">Indicator preset · choose defaults and colours</div>
 <div id="indicatorPresetGrid" class="preset-grid"></div>
 <div class="config-actions"><button id="saveIndicatorPreset" type="button">Save preset</button><button id="applyIndicatorPreset" type="button">Apply preset to chart</button><span id="presetStatus" role="status"></span></div>
 <div class="preset-help">Save your preferred indicators and colours here. Apply the preset in one click, or use the manual checkboxes below to change the chart individually.</div>
</div>
<div class="manual-heading">Manual selection</div>
<div class="indicator-grid">
<label><input type="checkbox" id="showVwap"> VWAP</label>
<label><input type="checkbox" id="sma20" checked> SMA 20</label><label><input type="checkbox" id="ema21" checked> EMA 21</label>
<label><input type="checkbox" id="showBollinger" checked> Bollinger Bands</label>
<label><input type="checkbox" id="showIchimoku"> Ichimoku Cloud</label><label><input type="checkbox" id="showKeltner"> Keltner Channels</label><label><input type="checkbox" id="showDonchian"> Donchian Channels 20</label>
<label><input type="checkbox" id="showRsi" checked> RSI 14</label><label><input type="checkbox" id="showMacd" checked> MACD (12,26,9)</label><label><input type="checkbox" id="showStoch"> Stochastic (14,3)</label>
<label><input type="checkbox" id="showCci"> CCI 20</label><label><input type="checkbox" id="showRoc"> ROC 12</label><label><input type="checkbox" id="showWilliams"> Williams %R 14</label>
<label><input type="checkbox" id="showAtr"> ATR 14</label><label><input type="checkbox" id="showAdx"> ADX 14</label><label><input type="checkbox" id="showObv"> OBV</label><label><input type="checkbox" id="showMfi"> MFI 14</label>
</div>
</div>
<div id="chartLegend" class="chart-legend" aria-live="polite"></div>
<div id="chartStatus" class="status" style="padding:8px 0">Select a holding to view price history.</div>
<div class="chart-zoom-controls" role="group" aria-label="Chart zoom controls"><button type="button" id="chartZoomIn" aria-label="Zoom in" title="Zoom in">＋</button><button type="button" id="chartZoomOut" aria-label="Zoom out" title="Zoom out">−</button><button type="button" id="chartZoomReset" aria-label="Reset zoom" title="Reset zoom">Reset</button><span class="zoom-hint">Zoom price values vertically · Scroll to magnify</span></div>
<div class="chartbox aquila-unified-chart"><svg id="priceChart" viewBox="0 0 900 360" role="img" aria-label="Unified price and selected technical indicators chart"></svg><div id="combinedIndicatorPanel" class="unified-indicator-panel" style="display:none"><div class="label">Selected indicators</div><div id="combinedIndicatorLegend" class="panel-legend"></div><svg id="combinedIndicatorChart" viewBox="0 0 900 260" role="img" aria-label="Selected indicators aligned to the price chart"></svg></div></div>
<div id="chartMeta" class="small"></div></div></section>
<section style="margin-bottom:18px"><h2>Account intelligence</h2><div style="padding:18px 20px">
<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
<select id="resourceSelect" aria-label="Account data">
<option value="positions">Positions</option><option value="profile">Account profile</option><option value="margins">Funds and margins</option>
<option value="orders">Today's orders</option><option value="trades">Today's trades</option><option value="mutualFundHoldings">Mutual fund holdings</option>
<option value="mutualFundOrders">Mutual fund orders</option><option value="mutualFundSips">Mutual fund SIPs</option><option value="gtt">GTT triggers</option><option value="auctions">Holding auctions</option>
</select><button id="loadResource" type="button">Load view</button></div>
<div id="resourceStatus" class="status" style="padding:12px 0">Choose a view to load account data.</div>
<div id="resourceSummary" class="metricgrid"></div><div class="tablewrap"><table class="datatable"><thead id="resourceHead"></thead><tbody id="resourceRows"></tbody></table></div>
</div></section>
<section style="margin-bottom:18px"><h2>Portfolio performance history</h2><div style="padding:18px 20px">
<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><button id="saveSnapshot" type="button">Save today's snapshot</button><button id="refreshSnapshots" type="button">Refresh history</button><span id="snapshotStatus" class="status">Save a daily snapshot to start tracking portfolio value over time.</span></div>
<div class="chartbox"><svg id="snapshotChart" viewBox="0 0 900 320" role="img" aria-label="Saved portfolio value over time"></svg></div>
<div class="small">Snapshots are saved in your private D1 database. One snapshot per calendar day is retained; saving again updates that day's value. Historical tracking starts from the first snapshot and is not backfilled.</div>
</div></section>
<section><h2>Equity holdings</h2><div class="status" id="status">Loading holdings…</div><div class="tablewrap"><table><thead><tr><th>Instrument</th><th>Qty</th><th>Avg. price</th><th>Last price</th><th>Current value</th><th>P&amp;L</th></tr></thead><tbody id="rows"></tbody></table></div></section>
<section id="aiAnalystSection" style="margin-bottom:18px"><h2>AI Analyst</h2><div class="ai-shell">
<div class="ai-toolbar"><span class="ai-model">AQUILA AI · Portfolio assistant</span><button id="newAiChat" class="ai-new-chat" type="button">＋ New chat</button></div>
<p class="ai-intro">Ask naturally about your portfolio, risk, allocation, performance or technical indicators. Answers use the selected demo or live read-only Zerodha context.</p>
<div id="aiThread" class="ai-thread" aria-live="polite"><div class="ai-message-row"><div class="ai-avatar">✦</div><div class="ai-message assistant"><p>Hi! I'm your AQUILA investment assistant.</p><p>I can help you understand your holdings, portfolio concentration, risk exposure and chart indicators. What would you like to explore?</p></div></div></div>
<div id="aiSuggestions" class="ai-suggestions"><button type="button" data-prompt="Give me a concise overview of my portfolio and its biggest risks.">Portfolio overview</button><button type="button" data-prompt="Which holdings contribute most to my portfolio concentration?">Concentration check</button><button type="button" data-prompt="Explain my biggest unrealised gains and losses.">Gains &amp; losses</button></div>
<div class="ai-composer-wrap"><div class="ai-compose"><textarea id="aiQuestion" maxlength="1200" rows="2" placeholder="Message AQUILA…"></textarea><button id="aiMic" class="ai-mic" type="button" aria-label="Start voice input" aria-pressed="false" title="Speak your question">🎙</button><button id="askAi" class="ai-send" type="button" aria-label="Send message" title="Send message">↑</button></div><div id="aiStatus" class="ai-note" role="status">Ready · Demo mode uses simulated sample holdings.</div><div class="ai-disclaimer">AQUILA is read-only and educational. It cannot place trades or orders.</div></div>
</div></section>
<div class="small" id="updated">Values are based on Zerodha's latest holdings response. No trading actions are available.</div>
</main><script>
/* Keep sidebar navigation independent of the rest of the dashboard initialisation. */
(function(){
 const buttons=[...document.querySelectorAll('.app-sidebar .nav-link[data-page]')];
 const sections=[...document.querySelectorAll('main section')];
 const heading=s=>(s.querySelector('h2')?.textContent||'').trim();
 const groups={
  overview:sections.filter(s=>s.id!=='aiAnalystSection'),
  market:sections.filter(s=>/Marketwatch/i.test(heading(s))),
  charts:sections.filter(s=>/Market history|Technical indicators/i.test(heading(s))),
  portfolio:sections.filter(s=>/Portfolio analytics|Equity holdings/i.test(heading(s))),
  activity:sections.filter(s=>/Account intelligence/i.test(heading(s))),
  funds:sections.filter(s=>/Account intelligence/i.test(heading(s))),
  performance:sections.filter(s=>/Portfolio performance/i.test(heading(s))),
  ai:sections.filter(s=>s.id==='aiAnalystSection')
 };
 const titles={overview:'Overview',market:'Marketwatch',charts:'Charts & indicators',portfolio:'Portfolio',activity:'Orders & trades',funds:'Funds & account',performance:'Performance',ai:'AI Analyst'};
 function show(page){
  if(!Object.prototype.hasOwnProperty.call(groups,page))return;
  sections.forEach(section=>{
   const active=groups[page].includes(section);
   section.hidden=!active;
   section.style.display=active?'block':'none';
  });
  buttons.forEach(button=>{
   const active=button.dataset.page===page;
   button.classList.toggle('active',active);
   button.setAttribute('aria-current',active?'page':'false');
  });
  const title=document.getElementById('pageTitle');
  if(title)title.textContent=titles[page];
  document.documentElement.dataset.aquilaPage=page;
  if(page==='charts'&&document.getElementById('chartSymbol')?.value&&typeof loadHistory==='function')loadHistory();
  if(page==='portfolio'&&typeof renderPortfolioCharts==='function')renderPortfolioCharts(window.aquilaHoldings||[]);
 }
 buttons.forEach(button=>{
  button.addEventListener('click',event=>{event.preventDefault();show(button.dataset.page);});
  button.addEventListener('keydown',event=>{
   if(event.key==='Enter'||event.key===' '){event.preventDefault();show(button.dataset.page);}
  });
 });
 show('overview');
})();
const DEMO_ACCOUNT_DATA={
 positions:[{tradingsymbol:'RELIANCE',exchange:'NSE',product:'CNC',quantity:20,overnight_quantity:20,average_price:2480,last_price:2615,pnl:2700},{tradingsymbol:'TCS',exchange:'NSE',product:'CNC',quantity:12,overnight_quantity:12,average_price:3820,last_price:4010,pnl:2280}],
 profile:{user_name:'Demo Investor',user_id:'DEMO123',email:'demo@example.invalid',user_type:'individual',broker:'ZERODHA',exchanges:['NSE','BSE','NFO'],products:['CNC','MIS','NRML'],order_types:['LIMIT','MARKET','SL','SL-M']},
 margins:{equity:{enabled:true,net:125000,available:{cash:125000,collateral:0},utilised:{debits:0}},commodity:{enabled:false,net:0}},
 orders:[{order_id:'DEMO-ORD-001',tradingsymbol:'RELIANCE',transaction_type:'BUY',quantity:5,price:2600,average_price:2598,status:'COMPLETE',order_timestamp:'2026-12-12 10:15:00'},{order_id:'DEMO-ORD-002',tradingsymbol:'TCS',transaction_type:'SELL',quantity:2,price:4020,average_price:4018,status:'COMPLETE',order_timestamp:'2026-12-12 11:32:00'}],
 trades:[{trade_id:'DEMO-TRD-001',order_id:'DEMO-ORD-001',tradingsymbol:'RELIANCE',exchange:'NSE',transaction_type:'BUY',quantity:5,average_price:2598,fill_timestamp:'2026-12-12 10:15:12'},{trade_id:'DEMO-TRD-002',order_id:'DEMO-ORD-002',tradingsymbol:'TCS',exchange:'NSE',transaction_type:'SELL',quantity:2,average_price:4018,fill_timestamp:'2026-12-12 11:32:08'}],
 mutualFundHoldings:[{tradingsymbol:'NIFTYBEES',folio:'DEMO-FOLIO-01',quantity:150,average_price:245,last_price:262,pnl:2550}],
 mutualFundOrders:[{order_id:'DEMO-MF-001',tradingsymbol:'NIFTYBEES',transaction_type:'BUY',amount:10000,status:'COMPLETED',order_timestamp:'2026-12-10'}],
 mutualFundSips:[{sip_id:'DEMO-SIP-01',tradingsymbol:'NIFTYBEES',instalment_amount:5000,frequency:'MONTHLY',status:'ACTIVE',next_instalment:'2027-01-05'}],
 gtt:[{id:'DEMO-GTT-01',type:'single',status:'active',created:'2026-12-01',expires_at:'2027-03-01'}],
 auctions:[]
};
const DEMO_WATCHLIST=[
 {id:'d1',tradingsymbol:'RELIANCE',exchange:'NSE',last:2615,change:1.25,open:2580,high:2630,low:2572,volume:4523100},
 {id:'d2',tradingsymbol:'TCS',exchange:'NSE',last:4010,change:-0.42,open:4035,high:4050,low:3988,volume:1287000},
 {id:'d3',tradingsymbol:'INFY',exchange:'NSE',last:1565,change:0.88,open:1548,high:1574,low:1542,volume:3921000},
 {id:'d4',tradingsymbol:'HDFCBANK',exchange:'NSE',last:1642,change:1.12,open:1621,high:1650,low:1615,volume:2876000}
];

const DEMO_HOLDINGS=[
 {tradingsymbol:'RELIANCE',exchange:'NSE',quantity:20,averagePrice:2480,lastPrice:2615,currentValue:52300,pnl:2700,instrumentToken:'',},
 {tradingsymbol:'TCS',exchange:'NSE',quantity:12,averagePrice:3820,lastPrice:4010,currentValue:48120,pnl:2280,instrumentToken:''},
 {tradingsymbol:'INFY',exchange:'NSE',quantity:30,averagePrice:1480,lastPrice:1565,currentValue:46950,pnl:2550,instrumentToken:''},
 {tradingsymbol:'HDFCBANK',exchange:'NSE',quantity:40,averagePrice:1510,lastPrice:1642,currentValue:65680,pnl:5280,instrumentToken:''},
 {tradingsymbol:'ICICIBANK',exchange:'NSE',quantity:35,averagePrice:1080,lastPrice:1195,currentValue:41825,pnl:4025,instrumentToken:''},
 {tradingsymbol:'ITC',exchange:'NSE',quantity:100,averagePrice:420,lastPrice:438,currentValue:43800,pnl:1800,instrumentToken:''},
 {tradingsymbol:'BHARTIARTL',exchange:'NSE',quantity:25,averagePrice:1420,lastPrice:1585,currentValue:39625,pnl:4125,instrumentToken:''},
 {tradingsymbol:'NIFTYBEES',exchange:'NSE',quantity:150,averagePrice:245,lastPrice:262,currentValue:39300,pnl:2550,instrumentToken:''}
];
const DEMO_TOTALS={investedValue:352290,currentValue:377600,pnl:25310};
const DEMO_CANDLES=Array.from({length:180},(_,i)=>{
 const trend=2200+i*2.2+Math.sin(i/8)*55+Math.sin(i/3.4)*18;
 const open=trend+(Math.sin(i*1.7)*12),close=trend+(Math.cos(i*1.2)*17);
 return {date:new Date(Date.UTC(2026,0,1+i)).toISOString(),open,high:Math.max(open,close)+12,low:Math.min(open,close)-12,close,volume:800000+Math.round(Math.abs(Math.sin(i))*900000)};
});
function isDemo(){return document.getElementById('demoMode')?.checked!==false;}
function demoPortfolio(){
 const holdings=DEMO_HOLDINGS;
 document.getElementById('connectionState').textContent='Demo data';
 document.getElementById('holdingCount').textContent=String(holdings.length);
 document.getElementById('overviewValue').textContent=money(DEMO_TOTALS.currentValue);
 document.getElementById('overviewPnl').textContent=money(DEMO_TOTALS.pnl);
 document.getElementById('current').textContent=money(DEMO_TOTALS.currentValue);
 document.getElementById('invested').textContent=money(DEMO_TOTALS.investedValue);
 document.getElementById('pnl').textContent=money(DEMO_TOTALS.pnl);
 document.getElementById('count').textContent=holdings.length+' sample holdings';
 document.getElementById('pnl').className='value positive';
 document.getElementById('rows').innerHTML=holdings.map(h=>'<tr><td><strong>'+h.tradingsymbol+'</strong><div class="label">'+h.exchange+'</div></td><td>'+fmt(h.quantity)+'</td><td>'+money(h.averagePrice)+'</td><td>'+money(h.lastPrice)+'</td><td>'+money(h.currentValue)+'</td><td class="positive">'+money(h.pnl)+'</td></tr>').join('');
 document.getElementById('status').textContent='Sample portfolio · '+holdings.length+' simulated holdings. Not linked to your Zerodha account.';
 window.aquilaHoldings=holdings;renderPortfolioCharts(holdings);
 const chart=document.getElementById('chartSymbol');
 chart.innerHTML='<option value="DEMO|NSE|RELIANCE">RELIANCE (NSE) · Demo</option><option value="DEMO|NSE|NIFTYBEES">NIFTYBEES (NSE) · Demo</option>';
 loadHistory();
}

const money = n => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(n||0);
const fmt = n => new Intl.NumberFormat('en-IN',{maximumFractionDigits:2}).format(n||0);
async function load(){
 const button=document.getElementById('refresh'), status=document.getElementById('status');
 if(isDemo()){demoPortfolio();document.getElementById('demoBanner').style.display='block';return;}
 document.getElementById('demoBanner').style.display='none';
 button.disabled=true;status.textContent='Fetching holdings from Zerodha…';
 try{
  const response=await fetch('/api/portfolio/holdings',{cache:'no-store'});
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||'Unable to load portfolio.');
  window.aquilaHoldings=data.holdings;
  document.getElementById('current').textContent=money(data.totals.currentValue);
  document.getElementById('connectionState').textContent='Connected';
  document.getElementById('holdingCount').textContent=String(data.holdingsCount);
  document.getElementById('overviewValue').textContent=money(data.totals.currentValue);
  document.getElementById('overviewPnl').textContent=money(data.totals.pnl);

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
  const eligible=data.holdings.filter(h=>h.instrumentToken);
  chartSelect.innerHTML=eligible.map(h=>'<option value="'+[h.instrumentToken,h.exchange,h.tradingsymbol].map(encodeURIComponent).join('|')+'">'+String(h.tradingsymbol).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+' ('+h.exchange+')</option>').join('');
  if(!eligible.length) document.getElementById('chartStatus').textContent='No holdings with historical-data instrument tokens were returned by Zerodha.';
  if(previous && [...chartSelect.options].some(o=>o.value===previous)) chartSelect.value=previous;
  renderPortfolioCharts(data.holdings);
  if(eligible.length) await loadHistory();

  document.getElementById('updated').textContent='Last refreshed: '+new Date(data.fetchedAt).toLocaleString('en-IN')+'. Values are based on Zerodha holdings data. Read-only utility.';
 }catch(error){
  status.textContent='Portfolio unavailable: '+error.message;
  document.getElementById('connectionState').textContent='Reconnect required';
  document.getElementById('holdingCount').textContent='—';
  document.getElementById('overviewValue').textContent='—';
  document.getElementById('overviewPnl').textContent='—';
  document.getElementById('current').textContent='—';
  document.getElementById('invested').textContent='—';
  document.getElementById('pnl').textContent='—';
  document.getElementById('rows').innerHTML='<tr><td colspan="6" style="padding:20px;color:#b45309">'+String(error.message).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]))+'</td></tr>';
 }
 finally{button.disabled=false;}
}

function renderPortfolioCharts(holdings){
 if(!window.d3)return;
 const d3=window.d3;
 const allocation=d3.select('#allocationChart');allocation.selectAll('*').remove();
 const positive=holdings.filter(h=>h.currentValue>0);
 if(positive.length){
  const radius=105,svg=allocation.append('g').attr('transform','translate(150,140)');
  const pie=d3.pie().sort(null).value(d=>d.currentValue)(positive);
  const arc=d3.arc().innerRadius(58).outerRadius(radius);
  const colors=d3.scaleOrdinal(d3.schemeTableau10);
  svg.selectAll('path').data(pie).join('path').attr('d',arc).attr('fill',(d,i)=>colors(i)).append('title').text(d=>d.data.tradingsymbol+': '+money(d.data.currentValue));
  allocation.append('g').selectAll('text').data(positive.slice(0,8)).join('text').attr('x',290).attr('y',(d,i)=>28+i*28).attr('font-size',12).attr('fill','#334155').text(d=>d.tradingsymbol+' · '+(100*d.currentValue/d3.sum(positive,d=>d.currentValue)).toFixed(1)+'%');
 }else allocation.append('text').attr('x',20).attr('y',40).text('No allocation data');
 const pnl=d3.select('#pnlChart');pnl.selectAll('*').remove();
 const data=holdings.slice().sort((a,b)=>a.pnl-b.pnl).slice(0,12);
 if(data.length){
  const margin={top:10,right:48,bottom:10,left:105},w=520-margin.left-margin.right,h=260-margin.top-margin.bottom;
  const g=pnl.append('g').attr('transform','translate('+margin.left+','+margin.top+')');
  const x=d3.scaleLinear().domain([Math.min(0,d3.min(data,d=>d.pnl)),Math.max(0,d3.max(data,d=>d.pnl))]).nice().range([0,w]);
  const y=d3.scaleBand().domain(data.map(d=>d.tradingsymbol)).range([0,h]).padding(.18);
  g.append('g').attr('transform','translate(0,'+h+')').call(d3.axisBottom(x).ticks(4).tickFormat(d=>d3.format('~s')(d)));
  g.append('g').call(d3.axisLeft(y).tickSize(0));
  g.selectAll('rect').data(data).join('rect').attr('x',d=>x(Math.min(0,d.pnl))).attr('y',d=>y(d.tradingsymbol)).attr('width',d=>Math.abs(x(d.pnl)-x(0))).attr('height',y.bandwidth()).attr('fill',d=>d.pnl>=0?'#16a36a':'#dc5555');
 }
}

const INDICATOR_META=[
 ['showVwap','VWAP','#0f766e'],['sma20','SMA','#d97706'],['ema21','EMA','#0891b2'],['showBollinger','Bollinger Bands','#0d9488'],['showIchimoku','Ichimoku Cloud','#ea5800'],['showKeltner','Keltner Channels','#64748b'],['showDonchian','Donchian Channels','#9333ea'],
 ['showRsi','RSI','#0f766e'],['showMacd','MACD','#2563eb'],['showStoch','Stochastic','#7c3aed'],['showCci','CCI','#db2777'],['showRoc','ROC','#0891b2'],['showWilliams','Williams %R','#9333ea'],['showAtr','ATR','#0d9488'],['showAdx','ADX','#ea5800'],['showObv','OBV','#475569'],['showMfi','MFI','#16a34a']
];
function indicatorPreset(){
 const saved=JSON.parse(localStorage.getItem('aquila.indicatorPreset')||'{}'),enabled=saved.enabled||{},colors=saved.colors||{};
 return {enabled,colors:Object.fromEntries(INDICATOR_META.map(([id,,color])=>[id,colors[id]||color]))};
}
function indicatorColor(id){return indicatorPreset().colors[id]||'#2563eb';}
function initIndicatorPreset(){
 const host=document.getElementById('indicatorPresetGrid'),saved=indicatorPreset();
 host.innerHTML=INDICATOR_META.map(([id,label])=>'<label class="preset-row"><input type="checkbox" data-preset-id="'+id+'" '+(saved.enabled[id]?'checked':'')+'><span>'+label+'</span><input type="color" data-preset-color="'+id+'" value="'+saved.colors[id]+'" aria-label="'+label+' colour"></label>').join('');
 const collect=()=>{const enabled={},colors={};INDICATOR_META.forEach(([id])=>{enabled[id]=host.querySelector('[data-preset-id="'+id+'"]').checked;colors[id]=host.querySelector('[data-preset-color="'+id+'"]').value;});return {enabled,colors};};
 const apply=(preset)=>{INDICATOR_META.forEach(([id])=>{const box=document.getElementById(id);if(box)box.checked=!!preset.enabled[id];});renderChartLegend();};
 document.getElementById('saveIndicatorPreset').addEventListener('click',()=>{localStorage.setItem('aquila.indicatorPreset',JSON.stringify(collect()));document.getElementById('presetStatus').textContent='Preset saved.';});
 document.getElementById('applyIndicatorPreset').addEventListener('click',()=>{const preset=collect();localStorage.setItem('aquila.indicatorPreset',JSON.stringify(preset));apply(preset);document.getElementById('presetStatus').textContent='Preset applied to chart.';loadHistory();});
 // Restore the last applied preset after refresh so the chart and preset controls stay in sync.
 if(Object.keys(saved.enabled).length){apply(saved);document.getElementById('presetStatus').textContent='Saved preset loaded.';}
}

const INDICATOR_DEFAULTS={rsi:14,macdFast:12,macdSlow:26,macdSignal:9,bbPeriod:20,bbDeviation:2,sma:20,ema:21};
function indicatorConfig(){
 const saved=JSON.parse(localStorage.getItem('aquila.indicatorConfig')||'{}');
 return Object.fromEntries(Object.entries(INDICATOR_DEFAULTS).map(([k,v])=>[k,Number(saved[k])||v]));
}
function updateIndicatorCheckboxLabels(){
 const cfg=indicatorConfig();
 const sma=document.getElementById('sma20'),ema=document.getElementById('ema21');
 if(sma)sma.parentElement.lastChild.textContent=' SMA '+cfg.sma;
 if(ema)ema.parentElement.lastChild.textContent=' EMA '+cfg.ema;
}
function initIndicatorConfig(){
 const ids={rsi:'cfgRsi',macdFast:'cfgMacdFast',macdSlow:'cfgMacdSlow',macdSignal:'cfgMacdSignal',bbPeriod:'cfgBbPeriod',bbDeviation:'cfgBbDeviation',sma:'cfgSma',ema:'cfgEma'};
 const current=indicatorConfig();
 for(const [key,id] of Object.entries(ids))document.getElementById(id).value=current[key];
 updateIndicatorCheckboxLabels();
 document.getElementById('saveIndicatorConfig').addEventListener('click',()=>{
  const next=Object.fromEntries(Object.entries(ids).map(([k,id])=>[k,Number(document.getElementById(id).value)]));
  const valid=Object.entries(next).every(([k,v])=>Number.isFinite(v)&&v>0&&v<=(k==='bbDeviation'?5:200))&&next.macdFast<next.macdSlow&&Number.isInteger(next.rsi)&&Number.isInteger(next.macdFast)&&Number.isInteger(next.macdSlow)&&Number.isInteger(next.macdSignal)&&Number.isInteger(next.bbPeriod)&&Number.isInteger(next.sma)&&Number.isInteger(next.ema);
  const status=document.getElementById('configStatus');
  if(!valid){status.textContent='Check values; MACD fast must be lower than slow.';return;}
  localStorage.setItem('aquila.indicatorConfig',JSON.stringify(next));updateIndicatorCheckboxLabels();status.textContent='Saved. Updating chart…';loadHistory();
 });
 document.getElementById('resetIndicatorConfig').addEventListener('click',()=>{
  localStorage.removeItem('aquila.indicatorConfig');for(const [key,id] of Object.entries(ids))document.getElementById(id).value=INDICATOR_DEFAULTS[key];
  updateIndicatorCheckboxLabels();document.getElementById('configStatus').textContent='Defaults restored.';loadHistory();
 });
}
function emaSeries(points,period,key='close'){
 const alpha=2/(period+1);let value=null;
 return points.map((p,i)=>{const v=Number(p[key]);if(!Number.isFinite(v))return null;value=value===null?v:alpha*v+(1-alpha)*value;return {date:p.date,value};}).filter(Boolean);
}
function technicalSeries(points){
 const n=points.length,cl=points.map(p=>+p.close),hi=points.map(p=>+p.high||+p.close),lo=points.map(p=>+p.low||+p.close),vol=points.map(p=>+p.volume||0);
 const rolling=(arr,p,fn)=>arr.map((v,i)=>i+1<p?null:fn(arr.slice(i-p+1,i+1),i));
 const sma=(p)=>rolling(cl,p,a=>d3.mean(a));
 const tr=points.map((p,i)=>i?Math.max(hi[i]-lo[i],Math.abs(hi[i]-cl[i-1]),Math.abs(lo[i]-cl[i-1])):hi[i]-lo[i]);
 const atr=rolling(tr,14,a=>d3.mean(a));
 const rp=indicatorConfig().rsi,rsi=Array(n).fill(null);let ag=0,al=0;
 if(n>rp){for(let i=1;i<=rp;i++){const d=cl[i]-cl[i-1];ag+=Math.max(0,d);al+=Math.max(0,-d);}ag/=rp;al/=rp;rsi[rp]=al===0?100:100-100/(1+ag/al);for(let i=rp+1;i<n;i++){const d=cl[i]-cl[i-1];ag=(ag*(rp-1)+Math.max(0,d))/rp;al=(al*(rp-1)+Math.max(0,-d))/rp;rsi[i]=al===0?100:100-100/(1+ag/al);}}
 const mc=indicatorConfig(),fast=emaSeries(points,mc.macdFast),slow=emaSeries(points,mc.macdSlow);
 const macd=fast.map((v,i)=>({date:v.date,value:v.value-slow[i].value}));
 const signal=emaSeries(macd.map(p=>({date:p.date,close:p.value})),mc.macdSignal).map(p=>({date:p.date,value:p.value}));
 const stoch=points.map((p,i)=>{if(i<13)return null;const hh=Math.max(...hi.slice(i-13,i+1)),ll=Math.min(...lo.slice(i-13,i+1));return {date:p.date,value:hh===ll?50:100*(cl[i]-ll)/(hh-ll)};});
 const cci=points.map((p,i)=>{if(i<19)return null;const tp=points.slice(i-19,i+1).map((_,j)=>(hi[i-19+j]+lo[i-19+j]+cl[i-19+j])/3),mean=d3.mean(tp),md=d3.mean(tp.map(v=>Math.abs(v-mean)));return {date:p.date,value:md?((hi[i]+lo[i]+cl[i])/3-mean)/(.015*md):0};});
 const roc=cl.map((v,i)=>i<12?null:{date:points[i].date,value:cl[i-12]?100*(v/cl[i-12]-1):0});
 const will=points.map((p,i)=>{if(i<13)return null;const hh=Math.max(...hi.slice(i-13,i+1)),ll=Math.min(...lo.slice(i-13,i+1));return {date:p.date,value:hh===ll?0:-100*(hh-cl[i])/(hh-ll)};});
 const obv=[];let running=0;for(let i=0;i<n;i++){if(i&&cl[i]>cl[i-1])running+=vol[i];else if(i&&cl[i]<cl[i-1])running-=vol[i];obv.push({date:points[i].date,value:running});}
 const mfi=points.map((p,i)=>{if(i<14)return null;let pos=0,neg=0;for(let j=i-13;j<=i;j++){const tp=(hi[j]+lo[j]+cl[j])/3,prev=(hi[j-1]+lo[j-1]+cl[j-1])/3,mf=tp*vol[j];if(tp>prev)pos+=mf;else if(tp<prev)neg+=mf;}return {date:p.date,value:neg===0?100:100-100/(1+pos/neg)};});
 const adx=points.map((p,i)=>{if(i<27)return null;let plus=0,minus=0,trsum=0;for(let j=i-13;j<=i;j++){const up=hi[j]-hi[j-1],down=lo[j-1]-lo[j];plus+=up>down&&up>0?up:0;minus+=down>up&&down>0?down:0;trsum+=tr[j];}const pdi=trsum?100*plus/trsum:0,mdi=trsum?100*minus/trsum:0;return {date:p.date,value:pdi+mdi?100*Math.abs(pdi-mdi)/(pdi+mdi):0};});
 const vwap=[];let cumPV=0,cumV=0,sessionKey='';for(let i=0;i<n;i++){const key=String(points[i].date).slice(0,10);if(key!==sessionKey){sessionKey=key;cumPV=0;cumV=0;}const typical=(hi[i]+lo[i]+cl[i])/3;cumPV+=typical*vol[i];cumV+=vol[i];vwap.push({date:points[i].date,value:cumV?cumPV/cumV:cl[i]});}
 const keltner=points.map((p,i)=>atr[i]==null?null:{date:p.date,upper:(emaSeries(points,20)[i].value||cl[i])+2*atr[i],lower:(emaSeries(points,20)[i].value||cl[i])-2*atr[i]});
 const donchian=points.map((p,i)=>i<19?null:{date:p.date,upper:Math.max(...hi.slice(i-19,i+1)),lower:Math.min(...lo.slice(i-19,i+1))});
 return {rsi:rsi.map((v,i)=>v==null?null:{date:points[i].date,value:v}).filter(Boolean),macd,signal,stoch:stoch.filter(Boolean),cci:cci.filter(Boolean),roc:roc.filter(Boolean),will:will.filter(Boolean),obv,mfi:mfi.filter(Boolean),adx:adx.filter(Boolean),atr:atr.map((v,i)=>v==null?null:{date:points[i].date,value:v}).filter(Boolean),vwap,keltner,donchian,ema9:emaSeries(points,9),ema21:emaSeries(points,21),ema50:emaSeries(points,50),ema200:emaSeries(points,200),sma20:sma(20).map((v,i)=>v==null?null:{date:points[i].date,value:v}).filter(Boolean),sma50:sma(50).map((v,i)=>v==null?null:{date:points[i].date,value:v}).filter(Boolean)};
}
function renderExtraIndicators(points,x,w){
 const host=document.getElementById('combinedIndicatorPanel'),svg=d3.select('#combinedIndicatorChart'),legend=document.getElementById('combinedIndicatorLegend');
 svg.selectAll('*').remove();legend.innerHTML='';
 const c=technicalSeries(points),cfg=indicatorConfig(),colors=Object.fromEntries(INDICATOR_META.map(([id,,fallback])=>[id,indicatorColor(id)]));
 const specs=[['showMacd','MACD ('+[cfg.macdFast,cfg.macdSlow,cfg.macdSignal].join(',')+')',c.macd,c.signal,null],['showRsi','RSI '+cfg.rsi,c.rsi,null,[30,70]],['showStoch','Stochastic (14,3)',c.stoch,null,[20,80]],['showAtr','ATR 14',c.atr,null,null],['showAdx','ADX 14',c.adx,null,[20,40]],['showCci','CCI 20',c.cci,null,[-100,100]],['showRoc','ROC 12',c.roc,null,null],['showWilliams','Williams %R 14',c.will,null,[-80,-20]],['showObv','OBV',c.obv,null,null],['showMfi','MFI 14',c.mfi,null,[20,80]]];
 const selected=specs.filter(([id,,v])=>document.getElementById(id)?.checked&&v?.length);
 if(!selected.length){host.style.display='none';return;}host.style.display='block';
 selected.forEach(([id,title])=>{const item=document.createElement('span');item.className='legend-item';item.innerHTML='<i style="background:'+colors[id]+'"></i>'+title;legend.appendChild(item);});
 const W=900,rowH=selected.length>5?86:105,H=Math.max(150,selected.length*rowH+18);svg.attr('viewBox','0 0 '+W+' '+H);
 const left=72,right=24,innerW=W-left-right;
 selected.forEach(([id,title,values,second,levels],index)=>{
  const top=10+index*rowH,hh=rowH-18,all=(second?values.concat(second):values).filter(d=>Number.isFinite(d.value));if(!all.length)return;
  let lo=d3.min(all,d=>d.value),hi=d3.max(all,d=>d.value);if(levels){lo=Math.min(lo,levels[0]);hi=Math.max(hi,levels[1]);}
  const pad=(hi-lo)*.12||1,y=d3.scaleLinear().domain([lo-pad,hi+pad]).nice().range([top+hh,top]),g=svg.append('g');
  g.append('line').attr('x1',left).attr('x2',W-right).attr('y1',top+hh+5).attr('y2',top+hh+5).attr('stroke','#e8edf4');
  g.append('text').attr('x',left-10).attr('y',top+12).attr('text-anchor','end').attr('font-size',10).attr('fill','#64748b').text(title);
  g.append('g').attr('transform','translate('+left+',0)').call(d3.axisLeft(y).ticks(2)).call(q=>q.selectAll('text').attr('font-size',9)).call(q=>q.selectAll('line').attr('x2',innerW).attr('stroke','#edf1f6'));
  if(levels)levels.forEach(v=>g.append('line').attr('x1',left).attr('x2',W-right).attr('y1',y(v)).attr('y2',y(v)).attr('stroke','#cbd5e1').attr('stroke-dasharray','3 3'));
  const line=d3.line().defined(d=>Number.isFinite(d.value)).x(d=>left+x(new Date(d.date))).y(d=>y(d.value)).curve(d3.curveMonotoneX);
  if(id==='showMacd'){
   const signalByDate=new Map((second||[]).map(d=>[String(d.date),d.value]));
   const hist=values.map(d=>({date:d.date,value:d.value-(signalByDate.get(String(d.date))||0)}));
   const zero=y(0);
   g.selectAll('.macd-bar').data(hist).join('rect').attr('class','macd-bar').attr('x',d=>left+x(new Date(d.date))-2).attr('y',d=>Math.min(zero,y(d.value))).attr('width',4).attr('height',d=>Math.max(1,Math.abs(zero-y(d.value)))).attr('fill',d=>d.value>=0?'#86c99a':'#e89a9a').attr('opacity',.9);
  }
  g.append('path').datum(values).attr('d',line).attr('fill','none').attr('stroke',colors[id]).attr('stroke-width',1.8);
  if(second)g.append('path').datum(second).attr('d',line).attr('fill','none').attr('stroke','#dc2626').attr('stroke-width',1.5);
 });
}

function aggregateHourlyCandles(candles, intervalMinutes){
 const buckets=new Map(),marketZone="Asia/Kolkata";
 const dateFmt=new Intl.DateTimeFormat("en-CA",{timeZone:marketZone,year:"numeric",month:"2-digit",day:"2-digit"});
 const timeFmt=new Intl.DateTimeFormat("en-GB",{timeZone:marketZone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
 for(const candle of candles){
  const date=new Date(candle.date);if(!Number.isFinite(date.getTime()))continue;
  const day=dateFmt.format(date),parts=timeFmt.formatToParts(date),hour=Number(parts.find(p=>p.type==="hour")?.value||0),minute=Number(parts.find(p=>p.type==="minute")?.value||0);
  const minutesFromOpen=hour*60+minute-555;if(minutesFromOpen<0||minutesFromOpen>=375)continue;
  const bucket=Math.floor(minutesFromOpen/intervalMinutes),key=day+"|"+bucket,existing=buckets.get(key);
  if(!existing)buckets.set(key,{...candle,open:Number(candle.open),high:Number(candle.high),low:Number(candle.low),close:Number(candle.close),volume:Number(candle.volume||0),_sort:date.getTime()});
  else{existing.high=Math.max(existing.high,Number(candle.high));existing.low=Math.min(existing.low,Number(candle.low));existing.close=Number(candle.close);existing.volume+=Number(candle.volume||0);}
 }
 return [...buckets.values()].sort((a,b)=>a._sort-b._sort).map(({_sort,...c})=>c);
}
const CHART_INTERVAL_LABELS={minute:"1 minute","3minute":"3 minutes","5minute":"5 minutes","10minute":"10 minutes","15minute":"15 minutes","30minute":"30 minutes","60minute":"1 hour","120minute":"2 hours","180minute":"3 hours","240minute":"4 hours","360minute":"6 hours",day:"1 day"};
async function loadHistory(){
 const status=document.getElementById('chartStatus'),svg=d3.select('#priceChart');
 const selected=document.getElementById('chartSymbol').value;
 if(!selected){status.textContent='Choose a holding with historical data.';svg.selectAll('*').remove();return;}
 const [instrumentToken,exchange,symbol]=selected.split('|').map(decodeURIComponent);
 const fromInput=document.getElementById('chartFrom').value,toInput=document.getElementById('chartTo').value;
 const interval=document.getElementById('chartInterval').value;
 if(!fromInput||!toInput){status.textContent='Select both start and end date/time.';return;}
 const from=new Date(fromInput).toISOString().slice(0,19).replace('T',' '),to=new Date(toInput).toISOString().slice(0,19).replace('T',' ');
 if(new Date(fromInput)>=new Date(toInput)){status.textContent='Start date/time must be earlier than end date/time.';return;}
 const maxDays=interval==='day'?3650:90;
 if(new Date(toInput)-new Date(fromInput)>maxDays*86400000){status.textContent='This interval supports a maximum range of '+maxDays+' days.';return;}
 status.textContent='Loading '+symbol+' price history…';svg.selectAll('*').remove();
 try{
  let points;
  if(isDemo()) points=DEMO_CANDLES.filter(p=>new Date(p.date)>=new Date(fromInput)&&new Date(p.date)<=new Date(toInput));
  else {
   const apiInterval=Number(interval.replace('minute',''))>60?'60minute':interval;
    const url='/api/portfolio/history?instrument_token='+encodeURIComponent(instrumentToken)+'&symbol='+encodeURIComponent(symbol)+'&exchange='+encodeURIComponent(exchange)+'&from='+encodeURIComponent(from)+'&to='+encodeURIComponent(to)+'&interval='+apiInterval;
   const response=await fetch(url,{cache:'no-store'}),data=await response.json();
   if(!response.ok)throw new Error(data.error||'Unable to load chart.');
   points=data.candles||[];
    if(Number(interval.replace('minute',''))>60)points=aggregateHourlyCandles(points,Number(interval.replace('minute','')));
  }
  if(points.length<2)throw new Error('Not enough candle data for this chart.');
  const margin={top:20,right:75,bottom:42,left:72},W=900,H=360,w=W-margin.left-margin.right,h=H-margin.top-margin.bottom;
  const baseTransform='translate('+margin.left+','+margin.top+')';
  const g=svg.attr('viewBox','0 0 '+W+' '+H).append('g').attr('class','price-plot').attr('transform',baseTransform);
  const x=d3.scaleTime().domain(d3.extent(points,d=>new Date(d.date))).range([0,w]);
  const extent=d3.extent(points,d=>d.close),pad=(extent[1]-extent[0])*.08||1;
  const y=d3.scaleLinear().domain([extent[0]-pad,extent[1]+pad]).nice().range([h,0]);
  g.append('g').attr('class','grid').call(d3.axisLeft(y).ticks(5).tickSize(-w).tickFormat(d=>money(d))).call(s=>s.select('.domain').remove()).call(s=>s.selectAll('line').attr('stroke','#e8edf4'));
  g.append('g').attr('class','x-axis').attr('transform','translate(0,'+h+')').call(d3.axisBottom(x).ticks(6).tickFormat(d3.timeFormat('%d %b')));
  // TradingView-style OHLC candles: green for up candles, red for down candles.
  const candleStep=points.length>1?Math.abs(x(new Date(points[1].date))-x(new Date(points[0].date))):8;
  const candleWidth=Math.max(2,Math.min(11,candleStep*.68));
  const candles=g.append('g').attr('class','candles').selectAll('g').data(points).join('g').attr('transform',d=>'translate('+x(new Date(d.date))+',0)');
  candles.append('line').attr('y1',d=>y(Number.isFinite(+d.high)?+d.high:+d.close)).attr('y2',d=>y(Number.isFinite(+d.low)?+d.low:+d.close)).attr('stroke',d=>(+d.close)>=(+d.open)?'#16a34a':'#dc2626').attr('stroke-width',1.2);
  candles.append('rect').attr('x',-candleWidth/2).attr('y',d=>y(Math.max(+d.open,+d.close))).attr('width',candleWidth).attr('height',d=>Math.max(1,Math.abs(y(+d.open)-y(+d.close)))).attr('fill',d=>(+d.close)>=(+d.open)?'#16a34a':'#dc2626').attr('stroke',d=>(+d.close)>=(+d.open)?'#15803d':'#b91c1c').attr('stroke-width',.5);
  function movingAverage(period){
   return points.map((p,i)=>({date:p.date,value:i+1<period?null:d3.mean(points.slice(i-period+1,i+1),x=>x.close)})).filter(x=>x.value!==null);
  }
  if(document.getElementById('sma20').checked){
   const avg=movingAverage(indicatorConfig().sma);g.append('path').datum(avg).attr('d',d3.line().x(d=>x(new Date(d.date))).y(d=>y(d.value)).curve(d3.curveMonotoneX)).attr('fill','none').attr('stroke',indicatorColor('sma20')).attr('stroke-width',1.8);
  }
  if(document.getElementById('showBollinger').checked && points.length>=indicatorConfig().bbPeriod){
   const bp=indicatorConfig().bbPeriod,bd=indicatorConfig().bbDeviation;
   const bands=points.map((p,i)=>{
    if(i<bp-1)return null;
    const window=points.slice(i-bp+1,i+1),mean=d3.mean(window,d=>d.close),sd=Math.sqrt(d3.mean(window,d=>(d.close-mean)**2));
    return {date:p.date,upper:mean+bd*sd,lower:mean-bd*sd};
   }).filter(Boolean);
   const bandLine=(key)=>d3.line().x(d=>x(new Date(d.date))).y(d=>y(d[key])).curve(d3.curveMonotoneX);
   const bandArea=d3.area().x(d=>x(new Date(d.date))).y0(d=>y(d.lower)).y1(d=>y(d.upper)).curve(d3.curveMonotoneX);
   g.append('path').datum(bands).attr('d',bandArea).attr('fill',indicatorColor('showBollinger')).attr('opacity',.18);
   g.append('path').datum(bands).attr('d',bandLine('upper')).attr('fill','none').attr('stroke',indicatorColor('showBollinger')).attr('stroke-width',1.4);
   g.append('path').datum(bands).attr('d',bandLine('lower')).attr('fill','none').attr('stroke',indicatorColor('showBollinger')).attr('stroke-width',1.4);
  }
  const tech=technicalSeries(points);
  const addOverlay=(id,series,color,dash)=>{if(document.getElementById(id).checked)g.append('path').datum(series).attr('d',d3.line().x(d=>x(new Date(d.date))).y(d=>y(d.value)).defined(d=>Number.isFinite(d.value)).curve(d3.curveMonotoneX)).attr('fill','none').attr('stroke',color).attr('stroke-width',1.7).attr('stroke-dasharray',dash||null);};
  addOverlay('ema21',emaSeries(points,indicatorConfig().ema),indicatorColor('ema21'));
  if(document.getElementById('showVwap').checked) addOverlay('showVwap',tech.vwap,indicatorColor('showVwap'),'4 2');
  if(document.getElementById('showKeltner').checked){addOverlay('showKeltner',tech.keltner.map(d=>d&&({date:d.date,value:d.upper})).filter(Boolean),indicatorColor('showKeltner'),'3 3');addOverlay('showKeltner',tech.keltner.map(d=>d&&({date:d.date,value:d.lower})).filter(Boolean),indicatorColor('showKeltner'),'3 3');}
  if(document.getElementById('showDonchian').checked){addOverlay('showDonchian',tech.donchian.map(d=>d&&({date:d.date,value:d.upper})).filter(Boolean),indicatorColor('showDonchian'),'3 3');addOverlay('showDonchian',tech.donchian.map(d=>d&&({date:d.date,value:d.lower})).filter(Boolean),indicatorColor('showDonchian'),'3 3');}
  if(document.getElementById('showIchimoku').checked && points.length>=52){
   const mid=(period,i)=>{const a=Math.max(0,i-period+1);return (d3.max(points.slice(a,i+1),d=>d.high)+d3.min(points.slice(a,i+1),d=>d.low))/2;};
   const ichi=points.map((p,i)=>({date:p.date,tenkan:mid(9,i),kijun:mid(26,i),spanB:mid(52,i),spanA:(mid(9,i)+mid(26,i))/2}));
   addOverlay('showIchimoku',ichi.map(d=>({date:d.date,value:d.tenkan})),indicatorColor('showIchimoku'));
   addOverlay('showIchimoku',ichi.map(d=>({date:d.date,value:d.kijun})),indicatorColor('showIchimoku'));
   addOverlay('showIchimoku',ichi.map(d=>({date:d.date,value:d.spanA})),indicatorColor('showIchimoku'),'3 2');
   addOverlay('showIchimoku',ichi.map(d=>({date:d.date,value:d.spanB})),indicatorColor('showIchimoku'),'3 2');
  }
  renderExtraIndicators(points,x,w);
  const focus=g.append('g').style('display','none');
  focus.append('line').attr('y1',0).attr('y2',h).attr('stroke','#94a3b8').attr('stroke-dasharray','4 4');
  focus.append('circle').attr('r',5).attr('fill','#2563eb').attr('stroke','white').attr('stroke-width',2);
  const overlay=g.append('rect').attr('width',w).attr('height',h).attr('fill','transparent').on('mousemove',function(event){
   const pointer=d3.pointer(event,this),date=x.invert(pointer[0]);const bisect=d3.bisector(d=>new Date(d.date)).left;
   const idx=Math.min(points.length-1,Math.max(0,bisect(points,date))),p=points[idx];
   focus.style('display',null).attr('transform','translate('+x(new Date(p.date))+','+y(p.close)+')');
   focus.select('line').attr('x1',0).attr('x2',0).attr('y1',-y(p.close)).attr('y2',h-y(p.close));
   focus.select('circle').attr('cx',0).attr('cy',0);
   status.textContent=new Date(p.date).toLocaleString('en-IN')+' · Close '+money(p.close)+' · Volume '+fmt(p.volume);
  }).on('mouseleave',()=>focus.style('display','none'));
  overlay.lower();
  // Magnify price values vertically only. Keep the time axis and chart frame fixed.
  const yLayer=g.insert('g',':first-child').attr('class','y-value-zoom-layer');
  const grid=g.select('.grid');
  // Move plot primitives using native child iteration. SVG querySelectorAll(':scope > *')
  // is inconsistently supported and can leave the zoom layer empty in some browsers.
  Array.from(g.node().children).forEach(node=>{
   // yLayer is itself a direct child of g; never append a node into itself.
   if(node!==yLayer.node()&&!node.classList.contains('x-axis')&&!node.classList.contains('grid')&&node!==overlay.node()){
    yLayer.node().appendChild(node);
   }
  });
  let valueZoom=1;
  const applyValueZoom=()=>{
   // Recompute the visible price domain around its midpoint so axis labels
   // and the transformed candles/overlays use the same magnification.
   const domain=y.domain(),mid=(domain[0]+domain[1])/2,half=(domain[1]-domain[0])/(2*valueZoom);
   const zoomedY=y.copy().domain([mid-half,mid+half]),center=h/2;
   yLayer.attr('transform','translate(0,'+(center*(1-valueZoom))+') scale(1,'+valueZoom+')');
   grid.call(d3.axisLeft(zoomedY).ticks(6).tickSize(-w).tickFormat(d=>money(d))).call(axis=>axis.select('.domain').remove()).call(axis=>axis.selectAll('line').attr('stroke','#e8edf4'));
   document.querySelector('.zoom-hint').textContent='Price scale · '+valueZoom.toFixed(2)+'× · values magnified vertically';
   focus.style('display','none');
  };
  const zoomBy=factor=>{valueZoom=Math.max(.5,Math.min(10,valueZoom*factor));applyValueZoom();};
  const zoomIn=document.getElementById('chartZoomIn');
  const zoomOut=document.getElementById('chartZoomOut');
  const zoomReset=document.getElementById('chartZoomReset');
  // Native, chart-scoped handlers avoid browser/page zoom and work on touchpads too.
  zoomIn.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();zoomBy(1.25);});
  zoomOut.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();zoomBy(1/1.25);});
  zoomReset.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();valueZoom=1;applyValueZoom();});
  const chartNode=document.getElementById('priceChart');
  chartNode.addEventListener('wheel',event=>{
   if(!event.ctrlKey&&!event.metaKey){event.preventDefault();event.stopPropagation();zoomBy(event.deltaY<0?1.12:1/1.12);}
  },{passive:false});
  chartNode.style.touchAction='none';
  chartNode.style.overscrollBehavior='contain';
  applyValueZoom();
  const first=points[0],last=points[points.length-1],change=last.close-first.close,pct=first.close?100*change/first.close:0;
  status.textContent=points.length+' candles · '+(CHART_INTERVAL_LABELS[interval]||interval)+' · '+(pct>=0?'+':'')+pct.toFixed(2)+'% over selected period';
  document.getElementById('chartMeta').textContent='First close '+money(first.close)+' · Latest close '+money(last.close)+' · Change '+money(change)+'. Price history is not historical portfolio performance.';
 }catch(error){status.textContent=error.message;document.getElementById('chartMeta').textContent='';}
}

function renderChartLegend(){
 const colors={price:'#2563eb',sma20:indicatorColor('sma20'),ema21:indicatorColor('ema21'),showBollinger:indicatorColor('showBollinger'),showVwap:indicatorColor('showVwap'),showIchimoku:indicatorColor('showIchimoku'),showKeltner:indicatorColor('showKeltner'),showDonchian:indicatorColor('showDonchian')};
 const labels={price:'Price',sma20:'SMA '+indicatorConfig().sma,ema21:'EMA '+indicatorConfig().ema,showBollinger:'Bollinger Bands',showVwap:'VWAP',showIchimoku:'Ichimoku',showKeltner:'Keltner',showDonchian:'Donchian'};
 const items=[['price',true],...Object.keys(labels).filter(k=>k!=='price').map(k=>[k,document.getElementById(k)?.checked])].filter(x=>x[1]);
 document.getElementById('chartLegend').innerHTML=items.map(([k])=>'<span class="legend-item"><i style="background:'+colors[k]+'"></i>'+labels[k]+'</span>').join('');
}

function localDateTimeValue(date){
 const pad=n=>String(n).padStart(2,'0');
 return date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate())+'T'+pad(date.getHours())+':'+pad(date.getMinutes());
}
function applyQuickChartRange(){
 const preset=document.getElementById('chartQuickRange').value,interval=document.getElementById('chartInterval').value;
 const now=new Date(),from=new Date(now),days={'7d':7,'30d':30,'90d':90,'6m':180,'1y':365};
 if(preset==='custom')return;
 if((preset==='6m'||preset==='1y')&&interval!=='day')document.getElementById('chartInterval').value='day';
 const rangeDays=days[preset]||90;from.setDate(from.getDate()-rangeDays);
 document.getElementById('chartFrom').value=localDateTimeValue(from);
 document.getElementById('chartTo').value=localDateTimeValue(now);
 document.getElementById('chartRangeHint').textContent=(document.getElementById('chartInterval').value==='day'?'Daily history':'Intraday history')+' · '+rangeDays+' days selected · local timezone.';
}
document.getElementById('loadChart').addEventListener('click',loadHistory);
document.getElementById('chartSymbol').addEventListener('change',loadHistory);
document.getElementById('chartQuickRange').addEventListener('change',applyQuickChartRange);
document.getElementById('chartFrom').addEventListener('change',()=>document.getElementById('chartQuickRange').value='custom');
document.getElementById('chartTo').addEventListener('change',()=>document.getElementById('chartQuickRange').value='custom');
document.getElementById('chartInterval').addEventListener('change',()=>{applyQuickChartRange();loadHistory();});
['sma20','showRsi','showBollinger','ema21','showVwap','showIchimoku','showKeltner','showDonchian','showMacd','showStoch','showAtr','showAdx','showCci','showRoc','showWilliams','showObv','showMfi'].forEach(id=>document.getElementById(id).addEventListener('change',loadHistory));
initIndicatorConfig();
initIndicatorPreset();


const ACCOUNT_VIEWS={
 positions:{title:'Open positions',empty:'There are no open intraday or carry-forward positions right now.',fields:[['tradingsymbol','Instrument'],['exchange','Exchange'],['product','Product'],['quantity','Quantity'],['overnight_quantity','Overnight qty'],['average_price','Average price'],['last_price','Last price'],['pnl','P&L']]},
 profile:{title:'Account profile',empty:'Zerodha returned no profile fields.',fields:[['user_name','Name'],['user_id','User ID'],['email','Email'],['user_type','Account type'],['broker','Broker'],['exchanges','Exchanges'],['products','Products'],['order_types','Order types']]},
 margins:{title:'Funds and margins',empty:'No margin data was returned.',fields:[['equity','Equity'],['commodity','Commodity']]},
 orders:{title:"Today's orders",empty:'No orders were returned for today. This does not mean there are no holdings.',fields:[['order_id','Order ID'],['tradingsymbol','Instrument'],['transaction_type','Side'],['quantity','Quantity'],['price','Price'],['average_price','Average fill'],['status','Status'],['order_timestamp','Time']]},
 trades:{title:"Today's executed trades",empty:'No trades were executed today.',fields:[['trade_id','Trade ID'],['order_id','Order ID'],['tradingsymbol','Instrument'],['exchange','Exchange'],['transaction_type','Side'],['quantity','Quantity'],['average_price','Average price'],['fill_timestamp','Time']]},
 mutualFundHoldings:{title:'Mutual fund holdings',empty:'No mutual fund holdings were returned by this account/API. Check whether your Coin investments are linked to this Zerodha login.',fields:[['tradingsymbol','Scheme'],['folio','Folio'],['quantity','Units'],['average_price','Average NAV'],['last_price','Latest NAV'],['pnl','P&L']]},
 mutualFundOrders:{title:'Mutual fund orders',empty:'No mutual fund orders were returned by this API.',fields:[['order_id','Order ID'],['tradingsymbol','Scheme'],['transaction_type','Action'],['amount','Amount'],['status','Status'],['order_timestamp','Time']]},
 mutualFundSips:{title:'Mutual fund SIPs',empty:'No SIP instructions were returned by this API.',fields:[['sip_id','SIP ID'],['tradingsymbol','Scheme'],['instalment_amount','Installment'],['frequency','Frequency'],['status','Status'],['next_instalment','Next installment']]},
 gtt:{title:'GTT trigger monitor',empty:'You have no GTT triggers configured in Zerodha. GTT is an optional price-trigger instruction; nothing is wrong with your account.',fields:[['id','Trigger ID'],['type','Type'],['status','Status'],['created','Created'],['expires_at','Expires']]},
 auctions:{title:'Holding auctions',empty:'There are no holding auction records currently available.',fields:[['tradingsymbol','Instrument'],['quantity','Quantity'],['price','Price'],['status','Status']]}
};
function displayValue(value){
 if(value===null||value===undefined||value==='')return '—';
 if(typeof value==='boolean')return value?'Yes':'No';
 if(Array.isArray(value))return value.join(', ');
 if(typeof value==='object')return Object.entries(value).map(([k,v])=>k.replace(/_/g,' ')+': '+displayValue(v)).join(' · ');
 if(typeof value==='number')return Number.isFinite(value)?new Intl.NumberFormat('en-IN',{maximumFractionDigits:2}).format(value):'—';
 return String(value);
}
async function loadResource(){
 const key=document.getElementById('resourceSelect').value,config=ACCOUNT_VIEWS[key];
 const status=document.getElementById('resourceStatus'),summary=document.getElementById('resourceSummary');
 const head=document.getElementById('resourceHead'),rows=document.getElementById('resourceRows');
 status.textContent='Fetching '+config.title.toLowerCase()+' from Zerodha…';
 summary.innerHTML='';head.innerHTML='';rows.innerHTML='';
 try{
  let raw;
  if(isDemo()) raw=DEMO_ACCOUNT_DATA[key];
  else {
   const response=await fetch('/api/zerodha/'+encodeURIComponent(key),{cache:'no-store'});
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||'Zerodha could not return this view.');
   raw=result.data;
  }
  const arr=Array.isArray(raw)?raw:(raw&&typeof raw==='object'?[raw]:[]);
  status.textContent=config.title+' · '+(isDemo()?'SIMULATED SAMPLE DATA':'Updated '+new Date().toLocaleString('en-IN'));
  if(!arr.length){
   summary.innerHTML='<div class="metric"><span class="label">Result</span><strong>Nothing to display</strong></div>';
   rows.innerHTML='<tr><td colspan="8" style="padding:20px;color:#475569;line-height:1.6">'+config.empty+'</td></tr>';
   return;
  }
  const fields=config.fields.filter(([field])=>arr.some(item=>item&&Object.prototype.hasOwnProperty.call(item,field)));
  const totalPnl=arr.reduce((sum,item)=>sum+(Number(item.pnl)||0),0);
  const cards=[['Records',arr.length]];
  if(key==='positions'||key==='orders'||key==='trades')cards.push(['Net P&L',money(totalPnl)]);
  if(key==='margins'&&raw.equity){
   for(const [k,v] of Object.entries(raw.equity)) if(typeof v==='number')cards.push([k.replace(/_/g,' '),money(v)]);
  }
  summary.innerHTML=cards.map(([label,value])=>'<div class="metric"><span class="label">'+label+'</span><strong>'+value+'</strong></div>').join('');
  head.innerHTML='<tr>'+fields.map(([,label])=>'<th>'+label+'</th>').join('')+'</tr>';
  rows.innerHTML=arr.slice(0,200).map(item=>'<tr>'+fields.map(([field])=>'<td>'+displayValue(item[field]).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]))+'</td>').join('')+'</tr>').join('');
 }catch(error){
  status.textContent=error.message;
  summary.innerHTML='<div class="metric"><span class="label">Connection</span><strong>Could not load</strong></div>';
  rows.innerHTML='<tr><td colspan="8" style="padding:18px;color:#b45309">Check your Zerodha session and API access, then retry. '+String(error.message).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]))+'</td></tr>';
 }
}

document.getElementById('loadResource').addEventListener('click',loadResource);


async function loadSnapshots(){
 const status=document.getElementById('snapshotStatus'),svg=d3.select('#snapshotChart');
 status.textContent='Loading saved portfolio history…';svg.selectAll('*').remove();
 if(isDemo()){
  const sample=Array.from({length:30},(_,i)=>({snapshot_date:new Date(Date.UTC(2026,10,1+i)).toISOString().slice(0,10),current_value:345000+i*900+Math.sin(i/3)*6500,pnl:15000+i*250}));
  const W=900,H=320,m={top:20,right:30,bottom:45,left:90},w=W-m.left-m.right,h=H-m.top-m.bottom;
  const g=svg.append('g').attr('transform','translate('+m.left+','+m.top+')'),x=d3.scaleTime().domain(d3.extent(sample,d=>new Date(d.snapshot_date+'T00:00:00'))).range([0,w]),y=d3.scaleLinear().domain(d3.extent(sample,d=>d.current_value)).nice().range([h,0]);
  g.append('g').call(d3.axisLeft(y).ticks(5).tickFormat(v=>money(v))).call(s=>s.selectAll('line').attr('x2',w).attr('stroke','#e8edf4'));
  g.append('g').attr('transform','translate(0,'+h+')').call(d3.axisBottom(x).ticks(6).tickFormat(d3.timeFormat('%d %b')));
  g.append('path').datum(sample).attr('d',d3.line().x(d=>x(new Date(d.snapshot_date+'T00:00:00'))).y(d=>y(d.current_value)).curve(d3.curveMonotoneX)).attr('fill','none').attr('stroke','#0f766e').attr('stroke-width',3);
  status.textContent='DEMO · 30 simulated daily portfolio snapshots. Not actual historical account data.';
  document.getElementById('saveSnapshot').disabled=true;return;
 }
 document.getElementById('saveSnapshot').disabled=false;
 try{
  const response=await fetch('/api/portfolio/snapshots',{cache:'no-store'}),data=await response.json();
  if(!response.ok)throw new Error(data.error||'Unable to load snapshots.');
  const points=data.snapshots||[];
  if(!points.length){status.textContent='No snapshots saved yet. Click “Save today’s snapshot” to begin tracking from today.';return;}
  if(points.length===1){status.textContent='1 snapshot saved · Save again on another day to build a performance chart.';}
  else status.textContent=points.length+' daily snapshots · '+points[0].snapshot_date+' to '+points[points.length-1].snapshot_date;
  const W=900,H=320,m={top:20,right:30,bottom:45,left:90},w=W-m.left-m.right,h=H-m.top-m.bottom;
  const g=svg.append('g').attr('transform','translate('+m.left+','+m.top+')');
  const x=d3.scaleTime().domain(d3.extent(points,d=>new Date(d.snapshot_date+'T00:00:00'))).range([0,w]);
  const y=d3.scaleLinear().domain(d3.extent(points,d=>Number(d.current_value))).nice().range([h,0]);
  g.append('g').call(d3.axisLeft(y).ticks(5).tickFormat(v=>money(v))).call(s=>s.selectAll('line').attr('x2',w).attr('stroke','#e8edf4'));
  g.append('g').attr('transform','translate(0,'+h+')').call(d3.axisBottom(x).ticks(Math.min(8,points.length)).tickFormat(d3.timeFormat('%d %b')));
  const line=d3.line().x(d=>x(new Date(d.snapshot_date+'T00:00:00'))).y(d=>y(Number(d.current_value))).curve(d3.curveMonotoneX);
  g.append('path').datum(points).attr('d',line).attr('fill','none').attr('stroke','#0f766e').attr('stroke-width',3);
  g.selectAll('circle').data(points).join('circle').attr('cx',d=>x(new Date(d.snapshot_date+'T00:00:00'))).attr('cy',d=>y(Number(d.current_value))).attr('r',4).attr('fill','#0f766e').append('title').text(d=>d.snapshot_date+' · '+money(d.current_value)+' · P&L '+money(d.pnl));
 }catch(error){status.textContent=error.message;}
}
async function saveSnapshot(){
 const button=document.getElementById('saveSnapshot'),status=document.getElementById('snapshotStatus');
 button.disabled=true;status.textContent='Capturing current Zerodha holdings…';
 try{
  const response=await fetch('/api/portfolio/snapshot',{method:'POST'});
  const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to save snapshot.');
  status.textContent='Snapshot saved for '+result.snapshotDate+' · Current value '+money(result.currentValue)+'.';
  await loadSnapshots();
 }catch(error){status.textContent=error.message;}
 finally{button.disabled=false;}
}
document.getElementById('saveSnapshot').addEventListener('click',saveSnapshot);
document.getElementById('refreshSnapshots').addEventListener('click',loadSnapshots);

function renderAiMarkdown(source){
 const esc=value=>String(value).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
 const inline=value=>{const parts=esc(value).split('**');return parts.map((part,i)=>i%2?'<strong>'+part+'</strong>':part).join('');};
 const lines=String(source||'').replace(/\\r/g,'').split('\\n'),out=[];let paragraph=[],listType='',listItems=[],codeLines=[],inCode=false,quote=[];
 const flushParagraph=()=>{if(paragraph.length){out.push('<p>'+paragraph.map(inline).join('<br>')+'</p>');paragraph=[];}};
 const flushList=()=>{if(listItems.length){out.push('<'+listType+'>'+listItems.map(x=>'<li>'+inline(x)+'</li>').join('')+'</'+listType+'>');listItems=[];listType='';}};
 const flushQuote=()=>{if(quote.length){out.push('<blockquote>'+quote.map(inline).join('<br>')+'</blockquote>');quote=[];}};
 for(const line of lines){
  if(line.trimStart().slice(0,3)===String.fromCharCode(96,96,96)){flushParagraph();flushList();flushQuote();if(inCode){out.push('<pre><code>'+esc(codeLines.join('\\n'))+'</code></pre>');codeLines=[];inCode=false;}else inCode=true;continue;}
  if(inCode){codeLines.push(line);continue;}
  if(!line.trim()){flushParagraph();flushList();flushQuote();continue;}
  const heading=line.match(/^#{1,3}\\s+(.+)$/);if(heading){flushParagraph();flushList();flushQuote();out.push('<h3>'+inline(heading[1])+'</h3>');continue;}
  const bullet=line.match(/^\\s*[-*•]\\s+(.+)$/),number=line.match(/^\\s*\d+[.)]\\s+(.+)$/);
  if(bullet||number){flushParagraph();flushQuote();const type=bullet?'ul':'ol';if(listType&&listType!==type)flushList();listType=type;listItems.push((bullet||number)[1]);continue;}
  if(/^\\s*>\\s?/.test(line)){flushParagraph();flushList();quote.push(line.replace(/^\\s*>\\s?/,''));continue;}
  flushList();flushQuote();paragraph.push(line);
 }
 if(inCode)out.push('<pre><code>'+esc(codeLines.join('\\n'))+'</code></pre>');
 flushParagraph();flushList();flushQuote();return out.join('');
}
function appendAiMessage(role,content,options={}){
 const thread=document.getElementById('aiThread'),row=document.createElement('div'),avatar=document.createElement('div'),bubble=document.createElement('div');
 row.className='ai-message-row '+role;avatar.className='ai-avatar';avatar.textContent=role==='user'?'You':'✦';bubble.className='ai-message '+role;
 if(role==='assistant')bubble.innerHTML=renderAiMarkdown(content);else bubble.textContent=content;
 row.append(avatar,bubble);thread.appendChild(row);
 if(role==='assistant'&&options.actions!==false){
  const actions=document.createElement('div');actions.className='ai-message-actions';
  const copy=document.createElement('button');copy.type='button';copy.textContent='Copy';copy.addEventListener('click',()=>{navigator.clipboard?.writeText(content).then(()=>{copy.textContent='Copied';setTimeout(()=>copy.textContent='Copy',1200);}).catch(()=>{});});
  actions.appendChild(copy);bubble.appendChild(actions);
 }
 thread.scrollTop=thread.scrollHeight;return bubble;
}
function showAiThinking(){
 const thread=document.getElementById('aiThread'),row=document.createElement('div');row.id='aiThinking';row.className='ai-message-row';
 row.innerHTML='<div class="ai-avatar">✦</div><div class="ai-thinking"><span>Thinking</span><span class="ai-thinking-dots"><i></i><i></i><i></i></span></div>';thread.appendChild(row);thread.scrollTop=thread.scrollHeight;
}
async function typeAiAnswer(target,content){
 target.innerHTML='';const cursor=document.createElement('span');cursor.className='ai-cursor';cursor.setAttribute('aria-hidden','true');
 let current='';const tokens=String(content).match(/\\S+\\s*/g)||[];
 for(let i=0;i<tokens.length;i++){
  current+=tokens[i];target.innerHTML=renderAiMarkdown(current);target.appendChild(cursor);
  const thread=document.getElementById('aiThread');thread.scrollTop=thread.scrollHeight;
  await new Promise(resolve=>setTimeout(resolve,tokens[i].length>18?34:22));
 }
 cursor.remove();target.innerHTML=renderAiMarkdown(content);
}
let aquilaChat={messages:[],summary:'',exchangeCount:0};
function renderSavedAquilaChat(){
 const thread=document.getElementById('aiThread');thread.innerHTML='';
 if(!aquilaChat.messages.length){
  thread.innerHTML='<div class="ai-message-row"><div class="ai-avatar">✦</div><div class="ai-message assistant"><p>Hi! I’m your AQUILA investment assistant.</p><p>Your conversation is saved securely in AQUILA and will be available when you return from another browser session.</p></div></div>';return;
 }
 aquilaChat.messages.forEach(message=>appendAiMessage(message.role,message.content,{actions:message.role==='assistant'}));thread.scrollTop=thread.scrollHeight;
}
function applyAquilaChat(chat){
 aquilaChat={messages:Array.isArray(chat?.messages)?chat.messages:[],summary:String(chat?.summary||''),exchangeCount:Number(chat?.exchangeCount)||0};
 renderSavedAquilaChat();
}
async function loadAquilaChat(){
 const status=document.getElementById('aiStatus');
 try{const response=await fetch('/api/ai/chat');const result=await response.json();if(!response.ok)throw new Error(result.error||'Could not load saved chat.');applyAquilaChat(result.chat);status.textContent='Persistent conversation · saved in AQUILA';}
 catch(error){status.textContent='Could not load saved conversation: '+error.message;}
}
async function resetAiChat(){
 const button=document.getElementById('newAiChat');button.disabled=true;
 try{const response=await fetch('/api/ai/chat/reset',{method:'POST'});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to start a new chat.');applyAquilaChat(result.chat);document.getElementById('aiStatus').textContent='New persistent conversation · '+(isDemo()?'Demo sample portfolio selected.':'Live read-only portfolio selected.');}
 catch(error){document.getElementById('aiStatus').textContent=error.message;}
 finally{button.disabled=false;}
}
async function askAquila(){
 const input=document.getElementById('aiQuestion'),button=document.getElementById('askAi'),status=document.getElementById('aiStatus');
 const question=input.value.trim();if(!question||button.disabled)return;
 appendAiMessage('user',question,{actions:false});input.value='';button.disabled=true;showAiThinking();status.textContent='Analysing your question and saved conversation…';
 try{
  // Demo mode is deliberately blocked from AI analysis; never send sample data.
  if (isDemo()) {
   document.getElementById('aiThinking')?.remove();
   appendAiMessage('assistant', 'Switch off Demo data and refresh to analyse your authenticated Zerodha portfolio. Demo/sample data is never sent to AQUILA AI.');
   status.textContent = 'Live Zerodha data required.';
   button.disabled = false;
   return;
  }
  const body = { question };
  const response=await fetch('/api/ai/ask',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  const result=await response.json();if(!response.ok)throw new Error(result.error||'AI request failed.');
  document.getElementById('aiThinking')?.remove();const bubble=appendAiMessage('assistant','',{actions:false});await typeAiAnswer(bubble,result.answer);
  const actions=document.createElement('div');actions.className='ai-message-actions';const copy=document.createElement('button');copy.type='button';copy.textContent='Copy';copy.addEventListener('click',()=>navigator.clipboard?.writeText(result.answer).then(()=>{copy.textContent='Copied';setTimeout(()=>copy.textContent='Copy',1200);}).catch(()=>{}));actions.appendChild(copy);bubble.appendChild(actions);
  if(result.chat)applyAquilaChat(result.chat);
  status.textContent='Saved to persistent chat · '+(result.memoryUpdated?'Conversation memory summarised · ':'')+(result.mode==='demo'?'Demo portfolio':'Live Zerodha portfolio')+' · '+new Date(result.fetchedAt).toLocaleTimeString('en-IN');
 }catch(error){
  document.getElementById('aiThinking')?.remove();appendAiMessage('assistant','I could not complete that analysis: '+error.message);status.textContent='Please retry. No trading action was taken.';
 }finally{button.disabled=false;input.focus();}
}
loadAquilaChat();

document.getElementById('askAi').addEventListener('click',askAquila);
document.getElementById('newAiChat').addEventListener('click',resetAiChat);
document.getElementById('aiSuggestions').addEventListener('click',event=>{const chip=event.target.closest('[data-prompt]');if(!chip)return;document.getElementById('aiQuestion').value=chip.dataset.prompt;askAquila();});
document.getElementById('aiQuestion').addEventListener('input',()=>{document.getElementById('askAi').disabled=!document.getElementById('aiQuestion').value.trim();});
document.getElementById('aiQuestion').addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();askAquila();}});
document.getElementById('askAi').disabled=true;
const aiMicButton=document.getElementById('aiMic');
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
let aiRecognition=null,aiListening=false;
if(!SpeechRecognition){
 aiMicButton.disabled=true;aiMicButton.title='Voice input is not supported in this browser. Try Chrome.';
 aiMicButton.setAttribute('aria-label','Voice input unsupported');
}else{
 aiRecognition=new SpeechRecognition();
 aiRecognition.lang='en-IN';aiRecognition.continuous=false;aiRecognition.interimResults=true;
 aiRecognition.onstart=()=>{aiListening=true;aiMicButton.textContent='■';aiMicButton.setAttribute('aria-pressed','true');aiMicButton.setAttribute('aria-label','Stop voice input');document.getElementById('aiStatus').textContent='Listening… speak your question.';};
 aiRecognition.onresult=event=>{
  let finalText='',interimText='';
  for(let i=event.resultIndex;i<event.results.length;i++){
   const transcript=event.results[i][0].transcript;
   if(event.results[i].isFinal)finalText+=transcript;else interimText+=transcript;
  }
  const field=document.getElementById('aiQuestion');
  if(finalText){field.value=(field.value.trim()?field.value.trim()+' ':'')+finalText.trim();field.dispatchEvent(new Event('input',{bubbles:true}));}
  document.getElementById('aiStatus').textContent=interimText?'Hearing: '+interimText:'Voice captured. You can edit the text or tap Ask AI.';
 };
 aiRecognition.onerror=event=>{
  const messages={'not-allowed':'Microphone permission was denied. Allow microphone access in your browser settings.','no-speech':'No speech detected. Tap the microphone and try again.',network:'Voice recognition network error. Check your connection.'};
  document.getElementById('aiStatus').textContent=messages[event.error]||('Voice input error: '+event.error);
 };
 aiRecognition.onend=()=>{aiListening=false;aiMicButton.textContent='🎙';aiMicButton.setAttribute('aria-pressed','false');aiMicButton.setAttribute('aria-label','Start voice input');aiMicButton.title='Speak your question';};
 aiMicButton.addEventListener('click',()=>{
  if(aiListening){aiRecognition.stop();return;}
  try{aiRecognition.start();}catch(error){document.getElementById('aiStatus').textContent='Could not start microphone. Please try again.';}
 });
}
document.getElementById('aiQuestion').addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();askAquila();}});

function esc(value){return String(value??'').replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));}
async function searchInstrumentsUI(){
 const q=document.getElementById('instrumentQuery').value.trim(),exchange=document.getElementById('instrumentExchange').value;
 const status=document.getElementById('searchStatus'),head=document.getElementById('searchHead'),rows=document.getElementById('searchRows');
 if(q.length<2){status.textContent='Enter at least two characters.';return;}
 status.textContent='Searching Zerodha instruments…';head.innerHTML='';rows.innerHTML='';
 try{
  let results;
  if(isDemo()){
   results=['RELIANCE','TCS','INFY','HDFCBANK','ICICIBANK','ITC','BHARTIARTL','NIFTYBEES'].filter(s=>s.includes(q.toUpperCase())).map((s,i)=>({instrumentToken:String(1000+i),tradingsymbol:s,name:s,exchange,segment:'EQ',instrumentType:'EQ'}));
  }else{
   const response=await fetch('/api/instruments/search?q='+encodeURIComponent(q)+'&exchange='+exchange,{cache:'no-store'}),data=await response.json();
   if(!response.ok)throw new Error(data.error||'Instrument search failed.');
   results=data.results;
  }
  status.textContent=results.length+' matching instruments. '+(isDemo()?'Demo search results.':'Select Add to Watchlist.');
  head.innerHTML='<tr><th>Symbol</th><th>Name</th><th>Exchange</th><th>Type</th><th></th></tr>';
  rows.innerHTML=results.map(x=>'<tr><td><strong>'+esc(x.tradingsymbol)+'</strong></td><td>'+esc(x.name)+'</td><td>'+esc(x.exchange)+'</td><td>'+esc(x.instrumentType||x.segment)+'</td><td><button type="button" data-add="'+esc(x.instrumentToken)+'" data-symbol="'+esc(x.tradingsymbol)+'" data-exchange="'+esc(x.exchange)+'">Add</button></td></tr>').join('');
 }catch(error){status.textContent=error.message;}
}
async function loadWatchlist(){
 const status=document.getElementById('watchStatus'),rows=document.getElementById('watchRows');
 status.textContent='Refreshing quotes…';rows.innerHTML='';
 try{
  let items;
  if(isDemo()) items=DEMO_WATCHLIST;
  else {
   const response=await fetch('/api/watchlist',{cache:'no-store'}),data=await response.json();
   if(!response.ok)throw new Error(data.error||'Unable to load watchlist.');
   items=data.items;
  }
  status.textContent=items.length+' instruments · '+(isDemo()?'SIMULATED SAMPLE QUOTES':'Last refreshed '+new Date().toLocaleTimeString('en-IN'));
  if(!items.length){rows.innerHTML='<tr><td colspan="8" style="padding:18px;color:#64748b">Your watchlist is empty. Search for an instrument above and add it.</td></tr>';return;}
  rows.innerHTML=items.map(item=>{
   const q=isDemo()?{last_price:item.last,ohlc:{open:item.open,high:item.high,low:item.low,close:item.last/(1+item.change/100)},volume:item.volume}:item.quote||{},last=q.last_price,ohlc=q.ohlc||{},change=last!=null&&ohlc.close?100*(last-ohlc.close)/ohlc.close:null;
   return '<tr><td><strong>'+esc(item.tradingsymbol)+'</strong><div class="label">'+esc(item.exchange)+'</div></td><td>'+ (last==null?'—':money(last))+'</td><td class="'+(change==null?'':change>=0?'positive':'negative')+'">'+(change==null?'—':(change>=0?'+':'')+change.toFixed(2)+'%')+'</td><td>'+money(ohlc.open)+'</td><td>'+money(ohlc.high)+'</td><td>'+money(ohlc.low)+'</td><td>'+fmt(q.volume||0)+'</td><td><button type="button" data-remove="'+item.id+'">Remove</button></td></tr>';
  }).join('');
 }catch(error){status.textContent=error.message;}
}
document.getElementById('searchInstrument').addEventListener('click',searchInstrumentsUI);
document.getElementById('instrumentQuery').addEventListener('keydown',e=>{if(e.key==='Enter')searchInstrumentsUI();});
document.getElementById('searchRows').addEventListener('click',async e=>{
 const button=e.target.closest('[data-add]');if(!button)return;
 if(isDemo()){document.getElementById('searchStatus').textContent='Demo mode: sample instruments cannot be saved to your live Zerodha watchlist. Turn off Demo data to add real instruments.';return;}
 button.disabled=true;
 try{
  const response=await fetch('/api/watchlist/items',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({instrument_token:button.dataset.add,tradingsymbol:button.dataset.symbol,exchange:button.dataset.exchange})});
  const result=await response.json();if(!response.ok)throw new Error(result.error||'Could not add instrument.');
  document.getElementById('searchStatus').textContent='Added '+button.dataset.symbol+' to your watchlist.';
  await loadWatchlist();
 }catch(error){document.getElementById('searchStatus').textContent=error.message;button.disabled=false;}
});
document.getElementById('watchRows').addEventListener('click',async e=>{
 const button=e.target.closest('[data-remove]');if(!button)return;
 button.disabled=true;
 try{
  const response=await fetch('/api/watchlist/items/'+button.dataset.remove,{method:'DELETE'});
  const result=await response.json();if(!response.ok)throw new Error(result.error||'Could not remove instrument.');
  await loadWatchlist();
 }catch(error){document.getElementById('watchStatus').textContent=error.message;button.disabled=false;}
});


function setupNavigation(){
 const sections=[...document.querySelectorAll('main section')];
 const heading=s=>(s.querySelector('h2')?.textContent||'').trim();
 const groups={
  overview:sections.filter(s=>s.id!=='aiAnalystSection'),
  market:sections.filter(s=>/Marketwatch/i.test(heading(s))),
  charts:sections.filter(s=>/Market history|Technical indicators/i.test(heading(s))),
  portfolio:sections.filter(s=>/Portfolio analytics|Equity holdings/i.test(heading(s))),
  activity:sections.filter(s=>/Account intelligence/i.test(heading(s))),
  funds:sections.filter(s=>/Account intelligence/i.test(heading(s))),
  performance:sections.filter(s=>/Portfolio performance/i.test(heading(s))),
  ai:sections.filter(s=>s.id==='aiAnalystSection')
 };
 const pageTitles={overview:'Overview',market:'Marketwatch',charts:'Charts & indicators',portfolio:'Portfolio',activity:'Orders & trades',funds:'Funds & account',performance:'Performance',ai:'AI Analyst'};
 function show(page){
  if(!Object.prototype.hasOwnProperty.call(groups,page))page='overview';
  const selected=groups[page];
  sections.forEach(s=>{s.hidden=!selected.includes(s);s.style.display=selected.includes(s)?'block':'none';});
  document.querySelectorAll('.app-sidebar .nav-link[data-page]').forEach(button=>{
   const active=button.dataset.page===page;
   button.classList.toggle('active',active);
   button.setAttribute('aria-current',active?'page':'false');
   button.setAttribute('aria-selected',active?'true':'false');
  });
  const pageTitle=document.getElementById('pageTitle');
  if(pageTitle)pageTitle.textContent=pageTitles[page];
  document.documentElement.dataset.aquilaPage=page;
  if(page==='portfolio'&&typeof renderPortfolioCharts==='function')renderPortfolioCharts(window.aquilaHoldings||[]);
  if(page==='charts'&&document.getElementById('chartSymbol')?.value)loadHistory();
 }
 // Bind directly to each button so tab selection does not depend on event delegation.
 document.querySelectorAll('.app-sidebar .nav-link[data-page]').forEach(button=>{
  button.addEventListener('click',event=>{
   event.preventDefault();
   show(button.dataset.page);
  });
  button.addEventListener('keydown',event=>{
   if(event.key==='Enter'||event.key===' '){event.preventDefault();show(button.dataset.page);}
  });
 });
 show('overview');
}

document.getElementById('refresh').addEventListener('click',load);
document.getElementById('demoMode').addEventListener('change',()=>{load();loadWatchlist();loadResource();});
applyQuickChartRange();
load();loadResource();
loadWatchlist();
loadSnapshots();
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

    if ((url.pathname === "/dashboard" || url.pathname.startsWith("/api/")) && (request.method === "GET" || (url.pathname.startsWith("/api/") && request.method === "POST" && ["/api/portfolio/snapshot","/api/watchlist/items","/api/ai/ask","/api/ai/summarize","/api/ai/chat/reset"].includes(url.pathname)) || (url.pathname.startsWith("/api/watchlist/items/") && request.method === "DELETE"))) {
      const authFailure = dashboardAuth(request, env);
      if (authFailure) return authFailure;

      if (!env.KITE_DB) {
        return json({ error: "AQUILA D1 database binding KITE_DB is unavailable." }, 503);
      }
      // AI demo mode and saved-chat operations do not require Zerodha credentials.
      // Live portfolio requests validate Zerodha credentials in the relevant Kite API helpers.


       if(url.pathname==="/api/ai/chat"&&request.method==="GET"){
         try{return json({chat:await getAquilaChat(env)});}catch(error){return json({error:"Unable to load saved AI conversation."},500);}
       }
       if(url.pathname==="/api/ai/chat/reset"&&request.method==="POST"){
         try{return json({chat:await saveAquilaChat(env,{summary:"",messages:[],exchangeCount:0})});}catch(error){return json({error:"Unable to reset saved AI conversation."},500);}
       }
      if(url.pathname==="/api/ai/summarize"&&request.method==="POST"){
         try{return json(await summarizeAquilaChat(env,await request.json()));}catch(error){return json({error:error.message||"Unable to summarize conversation."},400);}
       }
       if(url.pathname==="/api/ai/ask"&&request.method==="POST"){
        try{return json(await askAquilaAI(env,await request.json()));}
        catch(error){const message=error instanceof Error?error.message:"AI analysis failed.";const status=message.includes("expired")||message.includes("reconnect")?401:message.includes("up to 1,200")?400:502;return json({error:message},status);}
      }

      if(url.pathname==="/api/instruments/search"&&request.method==="GET"){
        try{return json({results:await searchInstruments(env,url.searchParams.get("q"),url.searchParams.get("exchange")||"NSE")});}
        catch(error){return json({error:error instanceof Error?error.message:"Instrument search failed."},502);}
      }
      if(url.pathname==="/api/watchlist"&&request.method==="GET"){
        try{return json(await getWatchlist(env));}
        catch(error){return json({error:error instanceof Error?error.message:"Unable to load watchlist."},502);}
      }
      if(url.pathname==="/api/watchlist/items"&&request.method==="POST"){
        try{const body=await request.json();return json(await addWatchlistItem(env,body));}
        catch(error){return json({error:error instanceof Error?error.message:"Unable to add instrument."},400);}
      }
      if(url.pathname.startsWith("/api/watchlist/items/")&&request.method==="DELETE"){
        try{return json(await removeWatchlistItem(env,url.pathname.split("/").pop()));}
        catch(error){return json({error:error instanceof Error?error.message:"Unable to remove instrument."},400);}
      }

      if (url.pathname === "/api/portfolio/snapshots" && request.method === "GET") {
        try { return json(await getPortfolioSnapshots(env)); }
        catch { return json({ error: "Unable to load saved portfolio snapshots." }, 502); }
      }
      if (url.pathname === "/api/portfolio/snapshot" && request.method === "POST") {
        try { return json(await savePortfolioSnapshot(env)); }
        catch (error) {
          const message = error instanceof Error ? error.message : "Unable to save portfolio snapshot.";
          return json({ error: message }, message.includes("expired") || message.includes("reconnect") ? 401 : 502);
        }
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
          const instrumentToken = url.searchParams.get("instrument_token") || "";
          const symbol = url.searchParams.get("symbol") || "";
          const exchange = url.searchParams.get("exchange") || "";
          const days = url.searchParams.get("days") || "90";
          const interval = url.searchParams.get("interval") || "day";
          const from = url.searchParams.get("from") || "";
          const to = url.searchParams.get("to") || "";
          return json(await getHistoricalPrices(env, instrumentToken, symbol, exchange, days, interval, from, to));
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
            "content-security-policy": "default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'unsafe-inline'; connect-src 'self' https://cdn.jsdelivr.net; base-uri 'none'; frame-ancestors 'none'"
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