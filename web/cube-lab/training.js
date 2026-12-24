import {Cube, parseAlgorithm, invertAlgorithm, moveInfo} from './cube.js';
import {LAST_LAYER} from './last-layer.js';
import {F2L, PATTERNS} from './f2l-patterns.js';
import {BEGINNER} from './beginner.js';

export const ALL = [...F2L, ...LAST_LAYER, ...PATTERNS, ...BEGINNER];
export const BY_ID = new Map(ALL.map(c => [c.id, c]));
export const SETS = [
  {id:'2look',name:'2-look OLL + PLL · 16 cases',short:'2-look OLL + PLL',description:'The whole last layer in one place: orient edges, orient corners, place corners, place edges.',intro:'All 16 two-look OLL and PLL cases, grouped into four steps. Start with solved first two layers. After each step, look again and skip any step already solved.',count:16},
  {id:'Beginner',name:'Beginner method',short:'Beginner',description:'Reuse Inverse Sexy, its left-hand mirror, and two extra placement patterns across seven steps.',intro:'One main trigger: U R U′ R′. Each example shows how to repeat it or set it up. Sune and the corner cycle are the two extra placement patterns. Open the guide for the complete method.',count:BEGINNER.length},
  {id:'2look-oll',name:'2-look OLL',short:'2-look OLL',description:'Make a yellow cross. Then orient the corners. Just 10 cases.',intro:'First orient the edges (3 cases), then the corners (7 cases). Yellow face diagrams show orientation only; ignore the other colors.',count:10},
  {id:'2look-pll',name:'2-look PLL',short:'2-look PLL',description:'Position the corners. Then the edges. Just 6 cases.',intro:'Solve the corners with T or Y, then solve the edges with Ua, Ub, H, or Z. In the corner step, ignore the edge permutation.',count:6},
  {id:'F2L',name:'F2L · 41 cases',short:'F2L',description:'Find the pair, build it, then insert. A visual guide to intuitive F2L.',intro:'41 cases, grouped by the relationship between the corner and edge. Every case targets the front-right slot. Numbers follow CubeSkills sheet order and may differ from other lists.',count:41},
  {id:'OLL',name:'Full OLL · 57 cases',short:'Full OLL',description:'Orient the entire last layer in one algorithm.',intro:'All 57 standard OLL cases, grouped by yellow sticker shapes. The top shape and side-facing yellow stickers both matter.',count:57},
  {id:'PLL',name:'Full PLL · 21 cases',short:'Full PLL',description:'Permute the last layer in one algorithm.',intro:'All 21 PLL cases, grouped by the pieces they move. Start with the 6 two-look cases, then try Jb and the A permutations.',count:21},
  {id:'Triggers',name:`Named moves · ${PATTERNS.length} patterns`,short:'Named moves',description:'Recognize familiar triggers, their variants, and useful smaller blocks.',intro:'Common cubing names, exact variants, and descriptive learning labels are marked separately. Practice each block from solved to see its effect, then recognize it inside F2L, OLL, and PLL.',count:PATTERNS.length}
];

export function casesForSet(set) {
  if(set==='2look') return [...casesForSet('2look-oll'),...casesForSet('2look-pll')];
  if(set==='Beginner') return [...BEGINNER];
  if(set==='2look-oll') {
    const order=['two-oll-line','two-oll-elbow','two-oll-dot','oll-27','oll-26','oll-24','oll-23','oll-25','oll-22','oll-21'];
    return order.map(id=>BY_ID.get(id));
  }
  if(set==='2look-pll') return ['pll-t','pll-y','pll-ua','pll-ub','pll-h','pll-z'].map(id=>BY_ID.get(id));
  const result=ALL.filter(c=>c.stage===set);
  const order=set==='OLL'?['Cross','T shape','P shape','Square shape','Small lightning bolt','Fish shape','W shape','C shape','I shape','Small L shape','Knight move shape','Big lightning bolt','Corners oriented','Awkward shape','Dot']:
    set==='PLL'?['Edge cycles','Edge swaps','Adjacent swaps','Corner cycles','Diagonal swaps','G permutations']:[...new Set(result.map(c=>c.group))];
  return result.sort((a,b)=>order.indexOf(a.group)-order.indexOf(b.group));
}

export function groupFor(c,set) {
  if(set==='2look') {
    if(c.stage==='PLL') return c.twoLook==='corners'?'3 · PLL: corner positions':'4 · PLL: edge positions';
    return c.twoLook==='edges'?'1 · OLL: yellow edges':'2 · OLL: yellow corners';
  }
  if(set==='2look-oll') return c.twoLook==='edges'?'1 · Make the yellow cross':'2 · Orient the corners';
  if(set==='2look-pll') return c.twoLook==='corners'?'1 · Position the corners':'2 · Position the edges';
  return c.group;
}

// A real OLL completion normally leaves PLL to do. A fixed legal PLL seed makes
// the demo reflect that, without changing the displayed orientation case.
export function setupFor(c,set=c.stage) {
  const cube=new Cube();
  if(c.stage==='Beginner') return cube.applyAlgorithm(c.setupAlg);
  // Combined browsing must keep the same stage targets as the separate drills.
  if(set==='2look') set=c.stage==='PLL'?'2look-pll':'2look-oll';
  if(c.stage==='Triggers') return cube;
  if(c.stage==='OLL'||c.stage==='2-look OLL'||c.stage==='F2L'||(set==='2look-pll'&&c.twoLook==='corners')) {
    cube.applyAlgorithm(invertAlgorithm(BY_ID.get('pll-ua').alg));
  }
  if(c.stage==='2-look OLL'||c.stage==='F2L') cube.applyAlgorithm(invertAlgorithm(BY_ID.get('oll-27').alg));
  return cube.applyAlgorithm(invertAlgorithm(c.alg));
}

