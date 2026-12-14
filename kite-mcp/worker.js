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
*{box-sizing:border-box}body{margin:0;background:#f4f7fb;color:#182235;font:15px/1.5 Inter,ui-sans-serif,system-ui,-apple-system,sans-serif}main{width:min(1180px,calc(100% - 40px));margin:30px auto;padding:0 0 24px}.top{display:flex;justify-content:space-between;align-items:center;gap:18px;margin-bottom:26px}.brand{font-size:25px;letter-spacing:-.8px;font-weight:850}.muted{color:#66758a;font-size:14px;line-height:1.6}.pill{background:#e8f6f1;color:#087f5b;padding:8px 13px;border-radius:999px;font-size:12px;font-weight:800;letter-spacing:.35px;white-space:nowrap}.panel{background:#fff;border:1px solid #e5eaf1;border-radius:20px;padding:26px;margin-bottom:18px;box-shadow:0 8px 28px rgba(24,34,53,.045)}h1{font-size:27px;letter-spacing:-.7px;margin:0 0 7px}h2{font-size:19px;letter-spacing:-.3px;margin:0}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:22px 0 18px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}.field{min-width:0;border:1px solid #e4eaf1;border-radius:15px;padding:17px;background:linear-gradient(180deg,#fff,#fcfdff)}.rule{display:flex;align-items:center;gap:10px;cursor:pointer;margin:0 0 14px}.rule>input,.logic-choice input{width:17px;height:17px;accent-color:#0b8f69;flex:0 0 auto}.rule .head{flex:1;margin:0}.logic-choice{display:flex;align-items:flex-start;gap:9px;margin:12px 0;cursor:pointer;font-size:13px;color:#475569;font-weight:650}.head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:11px;font-weight:750;font-size:14px;color:#344256}.tag{font-size:11px;color:#64748b;background:#f1f5f9;border-radius:999px;padding:5px 9px;white-space:nowrap;font-weight:700}label{display:block;font-size:12px;color:#64748b;font-weight:700;margin:0 0 7px}input,select{width:100%;min-width:0;padding:12px 13px;border:1px solid #d6dee8;border-radius:11px;background:#fff;color:#182235;font:15px system-ui;outline:none;transition:border-color .15s,box-shadow .15s}input:focus,select:focus{border-color:#1684d8;box-shadow:0 0 0 3px rgba(22,132,216,.12)}.field .pair{margin:0;gap:9px}.field .pair input{padding:11px}.field select{padding:12px}.field p{margin:13px 0 0}.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:20px}button{border:0;border-radius:12px;padding:13px 19px;background:#087f67;color:white;font-weight:750;font-size:14px;cursor:pointer;box-shadow:0 5px 12px rgba(8,127,103,.16);transition:transform .15s,background .15s}button:hover{background:#066b57;transform:translateY(-1px)}button.secondary{background:#edf2f7;color:#334155;box-shadow:none}button.secondary:hover{background:#e2e9f1}button:disabled{opacity:.55;cursor:wait;transform:none}.status{font-size:13px;color:#64748b;margin-top:14px;min-height:20px}.summary-head{display:flex;justify-content:space-between;align-items:center;gap:12px}.result{border:1px solid #e2e8f0;border-radius:10px;padding:13px;margin-top:9px}.rhead{display:flex;justify-content:space-between;gap:10px;font-weight:750}.match{color:#087f5b;background:#e8f5f1;border-radius:20px;padding:4px 8px;font-size:11px}.miss{color:#946200;background:#fff7df;border-radius:20px;padding:4px 8px;font-size:11px}.detail{font-size:12px;color:#475569;line-height:1.8;margin-top:7px}.empty{border:1px dashed #d6dee8;border-radius:14px;padding:26px;text-align:center;color:#64748b;background:#fbfcfe;margin-top:14px}.foot{text-align:center;color:#94a3b8;font-size:12px;margin:20px 0 10px}.rule-check:disabled{opacity:.35}@media(max-width:850px){main{width:min(100% - 28px,720px);margin:20px auto}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.panel{padding:21px}}@media(max-width:560px){main{width:calc(100% - 22px);margin:14px auto}.top{align-items:flex-start}.brand{font-size:22px}.pill{font-size:10px;padding:7px 9px}.panel{padding:17px;border-radius:16px}h1{font-size:23px}.pair,.grid{grid-template-columns:1fr}.actions button{width:100%}.field{padding:15px}}\n.aq-config-name{margin-top:22px}.aq-scan-actions{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-top:20px}.aq-scan-actions button{width:auto;min-height:48px}.aq-scan-actions #scan{flex:0 0 auto}.aq-scan-actions #saveConfig{flex:0 0 auto;margin:0}.aq-config-row+ .grid{max-width:100%;margin-top:16px!important}.aq-config-row+ .grid label{margin-bottom:9px}.aq-config-row+ .grid select{max-width:420px}@media(max-width:760px){.aq-config-row{grid-template-columns:minmax(0,1fr);gap:14px}.aq-config-save{width:100%;justify-self:stretch}.aq-config-row+ .grid{grid-template-columns:minmax(0,1fr)}}</style></head><body>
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

async function hasActiveKiteSession(env) {
  const row = await env.KITE_DB.prepare("SELECT encrypted_access_token, expires_at FROM kite_sessions WHERE id = 1").first();
  return Boolean(row?.encrypted_access_token && row.expires_at && new Date(row.expires_at).getTime() > Date.now());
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
async function summarizeAquilaSignals(env, body) {
  const signals = Array.isArray(body?.signals) ? body.signals.slice(0, 50) : [];
  const clean = signals.filter(x => /^[A-Z0-9&._-]{1,30}$/.test(String(x?.ticker || ""))).map(x => ({ ticker: String(x.ticker), matched: Math.max(0, Math.min(5, Number(x.matched) || 0)), rsi: Number.isFinite(Number(x.rsi)) ? Number(x.rsi) : null, conditions: Array.isArray(x.conditions) ? x.conditions.filter(v => ["RSI","MACD","EMA","Bollinger","VWAP"].includes(v)).slice(0,5) : [] }));
  if (!clean.length) return { summary: "No matching tickers", tickers: [], generatedAt: new Date().toISOString() };
  const instructions = "You are AQUILA, a read-only technical-signal summarizer. Rank the supplied matching tickers by strongest indicator confluence (more matched conditions first). Return ONLY ticker symbols, comma-separated, maximum five tickers. Do not include prices, reasons, prose, markdown, or investment advice. Never add a ticker not supplied. If input is empty return NONE.";
  const output = await callAquilaText(env, instructions, JSON.stringify(clean), 80);
  const allowed = new Set(clean.map(x => x.ticker));
  const tickers = [...new Set(output.toUpperCase().match(/[A-Z0-9&._-]{1,30}/g) || [])].filter(x => allowed.has(x)).slice(0,5);
  return { summary: tickers.length ? tickers.join(", ") : "No matching tickers", tickers, generatedAt: new Date().toISOString() };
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



async function ensureAquilaDataCache(env){await env.KITE_DB.prepare("CREATE TABLE IF NOT EXISTS aquila_data_cache(cache_key TEXT PRIMARY KEY,cache_value TEXT NOT NULL,expires_at INTEGER NOT NULL,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();await env.KITE_DB.prepare("CREATE TABLE IF NOT EXISTS aquila_cache_metrics(metric_key TEXT PRIMARY KEY,metric_value INTEGER NOT NULL DEFAULT 0,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();}
async function recordAquilaCacheMetric(env,key,amount=1){try{await env.KITE_DB.prepare("INSERT INTO aquila_cache_metrics(metric_key,metric_value) VALUES(?,?) ON CONFLICT(metric_key) DO UPDATE SET metric_value=metric_value+excluded.metric_value,updated_at=CURRENT_TIMESTAMP").bind(key,amount).run();}catch(error){console.warn("KiteRunner cache metric skipped:",error?.message||error);}}
async function getAquilaCachedValue(env,key){try{await ensureAquilaDataCache(env);const row=await env.KITE_DB.prepare("SELECT cache_value,expires_at FROM aquila_data_cache WHERE cache_key=?").bind(key).first();if(!row){await recordAquilaCacheMetric(env,"misses");return null;}if(Number(row.expires_at)<=Date.now()){await env.KITE_DB.prepare("DELETE FROM aquila_data_cache WHERE cache_key=?").bind(key).run();await recordAquilaCacheMetric(env,"misses");return null;}await recordAquilaCacheMetric(env,"hits");return JSON.parse(row.cache_value);}catch(error){console.warn("KiteRunner cache read bypassed:",error?.message||error);return null;}}
async function putAquilaCachedValue(env,key,value,ttlMs){try{const encoded=JSON.stringify(value);if(encoded.length>1500000)return false;await ensureAquilaDataCache(env);await env.KITE_DB.prepare("INSERT INTO aquila_data_cache(cache_key,cache_value,expires_at,updated_at) VALUES(?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(cache_key) DO UPDATE SET cache_value=excluded.cache_value,expires_at=excluded.expires_at,updated_at=CURRENT_TIMESTAMP").bind(key,encoded,Date.now()+ttlMs).run();await recordAquilaCacheMetric(env,"writes");return true;}catch(error){console.warn("KiteRunner cache write bypassed:",error?.message||error);return false;}}
async function readKiteRunnerCacheStats(env){await ensureAquilaDataCache(env);const [summary,metrics,groups]=await Promise.all([env.KITE_DB.prepare("SELECT COUNT(*) AS entries,COALESCE(SUM(LENGTH(cache_value)),0) AS bytes,MIN(expires_at) AS next_expiry,MAX(updated_at) AS last_refresh FROM aquila_data_cache").first(),env.KITE_DB.prepare("SELECT metric_key,metric_value FROM aquila_cache_metrics").all(),env.KITE_DB.prepare("SELECT CASE WHEN cache_key LIKE 'instrument-master:%' THEN 'Instrument masters' ELSE 'Historical candles' END AS category,COUNT(*) AS entries,COALESCE(SUM(LENGTH(cache_value)),0) AS bytes FROM aquila_data_cache GROUP BY category").all()]);const m=Object.fromEntries((metrics.results||[]).map(x=>[x.metric_key,Number(x.metric_value)||0]));const hits=m.hits||0,misses=m.misses||0;return {entries:Number(summary?.entries)||0,bytes:Number(summary?.bytes)||0,nextExpiry:summary?.next_expiry?new Date(Number(summary.next_expiry)).toISOString():null,lastRefresh:summary?.last_refresh||null,hits,misses,writes:m.writes||0,hitRate:hits+misses?Math.round(hits/(hits+misses)*100):0,groups:groups.results||[],measuredAt:new Date().toISOString()};}
async function loadCachedInstrumentData(env,key,exchange,parser,ttlMs=86400000){const cached=await getAquilaCachedValue(env,key);if(cached!==null)return {data:cached,cacheHit:true};const credentials=await aquilaCredentials(env),accessToken=await getStoredAccessToken(env),response=await fetch("https://api.kite.trade/instruments/"+exchange,{headers:{"X-Kite-Version":"3","Authorization":"token "+credentials.apiKey+":"+accessToken},signal:AbortSignal.timeout(25000)});if(!response.ok)throw new Error("Unable to load "+exchange+" instruments from Zerodha.");const data=parser(await response.text());await putAquilaCachedValue(env,key,data,ttlMs);return {data,cacheHit:false};}
const NIFTY50_SYMBOLS = new Set(["ADANIENT","ADANIPORTS","APOLLOHOSP","ASIANPAINT","AXISBANK","BAJAJ-AUTO","BAJAJFINSV","BAJFINANCE","BEL","BHARTIARTL","BSE","CIPLA","COALINDIA","DRREDDY","EICHERMOT","ETERNAL","GRASIM","HCLTECH","HDFCBANK","HDFCLIFE","HINDALCO","HINDUNILVR","ICICIBANK","INDIGO","INFY","ITC","JIOFIN","JSWSTEEL","KOTAKBANK","LT","M&M","MARUTI","MAXHEALTH","NESTLEIND","NTPC","ONGC","POWERGRID","RELIANCE","SBILIFE","SBIN","SHRIRAMFIN","SUNPHARMA","TATACONSUM","TATASTEEL","TCS","TECHM","TITAN","TMPV","TRENT","ULTRACEMCO"]);
const NIFTY_BANK_SYMBOLS = new Set(["AUBANK","AXISBANK","BANKBARODA","CANBK","FEDERALBNK","HDFCBANK","ICICIBANK","IDFCFIRSTB","INDUSINDBK","KOTAKBANK","PNB","SBIN","UNIONBANK","YESBANK"]);
const INDEX_EQUITY_SYMBOLS = new Set([...NIFTY50_SYMBOLS,...NIFTY_BANK_SYMBOLS]);
async function getCachedIndexEquities(env){return loadCachedInstrumentData(env,"instrument-master:NSE:index-equities:v1","NSE",csv=>{const found=new Map(),lines=csv.split(/\r?\n/);for(let i=1;i<lines.length;i++){const f=lines[i].split(","),symbol=(f[2]||"").replace(/^"|"$/g,"");if(INDEX_EQUITY_SYMBOLS.has(symbol)&&f[0])found.set(symbol,{instrumentToken:f[0],tradingsymbol:symbol,exchange:"NSE"});}return [...found.values()];},86400000);}
async function getNifty50Instruments(env){const {data}=await getCachedIndexEquities(env),bySymbol=new Map(data.map(x=>[x.tradingsymbol,x]));return [...NIFTY50_SYMBOLS].map(x=>bySymbol.get(x)).filter(Boolean);}
async function getNiftyBankInstruments(env){const {data}=await getCachedIndexEquities(env),bySymbol=new Map(data.map(x=>[x.tradingsymbol,x]));return [...NIFTY_BANK_SYMBOLS].map(x=>bySymbol.get(x)).filter(Boolean);}
async function getIndexFutureInstrument(env,index){const underlying=index==="banknifty"?"BANKNIFTY":index==="nifty"?"NIFTY":"";if(!underlying)throw new Error("Unsupported index future.");const {data}=await loadCachedInstrumentData(env,"instrument-master:NFO:index-futures:v1","NFO",csv=>{const rows=[],lines=csv.split(/\r?\n/);for(let i=1;i<lines.length;i++){const f=lines[i].split(","),token=f[0],symbol=(f[2]||"").replace(/^"|"$/g,""),name=(f[3]||"").replace(/^"|"$/g,""),expiry=(f[5]||"").replace(/^"|"$/g,""),type=(f[9]||"").replace(/^"|"$/g,"");if(token&&(name==="NIFTY"||name==="BANKNIFTY")&&type==="FUT"&&expiry)rows.push({instrumentToken:token,tradingsymbol:symbol,exchange:"NFO",expiry,underlying:name});}return rows;},21600000);const today=indiaClock().date,contracts=data.filter(x=>x.underlying===underlying&&x.expiry>=today).sort((a,b)=>a.expiry.localeCompare(b.expiry));if(!contracts.length)throw new Error("No unexpired "+underlying+" futures contract found in Zerodha NFO instruments.");return contracts[0];}
async function commodityFutureInstruments(env){const {data}=await loadCachedInstrumentData(env,"instrument-master:MCX:commodity-futures:v1","MCX",csv=>{const today=indiaClock().date,rows=csv.split(/\r?\n/),map=new Map();for(let i=1;i<rows.length;i++){const f=rows[i].split(","),expiry=(f[5]||"").replace(/^"|"$/g,""),type=(f[9]||"").replace(/^"|"$/g,""),under=(f[3]||"").replace(/^"|"$/g,"");if(!f[0]||type!=="FUT"||expiry<today)continue;const old=map.get(under);if(!old||expiry<old.expiry)map.set(under,{instrumentToken:f[0],tradingsymbol:(f[2]||"").replace(/^"|"$/g,""),exchange:"MCX",expiry,underlying:under});}return [...map.values()];},21600000);return data;}
async function getHistoricalPrices(env, instrumentToken, symbol, exchange, days, interval = "day", fromValue = "", toValue = "", skipCache = false) {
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
  const intervalMs = ({minute:60000,"3minute":180000,"5minute":300000,"10minute":600000,"15minute":900000,"30minute":1800000,"60minute":3600000,day:86400000})[interval];
  from = new Date(Math.floor(from.getTime()/86400000)*86400000);
  to = new Date(Math.floor(to.getTime()/intervalMs)*intervalMs);
  const params = { from: formatKiteDate(from), to: formatKiteDate(to), interval };
  const cacheKey = "history:v1:"+instrumentToken+":"+interval+":"+params.from+":"+params.to;
  if(!skipCache){const cached = await getAquilaCachedValue(env,cacheKey);
  if(cached && Array.isArray(cached.candles)) return {...cached,symbol,exchange,interval,cacheHit:true};}
  const payload = await kiteGet(env, "/instruments/historical/" + instrumentToken + "/" + interval, params);
  if (!Array.isArray(payload?.candles)) throw new Error("Zerodha returned no historical candle data for this holding.");
  const result = {symbol,exchange,interval,from:params.from,to:params.to,candles:payload.candles.map(c=>({date:c[0],open:Number(c[1]),high:Number(c[2]),low:Number(c[3]),close:Number(c[4]),volume:Number(c[5]||0)})),fetchedAt:new Date().toISOString(),cacheHit:false};
  const cacheTtl = ({minute:20000,"3minute":30000,"5minute":45000,"10minute":60000,"15minute":90000,"30minute":120000,"60minute":180000,day:43200000})[interval];
  if(!skipCache)await putAquilaCachedValue(env,cacheKey,result,cacheTtl);
  return result;
}

async function sendAquilaNtfy(env, body) {
  const message = String(body?.message || "").trim();
  if (!message || message.length > 3500) throw new Error("Notification message must contain 1–3,500 characters.");
  const response = await fetch("https://ntfy.sh/" + await getNtfyTopic(env), {
    method: "POST",
    headers: { "Content-Type": "text/plain; charset=utf-8", "Title": "KiteRunner · Scan results", "Priority": "default", "Tags": "chart_with_upwards_trend" },
    body: message,
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) { const detail = (await response.text()).slice(0, 300); throw new Error("ntfy returned HTTP " + response.status + (detail ? ": " + detail : "")); }
  return { sent: true };
}


async function ensureAquilaRunTable(env){await env.KITE_DB.prepare("CREATE TABLE IF NOT EXISTS aquila_run_monitor(id TEXT PRIMARY KEY,status TEXT NOT NULL,universe TEXT,timeframe TEXT,started_at TEXT NOT NULL,finished_at TEXT,total INTEGER NOT NULL DEFAULT 0,completed INTEGER NOT NULL DEFAULT 0,exact_matches INTEGER NOT NULL DEFAULT 0,near_matches INTEGER NOT NULL DEFAULT 0,error_count INTEGER NOT NULL DEFAULT 0,summary TEXT,error_message TEXT,updated_at TEXT DEFAULT CURRENT_TIMESTAMP)").run();}
async function writeAquilaRun(env,b){await ensureAquilaRunTable(env);const id=String(b.runId||"");if(!/^[A-Za-z0-9_-]{8,80}$/.test(id))throw Error("Invalid run identifier.");const status=["running","complete","failed"].includes(b.status)?b.status:"running",n=v=>Math.max(0,Math.min(100000,Math.floor(Number(v)||0)));await env.KITE_DB.prepare("INSERT INTO aquila_run_monitor(id,status,universe,timeframe,started_at,finished_at,total,completed,exact_matches,near_matches,error_count,summary,error_message,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET status=excluded.status,finished_at=COALESCE(excluded.finished_at,aquila_run_monitor.finished_at),total=excluded.total,completed=excluded.completed,exact_matches=excluded.exact_matches,near_matches=excluded.near_matches,error_count=excluded.error_count,summary=excluded.summary,error_message=excluded.error_message,updated_at=CURRENT_TIMESTAMP").bind(id,status,String(b.universe||"").slice(0,40),String(b.timeframe||"").slice(0,20),String(b.startedAt||new Date().toISOString()),b.finishedAt||null,n(b.total),n(b.completed),n(b.exactMatches),n(b.nearMatches),n(b.errorCount),String(b.summary||"").slice(0,1000),String(b.errorMessage||"").slice(0,500)||null).run();return {saved:true};}
async function readAquilaRuns(env){await ensureAquilaRunTable(env);await ensureScheduleTables(env);const manual=await env.KITE_DB.prepare("SELECT id,status,universe,timeframe,started_at,finished_at,total,completed,exact_matches,near_matches,error_count,summary,error_message FROM aquila_run_monitor ORDER BY started_at DESC LIMIT 25").all(),setups=await listScanSetups(env),byId=new Map(setups.map(x=>[x.id,x])),scheduled=await env.KITE_DB.prepare("SELECT id,setup_id,run_key,status,summary,created_at,total,checked,exact_count,near_count,error_count,notification_status,notification_error,near_symbols FROM aquila_scan_runs ORDER BY created_at DESC LIMIT 50").all(),a=(manual.results||[]).map(x=>({...x,source:"Manual"})),b=(scheduled.results||[]).map(x=>{const q=byId.get(x.setup_id),t=Number(x.run_key);return {id:"scheduled-"+x.id,setup_id:x.setup_id,setup_name:q?.name||"Scheduled",status:x.status,universe:q?.config?.universe||q?.name||"Scheduled",timeframe:q?.config?.timeframe||"—",started_at:Number.isFinite(t)&&t>0?new Date(t*60000).toISOString():x.created_at,finished_at:x.created_at,total:x.total||0,completed:x.checked||0,exact_matches:x.exact_count??(x.summary||"").split(",").filter(Boolean).length,near_matches:x.near_count||0,error_count:x.error_count||(x.status==="failed"?1:0),summary:x.summary||"",near_symbols:x.near_symbols||"",notification_status:x.notification_status||"not_sent",notification_error:x.notification_error||"",error_message:x.status==="failed"?x.summary||"Scheduled run failed":x.notification_error||null,source:"Scheduled"};}),runs=[...a,...b].sort((x,y)=>Date.parse(y.started_at)-Date.parse(x.started_at)).slice(0,40);return {current:runs.find(x=>x.status==="running")||runs[0]||null,runs};}
let aquilaScheduleSchemaPromise;
async function ensureScheduleTables(env){
 if(aquilaScheduleSchemaPromise)return aquilaScheduleSchemaPromise;
 aquilaScheduleSchemaPromise=(async()=>{
  await env.KITE_DB.prepare("CREATE TABLE IF NOT EXISTS aquila_scan_setups(id TEXT PRIMARY KEY,name TEXT NOT NULL,config_json TEXT NOT NULL,enabled INTEGER NOT NULL DEFAULT 1,created_at TEXT DEFAULT CURRENT_TIMESTAMP,updated_at TEXT DEFAULT CURRENT_TIMESTAMP)").run();
  await env.KITE_DB.prepare("CREATE TABLE IF NOT EXISTS aquila_scan_configs(id TEXT PRIMARY KEY,name TEXT NOT NULL,config_json TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP,updated_at TEXT DEFAULT CURRENT_TIMESTAMP)").run();
  await env.KITE_DB.prepare("CREATE TABLE IF NOT EXISTS aquila_system_state(key TEXT PRIMARY KEY,value TEXT NOT NULL,updated_at TEXT DEFAULT CURRENT_TIMESTAMP)").run();
  const legacy=await env.KITE_DB.prepare("SELECT id,name,config_json FROM aquila_scan_setups").all();
  for(const row of legacy.results||[]){let saved;try{saved=JSON.parse(row.config_json)}catch{continue;}if(saved.configId)continue;const configId="cfg_"+row.id,scanner={universe:saved.universe||"holdings",timeframe:saved.timeframe||"5minute",logic:saved.logic||"AND",rules:saved.rules||{}},schedule=saved.schedule||{enabled:true,everyMinutes:30,start:"09:00",end:"18:00",days:[1,2,3,4,5]};await env.KITE_DB.prepare("INSERT OR IGNORE INTO aquila_scan_configs(id,name,config_json) VALUES(?,?,?)").bind(configId,row.name,JSON.stringify(scanner)).run();await env.KITE_DB.prepare("UPDATE aquila_scan_setups SET config_json=? WHERE id=?").bind(JSON.stringify({configId,schedule}),row.id).run();}
  await env.KITE_DB.prepare("CREATE TABLE IF NOT EXISTS aquila_scan_runs(id INTEGER PRIMARY KEY AUTOINCREMENT,setup_id TEXT NOT NULL,run_key TEXT NOT NULL,status TEXT NOT NULL,summary TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(setup_id,run_key))").run();
  const runCols=await env.KITE_DB.prepare("PRAGMA table_info(aquila_scan_runs)").all(),runColNames=new Set((runCols.results||[]).map(x=>x.name));for(const [name,definition] of [["total","INTEGER NOT NULL DEFAULT 0"],["checked","INTEGER NOT NULL DEFAULT 0"],["exact_count","INTEGER NOT NULL DEFAULT 0"],["near_count","INTEGER NOT NULL DEFAULT 0"],["error_count","INTEGER NOT NULL DEFAULT 0"],["notification_status","TEXT NOT NULL DEFAULT 'not_sent'"],["notification_error","TEXT"],["near_symbols","TEXT"],["notification_attempts","INTEGER NOT NULL DEFAULT 0"],["scan_cursor","INTEGER NOT NULL DEFAULT 0"],["hits_json","TEXT"],["near_hits_json","TEXT"]])if(!runColNames.has(name))await env.KITE_DB.prepare("ALTER TABLE aquila_scan_runs ADD COLUMN "+name+" "+definition).run();
  const topicRow=await env.KITE_DB.prepare("SELECT value FROM aquila_system_state WHERE key='ntfy_topic'").first();if(!topicRow||topicRow.value==="aq-c796a34b39ec9883e1ba9b59c9086084249128d22c57d4d6"){const bytes=crypto.getRandomValues(new Uint8Array(24)),topic="aq-"+[...bytes].map(x=>x.toString(16).padStart(2,"0")).join("");await env.KITE_DB.prepare("INSERT INTO aquila_system_state(key,value) VALUES('ntfy_topic',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=CURRENT_TIMESTAMP").bind(topic).run();}
 })();
 try{await aquilaScheduleSchemaPromise;}catch(error){aquilaScheduleSchemaPromise=null;throw error;}
}
async function getTelegramSettings(env){await ensureScheduleTables(env);const rows=await env.KITE_DB.prepare("SELECT key,value FROM aquila_system_state WHERE key IN ('telegram_bot_token_enc','telegram_chat_id_enc')").all(),values=Object.fromEntries((rows.results||[]).map(x=>[x.key,x.value]));return {token:values.telegram_bot_token_enc?await decryptToken(values.telegram_bot_token_enc,env.AQUILA_CREDENTIALS_KEY):"",chatId:values.telegram_chat_id_enc?await decryptToken(values.telegram_chat_id_enc,env.AQUILA_CREDENTIALS_KEY):"",configured:Boolean(values.telegram_bot_token_enc&&values.telegram_chat_id_enc)};}
async function saveTelegramSettings(env,body){await ensureScheduleTables(env);const token=String(body?.botToken||"").trim();let chatId=String(body?.chatId||"").trim();if(!/^\d{6,12}:[A-Za-z0-9_-]{20,}$/.test(token))throw Error("Enter a valid Telegram bot token from BotFather.");if(chatId&&!/^-?\d{1,20}$/.test(chatId))throw Error("Enter a valid numeric Telegram chat ID.");const check=await fetch("https://api.telegram.org/bot"+token+"/getMe",{signal:AbortSignal.timeout(10000)}),payload=await check.json().catch(()=>null);if(!check.ok||!payload?.ok)throw Error("Telegram could not validate this bot token: "+String(payload?.description||check.status).slice(0,180));if(!chatId){const ur=await fetch("https://api.telegram.org/bot"+token+"/getUpdates?limit=100",{signal:AbortSignal.timeout(10000)}),ud=await ur.json().catch(()=>null);if(!ur.ok||!ud?.ok)throw Error("Could not read Telegram updates. Open your bot, press Start, then try again.");const update=[...(ud.result||[])].reverse().find(x=>(x.message?.chat?.type==="private"||x.edited_message?.chat?.type==="private"));chatId=String(update?.message?.chat?.id||update?.edited_message?.chat?.id||"");if(!chatId)throw Error("No Telegram chat found yet. Open @"+(payload.result?.username||"your bot")+", press Start, then click Save again.");}const encryptedToken=await encryptToken(token,env.AQUILA_CREDENTIALS_KEY),encryptedChat=await encryptToken(chatId,env.AQUILA_CREDENTIALS_KEY);await env.KITE_DB.batch([env.KITE_DB.prepare("INSERT INTO aquila_system_state(key,value) VALUES('telegram_bot_token_enc',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=CURRENT_TIMESTAMP").bind(encryptedToken),env.KITE_DB.prepare("INSERT INTO aquila_system_state(key,value) VALUES('telegram_chat_id_enc',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=CURRENT_TIMESTAMP").bind(encryptedChat)]);return {configured:true,bot:payload.result?.username||null,chatId};}
async function sendAquilaAlert(env,message,title="AQUILA alert"){const cfg=await getTelegramSettings(env);if(!cfg.configured)throw Error("Telegram is not configured. Save your bot token and chat ID in Notification settings.");let lastError;for(let attempt=1;attempt<=2;attempt++){try{const r=await fetch("https://api.telegram.org/bot"+cfg.token+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:cfg.chatId,text:String(message).slice(0,3800),disable_web_page_preview:true}),signal:AbortSignal.timeout(15000)});const payload=await r.json().catch(()=>null);if(!r.ok||!payload?.ok)throw Error("Telegram API "+r.status+": "+String(payload?.description||"Message delivery failed").slice(0,180));return {sent:true,attempts:attempt,messageId:payload.result?.message_id};}catch(e){lastError=e;if(attempt<2)await new Promise(resolve=>setTimeout(resolve,500));}}throw lastError||Error("Telegram notification failed");}
function defaultScheduleConfig(){return {universe:"holdings",timeframe:"5minute",logic:"AND",rules:{rsi:{enabled:true,min:30,max:35,period:14},macd:{enabled:true,condition:"crossup",fast:12,slow:26,signal:9},ema:{enabled:true,condition:"above",period:5},bb:{enabled:true,condition:"lower",period:20,multiplier:2},vwap:{enabled:true,condition:"above"}},schedule:{enabled:true,everyMinutes:30,start:"09:00",end:"18:00",days:[1,2,3,4,5]}};}
async function listScanConfigs(env){await ensureScheduleTables(env);const r=await env.KITE_DB.prepare("SELECT id,name,config_json FROM aquila_scan_configs ORDER BY created_at").all();return (r.results||[]).map(x=>({...x,config:JSON.parse(x.config_json)}));}
async function saveScanConfig(env,b){await ensureScheduleTables(env);const name=String(b.name||"").trim().slice(0,60),c=b.config||{};if(!name)throw Error("Configuration name is required.");if(!["holdings","nifty50","banknifty","niftyfuture","bankniftyfuture","commodityfutures"].includes(c.universe))throw Error("Invalid instrument universe.");if(!["minute","3minute","5minute","10minute","15minute","30minute","60minute","day"].includes(c.timeframe))throw Error("Invalid timeframe.");if(!["AND","OR"].includes(c.logic))throw Error("Invalid logic.");if(!Object.values(c.rules||{}).some(x=>x.enabled))throw Error("Enable at least one indicator.");const id=String(b.id||("cfg_"+Math.random().toString(36).slice(2,14)));await env.KITE_DB.prepare("INSERT INTO aquila_scan_configs(id,name,config_json,updated_at) VALUES(?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET name=excluded.name,config_json=excluded.config_json,updated_at=CURRENT_TIMESTAMP").bind(id,name,JSON.stringify(c)).run();return {savedId:id,configs:await listScanConfigs(env)};}
async function listScanSetups(env){await ensureScheduleTables(env);const r=await env.KITE_DB.prepare("SELECT id,name,config_json,enabled FROM aquila_scan_setups ORDER BY created_at").all(),configs=await listScanConfigs(env),byId=new Map(configs.map(x=>[x.id,x]));return (r.results||[]).map(x=>{const raw=JSON.parse(x.config_json),saved=byId.get(raw.configId);return {...x,configId:raw.configId,configName:saved?.name||"Missing configuration",scannerConfig:saved?.config||{},schedule:raw.schedule||{},config:{...(saved?.config||{}),schedule:raw.schedule||{}}};});}
async function saveScanSetup(env,b){await ensureScheduleTables(env);const name=String(b.name||"").trim().slice(0,60),configId=String(b.configId||""),sc=b.schedule||{};if(!name)throw Error("Schedule name is required.");const cfg=await env.KITE_DB.prepare("SELECT id FROM aquila_scan_configs WHERE id=?").bind(configId).first();if(!cfg)throw Error("Select a saved scanner configuration.");if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(sc.start||"")||!/^([01]\d|2[0-3]):[0-5]\d$/.test(sc.end||""))throw Error("Invalid schedule time.");if(!Array.isArray(sc.days)||!sc.days.length||!Number.isInteger(+sc.everyMinutes)||+sc.everyMinutes<1||+sc.everyMinutes>1440)throw Error("Choose interval and active days.");const id=String(b.id||("s"+Math.random().toString(36).slice(2,14)));await env.KITE_DB.prepare("INSERT INTO aquila_scan_setups(id,name,config_json,enabled,updated_at) VALUES(?,?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET name=excluded.name,config_json=excluded.config_json,enabled=excluded.enabled,updated_at=CURRENT_TIMESTAMP").bind(id,name,JSON.stringify({configId,schedule:sc}),b.enabled===false?0:1).run();return {savedId:id,setups:await listScanSetups(env)};}
function indiaClock(d=new Date()){const p=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",weekday:"short",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(d),v=t=>p.find(x=>x.type===t)?.value;return {day:{Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6}[v("weekday")],minute:+v("hour")*60+(+v("minute")),date:new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata"}).format(d)};}
function scheduleDue(c,d){const s=c.schedule||{},x=indiaClock(d),start=+(s.start||"09:00").slice(0,2)*60+ +(s.start||"09:00").slice(3),end=+(s.end||"18:00").slice(0,2)*60+ +(s.end||"18:00").slice(3),n=Math.max(1,+s.everyMinutes||30);return s.enabled!==false&&(s.days||[]).includes(x.day)&&x.minute>=start&&x.minute<=end&&(x.minute-start)%n===0;}
async function notifyTokenExpired(env,clock){const key="token-alert:"+clock.date,old=await env.KITE_DB.prepare("SELECT value FROM aquila_system_state WHERE key=?").bind(key).first();if(old)return;await sendAquilaAlert(env,"Zerodha token is missing or expired. Reconnect from AQUILA to resume scheduled scans.","AQUILA · Reconnect Zerodha");await env.KITE_DB.prepare("INSERT OR IGNORE INTO aquila_system_state(key,value) VALUES(?,?)").bind(key,"sent").run();}
const AQUILA_PORTAL_URL="https://kite-mcp-auth.shirsh3.workers.dev/dashboard";
const AQUILA_LOGIN_URL="https://kite-mcp-auth.shirsh3.workers.dev/zerodha/login";
function indiaDateTimeParts(date=new Date()){const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(date);return Object.fromEntries(parts.filter(x=>x.type!=="literal").map(x=>[x.type,x.value]));}
function tokenLoginReminderMessage(){return "AQUILA · Zerodha daily login reminder\\nYour Zerodha access token expires around 6:00 AM IST. Log in again to resume live portfolio data and scheduled scans.\\n\\nLogin: "+AQUILA_LOGIN_URL+"\\nPortal: "+AQUILA_PORTAL_URL;}
async function sendTokenLoginReminder(env){return sendAquilaAlert(env,tokenLoginReminderMessage(),"AQUILA · Zerodha login");}
async function scheduledTokenLoginReminder(env,now=new Date()){const clock=indiaDateTimeParts(now);if(clock.hour!=="06"||clock.minute!=="00")return {checked:false};const key="token-login-reminder:"+clock.year+"-"+clock.month+"-"+clock.day,old=await env.KITE_DB.prepare("SELECT value FROM aquila_system_state WHERE key=?").bind(key).first();if(old)return {checked:true,alreadySent:true};if(await hasActiveKiteSession(env)){await env.KITE_DB.prepare("INSERT OR IGNORE INTO aquila_system_state(key,value) VALUES(?,?)").bind(key,"active-session").run();return {checked:true,skipped:true};}await sendTokenLoginReminder(env);await env.KITE_DB.prepare("INSERT OR IGNORE INTO aquila_system_state(key,value) VALUES(?,?)").bind(key,"sent").run();return {checked:true,sent:true};}
async function scheduledAquila(env,options={}){await ensureScheduleTables(env);const now=new Date(),clock=indiaClock(now),session=await env.KITE_DB.prepare("SELECT expires_at FROM kite_sessions WHERE id=1").first(),setups=await listScanSetups(env);if(!session?.expires_at||new Date(session.expires_at)<=now){for(const setup of setups){if(setup.enabled&&(scheduleDue(setup.config,now)||setup.id===options.forceSetupId)){const runKey=options.forceSetupId===setup.id?"manual-"+Date.now():String(Math.floor(now.getTime()/60000));await env.KITE_DB.prepare("INSERT OR IGNORE INTO aquila_scan_runs(setup_id,run_key,status,summary) VALUES(?,?,?,?)").bind(setup.id,runKey,"failed","Skipped: Zerodha access token missing or expired. Reconnect required.").run();}}await notifyTokenExpired(env,clock);return;}for(const setup of setups){if(!setup.enabled&&setup.id!==options.forceSetupId)continue;const pending=await env.KITE_DB.prepare("SELECT run_key,summary,notification_attempts FROM aquila_scan_runs WHERE setup_id=? AND status='complete' AND notification_status='failed' AND exact_count>0 ORDER BY id DESC LIMIT 1").bind(setup.id).first();if(pending&&(Number(pending.notification_attempts)||0)<3){try{const names=String(pending.summary||"").split(",").map(x=>x.trim()).filter(Boolean),message=names.join(",");await sendAquilaAlert(env,message,"AQUILA · AND matches");await env.KITE_DB.prepare("UPDATE aquila_scan_runs SET notification_status='sent',notification_error=NULL,notification_attempts=notification_attempts+1 WHERE setup_id=? AND run_key=? AND notification_status='failed'").bind(setup.id,pending.run_key).run();}catch(e){await env.KITE_DB.prepare("UPDATE aquila_scan_runs SET notification_attempts=notification_attempts+1,notification_error=? WHERE setup_id=? AND run_key=?").bind(String(e.message||e).slice(0,400),setup.id,pending.run_key).run();}}let active=await env.KITE_DB.prepare("SELECT * FROM aquila_scan_runs WHERE setup_id=? AND status='running' ORDER BY id DESC LIMIT 1").bind(setup.id).first();if(!active&&setup.id!==options.forceSetupId&&!scheduleDue(setup.config,now))continue;let runKey=active?.run_key||(options.runKey&&options.forceSetupId===setup.id?options.runKey:(options.forceSetupId===setup.id?"manual-"+Date.now():String(Math.floor(now.getTime()/60000))));if(!active){const seen=await env.KITE_DB.prepare("SELECT id FROM aquila_scan_runs WHERE setup_id=? AND run_key=?").bind(setup.id,runKey).first();if(seen)continue;await env.KITE_DB.prepare("INSERT INTO aquila_scan_runs(setup_id,run_key,status,summary) VALUES(?,?,?,?)").bind(setup.id,runKey,"running","Scan started").run();active=await env.KITE_DB.prepare("SELECT * FROM aquila_scan_runs WHERE setup_id=? AND run_key=?").bind(setup.id,runKey).first();}try{const instruments=setup.config.universe==="commodityfutures"?await commodityFutureInstruments(env):setup.config.universe==="nifty50"?await getNifty50Instruments(env):setup.config.universe==="banknifty"?await getNiftyBankInstruments(env):setup.config.universe==="niftyfuture"?[await getIndexFutureInstrument(env,"nifty")]:setup.config.universe==="bankniftyfuture"?[await getIndexFutureInstrument(env,"banknifty")]:(await getPortfolioHoldings(env)).holdings;const total=instruments.length,cursor=Math.max(0,Number(active.scan_cursor)||0),hits=(()=>{try{return JSON.parse(active.hits_json||"[]")}catch{return []}})(),nearHits=(()=>{try{return JSON.parse(active.near_hits_json||"[]")}catch{return []}})();let checked=Number(active.checked)||0,nearCount=Number(active.near_count)||0,errorCount=Number(active.error_count)||0;const from=new Date(now.getTime()-(setup.config.timeframe==="day"?120:10)*86400000),fmt=d=>d.toISOString().slice(0,19).replace("T"," "),chunkSize=20,chunk=instruments.slice(cursor,cursor+chunkSize);await Promise.all(chunk.map(async h=>{try{const d=await getHistoricalPrices(env,String(h.instrumentToken),h.tradingsymbol,h.exchange,90,setup.config.timeframe,fmt(from),fmt(now),true),candles=d.candles,cl=candles.map(x=>+x.close),hi=candles.map(x=>+x.high),lo=candles.map(x=>+x.low),vol=candles.map(x=>+x.volume||0),n=cl.length;if(n<60){checked++;errorCount++;return;}const prev=n-2,last=n-1,r=setup.config.rules,checks={};const ema=(a,p)=>{let o=[],k=2/(p+1),v=0;for(let j=0;j<a.length;j++){v=j?a[j]*k+v*(1-k):a[j];o.push(v);}return o;};if(r.rsi?.enabled){let g=0,l=0,p=+r.rsi.period||14;for(let j=n-p;j<n;j++){let z=cl[j]-cl[j-1];if(z>0)g+=z;else l-=z;}let val=l?100-100/(1+g/l):100;checks.rsi=val>=+r.rsi.min&&val<=+r.rsi.max;}if(r.macd?.enabled){let a=ema(cl,+r.macd.fast||12),b=ema(cl,+r.macd.slow||26),m=cl.map((_,j)=>a[j]-b[j]),sig=ema(m,+r.macd.signal||9),q=r.macd.condition||"crossup";checks.macd=q==="crossup"?m[prev]<=sig[prev]&&m[last]>sig[last]:q==="crossdown"?m[prev]>=sig[prev]&&m[last]<sig[last]:q==="above"?m[last]>sig[last]:m[last]<sig[last];}if(r.ema?.enabled){let e=ema(cl,+r.ema.period||5),q=r.ema.condition||"above";checks.ema=q==="above"?cl[last]>e[last]:q==="below"?cl[last]<e[last]:q==="crossup"?cl[prev]<=e[prev]&&cl[last]>e[last]:cl[prev]>=e[prev]&&cl[last]<e[last];}if(r.bb?.enabled){let p=+r.bb.period||20,w=cl.slice(-p),mid=w.reduce((a,b)=>a+b,0)/p,sd=Math.sqrt(w.reduce((a,b)=>a+(b-mid)**2,0)/p),u=mid+(+r.bb.multiplier||2)*sd,l=mid-(+r.bb.multiplier||2)*sd,q=r.bb.condition||"lower";checks.bb=q==="lower"?lo[last]<=l:q==="upper"?hi[last]>=u:q==="midup"?cl[prev]<=mid&&cl[last]>mid:cl[prev]>=mid&&cl[last]<mid;}if(r.vwap?.enabled){let day=String(candles[last].date).slice(0,10),st=last;while(st>0&&String(candles[st-1].date).slice(0,10)===day)st--;let pv=0,pvv=0;for(let j=st;j<n;j++){pv+=(hi[j]+lo[j]+cl[j])/3*vol[j];pvv+=vol[j];}let v=pvv?pv/pvv:NaN,q=r.vwap.condition||"above";checks.vwap=Number.isFinite(v)&&(q==="above"?cl[last]>v:q==="below"?cl[last]<v:q==="crossup"?cl[prev]<=v&&cl[last]>v:cl[prev]>=v&&cl[last]<v);}const vals=Object.values(checks),count=vals.filter(Boolean).length,exact=vals.length>0&&count===vals.length;checked++;if(exact)hits.push(h.tradingsymbol);else if(count>0){nearCount++;nearHits.push(h.tradingsymbol);}}catch(e){checked++;errorCount++;console.warn("scheduled instrument skipped",h.tradingsymbol,e.message);}}));const nextCursor=cursor+chunk.length,stillActive=await env.KITE_DB.prepare("SELECT id FROM aquila_scan_runs WHERE setup_id=? AND run_key=? AND status='running'").bind(setup.id,runKey).first();if(!stillActive)continue;const uniqueHits=[...new Set(hits)],uniqueNear=[...new Set(nearHits)];if(nextCursor<total){await env.KITE_DB.prepare("UPDATE aquila_scan_runs SET total=?,checked=?,exact_count=?,near_count=?,error_count=?,scan_cursor=?,hits_json=?,near_hits_json=?,summary=? WHERE setup_id=? AND run_key=? AND status='running'").bind(total,checked,uniqueHits.length,nearCount,errorCount,nextCursor,JSON.stringify(uniqueHits),JSON.stringify(uniqueNear),"Scanning "+checked+" / "+total+" instruments",setup.id,runKey).run();return;}const symbols=uniqueHits.sort(),nearSymbols=uniqueNear.sort();let notificationStatus="not_needed",notificationError=null;await env.KITE_DB.prepare("UPDATE aquila_scan_runs SET status='complete',summary=?,total=?,checked=?,exact_count=?,near_count=?,error_count=?,scan_cursor=?,hits_json=NULL,near_hits_json=NULL,near_symbols=?,notification_status='not_needed',notification_error=NULL WHERE setup_id=? AND run_key=?").bind(symbols.join(","),total,checked,symbols.length,nearCount,errorCount,total,nearSymbols.join(","),setup.id,runKey).run();if(setup.config.logic!=="OR"&&symbols.length){try{const message=symbols.join(",");await sendAquilaAlert(env,message,"AQUILA · AND matches");notificationStatus="sent";}catch(e){notificationStatus="failed";notificationError=String(e.message||e).slice(0,400);}}await env.KITE_DB.prepare("UPDATE aquila_scan_runs SET notification_status=?,notification_error=?,notification_attempts=notification_attempts+CASE WHEN ?='sent' OR ?='failed' THEN 1 ELSE 0 END WHERE setup_id=? AND run_key=?").bind(notificationStatus,notificationError,notificationStatus,notificationStatus,setup.id,runKey).run();return;}catch(e){if(/expired|reconnect|TokenException|invalid/i.test(String(e.message))){await notifyTokenExpired(env,clock);return;}await env.KITE_DB.prepare("UPDATE aquila_scan_runs SET status='failed',summary=? WHERE setup_id=? AND run_key=?").bind(String(e.message).slice(0,500),setup.id,runKey).run();}}}

