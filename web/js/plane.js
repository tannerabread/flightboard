/* Top-down aircraft pictures from the vendored tar1090 shapes (vendor/tar1090-markers.js).

   FB.planeShape(aircraft)  -> {name, scale}   which shape and relative size this aircraft gets
   FB.planeMarkup(a, k, o)  -> SVG markup (a nested <svg> centred on 0,0, nose up = north) for use inside a map <svg>
   FB.planeSvg(a, o)        -> a standalone <svg> string sized for a hero picture, rotated by o.rot degrees

   Choice order: tar1090's explicit type table, then its description / wake-category classes, then the ADS-B emitter
   category, then (when only our own category is known) a class shape, then a generic airliner.
   Colours come from CSS (.pl-b body, .pl-a accents: --pl-fill / --pl-line), so every theme styles them. */
(function () {
  'use strict';
  var FB = window.FB = window.FB || {};
  var T = FB.tar1090;

  /* our own coarse category (from the type table / emitter guess) -> a tar1090 shape, used only when nothing better is known */
  var CLASS_SHAPE = { narrow: ['airliner', 0.96], wide: ['heavy_2e', 0.96], regional: ['jet_swept', 0.94], turboprop: ['twin_large', 0.96],
    bizjet: ['jet_nonswept', 1], light: ['cessna', 1], heli: ['helicopter', 1], other: ['airliner', 0.96] };
  var cache = {};

  /* only the radar theme draws tar1090 shapes; the others keep their hand-drawn icons and silhouettes */
  FB.isTar = function (el) { return !!(el && el.closest && el.closest('.th-rd')); };

  function str(v) { return typeof v === 'string' && v ? v : null; }

  FB.planeShape = function (a) {
    a = a || {};
    var code = str(a.type_code) ? a.type_code.toUpperCase() : null, desc = str(a.type_desc), wtc = str(a.wtc), em = str(a.emitter);
    var m = null;
    if (code && T.TypeDesignatorIcons[code]) m = T.TypeDesignatorIcons[code];
    else if (desc || em) {
      m = T.getBaseMarker(em, code, desc, wtc, 'adsb_icao', 10000, false);
      if (m[0] === 'unknown') m = null;
    }
    if (!m) m = CLASS_SHAPE[a.category] || ['airliner', 1];
    var sh = T.shapes[m[0]];
    if (!sh || sh.svg) m = ['airliner', 1];      // ground-vehicle shapes ship their own colours: never used for aircraft
    return { name: m[0], scale: m[1] };
  };

  function r2(v) { return Math.round(v * 100) / 100; }

  /* inner drawing of a shape, cached per shape name + stroke weight */
  function inner(name, sw) {
    var key = name + '|' + sw;
    if (cache[key]) return cache[key];
    var sh = T.shapes[name], ss = sh.strokeScale || 1, w = sw * ss, out = '<g' + (sh.transform ? ' transform="' + sh.transform + '"' : '') + '>';
    var paths = Array.isArray(sh.path) ? sh.path : [sh.path];
    paths.forEach(function (d) { out += '<path class="pl-b" stroke-width="' + r2(2 * w) + '" d="' + d + '"/>'; });
    if (sh.accent) {
      var acc = Array.isArray(sh.accent) ? sh.accent : [sh.accent], aw = 0.6 * (sh.accentMult ? sh.accentMult * w : w);
      acc.forEach(function (d) { out += '<path class="pl-a" stroke-width="' + r2(aw) + '" d="' + d + '"/>'; });
    }
    return (cache[key] = out + '</g>');
  }

  function dims(a, k) {
    var ps = FB.planeShape(a), sh = T.shapes[ps.name];
    return { ps: ps, sh: sh, w: sh.w * ps.scale * k, h: sh.h * ps.scale * k };
  }

  /* k: pixels per tar1090 unit (1 = tar1090's own size: about 32 px long for an airliner); o.sw: outline weight */
  FB.planeMarkup = function (a, k, o) {
    o = o || {};
    var d = dims(a, k || 1);
    var sw = o.sw || 0.5;
    if (o.line) {      /* outline wanted in screen pixels */
      var vb = d.sh.viewBox.split(/\s+/).map(Number), unit = Math.min(d.w / vb[2], d.h / vb[3]);
      sw = Math.round(o.line / (2 * unit * (d.sh.strokeScale || 1)) * 1000) / 1000;
    }
    return '<svg class="pl" x="' + r2(-d.w / 2) + '" y="' + r2(-d.h / 2) + '" width="' + r2(d.w) + '" height="' + r2(d.h) + '" viewBox="' + d.sh.viewBox + '"' +
      (d.sh.noAspect ? ' preserveAspectRatio="none"' : '') + ' overflow="visible">' + inner(d.ps.name, sw) + '</svg>';
  };

  /* Standalone picture for the big "hero" spots. The aircraft is rotated by o.rot degrees and scaled so its rotated
     bounding box fits o.fit = [width, height] px; o.line = outline in px. */
  FB.planeSvg = function (a, o) {
    o = o || {};
    var d = dims(a, 1), fit = o.fit || [200, 200], r = (o.rot || 0) * Math.PI / 180, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
    var bw1 = d.w * c + d.h * s, bh1 = d.w * s + d.h * c, k = Math.min(fit[0] / bw1, fit[1] / bh1) * (o.boost || 1), bw = Math.ceil(bw1 * k) + 4, bh = Math.ceil(bh1 * k) + 4;
    return '<svg class="pl-hero" xmlns="http://www.w3.org/2000/svg" viewBox="' + r2(-bw / 2) + ' ' + r2(-bh / 2) + ' ' + bw + ' ' + bh + '" width="' + bw + '" height="' + bh + '">' +
      '<g class="pl-rot" transform="rotate(' + r2(o.rot || 0) + ')">' + FB.planeMarkup(a, k, o) + '</g></svg>';
  };

  function union(list) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (var i = 0; i < list.length; i++) { var r = list[i].getBoundingClientRect(); x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); }
    return list.length ? { width: x1 - x0, height: y1 - y0 } : null;
  }

  /* Put the hero picture for aircraft `a` into element `el` (only redraws when something visible changed).
     Heading unknown -> a fixed three-quarter angle. */
  FB.setHero = function (el, a, fit, o) {
    o = o || {};
    var hd = a && typeof a.heading_deg === 'number' ? a.heading_deg : null, rot = o.rot !== undefined ? o.rot : (hd === null ? 35 : hd);
    var ps = FB.planeShape(a), key = [ps.name, Math.round(rot / 2), fit[0], fit[1], o.line].join('|');
    if (el._hero === key) return;
    el._hero = key;
    el.innerHTML = FB.planeSvg(a, { fit: fit, rot: rot, line: o.line });
    /* the shape's viewBox has margins, so measure what was really drawn and scale it up to fill the area */
    var svg = el.firstChild, sr = svg && svg.getBoundingClientRect(), r = svg && union(svg.querySelectorAll('.pl-b'));
    if (r && r.width > 4 && sr.width > 4) {
      var unit = sr.width / parseFloat(svg.getAttribute('width')), w = r.width / unit, h = r.height / unit;
      var boost = Math.min(fit[0] / w, fit[1] / h);
      if (isFinite(boost) && Math.abs(boost - 1) > 0.03) el.innerHTML = FB.planeSvg(a, { fit: fit, rot: rot, line: o.line, boost: boost });
    }
  };

  /* shared defaults (themes override --pl-fill / --pl-line) */
  FB.planeName = function (a) { return FB.planeShape(a).name; };
})();
