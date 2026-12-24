/* Flightboard's Cube Corner LAB page: Cube Lab's cube, flat move map and chunked algorithms on the 1024x600 stage.
   The other modules in this folder are Cube Lab's, unchanged; this file and css/cube-lab.css are the integration
   (the wiring follows Cube Lab's own app.js, minus its iPad layout, library, learn and offline pages).
   The tree is built once (first attach) and moved into whichever theme is showing, so state is kept.
   Pointer input: the 3D canvas and the flat map sit inside [data-tap], so app.js's swipe-to-change-view handler
   leaves them alone. The stage is scaled with a CSS transform, but both Cube Lab hit tests (canvas drag, SVG tap)
   work in getBoundingClientRect() space, which is the scaled space, so they stay aligned at any scale. */
import { Cube, CubeRenderer, COLORS, parseAlgorithm, invertAlgorithm, moveInfo, caseSVG } from './cube.js';
import { BY_ID, casesForSet, groupFor, setupFor, targetMessage, chunkAlgorithm, randomScramble } from './training.js';
import { PATTERNS } from './f2l-patterns.js';
import { BEGINNER_LESSONS } from './beginner.js';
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
/* The sets offered here (ids are Cube Lab's SETS ids). The combined two-look sheet and the 65-pattern catalogue stay out:
   the first duplicates the two 2-look sets, and patterns are reachable by tapping a block name. */
const SETS = [
  { id: 'Beginner', label: 'BEGINNER', name: 'Beginner method' }, { id: '2look-oll', label: '2-LOOK OLL', name: '2-look OLL' },
  { id: '2look-pll', label: '2-LOOK PLL', name: '2-look PLL' }, { id: 'OLL', label: 'OLL', name: 'Full OLL' },
  { id: 'PLL', label: 'PLL', name: 'Full PLL' }, { id: 'F2L', label: 'F2L', name: 'F2L' },
];
const KEY = 'flightboard.cubelab.';
const recall = k => { try { return localStorage.getItem(KEY + k); } catch (e) { return null; } };
const store = (k, v) => { try { localStorage.setItem(KEY + k, v); } catch (e) { /* private mode */ } };
const pretty = t => String(t).replaceAll("'", '′');
const NAMING = { common: 'Common name', variant: 'Pattern variant', descriptive: 'Descriptive name' };
const NAMING_NOTE = {
  common: 'This is an established cubing name.',
  variant: 'This is a version of a familiar pattern with different faces or turn directions.',
  descriptive: 'This is a descriptive learning label used in Cube Lab.',
};
const caseLabel = c => c.stage === 'Beginner' ? 'Step ' + (BEGINNER_LESSONS.find(l => l.id === c.lessonId)?.number || c.number)
  : c.stage === 'F2L' ? 'F2L ' + String(c.number).padStart(2, '0') : c.stage === 'OLL' ? 'OLL ' + c.number
  : c.stage === '2-look OLL' ? 'Edges' : c.shortName + ' perm';

const cube = new Cube();
const S = {
  set: '2look-oll', current: null, tokens: [], step: 0, base: null, chunks: [], pop: null,
  free: false, history: [], scramble: [], userFrom: 0, lastCase: null,
  playing: false, busy: false, epoch: 0, speed: 1, visual: 'both',
};
const diagrams = new Map();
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
  S.current = c; S.lastCase = c.id; S.free = false;
  S.tokens = parseAlgorithm(c.alg); S.step = 0; S.pop = null; S.history = []; S.scramble = []; S.userFrom = 0;
  S.chunks = chunkAlgorithm(S.tokens);
  store('set', S.set); store('case', c.id);
  moveMap.resetTracking();
  cube.setState(setupFor(c, S.set).getState()); S.base = cube.getState();
  renderer.setCube(cube); renderer.resetView();
  renderCase();
  renderAll();
  renderSets();
  renderFree();
}
function selectSet(id) {
  S.set = id; renderSets(); renderList();
  loadCase(casesForSet(id)[0].id);
}
function jumpTo(step) {
  if (S.free) return;
  stopPlayback();
  cube.setState(S.base); cube.applyAlgorithm(S.tokens.slice(0, step));
  renderer.setCube(cube); S.step = step; renderAll();
}
function restart() {
  if (!S.base || S.free) return;
  stopPlayback(); cube.setState(S.base); renderer.setCube(cube); S.step = 0; renderAll();
}