export function targetMessage(c,set) {
  if(c.stage==='Beginner') return c.goal;
  if(set==='2look') set=c.stage==='PLL'?'2look-pll':'2look-oll';
  if(c.stage==='Triggers') return 'Pattern complete';
  if(c.stage==='F2L') return 'Pair inserted · F2L restored';
  if(c.stage==='2-look OLL') return 'Yellow cross ready';
  if(c.stage==='OLL') return 'OLL complete · ready for PLL';
  if(c.stage==='PLL'&&set==='2look-pll'&&c.twoLook==='corners') return 'Corners placed · edges next';
  if(c.stage==='PLL') return 'Cube solved';
  return 'Sequence complete';
}

const namedPatterns = PATTERNS.map(p=>({...p,tokens:parseAlgorithm(p.alg)})).sort((a,b)=>b.tokens.length-a.tokens.length);

const faceNames={U:'Top',R:'Right',F:'Front',D:'Bottom',L:'Left',B:'Back'};
function singleMoveChunk(token,start) {
  const base=token[0],wide='urfdlb'.includes(base),half=token.endsWith('2');
  let name,kind,detail=moveInfo(token);
  if(base==='U') {
    name='Top adjustment';kind='adjustment';
    detail+=' This is a single top-layer move between blocks. It may set up the next block or align the result; it is not automatically a final AUF.';
  } else if('xyz'.includes(base)) {
    name='Cube rotation';kind='rotation';
    detail+=' This changes the cube’s grip and the faces that the following move letters refer to.';
  } else if('MES'.includes(base)) {
    name=`Middle slice ${half?'half turn':'turn'}`;kind='slice';
    detail+=' This is one slice move, not a separate named trigger.';
  } else {
    name=`${wide?'Wide ':''}${wide?faceNames[base.toUpperCase()].toLowerCase():faceNames[base]} ${half?'half turn':'turn'}`;
    kind=wide?'wide-turn':'face-turn';
    detail+=' This move stands on its own between the surrounding patterns.';
  }
  return {name,tokens:[token],start,named:false,kind,detail,family:'Single moves',naming:'descriptive',nameNote:'A descriptive move label, not a named multi-move pattern.'};
}

function patternChunk(pattern,start) {
  return {name:pattern.name,id:pattern.id,tokens:[...pattern.tokens],start,named:true,kind:'pattern',family:pattern.family||pattern.group,naming:pattern.naming||'descriptive',nameNote:pattern.nameNote||'',parentId:pattern.parentId,detail:pattern.recognition||''};
}

function isFamiliarMacro(pattern) {
  // Among partitions with equal coverage, favor recognizable triggers and
  // longer named algorithms over overlapping descriptive windows.
  // Coverage comes first so a rotated trigger cannot fragment two clear inserts.
  return pattern.tokens.length>=4&&pattern.naming!=='descriptive';
}

function isBetter(candidate,current) {
  if(candidate.covered!==current.covered)return candidate.covered>current.covered;
  if(candidate.familiar!==current.familiar)return candidate.familiar>current.familiar;
  if(candidate.count!==current.count)return candidate.count<current.count;
  return candidate.chunk.tokens.length>current.chunk.tokens.length;
}

export function chunkAlgorithm(alg) {
  const tokens=parseAlgorithm(alg),best=Array(tokens.length+1);
  best[tokens.length]={familiar:0,covered:0,count:0};
  // Choose the complete partition, not just the first available substring.
  // Ties preserve longer coherent blocks; no move is reordered or simplified.
  for(let i=tokens.length-1;i>=0;i--) {
    const tail=best[i+1];
    best[i]={familiar:tail.familiar,covered:tail.covered,count:tail.count+1,chunk:singleMoveChunk(tokens[i],i),next:i+1};
    for(const pattern of namedPatterns) {
      const length=pattern.tokens.length;
      // Long standalone patterns teach their building blocks. In particular,
      // Sune remains right insertion + U + right lift and half turn.
      if(length>tokens.length-i||(length===tokens.length&&length>4)||!pattern.tokens.every((move,j)=>move===tokens[i+j]))continue;
      const rest=best[i+length];
      const candidate={familiar:rest.familiar+(isFamiliarMacro(pattern)?length:0),covered:rest.covered+length,count:rest.count+1,chunk:patternChunk(pattern,i),next:i+length};
      if(isBetter(candidate,best[i]))best[i]=candidate;
    }
  }
  const chunks=[];
  for(let i=0;i<tokens.length;i=best[i].next)chunks.push(best[i].chunk);
  return chunks;
}

export function matchesQuery(c,query) {
  const q=query.trim().toLowerCase().replace(/[’′]/g,"'");
  return !q||[c.name,c.id,c.group,c.family,c.naming,c.alg,...(c.aliases||[])].join(' ').toLowerCase().includes(q);
}

export function randomScramble(length=22) {
  const faces=['R','U','F','L','D','B'],suffixes=['',"'",'2'],axis={R:0,L:0,U:1,D:1,F:2,B:2};
  const moves=[];
  let lastAxis=-1;
  for(let i=0;i<length;i++) {
    const candidates=faces.filter(f=>axis[f]!==lastAxis);
    const f=candidates[Math.floor(Math.random()*candidates.length)];
    moves.push(f+suffixes[Math.floor(Math.random()*3)]);lastAxis=axis[f];
  }
  return moves;
}
