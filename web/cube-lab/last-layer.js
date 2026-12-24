// Standard CFOP case data. Move sequences are functional notation; coaching copy is original.
// Whole-cube restoration moves are explicit where a reference ends in a different grip.
const OLL_SOURCE = 'https://jperm.net/algs/oll';
const PLL_SOURCE = 'https://jperm.net/algs/pll';

const ollRows = [
  [1,'Dot',"R U2 R2 F R F' U2 R' F R F'"],
  [2,'Dot',"r U r' U2 r U2 R' U2 R U' r'"],
  [3,'Dot',"r' R2 U R' U r U2 r' U M'"],
  [4,'Dot',"M U' r U2 r' U' R U' R' M'"],
  [5,'Square shape',"l' U2 L U L' U l"],
  [6,'Square shape',"r U2 R' U' R U' r'"],
  [7,'Small lightning bolt',"r U R' U R U2 r'"],
  [8,'Small lightning bolt',"l' U' L U' L' U2 l"],
  [9,'Fish shape',"R U R' U' R' F R2 U R' U' F'"],
  [10,'Fish shape',"R U R' U R' F R F' R U2 R'"],
  [11,'Small lightning bolt',"r U R' U R' F R F' R U2 r'"],
  [12,'Small lightning bolt',"M' R' U' R U' R' U2 R U' R r'"],
  [13,'Knight move shape',"F U R U' R2 F' R U R U' R'"],
  [14,'Knight move shape',"R' F R U R' F' R F U' F'"],
  [15,'Knight move shape',"l' U' l L' U' L U l' U l"],
  [16,'Knight move shape',"r U r' R U R' U' r U' r'"],
  [17,'Dot',"F R' F' R2 r' U R U' R' U' M'"],
  [18,'Dot',"r U R' U R U2 r2 U' R U' R' U2 r"],
  [19,'Dot',"r' R U R U R' U' M' R' F R F'"],
  [20,'Dot',"r U R' U' M2 U R U' R' U' M'"],
  [21,'Cross',"R U2 R' U' R U R' U' R U' R'"],
  [22,'Cross',"R U2 R2 U' R2 U' R2 U2 R"],
  [23,'Cross',"R2 D' R U2 R' D R U2 R"],
  [24,'Cross',"r U R' U' r' F R F'"],
  [25,'Cross',"F' r U R' U' r' F R"],
  [26,'Cross',"R U2 R' U' R U' R'"],
  [27,'Cross',"R U R' U R U2 R'"],
  [28,'Corners oriented',"r U R' U' r' R U R U' R'"],
  [29,'Awkward shape',"R U R' U' R U' R' F' U' F R U R'"],
  [30,'Awkward shape',"F R' F R2 U' R' U' R U R' F2"],
  [31,'P shape',"R' U' F U R U' R' F' R"],
  [32,'P shape',"L U F' U' L' U L F L'"],
  [33,'T shape',"R U R' U' R' F R F'"],
  [34,'C shape',"R U R2 U' R' F R U R U' F'"],
  [35,'Fish shape',"R U2 R2 F R F' R U2 R'"],
  [36,'W shape',"L' U' L U' L' U L U L F' L' F"],
  [37,'Fish shape',"F R' F' R U R U' R'"],
  [38,'W shape',"R U R' U R U' R' U' R' F R F'"],
  [39,'Big lightning bolt',"L F' L' U' L U F U' L'"],
  [40,'Big lightning bolt',"R' F R U R' U' F' U R"],
  [41,'Awkward shape',"R U R' U R U2 R' F R U R' U' F'"],
  [42,'Awkward shape',"R' U' R U' R' U2 R F R U R' U' F'"],
  [43,'P shape',"F' U' L' U L F"],
  [44,'P shape',"F U R U' R' F'"],
  [45,'T shape',"F R U R' U' F'"],
  [46,'C shape',"R' U' R' F R F' U R"],
  [47,'Small L shape',"R' U' R' F R F' R' F R F' U R"],
  [48,'Small L shape',"F R U R' U' R U R' U' F'"],
  [49,'Small L shape',"r U' r2 U r2 U r2 U' r"],
  [50,'Small L shape',"r' U r2 U' r2 U' r2 U r'"],
  [51,'I shape',"F U R U' R' U R U' R' F'"],
  [52,'I shape',"R U R' U R U' B U' B' R'"],
  [53,'Small L shape',"l' U2 L U L' U' L U L' U l"],
  [54,'Small L shape',"r U2 R' U' R U R' U' R U' r'"],
  [55,'I shape',"R' F R U R U' R2 F' R2 U' R' U R U R'"],
  [56,'I shape',"r' U' r U' R' U R U' R' U R r' U r"],
  [57,'Corners oriented',"R U R' U' M' U R U' r'"]
];

