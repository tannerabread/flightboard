/* App core: stage scaling, polling, state model, theme switching, demo mode. */
(function () {
  'use strict';
  var FB = window.FB;
  var params = new URLSearchParams(location.search);
  var stage = document.getElementById('stage');
  var themesEl = document.getElementById('themes');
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
  var model = { mode: 'starting', message: null, closest: null, others: [], rangeMi: 25, reconnecting: false };
  var lastGoodAt = 0;

  function applyState(s) {
    if (!s || typeof s !== 'object') return failed();
    var closest = s.closest && typeof s.closest === 'object' ? s.closest : null;
    model.others = Array.isArray(s.others) ? s.others.slice(0, 6) : [];
    model.rangeMi = FB.num(s.range_mi) || 25;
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
    if (model.mode === 'aircraft' && Date.now() - lastGoodAt > KEEP_STALE_MS) {
      model.mode = 'error'; model.closest = null; model.others = [];
    }
    if (model.mode === 'error' || model.mode === 'starting') {
      model.mode = 'error';
      model.message = "Can't reach the flight tracker. Trying again…";
    }
    render();
  }

  /* ---- themes ----------------------------------------------------------- */
  var roots = {}, inited = {}, themeIdx = 0, active = null;

  function themeObj() { return FB.themes[FB.order[themeIdx]]; }

  function render() {
    stage.classList.toggle('reconnecting', !!model.reconnecting);
    if (active && active.render) active.render(model);
  }

  function showTheme(idx, opts) {
    opts = opts || {};
    themeIdx = (idx + FB.order.length) % FB.order.length;
    var name = FB.order[themeIdx];
    for (var n in roots) roots[n].classList.toggle('active', n === name);
    if (!roots[name]) {
      roots[name] = FB.el('div', 'theme', themesEl);
      roots[name].id = 'theme-' + name;
      roots[name].classList.add('active');
    }
    var t = FB.themes[name];
    if (!inited[name]) {
      inited[name] = true;
      if (t && t.init) t.init(roots[name]);
      else FB.el('div', 'ph', roots[name], 'theme "' + name + '" not available');
    }
    active = t || null;
    stage.setAttribute('data-theme', name);
    if (active && active.show) active.show();
    clockText = null; updateClock();
    render();
    if (opts.persist) { try { localStorage.setItem('flightboard.theme', name); } catch (e) { /* private mode */ } }
    if (opts.dots) flashDots();
  }

  var dotsTimer = 0;
  function flashDots() {
    for (var i = 0; i < dotsEl.children.length; i++) dotsEl.children[i].classList.toggle('on', i === themeIdx);
    dotsEl.classList.add('show');
    clearTimeout(dotsTimer);
    dotsTimer = setTimeout(function () { dotsEl.classList.remove('show'); }, 1800);
  }

  /* one 1 s timer drives every clock; themes only get called when the minute changes */
  var clockText = null;
  function updateClock() {
    var t = FB.fmt.clock(new Date());
    if (t === clockText) return;
    clockText = t;
    if (active && active.clock) active.clock(t);
  }
  setInterval(updateClock, 1000);

  function step(delta) { showTheme(themeIdx + delta, { persist: true, dots: true }); }

  /* ---- input: swipe / tap / keys ----------------------------------------- */
  var down = null;
  stage.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now() };
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  stage.addEventListener('pointerup', function (e) {
    if (!down || down.id !== e.pointerId) return;
    var dx = e.clientX - down.x, dy = e.clientY - down.y, dt = Date.now() - down.t;
    down = null;
    var scale = Math.min(window.innerWidth / 1024, window.innerHeight / 600);
    var swipeMin = 45 * Math.max(scale, 0.5);
    if (Math.abs(dx) >= swipeMin && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
    else if (Math.abs(dx) < 20 * Math.max(scale, 0.5) && Math.abs(dy) < 20 * Math.max(scale, 0.5) && dt < 900) step(1);
  });
  stage.addEventListener('pointercancel', function () { down = null; });
  stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('selectstart', function (e) { e.preventDefault(); });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { step(1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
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
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timeout = setTimeout(function () { if (ctl) ctl.abort(); }, FETCH_TIMEOUT_MS);
    fetch('api/state', { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (s) { clearTimeout(timeout); return { ok: true, s: s }; },
            function () { clearTimeout(timeout); return { ok: false }; })
      .then(function (res) { safely(res.ok ? applyState : failed, res.s); })
      .then(function () { setTimeout(pollLoop, POLL_MS); });   // always, even if a render threw
  }

  /* a theme throwing while rendering must never stop the data loop on an unattended kiosk */
  function safely(fn, arg) {
    try { fn(arg); } catch (e) { if (window.console) console.error(e); }
  }

  function demoLoop() {
    var hold = params.get('hold');
    var n = FB.demo.count;
    if (hold !== null && /^\d+$/.test(hold)) {
      safely(applyState, FB.demo.state(Math.min(parseInt(hold, 10), n - 1)));
      return;
    }
    var tick = 0;
    (function next() {
      safely(applyState, FB.demo.state(Math.floor(tick / 2) % n, tick));  // new sample every ~8 s, numbers drift every 4 s
      tick++;
      setTimeout(next, 4000);
    })();
  }

  /* debug/test hooks (also handy from the browser console) */
  FB.applyState = applyState;
  FB.setOffline = failed;
  FB.step = step;

  /* ---- boot ------------------------------------------------------------------ */
  var start = params.get('theme'), startIdx = -1;
  if (start) startIdx = FB.order.indexOf(start);
  if (startIdx < 0) {
    try { startIdx = FB.order.indexOf(localStorage.getItem('flightboard.theme')); } catch (e) { startIdx = -1; }
  }
  /* a theme failing to start must not stop the data loop (nobody is there to reload the page) */
  try { showTheme(startIdx < 0 ? 0 : startIdx, {}); } catch (e) { if (window.console) console.error(e); }
  if (params.get('demo')) demoLoop(); else pollLoop();
})();