function portfolioDashboardHtml() {
 return new Response("<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"theme-color\" content=\"#101827\"><link rel=\"icon\" type=\"image/svg+xml\" href=\"/favicon.svg\"><title>KiteRunner · Market Scanner</title><style>\n*{box-sizing:border-box}body{margin:0;background:#f5f7fb;color:#172033;font:15px system-ui,sans-serif}main{max-width:850px;margin:28px auto;padding:0 16px}.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}.brand{font-size:21px;font-weight:800}.muted{color:#64748b;font-size:13px;line-height:1.5}.pill{background:#e8f5f1;color:#087f5b;padding:6px 10px;border-radius:20px;font-size:11px;font-weight:700}.panel{background:#fff;border:1px solid #e2e8f0;border-radius:15px;padding:20px;margin-bottom:15px;box-shadow:0 4px 16px #0f172a08}h1{font-size:24px;margin:0 0 6px}h2{font-size:16px;margin:0} .grid{display:grid;grid-template-columns:1fr 1fr;gap:11px}.rule{display:flex;align-items:center;gap:8px;cursor:pointer;margin:0 0 10px}.rule>input,.logic-choice input{width:auto;accent-color:#0b8f69}.rule .head{flex:1;margin:0}.logic-choice{display:flex;align-items:center;gap:8px;margin:10px 0;cursor:pointer}.field{border:1px solid #e2e8f0;border-radius:11px;padding:12px}.head{display:flex;justify-content:space-between;margin-bottom:10px;font-weight:700;font-size:13px}.tag{font-size:10px;color:#64748b;background:#f1f5f9;border-radius:20px;padding:4px 7px}label{display:block;font-size:11px;color:#64748b;font-weight:650;margin:0 0 5px}input,select{width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:8px;background:white;color:#172033;font:14px system-ui}.pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}button{border:0;border-radius:9px;padding:12px 16px;background:#172033;color:white;font-weight:700;cursor:pointer}button.secondary{background:#eef2f7;color:#334155}button:disabled{opacity:.5}.actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:16px}.status{font-size:13px;color:#64748b;margin-top:12px;min-height:20px}.result{border:1px solid #e2e8f0;border-radius:10px;padding:13px;margin-top:9px}.rhead{display:flex;justify-content:space-between;gap:10px;font-weight:750}.match{color:#087f5b;background:#e8f5f1;border-radius:20px;padding:4px 8px;font-size:11px}.miss{color:#946200;background:#fff7df;border-radius:20px;padding:4px 8px;font-size:11px}.detail{font-size:12px;color:#475569;line-height:1.8;margin-top:7px}.empty{border:1px dashed #cbd5e1;border-radius:10px;padding:22px;text-align:center;color:#64748b}.foot{text-align:center;color:#94a3b8;font-size:11px;margin:18px 0 28px}@media(max-width:600px){main{margin:16px auto}.grid{grid-template-columns:1fr}.panel{padding:15px}}\n.aq-inner-tabs{margin:16px 0}.aq-run-card{border:1px solid #e5ebf2;border-radius:13px;background:#fff;padding:13px 14px;display:grid;gap:10px}.aq-run-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}.aq-run-card-head strong{display:block;font-size:13px;color:#1d2b3f}.aq-run-card-head small{display:block;color:#778397;font-size:11px;margin-top:3px}.aq-run-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}.aq-run-stat{background:#f6f8fb;border-radius:9px;padding:8px 9px;min-width:0}.aq-run-stat strong{display:block;font-size:15px;color:#253247}.aq-run-stat span{display:block;color:#718096;font-size:10px;margin-top:2px}.aq-run-extra{border-top:1px solid #edf1f5;padding-top:8px;color:#64748b;font-size:11px}.aq-run-extra summary{cursor:pointer;font-weight:700;color:#526174}.aq-run-extra-body{line-height:1.55;margin-top:7px;overflow-wrap:anywhere}@media(max-width:520px){.aq-run-stats{grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}.aq-run-stat{padding:7px 5px}.aq-run-stat strong{font-size:13px}.aq-run-stat span{font-size:9px}}.aq-inner-tabs .aq-tab{flex:0 0 auto}.aq-history-row{min-width:0}.aq-history-row small{white-space:normal;overflow-wrap:anywhere}.aq-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px;padding:6px;background:#eaf0f6;border:1px solid #e0e7ef;border-radius:14px}.aq-tab{background:transparent;color:#526174;box-shadow:none;padding:10px 16px;border-radius:10px}.aq-tab:hover{background:#fff;color:#142338;transform:none}.aq-tab.active{background:#142338;color:#fff;box-shadow:0 4px 12px #14233822}.aq-loader{margin-top:18px;padding:16px;border:1px solid #cfe3f6;border-radius:14px;background:#f4f9ff}.aq-loader-head{display:flex;align-items:center;gap:10px;margin-bottom:12px}.aq-loader-head strong{flex:1;color:#17324d}.aq-spinner{width:17px;height:17px;border:2px solid #c5d7e8;border-top-color:#1684d8;border-radius:50%;animation:aqspin .8s linear infinite}@keyframes aqspin{to{transform:rotate(360deg)}}.aq-progress{height:9px;background:#e8edf3;border-radius:99px;overflow:hidden;margin:12px 0}.aq-progress span{display:block;height:100%;width:0;background:linear-gradient(90deg,#1677c8,#16a37a);border-radius:99px;transition:width .2s}.aq-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:18px 0}.aq-metric{background:#f6f8fb;border:1px solid #e7edf3;border-radius:13px;padding:14px;min-width:0}.aq-metric span{display:block;color:#718096;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.5px}.aq-metric strong{display:block;margin-top:6px;font-size:19px;color:#18283b;overflow-wrap:anywhere}.aq-run-meta{color:#64748b;font-size:12px;line-height:1.7}.aq-subhead{font-size:14px;margin:22px 0 8px}.aq-history{display:grid;gap:9px}.aq-history-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;padding:14px 16px;border:1px solid #e5ebf2;border-radius:13px;background:linear-gradient(135deg,#fff,#f9fbfd);align-items:center}.aq-schedule-card{padding:19px 20px;border:1px solid #e1e8f0;border-radius:16px;background:linear-gradient(145deg,#fff 0%,#f8fafc 100%);box-shadow:0 2px 8px rgba(22,39,61,.045);transition:border-color .18s ease,box-shadow .18s ease,transform .18s ease}.aq-schedule-card:hover{border-color:#cbd8e6;box-shadow:0 7px 20px rgba(22,39,61,.08);transform:translateY(-1px)}.aq-schedule-card strong{font-size:15px;letter-spacing:-.01em}.aq-schedule-card small{font-size:13px;line-height:1.65;margin-top:7px}.aq-schedule-card .aq-state{white-space:nowrap;align-self:center}@media(max-width:600px){.aq-schedule-card{padding:15px;grid-template-columns:minmax(0,1fr);gap:10px}.aq-schedule-card .aq-state{justify-self:start}}.aq-history-row strong{display:block;font-size:13px;color:#1d2b3f}.aq-history-row small{display:block;color:#69788c;margin-top:5px;line-height:1.5;overflow-wrap:anywhere}.aq-state{font-size:11px;font-weight:800;padding:5px 9px;border-radius:99px;background:#edf2f7;color:#536273}.aq-state.complete{background:#e7f7ef;color:#087f5b}.aq-state.failed{background:#fff0ee;color:#bd3b31}.aq-state.running{background:#eaf4ff;color:#1769aa}[hidden]{display:none!important}@media(max-width:650px){.aq-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.aq-tab{flex:1;padding:10px 8px;font-size:12px}}</style></head><body><main><header class=\"top\"><div><img src=\"/brand/banner.svg\" alt=\"KiteRunner market scanner\" style=\"display:block;width:min(100%,520px);height:auto;margin:0 0 10px;border-radius:12px\"><div class=\"brand\">KiteRunner <span style=\"color:#0b8f69\">AI</span></div><div class=\"muted\">Your personal portfolio signal companion</div></div><div style=\"display:flex;align-items:center;gap:9px\"><span class=\"pill\" id=\"conn\">ZERODHA · CHECKING</span><button class=\"secondary\" id=\"logout\" type=\"button\" style=\"padding:8px 12px;font-size:12px\">Log out</button></div></header>\n<nav class=\"aq-tabs\" aria-label=\"KiteRunner workspace\"><button class=\"aq-tab active\" data-tab=\"scanner\">Scanner</button><button class=\"aq-tab\" data-tab=\"schedule\">Scheduled</button><button class=\"aq-tab\" data-tab=\"cache\">Cache monitor</button></nav>\n<section class=\"panel\" id=\"cachePanel\" hidden><div style=\"display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap\"><div><h1>Cache monitor</h1><p class=\"muted\">Server-side cache usage and Zerodha request efficiency.</p></div><button class=\"secondary\" id=\"refreshCache\" type=\"button\">Refresh metrics</button></div><div class=\"aq-metrics\"><div class=\"aq-metric\"><span>Cache hit rate</span><strong id=\"cacheHitRate\">—</strong></div><div class=\"aq-metric\"><span>Cache hits</span><strong id=\"cacheHits\">—</strong></div><div class=\"aq-metric\"><span>Cache misses</span><strong id=\"cacheMisses\">—</strong></div><div class=\"aq-metric\"><span>Entries stored</span><strong id=\"cacheEntries\">—</strong></div></div><div class=\"aq-metrics\"><div class=\"aq-metric\"><span>Cache size</span><strong id=\"cacheBytes\">—</strong></div><div class=\"aq-metric\"><span>Cache writes</span><strong id=\"cacheWrites\">—</strong></div><div class=\"aq-metric\"><span>Next expiry</span><strong id=\"cacheExpiry\">—</strong></div><div class=\"aq-metric\"><span>Last refresh</span><strong id=\"cacheRefreshAt\">—</strong></div></div><h2>Cached data</h2><div id=\"cacheGroups\" class=\"muted\">Loading cache metrics…</div><p class=\"muted\" id=\"cacheMeasuredAt\"></p><p class=\"muted\">Hit rate is calculated from cache lookups since the metrics counter was introduced. Cache hits are not a direct count of Zerodha API calls avoided.</p></section><section class=\"panel\" id=\"scannerPanel\"><h1>Create a market condition</h1><p class=\"muted\">Choose the indicators you want to use. Select multiple rules and decide whether ALL (AND) or ANY (OR) must match. Scan your actual Zerodha holdings.</p>\n<div class=\"pair\" style=\"margin:16px 0\"><div><label>Stocks to scan</label><select id=\"universe\"><option value=\"\" selected disabled>Select your instrument</option><option value=\"holdings\">My Zerodha holdings</option><option value=\"nifty50\">Nifty 50 (50 stocks)</option><option value=\"banknifty\">Nifty Bank (Bank Nifty)</option><option value=\"niftyfuture\">Nifty Index Future</option><option value=\"bankniftyfuture\">Bank Nifty Index Future</option><option value=\"commodityfutures\">Commodity Futures (MCX)</option></select></div><div><label>Chart timeframe</label><select id=\"tf\"><option value=\"5minute\">5 minutes</option><option value=\"15minute\">15 minutes</option><option value=\"30minute\">30 minutes</option><option value=\"60minute\">1 hour</option><option value=\"day\">Daily</option></select></div></div>\n<div class=\"grid\">\n<div class=\"field\"><label class=\"rule\"><input class=\"rule-check\" type=\"checkbox\" value=\"rsi\" checked> <span class=\"head\">1. RSI (14)<span class=\"tag\">Range</span></span></label><div class=\"pair\"><div><label>Minimum</label><input id=\"rmin\" type=\"number\" min=\"0\" max=\"100\" value=\"30\"></div><div><label>Maximum</label><input id=\"rmax\" type=\"number\" min=\"0\" max=\"100\" value=\"35\"></div></div></div>\n<div class=\"field\"><label class=\"rule\"><input class=\"rule-check\" type=\"checkbox\" value=\"macd\" checked> <span class=\"head\">2. MACD (12, 26, 9)<span class=\"tag\">Signal</span></span></label><label>Condition</label><select id=\"macd\"><option value=\"crossup\">Bullish crossover</option><option value=\"crossdown\">Bearish crossover</option><option value=\"above\">MACD above signal</option><option value=\"below\">MACD below signal</option></select></div>\n<div class=\"field\"><label class=\"rule\"><input class=\"rule-check\" type=\"checkbox\" value=\"ema\" checked> <span class=\"head\">3. EMA (5)<span class=\"tag\">Trend</span></span></label><label>Condition</label><select id=\"ema\"><option value=\"above\">Price above EMA 5</option><option value=\"below\">Price below EMA 5</option><option value=\"crossup\">Price crosses above EMA 5</option><option value=\"crossdown\">Price crosses below EMA 5</option></select></div>\n<div class=\"field\"><label class=\"rule\"><input class=\"rule-check\" type=\"checkbox\" value=\"bb\" checked> <span class=\"head\">4. Bollinger (20, 2)<span class=\"tag\">Bands</span></span></label><label>Condition</label><select id=\"bb\"><option value=\"lower\">Touches lower band</option><option value=\"upper\">Touches upper band</option><option value=\"midup\">Crosses above middle band</option><option value=\"middown\">Crosses below middle band</option></select></div>\n<div class=\"field\"><label class=\"rule\"><input class=\"rule-check\" type=\"checkbox\" value=\"vwap\" checked> <span class=\"head\">5. VWAP<span class=\"tag\">Intraday</span></span></label><label>Condition</label><select id=\"vwap\"><option value=\"above\">Price above VWAP</option><option value=\"below\">Price below VWAP</option><option value=\"crossup\">Price crosses above VWAP</option><option value=\"crossdown\">Price crosses below VWAP</option></select><p class=\"muted\" id=\"vwapNote\">VWAP is calculated from the current trading session. Not available on Daily timeframe.</p></div>\n<div class=\"field\"><div class=\"head\">Match logic <span class=\"tag\">Choose one</span></div><label class=\"logic-choice\"><input type=\"checkbox\" id=\"logicAnd\" checked> AND — all selected rules must match</label><label class=\"logic-choice\"><input type=\"checkbox\" id=\"logicOr\"> OR — any selected rule can match</label><p class=\"muted\">Tick the indicators you want included above. Choose either AND or OR.</p><div class=\"aq-config-name\"><label for=\"savedConfigPicker\">Load saved configuration</label><div style=\"display:flex;gap:8px;flex-wrap:wrap\"><select id=\"savedConfigPicker\" style=\"flex:1;min-width:220px\"><option value=\"\">Choose a saved configuration</option></select><button class=\"secondary\" id=\"applySavedConfig\" type=\"button\">Load</button></div><p class=\"muted\" id=\"savedConfigStatus\">Choose a saved setup to populate the scanner.</p><label for=\"configName\">Scanner configuration name</label><input id=\"configName\" placeholder=\"e.g. Momentum RSI + MACD\"></div></div>\n<div class=\"actions aq-scan-actions\"><button id=\"scan\">Test current setup</button><button class=\"secondary\" id=\"stopScan\" type=\"button\" disabled style=\"background:#fee2e2;color:#b42318\">Stop current run</button><button class=\"secondary aq-config-save\" id=\"saveConfig\" type=\"button\">Save scanner configuration</button></div><div class=\"status\" id=\"configStatus\">Configurations are saved in KiteRunner and can be reused by multiple schedules.</div><div class=\"status\" id=\"status\">Ready to scan your holdings.</div><div class=\"aq-loader\" id=\"runLoader\" hidden><div class=\"aq-loader-head\"><span class=\"aq-spinner\"></span><strong id=\"loaderTitle\">Preparing scan</strong><span id=\"loaderPct\">0%</span></div><div class=\"aq-progress\"><span id=\"loaderBar\"></span></div><div class=\"muted\" id=\"loaderDetail\">Connecting to Zerodha…</div></div></section><section class=\"panel\" id=\"monitorPanel\" hidden><div class=\"summary-head\"><div><h2>Run monitor</h2><p class=\"muted\">Live execution status and recent scan history.</p></div><button class=\"secondary\" id=\"refreshRuns\">Refresh</button></div><div class=\"aq-metrics\"><div class=\"aq-metric\"><span>Current status</span><strong id=\"runStatus\">No active run</strong></div><div class=\"aq-metric\"><span>Progress</span><strong id=\"runProgress\">—</strong></div><div class=\"aq-metric\"><span>Exact matches</span><strong id=\"runExact\">—</strong></div><div class=\"aq-metric\"><span>Duration</span><strong id=\"runDuration\">—</strong></div></div><div class=\"aq-progress\"><span id=\"monitorBar\"></span></div><div class=\"aq-run-meta\" id=\"runMeta\">No scan has been recorded yet.</div><div style=\"display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap\"><h3 class=\"aq-subhead\">Recent runs</h3><button id=\"deleteAllHistory\" class=\"secondary\" type=\"button\">Delete all history</button></div><div id=\"runHistory\" class=\"aq-history\"><div class=\"empty\">Run history will appear here.</div></div></section>\n<section class=\"panel\" id=\"schedulePanel\" hidden><h2>Scheduled scans</h2><p class=\"muted\">A quick view of your automation, with history and schedule management kept separate.</p><nav class=\"aq-tabs aq-inner-tabs\" aria-label=\"Scheduled scan sections\"><button class=\"aq-tab active\" data-schedule-tab=\"overview\">Overview & history</button><button class=\"aq-tab\" data-schedule-tab=\"manage\">Manage schedules</button></nav><div id=\"scheduleOverviewTab\"><div class=\"aq-metrics\"><div class=\"aq-metric\"><span>Next scheduled run</span><strong id=\"nextScheduledRun\">Calculating…</strong></div><div class=\"aq-metric\"><span>Last execution</span><strong id=\"lastScheduledRun\">—</strong></div><div class=\"aq-metric\"><span>Active schedules</span><strong id=\"activeScheduleCount\">—</strong></div><div class=\"aq-metric\"><span>Last notification</span><strong id=\"lastNotificationStatus\">—</strong></div></div><div class=\"aq-subhead\">Schedule overview</div><div id=\"scheduleOverview\" class=\"aq-history\"><div class=\"empty\">Loading overview…</div></div></div><div id=\"scheduleManageTab\" hidden><div style=\"display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap\"><div class=\"aq-subhead\">Saved schedules</div><button id=\"newScheduleTop\">+ New schedule</button><button id=\"deleteAllSchedules\" class=\"secondary\" type=\"button\">Delete all schedules</button></div><div id=\"savedSetups\" class=\"aq-history\"><div class=\"empty\">Loading schedules…</div></div><div class=\"panel\" style=\"margin-top:16px\"><h2>Telegram push notifications</h2><p class=\"muted\">AQUILA sends manual tests, scheduled AND-match alerts and Zerodha expiry alerts to this Telegram chat. Credentials are encrypted before being stored in D1.</p><div class=\"grid\" style=\"margin-top:12px\"><div><label>Telegram bot token</label><input id=\"telegramBotToken\" type=\"password\" placeholder=\"Paste the NEW token from BotFather\" autocomplete=\"off\"></div><div><label>Telegram chat ID (optional)</label><input id=\"telegramChatId\" inputmode=\"numeric\" placeholder=\"Your numeric chat ID\"></div></div><div class=\"actions\"><button id=\"saveTelegram\">Save Telegram settings</button><button class=\"secondary\" id=\"testNotification\" type=\"button\">Send test notification</button><button class=\"secondary\" id=\"testLoginReminder\" type=\"button\">Test 6 AM login reminder</button></div><p class=\"muted\">Daily reminder: 6:00 AM IST when the Zerodha session is expired or missing. The message includes direct login and portal links.</p><div id=\"ntfyTopic\" class=\"status\">Telegram is not configured yet.</div></div><div id=\"scheduleEditor\" hidden><div class=\"aq-subhead\" id=\"scheduleFormTitle\">Create schedule</div><p class=\"muted\">Interval means how often the scanner checks during the time window. Example: 30 minutes runs at 09:00, 09:30, 10:00… until the end time.</p><div class=\"grid\" style=\"margin-top:12px\"><div><label>Schedule name</label><input id=\"setupName\" placeholder=\"e.g. Evening scan\"></div><div><label>Scanner configuration</label><select id=\"scheduleConfig\"><option value=\"\">Save a scanner configuration first</option></select></div><div><label>Interval (minutes)</label><input id=\"scheduleEvery\" type=\"number\" min=\"1\" max=\"1440\" value=\"30\"><p class=\"muted\">Repeat frequency between Start and End time.</p></div><div><label>Start time (IST)</label><input id=\"scheduleStart\" type=\"time\" value=\"09:00\"></div><div><label>End time (IST)</label><input id=\"scheduleEnd\" type=\"time\" value=\"18:00\"><p class=\"muted\">Last allowed scan time for each selected day.</p></div><div><label>Active days (multi-select)</label><select id=\"scheduleDays\" multiple size=\"7\"><option value=\"1\" selected>Monday</option><option value=\"2\" selected>Tuesday</option><option value=\"3\" selected>Wednesday</option><option value=\"4\" selected>Thursday</option><option value=\"5\" selected>Friday</option><option value=\"6\">Saturday</option><option value=\"0\">Sunday</option></select></div><div><label>Schedule</label><select id=\"scheduleEnabled\"><option value=\"true\">Enabled</option><option value=\"false\">Disabled</option></select></div></div><div class=\"actions\"><button id=\"saveSetup\">Save schedule</button><button class=\"secondary\" id=\"newSetup\">New setup</button></div><div id=\"ntfyTopic\" class=\"status\"></div></div></div></section><section class=\"panel\" id=\"resultsPanel\" hidden><div class=\"summary-head\"><h2>AI ticker summary</h2><span class=\"tag\" id=\"count\">Not scanned</span></div><div id=\"results\" style=\"margin-top:12px\"><div class=\"empty\">Your matching ticker shortlist will appear here.</div></div></section><div class=\"foot\">Read-only · No orders placed · Browser alerts work only while this page is open</div></main>\n<script>\nconst $=id=>document.getElementById(id);\nlet activeRunId=null,runStartedAt=null,activeRunCancelled=false;\n$(\"logout\")?.addEventListener(\"click\",async()=>{const b=$(\"logout\");b.disabled=true;b.textContent=\"Signing out…\";try{const r=await fetch(\"/api/auth/logout\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:\"{}\"});if(!r.ok)throw Error(\"Logout failed\");location.replace(\"/zerodha/login\");}catch(e){b.disabled=false;b.textContent=\"Log out\";alert(e.message||\"Unable to log out.\");}});\nasync function persistRun(data){if(activeRunCancelled)return;try{const r=await fetch(\"/api/runs\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({runId:activeRunId,...data})});if(!r.ok)throw Error(\"run status write failed\");}catch(e){console.warn(\"KiteRunner run monitor update failed\",e.message)}}\nfunction showRunProgress(done,total,title){const p=total?Math.round(done/total*100):0;$(\"runLoader\").hidden=false;$(\"loaderTitle\").textContent=title||\"Scanning instruments\";$(\"loaderPct\").textContent=p+\"%\";$(\"loaderBar\").style.width=p+\"%\";$(\"loaderDetail\").textContent=done+\" of \"+total+\" instruments completed\";$(\"runStatus\").textContent=\"RUNNING\";$(\"runProgress\").textContent=done+\" / \"+total;$(\"monitorBar\").style.width=p+\"%\";}\nfunction switchTab(tab){document.querySelectorAll(\"[data-tab]\").forEach(b=>b.classList.toggle(\"active\",b.dataset.tab===tab));$(\"scannerPanel\").hidden=tab!==\"scanner\";$(\"schedulePanel\").hidden=tab!==\"schedule\";$(\"monitorPanel\").hidden=tab!==\"schedule\";$(\"cachePanel\").hidden=tab!==\"cache\";$(\"resultsPanel\").hidden=false;if(tab===\"schedule\"){refreshRunMonitor();refreshScheduleOverview();}if(tab===\"cache\")refreshCacheMetrics();}\ndocument.querySelectorAll(\"[data-tab]\").forEach(b=>b.addEventListener(\"click\",()=>switchTab(b.dataset.tab)));$(\"refreshCache\").addEventListener(\"click\",refreshCacheMetrics);async function refreshCacheMetrics(){const b=$(\"refreshCache\");b.disabled=true;try{const r=await fetch(\"/api/cache/stats\",{cache:\"no-store\"}),d=await r.json();if(!r.ok)throw Error(d.error||\"Unable to load cache metrics\");$(\"cacheHitRate\").textContent=d.hitRate+\"%\";$(\"cacheHits\").textContent=Number(d.hits||0).toLocaleString();$(\"cacheMisses\").textContent=Number(d.misses||0).toLocaleString();$(\"cacheEntries\").textContent=Number(d.entries||0).toLocaleString();$(\"cacheBytes\").textContent=d.bytes<1024?d.bytes+\" B\":(d.bytes/1024).toFixed(1)+\" KB\";$(\"cacheWrites\").textContent=Number(d.writes||0).toLocaleString();$(\"cacheExpiry\").textContent=d.nextExpiry?new Date(d.nextExpiry).toLocaleString():\"—\";$(\"cacheRefreshAt\").textContent=d.lastRefresh?new Date(d.lastRefresh).toLocaleString():\"—\";$(\"cacheGroups\").innerHTML=(d.groups||[]).map(x=>\"<div style=\\\"display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #e8edf3\\\"><strong>\"+x.category+\"</strong><span>\"+x.entries+\" entries · \"+(x.bytes/1024).toFixed(1)+\" KB</span></div>\").join(\"\")||\"No cache entries yet. Run a scan to populate it.\";$(\"cacheMeasuredAt\").textContent=\"Metrics measured at \"+new Date(d.measuredAt).toLocaleString();}catch(e){$(\"cacheGroups\").textContent=e.message;}finally{b.disabled=false;}}document.querySelectorAll(\"[data-schedule-tab]\").forEach(b=>b.addEventListener(\"click\",()=>switchScheduleTab(b.dataset.scheduleTab)));function switchScheduleTab(tab){document.querySelectorAll(\"[data-schedule-tab]\").forEach(b=>b.classList.toggle(\"active\",b.dataset.scheduleTab===tab));$(\"scheduleOverviewTab\").hidden=tab!==\"overview\";$(\"scheduleManageTab\").hidden=tab!==\"manage\";if(tab===\"overview\"){refreshScheduleOverview();refreshRunMonitor();}}function showScheduleEditor(){switchScheduleTab(\"manage\");$(\"scheduleEditor\").hidden=false;$(\"scheduleEditor\").scrollIntoView({behavior:\"smooth\",block:\"start\"});}document.addEventListener(\"DOMContentLoaded\",()=>{$(\"scannerPanel\").appendChild($(\"resultsPanel\"));$(\"resultsPanel\").hidden=false;$(\"scheduleOverviewTab\").appendChild($(\"monitorPanel\"));});\nfunction nextScheduleInstant(config,from=new Date()){const s=config?.schedule||{},days=new Set((s.days||[]).map(Number)),every=Math.max(1,Number(s.everyMinutes)||30),start=String(s.start||\"09:00\"),end=String(s.end||\"18:00\"),startMin=Number(start.slice(0,2))*60+Number(start.slice(3)),endMin=Number(end.slice(0,2))*60+Number(end.slice(3));if(s.enabled===false||!days.size||endMin<startMin)return null;const fmt=new Intl.DateTimeFormat(\"en-CA\",{timeZone:\"Asia/Kolkata\",year:\"numeric\",month:\"2-digit\",day:\"2-digit\",weekday:\"short\",hour:\"2-digit\",minute:\"2-digit\",hourCycle:\"h23\"}),parts=Object.fromEntries(fmt.formatToParts(from).map(p=>[p.type,p.value])),todayMinute=Number(parts.hour)*60+Number(parts.minute),base=Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day));for(let offset=0;offset<8;offset++){const day=new Date(base+offset*86400000).getUTCDay();if(!days.has(day))continue;const earliest=offset===0?Math.max(startMin,todayMinute+1):startMin,steps=Math.max(0,Math.ceil((earliest-startMin)/every)),candidate=startMin+steps*every;if(candidate>endMin)continue;return new Date(base+offset*86400000+candidate*60000-330*60000);}return null;}function formatIst(value){if(!value)return \"—\";return new Date(value).toLocaleString(\"en-IN\",{timeZone:\"Asia/Kolkata\",day:\"2-digit\",month:\"short\",hour:\"2-digit\",minute:\"2-digit\",hour12:true});}async function refreshScheduleOverview(knownSetups){try{const [sr,rr]=await Promise.all([knownSetups?Promise.resolve(null):fetch(\"/api/schedules\",{cache:\"no-store\"}),fetch(\"/api/runs\",{cache:\"no-store\"})]),sd=knownSetups?{setups:knownSetups}:await sr.json(),rd=await rr.json();if(!knownSetups&&!sr.ok)throw Error(sd.error||\"Unable to load schedules\");if(!rr.ok)throw Error(rd.error||\"Unable to load execution history\");const setups=sd.setups||[],runs=(rd.runs||[]).filter(x=>x.source===\"Scheduled\"),active=setups.filter(x=>x.enabled&&x.config?.schedule?.enabled!==false),upcoming=active.map(x=>({setup:x,next:nextScheduleInstant(x.config)})).filter(x=>x.next).sort((a,b)=>a.next-b.next),last=runs[0];$(\"nextScheduledRun\").textContent=upcoming.length?formatIst(upcoming[0].next):\"No upcoming run\";$(\"lastScheduledRun\").textContent=last?formatIst(last.started_at):\"Not run yet\";$(\"activeScheduleCount\").textContent=String(active.length);$(\"lastNotificationStatus\").textContent=last?(last.notification_status||\"Not recorded\").toUpperCase():\"—\";const host=$(\"scheduleOverview\");host.replaceChildren();if(!setups.length){const e=document.createElement(\"div\");e.className=\"empty\";e.textContent=\"No saved schedules yet. Create one below.\";host.append(e);}setups.forEach(setup=>{const matching=runs.filter(x=>x.setup_id===setup.id),recent=matching[0],next=setup.enabled?nextScheduleInstant(setup.config):null,row=document.createElement(\"div\");row.className=\"aq-history-row aq-schedule-card\";const left=document.createElement(\"div\"),name=document.createElement(\"strong\"),meta=document.createElement(\"small\"),state=document.createElement(\"span\");name.textContent=setup.name;meta.textContent=\"Configuration: \"+(setup.configName||\"Missing configuration\")+\" · \"+(setup.enabled&&setup.config?.schedule?.enabled!==false?\"Next: \"+(next?formatIst(next)+\" IST\":\"No upcoming run\"):\"Schedule paused\")+\" · Every \"+(setup.config?.schedule?.everyMinutes||30)+\" min · \"+(setup.config?.schedule?.start||\"09:00\")+\"–\"+(setup.config?.schedule?.end||\"18:00\")+\" IST · Last: \"+(recent?formatIst(recent.started_at)+\" · \"+(recent.completed||0)+\"/\"+(recent.total||0)+\" checked · \"+(recent.exact_matches||0)+\" exact · \"+(recent.near_matches||0)+\" near · \"+(recent.error_count||0)+\" errors · ntfy \"+(recent.notification_status||\"unknown\")+(recent.notification_error?\" (\"+recent.notification_error+\")\":\"\"):\"Never executed\");state.className=\"aq-state \"+(setup.enabled?\"complete\":\"\");state.textContent=setup.enabled?\"ACTIVE\":\"DISABLED\";left.append(name,meta);row.append(left,state);host.append(row);});}catch(e){$(\"scheduleOverview\").textContent=\"Schedule overview unavailable: \"+e.message;}}\nfunction askConfirm(title,message,actionLabel=\"Continue\"){return new Promise(resolve=>{let box=$(\"aqConfirm\");if(!box){box=document.createElement(\"div\");box.id=\"aqConfirm\";box.style.cssText=\"position:fixed;inset:0;background:#0f172a88;display:none;place-items:center;padding:20px;z-index:99999\";box.innerHTML='<div style=\"width:min(420px,100%);background:#fff;border-radius:18px;padding:22px\"><h3 id=\"aqConfirmTitle\"></h3><p id=\"aqConfirmMessage\"></p><div style=\"display:flex;justify-content:flex-end;gap:9px;margin-top:20px\"><button id=\"aqConfirmNo\" class=\"secondary\">Cancel</button><button id=\"aqConfirmYes\" style=\"background:#c2413a\">Continue</button></div></div>';document.body.append(box);} $(\"aqConfirmTitle\").textContent=title;$(\"aqConfirmMessage\").textContent=message;$(\"aqConfirmYes\").textContent=actionLabel;box.style.display=\"grid\";const finish=value=>{box.style.display=\"none\";$(\"aqConfirmYes\").removeEventListener(\"click\",yes);$(\"aqConfirmNo\").removeEventListener(\"click\",no);resolve(value);},yes=()=>finish(true),no=()=>finish(false);$(\"aqConfirmYes\").addEventListener(\"click\",yes);$(\"aqConfirmNo\").addEventListener(\"click\",no);});}function durationLabel(ms){if(!Number.isFinite(ms)||ms<0)return \"—\";let s=Math.floor(ms/1000);return s<60?s+\"s\":Math.floor(s/60)+\"m \"+s%60+\"s\";}\nasync function refreshRunMonitor(){try{const r=await fetch(\"/api/runs\",{cache:\"no-store\"}),d=await r.json();if(!r.ok)throw Error(d.error||\"Unable to load runs\");const c=d.current;if(c){$(\"runStatus\").textContent=c.status.toUpperCase();$(\"runProgress\").textContent=(c.completed||0)+\" / \"+(c.total||0);$(\"runExact\").textContent=c.exact_matches??\"—\";$(\"runDuration\").textContent=durationLabel((c.finished_at?Date.parse(c.finished_at):Date.now())-Date.parse(c.started_at));$(\"monitorBar\").style.width=(c.total?Math.round(100*c.completed/c.total):0)+\"%\";$(\"runMeta\").textContent=(c.universe||\"—\")+\" · \"+(c.timeframe||\"—\")+\" · Started \"+new Date(c.started_at).toLocaleString()+\" · \"+(c.error_message||c.summary||\"\");}else{$(\"runStatus\").textContent=\"No active run\";$(\"runProgress\").textContent=\"—\";$(\"runExact\").textContent=\"—\";$(\"runDuration\").textContent=\"—\";$(\"monitorBar\").style.width=\"0%\";$(\"runMeta\").textContent=\"No scan has been recorded yet.\";}const host=$(\"runHistory\");host.replaceChildren();if(!d.runs?.length){const e=document.createElement(\"div\");e.className=\"empty\";e.textContent=\"No recent runs yet.\";host.append(e);}else d.runs.forEach(x=>{const card=document.createElement(\"article\");card.className=\"aq-run-card\";const head=document.createElement(\"div\"),title=document.createElement(\"div\"),name=document.createElement(\"strong\"),sub=document.createElement(\"small\"),state=document.createElement(\"span\");head.className=\"aq-run-card-head\";name.textContent=(x.universe||\"Scan\")+\" · \"+(x.timeframe||\"\");sub.textContent=(x.source||\"Manual\")+\" · \"+new Date(x.started_at).toLocaleString(\"en-IN\",{day:\"2-digit\",month:\"short\",hour:\"2-digit\",minute:\"2-digit\"});title.append(name,sub);state.className=\"aq-state \"+x.status;state.textContent=(x.status||\"unknown\").toUpperCase();head.append(title,state);if(x.status===\"running\"){const stop=document.createElement(\"button\");stop.className=\"secondary\";stop.textContent=\"Kill run\";stop.style.cssText=\"padding:7px 10px;font-size:11px;margin-left:8px;background:#c2413a;color:#fff\";stop.onclick=async()=>{if(!await askConfirm(\"Stop this run?\",\"The run will be marked cancelled. It will not delete its history.\",\"Kill run\"))return;stop.disabled=true;stop.textContent=\"Stopping…\";try{const cr=await fetch(\"/api/runs/\"+encodeURIComponent(x.id)+\"/cancel\",{method:\"POST\",cache:\"no-store\"}),cd=await cr.json();if(!cr.ok)throw Error(cd.error||\"Unable to stop run\");await refreshRunMonitor();}catch(e){stop.disabled=false;stop.textContent=\"Retry stop\";$(\"runMeta\").textContent=e.message;}};head.append(stop);}const stats=document.createElement(\"div\");stats.className=\"aq-run-stats\";[[\"Checked\",(x.completed||0)+\" / \"+(x.total||0)],[\"Exact\",x.exact_matches||0],[\"Near\",x.near_matches||0],[\"Errors\",x.error_count||0]].forEach(([label,value])=>{const item=document.createElement(\"div\"),v=document.createElement(\"strong\"),l=document.createElement(\"span\");item.className=\"aq-run-stat\";v.textContent=String(value);l.textContent=label;item.append(v,l);stats.append(item)});card.append(head,stats);const extras=[];if(x.notification_status)extras.push(\"Notification: \"+x.notification_status+(x.notification_error?\" — \"+x.notification_error:\"\"));if(x.summary)extras.push(\"Summary: \"+x.summary);if(x.near_symbols)extras.push(\"Near matches: \"+x.near_symbols);if(extras.length){const details=document.createElement(\"details\"),summary=document.createElement(\"summary\"),body=document.createElement(\"div\");details.className=\"aq-run-extra\";summary.textContent=\"Run details\";body.className=\"aq-run-extra-body\";body.textContent=extras.join(\" · \");details.append(summary,body);card.append(details)}host.append(card)});}catch(e){$(\"runMeta\").textContent=\"Run monitor unavailable: \"+e.message;}}\n$(\"deleteAllHistory\").onclick=async()=>{if(!await askConfirm(\"Delete all run history?\",\"This permanently removes manual and scheduled run history. Saved schedules will remain.\",\"Delete history\"))return;const b=$(\"deleteAllHistory\"),old=b.textContent;b.disabled=true;b.textContent=\"Deleting…\";$(\"runMeta\").textContent=\"Deleting saved run history…\";try{if(activeRunId){activeRunCancelled=true;const stop=$(\"stopRun\");if(stop){stop.disabled=true;stop.textContent=\"Stopping…\";}}const out=await fetch(\"/api/runs\",{method:\"DELETE\",cache:\"no-store\"}),result=await out.json();if(!out.ok)throw Error(result.error||\"Could not delete run history\");await Promise.all([refreshRunMonitor(),refreshScheduleOverview()]);$(\"runMeta\").textContent=\"History cleared · \"+result.deleted+\" records deleted.\";}catch(e){$(\"runMeta\").textContent=\"History deletion failed: \"+e.message;}finally{b.disabled=false;b.textContent=old;}};$(\"refreshRuns\").addEventListener(\"click\",refreshRunMonitor);setInterval(()=>{if(!$(\"monitorPanel\").hidden)refreshRunMonitor()},3000);\n\nfunction updateScanLabel(){let u=$(\"universe\"),b=$(\"scan\");if(u&&b){let label=u.options[u.selectedIndex]?.text||\"selected instruments\";b.textContent=\"Test against \"+label;}}\n$(\"universe\")?.addEventListener(\"change\",updateScanLabel);updateScanLabel();\nconst f=n=>Number.isFinite(n)?n.toFixed(2):\"—\";\nfunction ema(a,p){let k=2/(p+1),v=a[0],o=[];for(let i=0;i<a.length;i++){v=i?v*k+a[i]*(1-k):a[i];o.push(v)}return o}\nfunction calc(c){\nlet cl=c.map(x=>+x.close),hi=c.map(x=>+x.high),lo=c.map(x=>+x.low),vol=c.map(x=>+x.volume||0),n=c.length;if(n<60)throw Error(\"Insufficient candles for indicators\");\nlet g=0,l=0;for(let i=n-14;i<n;i++){let d=cl[i]-cl[i-1];if(d>0)g+=d;else l-=d}let rsi=l?100-100/(1+g/l):100;\nlet e12=ema(cl,12),e26=ema(cl,26),ml=cl.map((_,i)=>e12[i]-e26[i]),sig=ema(ml,9),e5=ema(cl,5),prev=n-2,last=n-1,w=cl.slice(-20),mid=w.reduce((a,b)=>a+b,0)/20,sd=Math.sqrt(w.reduce((a,b)=>a+(b-mid)**2,0)/20),upper=mid+2*sd,lower=mid-2*sd,pw=cl.slice(-21,-1),pm=pw.reduce((a,b)=>a+b,0)/20;\nlet m=$(\"macd\").value,em=$(\"ema\").value,b=$(\"bb\").value,vw=$(\"vwap\").value,mac=m===\"crossup\"?ml[prev]<=sig[prev]&&ml[last]>sig[last]:m===\"crossdown\"?ml[prev]>=sig[prev]&&ml[last]<sig[last]:m===\"above\"?ml[last]>sig[last]:ml[last]<sig[last],emaOk=em===\"above\"?cl[last]>e5[last]:em===\"below\"?cl[last]<e5[last]:em===\"crossup\"?cl[prev]<=e5[prev]&&cl[last]>e5[last]:cl[prev]>=e5[prev]&&cl[last]<e5[last],bb=b===\"lower\"?lo[last]<=lower:b===\"upper\"?hi[last]>=upper:b===\"midup\"?cl[prev]<=pm&&cl[last]>mid:cl[prev]>=pm&&cl[last]<mid;\nlet day=String(c[last].date||\"\").slice(0,10),start=last;while(start>0&&String(c[start-1].date||\"\").slice(0,10)===day)start--;let pv=0,pvv=0;for(let i=start;i<n;i++){let tp=(hi[i]+lo[i]+cl[i])/3;pv+=tp*vol[i];pvv+=vol[i]}let vwap=pvv?pv/pvv:NaN,vwapOk=Number.isFinite(vwap)&&(vw===\"above\"?cl[last]>vwap:vw===\"below\"?cl[last]<vwap:vw===\"crossup\"?cl[prev]<=vwap&&cl[last]>vwap:cl[prev]>=vwap&&cl[last]<vwap),rmin=+$(\"rmin\").value,rmax=+$(\"rmax\").value,checks={rsi:rsi>=rmin&&rsi<=rmax,macd,ema:emaOk,bb,vwap:vwapOk},money=x=>Number.isFinite(x)?x.toFixed(2):\"unavailable\",percent=x=>Number.isFinite(x)?(x*100).toFixed(2)+\"%\":\"unavailable\";\nlet diagnostics={rsi:{label:\"RSI (14)\",matched:checks.rsi,detail:\"RSI \"+money(rsi)+\"; required \"+money(rmin)+\"–\"+money(rmax),gap:rsi<rmin?rmin-rsi:rsi>rmax?rsi-rmax:0},macd:{label:\"MACD\",matched:checks.macd,detail:\"MACD \"+money(ml[last])+\" vs signal \"+money(sig[last])+\"; gap \"+money(Math.abs(ml[last]-sig[last])),gap:Math.abs(ml[last]-sig[last])/Math.max(Math.abs(cl[last]),1)},ema:{label:\"EMA (5)\",matched:checks.ema,detail:\"Price \"+money(cl[last])+\" vs EMA \"+money(e5[last])+\"; gap \"+percent(Math.abs(cl[last]-e5[last])/Math.max(Math.abs(cl[last]),1)),gap:Math.abs(cl[last]-e5[last])/Math.max(Math.abs(cl[last]),1)},bb:{label:\"Bollinger (20, 2)\",matched:checks.bb,detail:\"Price \"+money(cl[last])+\"; lower \"+money(lower)+\", middle \"+money(mid)+\", upper \"+money(upper),gap:Math.max(0,(b===\"lower\"?lo[last]-lower:b===\"upper\"?upper-hi[last]:Math.abs(cl[last]-mid))/Math.max(Math.abs(cl[last]),1))},vwap:{label:\"VWAP\",matched:checks.vwap,detail:\"Price \"+money(cl[last])+\" vs VWAP \"+money(vwap)+\"; gap \"+(Number.isFinite(vwap)?percent(Math.abs(cl[last]-vwap)/Math.max(Math.abs(cl[last]),1)):\"unavailable\"),gap:Number.isFinite(vwap)?Math.abs(cl[last]-vwap)/Math.max(Math.abs(cl[last]),1):1}};\nreturn {checks,diagnostics,rsi,close:cl[last],ema:e5[last],macd:ml[last],signal:sig[last],vwap};\n}\nasync function scan(){\nlet btn=$(\"scan\");btn.disabled=true;$(\"stopScan\").disabled=false;activeRunCancelled=false;let rows=[];activeRunId=crypto.randomUUID?crypto.randomUUID():\"run-\"+Date.now()+\"-\"+Math.random().toString(36).slice(2);runStartedAt=new Date().toISOString();switchTab(\"scanner\");showRunProgress(0,0,\"Connecting to Zerodha and preparing scan\");$(\"status\").textContent=\"Starting scan…\";await persistRun({status:\"running\",universe:$(\"universe\").value,timeframe:$(\"tf\").value,startedAt:runStartedAt,completed:0,total:0,exactMatches:0,nearMatches:0,errorCount:0,summary:\"Preparing scan\"});\ntry{\nlet universe=$(\"universe\").value;if(!universe){$(\"status\").textContent=\"Select your instrument before starting a scan.\";return;}let holdings=[],isIndex=universe!==\"holdings\",isFuture=universe===\"niftyfuture\"||universe===\"bankniftyfuture\",indexLabel=universe===\"banknifty\"||universe===\"bankniftyfuture\"?\"NIFTY BANK\":\"NIFTY 50\";\n$(\"status\").textContent=isFuture?\"Loading nearest \"+indexLabel+\" futures contract…\":isIndex?\"Loading \"+indexLabel+\" constituents…\":\"Fetching live holdings from Zerodha...\";\nlet endpoint=universe===\"banknifty\"?\"/api/portfolio/banknifty\":universe===\"nifty50\"?\"/api/portfolio/nifty50\":universe===\"commodityfutures\"?\"/api/portfolio/commodityfutures\":\"/api/portfolio/holdings\",hr,hd;\nif(isFuture){hr=await fetch(\"/api/portfolio/indexfuture?index=\"+(universe===\"bankniftyfuture\"?\"banknifty\":\"nifty\"),{cache:\"no-store\"});hd=await hr.json();if(hr.ok)hd={instruments:hd.instrument?[hd.instrument]:[]};}else{hr=await fetch(endpoint,{cache:\"no-store\"});hd=await hr.json();}\nif(!hr.ok)throw Error(hd.error||\"Could not load instruments\");holdings=(isIndex?hd.instruments:hd.holdings||[]).filter(h=>h.instrumentToken);await persistRun({total:holdings.length,summary:\"Loaded instruments\"});showRunProgress(0,holdings.length,\"Scanning instruments\");if(!holdings.length)throw Error(\"No eligible instruments with historical-data tokens found.\");\nlet interval=$(\"tf\").value,to=new Date(),from=new Date(to);from.setDate(from.getDate()-(interval===\"day\"?120:10));let stamp=d=>d.toISOString().slice(0,19).replace(\"T\",\" \"),selected=[...document.querySelectorAll(\".rule-check:checked\")].map(x=>x.value);if(!selected.length)throw Error(\"Select at least one indicator rule.\");\nlet cursor=0,completed=0,concurrency=10,stopRequested=false;async function worker(){while(true){if(activeRunCancelled){stopRequested=true;return;}let index=cursor++;if(index>=holdings.length||stopRequested)return;if(index%10===0){try{const stateResponse=await fetch(\"/api/runs\",{cache:\"no-store\"}),stateData=await stateResponse.json(),current=(stateData.runs||[]).find(x=>x.id===activeRunId);if(current?.status===\"cancelled\"){stopRequested=true;$(\"status\").textContent=\"Run cancelled by user.\";$( \"runStatus\").textContent=\"CANCELLED\";$( \"runLoader\").hidden=true;return;}}catch(e){}}if(stopRequested)return;let h=holdings[index];try{$(\"status\").textContent=\"Scanning \"+(isIndex?indexLabel:universe.toUpperCase())+\": \"+completed+\"/\"+holdings.length+\" completed\";let q=new URLSearchParams({instrument_token:h.instrumentToken,symbol:h.tradingsymbol,exchange:h.exchange,from:stamp(from),to:stamp(to),interval}),res=await fetch(\"/api/portfolio/history?\"+q,{cache:\"no-store\"}),data=await res.json();if(!res.ok)throw Error(data.error||\"History unavailable\");let m=calc(data.candles||[]),n=selected.filter(k=>m.checks[k]).length,ok=$(\"logicAnd\").checked?n===selected.length:n>0;rows[index]={h,m,n,selected,ok,exact:n===selected.length};}catch(e){rows[index]={h,error:e.message,n:-1,selected};}finally{completed++;$(\"status\").textContent=\"Scanning \"+(isIndex?indexLabel:universe.toUpperCase())+\": \"+completed+\"/\"+holdings.length+\" completed…\";showRunProgress(completed,holdings.length,\"Scanning \"+(isIndex?indexLabel:universe.toUpperCase()));await persistRun({status:\"running\",completed,total:holdings.length,summary:\"Scanning instruments\"});}}}\nawait Promise.all(Array.from({length:Math.min(concurrency,holdings.length)},()=>worker()));if(stopRequested){await persistRun({status:\"cancelled\",finishedAt:new Date().toISOString(),summary:\"Cancelled by user\"});refreshRunMonitor();return;}\nlet valid=rows.filter(x=>x&&!x.error),exact=valid.filter(x=>x.exact),near=valid.filter(x=>!x.exact&&x.n>0).sort((a,b)=>b.n-a.n||a.selected.filter(k=>!a.m.checks[k]).reduce((v,k)=>v+(a.m.diagnostics[k]?.gap||0),0)-b.selected.filter(k=>!b.m.checks[k]).reduce((v,k)=>v+(b.m.diagnostics[k]?.gap||0),0)),none=valid.filter(x=>x.n===0);\n$(\"count\").textContent=exact.length+\" exact · \"+near.length+\" near matches\";$(\"results\").replaceChildren();\nlet addSection=(heading,items,caption)=>{let section=document.createElement(\"section\");section.style.cssText=\"margin-top:16px\";let title=document.createElement(\"h3\");title.textContent=heading+\" (\"+items.length+\")\";title.style.cssText=\"font-size:14px;margin:0 0 5px;color:#253247\";section.append(title);if(caption){let p=document.createElement(\"p\");p.textContent=caption;p.style.cssText=\"font-size:12px;color:#718096;margin:0 0 9px\";section.append(p)}if(!items.length){let empty=document.createElement(\"div\");empty.className=\"empty\";empty.textContent=\"No tickers in this group.\";section.append(empty)}items.forEach(x=>{let card=document.createElement(\"article\");card.style.cssText=\"border:1px solid #e3eaf1;border-radius:13px;padding:13px;margin:8px 0;background:#fff\";let head=document.createElement(\"div\");head.style.cssText=\"display:flex;justify-content:space-between;gap:10px;align-items:center\";let name=document.createElement(\"strong\");name.textContent=x.h.tradingsymbol;let score=document.createElement(\"span\");score.textContent=x.n+\"/\"+x.selected.length+\" matched\";score.style.cssText=\"font-size:12px;font-weight:800;color:\"+(x.exact?\"#087f5b\":\"#9a6700\");head.append(name,score);card.append(head);let list=document.createElement(\"div\");list.style.cssText=\"display:grid;gap:6px;margin-top:10px\";x.selected.forEach(k=>{let d=x.m.diagnostics[k],line=document.createElement(\"div\");line.style.cssText=\"font-size:12px;line-height:1.45;color:\"+(d.matched?\"#087f5b\":\"#9a6700\");line.textContent=(d.matched?\"✓ \":\"✕ \")+d.label+\" — \"+d.detail;list.append(line)});card.append(list);section.append(card)});$(\"results\").append(section)};\nlet ai=document.createElement(\"section\");ai.style.cssText=\"margin-top:4px\";let aiTitle=document.createElement(\"h3\");aiTitle.textContent=\"AI ticker shortlist\";aiTitle.style.cssText=\"font-size:14px;margin:0 0 8px\";ai.append(aiTitle);let signals=exact.map(x=>({ticker:x.h.tradingsymbol,matched:x.n,rsi:x.m.rsi,conditions:x.selected.filter(k=>x.m.checks[k]).map(k=>({rsi:\"RSI\",macd:\"MACD\",ema:\"EMA\",bb:\"Bollinger\",vwap:\"VWAP\"}[k]))})),summary=\"No exact matches\";\nif(signals.length){$(\"status\").textContent=\"Generating AI summary for exact matches…\";let sr=await fetch(\"/api/scan/summary\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({signals})}),sd=await sr.json();if(!sr.ok)throw Error(sd.error||\"AI ticker summary unavailable\");summary=sd.summary||summary}\nlet summaryBox=document.createElement(\"div\");summaryBox.className=\"empty\";summaryBox.textContent=summary;ai.append(summaryBox);$(\"results\").append(ai);\naddSection(\"Near matches\",near,\"Ranked by conditions matched; every failed rule shows its current value and distance/context.\");addSection(\"No conditions matched\",none,\"No selected condition passed for these instruments.\");\nlet errors=rows.filter(x=>x?.error);if(errors.length){let note=document.createElement(\"p\");note.style.cssText=\"font-size:12px;color:#9a6700\";note.textContent=errors.length+\" instruments could not be evaluated because historical data or indicators were unavailable.\";$(\"results\").append(note)}\n$(\"status\").textContent=\"Scan complete · \"+rows.length+\" checked · \"+exact.length+\" exact · \"+near.length+\" near matches.\";await persistRun({status:\"complete\",completed:rows.length,total:holdings.length,exactMatches:exact.length,nearMatches:near.length,errorCount:rows.filter(x=>x?.error).length,finishedAt:new Date().toISOString(),summary:exact.length?exact.map(x=>x.h.tradingsymbol).join(\", \"):\"No exact matches\"});showRunProgress(rows.length,holdings.length,\"Scan complete\");$(\"runStatus\").textContent=\"COMPLETE\";$(\"runExact\").textContent=String(exact.length);$(\"runDuration\").textContent=durationLabel(Date.now()-Date.parse(runStartedAt));refreshRunMonitor();\nif(exact.length){const allowed=new Set(exact.map(x=>x.h.tradingsymbol));const matchedTickers=summary.split(\",\").map(x=>x.trim()).filter(x=>allowed.has(x)).slice(0,5).join(\", \");if(matchedTickers)fetch(\"/api/notifications/ntfy\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({message:matchedTickers})}).then(r=>{if(!r.ok)throw Error(\"ntfy delivery failed (\"+r.status+\")\");$(\"status\").textContent+=\" · ntfy sent\";}).catch(e=>{$(\"status\").textContent+=\" · ntfy failed: \"+e.message;});}}catch(e){$(\"status\").textContent=e.message;$(\"results\").textContent=\"Summary unavailable\";await persistRun({status:\"failed\",finishedAt:new Date().toISOString(),errorMessage:e.message,summary:\"Scan failed\"});$(\"runStatus\").textContent=\"FAILED\";$(\"runMeta\").textContent=e.message;refreshRunMonitor();}finally{btn.disabled=false;$(\"stopScan\").disabled=true;$(\"runLoader\").hidden=true}\n}$(\"stopScan\").addEventListener(\"click\",async()=>{if(!activeRunId||activeRunCancelled)return;const b=$(\"stopScan\");b.disabled=true;b.textContent=\"Stopping…\";activeRunCancelled=true;try{const r=await fetch(\"/api/runs/\"+encodeURIComponent(activeRunId)+\"/cancel\",{method:\"POST\",cache:\"no-store\"}),d=await r.json();if(!r.ok)throw Error(d.error||\"Unable to stop run\");$(\"status\").textContent=\"Stop requested. Finishing the current instrument…\";}catch(e){activeRunCancelled=false;b.disabled=false;$(\"status\").textContent=\"Stop failed: \"+e.message;}finally{b.textContent=\"Stop current run\";}});$(\"logicAnd\").addEventListener(\"change\",()=>{if($(\"logicAnd\").checked)$(\"logicOr\").checked=false;else if(!$(\"logicOr\").checked)$(\"logicAnd\").checked=true});$(\"logicOr\").addEventListener(\"change\",()=>{if($(\"logicOr\").checked)$(\"logicAnd\").checked=false;else if(!$(\"logicAnd\").checked)$(\"logicOr\").checked=true});function updateVwapAvailability(){let daily=$(\"tf\").value===\"day\",check=document.querySelector(\".rule-check[value=\\\"vwap\\\"]\");check.disabled=daily;if(daily)check.checked=false;$(\"vwapNote\").textContent=daily?\"VWAP is an intraday indicator. Select an intraday timeframe to use it.\":\"VWAP is calculated from the current trading session.\";}$(\"tf\").addEventListener(\"change\",updateVwapAvailability);updateVwapAvailability();$(\"scan\").addEventListener(\"click\",scan);\n(async()=>{try{let r=await fetch(\"/api/portfolio/holdings\",{cache:\"no-store\"});if(r.ok){let d=await r.json();$(\"conn\").textContent=\"ZERODHA · CONNECTED\";$(\"status\").textContent=(d.holdingsCount||0)+\" holdings available. Configure and scan.\"}else $(\"conn\").textContent=\"ZERODHA · RECONNECT\"}catch{$(\"conn\").textContent=\"ZERODHA · OFFLINE\"}})();\n\nlet editingSetupId=null,editingConfigId=null,savedScannerConfigs=[];function readSetup(){const rules={};document.querySelectorAll(\".rule-check\").forEach(e=>rules[e.value]={enabled:e.checked});Object.assign(rules.rsi,{min:+$(\"rmin\").value,max:+$(\"rmax\").value,period:14});Object.assign(rules.macd,{condition:$(\"macd\").value,fast:12,slow:26,signal:9});Object.assign(rules.ema,{condition:$(\"ema\").value,period:5});Object.assign(rules.bb,{condition:$(\"bb\").value,period:20,multiplier:2});Object.assign(rules.vwap,{condition:$(\"vwap\").value});return {universe:$(\"universe\").value,timeframe:$(\"tf\").value,logic:$(\"logicAnd\").checked?\"AND\":\"OR\",rules,schedule:{enabled:$(\"scheduleEnabled\").value===\"true\",everyMinutes:+$(\"scheduleEvery\").value,start:$(\"scheduleStart\").value,end:$(\"scheduleEnd\").value,days:[...$(\"scheduleDays\").selectedOptions].map(o=>+o.value)}};}function applySetup(c){$(\"universe\").value=c.universe;$(\"tf\").value=c.timeframe;for(const [k,v] of Object.entries(c.rules||{})){let e=document.querySelector(\".rule-check[value='\"+k+\"']\");if(e)e.checked=!!v.enabled;}let r=c.rules||{},s=c.schedule||{};$(\"rmin\").value=r.rsi?.min??30;$(\"rmax\").value=r.rsi?.max??35;$(\"macd\").value=r.macd?.condition||\"crossup\";$(\"ema\").value=r.ema?.condition||\"above\";$(\"bb\").value=r.bb?.condition||\"lower\";$(\"vwap\").value=r.vwap?.condition||\"above\";$(\"logicAnd\").checked=c.logic!==\"OR\";$(\"logicOr\").checked=c.logic===\"OR\";$(\"scheduleEvery\").value=s.everyMinutes||30;$(\"scheduleStart\").value=s.start||\"09:00\";$(\"scheduleEnd\").value=s.end||\"18:00\";$(\"scheduleEnabled\").value=s.enabled===false?\"false\":\"true\";[...$(\"scheduleDays\").options].forEach(o=>o.selected=(s.days||[1,2,3,4,5]).includes(+o.value));updateScanLabel();updateVwapAvailability();}async function loadScannerConfigs(){const r=await fetch(\"/api/configurations\",{cache:\"no-store\"}),d=await r.json();if(!r.ok)throw Error(d.error||\"Unable to load scanner configurations\");savedScannerConfigs=d.configs||[];for(const id of [\"scheduleConfig\",\"savedConfigPicker\"]){const el=$(id);if(!el)continue;const selected=el.value;el.replaceChildren();const first=document.createElement(\"option\");first.value=\"\";first.textContent=savedScannerConfigs.length?\"Choose a saved configuration\":\"No saved configurations yet\";el.append(first);savedScannerConfigs.forEach(c=>{const o=document.createElement(\"option\");o.value=c.id;o.textContent=c.name;el.append(o);});if(savedScannerConfigs.some(c=>c.id===selected))el.value=selected;}const picker=$(\"savedConfigPicker\");if(picker)picker.disabled=!savedScannerConfigs.length;}\nasync function saveScannerConfig(){const current=readSetup(),config={universe:current.universe,timeframe:current.timeframe,logic:current.logic,rules:current.rules},r=await fetch(\"/api/configurations\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({id:editingConfigId,name:$(\"configName\").value,config})}),d=await r.json();if(!r.ok)throw Error(d.error||\"Unable to save configuration\");editingConfigId=d.savedId;await loadScannerConfigs();$(\"scheduleConfig\").value=editingConfigId;$(\"configStatus\").textContent=\"Saved configuration: \"+$(\"configName\").value;}\n$(\"applySavedConfig\").onclick=()=>{const cfg=savedScannerConfigs.find(c=>c.id===$(\"savedConfigPicker\").value);if(!cfg){$(\"savedConfigStatus\").textContent=\"Select a saved configuration first.\";return;}applySetup(cfg.config);editingConfigId=cfg.id;$(\"configName\").value=cfg.name;$(\"savedConfigStatus\").textContent=\"Loaded: \"+cfg.name;$(\"configStatus\").textContent=\"Configuration loaded. Review settings before scanning.\";};\n$(\"saveConfig\").onclick=async()=>{const b=$(\"saveConfig\");b.disabled=true;const old=b.textContent;b.textContent=\"Saving…\";try{await saveScannerConfig();}catch(e){$(\"configStatus\").textContent=\"Save failed: \"+e.message;}finally{b.disabled=false;b.textContent=old;}};\nasync function loadSetups(savedData){const d=savedData||await (async()=>{const [__,response]=await Promise.all([loadScannerConfigs(),fetch(\"/api/schedules\",{cache:\"no-store\"})]);const data=await response.json();if(!response.ok)throw Error(data.error||\"Unable to load schedules\");return data;})();const host=$(\"savedSetups\");host.replaceChildren();if(!d.setups.length){const empty=document.createElement(\"div\");empty.className=\"empty\";empty.textContent=\"No saved scans yet. Create your first schedule below.\";host.append(empty);}d.setups.forEach(s=>{const card=document.createElement(\"article\");card.style.cssText=\"border:1px solid #e2e8f0;border-radius:14px;padding:16px;margin:10px 0;background:#fff\";const top=document.createElement(\"div\"),name=document.createElement(\"strong\"),badge=document.createElement(\"span\"),meta=document.createElement(\"div\"),actions=document.createElement(\"div\");top.style.cssText=\"display:flex;justify-content:space-between;align-items:center;gap:12px\";name.textContent=s.name;badge.textContent=s.enabled?\"ACTIVE\":\"PAUSED\";badge.style.cssText=\"font-size:11px;font-weight:800;padding:5px 9px;border-radius:20px;background:\"+(s.enabled?\"#e8f6f1\":\"#f1f5f9\")+\";color:\"+(s.enabled?\"#087f5b\":\"#64748b\");meta.style.cssText=\"font-size:12px;color:#64748b;margin:9px 0 12px\";const sc=s.config?.schedule||{};meta.textContent=\"Configuration: \"+(s.configName||\"Missing configuration\")+\" · \"+(s.config?.universe||\"holdings\")+\" · \"+(s.config?.timeframe||\"5minute\")+\" · Every \"+(sc.everyMinutes||30)+\" min · \"+(sc.start||\"09:00\")+\"–\"+(sc.end||\"18:00\")+\" IST\";actions.style.cssText=\"display:flex;gap:8px;flex-wrap:wrap\";const edit=document.createElement(\"button\"),run=document.createElement(\"button\"),pause=document.createElement(\"button\"),del=document.createElement(\"button\");edit.className=pause.className=del.className=\"secondary\";edit.textContent=\"Edit\";run.textContent=\"Run now\";pause.textContent=s.enabled?\"Pause\":\"Resume\";del.textContent=\"Delete\";edit.onclick=()=>{editingSetupId=s.id;showScheduleEditor();$(\"setupName\").value=s.name;$(\"scheduleConfig\").value=s.configId||\"\";$(\"scheduleEvery\").value=s.schedule?.everyMinutes||30;$(\"scheduleStart\").value=s.schedule?.start||\"09:00\";$(\"scheduleEnd\").value=s.schedule?.end||\"18:00\";$(\"scheduleEnabled\").value=s.schedule?.enabled===false?\"false\":\"true\";[...$(\"scheduleDays\").options].forEach(o=>o.selected=(s.schedule?.days||[1,2,3,4,5]).includes(+o.value));$(\"scheduleFormTitle\").textContent=\"Edit schedule · \"+s.name;$(\"saveSetup\").textContent=\"Update schedule\";$(\"setupName\").scrollIntoView({behavior:\"smooth\",block:\"center\"});};run.onclick=async()=>{run.disabled=true;const old=run.textContent;run.textContent=\"Running…\";try{const rr=await fetch(\"/api/schedules/\"+encodeURIComponent(s.id)+\"/run-now\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:\"{}\"}),out=await rr.json();if(!rr.ok)throw Error(out.error||\"Manual scan failed\");const x=out.run||{};run.textContent=\"Completed\";$(\"ntfyTopic\").textContent=\"Last run: \"+(x.checked||0)+\" checked · \"+(x.exact_count||0)+\" exact · \"+(x.near_count||0)+\" near · \"+(x.error_count||0)+\" errors · notification \"+(x.notification_status||\"unknown\");await refreshScheduleOverview();await refreshRunMonitor();}catch(e){run.textContent=\"Failed\";$(\"ntfyTopic\").textContent=e.message;}finally{run.disabled=false;setTimeout(()=>run.textContent=old,3500);}};pause.onclick=async()=>{pause.disabled=true;try{const rr=await fetch(\"/api/schedules\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({id:s.id,name:s.name,configId:s.configId,schedule:s.schedule,enabled:!s.enabled})}),out=await rr.json();if(!rr.ok)throw Error(out.error||\"Could not update schedule\");await loadSetups();await refreshScheduleOverview();}catch(e){$(\"ntfyTopic\").textContent=e.message;pause.disabled=false;}};del.onclick=async()=>{if(!confirm(\"Delete this saved scan?\"))return;const rr=await fetch(\"/api/schedules/\"+encodeURIComponent(s.id),{method:\"DELETE\"});if(!rr.ok){$(\"ntfyTopic\").textContent=\"Could not delete schedule.\";return;}await loadSetups();await refreshScheduleOverview();};actions.append(edit,run,pause,del);top.append(name,badge);card.append(top,meta,actions);host.append(card);});if(!d.setups.length){editingSetupId=null;$(\"setupName\").value=\"New setup\";applySetup({\"universe\":\"holdings\",\"timeframe\":\"5minute\",\"logic\":\"AND\",\"rules\":{\"rsi\":{\"enabled\":true,\"min\":30,\"max\":35},\"macd\":{\"enabled\":true,\"condition\":\"crossup\"},\"ema\":{\"enabled\":true,\"condition\":\"above\"},\"bb\":{\"enabled\":true,\"condition\":\"lower\"},\"vwap\":{\"enabled\":true,\"condition\":\"above\"}},\"schedule\":{\"enabled\":true,\"everyMinutes\":30,\"start\":\"09:00\",\"end\":\"18:00\",\"days\":[1,2,3,4,5]}});}}async function saveSetup(){const b=$(\"saveSetup\"),old=b.textContent;b.disabled=true;b.textContent=\"Saving schedule…\";$(\"ntfyTopic\").textContent=\"Saving your schedule…\";try{let r=await fetch(\"/api/schedules\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({id:editingSetupId,name:$(\"setupName\").value,configId:$(\"scheduleConfig\").value,schedule:{enabled:$(\"scheduleEnabled\").value===\"true\",everyMinutes:+$(\"scheduleEvery\").value,start:$(\"scheduleStart\").value,end:$(\"scheduleEnd\").value,days:[...$(\"scheduleDays\").selectedOptions].map(o=>+o.value)}})}),d=await r.json();if(!r.ok)throw Error(d.error);editingSetupId=d.savedId;await loadSetups(d);await refreshScheduleOverview(d.setups||[]);$(\"scheduleEditor\").hidden=true;switchScheduleTab(\"manage\");$(\"ntfyTopic\").textContent=\"Schedule saved. You can edit it from the list below.\";}finally{b.disabled=false;b.textContent=old;}} $(\"saveSetup\").onclick=()=>saveSetup().catch(e=>{$(\"ntfyTopic\").textContent=\"Save failed: \"+e.message;});function startNewSchedule(){editingSetupId=null;$(\"setupName\").value=\"\";$(\"scheduleFormTitle\").textContent=\"Create schedule\";$(\"saveSetup\").textContent=\"Save schedule\";$(\"scheduleEditor\").hidden=false;showScheduleEditor();}$(\"newSetup\").onclick=()=>{$(\"scheduleEditor\").hidden=true;switchScheduleTab(\"manage\");};$(\"newScheduleTop\").onclick=startNewSchedule;$(\"deleteAllSchedules\").onclick=async()=>{const count=$(\"savedSetups\").querySelectorAll(\"article\").length;if(!count){$(\"ntfyTopic\").textContent=\"There are no saved schedules to delete.\";return;}if(!confirm(\"Delete all \"+count+\" saved schedules? This cannot be undone. Run history will be retained.\"))return;const b=$(\"deleteAllSchedules\");b.disabled=true;const old=b.textContent;b.textContent=\"Deleting…\";try{const r=await fetch(\"/api/schedules\",{method:\"DELETE\"}),d=await r.json();if(!r.ok)throw Error(d.error||\"Could not delete schedules\");editingSetupId=null;await loadSetups();await refreshScheduleOverview();$(\"ntfyTopic\").textContent=\"Deleted \"+d.deleted+\" schedules. Run history was retained.\";}catch(e){$(\"ntfyTopic\").textContent=\"Delete failed: \"+e.message;}finally{b.disabled=false;b.textContent=old;}};loadSetups().then(refreshScheduleOverview).catch(e=>$(\"savedSetups\").textContent=e.message);\nasync function loadTelegramStatus(){try{const r=await fetch(\"/api/notifications/telegram\",{cache:\"no-store\"}),d=await r.json();if(!r.ok)throw Error(d.error||\"Unable to load Telegram settings\");$(\"ntfyTopic\").textContent=d.configured?\"Telegram configured · Chat ID ending \"+String(d.chatId||\"\").slice(-4):\"Telegram is not configured. Add your new bot token and chat ID.\";if(d.chatId)$(\"telegramChatId\").value=d.chatId;}catch(e){$(\"ntfyTopic\").textContent=\"Telegram settings: \"+e.message;}}$(\"saveTelegram\").addEventListener(\"click\",async()=>{const b=$(\"saveTelegram\"),old=b.textContent;b.disabled=true;b.textContent=\"Saving securely…\";try{const r=await fetch(\"/api/notifications/telegram\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({botToken:$(\"telegramBotToken\").value,chatId:$(\"telegramChatId\").value})}),d=await r.json();if(!r.ok)throw Error(d.error||\"Could not save Telegram settings\");$(\"telegramBotToken\").value=\"\";$(\"ntfyTopic\").textContent=\"Telegram settings saved and encrypted in D1. Bot: @\"+(d.bot||\"connected\")+\" · Chat ID ending \"+String(d.chatId).slice(-4);b.textContent=\"Saved\";}catch(e){$(\"ntfyTopic\").textContent=\"Save failed: \"+e.message;b.textContent=\"Save failed\";}finally{b.disabled=false;setTimeout(()=>b.textContent=old,3000);}});loadTelegramStatus();$(\"testLoginReminder\").addEventListener(\"click\",async()=>{const b=$(\"testLoginReminder\"),old=b.textContent;b.disabled=true;b.textContent=\"Sending reminder…\";try{const r=await fetch(\"/api/notifications/test-login-reminder\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:\"{}\"}),d=await r.json();if(!r.ok)throw Error(d.error||\"Login reminder test failed\");$(\"ntfyTopic\").textContent=\"6 AM Zerodha login reminder test sent to Telegram. Check your phone for both portal links.\";b.textContent=\"Reminder sent\";}catch(e){$(\"ntfyTopic\").textContent=\"Login reminder test failed: \"+e.message;b.textContent=\"Test failed\";}finally{b.disabled=false;setTimeout(()=>b.textContent=old,3500);}});$(\"testNotification\").addEventListener(\"click\",async()=>{const b=$(\"testNotification\");b.disabled=true;const old=b.textContent;b.textContent=\"Sending test…\";try{const r=await fetch(\"/api/notifications/test\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:\"{}\"}),d=await r.json();if(!r.ok)throw Error(d.error||\"Notification failed\");$(\"ntfyTopic\").textContent=\"Telegram test message accepted by Telegram. Check your phone.\";b.textContent=\"Test sent\";}catch(e){$(\"ntfyTopic\").textContent=\"Telegram test failed: \"+e.message;b.textContent=\"Test failed\";}finally{b.disabled=false;setTimeout(()=>{b.textContent=old;},3000);}});\n</script></body></html>", {headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff","content-security-policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'"}});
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

    // Public brand assets must be served before dashboard/API authentication routing.
    if (request.method === "GET" && (url.pathname === "/favicon.svg" || url.pathname === "/brand/banner.svg")) {
      const favicon = url.pathname === "/favicon.svg";
      const svg = favicon
        ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#101827"/><path d="M18 78 105 16 87 92 48 110 66 77Z" fill="#00c9bd"/><path d="m66 77 21 15 18-76-39 61Z" fill="#0b3158"/><path d="m48 110 39-18-21-15Z" fill="#fff"/><path d="m72 65 4-18 10-5-4 19Zm15-4 4-24 10-5-4 27Zm14-3 5-31 10-4-5 33Z" fill="#a3f000"/></svg>'
        : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 180"><rect width="960" height="180" rx="20" fill="#101827"/><g transform="translate(28 24) scale(1.12)"><path d="M18 78 105 16 87 92 48 110 66 77Z" fill="#00c9bd"/><path d="m66 77 21 15 18-76-39 61Z" fill="#0b3158"/><path d="m48 110 39-18-21-15Z" fill="#fff"/><path d="m72 65 4-18 10-5-4 19Zm15-4 4-24 10-5-4 27Zm14-3 5-31 10-4-5 33Z" fill="#a3f000"/></g><text x="190" y="84" font-family="Arial,sans-serif" font-size="56" font-weight="800" fill="#f5f9ff">KiteRunner</text><text x="194" y="123" font-family="Arial,sans-serif" font-size="19" letter-spacing="2" fill="#97aec4">MARKET SCANNER · ZERODHA-POWERED</text></svg>';
      return new Response(svg, { headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" } });
    }

    if ((url.pathname === "/dashboard" || url.pathname.startsWith("/api/")) && (request.method === "GET" || (url.pathname.startsWith("/api/") && request.method === "POST" && ["/api/portfolio/snapshot","/api/watchlist/items","/api/ai/ask","/api/ai/summarize","/api/ai/chat/reset","/api/scan/summary","/api/notifications/ntfy","/api/notifications/test","/api/notifications/test-login-reminder","/api/notifications/telegram","/api/schedules","/api/configurations","/api/runs","/api/cache/stats","/api/auth/logout"].includes(url.pathname)) || (url.pathname.startsWith("/api/schedules/") && request.method==="POST" && url.pathname.endsWith("/run-now")) || (url.pathname.startsWith("/api/watchlist/items/") && request.method === "DELETE") || (url.pathname === "/api/runs" && request.method === "DELETE") || (url.pathname === "/api/schedules" && request.method === "DELETE") || (url.pathname.startsWith("/api/schedules/") && request.method === "DELETE") || (url.pathname.startsWith("/api/runs/") && url.pathname.endsWith("/cancel") && request.method === "POST"))) {
      const authFailure = dashboardAuth(request, env);
      if (authFailure) return authFailure;

      if (!env.KITE_DB) {
        return json({ error: "AQUILA D1 database binding KITE_DB is unavailable." }, 503);
      }
      // AI demo mode and saved-chat operations do not require Zerodha credentials.
      // Live portfolio requests validate Zerodha credentials in the relevant Kite API helpers.


       if(url.pathname==="/api/cache/stats"&&request.method==="GET"){try{return json(await readKiteRunnerCacheStats(env));}catch(e){return json({error:e.message||"Unable to read cache statistics."},500);}}if(url.pathname==="/api/auth/logout"&&request.method==="POST"){try{await env.KITE_DB.prepare("DELETE FROM kite_sessions WHERE id=1").run();return json({loggedOut:true});}catch(e){return json({error:"Unable to clear the Zerodha session."},500);}}
       if(url.pathname==="/api/ai/chat"&&request.method==="GET"){
         try{return json({chat:await getAquilaChat(env)});}catch(error){return json({error:"Unable to load saved AI conversation."},500);}
       }
       if(url.pathname==="/api/ai/chat/reset"&&request.method==="POST"){
         try{return json({chat:await saveAquilaChat(env,{summary:"",messages:[],exchangeCount:0})});}catch(error){return json({error:"Unable to reset saved AI conversation."},500);}
       }
      if(url.pathname==="/api/ai/summarize"&&request.method==="POST"){
         try{return json(await summarizeAquilaChat(env,await request.json()));}catch(error){return json({error:error.message||"Unable to summarize conversation."},400);}
       }
       if(url.pathname==="/api/runs"&&request.method==="GET"){try{return json(await readAquilaRuns(env));}catch(e){return json({error:e.message},500);}}if(url.pathname.startsWith("/api/runs/")&&url.pathname.endsWith("/cancel")&&request.method==="POST"){try{const id=decodeURIComponent(url.pathname.split("/").slice(-2)[0]);if(id.startsWith("scheduled-")){const n=Number(id.slice(10));await env.KITE_DB.prepare("UPDATE aquila_scan_runs SET status='cancelled',summary='Cancelled by user' WHERE id=? AND status='running'").bind(n).run();}else{await env.KITE_DB.prepare("UPDATE aquila_run_monitor SET status='cancelled',finished_at=CURRENT_TIMESTAMP,error_message='Cancelled by user',updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='running'").bind(id).run();}return json({cancelled:true,id});}catch(e){return json({error:e.message||"Unable to stop run."},500);}}if(url.pathname==="/api/runs"&&request.method==="POST"){try{return json(await writeAquilaRun(env,await request.json()));}catch(e){return json({error:e.message},400);}}if(url.pathname==="/api/runs"&&request.method==="DELETE"){try{const [manual,scheduled]=await Promise.all([env.KITE_DB.prepare("SELECT COUNT(*) AS count FROM aquila_run_monitor").first(),env.KITE_DB.prepare("SELECT COUNT(*) AS count FROM aquila_scan_runs").first()]);const deletedManual=Number(manual?.count)||0,deletedScheduled=Number(scheduled?.count)||0;await env.KITE_DB.batch([env.KITE_DB.prepare("DELETE FROM aquila_run_monitor"),env.KITE_DB.prepare("DELETE FROM aquila_scan_runs")]);return json({deletedManual,deletedScheduled,deleted:deletedManual+deletedScheduled,cleared:true,message:"All manual and scheduled run records were permanently deleted."});}catch(e){return json({error:e.message||"Unable to delete run history."},500);}}if(url.pathname==="/api/notifications/telegram"&&request.method==="GET"){try{const cfg=await getTelegramSettings(env);return json({configured:cfg.configured,chatId:cfg.chatId});}catch(e){return json({error:e.message||"Unable to read Telegram settings."},500);}}if(url.pathname==="/api/notifications/telegram"&&request.method==="POST"){try{return json(await saveTelegramSettings(env,await request.json()));}catch(e){return json({error:e.message||"Unable to save Telegram settings."},400);}}if(url.pathname==="/api/configurations"&&request.method==="GET"){try{return json({configs:await listScanConfigs(env)});}catch(e){return json({error:e.message},500);}}if(url.pathname==="/api/configurations"&&request.method==="POST"){try{return json(await saveScanConfig(env,await request.json()));}catch(e){return json({error:e.message},400);}}if(url.pathname==="/api/schedules"&&request.method==="GET"){try{return json({setups:await listScanSetups(env)});}catch(e){return json({error:e.message},500);}}
      if(url.pathname==="/api/schedules"&&request.method==="POST"){try{return json(await saveScanSetup(env,await request.json()));}catch(e){return json({error:e.message},400);}}
      if(url.pathname.startsWith("/api/schedules/")&&url.pathname.endsWith("/run-now")&&request.method==="POST"){const id=url.pathname.split("/").slice(-2)[0];const setup=(await listScanSetups(env)).find(x=>x.id===id);if(!setup)return json({error:"Saved scan setup not found."},404);if(!setup.enabled)return json({error:"Enable this setup before running it manually."},400);const session=await env.KITE_DB.prepare("SELECT expires_at FROM kite_sessions WHERE id=1").first();if(!session?.expires_at||new Date(session.expires_at)<=new Date())return json({error:"Zerodha session is missing or expired. Reconnect Zerodha, then run again."},401);const runKey="manual-"+Date.now();const task=scheduledAquila(env,{forceSetupId:id,runKey});try{await task;const result=await env.KITE_DB.prepare("SELECT status,total,checked,exact_count,near_count,error_count,notification_status,notification_error,summary FROM aquila_scan_runs WHERE setup_id=? AND run_key=?").bind(id,runKey).first();return json({accepted:true,setup:setup.name,run:result||null});}catch(e){return json({error:e.message||"Manual scan failed."},502);}}
      if(url.pathname==="/api/schedules"&&request.method==="DELETE"){try{const before=await env.KITE_DB.prepare("SELECT COUNT(*) AS count FROM aquila_scan_setups").first();await env.KITE_DB.prepare("DELETE FROM aquila_scan_setups").run();return json({deleted:Number(before?.count)||0,setups:[]});}catch(e){return json({error:e.message},400);}} if(url.pathname.startsWith("/api/schedules/")&&request.method==="DELETE"){try{await env.KITE_DB.prepare("DELETE FROM aquila_scan_setups WHERE id=?").bind(url.pathname.split("/").pop()).run();return json({setups:await listScanSetups(env)});}catch(e){return json({error:e.message},400);}}
      if(url.pathname==="/api/scan/summary"&&request.method==="POST"){try{return json(await summarizeAquilaSignals(env,await request.json()));}catch(error){return json({error:error instanceof Error?error.message:"Unable to summarize scan signals."},502);}}
        if(url.pathname==="/api/notifications/ntfy"&&request.method==="POST"){try{return json(await sendAquilaNtfy(env,await request.json()));}catch(error){return json({error:error instanceof Error?error.message:"Unable to send notification."},502);}}
        if(url.pathname==="/api/notifications/test"&&request.method==="POST"){try{await sendAquilaAlert(env,"TEST");return json({sent:true,message:"Test notification sent."});}catch(error){return json({error:error.message||"Test notification failed."},502);}}if(url.pathname==="/api/notifications/test-login-reminder"&&request.method==="POST"){try{const result=await sendTokenLoginReminder(env);return json({sent:true,message:"6 AM Zerodha login reminder test sent.",messageId:result.messageId});}catch(error){return json({error:error.message||"Login reminder test failed."},502);}}
      if(url.pathname==="/api/ai/ask"&&request.method==="POST"){
        try{return json(await askAquilaAI(env,await request.json()));}
        catch(error){const message=error instanceof Error?error.message:"AI analysis failed.";const status=message.includes("expired")||message.includes("reconnect")?401:message.includes("up to 1,200")?400:502;return json({error:message},status);}
      }

      if(url.pathname==="/api/portfolio/nifty50"&&request.method==="GET"){try{return json({instruments:await getNifty50Instruments(env),count:50});}catch(error){return json({error:error instanceof Error?error.message:"Unable to load Nifty 50 instruments."},502);}}
      if(url.pathname==="/api/portfolio/banknifty"&&request.method==="GET"){try{const instruments=await getNiftyBankInstruments(env);return json({instruments,count:instruments.length});}catch(error){return json({error:error instanceof Error?error.message:"Unable to load Nifty Bank instruments."},502);}}

      if(url.pathname==="/api/portfolio/commodityfutures"&&request.method==="GET"){try{return json({instruments:await commodityFutureInstruments(env)});}catch(e){return json({error:e.message},502);}}
      if(url.pathname==="/api/portfolio/indexfuture"&&request.method==="GET"){try{return json({instrument:await getIndexFutureInstrument(env,url.searchParams.get("index"))});}catch(error){return json({error:error instanceof Error?error.message:"Unable to load index future."},502);}}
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

      if(url.pathname==="/favicon.svg"||url.pathname==="/brand/banner.svg"){const asset=url.pathname==="/favicon.svg"?"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 128 128\"><rect width=\"128\" height=\"128\" rx=\"26\" fill=\"#101827\"/><path d=\"M17 77 104 16 87 91 48 108 66 76Z\" fill=\"#00c9bd\"/><path d=\"m66 76 21 15 17-75-38 60Z\" fill=\"#071c4c\"/><path d=\"m48 108 39-17-21-15Z\" fill=\"#fff\"/><path d=\"m73 64 3-17 9-5-3 18Zm14-3 4-24 9-5-4 27Zm14-3 5-31 9-4-5 33Z\" fill=\"#a3f000\"/></svg>":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 960 180\"><rect width=\"960\" height=\"180\" rx=\"18\" fill=\"#101827\"/><g transform=\"translate(22 19) scale(1.1)\"><path d=\"M17 77 104 16 87 91 48 108 66 76Z\" fill=\"#00c9bd\"/><path d=\"m66 76 21 15 17-75-38 60Z\" fill=\"#071c4c\"/><path d=\"m48 108 39-17-21-15Z\" fill=\"#fff\"/><path d=\"m73 64 3-17 9-5-3 18Zm14-3 4-24 9-5-4 27Zm14-3 5-31 9-4-5 33Z\" fill=\"#a3f000\"/></g><text x=\"190\" y=\"83\" font-family=\"Inter,Arial,sans-serif\" font-size=\"54\" font-weight=\"800\" fill=\"#f5f9ff\">KiteRunner</text><text x=\"194\" y=\"120\" font-family=\"Inter,Arial,sans-serif\" font-size=\"19\" letter-spacing=\"2\" fill=\"#97aec4\">MARKET SCANNER · ZERODHA-POWERED</text></svg>";return new Response(asset,{headers:{"content-type":"image/svg+xml; charset=utf-8","cache-control":"public, max-age=86400"}});}if (url.pathname === "/dashboard") {
        if (!(await hasActiveKiteSession(env))) return Response.redirect(new URL("/zerodha/login", url.origin).toString(), 302);
        return portfolioDashboardHtml();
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
      if (env.KITE_DB && await hasActiveKiteSession(env)) return Response.redirect(new URL("/dashboard", url.origin).toString(), 302);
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
        return Response.redirect(new URL("/dashboard", url.origin).toString(), 302);
      } catch {
        return html("Connection failed", "Unable to complete Zerodha authentication. No credential details were displayed. Please restart login.", 502);
      }
    }

    return json({ error: "Not found" }, 404);
  },
  async scheduled(controller, env, ctx) { ctx.waitUntil(Promise.allSettled([scheduledAquila(env),scheduledTokenLoginReminder(env)])); }

};