const ollNames = {21:'H',22:'Pi',23:'U',24:'T',25:'L',26:'Antisune',27:'Sune'};
const ollRecognition = {
  21:'A yellow cross with no yellow corner stickers on top. Both opposite sides have yellow corner pairs (headlights).',
  22:'A yellow cross with no yellow corner stickers on top. Only one side has a pair of yellow corner stickers.',
  23:'A yellow cross with two adjacent yellow corners on top. The other two yellow corner stickers face the same side.',
  24:'A yellow cross with two adjacent yellow corners on top. The other two yellow corner stickers face opposite directions.',
  25:'A yellow cross with two diagonally opposite yellow corners on top.',
  26:'A yellow cross with one yellow corner on top. The three twisted corners run opposite to Sune.',
  27:'A yellow cross with one yellow corner on top. Match the side-facing yellow stickers as well as the top corner.',
  28:'All four yellow corners face up. Two adjacent last-layer edges still need flipping.',
  57:'All four yellow corners face up. Two opposite last-layer edges still need flipping.'
};
const ollTips = {
  6:'A wide-right version of the Antisune pattern: r turns the right two layers together.',
  7:'A wide-right Sune pattern. Notice that only the opening and closing R moves become wide turns.',
  21:'Learn the rhythm in three blocks: R U2 R′ / U′ R U R′ / U′ R U′ R′.',
  22:'Alternate U′ with the R2 moves in the middle; the two U2 moves frame the pattern.',
  23:'The D and D′ moves temporarily reposition a bottom slot. Finish the whole sequence to restore it.',
  24:'Split into two four-move blocks: r U R′ U′ / r′ F R F′.',
  25:'The middle four moves resemble a wide-right Sexy Move. F′ and F help set up and restore the case.',
  26:'This is the inverse of Sune. Keep the opening U2 distinct from the two later U′ turns.',
  27:'Learn as R U R′ / U / R U2 R′. This pattern appears inside many longer algorithms.',
  33:'Sexy Move followed by Sledgehammer: R U R′ U′ / R′ F R F′.',
  41:'Sune followed by the line-to-cross algorithm. Pause between the two familiar parts.',
  45:'F / Sexy Move / F′. The same sequence makes a yellow cross from a line in 2-look OLL.',
  47:'Spot the two consecutive Sledgehammer blocks in the middle.',
  48:'F / Sexy Move / Sexy Move / F′.',
  57:'A Sexy Move starts this case; the M′ and wide r′ restore the middle slice.'
};
const easyOll = new Set([5,6,7,8,21,22,23,24,25,26,27,33,43,44,45,46,48]);

const ollCases = ollRows.map(([number,group,alg]) => ({
  id:`oll-${number}`,stage:'OLL',number,
  name:ollNames[number] || `OLL ${number}`,
  group,alg,
  difficulty:easyOll.has(number) ? 'Starter' : (alg.split(' ').length > 13 ? 'Advanced' : 'Intermediate'),
  twoLook:number >= 21 && number <= 27 ? 'corners' : null,
  recognition:ollRecognition[number] || (group === 'Dot'
    ? 'None of the four yellow edge stickers face up. Distinguish this case by the yellow corners and side stickers.'
    : `Look for the ${group.toLowerCase()} on the yellow face, then compare the side-facing yellow stickers with the preview.`),
  tip:ollTips[number] || 'Keep yellow on top. Match the loaded case orientation before starting; finish the whole sequence to restore F2L.',
  source:OLL_SOURCE,
  aliases:ollNames[number] ? [`OLL ${number}`] : []
}));

