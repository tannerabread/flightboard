/* Space station: where it is now on a world map, how far from home, and the next passes.
   (The pass takeover itself lives in takeover.js.) */
(function () {
  'use strict';
  var FB = window.FB, E = FB.el, V = FB.vx;
  var MW = 600, MH = 300;

  function when(t, now) {
    var d = new Date(t * 1000), mins = Math.round((t - now) / 60);
    var rel = mins <= 0 ? 'now' : mins < 90 ? 'in ' + mins + ' min' : 'in ' + Math.floor(mins / 60) + ' h ' + (mins % 60 ? (mins % 60) + ' min' : '');
    return { clock: FB.fmt.clock(d), rel: rel.trim() };
  }
  function dir(p) { return p.from === p.to ? 'passes ' + FB.fmt.direction(p.from).toLowerCase() : 'from ' + FB.upper(p.from) + ' to ' + FB.upper(p.to); }
  function visText(p) { return p.visible ? 'You can see it' : 'Too bright or in shadow'; }

  V.define('iss', 'SPACE STATION', function (sh, theme) {
    var body = sh.body, last = null;
    var mp = E('div', 'is-map vw-panel', body), svg = FB.svg('svg', { viewBox: '0 0 ' + MW + ' ' + MH, 'class': 'is-svg' }, mp);
    V.el(mp, 'vw-cap is-cap', 'WHERE IT IS RIGHT NOW', 14, 12);
    var side = E('div', 'is-side vw-panel', body);
    var rows = [['DISTANCE FROM HOME', 'dist'], ['ALTITUDE', 'alt'], ['SPEED', 'spd']].map(function (r, i) {
      V.el(side, 'vw-cap', r[0], 18, 14 + i * 64); return V.el(side, 'is-v', '', 18, 32 + i * 64);
    });
    var nx = E('div', 'is-next vw-panel', body);
    V.el(nx, 'vw-cap', 'NEXT PASS', 18, 14);
    var nwhen = V.cell(nx, 'is-nwhen', '', 18, 32, 360, 46, 40, 20), nrel = V.cell(nx, 'is-nrel', '', 18, 80, 360, 22, 19, 12);
    var nmax = V.cell(nx, 'is-nline', '', 18, 112, 440, 22, 17, 11), ndir = V.cell(nx, 'is-nline', '', 18, 138, 440, 22, 17, 11);
    var nvis = E('div', 'is-vis', nx);
    var list = E('div', 'is-list vw-panel', body);
    V.el(list, 'vw-cap', 'UPCOMING', 18, 14);
    var lrows = [0, 1, 2].map(function (i) { var r = E('div', 'is-lrow', list); r.style.top = (38 + i * 34) + 'px'; return [E('span', 'a', r), E('span', 'b', r), E('span', 'c', r)]; });
    var none = V.el(nx, 'is-none', 'No passes in the next 12 hours', 18, 70);

    function draw(m) {
      var s = m.iss, live = s && s.live, h = [];
      var land = FB.map.worldPath(MW, MH);
      if (land) h.push('<path class="is-land" d="' + land + '"/>');
      for (var la = -60; la <= 60; la += 30) h.push('<line class="is-grat" x1="0" x2="' + MW + '" y1="' + (90 - la) / 180 * MH + '" y2="' + (90 - la) / 180 * MH + '"/>');
      for (var lo = -120; lo <= 120; lo += 60) h.push('<line class="is-grat" y1="0" y2="' + MH + '" x1="' + (lo + 180) / 360 * MW + '" x2="' + (lo + 180) / 360 * MW + '"/>');
      if (live) {
        var pts = (s.track || []).map(function (p) { return [(p[1] + 180) / 360 * MW, (90 - p[0]) / 180 * MH]; }), seg = [], paths = [];
        pts.forEach(function (p, i) { if (i && Math.abs(p[0] - pts[i - 1][0]) > MW / 2) { paths.push(seg); seg = []; } seg.push(p); });
        paths.push(seg);
        paths.forEach(function (sg) { if (sg.length > 1) h.push('<path class="is-track" d="M' + sg.map(function (p) { return V.r1(p[0]) + ' ' + V.r1(p[1]); }).join('L') + '"/>'); });
        var x = (live.lon + 180) / 360 * MW, y = (90 - live.lat) / 180 * MH;
        h.push('<circle class="is-halo" cx="' + V.r1(x) + '" cy="' + V.r1(y) + '" r="16"/><circle class="is-dot" cx="' + V.r1(x) + '" cy="' + V.r1(y) + '" r="6"/>');
        h.push('<text class="is-lab" x="' + V.r1(Math.max(28, Math.min(MW - 28, x))) + '" y="' + V.r1(y > 40 ? y - 22 : y + 34) + '">ISS</text>');
      }
      svg.innerHTML = h.join('');
    }

    var lastModel = null;
    function render(m) {
      lastModel = m;
      var s = m.iss, live = s && s.live;
      var sig = live ? [live.lat, live.lon, (s.passes || []).length && s.passes[0].start, m.now && Math.floor(m.now / 60)].join(',') : 'none';
      if (sig !== last) { last = sig; draw(m); if (!FB.map.worldPath(MW, MH)) FB.map.whenLand(function () { last = null; if (lastModel) render(lastModel); }); }
      sh.sub(!live ? 'Looking for the station…' : live.above_horizon ? 'Above your horizon now' : 'Below your horizon');
      FB.setText(rows[0], live && live.distance_mi !== null ? FB.fmt.int(live.distance_mi) + ' mi' : '—');
      FB.setText(rows[1], live ? FB.fmt.int(live.altitude_mi) + ' mi' : '—');
      FB.setText(rows[2], live && live.speed_mph ? FB.fmt.int(live.speed_mph) + ' mph' : '—');
      var p = s && s.passes && s.passes[0], now = m.now || Math.floor(Date.now() / 1000);
      none.hidden = !!p || !s;
      [nwhen, nrel, nmax, ndir].forEach(function (c) { c.hidden = !p; }); nvis.hidden = !p;
      if (p) {
        var w = when(p.start, now);
        nwhen.setText(p.start <= now ? 'Overhead now' : w.clock); nrel.setText(p.start <= now ? 'until ' + FB.fmt.clock(new Date(p.end * 1000)) : w.rel);
        nmax.setText('Climbs to ' + p.max_elevation + '° above the horizon'); ndir.setText('Appears ' + FB.upper(p.from) + ' · leaves ' + FB.upper(p.to));
        FB.setText(nvis, visText(p)); nvis.className = 'is-vis ' + (p.visible ? 'yes' : 'no');
      }
      var rest = ((s && s.passes) || []).slice(1, 4);
      lrows.forEach(function (r, i) {
        var q = rest[i];
        r[0].parentNode.hidden = !q;
        if (q) { FB.setText(r[0], FB.fmt.clock(new Date(q.start * 1000))); FB.setText(r[1], q.max_elevation + '° · ' + q.from + ' → ' + q.to); FB.setText(r[2], q.visible ? 'visible' : ''); }
      });
    }
    return { render: render, show: function () { last = null; } };
  });
})();
