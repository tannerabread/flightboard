import test from 'node:test';
import assert from 'node:assert/strict';
import {Cube, parseAlgorithm, invertAlgorithm, getMoveDefinition} from '../../web/cube-lab/cube.js';
import {PATTERNS} from '../../web/cube-lab/f2l-patterns.js';

const byId = new Map(PATTERNS.map(pattern => [pattern.id, pattern]));
const state = alg => new Cube().applyAlgorithm(alg).getState();
const alg = id => {
  assert.ok(byId.has(id), `Missing pattern ${id}`);
  return byId.get(id).alg;
};

// These persisted IDs and names are used by favorites and existing lessons.
const originalPatterns = [
  ['trigger-sexy', 'Sexy Move', "R U R' U'"],
  ['trigger-inverse-sexy', 'Inverse Sexy Move', "U R U' R'"],
  ['trigger-left-sexy', 'Left Sexy Move', "L' U' L U"],
  ['trigger-left-inverse-sexy', 'Left Inverse Sexy', "U' L' U L"],
  ['trigger-sledgehammer', 'Sledgehammer', "R' F R F'"],
  ['trigger-hedgeslammer', 'Hedgeslammer', "F R' F' R"],
  ['trigger-left-sledgehammer', 'Left Sledgehammer', "L F' L' F"],
  ['trigger-right-insert', 'Right insertion', "R U R'"],
  ['trigger-right-insert-reverse', "Right insertion: U'", "R U' R'"],
  ['trigger-left-insert', 'Left insertion', "L' U' L"],
  ['trigger-front-insert', 'Front insertion', "F' U' F"],
  ['trigger-right-half-turn', 'Right lift and half turn', "R U2 R'"],
  ['trigger-sune', 'Sune', "R U R' U R U2 R'"],
  ['trigger-antisune', 'Anti-Sune', "R U2 R' U' R U' R'"],
];

test('Original pattern identities and exact sequences remain stable', () => {
  for (const [id, name, sequence] of originalPatterns) {
    assert.equal(byId.get(id)?.name, name, id);
    assert.equal(alg(id), sequence, id);
  }
});

test('Pattern names are unambiguous and their naming provenance is explicit', () => {
  for (const field of ['id', 'name']) {
    assert.equal(new Set(PATTERNS.map(p => p[field])).size, PATTERNS.length, `Unique ${field}`);
  }
  assert.equal(new Set(PATTERNS.map(p => parseAlgorithm(p.alg).join(' '))).size, PATTERNS.length, 'Unique parsed algorithms');
  for (const p of PATTERNS) {
    assert.ok(['common', 'variant', 'descriptive'].includes(p.naming), `${p.id}: naming kind`);
    assert.ok(p.family?.trim() && p.nameNote?.trim(), `${p.id}: explanatory provenance`);
    assert.ok(p.recognition?.trim() && p.tip?.trim(), `${p.id}: coaching copy`);
    assert.ok(new URL(p.source).protocol === 'https:', `${p.id}: traceable source`);
    if (p.naming === 'variant') assert.ok(p.parentId, `${p.id}: variant has a comparison parent`);
    if (p.parentId) assert.ok(byId.has(p.parentId) && p.parentId !== p.id, `${p.id}: valid parent`);
  }
});

test('Advertised inverse variants exactly undo their parents, including every sticker', () => {
  for (const [forward, reverse] of [
    ['trigger-sexy', 'trigger-inverse-sexy'],
    ['trigger-left-sexy', 'trigger-left-inverse-sexy'],
    ['trigger-sledgehammer', 'trigger-hedgeslammer'],
    ['trigger-left-sledgehammer', 'trigger-left-hedgeslammer'],
    ['trigger-front-sexy', 'trigger-front-inverse-sexy'],
    ['trigger-front-left-sexy', 'trigger-front-left-inverse-sexy'],
    ['trigger-back-right-sexy', 'trigger-back-right-inverse-sexy'],
    ['trigger-wide-sexy', 'trigger-wide-inverse-sexy'],
    ['trigger-wide-left-sexy', 'trigger-wide-left-inverse-sexy'],
    ['trigger-sune', 'trigger-antisune'],
    ['trigger-left-sune', 'trigger-left-antisune'],
  ]) {
    assert.deepEqual(parseAlgorithm(alg(reverse)), invertAlgorithm(alg(forward)), `${reverse}: literal inverse`);
    assert.deepEqual(state(`${alg(forward)} ${alg(reverse)}`), new Cube().getState(), `${reverse}: sticker identity restored`);
  }
});

