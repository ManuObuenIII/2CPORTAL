/**
 * 2C MAPS HELPER. A small Apps Script web app that answers the Maps questions of the 2C server, so that Maps keeps the free
 * daily quota of the Google account that owns it.
 * Setup: new Apps Script project → paste this → Project Settings → Script Properties → HELPER_KEY = the key `2c maps-key` prints
 * → Deploy → Web app, execute as Me, access Anyone → put the /exec link in the server with `2c maps-helper <link>`.
 */
function doPost(e) {
  var out;
  try {
    var q = JSON.parse(e.postData.contents), key = PropertiesService.getScriptProperties().getProperty('HELPER_KEY') || '';
    if (key.length < 24 || q.key !== key) throw new Error('The key is not right.');
    out = { ok: true, v: answer_(q.op, q.p || {}) };
  } catch (x) { out = { ok: false, error: String(x && x.message || x) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function answer_(op, p) {
  if (op === 'ping') return 'pong';
  if (op === 'geocode' || op === 'reverse') {
    var g = Maps.newGeocoder().setRegion(p.region || 'ph').setLanguage(p.language || 'en');
    return op === 'geocode' ? g.geocode(p.address) : g.reverseGeocode(p.lat, p.lng);
  }
  if (op === 'directions') {
    var d = Maps.newDirectionFinder().setOrigin(p.origin).setDestination(p.destination).setMode(p.mode || 'driving');
    if (p.region) d.setRegion(p.region);
    if (p.language) d.setLanguage(p.language);
    if (p.avoid) d.setAvoid(p.avoid);
    if (p.alternatives) d.setAlternatives(true);
    if (p.depart) d.setDepart(new Date(Math.max(p.depart, Date.now() + 1000)));
    (p.waypoints || []).forEach(function (w) { d.addWaypoint(w); });
    return d.getDirections();
  }
  if (op === 'elevation') return Maps.newElevationSampler().samplePath(p.path, p.samples);
  if (op === 'static') return static_(p.params);
  throw new Error('Unknown question: ' + op);
}
function static_(params) {
  var m = Maps.newStaticMap(), style = function (t) { var o = {}; t.split('|').forEach(function (x) { var i = x.indexOf(':'); if (i > 0) o[x.slice(0, i)] = x.slice(i + 1); else if (x) o.at = x; }); return o; };
  params.forEach(function (x) {
    var k = x[0], v = x[1], o;
    if (k === 'size') m.setSize(Number(v.split('x')[0]), Number(v.split('x')[1]));
    if (k === 'maptype') m.setMapType(v);
    if (k === 'language') m.setLanguage(v);
    if (k === 'path') { var i = v.indexOf('|enc:'); o = style(v.slice(0, i)); m.setPathStyle(Number(o.weight), o.color, null); m.addPath(v.slice(i + 5)); }
    if (k === 'markers') { o = style(v); m.setMarkerStyle(o.size || 'mid', o.color || 'red', o.label || ''); m.addMarker(Number(o.at.split(',')[0]), Number(o.at.split(',')[1])); }
  });
  var b = m.getBlob();
  return { type: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
}
