import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const worker=read("../worker.js"),migration=read("../finance-migrations/0001_finance_core.sql"),app=read("../finance/app.js");
test("Finance API uses the private session and dedicated D1 binding",()=>{assert.match(worker,/handleFinanceApi/);assert.match(worker,/env\.FINANCE_DB/);assert.match(worker,/\/api\/finance\/bootstrap/);});
test("Finance schema is additive and uses integer paise with duplicate protection",()=>{for(const t of ["finance_accounts","finance_categories","finance_transactions"])assert.match(migration,new RegExp("CREATE TABLE IF NOT EXISTS "+t));assert.match(migration,/amount_paise INTEGER/);assert.match(migration,/dedupe_key/);assert.doesNotMatch(migration,/DROP TABLE|TRUNCATE|DELETE FROM/i);});
test("React app has cash book, account and category workflows",()=>{for(const s of ["Cash book","Accounts","Categories","/api/finance/transactions","transfer_out","card_payment"])assert.ok(app.includes(s));});
