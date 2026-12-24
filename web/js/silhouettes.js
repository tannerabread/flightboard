/* Hand-drawn aircraft silhouettes.
   Side views (nose to the right) share one 398x120 viewBox so they swap freely;
   top-view icons (nose along +x, ~26 units across) are used on maps and the radar.
   Colors come from CSS variables (see css/silhouette.css) so each theme tints them. */
(function () {
  'use strict';
  var FB = window.FB = window.FB || {};

  function P(cls, d, extra) { return '<path class="p ' + cls + '" d="' + d + '"' + (extra || '') + '/>'; }
  function L(cls, x1, y1, x2, y2, extra) {
    return '<line class="' + cls + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"' + (extra || '') + '/>';
  }
  var WIN = ' stroke-width="5" stroke-dasharray="5 4.5"';

  var SIDE = {
    /* Boeing 737 style (taken from the approved mock-ups) */
    narrow:
      P('s-stab', 'M72,58 L30,66 L50,70 L104,64 Z') +
      P('s-fin', 'M50,42 L20,2 L42,2 L98,42 Z') +
      P('s-fin2', 'M28,8 L38,8 L74,38 L62,38 Z') +
      P('s-body', 'M18,38 L70,42 L340,42 C372,42 392,52 397,63 C392,74 372,78 340,78 L110,78 C70,78 40,56 18,38 Z') +
      P('s-wing', 'M178,70 L258,70 L208,106 L184,106 Z') +
      P('s-wing', 'M186,106 L200,106 L192,94 Z') +
      '<rect class="p s-pylon" x="246" y="75" width="26" height="8"/>' +
      '<rect class="p s-eng" x="236" y="80" width="54" height="22" rx="11"/>' +
      '<ellipse class="s-dark" cx="287" cy="91" rx="3.5" ry="9"/>' +
      L('s-win', 96, 52, 324, 52, WIN) +
      P('s-dark', 'M350,47 L364,47 L376,53 L350,53 Z') +
      L('s-acc', 116, 67, 340, 67, ' stroke-width="3"'),

    /* Jumbo / wide-body: upper-deck hump, taller body, big fin, two engines visible */
    wide:
      P('s-stab', 'M96,60 L40,70 L62,76 L128,68 Z') +
      P('s-fin', 'M64,46 L28,0 L56,0 L122,46 Z') +
      P('s-fin2', 'M38,6 L50,6 L86,42 L72,42 Z') +
      P('s-body', 'M14,36 L64,46 L108,46 C112,35 126,30 146,30 L196,30 C216,30 228,38 238,44 L346,44 C380,44 398,56 402,66 C398,78 380,88 346,88 L124,88 C72,88 40,62 14,36 Z') +
      P('s-wing', 'M168,74 L304,74 L222,112 L186,112 Z') +
      P('s-wing', 'M188,112 L206,112 L196,98 Z') +
      '<rect class="p s-pylon" x="262" y="80" width="26" height="8"/>' +
      '<rect class="p s-eng" x="250" y="86" width="58" height="22" rx="11"/>' +
      '<ellipse class="s-dark" cx="305" cy="97" rx="3.5" ry="9"/>' +
      '<rect class="p s-pylon" x="204" y="84" width="20" height="8"/>' +
      '<rect class="p s-eng" x="194" y="90" width="48" height="18" rx="9"/>' +
      L('s-win', 120, 54, 334, 54, WIN) +
      L('s-win', 150, 39, 206, 39, ' stroke-width="4" stroke-dasharray="5 4.5"') +
      P('s-dark', 'M360,51 L376,51 L388,58 L360,58 Z') +
      L('s-acc', 120, 72, 340, 72, ' stroke-width="3"'),

    /* Regional jet: rear-mounted engines, T-tail, small wing */
    regional:
      P('s-fin', 'M70,52 L44,12 L66,12 L108,52 Z') +
      P('s-stab', 'M28,8 L92,8 L96,13 L30,13 Z') +
      P('s-body', 'M26,46 L68,50 L326,50 C356,50 376,58 382,68 C376,78 356,84 326,84 L108,84 C78,84 50,68 26,46 Z') +
      P('s-wing', 'M196,76 L274,76 L232,106 L212,106 Z') +
      P('s-wing', 'M214,106 L226,106 L220,95 Z') +
      '<rect class="p s-pylon" x="124" y="50" width="22" height="7"/>' +
      '<rect class="p s-eng" x="108" y="54" width="68" height="19" rx="9.5"/>' +
      '<ellipse class="s-dark" cx="172" cy="63.5" rx="3" ry="7.5"/>' +
      L('s-win', 96, 60, 312, 60, ' stroke-width="4.5" stroke-dasharray="5 4.5"') +
      P('s-dark', 'M338,56 L352,56 L364,63 L338,63 Z') +
      L('s-acc', 110, 74, 330, 74, ' stroke-width="2.5"'),

    /* Turboprop: high wing, wing-mounted engine and propeller, T-tail */
    turboprop:
      P('s-fin', 'M64,50 L44,10 L66,10 L104,50 Z') +
      P('s-stab', 'M32,6 L90,6 L94,11 L34,11 Z') +
      P('s-body', 'M22,46 L66,50 L326,50 C352,50 370,58 376,67 C370,77 352,84 326,84 L108,84 C70,84 42,66 22,46 Z') +
      L('s-win', 96, 60, 318, 60, ' stroke-width="4.5" stroke-dasharray="5 4.5"') +
      P('s-dark', 'M336,55 L350,55 L362,62 L336,62 Z') +
      P('s-wing', 'M168,50 L270,50 L238,82 L190,82 Z') +
      '<rect class="p s-eng" x="214" y="58" width="58" height="20" rx="10"/>' +
      '<path class="s-dark" d="M272,64 L284,68 L272,72 Z"/>' +
      '<ellipse class="s-prop" cx="288" cy="68" rx="3.5" ry="26"/>' +
      L('s-acc', 110, 72, 330, 72, ' stroke-width="2.5"') +
      '<circle class="s-dark" cx="296" cy="96" r="0"/>',

    /* Business jet: slim body, rear engines, T-tail, pointed nose, winglet */
    bizjet:
      P('s-fin', 'M66,54 L40,6 L62,6 L106,54 Z') +
      P('s-stab', 'M26,3 L84,3 L88,8 L28,8 Z') +
      P('s-body', 'M24,52 L70,54 L324,54 C356,54 380,62 394,70 C380,77 356,82 324,82 L116,82 C78,82 48,70 24,52 Z') +
      P('s-wing', 'M204,74 L274,74 L238,102 L220,102 Z') +
      P('s-wing', 'M222,102 L234,102 L229,88 Z') +
      '<rect class="p s-pylon" x="124" y="52" width="20" height="7"/>' +
      '<rect class="p s-eng" x="106" y="56" width="62" height="17" rx="8.5"/>' +
      '<ellipse class="s-dark" cx="164" cy="64.5" rx="3" ry="6.5"/>' +
      L('s-win', 186, 62, 326, 62, ' stroke-width="4.5" stroke-dasharray="7 7"') +
      P('s-dark', 'M338,58 L356,58 L372,65 L338,65 Z') +
      L('s-acc', 112, 73, 330, 73, ' stroke-width="2.5"'),

    /* Single-engine light plane: high wing with strut, propeller, fixed gear */
    light:
      P('s-fin', 'M44,58 L28,22 L48,22 L90,57 Z') +
      P('s-stab', 'M30,58 L80,57 L74,66 L38,66 Z') +
      P('s-body', 'M30,58 L150,56 L164,40 L236,38 L264,52 L318,54 C330,54 334,62 332,70 C330,80 322,86 314,86 L260,86 L150,77 L30,64 Z') +
      '<path class="s-dark" d="M174,44 L228,44 L236,56 L168,56 Z"/>' +
      L('s-strut', 206, 78, 188, 36, ' stroke-width="3"') +
      P('s-wing', 'M150,32 L270,32 L268,38 L152,38 Z') +
      '<path class="s-dark" d="M330,62 L344,70 L330,78 Z"/>' +
      '<ellipse class="s-prop" cx="338" cy="70" rx="3" ry="30"/>' +
      L('s-strut', 210, 80, 214, 98, ' stroke-width="3"') +
      '<circle class="p s-wheel" cx="214" cy="102" r="7"/>' +
      L('s-strut', 300, 84, 302, 96, ' stroke-width="3"') +
      '<circle class="p s-wheel" cx="302" cy="102" r="6"/>' +
      L('s-acc', 40, 61, 300, 71, ' stroke-width="2.5"'),

    /* Helicopter: bubble cockpit, tail boom, rotors, skids */
    heli:
      '<ellipse class="s-prop" cx="206" cy="20" rx="176" ry="3.5"/>' +
      '<rect class="p s-eng" x="200" y="20" width="8" height="12"/>' +
      '<ellipse class="s-prop" cx="34" cy="38" rx="3" ry="16"/>' +
      P('s-fin', 'M52,46 L34,22 L50,22 L70,48 Z') +
      P('s-body', 'M126,58 L36,46 L30,52 L128,70 Z') +
      '<path class="p s-body" d="M118,58 C118,42 148,32 188,32 L248,32 C290,32 314,48 318,64 C320,79 304,86 272,86 L152,86 C128,86 118,76 118,58 Z"/>' +
      '<rect class="p s-eng" x="168" y="25" width="64" height="10" rx="5"/>' +
      '<path class="s-dark" d="M262,40 C292,40 308,52 311,66 L262,66 Z"/>' +
      L('s-acc', 134, 74, 296, 74, ' stroke-width="2.5"') +
      '<path class="s-skid" d="M130,106 L300,106 C312,106 318,100 316,94" fill="none" stroke-width="4" stroke-linecap="round"/>' +
      L('s-skid', 176, 86, 172, 106, ' stroke-width="4"') +
      L('s-skid', 262, 86, 266, 106, ' stroke-width="4"'),

    /* Anything else: a small fast jet */
    other:
      P('s-fin', 'M64,58 L40,16 L66,16 L110,56 Z') +
      P('s-body', 'M16,60 L110,52 L250,50 L330,54 C366,58 394,66 402,69 C394,72 366,78 330,80 L250,82 L110,80 L16,74 Z') +
      '<path class="s-glass" d="M264,51 C278,37 308,39 324,54 Z"/>' +
      P('s-wing', 'M190,72 L308,72 L214,106 L184,106 Z') +
      P('s-stab', 'M60,70 L22,80 L40,83 L96,76 Z') +
      '<path class="s-dark" d="M10,61 L22,60 L22,74 L10,73 Z"/>' +
      L('s-acc', 110, 66, 320, 66, ' stroke-width="2.5"')
  };

  /* Top-view icons, nose pointing along +x. */
  var TOP = {
    jet: 'M12,0 C12,-1.6 10.5,-2.2 9,-2.2 L1.5,-2.4 L-5,-11 L-8.5,-11 L-5,-2.4 L-9.5,-2.2 L-11,-5 L-13.5,-5 L-12.5,0 L-13.5,5 L-11,5 L-9.5,2.2 L-5,2.4 L-8.5,11 L-5,11 L1.5,2.4 L9,2.2 C10.5,2.2 12,1.6 12,0 Z',
    prop: 'M11,0 C11,-1.4 9.6,-2 8,-2 L3,-2.2 L2,-10.5 L-1,-10.5 L-1.5,-2.2 L-8,-1.8 L-9,-4.8 L-11.5,-4.8 L-11,0 L-11.5,4.8 L-9,4.8 L-8,1.8 L-1.5,2.2 L-1,10.5 L2,10.5 L3,2.2 L8,2 C9.6,2 11,1.4 11,0 Z',
    heli: 'M9,0 C9,-3 5,-4 2,-4 L-4,-1.4 L-12,-1 L-12,1 L-4,1.4 L2,4 C5,4 9,3 9,0 Z M0.6,-11 L2.6,-11 L2.6,11 L0.6,11 Z M-13.4,-3.4 L-11.6,-3.4 L-11.6,3.4 L-13.4,3.4 Z'
  };
  var TOP_FOR = { narrow: 'jet', wide: 'jet', regional: 'jet', bizjet: 'jet', other: 'jet', turboprop: 'prop', light: 'prop', heli: 'heli' };

  FB.topIcon = function (category) { return TOP[TOP_FOR[category] || 'jet']; };

  /* Fill an existing <svg class="sil"> with a type profile or category fallback. */
  FB.silhouette = function (svg, category, typeCode) {
    if (svg._cat === category && svg._typeCode === typeCode) return;
    svg._cat = category;
    svg._typeCode = typeCode;
    svg.setAttribute('viewBox', '8 0 398 120');
    svg.setAttribute('class', 'sil ' + (svg.getAttribute('data-cls') || ''));
    var profile = typeCode && FB.sideProfile && FB.sideProfile(typeCode);
    svg.innerHTML = profile || SIDE[category] || SIDE.other;
  };

  FB.silhouetteSvg = function (parent, cls) {
    var svg = FB.svg('svg', { 'data-cls': cls || '', 'preserveAspectRatio': 'xMidYMid meet' }, parent);
    svg.setAttribute('class', 'sil ' + (cls || ''));
    return svg;
  };
  FB.silhouetteCategories = Object.keys(SIDE);
})();
