/* Split-flap theme: characters sit in individual tiles; changed tiles flip (staggered). */
(function () {
  'use strict';
  var FB = window.FB, E = FB.el, setText = FB.setText;
  var T = FB.themes.splitflap = {};
  var PRESET = { A: { w: 46, gap: 4, fs: 58 }, B: { w: 30, gap: 3, fs: 36 }, C: { w: 23, gap: 3, fs: 28 }, D: { w: 22, gap: 3, fs: 24 } };
  var STAGGER = 34;   // ms between neighboring tiles
  var root, els = {}, map, lastId = null, lastMode = null, clockStr = '';
  var rows = [];      // every FlapRow, so the clock/idle rows can be driven the same way

  /* ---- one row of flap tiles ------------------------------------------ */
  function FlapRow(parent, size, color, minN, maxW, maxChars) {
    this.el = E('div', 'fr ' + size + ' ' + color, parent);
    this.P = PRESET[size]; this.minN = minN; this.maxW = maxW; this.maxChars = maxChars || 12;
    this.n = 0; this.tiles = []; this.pending = []; this.timer = 0;
    this.build(minN);
    rows.push(this);
  }
  FlapRow.prototype.build = function (n) {
    var P = this.P, el = this.el;
    this.finish();
    el.textContent = ''; this.tiles = []; this.n = n;
    var pitch = Math.min(P.w + P.gap, Math.floor((this.maxW + P.gap) / Math.max(n, 1)));
    var tw = pitch - P.gap;
    el.style.setProperty('--tw', tw + 'px');
    el.style.setProperty('--fs', (P.fs * tw / P.w).toFixed(1) + 'px');
    for (var i = 0; i < n; i++) {
      var t = E('div', 'tile', el);
      t.ft = E('span', '', E('div', 'h ft', t)); t.top = E('span', '', E('div', 'h t', t));
      t.bot = E('span', '', E('div', 'h b', t)); t.fb = E('span', '', E('div', 'h fb', t));
      t.cur = ' ';
      this.tiles.push(t);
    }
  };
  FlapRow.prototype.finish = function () {
    if (!this.pending.length) return;
    clearTimeout(this.timer);
    for (var i = 0; i < this.pending.length; i++) {
      var t = this.pending[i];
      t.bot.textContent = t.cur; t.classList.remove('flip');
    }
    this.pending.length = 0;
    void this.el.offsetWidth;   // commit, so a new flip restarts its animation
  };
  FlapRow.prototype.set = function (text, delay, instant) {
    var chars = Array.from(FB.upper(text || '')).slice(0, this.maxChars);
    var n = Math.max(this.minN, chars.length);
    if (n !== this.n) this.build(n); else this.finish();
    var last = 0;
    for (var i = 0; i < n; i++) {
      var ch = chars[i] || ' ', t = this.tiles[i];
      if (t.cur === ch) continue;
      if (instant) { t.top.textContent = t.bot.textContent = ch; t.cur = ch; continue; }
      t.ft.textContent = t.bot.textContent = t.cur;     // old character: falling flap + lower half
      t.fb.textContent = t.top.textContent = ch;        // new character: upper half + rising flap
      t.cur = ch;
      var d = (delay || 0) + i * STAGGER;
      t.style.setProperty('--d', d + 'ms');
      t.classList.add('flip');
      this.pending.push(t);
      if (d > last) last = d;
    }
    if (this.pending.length) {
      var self = this;
      this.timer = setTimeout(function () { self.finish(); }, last + 260);
    }
  };

  function pad8(t) { return t.length < 8 ? ' ' + t : t; }   // clock tiles are right-aligned
  function abs(cls, parent, text) { return E('div', 'abs ' + (cls || ''), parent, text); }
  function fitBox(box, text, max, min) { var s = box.firstChild; if (setText(s, text)) FB.fit(s, max, min); }
  function fade(el) { el.classList.remove('fade'); void el.offsetWidth; el.classList.add('fade'); }

  /* airline "Delta Air Lines" -> "DELTA" / "AIR LINES" */
  function splitAirline(name) {
    if (!name) return ['', ''];
    var w = name.split(/\s+/), k = (w[0].length <= 3 && w.length > 2) ? 2 : 1;
    return [w.slice(0, k).join(' '), w.slice(k).join(' ')];
  }
  /* break a message into at most two rows of <= n characters */
  function wrap(text, n) {
    var words = String(text || '').split(/\s+/).filter(Boolean), out = ['', ''], r = 0;
    words.forEach(function (w) {
      if (out[r] && (out[r] + ' ' + w).length > n) { if (r === 1) return; r = 1; }
      if (r === 1 && out[1] && (out[1] + ' ' + w).length > n) return;
      out[r] = out[r] ? out[r] + ' ' + w : w;
    });
    return out;
  }

  T.init = function (r) {
    root = r; root.classList.add('th-sf');

    /* ---- aircraft layer ---- */
    var live = els.live = E('div', 'layer', root);
    E('div', 'board', live);
    els.header = abs('hdr', live);
    els.clock = new FlapRow(live, 'D', 'cream', 8, 200, 8); els.clock.el.style.left = '416px'; els.clock.el.style.top = '26px';

    els.flight = new FlapRow(live, 'A', 'cream', 7, 364, 10); els.flight.el.style.left = '36px'; els.flight.el.style.top = '76px';
    els.al1 = abs('airline1', live); E('span', '', els.al1);
    els.al2 = abs('airline2', live); E('span', '', els.al2);

    els.orig = new FlapRow(live, 'A', 'amber', 3, 150, 4); els.orig.el.style.left = '36px'; els.orig.el.style.top = '160px';
    els.dest = new FlapRow(live, 'A', 'amber', 3, 150, 4); els.dest.el.style.left = '256px'; els.dest.el.style.top = '160px';
    var ar = FB.svg('svg', { 'class': 'arrow', width: 56, height: 36, viewBox: '0 0 56 36' }, live);
    FB.svg('path', { d: 'M0,11 H30 V0 L54,17 L30,34 V23 H0 Z', fill: '#ffb627' }, ar);
    els.arrow = ar;
    els.c1 = abs('city city1', live); els.c2 = abs('city city2', live);
    els.noroute = new FlapRow(live, 'A', 'amber', 8, 364, 8); els.noroute.el.style.left = '36px'; els.noroute.el.style.top = '160px';

    function stat(label, x, y, key, n, maxW, color) {
      var l = abs('lab', live, label); l.style.left = x + 'px'; l.style.top = (y - 17) + 'px';
      var fr = els[key] = new FlapRow(live, 'B', color, n, maxW, 12);
      fr.el.style.left = x + 'px'; fr.el.style.top = y + 'px';
    }
    stat('ALTITUDE', 36, 254, 'alt', 9, 304, 'amber'); stat('SPEED', 348, 254, 'spd', 6, 264, 'amber');
    stat('HEADING', 36, 322, 'hdg', 7, 304, 'amber'); stat('FROM HOME', 348, 322, 'dist', 6, 264, 'amber');
    stat('AIRCRAFT', 36, 390, 'model', 7, 304, 'cream'); stat('MAKER', 348, 390, 'maker', 6, 264, 'cream');

    els.nextLabel = abs('lab', live); els.nextLabel.style.cssText = 'left:36px;top:457px';
    E('div', 'rule', live);
    els.next = [0, 1].map(function (i) {
      var top = 482 + i * 44;
      var a = new FlapRow(live, 'C', 'cream', 8, 208, 10), b = new FlapRow(live, 'C', 'amber', 7, 190, 9), c = new FlapRow(live, 'C', 'amber', 5, 156, 7);
      a.el.style.cssText = 'left:36px;top:' + top + 'px'; b.el.style.cssText = 'left:250px;top:' + top + 'px'; c.el.style.cssText = 'left:456px;top:' + top + 'px';
      return { a: a, b: b, c: c };
    });

    var plane = E('div', 'panel planep', live);
    abs('lab', plane, 'AIRCRAFT');
    ['top:88px;width:32px', 'top:102px;width:22px'].forEach(function (s) { E('div', 'sl', plane).style.cssText = s; });
    els.sil = FB.silhouetteSvg(plane, '');
    els.tn = abs('tn', plane); E('span', '', els.tn);
    els.ts = abs('ts', plane);

    var mp = els.mapp = E('div', 'panel mapp', live);
    var svg = FB.svg('svg', { 'class': 'map', viewBox: '0 0 348 240' }, mp);
    map = FB.map.create(svg); els.mapSvg = svg;
    abs('lab', mp, 'ROUTE');
    els.mapLab = mp.lastChild;
    function leg(cls) {
      var l = E('div', 'leg ' + cls, mp), s = FB.svg('svg', { viewBox: '-9 -9 18 18' }, l);
      return { box: l, svg: s, text: E('span', '', l) };
    }
    els.l1 = leg('l1'); els.l2 = leg('l2'); els.l3 = leg('l3');
    FB.svg('circle', { r: 6, fill: '#111', stroke: '#ffb627', 'stroke-width': 2.5 }, els.l1.svg);
    FB.svg('circle', { r: 6, fill: '#ffb627' }, els.l2.svg);
    els.l3.icon = FB.svg('path', { fill: '#f4efe1' }, FB.svg('g', null, els.l3.svg));
    els.l3.icon.setAttribute('d', FB.topIcon('narrow'));
    els.l3.g = els.l3.icon.parentNode;

    /* ---- idle / starting / error layer ---- */
    var idle = els.idle = E('div', 'layer idle', root);
    E('div', 'board', idle);
    abs('hdr', idle, 'NEAREST TO HOME');
    els.iclock = new FlapRow(idle, 'D', 'cream', 8, 200, 8); els.iclock.el.style.left = '791px'; els.iclock.el.style.top = '26px';
    function center(cls, size, color, maxW) {
      var c = E('div', 'center ' + cls, idle);
      return new FlapRow(c, size, color, 0, maxW, 40);
    }
    els.i1 = center('c1', 'A', 'amber', 940); els.i2 = center('c2', 'B', 'cream', 930); els.i3 = center('c3', 'B', 'cream', 930);
    els.note = abs('note', idle, 'WATCHING THE SKIES FOR YOU');
  };

  T.clock = function (t) {
    clockStr = t;
    if (!root) return;
    els.clock.set(pad8(t), 0, !els.live || els.live.hidden); els.iclock.set(pad8(t), 0, els.idle.hidden);
  };
  T.show = function () { lastId = null; lastMode = null; };

  /* the big row holds 8 characters at most: flight, then callsign, then a short form of the type */
  function boardTitle(d) {
    if (d.flight || d.callsign) return d.title;
    var c = [d.typeCode, d.typeName].filter(Boolean).filter(function (t) { return t.length <= 8; })[0];
    if (c) return c;
    return (d.typeName || d.title).split(/\s+/)[0].slice(0, 8);
  }
  function label(d) { return d.flight || d.callsign || d.typeCode || d.typeName || 'UNKNOWN'; }

  T.render = function (m) {
    var aircraft = m.mode === 'aircraft';
    setText(els.header, m.selected ? 'SELECTED' : 'NEAREST TO HOME');
    setText(els.nextLabel, m.selected ? 'OTHER AIRCRAFT' : 'NEXT CLOSEST');
    els.live.hidden = !aircraft; els.idle.hidden = aircraft;
    els.clock.set(pad8(clockStr), 0, true); els.iclock.set(pad8(clockStr), 0, true);
    if (!aircraft) {
      var first = lastMode !== m.mode; lastMode = m.mode; lastId = null;
      var title = m.mode === 'idle' ? 'SKIES ARE QUIET' : m.mode === 'starting' ? 'GETTING READY' : 'NO SIGNAL';
      var msg = wrap(FB.upper(m.message || (m.mode === 'idle' ? 'No aircraft nearby right now' : '')), 34);
      els.i1.set(title, 0); els.i2.set(msg[0], 120); els.i3.set(msg[1], 240);
      return;
    }
    var d = FB.describe(m.closest);
    var isNew = lastId !== d.id || lastMode !== 'aircraft';
    lastMode = 'aircraft'; lastId = d.id;
    var base = isNew ? 0 : 0;

    els.flight.set(boardTitle(d), 0);
    var al = splitAirline(d.airline ? FB.upper(d.airline) : '');
    fitBox(els.al1, al[0], 26, 13); fitBox(els.al2, al[1], 22, 12);
    if (isNew) { fade(els.al1); fade(els.al2); }

    var rt = d.route;
    els.orig.el.hidden = els.dest.el.hidden = els.arrow.style.display === 'none';
    els.orig.el.hidden = els.dest.el.hidden = !rt; els.noroute.el.hidden = !!rt;
    els.arrow.style.display = rt ? '' : 'none';
    els.c1.hidden = els.c2.hidden = !rt;
    if (rt) {
      els.orig.set(rt.o.code, 90); els.dest.set(rt.d.code, 90 + 3 * STAGGER);
      var tight = Math.max(rt.o.code.length, rt.d.code.length) > 3;
      // keep the arrow between the two rows even when 4-letter codes narrow the tiles
      var ow = els.orig.n * (Math.min(50, Math.floor(154 / els.orig.n))) - 4;
      els.dest.el.style.left = (36 + ow + 74) + 'px';
      els.arrow.style.left = (36 + ow + 10) + 'px';
      els.c1.style.left = els.c2.style.left = '420px';
      if (setText(els.c1, FB.upper(rt.o.city || ''))) fade(els.c1);
      if (setText(els.c2, FB.upper(rt.d.city || ''))) fade(els.c2);
    } else {
      els.noroute.set('NO ROUTE', 90);
    }

    els.alt.set(d.alt ? d.alt + ' FT' : '', 180);
    els.spd.set(d.spd ? d.spd + ' KT' : '', 180 + 40);
    els.hdg.set(d.headingText || '', 270);
    els.dist.set(d.distInt === null ? '' : d.distInt + ' MI' + (d.compass ? ' ' + d.compass : ''), 270 + 40);
    var model = d.model || '';
    if (model.length > 12) model = d.typeCode || model;
    els.model.set(model || 'UNKNOWN', 360);
    els.maker.set(d.maker || '', 360 + 40);

    els.next.forEach(function (r, i) {
      var o = m.others && m.others[i], od = o ? FB.describe(o) : null, dl = 450 + i * 90;
      r.a.set(od ? label(od) : '', dl);
      r.b.set(od ? (od.route ? od.route.o.code + '>' + od.route.d.code : (od.route ? '' : (od.typeCode || ''))) : '', dl + 40);
      r.c.set(od && od.distInt !== null ? od.distInt + ' MI' : '', dl + 80);
    });

    FB.silhouette(els.sil, d.category, d.typeCode);
    fitBox(els.tn, FB.upper(d.typeLabel || 'UNKNOWN TYPE'), 20, 11);
    setText(els.ts, FB.upper(d.categoryLabel));

    els.mapp.classList.toggle('nr', !rt);
    setText(els.mapLab, rt ? 'ROUTE' : 'POSITION');
    var mh = rt ? 240 : 290;
    els.mapSvg.setAttribute('height', mh);
    map.render(d, { w: 348, h: mh, pad: { t: 40, r: 22, b: 24, l: 22 }, icon: 1.25, label: 22 });
    els.l1.box.hidden = els.l2.box.hidden = !rt;
    if (rt) {
      setText(els.l1.text, rt.o.code + '  ' + FB.upper(rt.o.city || ''));
      setText(els.l2.text, rt.d.code + '  ' + FB.upper(rt.d.city || ''));
    }
    els.l3.g.setAttribute('transform', 'rotate(' + ((d.headingDeg === null ? 0 : d.headingDeg) - 90) + ') scale(.7)');
    els.l3.icon.setAttribute('d', FB.topIcon(d.category));
    setText(els.l3.text, FB.upper((d.callsign || d.flight || d.title) + ' NOW' + (d.dist !== null ? ', ' + d.dist + ' MI' + (d.compass ? ' ' + d.compass : '') : '')));
  };
})();