const pllRows = [
  ['Aa','Corner cycles',"x L2 D2 L' U' L D2 L' U L'", "x'"],
  ['Ab','Corner cycles',"x' L2 D2 L U L' D2 L U' L", 'x'],
  ['E','Corner cycles',"x' L' U L D' L' U' L D L' U' L D' L' U L D",'x'],
  ['F','Adjacent swaps',"R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R"],
  ['Ga','G permutations',"R2 U R' U R' U' R U' R2 U' D R' U R D'"],
  ['Gb','G permutations',"R' U' R U D' R2 U R' U R U' R U' R2 D"],
  ['Gc','G permutations',"R2 U' R U' R U R' U R2 U D' R U' R' D"],
  ['Gd','G permutations',"R U R' U' D R2 U' R U' R' U R' U R2 D'"],
  ['H','Edge swaps',"M2 U M2 U2 M2 U M2"],
  ['Ja','Adjacent swaps',"x R2 F R F' R U2 r' U r U2", "x'"],
  ['Jb','Adjacent swaps',"R U R' F' R U R' U' R' F R2 U' R'"],
  ['Na','Diagonal swaps',"R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'"],
  ['Nb','Diagonal swaps',"R' U R U' R' F' U' F R U R' F R' F' R U' R"],
  ['Ra','Adjacent swaps',"R U' R' U' R U R D R' U' R D' R' U2 R'"],
  ['Rb','Adjacent swaps',"R2 F R U R U' R' F' R U2 R' U2 R"],
  ['T','Adjacent swaps',"R U R' U' R' F R2 U' R' U' R U R' F'"],
  ['Ua','Edge cycles',"R U' R U R U R U' R' U' R2"],
  ['Ub','Edge cycles',"R2 U R U R' U' R' U' R' U R'"],
  ['V','Diagonal swaps',"R' U R' U' y R' F' R2 U' R' U R' F R F", "y'"],
  ['Y','Diagonal swaps',"F R U' R' U' R U R' F' R U R' U' R' F R F'"],
  ['Z','Edge swaps',"M' U M2 U M2 U M' U2 M2", "U'"]
];
const pllRecognition = {
  Aa:'The edges are in place while three corners cycle. Compare the corner colors with the preview to distinguish Aa from Ab.',
  Ab:'The edges are in place while three corners cycle in the reverse direction to Aa.',
  E:'The edges are in place and the corners need two swaps. There are no corner headlights.',
  F:'One opposite edge swap and one adjacent corner swap. Compare all side bars; a single bar can resemble a T or R case.',
  Ga:'Find corner headlights on the left, then locate the matching corner-edge block. Its position and the edge cycle distinguish the four G cases.',
  Gb:'Find corner headlights on the left and compare the side block with Ga. This is the reverse permutation of Ga.',
  Gc:'Find corner headlights on the left, then use the location of the matching block to distinguish this from Ga.',
  Gd:'Find corner headlights on the left and compare the side block with Gc. This is the reverse permutation of Gc.',
  H:'All corners are placed correctly. Each unsolved edge belongs on the opposite side.',
  Ja:'One adjacent corner pair and one adjacent edge pair swap. Match the long solved block and its side with the preview.',
  Jb:'One adjacent corner pair and one adjacent edge pair swap. This is the mirror partner of Ja.',
  Na:'Diagonal corners swap and opposite edges swap. Match the two corner-edge blocks with the preview.',
  Nb:'Diagonal corners swap and opposite edges swap. This is the mirror partner of Na.',
  Ra:'One adjacent corner pair and one adjacent edge pair swap, with a different block layout from the J cases.',
  Rb:'One adjacent corner pair and one adjacent edge pair swap. Use the side block and headlights to distinguish it from Ra.',
  T:'A pair of corner headlights identifies the adjacent-corner case. In 2-look PLL, solve the corners first and ignore what happens to the edges.',
  Ua:'Corners are solved and one full side is solved. The other three edges cycle in one direction; compare their destination centers.',
  Ub:'Corners are solved and one full side is solved. The three unsolved edges cycle in the reverse direction to Ua.',
  V:'Diagonal corners swap along with two adjacent edges. Compare the solved corner-edge block against the preview.',
  Y:'No side has corner headlights. Use this for a diagonal corner swap in 2-look PLL; solve the edges afterward.',
  Z:'All corners are placed correctly. The edges form two adjacent swaps rather than two opposite swaps.'
};
const pllTips = {
  T:'Starts with Sexy Move. In the 2-look corner step, hold the headlights on the left. Afterward, turn U until the corner side colors match their centers, then identify the edge case.',
  Y:'The ending is Sexy Move + Sledgehammer, like OLL 33. After the 2-look corner step, turn U until the corner side colors match their centers, then identify the edge case.',
  H:'M2 and U turns alternate. Only the middle U turn is a double turn.',
  Z:'Keep the M versus M′ direction clear. Match the preview before starting because two adjacent edge-swap orientations look similar.',
  Ua:'This beginner-friendly version uses only R and U. Keep the solved side at the back, then follow the displayed orientation.',
  Ub:'This beginner-friendly version is the inverse of Ua and uses only R and U.',
  Jb:'A useful next PLL after the 2-look set. Learn its shared middle section alongside T perm.',
  Na:'The middle contains the entire Jb algorithm. Use that familiar block as a memory anchor.',
  Nb:'Learn the F′ U′ F and F R′ F′ blocks separately, then join them with the R/U turns.',
  Ga:'Keep the D and D′ as a matched pair; they temporarily change the bottom alignment.',
  Gb:'This reverses the Ga permutation. Finish the D move to restore the lower layers.',
  Gc:'The direction of the U turns distinguishes this pattern from Ga.',
  Gd:'This reverses the Gc permutation. Track the final D′ restoration.'
};

