import test from 'node:test';
import assert from 'node:assert/strict';
import {parseAlgorithm} from '../../web/cube-lab/cube.js';
import {PATTERNS} from '../../web/cube-lab/f2l-patterns.js';
import {ALL,BY_ID,SETS,casesForSet,chunkAlgorithm,matchesQuery} from '../../web/cube-lab/training.js';

test('The reported F2L case exposes the front half-turn and inverse Sexy blocks',()=>{
  const sequence="U' F' U2 F U' F' U F";
  assert.equal(BY_ID.get('f2l-16').alg,sequence,'The user’s algorithm stays unchanged.');
  const chunks=chunkAlgorithm(sequence);
  assert.deepEqual(chunks.map(chunk=>[chunk.name,chunk.start,chunk.tokens.join(' ')]),[
    ['Top adjustment',0,"U'"],
    ['Front lift and half turn',1,"F' U2 F"],
    ['Front inverse Sexy',4,"U' F' U F"],
  ]);
  assert.equal(chunks[0].named,false);
  assert.equal(chunks[1].naming,'descriptive');
  assert.equal(chunks[2].naming,'variant');
});

test('Every case remains an exact contiguous partition with honest pattern references',()=>{
  for(const entry of ALL) {
    const expected=parseAlgorithm(entry.alg),chunks=chunkAlgorithm(entry.alg);
    assert.deepEqual(chunks.flatMap(chunk=>chunk.tokens),expected,entry.id);
    let offset=0;
    for(const chunk of chunks) {
      assert.equal(chunk.start,offset,`${entry.id}: exact jump-to-move offset`);
      assert.notEqual(chunk.name,'Connecting moves',`${entry.id}: no opaque fallback`);
      assert.ok(chunk.detail,`${entry.id}: each label has an explanation`);
      assert.ok(['common','variant','descriptive'].includes(chunk.naming),`${entry.id}: name provenance`);
      if(chunk.named) {
        const pattern=BY_ID.get(chunk.id);
        assert.equal(pattern.stage,'Triggers');
        assert.equal(chunk.name,pattern.name);
        assert.deepEqual(chunk.tokens,parseAlgorithm(pattern.alg));
        assert.equal(chunk.naming,pattern.naming);
        assert.equal(chunk.family,pattern.family);
        assert.equal(chunk.nameNote,pattern.nameNote);
      } else {
        assert.equal(chunk.tokens.length,1,`${entry.id}: residual moves have individual meanings`);
        assert.equal(chunk.naming,'descriptive');
        assert.equal(chunk.id,undefined);
      }
      offset+=chunk.tokens.length;
    }
    assert.equal(offset,expected.length);
  }
});

test('Residual labels distinguish adjustment, grip rotation, slice and face turns',()=>{
  const checks=[
    ["U'",'Top adjustment','adjustment'],
    ['U2','Top adjustment','adjustment'],
    ["y'",'Cube rotation','rotation'],
    ['M2','Middle slice half turn','slice'],
    ['F','Front turn','face-turn'],
    ['R2','Right half turn','face-turn'],
    ["r'",'Wide right turn','wide-turn'],
  ];
  for(const [move,name,kind] of checks) {
    const chunks=chunkAlgorithm(move);
    assert.equal(chunks.length,1);
    assert.equal(chunks[0].name,name);
    assert.equal(chunks[0].kind,kind);
    assert.equal(chunks[0].named,false);
  }
  assert.match(chunkAlgorithm('U')[0].detail,/not automatically a final AUF/);
  assert.match(chunkAlgorithm("y'")[0].detail,/whole cube/);
});

test('Recognizable macros survive overlapping descriptive windows',()=>{
  const names=alg=>chunkAlgorithm(alg).filter(chunk=>chunk.named).map(chunk=>chunk.name);
  assert.deepEqual(names("R U R' U' R' F R F'"),['Sexy Move','Sledgehammer']);
  assert.deepEqual(names("F R U R' U' F'"),['Sexy Move']);
  assert.deepEqual(names("R U R' U' R U R' U'"),['Sexy Move','Sexy Move']);
  assert.equal(names(BY_ID.get('pll-t').alg)[0],'Sexy Move');
  assert.deepEqual(names(BY_ID.get('pll-y').alg).slice(-2),['Sexy Move','Sledgehammer']);
  assert.deepEqual(names("R U R' U R U2 R'"),['Right insertion','Right lift and half turn']);
  assert.ok(names(BY_ID.get('oll-41').alg).includes('Sune'));
});

