'use strict';
// node tools/fetch-apps.js [app …]   Copies the code of the Apps Script projects from Google Drive to this server.
// The projects are found by name among the files the owner's account owns (PROJECT_<APP>=<file id> in /etc/2c.env settles a doubt).
// What comes is the code in the editor now, not an older deployed version. Code that does not even load is refused and the old one stays.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { cfg, ask, need, run } = require('./lib');
const TYPE = 'application/vnd.google-apps.script', EXT = { server_js: '.gs', html: '.html', json: '.json' };

async function find(a) {
  const id = process.env['PROJECT_' + a.key.toUpperCase()]; if (id) return id;
  const q = `name = '${a.project.replace(/'/g, "\\'")}' and mimeType = '${TYPE}' and trashed = false and 'me' in owners`;
  const l = (await ask('get', `${cfg.api.drive}/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime)&pageSize=20`)).files || [];
  if (l.length !== 1) throw new Error(`${l.length ? l.length + ' projects are' : 'No project is'} named "${a.project}"${l.length ? ' (' + l.map(f => f.id + ' changed ' + f.modifiedTime).join(', ') + ')' : ' in this account'}. Put PROJECT_${a.key.toUpperCase()}=<file id> in /etc/2c.env.`);
  return l[0].id;
}
run('Getting the code', async () => {
  need(); const only = process.argv.slice(2), got = [];
  for (const a of Object.values(cfg.apps)) {
    if (only.length && !only.includes(a.key)) continue;
    const j = await ask('get', `${cfg.api.drive}/drive/v3/files/${await find(a)}/export?mimeType=${encodeURIComponent(TYPE + '+json')}`), files = (j.files || []).filter(f => f.name !== 'ServerMove');      // that file is for the old side only
    for (const f of files) { if (!/^[\w .()-]+$/.test(f.name) || !EXT[f.type]) throw new Error(a.title + ': a file with an unexpected name or type: ' + f.name); f.file = f.name + EXT[f.type]; }
    for (const w of a.files) if (!files.some(f => f.file === w)) throw new Error(`${a.title}: the project has no file ${w}.`);
    for (const f of files) if (f.type === 'server_js') new vm.Script(f.source, { filename: a.key + '/' + f.file });
    got.push([a, files]);
  }
  fs.mkdirSync(cfg.appsDir, { recursive: true });
  for (const [a, files] of got) {      // all of them came: now put them in place, the ones before stay in <app>.before
    const tmp = a.dir + '.new', old = a.dir + '.before'; fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp);
    for (const f of files) fs.writeFileSync(path.join(tmp, f.file), f.source);
    fs.rmSync(old, { recursive: true, force: true }); if (fs.existsSync(a.dir)) fs.renameSync(a.dir, old); fs.renameSync(tmp, a.dir);
    console.log(a.title.padEnd(16), files.length, 'files');
  }
});
