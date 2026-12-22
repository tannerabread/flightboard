/* Full-screen "LOOK UP!" takeovers (a plane about to pass overhead, or a space station pass).
   Shown over whatever view/theme is active while model.alert is set; a tap dismisses it for good
   (until a different alert starts); it also leaves by itself when the server stops sending it. */
(function () {
  'use strict';
  var FB = window.FB, E = FB.el, S = FB.svg, V = FB.vx;
  var CLASS = { splitflap: 'th-sf', card: 'th-card', radar: 'th-rd', ace: 'th-ace' };
  var root = null, theme = null, shown = null, dismissed = {}, firstSeen = {}, els = {}, sig = '', lastModel = null;
  var DR = 165, CX = 225, CY = 205;

  function nowS(m) { return Date.now() / 1000 + (m && m.skew || 0); }
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
  function word(compass) { var d = FB.fmt.direction(compass); return d ? FB.upper(d).replace(/(NORTH|SOUTH)(EAST|WEST)/, '$1-$2') : ''; }
  var STATION = 'M-15,-2 H15 V2 H-15Z M-2.5,-11 H2.5 V11 H-2.5Z M-14,-10 H-7 V10 H-14Z M7,-10 H14 V10 H7Z';
  /* the thing in the sky: the station's cross, or the aircraft (tar1090 shape in the radar theme, the plain jet icon elsewhere) */
  function objMarkup(a, rot, k) {
    if (a.kind === 'iss') return '<path class="tk-obj" d="' + STATION + '"/>';
    if (theme !== 'radar') return '<path class="tk-obj" transform="rotate(' + (rot - 90) + ') scale(' + (k > 1.2 ? 1.3 : 1) + ')" d="' + FB.topIcon('jet') + '"/>';
    return '<g class="tk-obj" transform="rotate(' + rot + ')">' + FB.planeMarkup(a.aircraft || {}, k) + '</g>';
  }
  function hint(el) {
    return el >= 80 ? 'almost straight overhead' : el >= 55 ? 'high up, close to overhead' : el >= 35 ? 'about halfway up the sky' : el >= 15 ? 'low in the sky' : 'close to the horizon';
  }

  function build(th) {
    if (root) root.remove();
    theme = th;
    root = E('div', 'vw tk ' + (CLASS[th] || 'th-card'), document.getElementById('stage'));
    root.id = 'takeover'; root.hidden = true;
    root.addEventListener('click', function () { if (shown) { dismissed[shown] = true; update(lastModel); } });
    E('div', 'tk-frame', root);
    els.tag = V.el(root, 'tk-tag', '', 36, 26);
    els.big = V.cell(root, 'tk-big', 'LOOK UP!', 32, 40, 400, 92, 80, 36);
    els.who = V.cell(root, 'tk-who', '', 420, 46, 340, 40, 34, 16);
    els.sub = V.cell(root, 'tk-sub', '', 420, 88, 340, 22, 18, 11);
    var cb = E('div', 'tk-count vw-panel', root);
    els.clab = V.el(cb, 'tk-clab', 'OVERHEAD IN', 18, 12); els.ctime = V.el(cb, 'tk-ctime', '0:40', 18, 32);
    var dome = E('div', 'tk-dome vw-panel', root);
    V.el(dome, 'vw-cap tk-cap', 'SKY DOME', 18, 14); V.el(dome, 'vw-cap tk-cap r', 'LYING ON YOUR BACK', null, 14).style.right = '18px';
    els.dome = S('svg', { 'class': 'tk-svg', viewBox: '0 0 450 395' }, dome);
    var wh = E('div', 'tk-where vw-panel', root);
    V.el(wh, 'vw-cap', 'WHERE TO LOOK', 20, 14);
    els.look = V.cell(wh, 'tk-look', '', 20, 32, 460, 58, 50, 24);
    els.up = V.cell(wh, 'tk-up', '', 20, 94, 460, 26, 24, 14);
    els.hint = V.cell(wh, 'tk-hint', '', 20, 122, 460, 20, 16, 10);
    var sd = E('div', 'tk-side vw-panel', root);
    V.el(sd, 'vw-cap', 'SIDE VIEW', 18, 14);
    els.side = S('svg', { 'class': 'tk-svg2', viewBox: '0 0 236 200' }, sd);
    var inf = E('div', 'tk-info vw-panel', root);
    els.i0 = V.cell(inf, 'tk-i0', '', 16, 14, 218, 26, 22, 12); els.i1 = V.cell(inf, 'tk-i1', '', 16, 44, 218, 20, 16, 10); els.i2 = V.cell(inf, 'tk-i2', '', 16, 68, 218, 40, 34, 16);
    els.rows = [0, 1, 2].map(function (i) { V.el(inf, 'tk-rl', '', 16, 122 + i * 38); return [inf.lastChild, V.el(inf, 'tk-rv', '', null, 118 + i * 38)]; });
    els.rows.forEach(function (r) { r[1].style.right = '16px'; });
    var bar = E('div', 'tk-bar', root); els.fill = E('i', '', bar);
    els.left = V.el(root, 'tk-left', '', 28, 566); V.el(root, 'tk-dis', 'Tap to dismiss', 0, 566, 1024);
    sig = '';
  }

  function drawDome(a) {
    var h = [], R = DR;
    h.push('<circle class="tk-disc" cx="' + CX + '" cy="' + CY + '" r="' + R + '"/>');
    [30, 60].forEach(function (e) { var r = (90 - e) / 90 * R; h.push('<circle class="tk-ring" cx="' + CX + '" cy="' + CY + '" r="' + V.r1(r) + '"/><text class="tk-rl" x="' + CX + '" y="' + V.r1(CY - r + 4) + '">' + e + '°</text>'); });
    h.push('<line class="tk-ax" x1="' + (CX - R) + '" x2="' + (CX + R) + '" y1="' + CY + '" y2="' + CY + '"/><line class="tk-ax" y1="' + (CY - R) + '" y2="' + (CY + R) + '" x1="' + CX + '" x2="' + CX + '"/>');
    [['N', CX, CY - R - 8], ['S', CX, CY + R + 18], ['E', CX - R - 14, CY + 5], ['W', CX + R + 14, CY + 5]].forEach(function (c) { h.push('<text class="tk-cp" x="' + c[1] + '" y="' + c[2] + '">' + c[0] + '</text>'); });
    function pt(az, el) { var r = (90 - Math.max(0, Math.min(90, el))) / 90 * R, t = az * Math.PI / 180; return [CX - r * Math.sin(t), CY - r * Math.cos(t)]; }
    var path = (a.path && a.path.length > 1) ? a.path : [[a.from_deg, 0], [a.direction_deg, a.elevation_deg], [a.to_deg, 0]];
    var now = pt(a.direction_deg, a.elevation_deg), bi = 0, bd = 1e9;
    var P = path.map(function (p) { return pt(p[0], p[1]); });
    P.forEach(function (p, i) { var d = Math.hypot(p[0] - now[0], p[1] - now[1]); if (d < bd) { bd = d; bi = i; } });
    function line(pts, cls) { if (pts.length > 1) h.push('<path class="' + cls + '" d="M' + pts.map(function (p) { return V.r1(p[0]) + ' ' + V.r1(p[1]); }).join('L') + '"/>'); }
    line(P.slice(0, bi + 1).concat([now]), 'tk-done'); line([now].concat(P.slice(bi + 1)), 'tk-todo');
    h.push('<circle class="tk-you" cx="' + CX + '" cy="' + CY + '" r="8"/><circle class="tk-youdot" cx="' + CX + '" cy="' + CY + '" r="3"/><text class="tk-yl" x="' + CX + '" y="' + (CY - 14) + '">YOU</text>');
    h.push('<circle class="tk-from" cx="' + V.r1(P[0][0]) + '" cy="' + V.r1(P[0][1]) + '" r="5"/>');
    h.push('<circle class="tk-halo" cx="' + V.r1(now[0]) + '" cy="' + V.r1(now[1]) + '" r="17"/><g transform="translate(' + V.r1(now[0]) + ' ' + V.r1(now[1]) + ')">' + (a.kind === 'iss' ? '<g transform="scale(1.3)">' + objMarkup(a, 0, 1) + '</g>' : objMarkup(a, V.r1(headingAt(P, bi)), 1.5)) + '</g>');
    els.dome.innerHTML = h.join('');
  }
  function headingAt(P, i) {
    var a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    return (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI + 360) % 360;
  }

  function drawSide(a) {
    var el = Math.max(2, Math.min(88, a.elevation_deg)), r = 150, t = el * Math.PI / 180, ox = 40, oy = 168;
    var x = ox + r * Math.cos(t), y = oy - r * Math.sin(t);
    var h = ['<line class="tk-gnd" x1="6" x2="230" y1="' + oy + '" y2="' + oy + '"/>',
      '<line class="tk-flat" x1="' + ox + '" x2="' + (ox + 170) + '" y1="' + oy + '" y2="' + oy + '"/>',
      '<line class="tk-sight" x1="' + ox + '" y1="' + oy + '" x2="' + V.r1(x) + '" y2="' + V.r1(y) + '"/>',
      '<path class="tk-arc" d="M' + (ox + 52) + ',' + oy + ' A52,52 0 0 0 ' + V.r1(ox + 52 * Math.cos(t)) + ',' + V.r1(oy - 52 * Math.sin(t)) + '"/>',
      '<text class="tk-deg" x="' + (ox + 62) + '" y="' + (oy - 14) + '">' + a.elevation_deg + '°</text>',
      '<path class="tk-home" d="M' + (ox - 14) + ',' + oy + ' L' + (ox - 14) + ',' + (oy - 14) + ' L' + ox + ',' + (oy - 26) + ' L' + (ox + 14) + ',' + (oy - 14) + ' L' + (ox + 14) + ',' + oy + '"/>',
      '<text class="tk-hl" x="' + ox + '" y="' + (oy + 22) + '">HOME</text>',
      '<g transform="translate(' + V.r1(x) + ' ' + V.r1(y) + ')"><circle class="tk-halo" r="14"/>' + objMarkup(a, 0, 1.1) + '</g>'];
    els.side.innerHTML = h.join('');
  }

  function details(a) {
    if (a.kind === 'iss') {
      return { who: 'International Space Station', sub: 'is passing over you', i0: 'ISS · Space Station', i1: a.altitude_mi ? FB.fmt.int(a.altitude_mi) + ' miles up' : '', i2: a.from + ' → ' + a.to,
        rows: [['ALTITUDE', a.altitude_mi ? FB.fmt.int(a.altitude_mi) + 'mi' : '—'], ['SPEED', a.speed_mph ? FB.fmt.int(a.speed_mph) + 'mph' : '—'], ['PEAKS AT', a.max_elevation + '°']] };
    }
    var d = FB.describe(a.aircraft || {});
    return { who: a.flight || 'An aircraft', sub: 'is about to fly over', i0: a.airline || d.categoryLabel, i1: a.type_name || '', i2: d.route ? d.route.o.code + ' → ' + d.route.d.code : '',
      rows: [['ALTITUDE', a.altitude_ft ? FB.fmt.alt(a.altitude_ft) + 'ft' : '—'], ['DISTANCE', a.distance_mi !== null && a.distance_mi !== undefined ? FB.fmt.dist(a.distance_mi) + 'mi' : '—'], ['SPEED', a.speed_kt ? FB.fmt.spd(a.speed_kt) + 'kt' : '—']] };
  }

  function update(m) {
    lastModel = m;
    var a = m && m.alert, t = nowS(m);
    var live = a && !dismissed[a.key] && t <= a.until + 1;
    if (!live) { if (root) root.hidden = true; shown = null; return; }
    var th = document.getElementById('stage').getAttribute('data-theme');
    if (!root || th !== theme) build(th);
    root.hidden = false;
    if (!els.big._fit) { els.big._fit = true; els.big.firstChild._t = null; els.big.setText('LOOK UP!'); }   // fit once the box has a size
    if (shown !== a.key) { shown = a.key; sig = ''; firstSeen[a.key] = t; }
    var s = [a.key, a.direction_deg, a.elevation_deg, a.eta_at, a.until].join('|');
    if (s !== sig) {
      sig = s;
      var dt = details(a);
      FB.setText(els.tag, a.kind === 'iss' ? 'SPACE STATION PASS' : 'FLYOVER ALERT');
      els.who.setText(dt.who); els.sub.setText(dt.sub);
      els.look.setText('Look ' + word(a.direction)); els.up.setText(a.elevation_deg + '° up'); els.hint.setText(hint(a.elevation_deg));
      els.i0.setText(dt.i0); els.i1.setText(dt.i1); els.i2.setText(dt.i2);
      els.rows.forEach(function (r, i) { FB.setText(r[0], dt.rows[i][0]); FB.setText(r[1], dt.rows[i][1]); });
      drawDome(a); drawSide(a);
    }
    tick();
  }

  function tick() {
    if (!root || root.hidden || !lastModel || !lastModel.alert) return;
    var a = lastModel.alert, t = nowS(lastModel);
    if (t > a.until + 1) { update(lastModel); return; }
    var toPeak = a.eta_at - t;
    FB.setText(els.clab, toPeak > 0 ? 'OVERHEAD IN' : (a.kind === 'iss' ? 'PASS ENDS IN' : 'OVERHEAD NOW'));
    FB.setText(els.ctime, toPeak > 0 ? mmss(toPeak) : (a.kind === 'iss' ? mmss(a.until - t) : '0:00'));
    var start = Math.min(firstSeen[a.key] || t, a.until - 1), frac = Math.max(0, Math.min(1, (a.until - t) / (a.until - start)));
    els.fill.style.width = (frac * 100) + '%';
    FB.setText(els.left, Math.max(0, Math.round(a.until - t)) + ' s LEFT');
  }
  setInterval(tick, 1000);

  FB.takeover = { update: update, visible: function () { return !!root && !root.hidden; } };
})();