test('Front and back-right Sexy variants are exact cube rotations of their named parents', () => {
  for (const [id, rotation] of [
    ['trigger-front-sexy', 'y'],
    ['trigger-front-inverse-sexy', 'y'],
    ['trigger-front-left-sexy', "y'"],
    ['trigger-front-left-inverse-sexy', "y'"],
    ['trigger-back-right-sexy', 'y2'],
    ['trigger-back-right-inverse-sexy', 'y2'],
  ]) {
    const p = byId.get(id);
    assert.deepEqual(state(p.alg), state(`${rotation} ${alg(p.parentId)} ${invertAlgorithm(rotation).join(' ')}`), id);
  }
  assert.equal(byId.get('trigger-front-inverse-sexy').parentId, 'trigger-left-inverse-sexy');
  for (const id of ['trigger-front-sexy', 'trigger-front-inverse-sexy']) {
    assert.match(byId.get(id).nameNote, /L turns become F turns/, `${id}: case-sensitive outer-face notation`);
  }
  for (const id of ['trigger-front-left-sexy', 'trigger-front-left-inverse-sexy']) {
    assert.match(byId.get(id).nameNote, /R turns become F turns/, `${id}: case-sensitive outer-face notation`);
  }
  for (const id of ['trigger-back-right-sexy', 'trigger-back-right-inverse-sexy']) {
    assert.match(byId.get(id).nameNote, /L turns become R turns/, `${id}: case-sensitive outer-face notation`);
  }
});

// Mirror both sticker identity and destination geometrically. This checks the
// claimed mirror on the cube itself rather than duplicating token substitution.
function reflectLeftRight(cubeState) {
  const reflect = vector => vector.map((v, i) => i === 0 && v !== 0 ? -v : v);
  const key = s => `${s.p.join(',')}|${s.n.join(',')}`;
  const initial = new Cube().getState();
  const homeIndex = new Map(initial.map((s, i) => [key(s), i]));
  const mirrored = Array(initial.length);
  cubeState.forEach((s, i) => {
    const home = initial[i];
    const target = homeIndex.get(key({p: reflect(home.p), n: reflect(home.n)}));
    mirrored[target] = {p: reflect(s.p), n: reflect(s.n), c: initial[target].c};
  });
  return mirrored;
}

test('Left trigger and Sune variants are true geometric mirrors', () => {
  for (const [right, left] of [
    ['trigger-sexy', 'trigger-left-sexy'],
    ['trigger-inverse-sexy', 'trigger-left-inverse-sexy'],
    ['trigger-sledgehammer', 'trigger-left-sledgehammer'],
    ['trigger-hedgeslammer', 'trigger-left-hedgeslammer'],
    ['trigger-wide-sexy', 'trigger-wide-left-sexy'],
    ['trigger-wide-inverse-sexy', 'trigger-wide-left-inverse-sexy'],
    ['trigger-sune', 'trigger-left-sune'],
    ['trigger-antisune', 'trigger-left-antisune'],
  ]) assert.deepEqual(state(alg(left)), reflectLeftRight(state(alg(right))), left);
});

test('Wide variants and mixed-wide blocks retain their different physical actions', () => {
  const wide = byId.get('trigger-wide-sexy');
  const mixed = byId.get('trigger-mixed-wide-four');
  assert.equal(wide.alg, "r U r' U'");
  assert.equal(mixed.alg, "r U R' U'");
  assert.equal(wide.naming, 'variant');
  assert.equal(mixed.naming, 'descriptive');
  assert.match(mixed.nameNote, /different widths/);
  assert.notDeepEqual(state(wide.alg), state(mixed.alg), 'A mixed closing R turn must not be treated as r');
  const [wideOpen,,wideClose] = parseAlgorithm(wide.alg).map(getMoveDefinition);
  const [mixedOpen,,mixedClose] = parseAlgorithm(mixed.alg).map(getMoveDefinition);
  assert.equal(wideOpen.layers.length, 2);
  assert.equal(wideClose.layers.length, 2);
  assert.equal(mixedOpen.layers.length, 2);
  assert.equal(mixedClose.layers.length, 1);
});

test('The screenshot case has explicit front insertion and half-turn vocabulary', () => {
  assert.equal(byId.get('trigger-front-half-turn').name, 'Front lift and half turn');
  assert.equal(alg('trigger-front-half-turn'), "F' U2 F");
  assert.equal(byId.get('trigger-front-insert-u').name, 'Front insertion: U');
  assert.equal(alg('trigger-front-insert-u'), "F' U F");
  assert.equal(byId.get('trigger-front-inverse-sexy').name, 'Front inverse Sexy');
  assert.equal(alg('trigger-front-inverse-sexy'), "U' F' U F");
});
