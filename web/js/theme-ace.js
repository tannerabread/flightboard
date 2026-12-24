/* Flying Ace theme: comic-strip panel with a beagle on a doghouse, paper cards for the details
   (see docs/mockups/flightboard-4-ace.svg). */
(function () {
  'use strict';
  var FB = window.FB, E = FB.el, setText = FB.setText;
  var T = FB.themes.ace = {};
  var root, els = {}, clockStr = '', lastId = null, lastMode = null;

  var CLOUD1 = '<circle cx="362" cy="152" r="22"/><circle cx="394" cy="136" r="30"/><circle cx="430" cy="152" r="23"/>' +
    '<rect x="362" y="150" width="68" height="25" rx="12"/>';
  var CLOUD2 = '<circle cx="414" cy="374" r="14"/><circle cx="436" cy="362" r="20"/><circle cx="458" cy="375" r="13"/>' +
    '<rect x="414" y="374" width="44" height="14" rx="7"/>';

  /* The big scene SVG is static (sky, grass, doghouse) so it never repaints. Things that move (two clouds,
     Ace's scarf) are their own small elements, so an animation frame only repaints a small box.
     viewBoxes use the mock-up's panel coordinates (panel x 24..490, y 88..548). */
  var SCENE =
    '<rect x="24" y="88" width="466" height="460" fill="#9fd3ea"/>' +
    '<path d="M24,500 Q60,486 100,496 T180,494 T270,498 T360,490 T440,498 L490,494 L490,548 L24,548 Z" fill="#7fb850" stroke="#1b1b1b" stroke-width="4" stroke-linejoin="round"/>' +
    '<g stroke="#1b1b1b" stroke-width="3" stroke-linecap="round" fill="none">' +
    '<path d="M270,520 l4,-10 l4,10"/><path d="M360,528 l4,-10 l4,10"/><path d="M440,516 l4,-10 l4,10"/><path d="M230,536 l4,-10 l4,10"/></g>' +
    /* doghouse */
    '<rect x="64" y="442" width="116" height="58" fill="#d8362b" stroke="#1b1b1b" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M100,500 L100,474 Q122,456 144,474 L144,500 Z" fill="#1b1b1b" stroke="#1b1b1b" stroke-width="3" stroke-linejoin="round"/>' +
    '<g stroke="#1b1b1b" stroke-width="2.5" stroke-linecap="round"><line x1="82" y1="446" x2="82" y2="498"/><line x1="162" y1="446" x2="162" y2="498"/></g>' +
    '<path d="M46,448 L122,390 L198,448 Z" fill="#b32a21" stroke="#1b1b1b" stroke-width="4" stroke-linejoin="round"/>';

  var CLOUD1_SVG =
    '<g fill="#1b1b1b" stroke="#1b1b1b" stroke-width="7" stroke-linejoin="round">' + CLOUD1 + '</g><g fill="#fffdf5">' + CLOUD1 + '</g>';
  var CLOUD2_SVG =
    '<g fill="#1b1b1b" stroke="#1b1b1b" stroke-width="7" stroke-linejoin="round">' + CLOUD2 + '</g><g fill="#fffdf5">' + CLOUD2 + '</g>';

  var ACE_SVG =
    '<g transform="translate(122,392) scale(1.05)"><g stroke="#1b1b1b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' +
    '<path class="scarf" d="M-6,-45 C-22,-54 -32,-40 -52,-50 L-56,-35 C-38,-25 -24,-37 -8,-33 Z" fill="#d8362b"/>' +
    '<path d="M-14,-12 C-27,-13 -30,-25 -25,-35" fill="none" stroke-width="7"/>' +
    '<path d="M-14,-12 C-27,-13 -30,-25 -25,-35" fill="none" stroke="#fffdf5" stroke-width="2.5"/>' +
    '<path d="M-17,-5 C-22,-26 -13,-45 2,-45 C17,-45 21,-26 18,-5 Z" fill="#fffdf5"/>' +
    '<path d="M-19,-11 C-20.5,-19 -18,-26 -13.5,-29 C-11,-23 -12,-15 -15.5,-8 Z" fill="#1b1b1b" stroke="none"/>' +
    '<ellipse cx="7" cy="-4" rx="14" ry="5.5" fill="#fffdf5"/>' +
    '<path d="M9,-31 C15,-25 15,-15 11,-10" fill="none" stroke-width="2.5"/>' +
    '<path d="M-11,-47 C-3,-41 10,-41 17,-47 L15,-38 C8,-34 -4,-34 -11,-38 Z" fill="#d8362b"/>' +
    '<g transform="rotate(-18 2 -58)">' +
    '<ellipse cx="2" cy="-60" rx="17" ry="16" fill="#fffdf5"/><ellipse cx="24" cy="-56" rx="18" ry="12" fill="#fffdf5"/>' +
    '<ellipse cx="11" cy="-58" rx="12" ry="10" fill="#fffdf5" stroke="none"/>' +
    '<circle cx="40" cy="-60" r="5" fill="#1b1b1b" stroke="none"/>' +
    '<path d="M22,-47.5 C27,-45.5 32,-46.5 35,-49.5" fill="none" stroke-width="2.2"/>' +
    '<ellipse cx="11" cy="-64" rx="2" ry="3.2" fill="#1b1b1b" stroke="none"/>' +
    '<path d="M-10,-63 C-18,-59 -19,-48 -14,-43 C-8,-41 -4,-47 -4,-57 Z" fill="#1b1b1b"/>' +
    '<path d="M-15,-63 C-16,-81 12,-85 19,-69 C8,-73 -4,-71 -15,-63 Z" fill="#7b4a28"/>' +
    '<circle cx="1" cy="-78" r="5.5" fill="#9fd3ea" stroke-width="2.5"/><circle cx="13" cy="-75" r="5.5" fill="#9fd3ea" stroke-width="2.5"/>' +
    '</g></g></g>';

  var HEADER =
    '<defs><pattern id="ace-zig" x="0" y="0" width="32" height="20" patternUnits="userSpaceOnUse">' +
    '<path d="M-2,16 L16,4 L34,16" fill="none" stroke="#1b1b1b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></pattern></defs>' +
    '<rect width="1024" height="70" fill="#f6c531"/><rect x="0" y="46" width="1024" height="20" fill="url(#ace-zig)"/>' +
    '<line x1="0" y1="68" x2="1024" y2="68" stroke="#1b1b1b" stroke-width="4"/>';

  T.init = function (r) {
    root = r; root.classList.add('th-ace');
    FB.svg('svg', { 'class': 'band', viewBox: '0 0 1024 70', width: 1024, height: 70 }, root).innerHTML = HEADER;
    E('div', 'title', root, 'FLYING ACE PATROL');
    els.clock = E('div', 'clock', root, '');

    var panel = E('div', 'panel', root);
    var scene = FB.svg('svg', { 'class': 'scene', viewBox: '24 88 466 460', width: 466, height: 460 }, panel);
    scene.innerHTML = SCENE;
    /* each moving bit is its own small svg; CSS places it in the panel */
    FB.svg('svg', { 'class': 'cloud c1', viewBox: '336 102 124 80', width: 124, height: 80 }, panel).innerHTML = CLOUD1_SVG;
    FB.svg('svg', { 'class': 'cloud c2', viewBox: '396 338 80 58', width: 80, height: 58 }, panel).innerHTML = CLOUD2_SVG;
    FB.svg('svg', { 'class': 'ace', viewBox: '52 296 134 104', width: 134, height: 104 }, panel).innerHTML = ACE_SVG;
    /* the plane and its speed lines; the whole flyer moves as one */
    var flyer = els.flyer = E('div', 'flyer', panel);
    var lines = FB.svg('svg', { 'class': 'speed', viewBox: '24 88 466 460', width: 466, height: 460 }, flyer);
    lines.innerHTML = '<g stroke="#fffdf5" stroke-width="4" stroke-linecap="round"><line x1="40" y1="228" x2="78" y2="236"/><line x1="46" y1="262" x2="92" y2="272"/></g>';
    els.sil = FB.silhouetteSvg(E('div', 'plane', flyer), '');
    els.caption = E('div', 'caption', panel, 'OVERHEAD NOW');
    var bub = E('div', 'bubble', panel);
    E('div', 'tail', bub);
    var bt = E('div', 'btext', bub); els.bubble = E('span', '', bt, '');

    /* live cards */
    var live = els.live = E('div', 'live', root);
    var fl = card('card flight', live); els.flight = fitBox(fl);
    els.airlineCard = card('card airline', live); els.airline = fitBox(els.airlineCard);
    els.tag = E('div', 'tag', live);
    var rc = els.routeCard = card('card route', live);
    var rt = els.rt = E('div', 'rt', rc);
    els.oCode = E('div', 'code o', rt); els.dCode = E('div', 'code d', rt);
    var ar = FB.svg('svg', { 'class': 'arrow', viewBox: '0 0 80 32' }, rt);
    FB.svg('path', { d: 'M2,16 H72 M56,2 L76,16 L56,30', fill: 'none', stroke: '#d8362b', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, ar);
    els.oCity = fitBox(E('div', 'city o', rt)); els.dCity = fitBox(E('div', 'city d', rt));
    var nr = els.noRoute = E('div', 'noroute', rc);
    E('b', '', nr, 'ROUTE UNKNOWN'); E('span', '', nr, 'NOT EVERY FLIGHT SAYS WHERE IT IS GOING');
    [['alt', 'stat alt', 'ALTITUDE', 'FT'], ['spd', 'stat spd', 'SPEED', 'MPH'], ['dist', 'stat dist', 'DISTANCE', 'MI AWAY']].forEach(function (s) {
      var c = card(s[1], live);
      E('div', 'lab', c, s[2]); els[s[0]] = fitBox(c); els[s[0] + 'Unit'] = E('div', 'unit', c, s[3]);
    });

    /* message card (idle / starting / error) */
    var msg = els.msg = E('div', 'card msgcard', root);
    els.head = fitBox(E('div', 'head', msg));
    els.txt = E('div', 'txt', msg);
    els.bigclock = E('div', 'bigclock', msg);
  };

  function card(cls, parent) { return E('div', cls, parent); }
  /* a block holding one inline-block span that FB.fit can shrink; returns the holder */
  function fitBox(box) {
    var h = box.classList.contains('fit') ? box : E('div', 'fit', box);
    E('span', '', h);
    return h;
  }
  /* bubble text: biggest size (18 down to 10 px) at which it fits the bubble, wrapping to two lines if needed */
  function fitBubble() {
    var span = els.bubble, box = span.parentNode, size = 18;
    span.style.fontSize = size + 'px';
    if (box.clientHeight <= 0) return;
    while (size > 10 && (span.offsetHeight > box.clientHeight || span.offsetWidth > box.clientWidth)) {
      size -= 0.5; span.style.fontSize = size + 'px';
    }
  }
  function fitText(h, text, max, min) {
    var span = h.firstChild;
    if (setText(span, text)) FB.fit(span, max, min);
  }

  T.clock = function (t) {
    clockStr = t;
    if (root) setText(els.clock, t);
  };
  T.show = function () { lastId = null; lastMode = null; };

  /* restart the one-shot fly-in (transform/opacity only; CSS turns it off for reduced motion) */
  function flyIn() {
    var f = els.flyer;
    f.classList.remove('fly'); void f.offsetWidth; f.classList.add('fly');
  }

  var MSG = {
    idle: { cap: 'ALL CLEAR', bub: 'NOTHING UP THERE\u2026', head: 'SKIES ARE QUIET', txt: 'No aircraft nearby right now' },
    starting: { cap: 'STAND BY', bub: 'WARMING UP\u2026', head: 'GETTING READY', txt: '' },
    error: { cap: 'NO SIGNAL', bub: 'LOST THE SIGNAL!', head: 'NO SIGNAL', txt: '' }
  };

  T.render = function (m) {
    var aircraft = m.mode === 'aircraft';
    setText(els.clock, clockStr); setText(els.bigclock, clockStr);
    els.live.hidden = !aircraft; els.msg.hidden = aircraft; els.flyer.hidden = !aircraft;
    els.clock.hidden = !aircraft;                       // message screens show the big clock instead
    if (!aircraft) {
      var k = MSG[m.mode] || MSG.error;
      els.msg.classList.toggle('error', m.mode === 'error');
      setText(els.caption, k.cap);
      if (setText(els.bubble, k.bub)) fitBubble();
      fitText(els.head, k.head, 64, 30);
      setText(els.txt, m.message || k.txt);
      lastMode = m.mode; lastId = null;
      return;
    }
    var d = FB.describe(m.closest);
    setText(els.caption, m.selected ? 'SELECTED' : 'OVERHEAD NOW');
    if (lastMode !== 'aircraft' || lastId !== d.id) flyIn();
    lastMode = 'aircraft'; lastId = d.id;

    fitText(els.flight, FB.upper(d.title), 80, 20);
    var al = d.airline ? FB.upper(d.airline) : null;
    els.airlineCard.hidden = !al;
    if (al) {
      els.airlineCard.classList.toggle('wide', al.length > 9);
      fitText(els.airline, al, 32, 11);
    }
    var v = d.vertical;
    var tag = v === 'climbing' ? 'CLIMBING \u2191' : v === 'descending' ? 'DESCENDING \u2193' : v === 'level' ? 'LEVEL \u2192' : null;
    els.tag.hidden = !tag;
    if (tag) setText(els.tag, tag);

    var rt = d.route;
    els.rt.hidden = !rt; els.noRoute.hidden = !!rt;
    if (rt) {
      els.routeCard.classList.toggle('tight', rt.o.code.length > 3 || rt.d.code.length > 3);
      setText(els.oCode, FB.upper(rt.o.code)); setText(els.dCode, FB.upper(rt.d.code));
      fitText(els.oCity, FB.upper(rt.o.city || ''), 18, 9);
      fitText(els.dCity, FB.upper(rt.d.city || ''), 18, 9);
    }

    fitText(els.alt, d.alt || '\u2014', 40, 22);
    fitText(els.spd, FB.fmt.mph(d.raw.speed_kt) || '\u2014', 40, 22);
    fitText(els.dist, d.distance === null ? '\u2014' : d.distance.toFixed(1), 40, 22);
    setText(els.distUnit, d.compass ? 'MI ' + d.compass : 'MI AWAY');   // which way to look, like the other themes

    FB.silhouette(els.sil, d.category, d.typeCode);
    var tn = d.typeName ? FB.upper(d.typeName) + '!' : 'LOOK! A PLANE!';
    if (setText(els.bubble, tn)) fitBubble();
  };
})();
