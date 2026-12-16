/* Everything nearby: every aircraft in range, nearest first (about 10 rows), plus a map/scope of all of them.
   Split-flap shows only the tile list (like its mock-up); the other themes add the map. */
(function () {
  'use strict';
  var FB = window.FB, E = FB.el, V = FB.vx;
  var ROWS = 10;
  var RANGES = [{ v: 10, label: '10' }, { v: 25, label: '25' }, { v: 50, label: '50' }];

  V.define('nearby', { splitflap: 'IN THE AREA', card: 'IN THE AREA', radar: 'IN THE AREA', ace: 'EVERYTHING NEARBY' }, function (sh, theme) {
    var body = sh.body, sf = theme === 'splitflap', last = '';
    var seg = V.segment(body, 'nb-seg', RANGES, FB.getRange(), function (v) { FB.setRange(v); });
    var svg = null, empty = null;

    if (!sf) {
      var mp = E('div', 'nb-map vw-panel', body);
      svg = FB.svg('svg', { viewBox: '0 0 456 456', 'class': 'nb-svg' }, mp);
    }
    var head = V.el(body, 'nb-head');
    var cols = sf
      ? [['FLIGHT', 0], ['FROM', 1], ['TO', 2], ['AIRCRAFT', 3], ['ALTITUDE', 4], ['AWAY', 5]]
      : [['FLIGHT', 0], ['ROUTE', 1], ['ALT', 2], ['AWAY', 3]];
    cols.forEach(function (c) { E('span', 'c' + c[1], head, c[0]); });
    var list = E('div', 'nb-list', body);
    empty = V.el(body, 'nb-empty', 'Skies are quiet');

    function tiles(parent, text, n) {
      var s = FB.upper(text || '').slice(0, n);
      for (var i = 0; i < n; i++) {
        var ch = i < s.length && s[i] !== ' ' ? s[i] : '';
        E('b', ch ? 'tl' : 'tl e', parent, ch);
      }
    }

    function makeRow(d, i) {
      var r = E('div', 'nb-row' + (i === 0 ? ' hi' : ''), list);
      var alt = d.alt === null ? '' : d.alt + ' ft', away = d.dist === null ? '' : d.dist + ' mi' + (d.compass ? ' ' + d.compass : '');
      if (sf) {
        var type = d.typeCode || '';
        [[V.label(d), 8, 'c0'], [d.route ? d.route.o.code : '', 3, 'c1'], [d.route ? d.route.d.code : '', 3, 'c2'], [type, 4, 'c3'],
         [alt.toUpperCase(), 9, 'c4'], [away.toUpperCase(), 9, 'c5']].forEach(function (c) { tiles(E('span', 'tg ' + c[2], r), c[0], c[1]); });
      } else {
        E('span', 'c0', r, V.label(d));
        E('span', 'c1', r, d.route ? V.routeText(d) : (d.typeLabel || ''));
        E('span', 'c2', r, alt);
        var a = E('span', 'c3', r, d.dist === null ? '' : d.dist + ' mi ');
        if (d.compass) E('em', '', a, d.compass);
      }
    }

    return {
      render: function (m) {
        var range = FB.getRange(), items = V.inRange(m, range);
        seg.set(range);
        var shown = items.slice(0, ROWS);
        var n = items.length;
        sh.sub(m.mode === 'aircraft' || n ? n + ' aircraft within ' + range + ' mi' : 'No aircraft within ' + range + ' mi');
        var sig = range + '|' + shown.map(function (d) {
          return [d.id, d.flight, d.callsign, d.typeCode, d.alt, d.dist, d.compass, d.route ? d.route.o.code + d.route.d.code : ''].join(',');
        }).join(';');
        empty.hidden = n > 0;
        if (n === 0 && m.mode !== 'idle' && m.mode !== 'aircraft') { empty.textContent = m.mode === 'error' ? 'No signal' : 'Getting ready'; empty._t = null; }
        else if (n === 0) empty.textContent = 'Skies are quiet';
        if (sig !== last) {
          last = sig;
          list.textContent = '';
          shown.forEach(makeRow);
        }
        if (svg) V.planeMap(svg, { size: 456, range: range, theme: theme, list: items, iconScale: range > 25 ? 0.85 : 1 });
      }
    };
  });
})();
