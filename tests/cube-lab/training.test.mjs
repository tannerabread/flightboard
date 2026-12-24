import test from 'node:test';
import assert from 'node:assert/strict';
import {Cube,parseAlgorithm,invertAlgorithm} from '../../web/cube-lab/cube.js';
import {ALL,BY_ID,SETS,casesForSet,setupFor,targetMessage,chunkAlgorithm} from '../../web/cube-lab/training.js';
import {LAST_LAYER} from '../../web/cube-lab/last-layer.js';
import {F2L,PATTERNS} from '../../web/cube-lab/f2l-patterns.js';

const normals={U:[0,1,0],D:[0,-1,0],R:[1,0,0],L:[-1,0,0],F:[0,0,1],B:[0,0,-1]};
const homeColor=s=>s.n.every((v,i)=>v===normals[s.c][i]);
const f2lSolved=c=>c.stickers.filter(s=>s.p[1]<1).every(homeColor);
const yellowOriented=c=>c.getFaces().U.every(color=>color==='U');
const yellowCross=c=>[1,3,5,7].every(i=>c.getFaces().U[i]==='U');
const cornersAligned=c=>c.stickers.filter(s=>s.p[1]===1&&Math.abs(s.p[0])===1&&Math.abs(s.p[2])===1).every(homeColor);
const edgesAligned=c=>c.stickers.filter(s=>s.p[1]===1&&Math.abs(s.p[0])+Math.abs(s.p[2])===1).every(homeColor);
const stickerKey=s=>`${s.c}:${s.p.join(',')}:${s.n.join(',')}`;
const selectionKey=(c,predicate)=>c.stickers.filter(predicate).map(stickerKey).sort().join('|');

function pieces(cube) {
  const groups=new Map();
  for(const s of cube.stickers) {
    const key=s.p.join(',');
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(s);
  }
  return [...groups.values()];
}

function pairKey(cube) {
  return pieces(cube).filter(piece=>['DFR','FR'].includes(piece.map(s=>s.c).sort().join('')))
    .flat().map(stickerKey).sort().join('|');
}

function assertPhysicalInventory(cube,label) {
  assert.equal(cube.stickers.length,54,`${label}: 54 stickers`);
  assert.equal(new Set(cube.stickers.map(s=>`${s.p.join(',')}:${s.n.join(',')}`)).size,54,`${label}: no overlapping stickers`);
  for(const color of Object.keys(normals)) assert.equal(cube.stickers.filter(s=>s.c===color).length,9,`${label}: nine ${color} stickers`);
  const inventory=c=>pieces(c).map(piece=>piece.map(s=>s.c).sort().join('')).sort();
  assert.deepEqual(inventory(cube),inventory(new Cube()),`${label}: legal cube piece identities`);
  for(const s of cube.stickers) {
    assert.ok(s.p.every(v=>Number.isInteger(v)&&Math.abs(v)<=1),`${label}: sticker position on cube grid`);
    assert.equal(s.n.reduce((sum,v)=>sum+Math.abs(v),0),1,`${label}: sticker normal on a face`);
    assert.equal(s.p.reduce((sum,v,i)=>sum+v*s.n[i],0),1,`${label}: sticker faces outward`);
  }
}

test('Each advertised study set resolves to its complete set of real cases',()=>{
  for(const set of SETS) {
    const entries=casesForSet(set.id);
    assert.equal(entries.length,set.count,set.id);
    assert.ok(entries.every(Boolean),`${set.id} has a missing case`);
    assert.equal(new Set(entries.map(c=>c.id)).size,entries.length,`${set.id} repeats a case`);
  }
  assert.equal(BY_ID.size,ALL.length,'No id silently overwrites a case in the lookup map.');
});

test('Seeded last-layer practice setups remain physically consistent and preserve F2L',()=>{
  for(const set of ['2look-oll','2look-pll','OLL','PLL']) {
    for(const c of casesForSet(set)) {
      const cube=setupFor(c,set);
      assertPhysicalInventory(cube,`${set}/${c.id}`);
      assert.ok(f2lSolved(cube),`${set}/${c.id}: setup must not disturb the first two layers`);
      assert.ok(Object.entries(cube.getFaces()).every(([face,stickers])=>stickers[4]===face),`${set}/${c.id}: stable yellow-up grip`);
    }
  }
});

test('OLL completes orientation while deliberately leaving PLL to practice',()=>{
  for(const c of LAST_LAYER.filter(c=>c.stage==='OLL')) {
    const start=setupFor(c,'OLL');
    const vanilla=new Cube().applyAlgorithm(invertAlgorithm(c.alg));
    assert.equal(selectionKey(start,s=>s.c==='U'),selectionKey(vanilla,s=>s.c==='U'),`${c.id}: PLL seed must not change OLL recognition`);
    const finished=start.applyAlgorithm(c.alg);
    assert.ok(f2lSolved(finished),`${c.id}: F2L restored`);
    assert.ok(yellowOriented(finished),`${c.id}: yellow face oriented`);
    assert.ok(!finished.isSolved(),`${c.id}: OLL demo must leave a genuine PLL`);
    assert.match(targetMessage(c,'OLL'),/ready for PLL/);
  }
});

test('2-look edge orientation finishes a cross and leaves corner orientation to do',()=>{
  for(const c of casesForSet('2look-oll').filter(c=>c.twoLook==='edges')) {
    const start=setupFor(c,'2look-oll');
    const vanilla=new Cube().applyAlgorithm(invertAlgorithm(c.alg));
    const yellowEdges=s=>s.c==='U'&&Math.abs(s.p[0])+Math.abs(s.p[2])===1;
    assert.equal(selectionKey(start,yellowEdges),selectionKey(vanilla,yellowEdges),`${c.id}: seed must preserve the edge-recognition shape`);
    const finished=start.applyAlgorithm(c.alg);
    assert.ok(f2lSolved(finished),`${c.id}: F2L restored`);
    assert.ok(yellowCross(finished),`${c.id}: edge orientation complete`);
    assert.ok(!yellowOriented(finished),`${c.id}: corner step remains`);
    assert.match(targetMessage(c,'2look-oll'),/cross ready/i);
  }
});

