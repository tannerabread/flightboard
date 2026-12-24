/* Radar theme: a scope plotting every aircraft at its real distance/bearing, plus an info panel. */
(function () {
  'use strict';
  var FB = window.FB, E = FB.el, S = FB.svg, setText = FB.setText;
  var T = FB.themes.radar = {};
  var CX = 262, CY = 262, R = 215;
  var root, els = {}, map, lastId = null, lastMode = null, clockStr = '', scopeRange = null;
  var markers = {};   // id -> marker

  function abs(cls, parent, text) { return E('div', 'abs ' + (cls || ''), parent, text); }
  function fitBox(box, text, max, min) { var s = box.firstChild; if (setText(s, text)) FB.fit(s, max, min); }
  function r1(v) { return Math.round(v * 10) / 10; }

  function niceStep(range) {
    var steps = [1, 2, 5, 10, 20, 25, 50, 100, 250];
    for (var i = 0; i < steps.length; i++) if (range / steps[i] <= 5) return steps[i];
    return 500;
  }

  /* rings, labels and the home marker depend only on the range, so build them once per range */
  function buildScope(range) {
    if (scopeRange === range) return;
    scopeRange = range;
    var g = els.scopeG;
    g.textContent = '';
    var step = niceStep(range), k = R / range;
    S('circle', { 'class': 'tick', cx: CX, cy: CY, r: 222 }, g);
    S('circle', { 'class': 'disc', cx: CX, cy: CY, r: R }, g);
    var rings = [];
    for (var v = step; v < range + 0.001; v += step) rings.push(v);
    rings.forEach(function (v, i) {
      var r = v * k, last = i === rings.length - 1;
      if (!last) S('circle', { 'class': 'ring', cx: CX, cy: CY, r: r1(r) }, g);
      var t = S('text', { 'class': 'rl', x: last ? CX + r - 4 : CX + r + 4, y: last ? CY - 8 : CY + 15 }, g);
      if (last) t.setAttribute('text-anchor', 'end');
      t.textContent = (v % 1 ? v.toFixed(1) : v) + ' mi';
    });
    S('line', { 'class': 'axis', x1: CX - R, y1: CY, x2: CX + R, y2: CY }, g);
    S('line', { 'class': 'axis', x1: CX, y1: CY - R, x2: CX, y2: CY + R }, g);
    S('line', { 'class': 'diag', x1: 110, y1: 110, x2: 414, y2: 414 }, g);
    S('line', { 'class': 'diag', x1: 414, y1: 110, x2: 110, y2: 414 }, g);
    [['N', CX, 34], ['S', CX, 502], ['W', 26, 267], ['E', 498, 267]].forEach(function (c) {
      S('text', { 'class': 'cp', x: c[1], y: c[2] }, g).textContent = c[0];
    });
    S('circle', { 'class': 'home', cx: CX, cy: CY, r: 9 }, g);
    S('circle', { 'class': 'homedot', cx: CX, cy: CY, r: 3 }, g);
    S('text', { 'class': 'homelab', x: CX + 14, y: CY + 34 }, g).textContent = 'HOME';
  }

  function makeMarker(id) {
    var g = S('g', { 'class': 'rm' }, els.marks);
    var m = { id: id, g: g, rot: 0, hasRot: false };
    m.halo = S('circle', { 'class': 'halo', r: 21 }, g);
    m.rotG = S('g', { 'class': 'rot' }, g);
    m.trail = S('path', { 'class': 'trail', d: 'M0,16 L0,52' }, m.rotG);
    m.ico = S('g', { 'class': 'ico' }, m.rotG);
    m.dot = S('circle', { 'class': 'dot', r: 5 }, g);
    m.t1 = S('text', { 'class': 't1' }, g);
    m.t2 = S('text', { 'class': 't2' }, g);
    return m;
  }

  function placeMarker(m, a, hi, range, fresh) {
    var d = FB.describe(a), k = R / range;
    var dist = d.distance === null ? 0 : Math.min(d.distance, range * 1.02), b = (d.bearing === null ? 0 : d.bearing) * Math.PI / 180;
    var x = CX + dist * k * Math.sin(b), y = CY - dist * k * Math.cos(b);
    var g = m.g;
    if (fresh) g.style.transition = 'none';
    g.style.transform = 'translate(' + r1(x) + 'px,' + r1(y) + 'px)';
    g.classList.toggle('hi', hi);

    var hasH = d.headingDeg !== null;
    m.ico.style.display = hasH ? '' : 'none'; m.trail.style.display = hasH ? '' : 'none'; m.dot.style.display = hasH ? 'none' : '';
    if (hasH) {
      var target = d.headingDeg;
      if (!m.hasRot) { m.rot = target; m.hasRot = true; }
      else { var delta = ((target - m.rot) % 360 + 540) % 360 - 180; m.rot += delta; }   // shortest turn
      m.rotG.style.transition = fresh ? 'none' : '';
      m.rotG.style.transform = 'rotate(' + r1(m.rot) + 'deg) scale(' + (hi ? 1.3 : 1) + ')';
      var shapeKey = FB.planeName(d.raw);
      if (m.shapeKey !== shapeKey) { m.shapeKey = shapeKey; m.ico.innerHTML = FB.planeMarkup(d.raw, 1.0); }
    }
    var label = d.flight || d.callsign || d.typeCode || d.typeName || 'UNKNOWN';
    var dtxt = d.dist === null ? '' : d.dist + ' mi' + (hi && d.compass ? ' ' + d.compass : '');
    var t1 = m.t1, t2 = m.t2, side = x - CX;
    setText(t1, FB.upper(label)); setText(t2, dtxt);
    if (hi) {
      var right = x < CX + 100;
      // below the center the HOME caption and ring labels live to the right: put the text underneath instead
      var low = y > CY - 10 && Math.hypot(x - CX, y - CY) < 120, dy = low ? 24 : -22;
      t1.setAttribute('x', right ? 26 : -26); t1.setAttribute('y', dy); t2.setAttribute('x', right ? 26 : -26); t2.setAttribute('y', dy + 17);
      t1.setAttribute('text-anchor', right ? 'start' : 'end'); t2.setAttribute('text-anchor', right ? 'start' : 'end');
    } else if (side < -60) {
      t1.setAttribute('x', 16); t1.setAttribute('y', 27); t2.setAttribute('x', 16); t2.setAttribute('y', 43);
      t1.setAttribute('text-anchor', 'start'); t2.setAttribute('text-anchor', 'start');
    } else {
      var below = y < CY + R - 70;
      t1.setAttribute('x', 0); t2.setAttribute('x', 0);
      t1.setAttribute('y', below ? 28 : -26); t2.setAttribute('y', below ? 44 : -10);
      t1.setAttribute('text-anchor', 'middle'); t2.setAttribute('text-anchor', 'middle');
    }
    // approximate label box (scope coordinates) for decluttering
    var lw = Math.max(label.length * (hi ? 10.2 : 8.4), dtxt.length * 7.3), anchor = t1.getAttribute('text-anchor');
    var lx = x + parseFloat(t1.getAttribute('x')), ly = y + parseFloat(t1.getAttribute('y'));
    m.box = { x0: anchor === 'middle' ? lx - lw / 2 : anchor === 'end' ? lx - lw : lx, y0: ly - 14, w: lw, h: 33 };
    if (fresh) { void g.getBoundingClientRect(); g.style.transition = ''; m.rotG.style.transition = ''; }
  }
  function overlap(a, b) { return a.x0 < b.x0 + b.w && b.x0 < a.x0 + a.w && a.y0 < b.y0 + b.h && b.y0 < a.y0 + a.h; }

  T.init = function (r) {
    root = r; root.classList.add('th-rd');
    var layer = E('div', 'layer', root);
    var sc = S('svg', { 'class': 'scope', viewBox: '0 0 540 530' }, layer);
    els.scopeG = S('g', null, sc);
    E('div', 'sweep', layer);
    els.marks = S('svg', { 'class': 'marks', viewBox: '0 0 540 530' }, layer);

    /* ---- aircraft panel ---- */
    var rp = els.rp = E('div', 'rp', layer);
    els.header = abs('cap', rp);
    var fb = els.flightbox = abs('flightbox', rp); E('span', '', fb);
    els.cs = abs('cs', rp); els.sub = abs('sub', rp);
    [['ALTITUDE', 560, 162, 'alt'], ['SPEED', 790, 162, 'spd'], ['HEADING', 560, 214, 'hdg'], ['FROM HOME', 790, 214, 'dist']].forEach(function (s) {
      var l = abs('sl', rp, s[0]); l.style.left = s[1] + 'px'; l.style.top = s[2] + 'px';
      var v = abs('sv', rp); v.style.left = s[1] + 'px'; v.style.top = (s[2] + 16) + 'px'; E('span', '', v);
      els[s[3]] = v;
    });
    els.sil = FB.silhouetteSvg(rp, 'rd-profile');
    els.mapl = abs('sl mapl', rp, 'ROUTE');
    var msvg = S('svg', { 'class': 'map', viewBox: '0 0 440 196' }, rp);
    map = FB.map.create(msvg);
    E('div', 'nrule', rp); els.nextLabel = abs('nl', rp);
    els.next = [0, 1].map(function (i) {
      var c = ['c1', 'c2', 'c3'].map(function (c) { return abs('nr ' + c + ' r' + (i + 1), rp); });
      return c;
    });

    /* ---- idle / starting / error panel ---- */
    var ml = els.ml = E('div', 'rp msgl', layer);
    els.mcap = abs('cap', ml, 'SCANNING');
    els.mt = abs('title', ml); E('span', '', els.mt);
    els.mtxt = abs('txt', ml);
    els.mbig = abs('big', ml);

    els.clock = abs('clock', layer);
    E('div', 'scan', root);
  };

  T.clock = function (t) { clockStr = t; if (root) setText(els.clock, t); };
  T.show = function () { lastId = null; lastMode = null; };

  function enter(el) { el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); }

  /* The scope shows the smallest "nice" range that holds every plotted aircraft (never more than the
     configured search range, never less than 3 mi), so a cluster near home is spread out instead of
     piled up. Grows at once, shrinks only when there is clearly room (no flapping between polls). */
  var NICE = [3, 5, 8, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 150, 200, 250];
  var curRange = 0;
  function pickRange(m) {
    var far = 0;
    [m.closest].concat(m.others || []).forEach(function (a) { if (a && FB.num(a.distance_mi) !== null && a.distance_mi > far) far = a.distance_mi; });
    var max = Math.max(3, m.rangeMi), want = max;
    for (var i = 0; i < NICE.length; i++) if (NICE[i] >= far * 1.1 && NICE[i] <= max) { want = NICE[i]; break; }
    if (!curRange || want > curRange || want < curRange * 0.7 || curRange > max) curRange = want;
    return curRange;
  }

  function updateMarkers(m, range) {
    var all = [];
    if (m.closest) all.push([m.closest, true]);
    (m.others || []).forEach(function (o) { all.push([o, false]); });
    var seen = {};
    all.forEach(function (p) {
      var id = String(p[0].id);
      seen[id] = true;
      var fresh = !markers[id];
      if (fresh) markers[id] = makeMarker(id);
      placeMarker(markers[id], p[0], p[1], range, fresh);
    });
    for (var id in markers) if (!seen[id]) { markers[id].g.remove(); delete markers[id]; }
    // keep the highlighted aircraft on top; hide the text of other aircraft whose label would collide
    var placed = [];
    all.forEach(function (p) {   // the featured plane comes first, so it always keeps its label
      var mk = markers[String(p[0].id)], hide = false;
      for (var i = 0; i < placed.length && !hide; i++) hide = overlap(mk.box, placed[i]);
      mk.t1.style.display = mk.t2.style.display = hide ? 'none' : '';
      if (!hide) placed.push(mk.box);
      if (p[1]) els.marks.appendChild(mk.g);
    });
  }

  T.render = function (m) {
    var aircraft = m.mode === 'aircraft';
    setText(els.header, m.selected ? 'SELECTED' : 'CLOSEST AIRCRAFT');
    setText(els.nextLabel, m.selected ? 'OTHER AIRCRAFT' : 'NEXT CLOSEST');
    els.rp.hidden = !aircraft; els.ml.hidden = aircraft;
    setText(els.clock, clockStr); els.clock.hidden = !aircraft;   // message screens show the big clock
    var range = pickRange(m);
    buildScope(range);
    updateMarkers(m, range);
    if (!aircraft) {
      els.ml.classList.toggle('error', m.mode === 'error');
      setText(els.mcap, m.mode === 'idle' ? 'SCANNING' : 'FLIGHT TRACKER');
      fitBox(els.mt, m.mode === 'idle' ? 'SKIES ARE QUIET' : m.mode === 'starting' ? 'STARTING UP' : 'NO SIGNAL', 58, 30);
      setText(els.mtxt, FB.upper(m.message || (m.mode === 'idle' ? 'No aircraft nearby right now' : '')));
      setText(els.mbig, clockStr);
      if (lastMode !== m.mode) { enter(els.ml); lastMode = m.mode; lastId = null; }
      return;
    }
    var d = FB.describe(m.closest);
    var isNew = lastId !== d.id || lastMode !== 'aircraft';
    lastMode = 'aircraft'; lastId = d.id;
    if (isNew) enter(els.rp);

    fitBox(els.flightbox, FB.upper(d.title), 68, 30);
    var showCs = d.flight && d.callsign && d.callsign.replace(/\s/g, '') !== d.flight.replace(/\s/g, '');
    setText(els.cs, showCs ? d.callsign : '');
    setText(els.sub, FB.upper([d.airline, d.typeLabel === d.title ? null : d.typeLabel].filter(Boolean).join(' · ')) || (d.flight || d.route ? '' : 'FLIGHT DETAILS NOT AVAILABLE'));
    fitBox(els.alt, d.alt ? d.alt + ' ft' : '—', 30, 18);
    fitBox(els.spd, d.spd ? d.spd + ' kt' : '—', 30, 18);
    fitBox(els.hdg, d.headingText || '—', 30, 18);
    fitBox(els.dist, d.dist === null ? '—' : d.dist + ' mi' + (d.compass ? ' ' + d.compass : ''), 30, 18);

    FB.silhouette(els.sil, d.category, d.typeCode);
    setText(els.mapl, d.route ? 'ROUTE' : 'POSITION');
    map.render(d, { w: 440, h: 196, pad: { t: 14, r: 44, b: 28, l: 34 }, icon: 1.35, label: 20 });

    els.next.forEach(function (cols, i) {
      var o = m.others && m.others[i], od = o ? FB.describe(o) : null;
      setText(cols[0], od ? FB.upper(od.flight || od.callsign || od.typeCode || od.typeName || 'Unknown') : '');
      setText(cols[1], od ? (od.route ? od.route.o.code + ' → ' + od.route.d.code : FB.upper(od.typeCode || '')) : '');
      setText(cols[2], od && od.dist !== null ? od.dist + ' mi' : '');
    });
    var none = !m.others || !m.others.length;
    if (none) setText(els.next[0][0], 'No other aircraft');
    els.next[0][0].style.width = none ? '470px' : '';
  };
})();
