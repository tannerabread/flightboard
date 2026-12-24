/* Special visitor: the latest rare / notable / military aircraft seen today, with fact tiles.
   Falls back to a friendly "none yet" screen that lists what to watch for. */
(function () {
  'use strict';
  var FB = window.FB, E = FB.el, V = FB.vx;
  var TIER = { rare: 'RARE VISITOR', military: 'MILITARY VISITOR', fun: 'FUN VISITOR' };

  function ago(now, t) {
    var s = Math.max(0, (now || Math.floor(Date.now() / 1000)) - t);
    if (s < 90) return 'just now';
    if (s < 3600) return Math.round(s / 60) + ' min ago';
    var h = Math.floor(s / 3600);
    return h + (h === 1 ? ' hour ago' : ' hours ago');
  }

  V.define('visitor', 'SPECIAL VISITOR', function (sh, theme) {
    var body = sh.body;
    var vis = E('div', 'vs-main', body), none = E('div', 'vs-none', body);
    /* visitor present */
    var badge = V.el(vis, 'vs-badge', '', 24, 82);
    var name = V.cell(vis, 'vs-name', '', 24, 112, 680, 86, 66, 26);
    var seen = V.el(vis, 'vs-seen', '', 26, 204);
    var tally = E('div', 'vs-tally vw-panel', vis);
    V.el(tally, 'vs-cap vw-cap', 'SIGHTINGS TODAY', 18, 14);
    var tcount = V.el(tally, 'vs-tcount', '', 18, 38);
    var tlabel = V.el(tally, 'vs-tlabel', '', 70, 56);
    var art = E('div', 'vs-art vw-panel', vis);
    var capL = V.el(art, 'vs-cap vw-cap', '', 20, 14), capR = V.cell(art, 'vs-cap vs-cr', '', 300, 14, 340, 16, 13, 9);
    var sil = theme === 'radar' ? E('div', 'hero vs-sil', art) : FB.silhouetteSvg(art, 'vs-sil');
    var now = E('div', 'vs-now vw-panel', vis);
    V.el(now, 'vs-cap vw-cap', 'RIGHT NOW', 18, 14);
    var nflight = V.cell(now, 'vs-flight', '', 18, 40, 250, 40, 32, 16);
    var nroute = V.cell(now, 'vs-route', '', 18, 86, 250, 34, 28, 14);
    var ncity = V.cell(now, 'vs-city', '', 18, 122, 250, 18, 14, 9);
    var nalt = V.el(now, 'vs-row', '', 18, 160), naltv = V.el(now, 'vs-rowv', '', null, 160);
    var ndis = V.el(now, 'vs-row', '', 18, 192), ndisv = V.el(now, 'vs-rowv', '', null, 192);
    nalt.textContent = 'ALTITUDE'; ndis.textContent = 'DISTANCE';
    naltv.style.right = ndisv.style.right = '18px';
    var tiles = E('div', 'vs-tiles', vis), tileEls = [];
    for (var i = 0; i < 4; i++) {
      var t = E('div', 'vs-tile vw-panel', tiles);
      tileEls.push({ el: t, k: V.el(t, 'vs-cap vw-cap', '', 16, 14), v: V.el(t, 'vs-tv', '', 16, 38), u: V.el(t, 'vs-tu', '', 16, 82) });
    }
    /* nothing yet */
    var big = V.el(none, 'vs-nbig', 'No special visitors yet today', 0, 150, 1024);
    var nsub = V.el(none, 'vs-nsub', 'Rare and unusual aircraft show up here the moment they fly within range.', 0, 214, 1024);
    V.el(none, 'vs-wcap vw-cap', 'KEEP AN EYE OUT FOR', 0, 258, 1024);
    var chips = E('div', 'vs-chips', none);
    var chipSig = '';

    function dimension(ft) { return FB.fmt.int(Math.round(ft)); }

    return {
      render: function (m) {
        var v = m.visitor, l = v && v.latest;
        vis.hidden = !l; none.hidden = !!l;
        sh.sub(v && v.total ? v.total + (v.total === 1 ? ' sighting today' : ' sightings today') : 'Nothing rare today');
        if (!l) {
          var w = (v && v.watch) || [], sig = w.join('|');
          if (sig !== chipSig) { chipSig = sig; chips.textContent = ''; w.forEach(function (c) { E('span', 'vs-chip', chips, c); }); }
          return;
        }
        FB.setText(badge, (TIER[l.tier] || 'SPECIAL VISITOR'));
        var nm = l.type_name || l.type_code || 'Unknown type';
        if (FB.setText(name.firstChild, nm)) FB.fit(name.firstChild, 66, 26);
        FB.setText(seen, 'Seen ' + ago(m.now, l.seen_at) + (l.type_code ? ' · ' + l.type_code : ''));
        var same = (v.counts || []).filter(function (c) { return c.type_code === l.type_code; })[0];
        FB.setText(tcount, same ? same.count : 1); FB.setText(tlabel, 'of this type · ' + (v.total || 1) + ' in all');
        if (theme !== 'radar') FB.silhouette(sil, l.category || 'other', l.type_code);
        else FB.setHero(sil, { type_code: l.type_code, type_desc: l.type_desc, wtc: l.wtc, emitter: l.emitter, category: l.category, heading_deg: l.heading_deg }, [560, 188], { line: 2 });
        FB.setText(capL, l.category === 'heli' ? 'HELICOPTER' : (l.tier === 'military' ? 'MILITARY' : 'AIRCRAFT'));
        capR.setText(FB.upper(nm));
        var d = FB.describe({ flight: l.flight, callsign: l.flight, airline: l.airline, route: l.route, type_code: l.type_code });
        nflight.setText(l.flight ? (l.airline ? l.flight + ' · ' + FB.upper(l.airline) : l.flight) : 'Callsign unknown');
        nroute.setText(d.route ? d.route.o.code + ' → ' + d.route.d.code : 'Route unknown');
        ncity.setText(d.route && d.route.o.city && d.route.d.city ? d.route.o.city + ' → ' + d.route.d.city : '');
        FB.setText(naltv, l.altitude_ft === null || l.altitude_ft === undefined ? '—' : FB.fmt.alt(l.altitude_ft) + ' ft');
        FB.setText(ndisv, FB.fmt.dist(l.distance_mi) === null ? '—' : FB.fmt.dist(l.distance_mi) + ' mi');
        var f = l.facts || {}, list = [];
        if (FB.num(f.wingspan_ft) !== null) list.push(['WINGSPAN', dimension(f.wingspan_ft), 'FEET']);
        if (FB.num(f.length_ft) !== null) list.push(['LENGTH', dimension(f.length_ft), 'FEET']);
        if (FB.num(f.engines) !== null) list.push(['ENGINES', String(f.engines), 'ON THE WINGS & BODY']);
        if (FB.num(f.first_flight) !== null) list.push(['FIRST FLEW', String(f.first_flight), 'MAIDEN FLIGHT']);
        tiles.hidden = !list.length;
        tiles.setAttribute('data-n', list.length);
        tileEls.forEach(function (t, i) {
          t.el.hidden = i >= list.length;
          if (list[i]) { FB.setText(t.k, list[i][0]); FB.setText(t.v, list[i][1]); FB.setText(t.u, list[i][2] === 'ON THE WINGS & BODY' ? (l.type_code && /^(B|A|C)/.test(l.type_code) ? 'ENGINES FITTED' : 'ENGINES') : list[i][2]); }
        });
      }
    };
  });
})();