/* Free play: any move from the pad, undo, reset to solved, or a 22-move scramble (starts solved, like Cube Lab). */
function enterFree(reset) {
  stopPlayback();
  S.free = true; S.current = null; S.tokens = []; S.chunks = []; S.step = 0; S.history = []; S.scramble = []; S.userFrom = 0;
  if (reset) { cube.reset(); moveMap.resetTracking(); }
  S.base = cube.getState();
  renderer.setCube(cube); renderer.resetView();
  closePop(); markCase(); renderSets(); renderFree(); renderAll();
}
function scramble() {
  enterFree(true);
  const moves = randomScramble();
  cube.applyAlgorithm(moves);
  S.history = [...moves]; S.scramble = [...moves]; S.userFrom = moves.length;
  renderer.draw(); renderFree(); renderAll();
}
async function manualMove(token) {
  if (S.busy) return;
  if (!S.free) enterFree(false);
  const epoch = S.epoch;
  S.busy = true; renderAll(); renderFree();
  const completed = await renderer.turn(token, 270 / S.speed);
  if (epoch !== S.epoch) return;
  S.busy = false;
  if (completed !== false) S.history.push(token);
  renderFree(); renderAll();
}
async function undoMove() {
  if (S.busy || !S.free || !S.history.length) return;
  const epoch = S.epoch;
  S.busy = true; renderAll(); renderFree();
  const completed = await renderer.turn(invertAlgorithm([S.history[S.history.length - 1]])[0], 250 / S.speed);
  if (epoch !== S.epoch) return;
  S.busy = false;
  if (completed !== false) { S.history.pop(); S.userFrom = Math.min(S.userFrom, S.history.length); }
  renderFree(); renderAll();
}
async function advance(back = false) {
  if (S.busy || S.free || (!back && S.step >= S.tokens.length) || (back && S.step === 0)) return;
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
  if (S.free || !S.tokens.length) return;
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
    state: cube.getState(), nextToken: S.free ? null : S.tokens[S.step] || null,
    nextLabel: S.free ? 'Explore a turn' : S.step < S.tokens.length ? 'Next move' : 'Sequence complete',
    busy: S.busy, sequence: S.tokens, step: S.step, free: S.free,
  });
}
function renderTransport() {
  const none = S.free || !S.tokens.length;
  ui.play.innerHTML = icon(S.playing ? 'pause' : 'play');
  ui.play.setAttribute('aria-label', S.playing ? 'Pause' : 'Play algorithm');
  ui.play.disabled = none;
  ui.back.disabled = none || S.step === 0 || S.busy;
  ui.next.disabled = none || S.step >= S.tokens.length || S.busy;
  ui.restart.disabled = none;
  ui.pos.textContent = S.free ? 'FREE PLAY' : S.step + ' / ' + S.tokens.length;
  ui.speed.textContent = S.speed + '×';
}
function renderAll() {
  renderTransport();
  syncMoveMap();
  renderProgress();
}

