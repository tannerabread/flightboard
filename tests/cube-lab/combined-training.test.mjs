import test from 'node:test';
import assert from 'node:assert/strict';
import {Cube} from '../../web/cube-lab/cube.js';
import {BEGINNER,BEGINNER_LESSONS} from '../../web/cube-lab/beginner.js';
import {ALL,BY_ID,SETS,casesForSet,groupFor,setupFor,targetMessage} from '../../web/cube-lab/training.js';

const expectedIds=[
  'two-oll-line','two-oll-elbow','two-oll-dot',
  'oll-27','oll-26','oll-24','oll-23','oll-25','oll-22','oll-21',
  'pll-t','pll-y','pll-ua','pll-ub','pll-h','pll-z',
];
const normals={U:[0,1,0],D:[0,-1,0],R:[1,0,0],L:[-1,0,0],F:[0,0,1],B:[0,0,-1]};
const homeColor=s=>s.n.every((v,i)=>v===normals[s.c][i]);
const f2lSolved=c=>c.stickers.filter(s=>s.p[1]<1).every(homeColor);
const yellowOriented=c=>c.getFaces().U.every(color=>color==='U');
const yellowCross=c=>[1,3,5,7].every(i=>c.getFaces().U[i]==='U');
const cornersAligned=c=>c.stickers.filter(s=>s.p[1]===1&&Math.abs(s.p[0])===1&&Math.abs(s.p[2])===1).every(homeColor);
const edgesAligned=c=>c.stickers.filter(s=>s.p[1]===1&&Math.abs(s.p[0])+Math.abs(s.p[2])===1).every(homeColor);

test('Combined two-look reference contains all 16 cases in their four solving steps',()=>{
  const entries=casesForSet('2look');
  assert.deepEqual(entries.map(c=>c.id),expectedIds);
  assert.equal(new Set(entries.map(c=>c.id)).size,16);
  assert.deepEqual(entries,[...casesForSet('2look-oll'),...casesForSet('2look-pll')]);
  const groups=new Map();
  for(const entry of entries){const group=groupFor(entry,'2look');groups.set(group,(groups.get(group)||0)+1);}
  assert.deepEqual([...groups],[
    ['1 · OLL: yellow edges',3],
    ['2 · OLL: yellow corners',7],
    ['3 · PLL: corner positions',2],
    ['4 · PLL: edge positions',4],
  ]);
  assert.equal(SETS.find(s=>s.id==='2look').count,entries.length);
});

test('Combined browsing preserves every source drill setup and completion message',()=>{
  for(const entry of casesForSet('2look')){
    const sourceSet=entry.stage==='PLL'?'2look-pll':'2look-oll';
    assert.deepEqual(setupFor(entry,'2look').getState(),setupFor(entry,sourceSet).getState(),entry.id);
    assert.equal(targetMessage(entry,'2look'),targetMessage(entry,sourceSet),entry.id);
  }
});

test('Combined practice targets each intermediate phase instead of implying a full solve',()=>{
  for(const entry of casesForSet('2look')){
    const cube=setupFor(entry,'2look');
    assert.ok(f2lSolved(cube),`${entry.id}: begin after F2L`);
    cube.applyAlgorithm(entry.alg);
    assert.ok(f2lSolved(cube),`${entry.id}: protect F2L`);
    if(entry.stage==='2-look OLL'){
      assert.ok(yellowCross(cube),`${entry.id}: complete the yellow cross`);
      assert.ok(!yellowOriented(cube),`${entry.id}: corners remain to orient`);
      assert.match(targetMessage(entry,'2look'),/cross ready/i);
    }else if(entry.stage==='OLL'){
      assert.ok(yellowOriented(cube),`${entry.id}: orient the yellow face`);
      assert.ok(!cube.isSolved(),`${entry.id}: PLL remains`);
      assert.match(targetMessage(entry,'2look'),/ready for PLL/);
    }else if(entry.twoLook==='corners'){
      assert.ok(cornersAligned(cube),`${entry.id}: align the corners`);
      assert.ok(!edgesAligned(cube),`${entry.id}: edge placement remains`);
      assert.match(targetMessage(entry,'2look'),/edges next/);
    }else{
      assert.ok(cube.isSolved(),`${entry.id}: complete edge placement`);
      assert.equal(targetMessage(entry,'2look'),'Cube solved');
    }
  }
});

test('Beginner examples are integrated without changing their explicit setup or lesson order',()=>{
  const entries=casesForSet('Beginner');
  assert.deepEqual(entries,BEGINNER);
  assert.equal(SETS.find(s=>s.id==='Beginner').count,BEGINNER.length);
  assert.equal(new Set(entries.map(c=>c.id)).size,entries.length);
  assert.equal(new Set(ALL.map(c=>c.id)).size,ALL.length,'No new IDs overwrite existing cases');
  assert.deepEqual([...new Set(entries.map(c=>c.lessonId))],BEGINNER_LESSONS.map(l=>l.id));
  for(const entry of entries){
    assert.equal(BY_ID.get(entry.id),entry);
    assert.equal(groupFor(entry,'Beginner'),entry.group);
    assert.deepEqual(setupFor(entry,'Beginner').getState(),new Cube().applyAlgorithm(entry.setupAlg).getState(),entry.id);
    assert.equal(targetMessage(entry,'Beginner'),entry.goal);
    assert.ok(entry.goal?.length>0,`${entry.id}: descriptive completion target`);
  }
});
