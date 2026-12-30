'use strict';
// Shared by the tools: settings, database, the owner's Google sign-in with patience for "too many requests".
process.env.TZ = 'Asia/Manila';
const { Pool } = require('pg');
const cfg = require('../src/config');
const { makeGoogle } = require('../src/google');
const pool = new Pool({ connectionString: cfg.databaseUrl, max: 2 });
const google = makeGoogle(cfg);
const sleep = ms => new Promise(f => setTimeout(f, ms));
/** Google allows 60 readings and 60 writings a minute; past that it says 429 and the tool waits for the next minute. */
async function ask(method, url, body) {
  for (let i = 0; ; i++) {
    try { return await google.call(method, url, body, { timeout: 300000, tries: 2 }); }
    catch (e) { if (i > 8 || !(e.code === 429 || e.code >= 500)) throw e; await sleep(Number(process.env.SLOW_MS || 15000)); }
  }
}
const state = { get: async k => ((await pool.query('select v from server_state where k=$1', [k])).rows[0] || {}).v, set: (k, v) => pool.query('insert into server_state (k,v) values ($1,$2) on conflict (k) do update set v=excluded.v', [k, String(v)]) };
const need = () => { if (!google.connected) throw new Error('Google is not connected yet. Open the link that `2c setup-link` prints.'); };
const run = (what, fn) => fn().then(async () => { await pool.end(); }, async e => { console.error(what + ' FAILED: ' + (e && e.message || e)); await pool.end().catch(() => { }); process.exit(1); });
/** The spreadsheets that live on this server: HOSTED_BOOKS in /etc/2c.env, else the ones the installed code names. */
async function hosted() {
  const fs = require('fs'), path = require('path');
  if (process.env.HOSTED_BOOKS) return process.env.HOSTED_BOOKS.split(/[\s,]+/).filter(Boolean);
  const ids = new Set();
  for (const a of Object.values(cfg.apps)) for (const b of a.books || []) {
    const [kind, name] = b.split(':'); let id = '';
    if (kind === 'code') { let t = ''; try { t = fs.readFileSync(path.join(a.dir, 'Code.gs'), 'utf8'); } catch (e) { } const m = new RegExp('^(?:var|const|let)\\s+' + name + '\\s*=\\s*[\'"]([\\w-]{20,})[\'"]', 'm').exec(t); id = m ? m[1] : ''; }
    else { const r = (await pool.query('select v from app_props where app=$1 and k=$2', [a.key, name])).rows[0]; id = r ? r.v : ''; }
    if (!id) throw new Error(`The spreadsheet of ${a.title} (${b}) is not known. ${kind === 'code' ? 'Run `2c get-code` first.' : 'Export its settings first (exportSettings in Apps Script).'}`);
    ids.add(id);
  }
  return [...ids];
}
module.exports = { cfg, pool, google, ask, state, need, run, hosted, sleep };