/* ---- right pane: sets, case list, chunked algorithm ---- */
function diagram(c, size) {
  const key = c.id + '|' + S.set + '|' + size;
  if (!diagrams.has(key)) diagrams.set(key, caseSVG(setupFor(c, S.set), { stage: c.diagramStage || (c.stage === '2-look OLL' ? 'OLL' : c.stage), size }));
  return diagrams.get(key);
}
function renderSets() {
  for (const [id, b] of ui.setBtns) b.classList.toggle('on', !S.free && id === S.set);
}
function renderList() {
  ui.list.textContent = '';
  let last = '';
  for (const c of casesForSet(S.set)) {
    const group = groupFor(c, S.set);
    if (group !== last) { E('div', 'lab-group', ui.list, group); last = group; }
    const row = E('button', 'lab-case', ui.list);
    row.type = 'button'; row.dataset.case = c.id; row.setAttribute('aria-label', 'Practice ' + c.name);
    E('span', 'lab-thumb', row).innerHTML = diagram(c, 40);
    const info = E('span', 'lab-cinfo', row);
    E('strong', '', info, c.name);
    E('small', '', info, caseLabel(c) + ' · ' + parseAlgorithm(c.alg).length + ' moves');
  }
  markCase();
}
function markCase() {
  let active = null;
  for (const row of ui.list.querySelectorAll('.lab-case')) {
    const on = !!S.current && row.dataset.case === S.current.id;
    row.classList.toggle('on', on);
    if (on) active = row;
  }
  if (active) {                                   // scroll the list itself (scrollIntoView could also move the stage)
    const a = active.offsetTop, h = active.offsetHeight, list = ui.list;
    if (a < list.scrollTop) list.scrollTop = a - 4;
    else if (a + h > list.scrollTop + list.clientHeight) list.scrollTop = a + h - list.clientHeight + 4;
  }
}
/* Algorithm blocks: each named pattern is one block (moves + name). Runs of single moves between patterns share
   one "single moves" block, and the readout line says what the current move does. */
