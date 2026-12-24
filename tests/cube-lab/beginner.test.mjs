import test from 'node:test';
import assert from 'node:assert/strict';
import {Cube,parseAlgorithm} from '../../web/cube-lab/cube.js';
import {BEGINNER,BEGINNER_LESSONS,BEGINNER_SOURCES} from '../../web/cube-lab/beginner.js';

const normals={U:[0,1,0],D:[0,-1,0],R:[1,0,0],L:[-1,0,0],F:[0,0,1],B:[0,0,-1]};
const home=s=>s.n.every((v,i)=>v===normals[s.c][i]);
const samePosition=(a,b)=>a.every((v,i)=>v===b[i]);
const firstLayerSolved=c=>c.stickers.filter(s=>s.p[1]===-1).every(home);
const f2lSolved=c=>c.stickers.filter(s=>s.p[1]<1).every(home);
const yellowEdgeMask=c=>[1,3,5,7].filter(i=>c.getFaces().U[i]==='U');
const yellowCross=c=>yellowEdgeMask(c).length===4;
const yellowFace=c=>c.getFaces().U.every(color=>color==='U');
const byId=id=>BEGINNER.find(c=>c.id===id);
const startOf=c=>new Cube().applyAlgorithm(c.setupAlg);

function pieces(cube) {
  const grouped=new Map();
  for(const s of cube.stickers) {
    const key=s.p.join(',');
    if(!grouped.has(key)) grouped.set(key,[]);
    grouped.get(key).push(s);
  }
  return [...grouped.values()];
}

const colors=p=>p.map(s=>s.c).sort().join('');
const pieceFor=(cube,id)=>pieces(cube).find(p=>colors(p)===id);
const pieceAt=(cube,position)=>pieces(cube).find(p=>samePosition(p[0].p,position));
const whiteEdges=c=>pieces(c).filter(p=>p.length===2&&p.some(s=>s.c==='D'));
const whiteCrossSolved=c=>whiteEdges(c).every(p=>p.every(home));
const middleEdges=c=>pieces(c).filter(p=>p.length===2&&!p.some(s=>['U','D'].includes(s.c)));
const edgesSolved=c=>pieces(c).filter(p=>p.length===2).every(p=>p.every(home));
const topCorners=c=>pieces(c).filter(p=>p.length===3&&p[0].p[1]===1);
const correctSlot=p=>p[0].p.every((v,i)=>v===p.reduce((sum,s)=>sum+normals[s.c][i],0));
const cornersPlaced=c=>topCorners(c).every(correctSlot);
const inverseSexy="U R U' R'";
const wrappedInverseSexy=`F ${inverseSexy} F'`;
const canonicalCenters=c=>Object.entries(c.getFaces()).every(([face,grid])=>grid[4]===face);
const upperLayersMatchCenters=c=>{
  const faces=c.getFaces();
  return c.stickers.filter(s=>s.p[1]>-1).every(s=>{
    const face=Object.keys(normals).find(f=>samePosition(normals[f],s.n));
    return s.c===faces[face][4];
  });
};
const signature=c=>c.stickers.map(s=>`${s.p}:${s.n}:${s.c}`).sort();

test('The complete beginner curriculum has seven ordered lessons and thirteen runnable examples',()=>{
  assert.equal(BEGINNER_LESSONS.length,7);
  assert.equal(BEGINNER.length,13);
  assert.deepEqual([...new Set(BEGINNER.map(c=>c.lessonId))],BEGINNER_LESSONS.map(l=>l.id));
  assert.deepEqual(BEGINNER_LESSONS.map(l=>l.number),[1,2,3,4,5,6,7]);
  assert.equal(new Set(BEGINNER.map(c=>c.id)).size,13);
  assert.deepEqual(BEGINNER_LESSONS.flatMap(l=>l.caseIds),BEGINNER.map(c=>c.id));
  const sources=new Set(BEGINNER_SOURCES.map(s=>s.url));
  assert.ok(BEGINNER_SOURCES.every(s=>s.title&&new URL(s.url).protocol==='https:'));
  for(const lesson of BEGINNER_LESSONS) {
    assert.ok(lesson.title&&lesson.pattern&&lesson.goal&&lesson.hold&&lesson.instructions.length>=3,lesson.id);
    assert.ok(lesson.caseIds.every(id=>byId(id)?.lessonId===lesson.id),lesson.id);
  }
  for(const c of BEGINNER) {
    for(const field of ['name','recipe','recognition','tip','goal','practiceNote','group','setupAlg']) assert.ok(c[field],`${c.id}: ${field}`);
    assert.equal(c.stage,'Beginner');
    assert.equal(c.difficulty,'Starter');
    assert.ok(['F2L','OLL','PLL'].includes(c.diagramStage));
    assert.match(c.practiceNote,/worked example/i);
    assert.ok(sources.has(c.source),`${c.id}: linked primary teaching source`);
    assert.ok(parseAlgorithm(c.alg).length>0);
  }
});

