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
    return '<svg class="pl" x="' + r2(-d.w / 2) + '" y="' + r2(-d.h / 2) + '" width="' + r2(d.w) + '" height="' + r2(d.h) + '" viewBox="' + d.sh.viewBox + '"' +
      (d.sh.noAspect ? ' preserveAspectRatio="none"' : '') + ' overflow="visible">' + inner(d.ps.name, o.sw || 0.5) + '</svg>';
  };

  /* standalone picture: the aircraft fills `o.size` px (its longest side) inside a square box, rotated by o.rot */
  FB.planeSvg = function (a, o) {
    o = o || {};
    var d = dims(a, 1), size = o.size || 200, k = size / Math.max(d.w, d.h), box = Math.ceil(size * 1.42);
    var g = FB.planeMarkup(a, k, o);
    return '<svg class="pl-hero" xmlns="http://www.w3.org/2000/svg" viewBox="' + (-box / 2) + ' ' + (-box / 2) + ' ' + box + ' ' + box + '" width="' + box + '" height="' + box + '">' +
      '<g transform="rotate(' + (o.rot || 0) + ')">' + g + '</g></svg>';
  };

  /* shared defaults (themes override --pl-fill / --pl-line) */
  FB.planeName = function (a) { return FB.planeShape(a).name; };
})();