const pllCases = pllRows.map(([name,group,sourceAlg,restore]) => ({
  id:`pll-${name.toLowerCase()}`,stage:'PLL',number:null,name:`${name} perm`,shortName:name,group,
  alg:sourceAlg+(restore ? ` ${restore}` : ''),
  sourceAlg,
  difficulty:['T','Y','H','Z','Ua','Ub'].includes(name) ? 'Starter' : ['Ga','Gb','Gc','Gd','E','Na','Nb','V'].includes(name) ? 'Advanced' : 'Intermediate',
  twoLook:['T','Y'].includes(name) ? 'corners' : ['Ua','Ub','H','Z'].includes(name) ? 'edges' : null,
  recognition:pllRecognition[name],
  tip:(pllTips[name] || 'Match the side colors to the preview. After the permutation, a final U, U′, or U2 may align the last layer with the centers.')+(restore ? (restore[0] === 'U' ? ` The final ${restore.replaceAll("'",'′')} aligns the last layer with the centers.` : ` The final ${restore.replaceAll("'",'′')} returns the cube to its starting grip.`) : ''),
  source:['Ua','Ub'].includes(name) ? 'https://jperm.net/algs/2lookpll' : PLL_SOURCE,
  aliases:[name,`${name}-perm`],
  ...(name==='Ua' ? {alternatives:[{name:'M-slice version',alg:"M2 U M U2 M' U M2",source:PLL_SOURCE}]} : {}),
  ...(name==='Ub' ? {alternatives:[{name:'M-slice version',alg:"M2 U' M U2 M' U' M2",source:PLL_SOURCE}]} : {})
}));

const twoLookEdges = [
  {
    id:'two-oll-line',stage:'2-look OLL',number:null,name:'Line → cross',group:'1 · Orient edges',
    alg:"F R U R' U' F'",difficulty:'Starter',twoLook:'edges',
    recognition:'Two yellow edges form a straight line. Hold the line horizontally, from left to right. Ignore the corners.',
    tip:'F / Sexy Move / F′. If the yellow cross is already present, skip the edge step.',
    source:'https://jperm.net/algs/2lookoll',aliases:['Line','I-shape','Yellow cross']
  },
  {
    id:'two-oll-elbow',stage:'2-look OLL',number:null,name:'L shape → cross',group:'1 · Orient edges',
    alg:"f R U R' U' f'",difficulty:'Starter',twoLook:'edges',
    recognition:'Two adjacent yellow edges make an L. Hold the yellow edges at the front and right, as shown in the loaded case. Ignore the corners.',
    tip:'Wide f / Sexy Move / wide f′. Lowercase f turns the front two layers together.',
    source:'https://jperm.net/algs/2lookoll',aliases:['L-shape','Elbow','Yellow cross']
  },
  {
    id:'two-oll-dot',stage:'2-look OLL',number:null,name:'Dot → cross',group:'1 · Orient edges',
    alg:"F R U R' U' F' f R U R' U' f'",difficulty:'Starter',twoLook:'edges',
    recognition:'None of the four yellow edge stickers face up. The center is the only yellow sticker that matters for this step; ignore the corners.',
    tip:'Do the line algorithm, then the L-shape algorithm immediately without a setup turn. These two familiar blocks produce the cross.',
    source:'https://jperm.net/algs/2lookoll',aliases:['Dot','Yellow cross']
  }
];

export const LAST_LAYER = [...ollCases,...pllCases,...twoLookEdges];
export const SOURCES = [
  {title:'J Perm · Full OLL',url:OLL_SOURCE},
  {title:'J Perm · Full PLL',url:PLL_SOURCE},
  {title:'J Perm · 2-look OLL',url:'https://jperm.net/algs/2lookoll'},
  {title:'J Perm · 2-look PLL',url:'https://jperm.net/algs/2lookpll'},
  {title:'CubeSkills · OLL reference',url:'https://cubeskills.com/uploads/pdf/tutorials/oll-algorithms.pdf'}
];
