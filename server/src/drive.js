'use strict';
// DriveApp for the scripts. Files stay in the owner's Google Drive, so every photo and its link keep working.
// Until the server is live (and in tests, without Google) nothing is changed there: new files are kept on this machine and a change
// to a file in Google Drive is left out. A spreadsheet that lives in this server answers getFileById itself.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const G = require('./gas');

const Access = { ANYONE: 'ANYONE', ANYONE_WITH_LINK: 'ANYONE_WITH_LINK', DOMAIN: 'DOMAIN', DOMAIN_WITH_LINK: 'DOMAIN_WITH_LINK', PRIVATE: 'PRIVATE' };
const Permission = { VIEW: 'VIEW', EDIT: 'EDIT', COMMENT: 'COMMENT', OWNER: 'OWNER', ORGANIZER: 'ORGANIZER', NONE: 'NONE' };
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const iter = list => { let i = 0; return { hasNext: () => i < list.length, next: () => { if (i >= list.length) throw new Error('No more items'); return list[i++]; }, getContinuationToken: () => null }; };
const newId = () => crypto.randomBytes(25).toString('base64').replace(/[+/=]/g, '').slice(0, 33);

function makeDrive(rt) {
  const opts = rt.opts;
  const mode = opts.googleRefreshToken ? 'google' : 'local';
  const dir = path.join(opts.dataDir, 'drive'), live = mode === 'google' && opts.live, API = opts.api.drive;
  const meta = new Map();       // local: id -> {id,name,mime,folder,size,created,updated,trashed,description,sharing,isFolder}
  const dirty = new Set();
  const token = () => rt.google.token();
  const onGoogle = m => mode === 'google' && !m.local;
  const api = (method, url, payload, contentType, raw) => {
    const r = G.curl(url, { method, payload, contentType, headers: { Authorization: 'Bearer ' + token() }, muteHttpExceptions: true });
    const code = r.getResponseCode();
    if (code === 404) throw new Error('No item with the given ID could be found. Possibly because you have not edited this item or you do not have permission to access it.');
    if (code >= 400) throw new Error('Drive error ' + code + ': ' + r.getContentText().slice(0, 300));
    return raw ? r : (r.getContentText() ? JSON.parse(r.getContentText()) : {});
  };
  const FIELDS = 'id,name,mimeType,size,createdTime,modifiedTime,trashed,description,parents,webViewLink,owners(emailAddress,displayName)';

  // ---------- object wrappers ----------
  const bookFile = book => ({
    getId: () => book.id, getName: () => book.name, getMimeType: () => 'application/vnd.google-apps.spreadsheet',
    getLastUpdated: () => new Date(book.changed || rt.started), getDateCreated: () => new Date(0), getUrl: () => '', isTrashed: () => false,
    getSize: () => 0, getParents: () => iter([]), setTrashed() {}, setSharing() {}, moveTo() { return this; }, addEditors() { return this; }, addEditor() { return this; }, getEditors: () => [],
    getOwner: () => ({ getEmail: () => opts.ownerEmail }),
    // nightly backup (dailyBackup_ in Code.gs): an Excel export of this server spreadsheet, turned into a Google Sheet in Drive
    makeCopy(name, folder) {
      if (!live) return createIn(null, new G.Blob(Buffer.from('rehearsal'), 'text/plain', name || book.name));
      const tmp = path.join(require('os').tmpdir(), 'bk-' + crypto.randomUUID() + '.xlsx');
      require('child_process').execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'export-xlsx.js'), book.id, tmp], { env: process.env, timeout: 300000 });
      const buf = fs.readFileSync(tmp); fs.unlinkSync(tmp);
      return createIn(folder ? folder.getId() : null, new G.Blob(buf, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', name || book.name), 'application/vnd.google-apps.spreadsheet');
    },
    getBlob() { throw new Error('Not available for the server database.'); },
  });

  const people = (m, role) => (api('get', API + '/drive/v3/files/' + m.id + '/permissions?supportsAllDrives=true&pageSize=100&fields=permissions(emailAddress,role)').permissions || []).filter(p => p.role === role && p.emailAddress).map(p => ({ getEmail: () => p.emailAddress }));
  const share = (m, who, role, f) => { if (live && onGoogle(m)) api('post', API + '/drive/v3/files/' + m.id + '/permissions?sendNotificationEmail=false&supportsAllDrives=true', { role, type: 'user', emailAddress: String(who) }, 'application/json'); return f; };
  function fileObj(m) {
    const f = {
      __m: m,
      getId: () => m.id, getName: () => m.name, getMimeType: () => m.mime, getSize: () => Number(m.size || 0),
      getDateCreated: () => new Date(m.created), getLastUpdated: () => new Date(m.updated), isTrashed: () => !!m.trashed,
      getDescription: () => m.description || null,
      getUrl: () => onGoogle(m) ? (m.webViewLink || 'https://drive.google.com/file/d/' + m.id + '/view?usp=drivesdk') : rt.baseUrl() + '/drive/' + m.id,
      getDownloadUrl: () => onGoogle(m) ? 'https://drive.google.com/uc?id=' + m.id + '&export=download' : rt.baseUrl() + '/drive/' + m.id,
      getBlob() { return new G.Blob(readBytes(m.id), m.mime, m.name); },
      getAs(t) { return f.getBlob().getAs(t); },
      setName(n) { update(m, { name: String(n) }); return f; },
      setDescription(d) { update(m, { description: String(d) }); return f; },
      setTrashed(b) { update(m, { trashed: !!b }); return f; },
      setContent(s) { writeBytes(m, Buffer.from(String(s))); return f; },
      setSharing(access, perm) {
        if (onGoogle(m) && live && (access === Access.ANYONE_WITH_LINK || access === Access.ANYONE)) api('post', API + '/drive/v3/files/' + m.id + '/permissions', { role: perm === Permission.EDIT ? 'writer' : 'reader', type: 'anyone' }, 'application/json');
        else if (!onGoogle(m)) { m.sharing = access; dirty.add(m.id); }
        return f;
      },
      getParents: () => iter((m.parents || (m.folder ? [m.folder] : [])).map(id => folderById(id)).filter(Boolean)),
      moveTo(folder) { const to = folder.getId(); if (onGoogle(m)) { if (!live) return f; const from = (m.parents || []).join(','); const j = api('patch', API + '/drive/v3/files/' + m.id + '?addParents=' + to + (from ? '&removeParents=' + from : '') + '&fields=' + FIELDS, {}, 'application/json'); Object.assign(m, norm(j)); } else { m.folder = to; dirty.add(m.id); } return f; },
      makeCopy(name, folder) {
        if (live && onGoogle(m)) { const body = { name: name || m.name }; if (folder) body.parents = [folder.getId()]; return fileObj(norm(api('post', API + '/drive/v3/files/' + m.id + '/copy?fields=' + FIELDS, body, 'application/json'))); }
        return createIn(folder ? folder.getId() : m.folder, new G.Blob(readBytes(m.id), m.mime, name || m.name));
      },
      addViewer(who) { return share(m, who, 'reader', f); }, addEditor(who) { return share(m, who, 'writer', f); }, addEditors(l) { l.forEach(w => share(m, w, 'writer', f)); return f; }, addViewers(l) { l.forEach(w => share(m, w, 'reader', f)); return f; }, removeViewer() { return f; },
      getOwner: () => { const o = (m.owners || [])[0]; return o ? { getEmail: () => o.emailAddress, getName: () => o.displayName } : onGoogle(m) ? null : { getEmail: () => opts.ownerEmail, getName: () => '' }; },
      getEditors: () => onGoogle(m) ? people(m, 'writer') : [], getViewers: () => onGoogle(m) ? people(m, 'reader') : [],
      getThumbnail() { return null; },
    };
    return f;
  }
  function folderObj(m) {
    const fo = Object.assign(fileObj(m), {
      createFile(a, content, mime) { const blob = a && a.__blob ? a : new G.Blob(Buffer.from(String(content || '')), mime || 'text/plain', String(a)); return createIn(m.id, blob); },
      createFolder(name) { return createFolder(name, m.id); },
      getFiles: () => iter(listChildren(m.id, false)), getFolders: () => iter(listChildren(m.id, true)),
      getFilesByName: n => iter(listChildren(m.id, false).filter(x => x.getName() === n)),
      getFoldersByName: n => iter(listChildren(m.id, true).filter(x => x.getName() === n)),
      searchFiles: () => iter(listChildren(m.id, false)),
    });
    return fo;
  }

  // ---------- backend ops ----------
  const norm = j => ({ id: j.id, name: j.name, mime: j.mimeType, size: j.size, created: j.createdTime ? Date.parse(j.createdTime) : Date.now(), updated: j.modifiedTime ? Date.parse(j.modifiedTime) : Date.now(), trashed: !!j.trashed, description: j.description, parents: j.parents || [], webViewLink: j.webViewLink, owners: j.owners, isFolder: j.mimeType === FOLDER_MIME });
  function getMeta(id) {
    id = String(id || '');
    if (mode === 'google' && !meta.has(id)) return norm(api('get', API + '/drive/v3/files/' + encodeURIComponent(id) + '?supportsAllDrives=true&fields=' + FIELDS));
    const m = meta.get(id);
    if (!m) throw new Error('No item with the given ID could be found. Possibly because you have not edited this item or you do not have permission to access it.');
    return m;
  }
  function folderById(id) { try { const m = getMeta(id); return m.isFolder ? folderObj(m) : null; } catch (e) { return null; } }
  function readBytes(id) {
    if (mode === 'google' && !meta.has(id)) return api('get', API + '/drive/v3/files/' + encodeURIComponent(id) + '?alt=media&supportsAllDrives=true', undefined, undefined, true).getBlob().__buf;
    return fs.readFileSync(path.join(dir, id));
  }
  function writeBytes(m, buf) {
    if (onGoogle(m)) { if (!live) return; api('patch', API + '/upload/drive/v3/files/' + m.id + '?uploadType=media', new G.Blob(buf, m.mime), m.mime); return; }
    fs.writeFileSync(path.join(dir, m.id), buf); m.size = buf.length; m.updated = Date.now(); dirty.add(m.id);
  }
  function update(m, patch) {
    if (onGoogle(m)) { if (!live) { Object.assign(m, patch); return; } Object.assign(m, norm(api('patch', API + '/drive/v3/files/' + m.id + '?fields=' + FIELDS, patch, 'application/json'))); return; }
    Object.assign(m, patch, { updated: Date.now() }); dirty.add(m.id);
  }
  function createIn(folderId, blob, convertTo) {
    const name = blob.getName() || 'Untitled', mime = blob.getContentType() || 'application/octet-stream';
    if (live) {
      const boundary = '2c' + crypto.randomBytes(8).toString('hex');
      const metaJ = { name, mimeType: convertTo || mime }; if (folderId) metaJ.parents = [folderId];
      const body = Buffer.concat([Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metaJ)}\r\n--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`), blob.__buf, Buffer.from(`\r\n--${boundary}--`)]);
      return fileObj(norm(api('post', API + '/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=' + FIELDS, new G.Blob(body, 'multipart/related; boundary=' + boundary), 'multipart/related; boundary=' + boundary)));
    }
    const m = { local: true, id: newId(), name, mime, folder: folderId || null, size: blob.__buf.length, created: Date.now(), updated: Date.now(), trashed: false, isFolder: false };
    fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, m.id), blob.__buf);
    meta.set(m.id, m); dirty.add(m.id);
    return fileObj(m);
  }
  function createFolder(name, parent) {
    if (live) { const b = { name: String(name), mimeType: FOLDER_MIME }; if (parent) b.parents = [parent]; return folderObj(norm(api('post', API + '/drive/v3/files?fields=' + FIELDS, b, 'application/json'))); }
    const m = { local: true, id: newId(), name: String(name), mime: FOLDER_MIME, folder: parent || null, size: 0, created: Date.now(), updated: Date.now(), trashed: false, isFolder: true };
    meta.set(m.id, m); dirty.add(m.id); return folderObj(m);
  }
  function search(q) {
    const j = api('get', API + '/drive/v3/files?pageSize=200&supportsAllDrives=true&includeItemsFromAllDrives=true&fields=files(' + FIELDS + ')&q=' + encodeURIComponent(q));
    return (j.files || []).map(norm);
  }
  function listChildren(id, folders) {
    if (mode === 'google' && !meta.has(id)) return search(`'${id}' in parents and trashed = false and mimeType ${folders ? '=' : '!='} '${FOLDER_MIME}'`).map(m => folders ? folderObj(m) : fileObj(m));
    return [...meta.values()].filter(m => m.folder === id && !m.trashed && !!m.isFolder === folders).map(m => folders ? folderObj(m) : fileObj(m));
  }
  const esc = s => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

  const DriveApp = {
    Access, Permission,
    getFileById(id) { const b = rt.store.book(String(id)); if (b) return bookFile(b); const m = getMeta(id); return m.isFolder ? folderObj(m) : fileObj(m); },
    getFolderById(id) { const m = getMeta(id); if (!m.isFolder) throw new Error('No folder with the given ID could be found.'); return folderObj(m); },
    getFoldersByName(n) {
      if (mode === 'google') return iter(search(`name = '${esc(n)}' and mimeType = '${FOLDER_MIME}' and trashed = false and 'me' in owners`).map(folderObj));
      return iter([...meta.values()].filter(m => m.isFolder && !m.trashed && m.name === n).map(folderObj));
    },
    getFilesByName(n) {
      if (mode === 'google') return iter(search(`name = '${esc(n)}' and trashed = false`).map(fileObj));
      return iter([...meta.values()].filter(m => !m.isFolder && !m.trashed && m.name === n).map(fileObj));
    },
    createFolder: n => createFolder(n, null),
    createFile: (a, content, mime) => { const blob = a && a.__blob ? a : new G.Blob(Buffer.from(String(content || '')), mime || 'text/plain', String(a)); return createIn(null, blob); },
    getRootFolder: () => mode === 'google' ? folderObj(norm(api('get', API + '/drive/v3/files/root?fields=' + FIELDS))) : folderObj({ local: true, id: 'root', name: 'My Drive', isFolder: true, created: 0, updated: 0 }),
    searchFiles: q => iter(mode === 'google' ? search(q).map(fileObj) : []),
    getStorageUsed: () => 0, getStorageLimit: () => 0,
  };

  return {
    mode, DriveApp, token,
    async init() {
      fs.mkdirSync(dir, { recursive: true });
      const r = await rt.pool.query("select id, name, mime, folder, size, extract(epoch from created)*1000 as c, extract(epoch from updated)*1000 as u, trashed, description, sharing from drive_files");
      r.rows.forEach(x => meta.set(x.id, { local: true, id: x.id, name: x.name, mime: x.mime, folder: x.folder, size: x.size, created: Number(x.c), updated: Number(x.u), trashed: x.trashed, description: x.description, sharing: x.sharing, isFolder: x.mime === FOLDER_MIME }));
    },
    async save() {
      if (!dirty.size) return;
      const ids = [...dirty]; dirty.clear();
      for (const id of ids) {
        const m = meta.get(id); if (!m) continue;
        await rt.pool.query(`insert into drive_files (id, name, mime, folder, size, created, updated, trashed, description, sharing)
          values ($1,$2,$3,$4,$5,to_timestamp($6/1000.0),to_timestamp($7/1000.0),$8,$9,$10) on conflict (id) do update set name=excluded.name, mime=excluded.mime,
          folder=excluded.folder, size=excluded.size, updated=excluded.updated, trashed=excluded.trashed, description=excluded.description, sharing=excluded.sharing`,
          [m.id, m.name, m.mime, m.folder, m.size || 0, m.created, m.updated, !!m.trashed, m.description || null, m.sharing || null]);
      }
    },
    localFile(id) { const m = meta.get(id); if (!m || m.isFolder || m.trashed) return null; return { meta: m, path: path.join(dir, id) }; },
  };
}

module.exports = { makeDrive };
