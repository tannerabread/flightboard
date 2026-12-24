/* Flightboard's Cube Corner LAB page: Cube Lab's cube, flat move map and chunked algorithms on the 1024x600 stage.
   The other modules in this folder are Cube Lab's, unchanged; this file and css/cube-lab.css are the integration
   (the wiring follows Cube Lab's own app.js, minus its iPad layout, library, learn and offline pages).
   The tree is built once (first attach) and moved into whichever theme is showing, so state is kept.
   Pointer input: the 3D canvas and the flat map sit inside [data-tap], so app.js's swipe-to-change-view handler
   leaves them alone. The stage is scaled with a CSS transform, but both Cube Lab hit tests (canvas drag, SVG tap)
   work in getBoundingClientRect() space, which is the scaled space, so they stay aligned at any scale. */
import { Cube, CubeRenderer, parseAlgorithm, invertAlgorithm } from './cube.js';
import { BY_ID, casesForSet, setupFor } from './training.js';
import { MoveMap } from './move-map.js';

const FB = window.FB;
const E = (tag, cls, parent, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  if (parent) parent.appendChild(el);
  return el;
};
const ICONS = {
  restart: '<path d="M5 5h3v14H5zM20 5v14L9 12z"/>', back: '<path d="M18 5v14L8 12z"/>',
  next: '<path d="M6 5v14l10-7z"/>', play: '<path d="M7 4v16l13-8z"/>', pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const SPEEDS = [0.5, 0.75, 1, 1.5, 2];

const cube = new Cube();
const S = {
  set: '2look-oll', current: null, tokens: [], step: 0, base: null,
  playing: false, busy: false, epoch: 0, speed: 1, visual: 'both',
};
const ui = {};
let root = null, renderer = null, moveMap = null;

/* ---- engine ---------------------------------------------------------------- */
function stopPlayback() {
  S.playing = false; S.epoch++;
  renderer.cancelAnimation(); moveMap.cancelTurn(cube.getState());
  S.busy = false; renderAll();
}
function loadCase(id) {
  const c = BY_ID.get(id);
  if (!c) return;
  stopPlayback();
  S.current = c; S.tokens = parseAlgorithm(c.alg); S.step = 0;
  moveMap.resetTracking();
  cube.setState(setupFor(c, S.set).getState()); S.base = cube.getState();
  renderer.setCube(cube); renderer.resetView();
  renderAll();
}
function restart() {
  if (!S.base) return;
  stopPlayback(); cube.setState(S.base); renderer.setCube(cube); S.step = 0; renderAll();
}
async function advance(back = false) {
  if (S.busy || (!back && S.step >= S.tokens.length) || (back && S.step === 0)) return;
  const epoch = S.epoch;
  S.busy = true; renderAll();
  const token = back ? invertAlgorithm([S.tokens[S.step - 1]])[0] : S.tokens[S.step];
  const completed = await renderer.turn(token, 350 / S.speed);
  if (epoch !== S.epoch) return;
  S.busy = false;
  if (completed !== false) S.step += back ? -1 : 1;
  renderAll();
}
async function play() {
  if (!S.tokens.length) return;
  if (S.playing) { stopPlayback(); return; }
  if (S.busy) stopPlayback();
  if (S.step >= S.tokens.length) restart();
  S.playing = true;
  const epoch = S.epoch;
  renderAll();
  while (S.playing && S.epoch === epoch && S.step < S.tokens.length) {
    if (!root.offsetWidth) { stopPlayback(); return; }          // the page was switched away mid-play
    await advance();
    if (S.playing && S.epoch === epoch) await new Promise(r => setTimeout(r, 120 / S.speed));
  }
  if (S.epoch === epoch) { S.playing = false; renderAll(); }
}

/* ---- rendering --------------------------------------------------------------- */
function syncMoveMap() {
  moveMap.setContext({
    state: cube.getState(), nextToken: S.tokens[S.step] || null,
    nextLabel: S.step < S.tokens.length ? 'Next move' : 'Sequence complete',
    busy: S.busy, sequence: S.tokens, step: S.step, free: false,
  });
}
function renderTransport() {
  const none = !S.tokens.length;
  ui.play.innerHTML = icon(S.playing ? 'pause' : 'play');
  ui.play.setAttribute('aria-label', S.playing ? 'Pause' : 'Play algorithm');
  ui.play.disabled = none;
  ui.back.disabled = none || S.step === 0 || S.busy;
  ui.next.disabled = none || S.step >= S.tokens.length || S.busy;
  ui.restart.disabled = none;
  ui.pos.textContent = S.step + ' / ' + S.tokens.length;
  ui.speed.textContent = S.speed + '×';
}
function renderAll() {
  renderTransport();
  syncMoveMap();
}
function setVisual(mode) {
  S.visual = ['3d', 'flat', 'both'].includes(mode) ? mode : 'both';
  ui.seg.set(S.visual);
  ui.stage.className = 'lab-stage show-' + S.visual;
  resize();
}
function resize() {
  requestAnimationFrame(() => { renderer.resize(); moveMap.resize(); });
}

/* ---- DOM ------------------------------------------------------------------------ */
function button(parent, cls, label, onTap) {
  const b = E('button', cls, parent);
  b.type = 'button';
  if (label) b.setAttribute('aria-label', label);
  b.addEventListener('click', onTap);
  return b;
}
function build() {
  root = E('div', 'lab');
  const left = E('section', 'lab-vis', root);
  const top = E('div', 'lab-top', left);
  ui.seg = FB.vx.segment(top, 'lab-seg', [{ v: '3d', label: '3D' }, { v: 'flat', label: 'FLAT' }, { v: 'both', label: 'BOTH' }], S.visual, setVisual);
  ui.stage = E('div', 'lab-stage', left);
  ui.stage.setAttribute('data-tap', '');            // touches in here belong to the Lab, not to swipe-to-change-view
  const wrap3d = E('div', 'lab-3d', ui.stage);
  ui.canvas = E('canvas', 'lab-canvas', wrap3d);
  ui.canvas.setAttribute('aria-label', 'Cube. Drag to turn the view, pinch or scroll to zoom.');
  const flat = E('div', 'lab-flat', ui.stage);
  const xport = E('div', 'lab-xport', left);
  ui.restart = button(xport, 'lab-btn', 'Back to the start', restart); ui.restart.innerHTML = icon('restart');
  ui.back = button(xport, 'lab-btn', 'Step back', () => { stopPlayback(); advance(true); }); ui.back.innerHTML = icon('back');
  ui.play = button(xport, 'lab-btn lab-play', 'Play algorithm', play);
  ui.next = button(xport, 'lab-btn', 'Step forward', () => { stopPlayback(); advance(); }); ui.next.innerHTML = icon('next');
  ui.pos = E('span', 'lab-pos', xport);
  ui.speed = button(xport, 'lab-btn lab-speed', 'Playback speed', () => {
    S.speed = SPEEDS[(SPEEDS.indexOf(S.speed) + 1) % SPEEDS.length]; renderTransport();
  });
  E('section', 'lab-alg', root);

  moveMap = new MoveMap(flat, { onTrackChange: index => renderer && renderer.setTrackedSticker(index) });
  renderer = new CubeRenderer(ui.canvas, cube, {
    onTurnStart: (token, before) => moveMap.beginTurn(token, before),
    onTurnProgress: ({ eased }) => moveMap.setProgress(eased),
    onMove: () => moveMap.finishTurn(cube.getState()),
  });
  // The stage is scaled by a CSS transform, which ResizeObserver does not see.
  window.addEventListener('resize', resize);
}

/* Move the Lab into `parent` (a theme's LAB host). Safe to call on every show. */
export function attach(parent) {
  if (!root) {
    build();
    loadCase(casesForSet(S.set)[0].id);
    setVisual(S.visual);
  }
  for (const child of [...parent.children]) if (child !== root) child.remove();
  if (root.parentNode !== parent) parent.appendChild(root);
  resize();
}
