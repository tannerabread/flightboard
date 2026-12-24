import test from 'node:test';
import assert from 'node:assert/strict';
import { Cube, CubeRenderer } from '../../web/cube-lab/cube.js';

function fakeFrames(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame');
  let frames = [];
  let nextId = 1;
  Object.defineProperty(globalThis, 'requestAnimationFrame', {
    configurable: true,
    writable: true,
    value(callback) { frames.push(callback); return nextId++; },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'requestAnimationFrame', previous);
    else delete globalThis.requestAnimationFrame;
  });
  return {
    tick(time) {
      const pending = frames;
      frames = [];
      pending.forEach(callback => callback(time));
    },
    get pending() { return frames.length; },
  };
}

function fixture() {
  const renderer = Object.create(CubeRenderer.prototype);
  renderer.cube = new Cube();
  renderer._generation = 0;
  renderer._chain = Promise.resolve();
  renderer.animation = null;
  const events = [];
  const draws = [];
  renderer.draw = () => draws.push({ state: renderer.cube.getState(), animation: renderer.animation });
  renderer.options = {
    onTurnStart(token, beforeState) {
      events.push({ type: 'start', token, beforeState, state: renderer.cube.getState() });
    },
    onTurnProgress({ progress, eased }) {
      events.push({ type: 'progress', progress, eased, state: renderer.cube.getState(), animation: renderer.animation });
    },
    onMove(token) {
      events.push({ type: 'move', token, state: renderer.cube.getState(), animation: renderer.animation });
    },
  };
  return { renderer, events, draws };
}

test('An immediate turn publishes a detached start snapshot, final progress, then the committed move', async t => {
  const frames = fakeFrames(t);
  const { renderer, events } = fixture();
  const before = renderer.cube.getState();
  const after = new Cube(before).apply('R').getState();
  assert.equal(await renderer.turn('R', 0), true);
  assert.deepEqual(events.map(event => event.type), ['start', 'progress', 'move']);
  assert.equal(events[0].token, 'R');
  assert.deepEqual(events[0].beforeState, before);
  assert.notEqual(events[0].beforeState[0].p, renderer.cube.stickers[0].p);
  assert.notEqual(events[0].beforeState[0].n, renderer.cube.stickers[0].n);
  assert.deepEqual(events[1].state, before, 'progress describes motion before the atomic model commit');
  assert.equal(events[1].progress, 1);
  assert.equal(events[1].eased, 1);
  assert.deepEqual(events[2].state, after);
  assert.deepEqual(renderer.cube.getState(), after);
  assert.equal(events[2].animation, null);
  assert.equal(frames.pending, 0, 'zero-duration turns do not leave a second animation queued');
});

test('Animated turns keep one pre-turn state while synchronized progress reaches the exact endpoint', async t => {
  const frames = fakeFrames(t);
  const { renderer, events, draws } = fixture();
  const before = renderer.cube.getState();
  const turn = renderer.turn('R', 100);
  await Promise.resolve();
  assert.deepEqual(events.map(event => event.type), ['start']);
  for (const time of [1000, 1025, 1050, 1075, 1100]) frames.tick(time);
  assert.equal(await turn, true);
  const progress = events.filter(event => event.type === 'progress');
  assert.deepEqual(progress.map(event => event.progress), [0, .25, .5, .75, 1]);
  assert.deepEqual(progress.map(event => event.eased), [0, .0625, .5, .9375, 1]);
  for (const event of progress) {
    assert.deepEqual(event.state, before, 'the graph and 3D renderer use the same unchanged source state');
    assert.equal(event.animation.token, 'R');
    assert.equal(event.animation.currentAngle, -Math.PI / 2 * event.eased);
  }
  assert.deepEqual(events.map(event => event.type), ['start', 'progress', 'progress', 'progress', 'progress', 'progress', 'move']);
  assert.deepEqual(events[0].beforeState, before, 'the retained source snapshot survives the completed turn');
  assert.deepEqual(events.at(-1).state, new Cube(before).apply('R').getState());
  assert.equal(renderer.animation, null);
  assert.equal(draws.at(-1).animation, null, 'the completed frame displays the committed cube');
  assert.equal(frames.pending, 0);
});

test('Canceling halfway discards the incomplete turn and never publishes a committed-move hook', async t => {
  const frames = fakeFrames(t);
  const { renderer, events, draws } = fixture();
  const before = renderer.cube.getState();
  const turn = renderer.turn('F', 100);
  await Promise.resolve();
  frames.tick(0);
  frames.tick(50);
  assert.notEqual(renderer.animation, null);
  renderer.cancelAnimation();
  assert.equal(renderer.animation, null);
  assert.deepEqual(draws.at(-1).state, before, 'cancel redraws the source state rather than a partly committed move');
  frames.tick(100);
  assert.equal(await turn, false);
  assert.deepEqual(renderer.cube.getState(), before);
  assert.deepEqual(events.map(event => event.type), ['start', 'progress', 'progress']);
  assert.equal(events.filter(event => event.type === 'move').length, 0);
  assert.equal(frames.pending, 0);
});

test('Restarting after cancellation cannot replay a stale turn or its previously queued successor', async t => {
  const frames = fakeFrames(t);
  const { renderer, events } = fixture();
  const before = renderer.cube.getState();
  const canceled = renderer.turn('R', 100);
  const staleSuccessor = renderer.turn('F', 100);
  await Promise.resolve();
  frames.tick(0);
  frames.tick(50);
  renderer.cancelAnimation();
  const restarted = renderer.turn('U', 100);
  await Promise.resolve();
  frames.tick(100);
  assert.equal(await canceled, false);
  assert.equal(await staleSuccessor, false);
  frames.tick(200);
  assert.equal(await restarted, true);
  assert.deepEqual(events.filter(event => event.type === 'start').map(event => event.token), ['R', 'U']);
  assert.deepEqual(events.filter(event => event.type === 'move').map(event => event.token), ['U']);
  assert.deepEqual(renderer.cube.getState(), new Cube(before).apply('U').getState());
  assert.equal(frames.pending, 0, 'the old queue cannot schedule a late phantom animation');
});

test('Reduced motion retains the same hook contract without scheduling animation frames', async t => {
  const frames = fakeFrames(t);
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const queried = [];
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: { matchMedia(query) { queried.push(query); return { matches: true }; } },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'window', previous);
    else delete globalThis.window;
  });
  const { renderer, events } = fixture();
  assert.equal(await renderer.turn('Rw', 400), true);
  assert.deepEqual(queried, ['(prefers-reduced-motion: reduce)']);
  assert.deepEqual(events.map(event => event.type), ['start', 'progress', 'move']);
  assert.equal(events[0].token, 'r', 'both views receive the same canonical move');
  assert.equal(events[2].token, 'r');
  assert.deepEqual(renderer.cube.getState(), new Cube().apply('r').getState());
  assert.equal(frames.pending, 0);
});
