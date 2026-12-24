import test from 'node:test';
import assert from 'node:assert/strict';
import { Cube, invertAlgorithm } from '../../web/cube-lab/cube.js';
import { SLOTS, slotId, stateAtSlots, permutationFor, cyclesFor, analyzePermutation, traceSticker } from '../../web/cube-lab/permutation.js';

const ids = SLOTS.map(slot => slot.id);
const identity = Object.fromEntries(ids.map(id => [id, id]));
const indexOf = id => SLOTS.find(slot => slot.id === id).index;

test('Graph nodes identify all 54 external face positions and immutable geometry', () => {
  assert.equal(SLOTS.length, 54);
  assert.equal(new Set(ids).size, 54);
  assert.ok(Object.isFrozen(SLOTS));
  for (const face of ['U', 'R', 'F', 'D', 'L', 'B']) {
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
      const id = `${face}${row * 3 + col + 1}`;
      const slot = SLOTS.find(item => item.id === id);
      assert.equal(slot.row, row);
      assert.equal(slot.col, col);
      assert.equal(slot.face, face);
      assert.equal(slotId(slot), id);
      assert.ok(Object.isFrozen(slot) && Object.isFrozen(slot.p) && Object.isFrozen(slot.n));
    }
  }
  assert.deepEqual(SLOTS.find(slot => slot.id === 'F3').p, [1, 1, 1]);
  assert.deepEqual(SLOTS.find(slot => slot.id === 'B1').p, [1, 1, -1]);
});

test('R arrows follow physical clockwise strip transfers with back-face reversal', () => {
  // WCA notation: R is clockwise as the right face is viewed from outside.
  // https://www.worldcubeassociation.org/regulations/#article-12-notation
  // These expected position cycles are specified independently of Cube.apply.
  const expectedCycles = [
    ['F3', 'U3', 'B7', 'D3'],
    ['F6', 'U6', 'B4', 'D6'],
    ['F9', 'U9', 'B1', 'D9'],
    ['R1', 'R3', 'R9', 'R7'],
    ['R2', 'R6', 'R8', 'R4'],
  ];
  const expected = { ...identity };
  for (const cycle of expectedCycles) {
    cycle.forEach((source, index) => { expected[source] = cycle[(index + 1) % cycle.length]; });
  }
  assert.deepEqual(permutationFor('R'), expected);
  const analysis = analyzePermutation('R');
  assert.equal(analysis.cycles.length, 5);
  assert.deepEqual(analysis.cycles.map(cycle => cycle.length), [4, 4, 4, 4, 4]);
  assert.equal(analysis.moved, 20);
  assert.equal(analysis.fixed, 34);
  assert.equal(analysis.order, 4);
});

test('Every supported move is bijective and its inverse reverses every arrow', () => {
  for (const base of ['U', 'R', 'F', 'D', 'L', 'B', 'M', 'E', 'S', 'r', 'u', 'f', 'l', 'd', 'b', 'x', 'y', 'z']) {
    for (const suffix of ['', "'", '2']) {
      const token = base + suffix;
      const permutation = permutationFor(token);
      const inverse = permutationFor(invertAlgorithm(token));
      assert.equal(Object.keys(permutation).length, 54, token);
      assert.deepEqual(new Set(Object.values(permutation)), new Set(ids), token);
      for (const source of ids) assert.equal(inverse[permutation[source]], source, `${token}: ${source}`);
      assert.deepEqual(permutationFor([token, token, token, token]), identity, token);
    }
  }
  assert.deepEqual(permutationFor('Rw'), permutationFor('r'));
});

test('Half-turn cycles and identity report the correct repetition count', () => {
  const half = analyzePermutation('R2');
  assert.equal(half.moved, 20);
  assert.equal(half.fixed, 34);
  assert.equal(half.cycles.length, 10);
  assert.ok(half.cycles.every(cycle => cycle.length === 2));
  assert.equal(half.order, 2);
  const empty = analyzePermutation('');
  assert.deepEqual(empty.permutation, identity);
  assert.deepEqual(empty.cycles, []);
  assert.equal(empty.moved, 0);
  assert.equal(empty.fixed, 54);
  assert.equal(empty.order, 1);
  assert.equal(analyzePermutation("R U R' U'").order, 6);
});

test('Sequences compose source-to-destination arrows in execution order', () => {
  const r = permutationFor('R'), u = permutationFor('U');
  const ru = permutationFor('R U'), ur = permutationFor('U R');
  for (const source of ids) {
    assert.equal(ru[source], u[r[source]], source);
    assert.equal(ur[source], r[u[source]], source);
  }
  assert.equal(ru.F3, 'U9');
  assert.equal(ur.F3, 'L3');
  assert.notDeepEqual(ru, ur, 'R U and U R move a sticker along different routes');
  const sequence = "R U2 F' M r2 y S'";
  const forward = permutationFor(sequence), reverse = permutationFor(invertAlgorithm(sequence));
  for (const source of ids) assert.equal(reverse[forward[source]], source);
});

test('Tracking follows one physical sticker even when several stickers share its color', () => {
  const before = new Cube().getState();
  const copy = structuredClone(before);
  assert.deepEqual(traceSticker(before, 'R R R R', indexOf('F3')), ['F3', 'U3', 'B7', 'D3', 'F3']);
  assert.deepEqual(traceSticker(before, 'R R R R', indexOf('F6')), ['F6', 'U6', 'B4', 'D6', 'F6']);
  assert.equal(before[indexOf('F3')].c, before[indexOf('F6')].c);
  const moved = new Cube(before).apply('R').getState();
  const positions = stateAtSlots(moved);
  assert.deepEqual(positions.U3, { slot: 'U3', stickerIndex: indexOf('F3'), color: 'F' });
  assert.deepEqual(positions.U6, { slot: 'U6', stickerIndex: indexOf('F6'), color: 'F' });
  assert.deepEqual(traceSticker(moved, 'U', indexOf('F3')), ['U3', 'U9']);
  assert.deepEqual(before, copy, 'graph analysis and tracing never mutate the supplied state');
});

test('Cycle arrows cover each moved position exactly once', () => {
  const analysis = analyzePermutation("R U R' U' F2 y");
  const included = analysis.cycles.flat();
  assert.equal(included.length, new Set(included).size);
  for (const cycle of analysis.cycles) cycle.forEach((source, index) => {
    assert.equal(analysis.permutation[source], cycle[(index + 1) % cycle.length]);
  });
  for (const source of ids) assert.equal(included.includes(source), analysis.permutation[source] !== source);
  assert.equal(analysis.moved + analysis.fixed, 54);
});

test('Invalid state or graph data cannot silently render a misleading path', () => {
  assert.throws(() => slotId({ p: [0, 0, 0], n: [0, 1, 0] }), /valid cube surface/);
  assert.throws(() => stateAtSlots([]), /54 stickers/);
  const duplicate = new Cube().getState();
  duplicate[1] = structuredClone(duplicate[0]);
  assert.throws(() => stateAtSlots(duplicate), /Two stickers/);
  assert.throws(() => cyclesFor({ A: 'B', B: 'B' }), /exactly one/);
  assert.throws(() => cyclesFor({ A: 'C', B: 'A' }), /exactly one/);
  assert.throws(() => traceSticker(new Cube().getState(), 'R', 54), /0 to 53/);
});
