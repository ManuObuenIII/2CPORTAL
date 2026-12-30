'use strict';
// node tools/alert.js <text>   Emails the owner from the server's mailbox, without the server. The same text at most once in 12 hours.
const { cfg, state, run } = require('./lib');
const { makeGoogle } = require('../src/google');
const { mime } = require('../src/mail');
run('The alert', async () => {
  const text = String(process.argv[2] || '').trim(), key = 'ALERT_' + require('crypto').createHash('md5').update(text.replace(/\d+/g, '#')).digest('hex').slice(0, 12); if (!text) return;
  let last = 0; try { last = Number(await state.get(key) || 0); } catch (e) { } if (Date.now() - last < 12 * 3600000) return;
  const raw = mime({ from: cfg.mailEmail, to: [process.env.ALERT_EMAIL || cfg.ownerEmail], cc: [], bcc: [], subject: '2C server: needs a look', body: text + '\n\nServer: ' + (cfg.adminHost || '') + '\nCommand on the server: 2c status' });
  await makeGoogle(Object.assign({}, cfg, cfg.mail)).call('post', cfg.api.gmail + '/gmail/v1/users/me/messages/send', { raw: Buffer.from(raw).toString('base64url') }); await state.set(key, Date.now()).catch(() => { });
});
