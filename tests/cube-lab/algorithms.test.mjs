import test from 'node:test';
import assert from 'node:assert/strict';
import { Cube, invertAlgorithm, parseAlgorithm } from '../../web/cube-lab/cube.js';
import { LAST_LAYER } from '../../web/cube-lab/last-layer.js';
import { F2L } from '../../web/cube-lab/f2l-patterns.js';

const oll = LAST_LAYER.filter(a => a.stage === 'OLL');
const pll = LAST_LAYER.filter(a => a.stage === 'PLL');
const edgeOrientation = LAST_LAYER.filter(a => a.stage === '2-look OLL');
const setup = a => new Cube().applyAlgorithm(invertAlgorithm(a.alg));
const normals = { U:[0,1,0], D:[0,-1,0], R:[1,0,0], L:[-1,0,0], F:[0,0,1], B:[0,0,-1] };
const isHomeColor = s => s.n.every((v,i) => v === normals[s.c][i]);
const stickerKey = s => `${s.c}:${s.p.join(',')}:${s.n.join(',')}`;

function ollClass(cube) {
  const c = cube.clone(), keys = [];
  for (let rotation = 0; rotation < 4; rotation++) {
    keys.push(c.stickers.filter(s => s.c === 'U').map(stickerKey).sort().join('|'));
    c.apply('y');
  }
  return keys.sort()[0];
}

function pllClass(cube) {
  const c = cube.clone(), keys = [];
  for (let rotation = 0; rotation < 4; rotation++) {
    for (let auf = 0; auf < 4; auf++) {
      const faces = c.getFaces();
      // Relabel colors by the current centers so a y regrip does not create a
      // new permutation. AUF changes are also equivalent recognition cases.
      const relativeColor = Object.fromEntries(Object.entries(faces).map(([face,stickers]) => [stickers[4],face]));
      keys.push(Object.keys(faces).sort().map(face => faces[face].map(color => relativeColor[color]).join('')).join('|'));
      c.apply('U');
    }
    c.apply('y');
  }
  return keys.sort()[0];
}

function targetPairKey(cube) {
  const pieces = new Map();
  for (const s of cube.stickers) {
    const key = s.p.join(',');
    if (!pieces.has(key)) pieces.set(key,[]);
    pieces.get(key).push(s);
  }
  const target = [...pieces.values()].filter(piece => ['DFR','FR'].includes(piece.map(s => s.c).sort().join('')));
  assert.equal(target.length,2,'The white/green/orange corner and green/orange edge must both exist.');
  return target.flat().map(stickerKey).sort().join('|');
}

function f2lClass(cube) {
  const c = cube.clone(), keys = [];
  for (let auf = 0; auf < 4; auf++) {
    keys.push(targetPairKey(c));
    c.apply('U');
  }
  return keys.sort()[0];
}

test('Standard CFOP case catalog has complete, unambiguous coverage', () => {
  assert.equal(oll.length,57);
  assert.equal(pll.length,21);
  assert.equal(F2L.length,41);
  assert.deepEqual(oll.map(a => a.number).sort((a,b) => a-b),Array.from({length:57},(_,i) => i+1));
  assert.deepEqual(pll.map(a => a.shortName).sort(),['Aa','Ab','E','F','Ga','Gb','Gc','Gd','H','Ja','Jb','Na','Nb','Ra','Rb','T','Ua','Ub','V','Y','Z'].sort());
  const all = [...LAST_LAYER,...F2L];
  assert.equal(new Set(all.map(a => a.id)).size,all.length,'Every training entry needs a unique stable id.');
  for (const a of all) {
    assert.ok(parseAlgorithm(a.alg).length > 0,`${a.id} must have playable moves.`);
    assert.ok(a.source?.startsWith('https://'),`${a.id} must retain its reference.`);
    assert.ok(a.group && a.recognition && a.tip,`${a.id} needs usable grouping and coaching.`);
  }
});

