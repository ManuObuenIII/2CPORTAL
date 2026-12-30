'use strict';
// Reads a .zip (an .xlsx is one): stored and deflated files.
const zlib = require('zlib');
function unzip(b) {
  let e = b.length - 22; while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw new Error('Invalid argument: not a zip file');
  const n = b.readUInt16LE(e + 10); let p = b.readUInt32LE(e + 16), total = 0; const out = [];
  for (let i = 0; i < n; i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('The zip file is damaged');
    const how = b.readUInt16LE(p + 10), size = b.readUInt32LE(p + 20), nl = b.readUInt16LE(p + 28), at = b.readUInt32LE(p + 42), name = b.toString('utf8', p + 46, p + 46 + nl);
    p += 46 + nl + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
    if (name.endsWith('/')) continue;
    const s = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), raw = b.subarray(s, s + size);
    const data = how === 0 ? raw : zlib.inflateRawSync(raw, { maxOutputLength: 200e6 }); total += data.length; if (total > 400e6) throw new Error('The zip file is too large');
    out.push({ name, data });
  }
  return out;
}
module.exports = { unzip };
