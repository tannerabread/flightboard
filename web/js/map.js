/* Route map: inline SVG drawn from the bundled Natural Earth 1:110m land outline (land.json).
   Equirectangular view (x scaled by cos(mid-latitude)) fitted to origin + destination + aircraft.
   Longitudes are "unwrapped" along the route so antimeridian crossings (LAX->NRT) stay continuous;
   the land outline (already cut at +-180) is drawn in 360-degree copies as needed. */
(function () {
  'use strict';
  var FB = window.FB = window.FB || {};
  var G = FB.geo;
  var land = null;            // [{ pts: [lon,lat,...], x0, x1, y0, y1 }]
  var instances = [], waiters = [], worldCache = {};
  var ARC_STEPS = 96, MIN_W_DEG = 5, MIN_H_DEG = 3.5, REGION_H_DEG = 11;

  function decode(data) {
    var u = data.unit || 0.1, out = [];
    data.rings.forEach(function (r) {
      var pts = [], x = 0, y = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (var i = 0; i < r.length; i += 2) {
        if (i === 0) { x = r[0]; y = r[1]; } else { x += r[i]; y += r[i + 1]; }
        var lon = x * u, lat = y * u;
        pts.push(lon, lat);
        if (lon < x0) x0 = lon; if (lon > x1) x1 = lon; if (lat < y0) y0 = lat; if (lat > y1) y1 = lat;
      }
      out.push({ pts: pts, x0: x0, x1: x1, y0: y0, y1: y1 });
    });
    return out;
  }

  fetch('land.json', { cache: 'force-cache' })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      land = decode(j);
      waiters.splice(0).forEach(function (cb) { try { cb(); } catch (e) { /* ignore */ } });
      instances.forEach(function (m) { m.key = null; if (m.last) m.render(m.last.d, m.last.o); });
    })
    .catch(function () { /* map still draws route without land */ });

  function r1(v) { return Math.round(v * 10) / 10; }

  function Map(svg) {
    this.svg = svg; this.key = null; this.last = null;
    instances.push(this);
  }

  /* d: FB.describe(aircraft); o: { w, h, pad:{t,r,b,l}, icon (scale), label (px) } */
  Map.prototype.render = function (d, o) {
    var W = o.w, H = o.h, pad = o.pad || { t: 10, r: 10, b: 10, l: 10 };
    this.last = { d: d, o: o };
    var route = d.route && d.route.mappable ? d.route : null;
    var hasPos = d.lat !== null && d.lon !== null;
    var key = [route ? route.o.code + route.d.code : '-', hasPos ? Math.round(d.lat * 20) + ',' + Math.round(d.lon * 20) : '-',
      d.headingDeg === null ? '-' : Math.round(d.headingDeg / 2), d.category, W, H, land ? 1 : 0, o.icon, o.label].join('|');
    if (key === this.key) return;
    this.key = key;
    var svg = this.svg;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);

    // ---- geometry in (unwrapped lon, lat) ----
    var arc = [], pl = null;
    if (route) {
      var o1 = route.o, d1 = route.d, prev = o1.lon;
      for (var i = 0; i <= ARC_STEPS; i++) {
        var p = G.gcPoint(o1.lat, o1.lon, d1.lat, d1.lon, i / ARC_STEPS);
        var lon = i === 0 ? o1.lon : prev + G.wrap180(p.lon - prev);
        arc.push({ lon: lon, lat: p.lat }); prev = lon;
      }
    }
    if (hasPos) {
      pl = { lon: d.lon, lat: d.lat };
      if (arc.length) {   // put the aircraft in the same 360-degree copy as the route
        var mid = arc[arc.length >> 1].lon;
        pl.lon = mid + G.wrap180(d.lon - mid);
      }
    }
    var pts = arc.slice();
    if (pl) pts.push(pl);
    if (!pts.length) { this.draw([], null, [], W, H); return; }

    var minLon = 1e9, maxLon = -1e9, minLat = 1e9, maxLat = -1e9;
    pts.forEach(function (p) {
      if (p.lon < minLon) minLon = p.lon; if (p.lon > maxLon) maxLon = p.lon;
      if (p.lat < minLat) minLat = p.lat; if (p.lat > maxLat) maxLat = p.lat;
    });
    var cLat = (minLat + maxLat) / 2, cLon = (minLon + maxLon) / 2;
    var availW = Math.max(10, W - pad.l - pad.r), availH = Math.max(10, H - pad.t - pad.b);
    var kx = Math.max(0.3, Math.cos(Math.max(-75, Math.min(75, cLat)) * Math.PI / 180));
    var wDeg = (maxLon - minLon) * kx, hDeg = maxLat - minLat;
    if (!route) {   // regional view centered on the aircraft
      hDeg = REGION_H_DEG; wDeg = hDeg * availW / availH;
    } else {
      wDeg = Math.max(wDeg, MIN_W_DEG * kx); hDeg = Math.max(hDeg, MIN_H_DEG);
    }
    var scale = Math.min(availW / wDeg, availH / hDeg);   // px per degree of latitude
    var ox = pad.l + availW / 2, oy = pad.t + availH / 2;
    function X(lon) { return ox + (lon - cLon) * kx * scale; }
    function Y(lat) { return oy - (lat - cLat) * scale; }
    var viewLon0 = cLon - ox / (kx * scale), viewLon1 = cLon + (W - ox) / (kx * scale);
    var viewLat1 = cLat + oy / scale, viewLat0 = cLat - (H - oy) / scale;

    // ---- land ----
    var parts = [];
    if (land) {
      var k0 = Math.floor((viewLon0 - 180) / 360), k1 = Math.ceil((viewLon1 + 180) / 360);
      if (k1 - k0 > 4) { k0 = -2; k1 = 2; }
      for (var k = k0; k <= k1; k++) {
        var sh = 360 * k;
        for (var ri = 0; ri < land.length; ri++) {
          var ring = land[ri];
          if (ring.x1 + sh < viewLon0 || ring.x0 + sh > viewLon1 || ring.y1 < viewLat0 || ring.y0 > viewLat1) continue;
          var s = '', q = ring.pts;
          for (var j = 0; j < q.length; j += 2) s += (j ? 'L' : 'M') + r1(X(q[j] + sh)) + ' ' + r1(Y(q[j + 1])) + ' ';
          parts.push(s + 'Z');
        }
      }
    }
    var landD = parts.join('');

    // ---- route ----
    var doneD = '', todoD = '', ends = null, plane = null;
    if (route) {
      var best = 0, bd = 1e18;
      if (pl) arc.forEach(function (p, i) {
        var dx = (p.lon - pl.lon) * kx, dy = p.lat - pl.lat, dd = dx * dx + dy * dy;
        if (dd < bd) { bd = dd; best = i; }
      });
      var seg = function (a, b) {
        var s = '';
        for (var i = a; i <= b; i++) s += (s ? 'L' : 'M') + r1(X(arc[i].lon)) + ' ' + r1(Y(arc[i].lat)) + ' ';
        return s;
      };
      if (pl) {
        doneD = seg(0, best) + 'L' + r1(X(pl.lon)) + ' ' + r1(Y(pl.lat));
        todoD = 'M' + r1(X(pl.lon)) + ' ' + r1(Y(pl.lat)) + ' ' + seg(Math.min(best + 1, arc.length - 1), arc.length - 1).replace(/^M/, 'L');
      } else {
        doneD = ''; todoD = seg(0, arc.length - 1);
      }
      ends = {
        o: { x: X(arc[0].lon), y: Y(arc[0].lat), code: route.o.code },
        d: { x: X(arc[arc.length - 1].lon), y: Y(arc[arc.length - 1].lat), code: route.d.code }
      };
      if (pl && d.headingDeg === null) {   // fall back to the route direction
        var a2 = arc[Math.min(best + 1, arc.length - 1)], a1 = arc[Math.max(best - 1, 0)];
        d = Object.assign({}, d, { headingDeg: G.bearing(a1.lat, a1.lon, a2.lat, a2.lon) });
      }
    }
    if (pl) plane = { x: X(pl.lon), y: Y(pl.lat), hdg: d.headingDeg, raw: d.raw, cat: d.category, tar: FB.isTar(this.svg) };
    this.draw(landD, ends, [doneD, todoD], W, H, plane, o, pad);
  };

  Map.prototype.draw = function (landD, ends, arcs, W, H, plane, o, pad) {
    var h = [];
    if (landD) h.push('<path class="m-land" fill-rule="evenodd" d="' + landD + '"/>');
    if (arcs && arcs[1]) h.push('<path class="m-todo" d="' + arcs[1] + '"/>');
    if (arcs && arcs[0]) h.push('<path class="m-done" d="' + arcs[0] + '"/>');
    if (ends) {
      var fs = o.label || 20, topPlace = [false, false];
      var close = Math.abs(ends.o.x - ends.d.x) < fs * 2.6 && Math.abs(ends.o.y - ends.d.y) < fs * 2.2;
      [ends.o, ends.d].forEach(function (e, i) {
        var up = e.y > H - pad.b - fs * 0.5;               // too close to the bottom edge: label above
        if (close) up = (i === 0) === (ends.o.y < ends.d.y);   // keep the two labels apart
        topPlace[i] = up;
        var tw = e.code.length * fs * 0.62, tx = Math.max(tw / 2 + 4, Math.min(W - tw / 2 - 4, e.x));
        var ty = up ? e.y - 13 : e.y + 13 + fs * 0.8;
        if (plane && !close && Math.abs(plane.x - tx) < tw / 2 + 20 && Math.abs(plane.y - (ty - fs * 0.35)) < 24) {   // keep clear of the aircraft icon
          var up2 = !up, ty2 = up2 ? e.y - 13 : e.y + 13 + fs * 0.8;
          if (ty2 - fs * 0.8 >= 2 && ty2 <= H - 4) { up = up2; ty = ty2; }
          else {   // no room on the other side (aircraft sitting on an airport at the map edge): slide the label sideways
            tx = Math.max(tw / 2 + 4, Math.min(W - tw / 2 - 4, plane.x + (e.x < W / 2 ? 1 : -1) * (tw / 2 + 26)));
            ty = e.y + fs * 0.35;
          }
        }
        h.push('<circle class="' + (i ? 'm-dest' : 'm-orig') + '" cx="' + r1(e.x) + '" cy="' + r1(e.y) + '" r="7"/>' +
          '<text class="m-label" x="' + r1(tx) + '" y="' + r1(ty) + '" text-anchor="middle" font-size="' + fs + '">' + e.code.replace(/[<&]/g, '') + '</text>');
      });
    }
    if (plane) {
      var s = o.icon || 1.5;
      if (plane.hdg === null) {
        h.push('<circle class="m-plane m-dot" cx="' + r1(plane.x) + '" cy="' + r1(plane.y) + '" r="' + r1(s * 5) + '"/>');
      } else {
        if (plane.tar) h.push('<g class="m-plane" transform="translate(' + r1(plane.x) + ' ' + r1(plane.y) + ') rotate(' + r1(plane.hdg) + ')">' +
          FB.planeMarkup(plane.raw, s * 0.95) + '</g>');
        else h.push('<g transform="translate(' + r1(plane.x) + ' ' + r1(plane.y) + ') rotate(' + r1(plane.hdg - 90) + ') scale(' + s + ')">' +
          '<path class="m-plane" d="' + FB.topIcon(plane.cat) + '"/></g>');
      }
    }
    this.svg.innerHTML = h.join('');
  };

  /* The whole world on an equirectangular W x H box as one SVG path (null until land.json has loaded). */
  function worldPath(W, H) {
    if (!land) return null;
    var key = W + 'x' + H;
    if (worldCache[key]) return worldCache[key];
    var d = [];
    land.forEach(function (ring) {
      var pts = ring.pts;
      for (var i = 0; i < pts.length; i += 2) {
        d.push((i ? 'L' : 'M') + r1((pts[i] + 180) / 360 * W) + ' ' + r1((90 - pts[i + 1]) / 180 * H));
      }
      d.push('Z');
    });
    return (worldCache[key] = d.join(''));
  }

  FB.map = {
    create: function (svg) { return new Map(svg); },
    worldPath: worldPath,
    whenLand: function (cb) { if (land) cb(); else waiters.push(cb); }
  };
})();
