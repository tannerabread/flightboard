import assert from 'node:assert/strict';
import { Cube, parseAlgorithm, invertAlgorithm, getMoveDefinition, moveInfo, caseSVG } from '../../web/cube-lab/cube.js';

const canonical = cube => JSON.stringify(cube.getFaces());
const solved = canonical(new Cube());
const faceMoves = ['U','R','F','D','L','B','M','E','S','r','u','f','d','l','b','x','y','z'];
for (const move of faceMoves) {
  assert.equal(canonical(new Cube().applyAlgorithm([move,move,move,move])), solved, `${move} has order four`);
  assert.equal(canonical(new Cube().applyAlgorithm([move, move+"'"])),solved,`${move} followed by inverse`);
  assert.equal(canonical(new Cube().apply(move+'2')),canonical(new Cube().applyAlgorithm([move,move])),`${move} half turn`);
}
assert.equal(canonical(new Cube().apply('r')),canonical(new Cube().applyAlgorithm("R M'")),'wide right composition');
assert.equal(canonical(new Cube().apply('x')),canonical(new Cube().applyAlgorithm("R M' L'")),'x rotation convention');
assert.equal(canonical(new Cube().apply('y')),canonical(new Cube().applyAlgorithm("U E' D'")),'y rotation convention');
assert.equal(canonical(new Cube().apply('z')),canonical(new Cube().applyAlgorithm("F S B'")),'z rotation convention');
assert.equal(new Cube().applyAlgorithm('x y z').isSolved(),true,'whole rotations remain solved');

// Known outside-view sticker transfers independently fix the clockwise convention.
assert.equal(new Cube().apply('U').getFaces().L[1],'F','U takes front top edge to left');
assert.equal(new Cube().apply('R').getFaces().B[3],'U','R takes U right-edge sticker toward back');
assert.equal(new Cube().apply('F').getFaces().R[3],'U','F takes U front-edge sticker toward right');
assert.deepEqual(parseAlgorithm("(R U R’ U’)2 Rw2 F2'"),['R','U',"R'","U'",'R','U',"R'","U'",'r2','F2']);
assert.throws(()=>parseAlgorithm('R Q U'),/Unknown/);
assert.throws(()=>parseAlgorithm('(R U'),/parenthesis/);
assert.throws(()=>parseAlgorithm('R U)'),/parenthesis/);
assert.throws(()=>getMoveDefinition('R U'),/one move/);
assert.match(moveInfo("R'"),/counterclockwise/);

const algs={
  sune:"R U R' U R U2 R'",
  antisune:"R U2 R' U' R U' R'",
  t:"R U R' U' R' F R2 U' R' U' R U R' F'",
  ua:"M2 U M U2 M' U M2",
  h:"M2 U M2 U2 M2 U M2",
  y:"F R U' R' U' R U R' F' R U R' U' R' F R F'",
};
for(const [name,alg] of Object.entries(algs)) {
  const cube=new Cube().applyAlgorithm(alg),f=cube.getFaces();
  assert.ok(f.D.every(x=>x==='D'),`${name} preserves D`);
  for(const side of ['R','F','L','B'])assert.ok(f[side].slice(3).every(x=>x===side),`${name} preserves ${side} F2L`);
  assert.equal(canonical(cube.applyAlgorithm(invertAlgorithm(alg))),solved,`${name} inverse restores exact state`);
}
const scrambled=new Cube().applyAlgorithm("R U2 F' L2 D B2 R' F2 U M E S r u f x y z");
const clone=scrambled.clone();
assert.equal(canonical(clone),canonical(scrambled));
clone.apply('R');assert.notEqual(canonical(clone),canonical(scrambled));
assert.equal(scrambled.stickers.length,54);
assert.equal(new Set(scrambled.stickers.map(s=>s.p.join(',')+'|'+s.n.join(','))).size,54,'no duplicated positions');
for(const face of Object.keys(scrambled.getFaces()))assert.equal(scrambled.stickers.filter(s=>s.c===face).length,9);
assert.match(caseSVG(new Cube(),{stage:'OLL'}),/<svg/);
assert.match(caseSVG(new Cube(),{stage:'F2L'}),/<polygon/);
console.log('Cube engine: all exact-state, notation, CFOP preservation, and clone tests passed.');