test('Every worked start uses legal moves and every complete drill restores the advertised center grip',()=>{
  const inventory=c=>pieces(c).map(colors).sort();
  const solvedInventory=inventory(new Cube());
  for(const c of BEGINNER) {
    const setup=parseAlgorithm(c.setupAlg);
    assert.ok(setup.length>0&&setup.every(m=>/^[URFDLBxyz](2|')?$/.test(m)),`${c.id}: legal moves and whole-cube regrips`);
    const cube=startOf(c);
    assert.ok(!cube.isSolved(),`${c.id}: meaningful unsolved start`);
    assert.deepEqual(inventory(cube),solvedInventory,`${c.id}: intact physical pieces`);
    assert.equal(new Set(cube.stickers.map(s=>`${s.p}:${s.n}`)).size,54,`${c.id}: no overlapping stickers`);
    for(const [face,grid] of Object.entries(cube.getFaces())) assert.equal(grid[4],face,`${c.id}: stable ${face} center`);
    cube.applyAlgorithm(c.alg);
    assert.ok(canonicalCenters(cube),`${c.id}: returns to the starting grip`);
  }
});

test('The daisy example starts with four aligned petals and ends with a matching white cross',()=>{
  const c=byId('beginner-daisy'),cube=startOf(c);
  for(const p of whiteEdges(cube)) {
    assert.equal(p[0].p[1],1,'Every white edge starts in the upper layer');
    assert.deepEqual(p.find(s=>s.c==='D').n,normals.U,'Every petal points white up');
    assert.ok(p.filter(s=>s.c!=='D').every(home),'Each petal side color already matches its center');
  }
  cube.applyAlgorithm(c.alg);
  assert.ok(whiteCrossSolved(cube));
  assert.ok(!firstLayerSolved(cube),'White corners remain after this stage');
});

test('The last-cross-edge example teaches U alignment before the half turn',()=>{
  const c=byId('beginner-cross-align'),cube=startOf(c);
  assert.equal(whiteEdges(cube).filter(p=>p.every(home)).length,3);
  assert.deepEqual(pieceFor(cube,'DF')[0].p,[1,1,0]);
  assert.deepEqual(pieceFor(cube,'DF').find(s=>s.c==='D').n,normals.U);
  cube.apply('U');
  assert.deepEqual(pieceFor(cube,'DF')[0].p,[0,1,1]);
  assert.deepEqual(pieceFor(cube,'DF').find(s=>s.c==='F').n,normals.F);
  cube.apply('F2');
  assert.ok(whiteCrossSolved(cube));
  assert.ok(!firstLayerSolved(cube));
});

test('All three white-corner orientations reuse Inverse Sexy and protect solved pieces after each block',()=>{
  for(const [id,whiteDirection,repeatCount] of [
    ['beginner-corner-right','R',5],['beginner-corner-front','F',1],['beginner-corner-up','U',3],
  ]) {
    const c=byId(id),cube=startOf(c),target=pieceFor(cube,'DFR');
    assert.ok(whiteCrossSolved(cube),`${id}: cross prerequisite`);
    assert.deepEqual(target[0].p,[1,1,1],`${id}: target above its slot`);
    assert.deepEqual(target.find(s=>s.c==='D').n,normals[whiteDirection],`${id}: recognition matches white sticker`);
    const otherCorners=pieces(cube).filter(p=>p.length===3&&p.some(s=>s.c==='D')&&colors(p)!=='DFR');
    assert.equal(otherCorners.length,3);
    assert.ok(otherCorners.every(p=>p.every(home)),`${id}: other three white corners already solved`);
    assert.deepEqual(parseAlgorithm(c.alg),Array.from({length:repeatCount},()=>parseAlgorithm(inverseSexy)).flat(),`${id}: one repeated pattern`);
    for(let n=1;n<=repeatCount;n++) {
      cube.applyAlgorithm(inverseSexy);
      assert.ok(whiteCrossSolved(cube),`${id}: cross protected after block ${n}`);
      assert.ok(pieces(cube).filter(p=>p.length===3&&p.some(s=>s.c==='D')&&colors(p)!=='DFR').every(p=>p.every(home)),`${id}: other corners protected after block ${n}`);
      assert.equal(pieceFor(cube,'DFR').every(home),n===repeatCount,`${id}: first completed insert occurs at the taught repeat count`);
    }
    assert.ok(pieceFor(cube,'DFR').every(home),`${id}: target inserted`);
    assert.ok(firstLayerSolved(cube),`${id}: complete first layer`);
    assert.ok(!f2lSolved(cube),`${id}: middle layer remains to practice`);
  }
});

test('Both middle-edge inserts start aligned above the front center and finish the first two layers',()=>{
  for(const [id,targetId,topColor] of [
    ['beginner-middle-right','FR','R'],['beginner-middle-left','FL','L'],
  ]) {
    const c=byId(id),cube=startOf(c),target=pieceFor(cube,targetId);
    assert.ok(firstLayerSolved(cube),`${id}: first-layer prerequisite`);
    assert.deepEqual(target[0].p,[0,1,1],`${id}: upper-front edge`);
    assert.deepEqual(target.find(s=>s.c==='F').n,normals.F,`${id}: green sticker matches front`);
    assert.deepEqual(target.find(s=>s.c===topColor).n,normals.U,`${id}: upper color chooses insertion side`);
    assert.ok(middleEdges(cube).filter(p=>colors(p)!==targetId).every(p=>p.every(home)),`${id}: other three middle edges protected`);
    cube.applyAlgorithm(c.alg);
    assert.ok(f2lSolved(cube),`${id}: first two layers complete`);
    assert.ok(!yellowCross(cube),`${id}: yellow cross remains to practice`);
  }
});

test('Middle inserts expose the two inverse triggers and real regrips with the same physical result as the standard inserts',()=>{
  for(const [id,oldAlg,centerAfterRegrip] of [
    ['beginner-middle-right',"U R U' R' U' F' U F",'R'],
    ['beginner-middle-left',"U' L' U L U F U' F'",'L'],
  ]) {
    const c=byId(id),moves=parseAlgorithm(c.alg),cube=startOf(c);
    assert.equal(moves.length,10,'Eight face moves and two explicit whole-cube regrips');
    assert.deepEqual(signature(new Cube().applyAlgorithm(c.alg)),signature(new Cube().applyAlgorithm(oldAlg)),`${id}: exact 54-sticker equivalence`);
    cube.applyAlgorithm(moves.slice(0,5));
    assert.equal(cube.getFaces().F[4],centerAfterRegrip,`${id}: second trigger uses the new front`);
    assert.equal(cube.getFaces().D[4],'D',`${id}: white remains down`);
    cube.applyAlgorithm(moves.slice(5));
    assert.ok(f2lSolved(cube));
    assert.ok(canonicalCenters(cube));
  }
});

test('Line, L and dot yellow-cross examples match their shapes and leave edge alignment for later',()=>{
  for(const [id,mask] of [
    ['beginner-yellow-line',[3,5]],['beginner-yellow-elbow',[1,3]],['beginner-yellow-dot',[]],
  ]) {
    const c=byId(id),cube=startOf(c);
    assert.ok(f2lSolved(cube),`${id}: F2L prerequisite`);
    assert.deepEqual(yellowEdgeMask(cube),mask,`${id}: advertised yellow edge shape`);
    cube.applyAlgorithm(c.alg);
    assert.ok(f2lSolved(cube),`${id}: F2L protected`);
    assert.ok(yellowCross(cube),`${id}: cross goal`);
    assert.ok(!edgesSolved(cube),`${id}: edge alignment remains`);
  }
  const line=startOf(byId('beginner-yellow-line')).applyAlgorithm(wrappedInverseSexy);
  assert.deepEqual(yellowEdgeMask(line),[1,3],'First line pass makes the back-left L');
  assert.ok(f2lSolved(line));
  line.applyAlgorithm(wrappedInverseSexy);
  assert.ok(yellowCross(line),'Second line pass completes the cross');
  const dot=startOf(byId('beginner-yellow-dot')).applyAlgorithm(wrappedInverseSexy);
  assert.deepEqual(yellowEdgeMask(dot),[1,7],'First dot pass makes a front-to-back line');
  assert.ok(f2lSolved(dot));
  dot.apply('U');
  assert.deepEqual(yellowEdgeMask(dot),[3,5],'U makes the line horizontal');
  dot.applyAlgorithm(wrappedInverseSexy);
  assert.deepEqual(yellowEdgeMask(dot),[1,3],'Second dot pass makes the back-left L');
  dot.applyAlgorithm(wrappedInverseSexy);
  assert.ok(yellowCross(dot),'Third dot pass completes the cross');
});

test('The yellow-edge swap uses matching back/right edges and finishes all twelve edges',()=>{
  const c=byId('beginner-yellow-edge-swap'),cube=startOf(c),faces=cube.getFaces();
  assert.ok(f2lSolved(cube));
  assert.ok(yellowCross(cube));
  assert.equal(faces.B[1],'B');
  assert.equal(faces.R[1],'R');
  assert.equal(faces.F[1],'L');
  assert.equal(faces.L[1],'F');
  cube.applyAlgorithm(c.alg);
  assert.ok(edgesSolved(cube));
  assert.ok(f2lSolved(cube));
  assert.ok(!cornersPlaced(cube),'Corner placement remains after edge alignment');
});

test('The corner cycle keeps its upper-front-right corner in place and leaves only twists',()=>{
  const c=byId('beginner-yellow-corner-cycle'),cube=startOf(c);
  assert.ok(edgesSolved(cube));
  assert.ok(f2lSolved(cube));
  assert.equal(topCorners(cube).filter(correctSlot).length,1);
  assert.ok(correctSlot(pieceAt(cube,[1,1,1])),'The one correct corner is upper-front-right');
  assert.ok(!pieceAt(cube,[1,1,1]).every(home),'Correct slot is intentionally distinct from correct orientation');
  cube.applyAlgorithm(c.alg);
  assert.ok(edgesSolved(cube));
  assert.ok(f2lSolved(cube));
  assert.ok(cornersPlaced(cube));
  assert.ok(!yellowFace(cube),'Yellow corner orientation is still needed');
});

test('The final corner drill flips yellow down, reuses Inverse Sexy, shifts only D, then restores its grip',()=>{
  const c=byId('beginner-final-corner-twists'),cube=startOf(c),moves=parseAlgorithm(c.alg);
  assert.equal(moves.length,28);
  assert.ok(f2lSolved(cube));
  assert.ok(edgesSolved(cube));
  assert.ok(cornersPlaced(cube));
  assert.deepEqual(topCorners(cube).filter(p=>!p.every(home)).map(p=>p[0].p).sort(),[[1,1,-1],[1,1,1]].sort());
  assert.equal(moves[0],'x2');
  cube.apply(moves[0]);
  assert.equal(cube.getFaces().U[4],'D','First flip puts white up');
  assert.equal(cube.getFaces().D[4],'U','Yellow is now down');
  assert.equal(cube.getFaces().F[4],'B','The first flip makes blue the front center');
  assert.ok(upperLayersMatchCenters(cube));
  assert.deepEqual(moves.slice(1,17),parseAlgorithm(`(${inverseSexy})4`));
  cube.applyAlgorithm(moves.slice(1,17));
  assert.deepEqual(pieceAt(cube,[1,-1,1]).find(s=>s.c==='U').n,normals.D,'First corner points yellow down after four complete blocks');
  assert.ok(!upperLayersMatchCenters(cube),'Finishing one corner temporarily disturbs the other layers');
  assert.equal(moves[17],"D'");
  cube.apply(moves[17]);
  assert.deepEqual(pieceAt(cube,[1,-1,1]).find(s=>s.c==='U').n,normals.F,'D prime brings the second twisted corner to the working slot');
  assert.deepEqual(moves.slice(18,26),parseAlgorithm(`(${inverseSexy})2`));
  cube.applyAlgorithm(moves.slice(18,26));
  assert.ok(upperLayersMatchCenters(cube),'The other layers recover after the full twisting process');
  assert.ok(cube.getFaces().D.every(color=>color==='U'),'The yellow face is complete on the bottom');
  assert.ok(!cube.isSolved(),'The bottom alignment is still needed');
  assert.equal(moves[26],'D');
  cube.apply(moves[26]);
  assert.ok(cube.isSolved(),'D aligns every piece while white remains up');
  assert.equal(moves[27],'x2');
  cube.apply(moves[27]);
  assert.ok(canonicalCenters(cube),'Final x2 returns to the advertised yellow-up grip');
  assert.ok(cube.isSolved());
});
