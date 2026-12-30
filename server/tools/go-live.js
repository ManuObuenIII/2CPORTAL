'use strict';
// node tools/go-live.js [--check]   The last step of the move, run by `2c go-live` with the server stopped: refuses when something is missing,
// then turns the timers on and marks the server live. The caller sets LIVE=1 and starts the server.
const fs = require('fs'), path = require('path');
const { cfg, google, pool, state, need, run, hosted } = require('./lib');
const { makeGoogle } = require('../src/google');
run('Going live', async () => {
  need(); const no = [], note = [];
  if (await state.get('LIVE_SINCE')) throw new Error('This server is live already, since ' + await state.get('LIVE_SINCE') + '.');
  await google.tokenA(); try { await makeGoogle(Object.assign({}, cfg, cfg.mail)).tokenA(); } catch (e) { no.push('The mailbox ' + (cfg.mailEmail || '') + ' is not connected (' + e.message + ').'); }
  for (const a of Object.values(cfg.apps)) {
    if (!fs.existsSync(path.join(a.dir, 'Code.gs'))) no.push(a.title + ': no code on the server (`2c get-code`).');
    if (!(await pool.query('select 1 from app_props where app=$1 limit 1', [a.key])).rows.length) (a.key === 'security' ? note : no).push(a.title + ': no settings copied (exportSettings, then `2c copy-data`).');
    if (!a.host) no.push(a.title + ': no address (DOMAIN in /etc/2c.env).');
  }
  for (const id of await hosted()) if (!(await pool.query('select 1 from ss_sheets where ss=$1 limit 1', [id])).rows.length) no.push('The spreadsheet ' + id + ' is not on the server (`2c copy-data`).');
  const at = await state.get('COPIED_AT'), old = at ? (Date.now() - Date.parse(at)) / 60000 : Infinity;
  if (old > 180) no.push(at ? `The data was copied ${Math.round(old / 60)} hours ago. Close the old apps and run \`2c copy-data\` again.` : 'No data was copied.');
  if (!cfg.chrome) no.push('Chrome is missing: no PDF can be made.'); if (!cfg.mapsHelperUrl && !cfg.mapsKey) note.push('Maps is not set: distances and address search will not work.');
  note.forEach(x => console.log('NOTE: ' + x)); if (no.length) throw new Error('not ready:\n  ' + no.join('\n  '));
  if (process.argv.includes('--check')) return console.log('READY to go live.');
  for (const a of Object.values(cfg.apps)) {
    await pool.query('delete from app_triggers where app=$1', [a.key]); const had = [...new Set(JSON.parse(await state.get('TIMERS_' + a.key) || '[]'))], install = new Set();
    for (const fn of had) {
      const spec = (a.timers || {})[fn], how = (a.install || {})[fn];
      if (how) install.add(how); else if (spec) await pool.query('insert into app_triggers (id, app, fn, spec, last_run) values ($1,$2,$3,$4,now())', [require('crypto').randomUUID(), a.key, fn, JSON.stringify(spec)]); else console.log('NOTE:', a.title, 'had a timer this server does not know:', fn);
    }
    if (install.size) await state.set('INSTALL_' + a.key, JSON.stringify([...install])); console.log(a.title.padEnd(16), had.length ? 'timers: ' + had.join(', ') : 'no timers');
  }
  await state.set('LIVE_SINCE', new Date().toISOString()); console.log('MARKED LIVE');
});
