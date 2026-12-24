/* Sky profile: a side-on cross-section. x = east-west offset from home, y = altitude (0-45,000 ft).
   Planes face the way they are traveling; the nearest is highlighted. */
(function () {
  'use strict';
  var FB = window.FB, E = FB.el, V = FB.vx;
  var W = 700, H = 480, PX0 = 84, PX1 = 664, PY0 = 12, PY1 = 438, MAXALT = 45000, MIDALT = 25000;
  var RANGES = [{ v: 10, label: '10' }, { v: 25, label: '25' }, { v: 50, label: '50' }];

  V.define('profile', 'SKY PROFILE', function (sh, theme) {
    var body = sh.body, last = '';
    var seg = V.segment(body, 'pf-seg', RANGES, FB.getRange(), function (v) { FB.setRange(v); });
    var panel = E('div', 'pf-plot vw-panel', body);
    var svg = FB.svg('svg', { viewBox: '0 0 ' + W + ' ' + H, 'class': 'pf-svg' }, panel);
    var boxes = [['HIGHEST', 'hi'], ['LOWEST', 'lo'], ['CLIMBING', 'up'], ['DESCENDING', 'dn']].map(function (b, i) {
      var p = E('div', 'pf-stat vw-panel s-' + b[1], body);
      p.style.top = (84 + i * 108) + 'px';
      V.el(p, 'pf-cap vw-cap', b[0], 14, 14);
      var note = V.el(p, 'pf-note', '', null, 14); note.style.right = '14px';
      var big = V.el(p, 'pf-big', '', 14, 40);
      return { note: note, big: big };
    });

    function X(off, range) { return PX0 + (off / range + 1) / 2 * (PX1 - PX0); }
    /* piecewise linear: 0-25,000 ft gets the lower half of the plot, 25,000-45,000 ft the upper half */
    function Y(alt) {
      var a = Math.max(0, Math.min(MAXALT, alt)), f = a <= MIDALT ? a / MIDALT * 0.5 : 0.5 + (a - MIDALT) / (MAXALT - MIDALT) * 0.5;
      return PY1 - f * (PY1 - PY0);
    }

    function draw(items, range) {
      var h = [];
      if (theme === 'ace') {
        h.push('<rect x="0" y="' + (PY1 - 6) + '" width="' + W + '" height="' + (H - PY1 + 6) + '" fill="#7fb850"/>');
        h.push('<path d="M' + PX0 + ',' + Y(40000) + ' h' + (PX1 - PX0) + '" class="pf-cruise"/>');
      }
      [10000, 20000, 30000, 35000, 40000].forEach(function (a) {
        h.push('<line class="pf-grid" x1="' + PX0 + '" x2="' + PX1 + '" y1="' + V.r1(Y(a)) + '" y2="' + V.r1(Y(a)) + '"/>');
        h.push('<text class="pf-yl" x="' + (PX0 - 8) + '" y="' + V.r1(Y(a) + 4) + '">' + (a / 1000) + ',000 ft</text>');
      });
      [-1, -0.5, 0, 0.5, 1].forEach(function (f) {
        var x = V.r1(X(f * range, range));
        h.push('<line class="pf-grid v" x1="' + x + '" x2="' + x + '" y1="' + PY0 + '" y2="' + PY1 + '"/>');
        var t = f === 0 ? 'HOME' : (Math.abs(f * range) + ' mi ' + (f < 0 ? 'W' : 'E'));
        h.push('<text class="pf-xl' + (f === 0 ? ' home' : '') + '" x="' + x + '" y="' + (PY1 + 24) + '">' + t + '</text>');
      });
      h.push('<line class="pf-ground" x1="' + PX0 + '" x2="' + PX1 + '" y1="' + PY1 + '" y2="' + PY1 + '"/>');
      var hx = V.r1(X(0, range));
      if (theme === 'ace') h.push('<g transform="translate(' + hx + ' ' + PY1 + ')"><path d="M-14,-14 L0,-30 L14,-14 Z" fill="#b32a21" stroke="#1b1b1b" stroke-width="3" stroke-linejoin="round"/><rect x="-10" y="-14" width="20" height="14" fill="#d8362b" stroke="#1b1b1b" stroke-width="3"/><path d="M-3,0 L-3,-7 Q0,-11 3,-7 L3,0 Z" fill="#1b1b1b"/></g>');
      else h.push('<path class="pf-house" d="M' + (hx - 9) + ',' + PY1 + ' L' + (hx - 9) + ',' + (PY1 - 10) + ' L' + hx + ',' + (PY1 - 19) + ' L' + (hx + 9) + ',' + (PY1 - 10) + ' L' + (hx + 9) + ',' + PY1 + '"/>');
      var planes = [], texts = [], placed = [], pts = [];
      items.forEach(function (d) {
        if (d.bearing === null || d.distance === null || FB.num(d.raw.altitude_ft) === null) { pts.push(null); return; }
        var off = d.distance * Math.sin(d.bearing * Math.PI / 180);
        pts.push({ x: X(off, range), y: Y(d.raw.altitude_ft) });
      });
      /* plane bodies are obstacles for other planes' labels too */
      var bodies = pts.map(function (p) { return p && { x0: p.x - 26, y0: p.y - 17, w: 52, h: 28 }; });
      items.forEach(function (d, i) {
        if (!pts[i]) return;
        var alt = d.raw.altitude_ft, x = pts[i].x, y = pts[i].y, left = d.headingDeg !== null && Math.sin(d.headingDeg * Math.PI / 180) < 0;
        var near = i === 0, s = near ? 1.25 : 1;
        /* the tar1090 top-down shape turned to face east (90) or west (270) along the direction of travel */
        var g = '<g transform="translate(' + V.r1(x) + ' ' + V.r1(y) + ')">' + (near ? '<circle class="pf-halo" r="25"/>' : '') +
          '<g class="pf-plane' + (near ? ' hi' : '') + '" transform="rotate(' + (left ? 270 : 90) + ')">' + FB.planeMarkup(d.raw, (near ? 1.9 : 1.55), { line: 1.2 }) + '</g></g>';
        g = V.flightGroup(d, g, x, y);
        near ? planes.push(g) : planes.unshift(g);
        var arrow = d.vertical === 'climbing' ? ' ↑' : d.vertical === 'descending' ? ' ↓' : '';
        var name = FB.upper(V.label(d)), at = FB.fmt.alt(alt) + ' ft' + arrow;
        var w = Math.max(name.length * 7.6, at.length * 6.8) + 4, chosen = null;
        [y - (near ? 38 : 28), y + 34].forEach(function (ty) {   // above the plane, else below it
          if (chosen) return;
          var box = { x0: x - w / 2, y0: ty - 12, w: w, h: 30 };
          var clash = box.x0 < PX0 - 4 || box.x0 + w > W || box.y0 < 0 || box.y0 + 30 > PY1 + 4;
          for (var j = 0; j < placed.length && !clash; j++) clash = V.overlap(box, placed[j]);
          for (var k = 0; k < bodies.length && !clash; k++) if (k !== i && bodies[k]) clash = V.overlap(box, bodies[k]);
          if (!clash) chosen = ty;
        });
        if (chosen === null && near) chosen = y - 38;
        if (chosen !== null) {
          placed.push({ x0: x - w / 2, y0: chosen - 12, w: w, h: 30 });
          texts.push(V.flightGroup(d, '<text class="pf-lbl' + (near ? ' hi' : '') + '" x="' + V.r1(x) + '" y="' + V.r1(chosen) + '">' + V.esc(name) + '</text>' +
            '<text class="pf-alt' + (near ? ' hi' : '') + '" x="' + V.r1(x) + '" y="' + V.r1(chosen + 14) + '">' + V.esc(at) + '</text>'));
        }
      });
      svg.innerHTML = h.join('') + planes.join('') + texts.join('');
    }

    function names(note, list) {
      note.textContent = '';
      list.slice(0, 2).forEach(function (d, i) {
        if (i) note.appendChild(document.createTextNode(' · '));
        V.flightTarget(E('span', '', note, FB.upper(V.label(d))), d);
      });
    }

    return {
      render: function (m) {
        var range = FB.getRange(), items = V.inRange(m, range), n = items.length;
        seg.set(range);
        sh.sub(n + ' aircraft within ' + range + ' mi');
        var known = items.filter(function (d) { return FB.num(d.raw.altitude_ft) !== null; });
        var byAlt = known.slice().sort(function (a, b) { return b.raw.altitude_ft - a.raw.altitude_ft; });
        var up = items.filter(function (d) { return d.vertical === 'climbing'; }), dn = items.filter(function (d) { return d.vertical === 'descending'; });
        var hi = byAlt[0], lo = byAlt[byAlt.length - 1];
        function alt(d) { return d ? FB.fmt.alt(d.raw.altitude_ft) + ' ft' : '—'; }
        V.flightTarget(boxes[0].big.parentNode, hi);
        V.flightTarget(boxes[1].big.parentNode, lo);
        FB.setText(boxes[0].big, alt(hi)); FB.setText(boxes[0].note, hi ? FB.upper(V.label(hi)) : '');
        FB.setText(boxes[1].big, alt(lo)); FB.setText(boxes[1].note, lo ? FB.upper(V.label(lo)) : '');
        FB.setText(boxes[2].big, up.length + ' ↑'); names(boxes[2].note, up);
        FB.setText(boxes[3].big, dn.length + ' ↓'); names(boxes[3].note, dn);
        var sig = range + '|' + items.map(function (d) { return [d.id, d.raw.altitude_ft, d.distance, d.bearing, d.headingDeg, d.vertical, d.flight, d.callsign].join(','); }).join(';');
        if (sig !== last) { last = sig; draw(items, range); }
      }
    };
  });
})();
