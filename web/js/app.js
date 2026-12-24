/* App core: stage scaling, polling, state model, theme switching, demo mode. */
(function () {
  'use strict';
  var FB = window.FB;
  var params = new URLSearchParams(location.search);
  var stage = document.getElementById('stage');
  var themesEl = document.getElementById('themes');
  var closestBtn = document.getElementById('closestbtn');
  var dotsEl = document.getElementById('dots');
  var POLL_MS = 5000, FETCH_TIMEOUT_MS = 4500, KEEP_STALE_MS = 90000;

  /* ---- stage scaling ------------------------------------------------ */
  function fitStage() {
    var s = Math.min(window.innerWidth / 1024, window.innerHeight / 600);
    stage.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fitStage);
  fitStage();

  /* ---- model ---------------------------------------------------------
     mode: 'aircraft' | 'idle' | 'starting' | 'error'
     reconnecting: server reported an error, or we can't reach the server */
  var model = { mode: 'starting', message: null, closest: null, others: [], all: [], allRange: 25, rangeMi: 25, reconnecting: false, now: null, visitor: null, follow: null, iss: null, alert: null, skew: 0 };
  var lastGoodAt = 0;
  var selection = null;

  function liveAircraft(id) {
    for (var i = 0; i < model.all.length; i++) {
      var a = model.all[i];
      if (a && a.id === id) return a;
    }
    return null;
  }

  FB.selectAircraft = function (id) {
    if (!id || !liveAircraft(id)) return;
    selection = { id: id, range: Math.max(rangeMi, model.allRange) };
    showView(FB.viewOrder.indexOf('closest'), { persist: true, flash: true });
  };

  // Only the first page substitutes its featured plane. Other views still see true proximity order.
  function firstPageModel(plane) {
    var others = [model.closest].concat(model.others).filter(function (a) { return a && a.id !== plane.id; });
    return {
      selected: true, mode: 'aircraft', closest: plane, others: others.slice(0, 6),
      rangeMi: Math.max(model.rangeMi, selection.range)
    };
  }

  function applyState(s) {
    if (!s || typeof s !== 'object') return failed();
    var closest = s.closest && typeof s.closest === 'object' ? s.closest : null;
    model.others = Array.isArray(s.others) ? s.others.slice(0, 6) : [];
    model.rangeMi = FB.num(s.range_mi) || 25;
    model.now = FB.num(s.now);
    model.skew = model.now === null ? 0 : model.now - Date.now() / 1000;
    model.iss = s.iss && typeof s.iss === 'object' ? s.iss : null;
    model.alert = s.alert && typeof s.alert === 'object' ? s.alert : null;
    model.follow = s.follow && typeof s.follow === 'object' ? s.follow : null;
    model.visitor = s.visitor && typeof s.visitor === 'object' ? s.visitor : null;
    model.all = Array.isArray(s.all) ? s.all : [];
    model.allRange = FB.num(s.all_range_mi) || model.rangeMi;
    model.message = typeof s.message === 'string' ? s.message : null;
    model.reconnecting = s.status === 'error';
    if (closest) {
      model.mode = 'aircraft'; model.closest = closest;
    } else {
      model.closest = null; model.others = [];
      model.mode = s.status === 'starting' ? 'starting' : s.status === 'error' ? 'error' : 'idle';
      if (s.status !== 'starting' && s.status !== 'error' && s.status !== 'no_aircraft' && s.status !== 'ok') model.mode = 'error';
      // the server's error text is technical; the screen is for people
      if (model.mode === 'error') model.message = "Can't get flight data right now. Trying again…";
    }
    lastGoodAt = Date.now();
    render();
  }

  function failed() {
    model.reconnecting = true;
    if ((model.mode === 'aircraft' || model.all.length) && Date.now() - lastGoodAt > KEEP_STALE_MS) {
      model.mode = 'error'; model.closest = null; model.others = []; model.all = [];
    }
    if (model.mode === 'error' || model.mode === 'starting') {
      model.mode = 'error';
      model.message = "Can't reach the flight tracker. Trying again…";
    }
    render();
  }

  /* ---- shared setting: how far "everything nearby" looks (miles), remembered ---- */
  var RANGES = [10, 25, 50], rangeMi = 25;
  try { var r0 = parseInt(localStorage.getItem('flightboard.range'), 10); if (RANGES.indexOf(r0) >= 0) rangeMi = r0; } catch (e) { /* ignore */ }
  FB.getRange = function () { return rangeMi; };
  FB.setRange = function (v) {
    if (RANGES.indexOf(v) < 0) return;
    rangeMi = v;
    try { localStorage.setItem('flightboard.range', String(v)); } catch (e) { /* private mode */ }
    render();
    pollNow();
  };
  function wantsAll() { var v = FB.viewOrder[viewIdx]; return !!selection || v === 'nearby' || v === 'profile'; }

  /* ---- following a flight: the keypad view calls these; the next poll carries the result ---- */
  FB.followApi = {
    start: function (flight) {
      if (params.get('demo')) { applyDemoFollow(flight); return Promise.resolve(); }
      return fetch('api/follow', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ flight: flight }) })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (j) { model.follow = j.follow || null; render(); });
    },
    stop: function () {
      model.follow = null; render();
      if (params.get('demo')) { demoFollow = null; return; }
      fetch('api/follow', { method: 'DELETE' }).catch(function () { /* the next poll shows the truth */ });
    }
  };
  var demoFollow = params.get('follow') === 'mismatch' ? 'MISMATCH' : params.get('follow') ? 'DL1432' : null;
  function applyDemoFollow(flight) { demoFollow = flight; model.follow = FB.demo.follow(flight); render(); }

  /* ---- views x themes ---------------------------------------------------
     A view is one screen (Closest, Everything nearby, ...). Each view exists in every theme.
     'closest' is drawn by the per-theme modules in FB.themes; every other view is a factory
     FB.views[id](root, themeName) -> {render(model), show(), clock(text)} (all optional). */
  var roots = {}, insts = {}, viewIdx = 0, themeIdx = 0, active = null;

  function store(key, val) { try { localStorage.setItem('flightboard.' + key, val); } catch (e) { /* private mode */ } }
  function recall(key) { try { return localStorage.getItem('flightboard.' + key); } catch (e) { return null; } }

  function instance(view, theme) {
    var key = view + ':' + theme;
    if (insts[key]) return insts[key];
    var root = roots[key] = FB.el('div', 'theme view-' + view, themesEl);
    root.id = view === 'closest' ? 'theme-' + theme : 'view-' + view + '-' + theme;
    var inst = null;
    try {
      if (view === 'closest') {
        inst = FB.themes[theme] || null;
        if (inst && inst.init) inst.init(root);
        else if (!inst) FB.el('div', 'ph', root, 'theme "' + theme + '" not available');
      } else if (typeof FB.views[view] === 'function') {
        inst = FB.views[view](root, theme) || null;
      } else {
        FB.el('div', 'ph', root, 'view "' + view + '" not available');
      }
    } catch (e) { if (window.console) console.error(e); }
    insts[key] = inst || {};
    return insts[key];
  }

  function render() {
    stage.classList.toggle('reconnecting', !!model.reconnecting);
    var plane = selection && liveAircraft(selection.id);
    if (!plane) selection = null;
    var selected = plane && FB.viewOrder[viewIdx] === 'closest';
    closestBtn.hidden = !selected;
    if (active && active.render) active.render(selected ? firstPageModel(plane) : model);
    if (FB.takeover) FB.takeover.update(model);
  }

  function show(opts) {
    opts = opts || {};
    var view = FB.viewOrder[viewIdx], theme = FB.order[themeIdx];
    var inst = instance(view, theme), key = view + ':' + theme;
    for (var k in roots) roots[k].classList.toggle('active', k === key);
    active = inst;
    stage.setAttribute('data-theme', theme);
    stage.setAttribute('data-view', view);
    if (active.show) active.show();
    clockText = null; updateClock();
    render();
    if (opts.flash) flashDots();
    if (wantsAll()) pollNow();
  }

  function showView(idx, opts) {
    opts = opts || {};
    viewIdx = (idx + FB.viewOrder.length) % FB.viewOrder.length;
    show(opts);
    if (opts.persist) store('view', FB.viewOrder[viewIdx]);
  }
  function showTheme(idx, opts) {
    opts = opts || {};
    themeIdx = (idx + FB.order.length) % FB.order.length;
    show(opts);
    if (opts.persist) store('theme', FB.order[themeIdx]);
  }

  var dotsTimer = 0;
  function flashDots() {
    for (var i = 0; i < dotsEl.children.length; i++) dotsEl.children[i].classList.toggle('on', i === viewIdx);
    dotsEl.classList.add('show');
    clearTimeout(dotsTimer);
    dotsTimer = setTimeout(function () { dotsEl.classList.remove('show'); }, 2200);
  }

  /* one 1 s timer drives every clock; views only get called when the minute changes */
  var clockText = null;
  function updateClock() {
    var t = FB.fmt.clock(new Date());
    if (t === clockText) return;
    clockText = t;
    if (active && active.clock) active.clock(t);
  }
  setInterval(updateClock, 1000);

  function stepView(delta) { showView(viewIdx + delta, { persist: true, flash: true }); }
  function stepTheme() { showTheme(themeIdx + 1, { persist: true }); }

  /* ---- input: swipe / tap / keys ----------------------------------------- */
  var down = null;
  stage.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (FB.takeover && FB.takeover.visible()) return;   // a takeover owns the screen until it is tapped away
    if (e.target.closest && e.target.closest('button, [data-tap]')) return;   // taps belong to the view
    var target = e.target.closest && e.target.closest('[data-aircraft-id]');
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(),
      aircraft: target && target.getAttribute('data-aircraft-id') };
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  // Once a drag starts it cannot turn back into a tap, even if it ends where it began.
  function moved(e) {
    var dx = e.clientX - down.x, dy = e.clientY - down.y;
    return dx * dx + dy * dy > 8 * 8;
  }
  stage.addEventListener('pointermove', function (e) {
    if (down && down.id === e.pointerId && down.aircraft && moved(e)) down.aircraft = null;
  });
  stage.addEventListener('pointerup', function (e) {
    if (!down || down.id !== e.pointerId) return;
    var dx = e.clientX - down.x, dy = e.clientY - down.y;
    var tap = down.aircraft && !moved(e) && Date.now() - down.t < 500 ? down.aircraft : null;
    down = null;
    if (FB.takeover && FB.takeover.visible()) return;
    if (tap) return FB.selectAircraft(tap);
    var scale = Math.min(window.innerWidth / 1024, window.innerHeight / 600);
    var swipeMin = 45 * Math.max(scale, 0.5);
    if (Math.abs(dx) >= swipeMin && Math.abs(dx) > Math.abs(dy) * 1.3) stepView(dx < 0 ? 1 : -1);
  });
  stage.addEventListener('pointercancel', function () { down = null; });
  stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('selectstart', function (e) { e.preventDefault(); });
  window.addEventListener('keydown', function (e) {
    if (FB.takeover && FB.takeover.visible()) return;
    if (e.key === 'ArrowRight') { stepView(1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { stepView(-1); e.preventDefault(); }
    else if (e.key === 't' || e.key === 'T') { stepTheme(); e.preventDefault(); }
  });

  /* show the mouse pointer only while a real mouse is being used (desktop) */
  var cursorTimer = 0;
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    if (!document.body.classList.contains('mouse-active')) document.body.classList.add('mouse-active');
    clearTimeout(cursorTimer);
    cursorTimer = setTimeout(function () { document.body.classList.remove('mouse-active'); }, 2500);
  });

  /* ---- data source ---------------------------------------------------------- */
  function pollLoop() {
    inflight = true;
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timeout = setTimeout(function () { if (ctl) ctl.abort(); }, FETCH_TIMEOUT_MS);
    var range = wantsAll() ? Math.max(rangeMi, selection ? selection.range : 0) : 0;
    fetch('api/state' + (range ? '?range=' + range : ''), { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (s) { clearTimeout(timeout); return { ok: true, s: s }; },
            function () { clearTimeout(timeout); return { ok: false }; })
      .then(function (res) {
        // A narrower request started before the tap cannot tell us the plane disappeared.
        if (res.ok && selection && range < selection.range) return;
        safely(res.ok ? applyState : failed, res.s);
      })
      .then(function () { inflight = false; pollTimer = setTimeout(pollLoop, POLL_MS); });   // always, even if a render threw
  }
  var pollTimer = 0, polling = false, inflight = false;
  function pollNow() { if (!polling || inflight) return; clearTimeout(pollTimer); pollLoop(); }

  /* a theme throwing while rendering must never stop the data loop on an unattended kiosk */
  function safely(fn, arg) {
    try { fn(arg); } catch (e) { if (window.console) console.error(e); }
  }

  var demoAlertKind = params.get('alert'), demoAlert = null;
  function withFollow(st) {
    if (demoAlertKind) { demoAlert = demoAlert || FB.demo.alert(demoAlertKind); st.alert = demoAlert; } st.follow = demoFollow ? FB.demo.follow(demoFollow) : null; return st; }

  function demoLoop() {
    var hold = params.get('hold');
    var n = FB.demo.count;
    if (hold !== null && /^\d+$/.test(hold)) {
      safely(applyState, withFollow(FB.demo.state(Math.min(parseInt(hold, 10), n - 1))));
      return;
    }
    var tick = 0;
    (function next() {
      safely(applyState, withFollow(FB.demo.state(Math.floor(tick / 2) % n, tick)));  // new sample every ~8 s, numbers drift every 4 s
      tick++;
      setTimeout(next, 4000);
    })();
  }

  /* debug/test hooks (also handy from the browser console) */
  FB.applyState = applyState;
  FB.setOffline = failed;
  FB.stepView = stepView;
  FB.stepTheme = stepTheme;
  FB.showView = function (i) { showView(i, { flash: true }); };

  /* ---- boot ------------------------------------------------------------------ */
  closestBtn.addEventListener('click', function () { selection = null; render(); });
  var themeBtn = document.getElementById('themebtn');
  themeBtn.addEventListener('click', stepTheme);
  var startTheme = FB.order.indexOf(params.get('theme') || recall('theme'));
  var startView = FB.viewOrder.indexOf(params.get('view') || recall('view'));
  themeIdx = startTheme < 0 ? FB.order.indexOf('ace') : startTheme;
  viewIdx = startView < 0 ? 0 : startView;
  /* a view failing to start must not stop the data loop (nobody is there to reload the page) */
  try { show({ flash: true }); } catch (e) { if (window.console) console.error(e); }
  if (params.get('demo')) demoLoop(); else { polling = true; pollLoop(); }
})();