test('A rotated trigger cannot fragment two clear F2L blocks to reduce coverage',()=>{
  const chunks=chunkAlgorithm("R U2 R' U' R U R'");
  assert.deepEqual(chunks.map(chunk=>chunk.tokens.join(' ')),["R U2 R'","U' R U R'"]);
  assert.ok(chunks.every(chunk=>chunk.named));
  // These cases can contain a rotated four-move trigger spanning the end of
  // one insertion and the start of another. Prefer the coherent full partition.
  for(const [id,minimum] of Object.entries({'f2l-10':6,'f2l-21':6,'f2l-38':9,'f2l-39':10,'pll-y':14})) {
    const namedMoves=chunkAlgorithm(BY_ID.get(id).alg).filter(chunk=>chunk.named).reduce((sum,chunk)=>sum+chunk.tokens.length,0);
    assert.ok(namedMoves>=minimum,`${id}: an added variant must not reduce explained moves`);
  }
});

test('Wide and ordinary face turns cannot be interchanged by the matcher',()=>{
  const full=chunkAlgorithm("r U r' U'"),mixed=chunkAlgorithm("r U R' U'");
  assert.deepEqual(full.flatMap(chunk=>chunk.tokens),['r','U',"r'","U'"]);
  assert.deepEqual(mixed.flatMap(chunk=>chunk.tokens),['r','U',"R'","U'"]);
  assert.notDeepEqual(full.filter(chunk=>chunk.named).map(chunk=>chunk.id),mixed.filter(chunk=>chunk.named).map(chunk=>chunk.id));
  assert.deepEqual(chunkAlgorithm("Rw U Rw' U'").map(chunk=>chunk.id),full.map(chunk=>chunk.id),'Wide aliases are normalized, not confused with ordinary R.');
});

test('Empty and repeated inputs retain exact move counts and offsets',()=>{
  assert.deepEqual(chunkAlgorithm(''),[]);
  const chunks=chunkAlgorithm("(R U R' U')6");
  assert.equal(chunks.length,6);
  assert.ok(chunks.every(chunk=>chunk.name==='Sexy Move'));
  assert.deepEqual(chunks.map(chunk=>chunk.start),[0,4,8,12,16,20]);
  const first=chunkAlgorithm("R U R' U'");
  first[0].tokens[0]='D';
  assert.equal(chunkAlgorithm("R U R' U'")[0].tokens[0],'R','Callers cannot mutate the matcher’s stored patterns.');
});

test('The beginner corner finish keeps six Inverse Sexy blocks, grip flips, and separate D adjustments',()=>{
  const chunks=chunkAlgorithm(BY_ID.get('beginner-final-corner-twists').alg);
  assert.deepEqual(chunks.map(c=>[c.name,c.tokens.join(' '),c.start,c.naming]),[
    ['Cube rotation','x2',0,'descriptive'],
    ['Inverse Sexy Move',"U R U' R'",1,'variant'],
    ['Inverse Sexy Move',"U R U' R'",5,'variant'],
    ['Inverse Sexy Move',"U R U' R'",9,'variant'],
    ['Inverse Sexy Move',"U R U' R'",13,'variant'],
    ['Bottom turn',"D'",17,'descriptive'],
    ['Inverse Sexy Move',"U R U' R'",18,'variant'],
    ['Inverse Sexy Move',"U R U' R'",22,'variant'],
    ['Bottom turn','D',26,'descriptive'],
    ['Cube rotation','x2',27,'descriptive'],
  ]);
});

test('The pattern study set and search include the expanded catalog',()=>{
  const set=SETS.find(item=>item.id==='Triggers');
  assert.equal(set.count,PATTERNS.length);
  assert.equal(casesForSet('Triggers').length,PATTERNS.length);
  assert.ok(set.name.includes(String(PATTERNS.length)));
  const front=PATTERNS.find(pattern=>pattern.name==='Front inverse Sexy');
  assert.ok(front);
  assert.ok(matchesQuery(front,'front inverse'));
  assert.ok(matchesQuery(front,front.family));
  assert.ok(matchesQuery(front,'variant'));
});