function renderCase() {
  const c = S.current;
  markCase();
  ui.title.textContent = c.name;
  ui.recipe.textContent = c.recipe || '';
  ui.recipe.hidden = !c.recipe;
  ui.recog.textContent = c.recognition || '';
  ui.chunks.textContent = '';
  let loose = null;
  for (const chunk of S.chunks) {
    if (!chunk.named) {
      if (!loose) {
        loose = E('div', 'lab-blk loose', ui.chunks);
        loose.moves = E('div', 'lab-moves', loose);
        E('span', 'lab-bname dim', loose, 'single moves');
      }
    } else loose = null;
    const blk = chunk.named ? E('div', 'lab-blk named', ui.chunks) : loose;
    const moves = chunk.named ? E('div', 'lab-moves', blk) : loose.moves;
    chunk.tokens.forEach((t, j) => {
      const b = E('button', 'lab-mv', moves, pretty(t));
      b.type = 'button'; b.dataset.step = chunk.start + j + 1;
      b.setAttribute('aria-label', 'Move ' + (chunk.start + j + 1) + ': ' + moveInfo(t));
    });
    if (chunk.named) {
      const name = E('button', 'lab-bname', blk, chunk.name);
      name.type = 'button'; name.dataset.chunk = chunk.start;
      name.setAttribute('aria-label', 'What is ' + chunk.name + '?');
    }
  }
  closePop();
}
function renderProgress() {
  if (S.free || !S.current) return;
  const n = S.tokens.length;
  ui.chunks.querySelectorAll('.lab-mv').forEach(b => {
    const i = Number(b.dataset.step);               // 1-based move number
    b.classList.toggle('done', i <= S.step);
    b.classList.toggle('current', i === S.step);
    b.classList.toggle('next', i === S.step + 1);
  });
  ui.where.textContent = 'MOVE ' + S.step + ' / ' + n;
  ui.what.textContent = S.step === n && n ? targetMessage(S.current, S.set)
    : S.step ? moveInfo(S.tokens[S.step - 1]) : 'Tap a move to jump to it, or press play.';
}
function renderFree() {
  ui.list.parentNode.hidden = S.free; ui.card.hidden = S.free; ui.free.hidden = !S.free;
  if (!S.free) return;
  const own = S.history.slice(S.userFrom);
  const solved = cube.isSolved();
  ui.freeTitle.textContent = S.scramble.length ? 'Scrambled cube' : 'Free play';
  ui.freeState.textContent = solved ? 'SOLVED' : own.length + (own.length === 1 ? ' MOVE' : ' MOVES');
  ui.freeState.classList.toggle('ok', solved);
  ui.scrambleBox.hidden = !S.scramble.length;
  ui.scrambleSeq.textContent = S.scramble.map(pretty).join(' ');
  ui.mine.textContent = own.length ? own.slice(-24).map(pretty).join(' ') : (S.scramble.length ? 'Turn a face below, or tap a sticker in the flat map to follow it.' : 'Solved cube. Turn any face below.');
  ui.undo.disabled = S.busy || !S.history.length;
  ui.freeBtns.querySelectorAll('.lab-pad button').forEach(b => { b.disabled = S.busy; });
}
function showPop(start) {
  const chunk = S.chunks.find(c => c.start === start);
  if (!chunk) return;
  S.pop = start;
  const p = chunk.id ? PATTERNS.find(x => x.id === chunk.id) : null;
  const pop = ui.pop;
  pop.textContent = '';
  const head = E('div', 'lab-pophead', pop);
  E('b', '', head, chunk.name);
  const x = E('button', 'lab-popx', head, '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', closePop);
  E('div', 'lab-popkind', pop, (p ? NAMING[p.naming] || NAMING.descriptive : 'Single move') + (p && (p.family || p.group) ? ' · ' + (p.family || p.group) : ''));
  E('div', 'lab-popmoves', pop, chunk.tokens.map(pretty).join(' '));
  E('p', '', pop, p ? (p.nameNote || NAMING_NOTE[p.naming] || NAMING_NOTE.descriptive) : 'A descriptive move label, not a named multi-move pattern.');
  if (p && p.recognition) E('p', '', pop, p.recognition);
  if (p && p.tip) E('p', '', pop, p.tip);
  const go = E('button', 'lab-popgo', pop, 'START AT THIS BLOCK'); go.type = 'button';
  go.addEventListener('click', () => { closePop(); jumpTo(start); });
  pop.hidden = false;
}
function closePop() { S.pop = null; if (ui.pop) ui.pop.hidden = true; }
function setVisual(mode) {
  S.visual = ['3d', 'flat', 'both'].includes(mode) ? mode : 'both';
  store('visual', S.visual);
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
  const el = E('div', 'cublab');
  const left = E('section', 'lab-vis', el);
  const top = E('div', 'lab-top', left);
  ui.seg = FB.vx.segment(top, 'lab-seg', [{ v: '3d', label: '3D' }, { v: 'flat', label: 'FLAT' }, { v: 'both', label: 'BOTH' }], S.visual, setVisual);
  ui.scr = button(top, 'lab-act lab-scramble', 'Scramble the cube with 22 random moves', scramble); ui.scr.textContent = 'SCRAMBLE';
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
    S.speed = SPEEDS[(SPEEDS.indexOf(S.speed) + 1) % SPEEDS.length]; store('speed', S.speed); renderTransport();
  });
  const right = E('section', 'lab-alg', el);
  const sets = E('div', 'lab-sets', right);
  ui.setBtns = new Map();
  for (const set of SETS) {
    const b = E('button', 'lab-set', sets, set.label); b.type = 'button';
    b.setAttribute('aria-label', set.name + ', ' + casesForSet(set.id).length + ' cases');
    b.addEventListener('click', () => { if (set.id !== S.set) selectSet(set.id); });
    ui.setBtns.set(set.id, b);
  }
  const listwrap = E('div', 'lab-listwrap', right);
  ui.list = E('div', 'lab-list', listwrap);
  ui.list.setAttribute('data-tap', '');             // a scrollable list: dragging it scrolls instead of swiping views
  ui.list.addEventListener('click', e => { const b = e.target.closest('[data-case]'); if (b) loadCase(b.dataset.case); });
  ui.pop = E('div', 'lab-pop', right); ui.pop.hidden = true;
  const card = ui.card = E('div', 'lab-card', right);
  card.setAttribute('data-tap', '');                // scrollable: horizontal drags here must not flip views
  const head = E('div', 'lab-chead', card);
  ui.title = E('b', 'lab-ctitle', head);
  ui.where = E('span', 'lab-where', head);
  ui.recipe = E('div', 'lab-recipe', card);
  ui.chunks = E('div', 'lab-chunks', card);
  ui.chunks.addEventListener('click', e => {
    const mv = e.target.closest('[data-step]'), nm = e.target.closest('[data-chunk]');
    if (mv) jumpTo(Number(mv.dataset.step));
    else if (nm) { const start = Number(nm.dataset.chunk); if (S.pop === start) closePop(); else showPop(start); }
  });
  ui.what = E('div', 'lab-what', card);
  E('div', 'lab-look', card, 'WHAT TO LOOK FOR');
  ui.recog = E('div', 'lab-recog', card);

  const free = ui.free = E('div', 'lab-free', right);
  free.hidden = true;
  free.setAttribute('data-tap', '');
  const fh = E('div', 'lab-chead', free);
  ui.freeTitle = E('b', 'lab-ctitle', fh);
  ui.freeState = E('span', 'lab-where', fh);
  ui.scrambleBox = E('div', 'lab-scr', free);
  E('div', 'lab-look', ui.scrambleBox, '22-MOVE SCRAMBLE (STARTED FROM SOLVED)');
  ui.scrambleSeq = E('div', 'lab-seq', ui.scrambleBox);
  E('div', 'lab-look', free, 'YOUR MOVES');
  ui.mine = E('div', 'lab-seq mine', free);
  ui.freeBtns = E('div', 'lab-free-pad', free);
  const padWrap = E('div', 'lab-pad', ui.freeBtns);
  for (const face of ['U', 'R', 'F', 'D', 'L', 'B']) {
    const col = E('div', 'lab-padcol', padWrap);
    col.style.setProperty('--face', COLORS[face]);
    for (const suffix of ['', "'", '2']) {
      const token = face + suffix;
      const b = E('button', 'lab-pm', col, pretty(token)); b.type = 'button';
      b.setAttribute('aria-label', moveInfo(token));
      b.addEventListener('click', () => manualMove(token));
    }
  }
  const acts = E('div', 'lab-acts', free);
  ui.undo = button(acts, 'lab-act', 'Undo the last move', undoMove); ui.undo.textContent = 'UNDO';
  button(acts, 'lab-act', 'Reset to a solved cube', () => enterFree(true)).textContent = 'SOLVED CUBE';
  ui.back2 = button(acts, 'lab-act', 'Back to the case list', () => loadCase(S.lastCase)); ui.back2.textContent = 'BACK TO CASES';

  moveMap = new MoveMap(flat, { onTrackChange: index => renderer && renderer.setTrackedSticker(index) });
  renderer = new CubeRenderer(ui.canvas, cube, {
    onTurnStart: (token, before) => moveMap.beginTurn(token, before),
    onTurnProgress: ({ eased }) => moveMap.setProgress(eased),
    onMove: () => moveMap.finishTurn(cube.getState()),
  });
  // The stage is scaled by a CSS transform, which ResizeObserver does not see.
  window.addEventListener('resize', resize);
  return el;
}

/* Move the Lab into `parent` (a theme's LAB host). Safe to call on every show. */
export function attach(parent) {
  if (!root) {
    const speed = Number(recall('speed')), visual = recall('visual');
    if (SPEEDS.includes(speed)) S.speed = speed;
    if (['3d', 'flat', 'both'].includes(visual)) S.visual = visual;
    let el = null;
    try {
      el = build();
      initState();
    } catch (e) {                 // leave nothing half-built behind; the caller shows its error panel
      window.removeEventListener('resize', resize);
      if (renderer) renderer.destroy();
      renderer = null; moveMap = null;
      throw e;
    }
    root = el;
  }
  for (const child of [...parent.children]) if (child !== root) child.remove();
  if (root.parentNode !== parent) parent.appendChild(root);
  resize();
}
function initState() {
  const set = recall('set'), id = recall('case');
  if (SETS.some(x => x.id === set)) S.set = set;
  const cases = casesForSet(S.set);
  renderSets(); renderList();
  loadCase((cases.find(c => c.id === id) || cases[0]).id);
  setVisual(S.visual);
}
