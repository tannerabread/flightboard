/* Flying Ace theme: comic-strip panel with a beagle on a doghouse, paper cards for the details
   (see docs/mockups/flightboard-4-ace.svg). */
(function () {
  'use strict';
  var FB = window.FB, E = FB.el, setText = FB.setText;
  var T = FB.themes.ace = {};
  var root, els = {}, clockStr = '';

  var CLOUD1 = '<circle cx="362" cy="152" r="22"/><circle cx="394" cy="136" r="30"/><circle cx="430" cy="152" r="23"/>' +
    '<rect x="362" y="150" width="68" height="25" rx="12"/>';
  var CLOUD2 = '<circle cx="414" cy="374" r="14"/><circle cx="436" cy="362" r="20"/><circle cx="458" cy="375" r="13"/>' +
    '<rect x="414" y="374" width="44" height="14" rx="7"/>';

  /* Everything in the panel that never changes: sky, clouds, grass, doghouse, Ace the beagle.
     viewBox matches the mock-up's panel (x 24..490, y 88..548). */
  var SCENE =
    '<rect x="24" y="88" width="466" height="460" fill="#9fd3ea"/>' +
    '<g class="cloud c1"><g fill="#1b1b1b" stroke="#1b1b1b" stroke-width="7" stroke-linejoin="round">' + CLOUD1 + '</g><g fill="#fffdf5">' + CLOUD1 + '</g></g>' +
    '<g class="cloud c2"><g fill="#1b1b1b" stroke="#1b1b1b" stroke-width="7" stroke-linejoin="round">' + CLOUD2 + '</g><g fill="#fffdf5">' + CLOUD2 + '</g></g>' +
    '<path d="M24,500 Q60,486 100,496 T180,494 T270,498 T360,490 T440,498 L490,494 L490,548 L24,548 Z" fill="#7fb850" stroke="#1b1b1b" stroke-width="4" stroke-linejoin="round"/>' +
    '<g stroke="#1b1b1b" stroke-width="3" stroke-linecap="round" fill="none">' +
    '<path d="M270,520 l4,-10 l4,10"/><path d="M360,528 l4,-10 l4,10"/><path d="M440,516 l4,-10 l4,10"/><path d="M230,536 l4,-10 l4,10"/></g>' +
    /* doghouse */
    '<rect x="64" y="442" width="116" height="58" fill="#d8362b" stroke="#1b1b1b" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M100,500 L100,474 Q122,456 144,474 L144,500 Z" fill="#1b1b1b" stroke="#1b1b1b" stroke-width="3" stroke-linejoin="round"/>' +
    '<g stroke="#1b1b1b" stroke-width="2.5" stroke-linecap="round"><line x1="82" y1="446" x2="82" y2="498"/><line x1="162" y1="446" x2="162" y2="498"/></g>' +
    '<path d="M46,448 L122,390 L198,448 Z" fill="#b32a21" stroke="#1b1b1b" stroke-width="4" stroke-linejoin="round"/>' +
    /* Ace */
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
    els.caption = E('div', 'caption', panel, 'OVERHEAD NOW');
    var bub = E('div', 'bubble', panel);
    E('div', 'tail', bub);
    var bt = E('div', 'btext', bub); els.bubble = E('span', '', bt, 'AIRBUS A321!');
  };

  T.clock = function (t) {
    clockStr = t;
    if (root) setText(els.clock, t);
  };
  T.show = function () {};
  T.render = function () { setText(els.clock, clockStr); };
})();