test('2-look PLL corner drills align corners and leave unsolved edges',()=>{
  for(const c of casesForSet('2look-pll').filter(c=>c.twoLook==='corners')) {
    const start=setupFor(c,'2look-pll');
    const vanilla=new Cube().applyAlgorithm(invertAlgorithm(c.alg));
    const lastLayerCorners=s=>s.p[1]===1&&Math.abs(s.p[0])===1&&Math.abs(s.p[2])===1;
    assert.equal(selectionKey(start,lastLayerCorners),selectionKey(vanilla,lastLayerCorners),`${c.id}: edge seed must preserve corner recognition`);
    assert.ok(yellowOriented(start),`${c.id}: start after OLL`);
    const finished=start.applyAlgorithm(c.alg);
    assert.ok(f2lSolved(finished),`${c.id}: preserve F2L`);
    assert.ok(cornersAligned(finished),`${c.id}: corners align with centers`);
    assert.ok(!edgesAligned(finished),`${c.id}: second PLL step remains`);
    assert.ok(!finished.isSolved(),`${c.id}: no false full-solve demonstration`);
    assert.match(targetMessage(c,'2look-pll'),/edges next/i);
  }
});

test('Full PLL and second-look PLL edge drills finish a solved cube',()=>{
  for(const set of ['PLL','2look-pll']) {
    for(const c of casesForSet(set).filter(c=>set==='PLL'||c.twoLook==='edges')) {
      const start=setupFor(c,set);
      if(set==='2look-pll') assert.ok(cornersAligned(start),`${c.id}: edge step starts with aligned corners`);
      assert.ok(start.applyAlgorithm(c.alg).isSolved(),`${set}/${c.id}: complete solve`);
      assert.equal(targetMessage(c,set),'Cube solved');
    }
  }
});

test('F2L seeding leaves the taught pair unchanged, protects other slots, and leaves a last layer',()=>{
  const targetSlot=p=>p[0]===1&&p[2]===1&&p[1]<1;
  for(const c of F2L) {
    const start=setupFor(c,'F2L');
    assertPhysicalInventory(start,c.id);
    assert.equal(pairKey(start),pairKey(new Cube().applyAlgorithm(invertAlgorithm(c.alg))),`${c.id}: last-layer seed must not change the taught pair`);
    assert.ok(start.stickers.filter(s=>s.p[1]<1&&!targetSlot(s.p)).every(homeColor),`${c.id}: cross and other slots preserved`);
    const finished=start.applyAlgorithm(c.alg);
    assert.ok(f2lSolved(finished),`${c.id}: target pair restored`);
    assert.ok(!yellowOriented(finished),`${c.id}: orientation is still a separate step`);
    assert.ok(!finished.isSolved(),`${c.id}: F2L must not imply a complete solve`);
    assert.match(targetMessage(c,'F2L'),/F2L restored/);
  }
});

test('Named-pattern demos start solved and have distinct names and move sequences',()=>{
  assert.equal(new Set(PATTERNS.map(p=>p.name)).size,PATTERNS.length,'No duplicated pattern names');
  assert.equal(new Set(PATTERNS.map(p=>parseAlgorithm(p.alg).join(' '))).size,PATTERNS.length,'No identical sequences under different pattern names');
  for(const p of PATTERNS) {
    assert.ok(setupFor(p,'Triggers').isSolved(),`${p.id}: demonstrate the effect from solved`);
    assert.equal(targetMessage(p,'Triggers'),'Pattern complete');
  }
});

test('Chunk labels never alter, duplicate, skip, or misname moves',()=>{
  for(const c of ALL) {
    const tokens=parseAlgorithm(c.alg),chunks=chunkAlgorithm(c.alg);
    assert.deepEqual(chunks.flatMap(chunk=>chunk.tokens),tokens,`${c.id}: exact sequence reconstruction`);
    let index=0;
    for(const chunk of chunks) {
      assert.equal(chunk.start,index,`${c.id}: contiguous playback offsets`);
      if(chunk.named) {
        const pattern=PATTERNS.find(p=>p.id===chunk.id);
        assert.ok(pattern,`${c.id}: named block refers to a real pattern`);
        assert.equal(chunk.name,pattern.name,`${c.id}: correct block name`);
        assert.deepEqual(chunk.tokens,parseAlgorithm(pattern.alg),`${c.id}: exact pattern match`);
      }
      index+=chunk.tokens.length;
    }
    assert.equal(index,tokens.length);
  }
});

test('Familiar algorithms expose the intended memorable named blocks',()=>{
  const named=id=>chunkAlgorithm(BY_ID.get(id).alg).filter(c=>c.named).map(c=>c.name);
  assert.deepEqual(named('oll-33'),['Sexy Move','Sledgehammer']);
  assert.deepEqual(named('oll-45'),['Sexy Move']);
  assert.deepEqual(named('oll-48'),['Sexy Move','Sexy Move'],'Repeating a block keeps both occurrences.');
  assert.deepEqual(named('pll-y').slice(-2),['Sexy Move','Sledgehammer']);
  assert.equal(named('pll-t')[0],'Sexy Move');
  assert.ok(named('oll-41').includes('Sune'),'Sune embedded in a longer algorithm is recognized.');
  assert.deepEqual(named('oll-27'),['Right insertion','Right lift and half turn'],'Standalone Sune is explained through its smaller blocks.');
});
