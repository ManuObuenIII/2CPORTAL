'use strict';
// Maps for the scripts. With MAPS_HELPER_URL the questions go to a small Apps Script of the owner (google/maps-helper.gs), which has
// the same free daily Maps quota as today. With MAPS_API_KEY they go to the Google Maps Platform, which is billed past its free calls.
const G = require('./gas');

function encodePolyline(pts) {
  let out = '', la = 0, lo = 0; const e = v => { v = v < 0 ? ~(v << 1) : v << 1; let s = ''; while (v >= 32) { s += String.fromCharCode((32 | (v & 31)) + 63); v >>= 5; } return s + String.fromCharCode(v + 63); };
  for (let i = 0; i + 1 < pts.length; i += 2) { const a = Math.round(pts[i] * 1e5), b = Math.round(pts[i + 1] * 1e5); out += e(a - la) + e(b - lo); la = a; lo = b; } return out;
}
function decodePolyline(s) {
  const out = []; let i = 0, la = 0, lo = 0; const n = () => { let r = 0, sh = 0, b; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; };
  while (i < s.length) { la += n(); lo += n(); out.push(la / 1e5, lo / 1e5); } return out;
}

function makeMaps(cfg) {
  const helper = cfg.mapsHelperUrl, key = cfg.mapsKey, root = 'https://maps.googleapis.com/maps/api/';
  const ask = (op, p) => {
    if (helper) {
      const j = JSON.parse(G.curl(helper, { method: 'post', contentType: 'text/plain', payload: JSON.stringify({ key: cfg.mapsHelperKey, op, p }), muteHttpExceptions: true, timeout: 40 }).getContentText() || '{}');
      if (!j.ok) throw new Error('Maps: ' + (j.error || 'the helper did not answer')); return j.v;
    }
    if (!key) throw new Error('Maps is not set up on this server yet (MAPS_HELPER_URL or MAPS_API_KEY).');
    const q = {}; for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== null && v !== '') q[k] = v;
    const go = (path, o) => JSON.parse(G.curl(root + path + '/json?' + new URLSearchParams(Object.assign(o, { key })), { muteHttpExceptions: true, timeout: 30 }).getContentText());
    if (op === 'geocode') return go('geocode', { address: q.address, region: q.region || 'ph', language: q.language || 'en' });
    if (op === 'reverse') return go('geocode', { latlng: q.lat + ',' + q.lng, language: q.language || 'en' });
    if (op === 'directions') { const o = { origin: q.origin, destination: q.destination, mode: q.mode || 'driving' }; ['avoid', 'region', 'language'].forEach(k => { if (q[k]) o[k] = q[k]; }); if (q.alternatives) o.alternatives = 'true'; if (q.depart) o.departure_time = Math.max(Math.floor(q.depart / 1000), Math.ceil(Date.now() / 1000)); if ((q.waypoints || []).length) o.waypoints = q.waypoints.join('|'); return go('directions', o); }
    if (op === 'elevation') return go('elevation', { path: 'enc:' + q.path, samples: q.samples });
    if (op === 'static') { const r = G.curl(root + 'staticmap?' + new URLSearchParams([...q.params, ['key', key]]), { timeout: 30 }).getBlob(); return { type: r.getContentType(), data: r.__buf.toString('base64') }; }
    throw new Error('Maps: ' + op);
  };
  const pt = (a, b) => b === undefined ? String(a) : a + ',' + b;
  const chain = (o, names, extra) => { const c = extra; names.forEach(([m, k]) => { c[m] = v => { o[k] = v; return c; }; }); return c; };
  return {
    newGeocoder() { const o = {}; return chain(o, [['setRegion', 'region'], ['setLanguage', 'language']], { setBounds() { return this; }, geocode: a => ask('geocode', { address: String(a), ...o }), reverseGeocode: (lat, lng) => ask('reverse', { lat, lng, ...o }) }); },
    newDirectionFinder() {
      const o = { waypoints: [] };
      const d = chain(o, [['setMode', 'mode'], ['setRegion', 'region'], ['setLanguage', 'language'], ['setAvoid', 'avoid'], ['setAlternatives', 'alternatives']], {
        setOrigin(a, b) { o.origin = pt(a, b); return d; }, setDestination(a, b) { o.destination = pt(a, b); return d; }, addWaypoint(a, b) { o.waypoints.push(pt(a, b)); return d; }, clearWaypoints() { o.waypoints = []; return d; },
        setDepart(t) { o.depart = t.getTime(); return d; }, setArrive() { return d; }, setOptimizeWaypoints() { return d; }, getDirections: () => ask('directions', o) });
      return d;
    },
    newElevationSampler: () => ({ samplePath: (p, n) => ask('elevation', { path: typeof p === 'string' ? p : encodePolyline(p), samples: n }) }),
    newStaticMap() {
      const o = { size: '640x360', type: 'roadmap', lang: 'en', path: 'weight:5|color:0xD93126', mark: '', parts: [] };
      const m = {
        setSize(w, h) { o.size = Math.min(w, 640) + 'x' + Math.min(h, 640); return m; }, setMapType(t) { o.type = t; return m; }, setLanguage(l) { o.lang = l; return m; }, setZoom(z) { o.parts.push(['zoom', z]); return m; }, setCenter(c) { o.parts.push(['center', c]); return m; },
        setPathStyle(w, c, f) { o.path = `weight:${w}|color:${c}` + (f ? '|fillcolor:' + f : ''); return m; }, addPath(p) { o.parts.push(['path', o.path + '|enc:' + (typeof p === 'string' ? p : encodePolyline(p))]); return m; },
        setMarkerStyle(s, c, l) { o.mark = [s && 'size:' + s, c && 'color:' + c, l && 'label:' + l].filter(Boolean).join('|') + '|'; return m; }, addMarker(a, b) { o.parts.push(['markers', o.mark + pt(a, b)]); return m; },
        getBlob() { const v = ask('static', { params: [['size', o.size], ['maptype', o.type], ['language', o.lang], ...o.parts] }); return new G.Blob(Buffer.from(v.data, 'base64'), v.type, 'map.png'); },
      };
      m.getAs = () => m.getBlob(); return m;
    },
    decodePolyline, encodePolyline,
    DirectionFinder: { Mode: { DRIVING: 'driving', WALKING: 'walking', BICYCLING: 'bicycling', TRANSIT: 'transit' }, Avoid: { TOLLS: 'tolls', HIGHWAYS: 'highways' } },
    StaticMap: { MarkerSize: { TINY: 'tiny', MID: 'mid', SMALL: 'small' }, Type: { ROADMAP: 'roadmap', SATELLITE: 'satellite', TERRAIN: 'terrain', HYBRID: 'hybrid' }, Format: { PNG: 'png' } },
  };
}
module.exports = { makeMaps, encodePolyline, decodePolyline };
