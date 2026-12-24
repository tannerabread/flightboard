/* Card theme: large flight number, route, silhouette, stats, route map. */
(function () {
  'use strict';
  var FB = window.FB, E = FB.el, setText = FB.setText;
  var T = FB.themes.card = {};
  var root, els = {}, map, lastId = null, lastMode = null, clockStr = '';

  function abs(cls, parent, text, extra) { return E('div', 'abs ' + (cls || '') + (extra ? ' ' + extra : ''), parent, text); }

  function fitBox(box, text, max, min) {   // box > span, shrink span's font to fit
    var span = box.firstChild;
    if (setText(span, text)) FB.fit(span, max, min);
  }

  T.init = function (r) {
    root = r; root.classList.add('th-card');
    abs('dot', root); els.header = abs('toplabel', root); els.clock = abs('clock', root, '');

    var live = els.live = E('div', 'layer', root);
    var fb = els.flightbox = abs('flightbox', live); E('span', '', fb);
    els.sub = abs('sub', live);

    var route = els.route = abs('route', live);
    ['o', 'd'].forEach(function (k, i) {
      var ep = E('div', 'ep ' + k, route);
      els[k + 'Code'] = E('div', 'code', ep); els[k + 'City'] = E('div', 'city', ep);
      if (!i) {
        var a = FB.svg('svg', { 'class': 'arrow', viewBox: '0 0 62 48' }, route);
        FB.svg('path', { d: 'M4,24 H58 M40,4 L60,24 L40,44', fill: 'none', stroke: '#fff', 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, a);
      }
    });
    var nr = els.noroute = abs('noroute', live);
    E('b', '', nr, 'Route unknown'); E('span', '', nr, 'Not every flight shares where it is going');

    var plane = E('div', 'panel planep', live);
    abs('shadow', plane); abs('lines', plane);
    els.type = abs('type', plane);
    els.sil = FB.silhouetteSvg(plane, '');

    [['alt', 24, 'ALTITUDE', ''], ['spd', 208, 'SPEED', 'v'], ['dist', 392, 'DISTANCE', '']].forEach(function (s) {
      var t = E('div', 'stat ' + s[3], live); t.style.left = s[1] + 'px';
      E('div', 'bar', t); abs('lab', t, s[2]);
      var vb = E('div', 'valbox', t); E('span', '', vb);
      els[s[0] + 'Val'] = vb; els[s[0] + 'Unit'] = abs('unit', t);
    });

    var mp = E('div', 'panel mapp', live);
    var svg = FB.svg('svg', { 'class': 'map', viewBox: '0 0 416 276' }, mp);
    map = FB.map.create(svg);
    E('div', 'fade', mp);
    els.mapLab = abs('lab', mp, 'ROUTE'); els.hdg = abs('hdg', mp);

    var np = E('div', 'panel nextp', live);
    els.nextLabel = abs('lab', np);
    els.rows = [0, 1].map(function (i) {
      var row = E('div', 'nrow', np); row.style.top = (46 + i * 104) + 'px';
      var fl = abs('fl', row); E('span', '', fl);
      return { row: row, fl: fl, rt: abs('rt', row), di: abs('di', row), aw: abs('aw', row, 'AWAY') };
    });
    els.none = abs('none', np, 'No other aircraft nearby');

    var msg = els.msg = E('div', 'layer msg', root);
    var rings = abs('rings', msg); E('i', '', rings); E('i', '', rings); E('i', '', rings);
    els.big = abs('big', msg); E('span', '', els.big); els.txt = abs('txt', msg); els.bigclock = abs('bigclock', msg);
    map.svgEl = svg;
  };

  T.clock = function (t) {
    clockStr = t;
    if (!root) return;
    setText(els.clock, t); setText(els.bigclock, t);
  };
  T.show = function () { lastId = null; lastMode = null; };

  function enter(layer) {
    layer.classList.remove('enter'); void layer.offsetWidth; layer.classList.add('enter');
  }

  function label(a) { var d = FB.describe(a); return d.flight || d.callsign || d.typeName || d.typeCode || 'Unknown'; }

  T.render = function (m) {
    var aircraft = m.mode === 'aircraft';
    setText(els.header, m.selected ? 'SELECTED' : 'NEAREST AIRCRAFT');
    setText(els.nextLabel, m.selected ? 'OTHER AIRCRAFT' : 'NEXT CLOSEST');
    els.live.hidden = !aircraft; els.msg.hidden = aircraft;
    els.clock.hidden = !aircraft;                       // message screens show the big clock instead
    setText(els.clock, clockStr); setText(els.bigclock, clockStr);
    if (!aircraft) {
      els.msg.classList.toggle('error', m.mode === 'error');
      fitBox(els.big, m.mode === 'idle' ? 'Skies are quiet' : m.mode === 'starting' ? 'Getting ready…' : 'No signal', 84, 40);
      setText(els.txt, m.message || (m.mode === 'idle' ? 'No aircraft nearby right now' : ''));
      if (lastMode !== m.mode) { enter(els.msg); lastMode = m.mode; lastId = null; }
      return;
    }
    var d = FB.describe(m.closest);
    var isNew = lastId !== d.id || lastMode !== 'aircraft';
    lastMode = 'aircraft'; lastId = d.id;
    if (isNew) enter(els.live);

    fitBox(els.flightbox, d.title, 92, 40);
    var sub = [];
    if (d.airline) sub.push(d.airline);
    if (d.flight && d.callsign && d.callsign.replace(/\s/g, '') !== d.flight.replace(/\s/g, '')) sub.push('callsign ' + d.callsign);
    setText(els.sub, sub.length ? sub.join(' · ') : (d.flight || d.route ? '' : 'Flight details not available'));

    var rt = d.route;
    els.route.hidden = !rt; els.noroute.hidden = !!rt;
    if (rt) {
      setText(els.oCode, rt.o.code); setText(els.dCode, rt.d.code);
      setText(els.oCity, rt.o.city || ''); setText(els.dCity, rt.d.city || '');
      els.route.classList.toggle('tight', rt.o.code.length > 3 || rt.d.code.length > 3);
    }

    FB.silhouette(els.sil, d.category, d.typeCode);
    setText(els.type, FB.upper(d.typeLabel || 'Unknown type'));

    fitBox(els.altVal, d.alt || '—', 36, 22);
    setText(els.altUnit, 'FEET' + (d.vertical === 'climbing' ? ' · CLIMBING' : d.vertical === 'descending' ? ' · DESCENDING' : d.vertical === 'level' ? ' · LEVEL' : ''));
    fitBox(els.spdVal, d.spd || '—', 36, 22);
    setText(els.spdUnit, 'KNOTS');
    fitBox(els.distVal, d.dist === null ? '—' : d.dist + ' mi', 36, 22);
    var dir = FB.fmt.direction(d.compass);
    setText(els.distUnit, dir ? FB.upper(dir) + ' OF HOME' : 'FROM HOME');

    setText(els.mapLab, rt ? 'ROUTE' : 'POSITION');
    setText(els.hdg, d.headingText ? 'HDG ' + FB.upper(d.headingText) : '');
    map.render(d, { w: 416, h: 276, pad: { t: 54, r: 28, b: 30, l: 28 }, icon: 1.45, label: 22 });

    var others = m.others || [];
    els.none.hidden = others.length > 0;
    els.rows.forEach(function (r, i) {
      var o = others[i];
      r.row.hidden = !o;
      if (!o) return;
      var od = FB.describe(o);
      fitBox(r.fl, od.flight || od.callsign || od.typeName || od.typeCode || 'Unknown', 32, 20);
      setText(r.rt, od.route ? od.route.o.code + ' → ' + od.route.d.code : (od.typeLabel || od.airline || ''));
      setText(r.di, od.dist === null ? '' : od.dist + ' mi');
      r.aw.hidden = od.dist === null;
    });
  };
})();
