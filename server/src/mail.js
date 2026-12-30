'use strict';
// Email of the five systems, sent from one mailbox (MAIL_EMAIL) through the Gmail API.
// MailApp puts the email in the outbox table and the script goes on; the outbox is sent between requests and tried again when
// Google is busy. GmailApp waits for Google, because its scripts need the conversation id at once.
const crypto = require('crypto');
const G = require('./gas');

const clean = s => String(s === undefined || s === null ? '' : s).replace(/[\r\n]+/g, ' ').trim();
const word = s => { s = clean(s); return /^[\x20-\x7e]*$/.test(s) ? s : s.match(/[\s\S]{1,14}/gu).map(p => '=?UTF-8?B?' + Buffer.from(p).toString('base64') + '?=').join('\r\n '); };
const name = s => { s = clean(s); return !s ? '' : /^[\x20-\x7e]*$/.test(s) ? '"' + s.replace(/["\\]/g, '') + '"' : word(s); };
const list = v => (Array.isArray(v) ? v : String(v || '').split(/[,;](?=(?:[^"]*"[^"]*")*[^"]*$)/)).map(clean).filter(Boolean);
const address = s => (/<([^>]+)>/.exec(s) || [0, s])[1].trim().toLowerCase();
const okAddress = s => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(address(s));
const b64 = buf => buf.toString('base64').replace(/.{76}/g, '$&\r\n');
const text = html => String(html).replace(/<(style|script)[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>|<\/(p|div|tr|h\d|li)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();

/** m: {from, name, to, cc, bcc, replyTo, subject, body, htmlBody, attachments, inlineImages, headers} → the raw email */
function mime(m) {
  const to = list(m.to), cc = list(m.cc), bcc = list(m.bcc);
  if (!to.length && !cc.length && !bcc.length) throw new Error('Failed to send email: no recipient');
  const bad = [...to, ...cc, ...bcc].filter(x => !okAddress(x)); if (bad.length) throw new Error('Invalid email: ' + bad.join(', '));
  const part = (type, sub, parts) => { const b = '=_' + crypto.randomBytes(12).toString('hex'); return `Content-Type: multipart/${sub}; boundary="${b}"\r\n\r\n` + parts.map(p => '--' + b + '\r\n' + p + '\r\n').join('') + '--' + b + '--'; };
  const leaf = (type, buf, extra) => `Content-Type: ${type}\r\nContent-Transfer-Encoding: base64\r\n${extra || ''}\r\n${b64(buf)}`;
  const body = m.body === undefined || m.body === null || m.body === '' ? (m.htmlBody ? text(m.htmlBody) : '') : String(m.body);
  let out = leaf('text/plain; charset=UTF-8', Buffer.from(body));
  if (m.htmlBody) {
    let html = leaf('text/html; charset=UTF-8', Buffer.from(String(m.htmlBody)));
    const inl = Object.entries(m.inlineImages || {});
    if (inl.length) html = part('', 'related', [html, ...inl.map(([cid, x]) => { const b = x.getBlob(); return leaf(clean(b.getContentType() || 'image/png'), b.__buf, `Content-ID: <${clean(cid)}>\r\nContent-Disposition: inline; filename="${clean(b.getName() || cid).replace(/[^\x20-\x7e]|"/g, '_')}"\r\n`); })]);
    out = part('', 'alternative', [out, html]);
  }
  const att = (m.attachments ? Array.isArray(m.attachments) ? m.attachments : [m.attachments] : []);
  if (att.length) out = part('', 'mixed', [out, ...att.map(x => { const b = x.getBlob(), n = clean(b.getName() || 'file'); return leaf(clean(b.getContentType() || 'application/octet-stream'), b.__buf, `Content-Disposition: attachment; filename="${n.replace(/[^\x20-\x7e]|["\\]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(n)}\r\n`); })]);
  const h = [['From', (m.name ? name(m.name) + ' ' : '') + '<' + m.from + '>'], ['To', to.join(', ')], ['Cc', cc.join(', ')], ['Bcc', bcc.join(', ')], ['Reply-To', list(m.replyTo).join(', ')], ['Subject', word(m.subject)], ...Object.entries(m.headers || {}), ['MIME-Version', '1.0']];
  return Buffer.from(h.filter(x => x[1]).map(x => x[0] + ': ' + x[1]).join('\r\n') + '\r\n' + out);
}

function makeMail(rt) {
  const cfg = rt.opts, google = rt.mailGoogle, me = String(cfg.mailEmail || '').toLowerCase(), base = cfg.api.gmail + '/gmail/v1/users/me';
  const url64 = b => b.toString('base64url');
  const api = (m, p, b) => google.sync(m, base + p, b);
  const args = a => typeof a[0] === 'object' && a[0] && !Array.isArray(a[0]) ? Object.assign({}, a[0]) : a.length >= 4 && typeof a[3] === 'string' ? { to: a[0], replyTo: a[1], subject: a[2], body: a[3] } : Object.assign({}, a[3] || {}, { to: a[0], subject: a[1], body: a[2] });
  // An app can have emails of a kind (apps.json, "mail": function name → kind) that leave from an address of their own (MAIL_<KIND> in
  // /etc/2c.env). It has to be a "Send mail as" address of the mailbox; until it is, the email leaves from the mailbox itself.
  const own = [...new Set(Object.values(cfg.apps).flatMap(a => Object.values(a.mail || {})).map(k => String(process.env['MAIL_' + k.toUpperCase()] || '').toLowerCase()).filter(Boolean))];
  const kindFrom = app => {
    const map = (cfg.apps[app] || {}).mail; if (!map) return '';
    const was = Error.stackTraceLimit; Error.stackTraceLimit = 60; const at = String(new Error().stack); Error.stackTraceLimit = was;
    const fn = Object.keys(map).find(f => f !== '*' && at.includes('at ' + f + ' (' + app + '/')), k = map[fn || '*']; return k ? String(process.env['MAIL_' + k.toUpperCase()] || '').toLowerCase() : '';
  };
  const pick = (app, m) => { const w = m.from || kindFrom(app); return !w ? me : cfg.live ? from({ from: w }) : String(w).toLowerCase(); };
  const from = m => { let f = String(m.from || me).toLowerCase(); if (f !== me && !aliases().includes(f)) f = me; return f; };
  let als = null, alsAt = 0;
  function aliases() { if (!als || Date.now() - alsAt > 600000) { als = (api('get', '/settings/sendAs').sendAs || []).filter(x => !x.isPrimary && (!x.verificationStatus || x.verificationStatus === 'accepted')).map(x => String(x.sendAsEmail).toLowerCase()); alsAt = Date.now(); } return als; }
  const queue = (app, m, state) => { m.from = pick(app, m); const raw = mime(m); rt.mails.push({ app, state: state || (cfg.live ? 'wait' : 'held'), to: [...list(m.to), ...list(m.cc), ...list(m.bcc)].join(', '), subject: clean(m.subject), raw }); };

  function mailApp(app) {
    return { sendEmail(...a) { queue(app, args(a)); }, getRemainingDailyQuota: () => Math.max(0, 450 - rt.mailToday()) };
  }

  // ---- GmailApp
  const head = (p, n) => ((p.headers || []).find(h => h.name.toLowerCase() === n.toLowerCase()) || {}).value || '';
  const leaves = p => p.parts ? p.parts.flatMap(leaves) : [p];
  const dec = d => Buffer.from(String(d || ''), 'base64url');
  function message(j, app) {
    const p = j.payload || {}, all = leaves(p);
    const body = type => { const x = all.find(q => q.mimeType === type && !q.filename); if (!x) return ''; const cs = /charset="?([^";]+)/i.exec(head(x, 'Content-Type')); const b = dec(x.body.data); try { return new TextDecoder(cs ? cs[1] : 'utf-8').decode(b); } catch (e) { return b.toString('utf8'); } };
    const msg = {
      getId: () => j.id, getSubject: () => head(p, 'Subject'), getFrom: () => (j.labelIds || []).includes('SENT') && own.includes(address(head(p, 'From'))) ? me : head(p, 'From'),      // the scripts know their own emails by the mailbox
      getTo: () => head(p, 'To'), getCc: () => head(p, 'Cc'), getReplyTo: () => head(p, 'Reply-To'),
      getDate: () => new Date(Number(j.internalDate)), getBody: () => body('text/html') || body('text/plain'), getPlainBody: () => body('text/plain') || text(body('text/html')),
      isDraft: () => (j.labelIds || []).includes('DRAFT'), isUnread: () => (j.labelIds || []).includes('UNREAD'), isInTrash: () => (j.labelIds || []).includes('TRASH'), getThread: () => thread(j.threadId, app),
      getAttachments: o => all.filter(x => x.filename && ((o && o.includeInlineImages === false) ? !/inline/i.test(head(x, 'Content-Disposition')) : true)).map(x => new G.Blob(dec(x.body.attachmentId ? api('get', `/messages/${j.id}/attachments/${x.body.attachmentId}`).data : x.body.data), x.mimeType, x.filename)),
      replyAll(b, o) { return answer(b, o, true); }, reply(b, o) { return answer(b, o, false); },
    };
    function answer(b, o, all2) {
      const mine = address(msg.getFrom()) === me, others = l => list(l).filter(x => address(x) !== me && !own.includes(address(x)));
      const to = mine ? (others(msg.getTo()).length ? others(msg.getTo()) : list(msg.getTo())) : [...list(msg.getReplyTo() || msg.getFrom()), ...(all2 ? others(msg.getTo()) : [])];
      const id = head(p, 'Message-ID'), sub = msg.getSubject();
      send(app, Object.assign({}, o, { to, cc: [...(all2 ? others(msg.getCc()) : []), ...list((o || {}).cc)], subject: /^re:/i.test(sub) ? sub : 'Re: ' + sub, body: b, headers: { 'In-Reply-To': id, References: (head(p, 'References') + ' ' + id).trim() } }), j.threadId);
      return msg;
    }
    return msg;
  }
  function thread(id, app) {
    if (/^held-/.test(id)) return { getId: () => id, getMessages: () => [], addLabel() { return this; } };
    let j = null; const load = () => j || (j = api('get', `/threads/${encodeURIComponent(id)}?format=full`));
    const th = { getId: () => id, getMessages: () => (load().messages || []).map(m => message(m, app)), getFirstMessageSubject: () => th.getMessages()[0].getSubject(), getLastMessageDate: () => th.getMessages().pop().getDate(),
      addLabel(l) { if (cfg.live) api('post', `/threads/${id}/modify`, { addLabelIds: [l.__id] }); return th; }, removeLabel(l) { if (cfg.live) api('post', `/threads/${id}/modify`, { removeLabelIds: [l.__id] }); return th; } };
    return th;
  }
  function send(app, m, threadId) {
    if (!cfg.live) { queue(app, m, 'held'); const id = 'held-' + crypto.randomUUID(); return { getId: () => id, getThread: () => thread(threadId || id, app) }; }
    m.from = pick(app, m);
    const raw = mime(m), j = api('post', '/messages/send', Object.assign({ raw: url64(raw) }, threadId ? { threadId } : {}));
    rt.mails.push({ app, state: 'sent', to: [...list(m.to), ...list(m.cc)].join(', '), subject: clean(m.subject), raw: null, thread: j.threadId });
    return { getId: () => j.id, getThread: () => thread(j.threadId, app) };
  }
  const label = l => ({ __id: l.id, getName: () => l.name });
  function gmailApp(app) {
    return {
      getAliases: () => aliases().slice(), sendEmail(...a) { send(app, args(a)); return this; },
      createDraft(...a) { const m = args(a); return { send: () => send(app, m) }; },
      search(q, start, max) { const n = (start || 0) + (max || 50); return (api('get', '/threads?' + new URLSearchParams({ q, maxResults: Math.min(n, 500), includeSpamTrash: /in:anywhere/.test(q) })).threads || []).slice(start || 0, n).map(t => thread(t.id, app)); },
      getThreadById(id) { try { api('get', `/threads/${encodeURIComponent(id)}?format=minimal`); return thread(id, app); } catch (e) { if (e.code === 404 || e.code === 400) return null; throw e; } },
      getUserLabelByName(n) { const l = (api('get', '/labels').labels || []).find(x => x.name === n); return l ? label(l) : null; },
      createLabel(n) { return cfg.live ? label(api('post', '/labels', { name: n, labelListVisibility: 'labelShow', messageListVisibility: 'show' })) : { __id: '', getName: () => n }; },
    };
  }

  // ---- the outbox
  let busy = false;
  async function sendWaiting() {
    if (busy || !cfg.live || !google.connected) return; busy = true;
    try {
      for (;;) {
        // "sending" is written first: if the server stops in the middle, that email is left for a person instead of going out twice
        const r = (await rt.pool.query(`update outbox set state='sending', tries=tries+1 where id=(select id from outbox where state='wait' and (tries=0 or made + (interval '1 minute' * power(3, tries)) < now()) order by id limit 1) returning id, raw, tries`)).rows[0];
        if (!r) break;
        try { const j = await google.call('post', base + '/messages/send', { raw: url64(r.raw) }, { tries: 1 }); await rt.pool.query("update outbox set state='sent', sent=now(), raw=null, error=null, thread=$2 where id=$1", [r.id, j.threadId || null]); }
        catch (e) {
          const again = (e.code === 429 || e.code >= 500 || (e.code === 403 && /limit|quota/i.test(e.message))) && r.tries < 6;
          await rt.pool.query('update outbox set state=$2, error=$3 where id=$1', [r.id, again ? 'wait' : 'failed', String(e.message).slice(0, 400)]);
          console.error(new Date().toISOString(), 'email', r.id, again ? 'waits:' : 'FAILED:', e.message); if (again) break;
        }
      }
    } finally { busy = false; }
  }
  /** For `2c status`: the addresses the emails are to leave from that the mailbox may not use yet. */
  const missing = () => { if (!own.length || !google.connected) return []; try { const a = aliases(); return own.filter(x => x !== me && !a.includes(x)); } catch (e) { return ['unknown: ' + e.message]; } };
  return { mailApp, gmailApp, sendWaiting, missing };
}
module.exports = { makeMail, mime, address };
