/* Small spherical-geometry helpers (degrees in, degrees out). */
(function () {
  'use strict';
  var FB = window.FB = window.FB || {};
  var R2D = 180 / Math.PI, D2R = Math.PI / 180, EARTH_MI = 3958.756;

  function wrap180(d) { return ((d + 540) % 360 + 360) % 360 - 180; }

  /* Point a fraction f (0..1) along the great circle a->b. */
  function gcPoint(lat1, lon1, lat2, lon2, f) {
    var p1 = lat1 * D2R, l1 = lon1 * D2R, p2 = lat2 * D2R, l2 = lon2 * D2R;
    var dp = p2 - p1, dl = l2 - l1;
    var h = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    var d = 2 * Math.asin(Math.min(1, Math.sqrt(h)));
    if (d < 1e-9 || Math.abs(Math.PI - d) < 1e-3) { /* same point / antipodal: straight line */
      return { lat: lat1 + (lat2 - lat1) * f, lon: lon1 + wrap180(lon2 - lon1) * f };
    }
    var A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
    var x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
    var y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
    var z = A * Math.sin(p1) + B * Math.sin(p2);
    return { lat: Math.atan2(z, Math.sqrt(x * x + y * y)) * R2D, lon: Math.atan2(y, x) * R2D };
  }

  /* Destination point from a start, bearing (deg) and distance (statute miles). */
  function dest(lat, lon, bearing, mi) {
    var p1 = lat * D2R, l1 = lon * D2R, b = bearing * D2R, d = mi / EARTH_MI;
    var p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
    var l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
    return { lat: p2 * R2D, lon: wrap180(l2 * R2D) };
  }

  function bearing(lat1, lon1, lat2, lon2) {
    var p1 = lat1 * D2R, p2 = lat2 * D2R, dl = (lon2 - lon1) * D2R;
    var y = Math.sin(dl) * Math.cos(p2);
    var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return (Math.atan2(y, x) * R2D + 360) % 360;
  }

  FB.geo = { wrap180: wrap180, gcPoint: gcPoint, dest: dest, bearing: bearing };
})();