test('Every last-layer setup preserves F2L and the canonical center grip', () => {
  for (const a of LAST_LAYER) {
    const c = setup(a), faces = c.getFaces();
    assert.ok(c.stickers.filter(s => s.p[1] < 1).every(isHomeColor),`${a.id} disturbs a completed first-two-layer piece.`);
    assert.ok(Object.entries(faces).every(([face,stickers]) => stickers[4] === face),`${a.id} changes the starting center frame.`);
    if (a.stage === 'PLL') assert.ok(faces.U.every(color => color === 'U'),`${a.id} must start after orientation is complete.`);
    assert.ok(c.applyAlgorithm(a.alg).isSolved(),`${a.id} does not solve its generated representative.`);
  }
});

test('The 57 OLL entries are 57 distinct orientation cases modulo y regrips', () => {
  const seen = new Map();
  for (const a of oll) {
    const key = ollClass(setup(a));
    assert.ok(!seen.has(key),`${a.id} duplicates ${seen.get(key)}.`);
    seen.set(key,a.id);
  }
  assert.equal(seen.size,57);
});

test('The 21 PLL entries are 21 distinct permutations modulo AUF and y regrips', () => {
  const seen = new Map();
  for (const a of pll) {
    const key = pllClass(setup(a));
    assert.ok(!seen.has(key),`${a.id} duplicates ${seen.get(key)}.`);
    seen.set(key,a.id);
  }
  assert.equal(seen.size,21);
});

test('2-look sets contain every required edge and corner stage', () => {
  assert.equal(edgeOrientation.length,3);
  assert.deepEqual(oll.filter(a => a.twoLook === 'corners').map(a => a.number).sort((a,b) => a-b),[21,22,23,24,25,26,27]);
  assert.deepEqual(pll.filter(a => a.twoLook === 'corners').map(a => a.shortName).sort(),['T','Y']);
  assert.deepEqual(pll.filter(a => a.twoLook === 'edges').map(a => a.shortName).sort(),['H','Ua','Ub','Z']);
  for (const a of oll.filter(a => a.twoLook === 'corners')) {
    const face = setup(a).getFaces().U;
    assert.ok([1,3,5,7].every(i => face[i] === 'U'),`${a.id} must begin with the yellow cross.`);
  }
  for (const a of pll.filter(a => a.twoLook === 'edges')) {
    assert.ok(setup(a).stickers.filter(s => s.p[1] === 1 && Math.abs(s.p[0]) === 1 && Math.abs(s.p[2]) === 1).every(isHomeColor),`${a.id} must preserve the already-solved corners.`);
  }
});

test('2-look edge holding hints match the actual selected algorithms', () => {
  const orientedEdges = id => setup(LAST_LAYER.find(a => a.id === id)).stickers
    .filter(s => s.c === 'U' && s.n[1] === 1 && Math.abs(s.p[0])+Math.abs(s.p[2]) === 1)
    .map(s => s.p.join(',')).sort();
  assert.deepEqual(orientedEdges('two-oll-line'),['-1,1,0','1,1,0']);
  assert.deepEqual(orientedEdges('two-oll-elbow'),['0,1,1','1,1,0']);
  assert.deepEqual(orientedEdges('two-oll-dot'),[]);
});

test('Every F2L case preserves the cross and the other three completed slots', () => {
  const targetSlot = p => p[0] === 1 && p[2] === 1 && p[1] < 1;
  for (const a of F2L) {
    const c = setup(a), faces = c.getFaces();
    assert.ok(c.stickers.filter(s => s.p[1] < 1 && !targetSlot(s.p)).every(isHomeColor),`${a.id} disturbs the cross or another F2L slot.`);
    assert.ok(Object.entries(faces).every(([face,stickers]) => stickers[4] === face),`${a.id} changes the expected yellow-up, green-front grip.`);
    assert.ok(c.applyAlgorithm(a.alg).isSolved(),`${a.id} does not complete the target pair.`);
  }
});

test('F2L includes 41 different unsolved target-pair cases modulo U alignment', () => {
  const seen = new Map(), solved = f2lClass(new Cube());
  for (const a of F2L) {
    const key = f2lClass(setup(a));
    assert.notEqual(key,solved,`${a.id} is the already-solved pair.`);
    assert.ok(!seen.has(key),`${a.id} duplicates ${seen.get(key)}.`);
    seen.set(key,a.id);
  }
  assert.equal(seen.size,41);
});
