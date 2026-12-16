/* Shared helpers: formatting, aircraft description, text fitting, clock.
   Everything hangs off the single global FB. */
(function () {
  'use strict';
  var FB = window.FB = window.FB || {};
  FB.themes = FB.themes || {};
  FB.order = ['splitflap', 'card', 'radar', 'ace'];
  /* swipe order; FB.views[id] = function (root, themeName) -> {render, show, clock} for every id but 'closest' */
  FB.views = FB.views || {};
  FB.viewOrder = ['closest', 'nearby', 'profile', 'visitor', 'follow', 'iss', 'cube'];

  function has(v) { return v !== null && v !== undefined && v !== '' && !(typeof v === 'number' && !isFinite(v)); }
  function num(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function str(v) { return has(v) ? String(v).trim() : null; }
  FB.has = has;
  FB.num = num;

  var COMPASS_WORDS = { N: 'north', NE: 'northeast', E: 'east', SE: 'southeast', S: 'south', SW: 'southwest', W: 'west', NW: 'northwest' };
  var CATEGORY_LABEL = {
    narrow: 'Narrow-body jet', wide: 'Wide-body jet', regional: 'Regional jet', turboprop: 'Turboprop',
    bizjet: 'Business jet', light: 'Light aircraft', heli: 'Helicopter', other: 'Aircraft'
  };

  var fmt = FB.fmt = {
    int: function (n) {
      n = num(n); if (n === null) return null;
      return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    },
    /* "34,000" */
    alt: function (ft) { return fmt.int(ft); },
    /* "452" */
    spd: function (kt) { var n = num(kt); return n === null ? null : String(Math.round(n)); },
    /* "520": knots converted to whole miles per hour (for themes that show mph) */
    mph: function (kt) { var n = num(kt); return n === null ? null : String(Math.round(n * 1.15078)); },
    /* "6" / "6.4" / "14" (one decimal under 10 mi, no trailing .0) */
    dist: function (mi) {
      var n = num(mi); if (n === null) return null;
      if (n < 10) { return String(Math.round(n * 10) / 10); }
      return String(Math.round(n));
    },
    /* whole-number distance for narrow displays ("<1" under half a mile) */
    distInt: function (mi) {
      var n = num(mi); if (n === null) return null;
      return n < 0.5 ? '<1' : String(Math.max(1, Math.round(n)));
    },
    /* "305° NW" */
    heading: function (deg, compass) {
      var d = num(deg), c = str(compass);
      if (d === null) return c;
      var t = String(Math.round(((d % 360) + 360) % 360)) + '°';
      return c ? t + ' ' + c : t;
    },
    /* "NORTHWEST" for 8-point directions, otherwise the code itself ("NNW") */
    direction: function (compass) {
      var c = str(compass); if (!c) return null;
      return COMPASS_WORDS[c.toUpperCase()] || c;
    },
    clock: function (d) {
      var h = d.getHours(), m = d.getMinutes();
      return ((h % 12) || 12) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h < 12 ? 'AM' : 'PM');
    }
  };

  function endpoint(e) {
    if (!e || typeof e !== 'object') return null;
    var code = str(e.iata) || str(e.icao);
    return {
      code: code, city: str(e.city) || str(e.name), name: str(e.name),
      lat: num(e.lat), lon: num(e.lon)
    };
  }

  /* One normalised, null-safe description of an aircraft; themes only read this. */
  FB.describe = function (a) {
    if (!a) return null;
    var flight = str(a.flight), callsign = str(a.callsign), typeName = str(a.type_name), typeCode = str(a.type_code);
    var title = flight || callsign || typeName || 'Unknown aircraft';
    var o = a.route ? endpoint(a.route.origin) : null, d = a.route ? endpoint(a.route.destination) : null;
    var route = (o && d && o.code && d.code) ? { o: o, d: d, mappable: o.lat !== null && o.lon !== null && d.lat !== null && d.lon !== null } : null;
    var maker = null, model = null;
    if (typeName) {
      var sp = typeName.indexOf(' ');
      if (sp > 0) { maker = typeName.slice(0, sp); model = typeName.slice(sp + 1); } else { model = typeName; }
    } else if (typeCode) { model = typeCode; }
    var cat = CATEGORY_LABEL[a.category] ? a.category : 'other';
    return {
      raw: a, id: a.id,
      title: title,
      flight: flight, callsign: callsign,
      airline: str(a.airline),
      typeName: typeName, typeCode: typeCode, maker: maker, model: model,
      typeLabel: typeName || typeCode,
      category: cat, categoryLabel: CATEGORY_LABEL[cat],
      route: route,
      alt: fmt.alt(a.altitude_ft), spd: fmt.spd(a.speed_kt),
      dist: fmt.dist(a.distance_mi), distInt: fmt.distInt(a.distance_mi),
      distance: num(a.distance_mi), bearing: num(a.bearing_deg), compass: str(a.bearing_compass),
      headingDeg: num(a.heading_deg), headingText: fmt.heading(a.heading_deg, a.heading_compass),
      headingCompass: str(a.heading_compass),
      vertical: str(a.vertical),
      lat: num(a.lat), lon: num(a.lon)
    };
  };
  /* "6 mi N" */
  FB.fromHome = function (d, unitLower) {
    if (d.dist === null) return null;
    return d.dist + ' ' + (unitLower === false ? 'MI' : 'mi') + (d.compass ? ' ' + d.compass : '');
  };

  /* Shrink an inline-block text element so it fits inside its parent's width. */
  FB.fit = function (el, maxSize, minSize) {
    var box = el.parentNode, avail = box ? box.clientWidth : 0;
    el.style.fontSize = maxSize + 'px';
    if (avail <= 0) return;
    var w = el.offsetWidth;
    if (w > avail) el.style.fontSize = Math.max(minSize, Math.floor(maxSize * avail / w * 10) / 10) + 'px';
  };

  /* textContent only when it changed (no needless layout/paint). */
  FB.setText = function (el, text) {
    text = text === null || text === undefined ? '' : String(text);
    if (el._t !== text) { el.textContent = text; el._t = text; return true; }
    return false;
  };

  FB.el = function (tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  };

  FB.svg = function (tag, attrs, parent) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  /* Title-case an airline/city/etc. that may arrive in any case. */
  FB.upper = function (s) { return s === null || s === undefined ? '' : String(s).toUpperCase(); };

  FB.messages = {
    idle: 'Skies are quiet', starting: 'Getting ready', error: 'No signal',
    offline: 'Reconnecting'
  };
})();
