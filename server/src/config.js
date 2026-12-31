'use strict';
// Settings of the server. Everything secret comes from the environment (/etc/2c.env) or from DATA_DIR/google.json.
const path = require('path'), fs = require('fs');
const dataDir = process.env.DATA_DIR || path.join(__dirname, '..', 'var');
const saved = name => { try { return JSON.parse(fs.readFileSync(path.join(dataDir, name), 'utf8')); } catch (e) { return {}; } };
const gj = saved('google.json'), mj = saved('google-mail.json');   // the owner of the Sheets and Drive files; the mailbox
const appsDir = process.env.APPS_DIR || path.join(dataDir, 'apps');
const spec = JSON.parse(fs.readFileSync(process.env.APPS_JSON || path.join(__dirname, '..', 'apps.json'), 'utf8'));
const domain = String(process.env.DOMAIN || '').toLowerCase();
// ALSO_DOMAIN: a second domain the server answers on as well (<app>.<also> and server.<also>), for a move from one set of names to another.
// The links that the apps make themselves keep using DOMAIN.
const also = String(process.env.ALSO_DOMAIN || '').toLowerCase();
const apps = {};
for (const [key, a] of Object.entries(spec)) {
  const host = String(process.env['HOST_' + key.toUpperCase()] || (domain ? key + '.' + domain : '')).toLowerCase();
  apps[key] = Object.assign({}, a, {
    key, dir: path.join(appsDir, key), host, hosts: [host, also ? key + '.' + also : ''].filter(Boolean),
    publicUrl: host ? 'https://' + host : (process.env.PUBLIC_URL || '') + '/a/' + key,
    // links of the old Apps Script deployments (OLD_<APP>=id,id): a call from one app to another is answered here
    old: String(process.env['OLD_' + key.toUpperCase()] || '').split(/[\s,]+/).filter(Boolean),
  });
}
module.exports = {
  databaseUrl: process.env.DATABASE_URL || 'postgres://c2:c2@localhost/c2',
  dataDir, appsDir, apps, domain,
  port: Number(process.env.PORT || 8080),
  radioPort: Number(process.env.RADIO_PORT || Number(process.env.PORT || 8080) + 1),      // the live radio (src/radio.js); Caddy sends /radio there
  adminHost: String(process.env.ADMIN_HOST || (domain ? 'server.' + domain : '')).toLowerCase(),
  adminAlso: also ? 'server.' + also : '',
  // Until `2c go-live` the server is a rehearsal: it reads Google but never changes a Sheet or a Drive file there, sends no email,
  // calls no outside system and runs no timer.
  live: process.env.LIVE === '1',
  ownerEmail: process.env.OWNER_EMAIL || '',
  googleClientId: process.env.GOOGLE_CLIENT_ID || gj.client_id || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || gj.client_secret || '',
  googleRefreshToken: process.env.GOOGLE_REFRESH_TOKEN || gj.refresh_token || '',
  // Emails leave from this address, by a Google sign-in of its own
  mailEmail: process.env.MAIL_EMAIL || process.env.OWNER_EMAIL || '',
  mail: { googleClientId: mj.client_id || '', googleClientSecret: mj.client_secret || '', googleRefreshToken: process.env.MAIL_REFRESH_TOKEN || mj.refresh_token || '' },
  mapsKey: process.env.MAPS_API_KEY || '',
  mapsHelperUrl: process.env.MAPS_HELPER_URL || '', mapsHelperKey: process.env.MAPS_HELPER_KEY || '',
  chrome: process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/opt/pw-browsers/chromium'].find(f => fs.existsSync(f)) || '',
  sheetsPollSeconds: Number(process.env.SHEETS_POLL_SECONDS || 20),
  // The cells of a sheet that stays in Google are asked for again after this long even when Google says that nobody changed it: rows that a
  // formula brings in (IMPORTRANGE, as in OCL's dispatch sheet) do not change the file's time. With such a formula in a used tab: the second number. 0 = never.
  sheetsRereadSeconds: Number(process.env.SHEETS_REREAD_SECONDS || 600), sheetsImportSeconds: Number(process.env.SHEETS_IMPORT_SECONDS || 60),
  remoteKeepHours: Number(process.env.REMOTE_KEEP_HOURS || 26),      // a sheet that stays in Google is kept ready this long after its last use
  webTimeoutMs: Number(process.env.WEB_TIMEOUT_MS || 120000), jobTimeoutMs: Number(process.env.JOB_TIMEOUT_MS || 330000),
  api: {   // only the tests change these
    token: process.env.OAUTH_TOKEN_URL || 'https://oauth2.googleapis.com/token',
    sheets: process.env.SHEETS_API || 'https://sheets.googleapis.com',
    drive: process.env.DRIVE_API || 'https://www.googleapis.com',
    gmail: process.env.GMAIL_API || 'https://gmail.googleapis.com',
  },
};
