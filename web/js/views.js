/* Shared chrome and helpers for every view except Closest: a themed header (title, subtitle, clock),
   panels, a touch segment selector, a plane map, and small data helpers.
   A view is declared once with FB.vx.define(id, title, build); the theme only changes the styling
   (css/views.css) and, where a style needs it, which layout build() picks. */
(function () {
  'use strict';
  var FB = window.FB = window.FB || {};
  var E = FB.el, S = FB.svg;
  var CLASS = { splitflap: 'th-sf', card: 'th-card', radar: 'th-rd', ace: 'th-ace' };
  var uid = 0;

  var ZIG = function (id) {
    return '<defs><pattern id="' + id + '" x="0" y="0" width="32" height="20" patternUnits="userSpaceOnUse">' +
      '<path d="M-2,16 L16,4 L34,16" fill="none" stroke="#1b1b1b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></pattern></defs>' +
      '<rect width="1024" height="70" fill="#f6c531"/><rect x="0" y="46" width="1024" height="20" fill="url(#' + id + ')"/>' +
      '<line x1="0" y1="68" x2="1024" y2="68" stroke="#1b1b1b" stroke-width="4"/>';
  };

  /* Build the themed frame. Returns {root, body, theme, title(), sub(), clock()}. */
  function shell(root, theme, title) {
    root.classList.add('vw', CLASS[theme] || 'th-card');
    var sh = { root: root, theme: theme };
    if (theme === 'splitflap') E('div', 'vw-board', root);
    if (theme === 'ace') S('svg', { 'class': 'vw-band', viewBox: '0 0 1024 70', width: 1024, height: 70 }, root).innerHTML = ZIG('vz' + (++uid));
    var head = E('div', 'vw-head', root);
    if (theme === 'card') E('i', 'vw-dot', head);
    sh.titleEl = E('div', 'vw-title', head, title);
    sh.subEl = E('div', 'vw-sub', head);
    sh.clockEl = E('div', 'vw-clock', root);
    sh.body = E('div', 'vw-body', root);
    if (theme === 'radar') E('div', 'vw-scan', root);
    sh.body.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var id = e.target.getAttribute('data-aircraft-id');
      if (!id || !FB.selectAircraft || (FB.takeover && FB.takeover.visible())) return;
      e.preventDefault();
      FB.selectAircraft(id);
    });
    sh.title = function (t) { FB.setText(sh.titleEl, t); };
    sh.sub = function (t) { FB.setText(sh.subEl, t); };
    sh.clock = function (t) { FB.setText(sh.clockEl, t); };
    return sh;
  }

  /* FB.vx.define('nearby', 'EVERYTHING NEARBY', function (sh, theme) { return {render(model), show()}; }) */
  function define(id, title, build) {
    FB.views[id] = function (root, theme) {
      var sh = shell(root, theme, typeof title === 'object' ? (title[theme] || title.card) : title);
      var v = build(sh, theme) || {};
      return { render: v.render, show: v.show, clock: sh.clock, hide: v.hide };
    };
  }

  /* Touch segment selector: options [{v, label}], returns {el, set(v)}; onPick(v) runs on a tap. */
  function segment(parent, cls, options, value, onPick) {
    var el = E('div', 'vw-seg ' + (cls || ''), parent), btns = [];
    options.forEach(function (o) {
      var b = E('button', '', el, o.label);
      b.type = 'button';
      b.addEventListener('click', function () { onPick(o.v); });
      btns.push([o.v, b]);
    });
    var api = { el: el, set: function (v) { btns.forEach(function (p) { p[1].classList.toggle('on', p[0] === v); }); } };
    api.set(value);
    return api;
  }

  function el(parent, cls, text, left, top, w, h) {
    var e = E('div', 'abs ' + (cls || ''), parent, text);
    if (left !== undefined && left !== null) e.style.left = left + 'px';
    if (top !== undefined && top !== null) e.style.top = top + 'px';
    if (w) e.style.width = w + 'px';
    if (h) e.style.height = h + 'px';
    return e;
  }

  /* text in a fixed-width cell that shrinks to fit (never wraps, never overflows) */
  function cell(parent, cls, text, left, top, w, h, max, min) {
    var c = el(parent, 'cell ' + (cls || ''), null, left, top, w, h);
    E('span', '', c);
    c.setText = function (t) { if (FB.setText(c.firstChild, t)) FB.fit(c.firstChild, max, min || 9); };
    c.setText(text);
    return c;
  }

  function r1(v) { return Math.round(v * 10) / 10; }

  /* Aircraft label: "DL 1432", falling back to callsign / type / UNKNOWN */
  function label(d) { return d.flight || d.callsign || d.typeCode || d.typeName || 'UNKNOWN'; }
  function routeText(d, arrow) { return d.route ? d.route.o.code + (arrow || ' → ') + d.route.d.code : ''; }

  function overlap(a, b) { return a.x0 < b.x0 + b.w && b.x0 < a.x0 + a.w && a.y0 < b.y0 + b.h && b.y0 < a.y0 + a.h; }

  // Use the same stable id for the row, aircraft and its separately layered label.
  function flightTarget(el, d) {
    if (!d || !d.id) {
      ['data-aircraft-id', 'role', 'tabindex', 'aria-label'].forEach(function (key) { el.removeAttribute(key); });
      return;
    }
    el.setAttribute('data-aircraft-id', d.id);
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', 'Show ' + label(d));
  }
  function flightGroup(d, content, x, y) {
    if (!d.id) return content;
    var attrs = ' data-aircraft-id="' + esc(d.id) + '"';
    if (x !== undefined) {
      attrs += ' role="button" tabindex="0" aria-label="Show ' + esc(label(d)) + '"';
      content = '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="16" fill="transparent"/>' + content;
    }
    return '<g' + attrs + '>' + content + '</g>';
  }

  /* Nice ring step for a map of this many miles */
  function ringStep(range) {
    var steps = [1, 2, 5, 10, 20, 25, 50, 100];
    for (var i = 0; i < steps.length; i++) if (range / steps[i] <= 5) return steps[i];
    return 100;
  }

  /* Plot aircraft around home on a square map. svg is cleared and redrawn (cheap; <= 60 planes).
     opts: {size, range, theme, list:[describe()], hiId, labels:bool, iconScale} */
  function planeMap(svg, opts) {
    var size = opts.size, c = size / 2, R = size / 2 - 24, range = opts.range, k = R / range, theme = opts.theme;
    var h = [];
    var step = ringStep(range);
    for (var v = step; v <= range + 0.001; v += step) {
      var last = v + step > range + 0.001;
      h.push('<circle class="mp-ring" cx="' + c + '" cy="' + c + '" r="' + r1(v * k) + '"/>');
      h.push('<text class="mp-rl" x="' + r1(c + v * k * 0.7071 + 3) + '" y="' + r1(c - v * k * 0.7071 - 3) + '">' + v + (last ? ' mi' : '') + '</text>');
    }
    if (theme === 'radar') {
      h.push('<line class="mp-axis" x1="' + (c - R) + '" y1="' + c + '" x2="' + (c + R) + '" y2="' + c + '"/><line class="mp-axis" x1="' + c + '" y1="' + (c - R) + '" x2="' + c + '" y2="' + (c + R) + '"/>');
    }
    h.push('<text class="mp-n" x="' + c + '" y="14">N</text>');
    /* home */
    if (theme === 'ace') {
      h.push('<g transform="translate(' + c + ' ' + c + ')"><path d="M-17,3 L0,-13 L17,3 Z" fill="#b32a21" stroke="#1b1b1b" stroke-width="3" stroke-linejoin="round"/>' +
        '<rect x="-12" y="3" width="24" height="13" fill="#d8362b" stroke="#1b1b1b" stroke-width="3"/><path d="M-4,16 L-4,10 Q0,6 4,10 L4,16 Z" fill="#1b1b1b"/></g>');
    } else {
      h.push('<circle class="mp-home" cx="' + c + '" cy="' + c + '" r="8"/><circle class="mp-homedot" cx="' + c + '" cy="' + c + '" r="3"/>');
      h.push('<text class="mp-homelab" x="' + c + '" y="' + (c + 24) + '">HOME</text>');
    }
    var placed = [], planes = [], texts = [];
    var sc = opts.iconScale || 1;
    opts.list.forEach(function (d, i) {
      if (d.distance === null || d.bearing === null) return;
      var dist = Math.min(d.distance, range), b = d.bearing * Math.PI / 180;
      var x = c + dist * k * Math.sin(b), y = c - dist * k * Math.cos(b);
      var hi = i === 0 || (opts.hiId && d.id === opts.hiId);
      var s = (hi ? 1.25 : 1) * sc;
      var cls = 'mp-plane' + (hi ? ' hi' : '');
      var g = d.headingDeg === null
        ? '<circle class="' + cls + '" cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r1(4.5 * s) + '"/>'
        : theme !== 'radar' ? '<g transform="translate(' + r1(x) + ' ' + r1(y) + ') rotate(' + r1(d.headingDeg - 90) + ') scale(' + s + ')"><path class="' + cls + '" d="' + FB.topIcon(d.category) + '"/></g>'
        : '<g class="' + cls + '" transform="translate(' + r1(x) + ' ' + r1(y) + ') rotate(' + r1(d.headingDeg) + ')">' + FB.planeMarkup(d.raw, s * 1.1) + '</g>';
      g = flightGroup(d, g, x, y);
      (hi ? planes.push(g) : planes.unshift(g));
      if (opts.labels !== false) {
        var t = FB.upper(label(d)), tw = t.length * 7.4 + 4, onRight = x < c + R * 0.35, lx = onRight ? x + 15 * s : x - 15 * s;
        var box = { x0: onRight ? lx : lx - tw, y0: y - 8, w: tw, h: 16 };
        var clash = box.x0 < 2 || box.x0 + tw > size - 2 || box.y0 < 2 || box.y0 + 16 > size - 2;
        for (var j = 0; j < placed.length && !clash; j++) clash = overlap(box, placed[j]);
        if (!clash || hi) {
          placed.push(box);
          texts.push(flightGroup(d, '<text class="mp-lbl' + (hi ? ' hi' : '') + '" x="' + r1(lx) + '" y="' + r1(y + 4) + '" text-anchor="' + (onRight ? 'start' : 'end') + '">' + esc(t) + '</text>'));
        }
      }
    });
    svg.innerHTML = h.join('') + planes.join('') + texts.join('');
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* Aircraft of the model within `range` miles, nearest first, as describe() objects. */
  function inRange(model, range) {
    return (model.all || []).map(FB.describe).filter(function (d) { return d.distance !== null && d.distance <= range; })
      .sort(function (a, b) { return a.distance - b.distance; });
  }

  FB.vx = { define: define, shell: shell, segment: segment, el: el, cell: cell, planeMap: planeMap, inRange: inRange,
            flightTarget: flightTarget, flightGroup: flightGroup,
            label: label, routeText: routeText, esc: esc, r1: r1, overlap: overlap };
})();
