/* Cube corner: four pages in one view (BEGINNER, OLL, PLL, LAB), data in cube-data.js.
   Pages are chosen with the tabs in the header; a horizontal swipe still changes the view.
   LAB is the Cube Lab trainer (web/cube-lab/lab.js), loaded on first use and built once: its DOM is moved
   into whichever theme is showing, so the cube, case and scramble survive tab, view and theme changes. */
(function () {
  'use strict';
  var FB = window.FB, E = FB.el, V = FB.vx, D = FB.cubeData;
  var PAGES = [{ v: 'beginner', label: 'BEGINNER' }, { v: 'oll', label: 'OLL' }, { v: 'pll', label: 'PLL' }, { v: 'lab', label: 'LAB' }];
  /* the active tab already names the page, so the title stays short and leaves room for the tabs */
  var TITLES = { beginner: 'CUBE CORNER', oll: 'CUBE CORNER', pll: 'CUBE CORNER', lab: 'CUBE CORNER' };
  var BARS = { G: '#5bb974', O: '#f0923e', B: '#5b8def', R: '#e05a4f' };
  var page = 'beginner';
  try { var p0 = localStorage.getItem('flightboard.cubepage'); if (p0 === 'oll' || p0 === 'pll' || p0 === 'lab') page = p0; } catch (e) { /* ignore */ }

  /* ---- algorithm rows ---- */
  function algRow(parent, parts, cls) {
    var row = E('div', 'cu-row ' + (cls || ''), parent), hasLabel = false;
    parts.forEach(function (p) {
      if (typeof p === 'string') { E('span', 'cu-t', row, p); return; }
      var chip = E('span', 'cu-chip k-' + p[0], row, p[1]);
      if (p[2]) {
        var side = p[3] === 'side';
        E('em', 'cu-lab' + (side ? ' side' : ''), chip, p[2]);
        if (!side) hasLabel = true;
      }
    });
    if (hasLabel) row.classList.add('has-lab');
    return row;
  }

  /* ---- beginner ---- */
  var PIC_H = 50;   // px height of the small pictures
  function miniSvg(pic, parent) {
    var inner, vb, tri;
    if (pic.bars) { inner = pllSvg({ bars: pic.bars, arrows: pic.arrows || [] }); vb = [0, 0, 96, 106]; tri = [48, 99]; }
    else if (pic.edges) { inner = ollSvg(pic); vb = [8, 8, 92, 100]; tri = [54, 99]; }
    else { inner = ollSvg(pic); vb = [16, 16, 76, 88]; tri = [54, 92]; }
    var w = Math.round(PIC_H * vb[2] / vb[3]);
    var svg = FB.svg('svg', { viewBox: vb.join(' '), width: w, height: PIC_H, 'class': 'cu-mini' }, parent);
    svg.innerHTML = inner + '<polygon class="cu-fr" points="' + (tri[0] - 5) + ',' + tri[1] + ' ' + (tri[0] + 5) + ',' + tri[1] + ' ' + tri[0] + ',' + (tri[1] + 6) + '"/>';
    return w;
  }
  function pictureEl(parent, pic) {
    var el = E('figure', 'cu-pic', parent), w = miniSvg(pic, el);
    parent = parent.classList.contains('cu-pics') ? parent : { className: '' };
    var cap = E('figcaption', '', el, pic.label);
    cap.style.maxWidth = (parent.className === 'cu-pics' ? 112 : 92) + 'px';
    return el;
  }

  function beginner(host) {
    var B = D.beginner;
    var intro = E('div', 'cu-intro vw-panel', host);
    E('b', '', intro, B.intro[0]); E('span', '', intro, B.intro[1]);
    B.steps.forEach(function (s, i) {
      var c = E('div', 'cu-card vw-panel ' + (i < 4 ? 'top' : 'low'), host); c.style.width = s.w + 'px';
      var h = E('div', 'cu-ch', c); E('b', 'cu-n', h, String(s.n)); E('span', 'cu-name', h, s.title);
      var body = E('div', 'cu-body', c);
      s.blocks.forEach(function (bl) {
        if (bl.t === 'p') {
          var p = E('p', 'cu-goal', body);
          if (bl.pic) { var f = pictureEl(p, bl.pic); f.classList.add('fl'); }
          p.appendChild(document.createTextNode(bl.s));
        }
        else if (bl.t === 'cap') E('div', 'cu-cap', body, bl.s);
        else if (bl.t === 'foot') E('p', 'cu-foot', body, bl.s);
        else if (bl.t === 'alg') bl.rows.forEach(function (r) { algRow(body, r); });
        else if (bl.t === 'pics') { var row = E('div', 'cu-pics', body); bl.list.forEach(function (pc) { pictureEl(row, pc); }); }
      });
    });
  }

  /* Shrink a beginner card's text until it fits. Fonts differ by machine (DejaVu Sans Mono on the Pi, Menlo on a
     Mac, something narrower elsewhere), so fixed sizes that fit one browser can clip in another. Runs only while
     the card is visible, because a hidden card measures 0. */
  var FIT_SEL = '.cu-goal, .cu-foot, .cu-cap, .cu-name, .cu-pic figcaption, .cu-row, .cu-lab';
  function overflows(card) {
    var body = card.querySelector('.cu-body'), name = card.querySelector('.cu-name');
    return body.scrollHeight > body.clientHeight + 1 || card.scrollWidth > card.clientWidth + 1 ||
      (name && name.scrollWidth > name.clientWidth + 1) ||
      [].some.call(card.querySelectorAll('.cu-row'), function (r) { return r.scrollWidth > r.clientWidth + 1; });
  }
  function fitBeginner(host) {
    if (!host.offsetWidth) return;
    [].forEach.call(host.querySelectorAll('.cu-card, .cu-intro'), function (card) {
      var els = [].slice.call(card.querySelectorAll(FIT_SEL));
      if (card.classList.contains('cu-intro')) els = [card];
      els.forEach(function (el) {          // remember each element's own CSS size once, then work from that
        if (!el._fs) { el.style.fontSize = ''; el.style.lineHeight = ''; var cs = getComputedStyle(el); el._fs = parseFloat(cs.fontSize); el._lh = parseFloat(cs.lineHeight) || el._fs * 1.2; }
      });
      var fits = card.classList.contains('cu-intro')
        ? function () { return card.scrollHeight <= card.clientHeight + 1 && card.offsetHeight <= 44; }
        : function () { return !overflows(card); };
      for (var k = 1; k >= 0.7; k -= 0.04) {
        els.forEach(function (el) { el.style.fontSize = (el._fs * k).toFixed(2) + 'px'; el.style.lineHeight = (el._lh * k).toFixed(2) + 'px'; });
        if (fits()) break;
      }
    });
  }

  /* ---- OLL ---- */
  function ollSvg(c) {
    var h = ['<rect class="cu-bg" width="108" height="108" rx="14"/>'], i, x;
    for (i = 0; i < 9; i++) h.push('<rect class="' + (c.grid[i] === 2 ? 'cu-w' : c.grid[i] ? 'cu-y' : 'cu-n0') + '" x="' + (21 + 23 * (i % 3)) + '" y="' + (21 + 23 * Math.floor(i / 3)) + '" width="20" height="20" rx="3"/>');
    for (i = 0; c.edges && i < 3; i++) {
      x = 21 + 23 * i;
      h.push('<rect class="' + (c.edges.t[i] ? 'cu-y' : 'cu-e0') + '" x="' + x + '" y="12" width="20" height="6" rx="2"/>');
      h.push('<rect class="' + (c.edges.b[i] ? 'cu-y' : 'cu-e0') + '" x="' + x + '" y="90" width="20" height="6" rx="2"/>');
      h.push('<rect class="' + (c.edges.l[i] ? 'cu-y' : 'cu-e0') + '" x="12" y="' + x + '" width="6" height="20" rx="2"/>');
      h.push('<rect class="' + (c.edges.r[i] ? 'cu-y' : 'cu-e0') + '" x="90" y="' + x + '" width="6" height="20" rx="2"/>');
    }
    return h.join('');
  }

  function oll(host) {
    D.oll.sections.forEach(function (sec, si) {
      var cases = D.oll.cases.filter(function (c) { return c.sec === si; });
      var head = E('div', 'cu-sec s' + si, host); E('span', '', head, sec[0]); E('span', 'r', head, sec[1]);
      var grid = E('div', 'cu-ogrid', host);
      cases.forEach(function (c) {
        var p = E('div', 'cu-ocase vw-panel', grid);
        FB.svg('svg', { 'class': 'cu-od', viewBox: '0 0 108 108' }, p).innerHTML = ollSvg(c);
        var b = E('div', 'cu-obody', p); E('div', 'cu-oname', b, c.name);
        c.lines.forEach(function (l) { algRow(b, l); });
      });
    });
  }

  /* ---- PLL ---- */
  function head(x1, y1, x2, y2, cls, oneWay) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, px = -uy, py = ux;
    function tri(tx, ty, sx, sy) {
      return '<polygon class="' + cls + '" points="' + V.r1(tx) + ',' + V.r1(ty) + ' ' + V.r1(tx + sx * -10 + px * -5.5) + ',' + V.r1(ty + sy * -10 + py * -5.5) + ' ' + V.r1(tx + sx * -10 + px * 5.5) + ',' + V.r1(ty + sy * -10 + py * 5.5) + '"/>';
    }
    return tri(x2, y2, ux, uy) + (oneWay ? '' : tri(x1, y1, -ux, -uy));
  }
  function pllSvg(c) {
    var h = [], i, b = c.bars, xs = [10.84, 36.04, 61.24];
    for (i = 0; i < 3; i++) {
      h.push('<rect x="' + xs[i] + '" y="0" width="23.5" height="5" rx="2" fill="' + BARS[b.t[i]] + '"/>');
      h.push('<rect x="90.6" y="' + xs[i] + '" width="5" height="23.5" rx="2" fill="' + BARS[b.r[i]] + '"/>');
      h.push('<rect x="' + xs[i] + '" y="90.6" width="23.5" height="5" rx="2" fill="' + BARS[b.b[i]] + '"/>');
      h.push('<rect x="0" y="' + xs[i] + '" width="5" height="23.5" rx="2" fill="' + BARS[b.l[i]] + '"/>');
    }
    h.push('<g transform="translate(10,10) scale(0.84)"><rect class="cu-bg" x="-2" y="-2" width="94" height="94" rx="8"/>');
    for (i = 0; i < 9; i++) h.push('<rect class="cu-y" x="' + (1 + 30 * (i % 3)) + '" y="' + (1 + 30 * Math.floor(i / 3)) + '" width="28" height="28" rx="5"/>');
    c.arrows.forEach(function (a) { h.push('<line class="cu-cas" x1="' + a[1] + '" y1="' + a[2] + '" x2="' + a[3] + '" y2="' + a[4] + '"/>' + head(a[1], a[2], a[3], a[4], 'cu-cas', a[5] === 'one')); });
    c.arrows.forEach(function (a) { h.push('<line class="cu-ar ' + a[0] + '" x1="' + a[1] + '" y1="' + a[2] + '" x2="' + a[3] + '" y2="' + a[4] + '"/>' + head(a[1], a[2], a[3], a[4], 'cu-ah ' + a[0], a[5] === 'one')); });
    h.push('</g>');
    return h.join('');
  }
  function pll(host) {
    D.pll.sections.forEach(function (sec, si) {
      var head = E('div', 'cu-sec s' + si, host); E('span', '', head, sec[0]); E('span', 'r', head, sec[1]);
      var grid = E('div', 'cu-pgrid', host);
      D.pll.cases.filter(function (c) { return c.sec === si; }).forEach(function (c) {
        var p = E('div', 'cu-pcase vw-panel', grid); p.style.height = c.h + 'px';
        var d = E('div', 'cu-pd', p); if (c.h < 130) { d.style.top = '3px'; p.classList.add('short'); }
        FB.svg('svg', { viewBox: '0 0 96 96', 'class': 'cu-psvg' }, d).innerHTML = pllSvg(c);
        E('span', 'cu-front', d, String(c.front).replace(/\s*▼/, ''));
        var b = E('div', 'cu-pbody', p);
        E('div', 'cu-oname', b, c.name); E('span', 'cu-tag', b, c.tag); E('div', 'cu-desc', b, c.desc);
        c.lines.forEach(function (l) { algRow(b, l); });
      });
    });
  }

  /* ---- LAB: lazy-loaded ES module (this file is a classic script, so dynamic import()) ---- */
  var labLoad = null, labOwner = null;   // labOwner: the theme copy's host that asked for the Lab last
  function loadLab() {
    if (!labLoad) {
      labLoad = import(new URL('cube-lab/lab.js', document.baseURI).href);
      labLoad.catch(function (e) { labLoad = null; if (window.console) console.error(e); });
    }
    return labLoad;
  }

  V.define('cube', 'CUBE CORNER', function (sh, theme) {
    var body = sh.body, host = E('div', 'cu-host', body);
    var labHost = E('div', 'cu-labhost', body);
    labHost.hidden = true;
    var tabs = V.segment(body, 'cu-tabs', PAGES, page, function (v) { setPage(v, true); });
    var shown = null;
    function refit() {
      requestAnimationFrame(function () { if (page === 'beginner') fitBeginner(host); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (page === 'beginner') fitBeginner(host); });
    }   // page this theme's copy last drew; `page` is shared by all four themes
    function attachLab() {          // the Lab is one shared DOM tree; move it here (it is not rebuilt)
      labOwner = labHost;           // several theme copies may have an import pending: only the latest caller attaches
      function mine() { return page === 'lab' && labOwner === labHost; }
      loadLab().then(function (m) { if (mine()) m.attach(labHost); }).catch(function (e) {
        if (window.console) console.error(e);
        if (mine()) { labHost.textContent = ''; E('div', 'cu-laberr vw-panel', labHost, 'Cube Lab could not be loaded.'); }
      });
    }
    function setPage(v, save) {
      page = shown = v; tabs.set(v); sh.title(TITLES[v]);
      host.className = 'cu-host p-' + v; host.textContent = '';
      host.hidden = v === 'lab'; labHost.hidden = v !== 'lab';
      if (v === 'lab') attachLab();
      else (v === 'beginner' ? beginner : v === 'oll' ? oll : pll)(host);
      if (v === 'beginner') refit();
      if (save) { try { localStorage.setItem('flightboard.cubepage', v); } catch (e) { /* private mode */ } }
    }
    setPage(page, false);
    return { render: function () { if (FB.cubePage !== page) { FB.cubePage = page; } }, show: function () { if (shown !== page) setPage(page, false); else { tabs.set(page); if (page === 'beginner') refit(); if (page === 'lab') attachLab(); } } };
  });
})();
