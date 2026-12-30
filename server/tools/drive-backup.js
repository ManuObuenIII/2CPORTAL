'use strict';
// node tools/drive-backup.js <file>   Puts a database backup in the owner's Google Drive (folder 2C SERVER BACKUPS, private) and removes
// the copies this tool put there more than 30 days ago.
const fs = require('fs'), path = require('path');
const { cfg, google, ask, need, run } = require('./lib');
const FOLDER = '2C SERVER BACKUPS', KEEP = 30, D = cfg.api.drive;
run('The backup to Google Drive', async () => {
  need(); const file = process.argv[2], find = async q => (await ask('get', `${D}/drive/v3/files?pageSize=1000&fields=files(id,name,createdTime)&q=${encodeURIComponent(q)}`)).files || [];
  const dir = (await find(`name='${FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false and 'me' in owners`))[0] || await ask('post', `${D}/drive/v3/files`, { name: FOLDER, mimeType: 'application/vnd.google-apps.folder' });
  const size = fs.statSync(file).size, st = await fetch(`${D}/upload/drive/v3/files?uploadType=resumable`, { method: 'POST', headers: { Authorization: 'Bearer ' + await google.tokenA(), 'Content-Type': 'application/json', 'X-Upload-Content-Length': String(size) }, body: JSON.stringify({ name: path.basename(file), parents: [dir.id] }) });
  if (!st.ok) throw new Error('Drive answered ' + st.status + ': ' + (await st.text()).slice(0, 200));
  const up = await fetch(st.headers.get('location'), { method: 'PUT', body: await fs.openAsBlob(file) }); if (!up.ok) throw new Error('Drive answered ' + up.status);
  for (const f of await find(`'${dir.id}' in parents and trashed=false and name contains '2c-'`)) if (/^2c-\d{8}-\d{4}\.dump$/.test(f.name) && Date.parse(f.createdTime) < Date.now() - KEEP * 864e5) await ask('delete', `${D}/drive/v3/files/${f.id}`);
  console.log('uploaded', path.basename(file), Math.round(size / 1024), 'KB to', FOLDER);
});
