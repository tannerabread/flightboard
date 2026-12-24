import {invertAlgorithm} from './cube.js';

// A trigger-first layer-by-layer path. White stays down through step 6; the
// final lesson explicitly flips yellow down to reuse the same Inverse Sexy.
// Legal setups preserve the canonical center grip at every drill's start/end.
const RUBIKS = 'https://rubiks.com/solve-guide';
const JHCUBING = 'https://jhcubing.weebly.com/3x3-beginner.html';
const JPERM = 'https://jperm.net/3x3';
const RUWIX = 'https://ruwix.com/the-rubiks-cube/how-to-solve-the-rubiks-cube-beginners-method/';
const EDGES_SOURCE = `${RUWIX}step-5-swap-yellow-edges/`;
const POSITION_SOURCE = `${RUWIX}step-6-position-yellow-corners/`;

const INVERSE_SEXY = "U R U' R'";
const MIRROR_INVERSE_SEXY = "U' L' U L";
const WHITE_RIGHT = `(${INVERSE_SEXY})5`;
const WHITE_FRONT = INVERSE_SEXY;
const WHITE_UP = `(${INVERSE_SEXY})3`;
const MIDDLE_RIGHT = `${INVERSE_SEXY} y ${MIRROR_INVERSE_SEXY} y'`;
const MIDDLE_LEFT = `${MIRROR_INVERSE_SEXY} y' ${INVERSE_SEXY} y`;
const CROSS_BLOCK = `F ${INVERSE_SEXY} F'`;
const EDGE_SWAP = "R U R' U R U2 R' U";
const CORNER_CYCLE = "U R U' L' U R' U' L";
const FINISH_TWISTS = `x2 (${INVERSE_SEXY})4 D' (${INVERSE_SEXY})2 D x2`;

function example(data, goalSeed) {
  return {
    stage:'Beginner', difficulty:'Starter',
    ...data,
    setupAlg:[goalSeed, ...invertAlgorithm(data.alg)].filter(Boolean).join(' '),
  };
}

export const BEGINNER = [
  example({
    id:'beginner-daisy', number:1, lessonId:'white-cross', group:'1 · White cross',
    name:'Daisy into the white cross', diagramStage:'F2L', alg:'F2 R2 B2 L2',
    recipe:'Match each petal, then turn its side twice',
    recognition:'Four white edge petals surround the yellow center. In this example, every petal already matches its side center.',
    tip:'A side-face half turn sends its aligned white petal to the bottom. On your own cube, line up each petal with U before turning its side twice.',
    goal:'White cross ready. Match and insert the white corners next.',
    practiceNote:'Worked example: an already aligned daisy becomes a matching white cross. White corners are left to do.',
    source:RUBIKS,
  }, WHITE_RIGHT),
  example({
    id:'beginner-cross-align', number:2, lessonId:'white-cross', group:'1 · White cross',
    name:'Line up the last white edge', diagramStage:'F2L', alg:'U F2',
    recipe:'Top alignment + front half turn',
    recognition:'Three white cross edges are solved. The white/green edge is at upper-right with white facing up.',
    tip:'U lines the green sticker up with the green front center. F2 puts that white edge on the bottom without changing the other cross edges.',
    goal:'White cross ready. All four edge side colors match their centers.',
    practiceNote:'Worked example: finish the last cross edge, then move on to white corners.',
    source:RUBIKS,
  }, WHITE_RIGHT),
  example({
    id:'beginner-corner-right', number:3, lessonId:'white-corners', group:'2 · White corners',
    name:'White corner: white faces right', diagramStage:'F2L', alg:WHITE_RIGHT,
    recipe:'Inverse Sexy × 5',
    recognition:'The white/green/orange corner is above its front-right slot. White faces right and green faces front.',
    tip:'Keep repeating the same Inverse Sexy block five times. Finish all four moves each time; check the white corner only between complete blocks.',
    goal:'First layer complete. Find a middle-layer edge next.',
    practiceNote:'Worked example: five repeats of one familiar block solve this white-right corner. The white cross and the other white corners stay solved after each complete block.',
    source:JHCUBING,
  }, MIDDLE_RIGHT),
  example({
    id:'beginner-corner-front', number:4, lessonId:'white-corners', group:'2 · White corners',
    name:'White corner: white faces front', diagramStage:'F2L', alg:WHITE_FRONT,
    recipe:'Inverse Sexy × 1',
    recognition:'The white/green/orange corner is above its front-right slot. White faces front and orange faces right.',
    tip:'Use one complete U R U\' R\' block. The corner drops into the bottom-front-right slot.',
    goal:'First layer complete. Find a middle-layer edge next.',
    practiceNote:'Worked example: one Inverse Sexy block solves the white-front corner.',
    source:JHCUBING,
  }, MIDDLE_RIGHT),
  example({
    id:'beginner-corner-up', number:5, lessonId:'white-corners', group:'2 · White corners',
    name:'White corner: white faces up', diagramStage:'F2L', alg:WHITE_UP,
    recipe:'Inverse Sexy × 3',
    recognition:'The white/green/orange corner sits at upper-front-right with white on top, directly above its destination.',
    tip:'Repeat Inverse Sexy three times with the same grip. The corner moves in and out of the slot before the third block finishes it.',
    goal:'First layer complete. Find a middle-layer edge next.',
    practiceNote:'Worked example: three repeats handle white-up. This uses the same block as the other two white-corner examples.',
    source:JHCUBING,
  }, MIDDLE_RIGHT),
  example({
    id:'beginner-middle-right', number:6, lessonId:'middle-edges', group:'3 · Middle edges',
    name:'Middle edge: insert to the right', diagramStage:'F2L', alg:MIDDLE_RIGHT,
    recipe:'Inverse Sexy → y regrip → mirrored Inverse Sexy → y′ return',
    recognition:'The green/orange edge is at upper-front. Green matches the front center; orange on top belongs at the right.',
    tip:'Do Inverse Sexy, physically turn the whole cube with y to face the old right side, then do the mirrored block. The final y\' restores the starting grip.',
    goal:'First two layers complete. Make the yellow cross next.',
    practiceNote:'Worked example: two familiar blocks insert the edge. The two y moves are whole-cube regrips; dragging the camera does not perform them.',
    source:JHCUBING,
  }, `${EDGE_SWAP} ${CROSS_BLOCK}`),
  example({
    id:'beginner-middle-left', number:7, lessonId:'middle-edges', group:'3 · Middle edges',
    name:'Middle edge: insert to the left', diagramStage:'F2L', alg:MIDDLE_LEFT,
    recipe:'Mirrored Inverse Sexy → y′ regrip → Inverse Sexy → y return',
    recognition:'The green/red edge is at upper-front. Green matches the front center; red on top belongs at the left.',
    tip:'Do the mirrored block, physically turn the whole cube with y\' to face the old left side, then do Inverse Sexy. The final y restores the starting grip.',
    goal:'First two layers complete. Make the yellow cross next.',
    practiceNote:'Worked example: use the same two blocks in the opposite order, with the leftward regrip between them.',
    source:JHCUBING,
  }, `${EDGE_SWAP} ${CROSS_BLOCK}`),
  example({
    id:'beginner-yellow-line', number:8, lessonId:'yellow-cross', group:'4 · Yellow cross',
    name:'Yellow cross: horizontal line', diagramStage:'OLL', alg:`(${CROSS_BLOCK})2`,
    recipe:'Front setup + Inverse Sexy + undo front, twice',
    recognition:'Yellow edges make a left-to-right line through the yellow center. Ignore the yellow corners.',
    tip:'Use F, Inverse Sexy, F\' twice. The first pass makes a back-left L; the second completes the cross without a regrip.',
    goal:'Yellow cross ready. Align its side colors next.',
    practiceNote:'Worked example: the same wrapped Inverse Sexy turns a line into an L and then a cross.',
    source:JHCUBING,
  }, EDGE_SWAP),
  example({
    id:'beginner-yellow-elbow', number:9, lessonId:'yellow-cross', group:'4 · Yellow cross',
    name:'Yellow cross: back-left L', diagramStage:'OLL', alg:CROSS_BLOCK,
    recipe:'Front setup + Inverse Sexy + undo front',
    recognition:'The two yellow edge arms point toward the back and left when viewed from above.',
    tip:'Turn F, do Inverse Sexy once, then undo F with F\'. This completes the cross from the back-left L.',
    goal:'Yellow cross ready. Align its side colors next.',
    practiceNote:'Worked example: a front-face setup lets Inverse Sexy orient the two remaining yellow edges.',
    source:JHCUBING,
  }, EDGE_SWAP),
  example({
    id:'beginner-yellow-dot', number:10, lessonId:'yellow-cross', group:'4 · Yellow cross',
    name:'Yellow cross: dot', diagramStage:'OLL', alg:`${CROSS_BLOCK} U (${CROSS_BLOCK})2`,
    recipe:'Wrapped Inverse Sexy → U alignment → two more passes',
    recognition:'None of the four top edge stickers is yellow. Any yellow corner stickers do not count.',
    tip:'F + Inverse Sexy + F\' makes a front-to-back line. U turns that line sideways; two more passes finish the cross.',
    goal:'Yellow cross ready. Align its side colors next.',
    practiceNote:'Worked example: dot, vertical line, horizontal line, L, cross. The U between the first and second passes sets up the next use of the same block.',
    source:JHCUBING,
  }, EDGE_SWAP),
  example({
    id:'beginner-yellow-edge-swap', number:11, lessonId:'yellow-edges', group:'5 · Align yellow edges',
    name:'Yellow edges: swap front and left', diagramStage:'PLL', alg:EDGE_SWAP,
    recipe:'Extra pattern: Sune + top alignment',
    recognition:'The yellow cross is complete. Back and right edges match their centers; front and left need to swap.',
    tip:'This step adds Sune: R U R\' U R U2 R\'. Hold the two matching edges at back and right, then include the final U to finish the swap.',
    goal:'All edges aligned. Put the yellow corners in their correct slots next.',
    practiceNote:'Worked example: Sune plus U aligns the yellow cross. It is a separate pattern to learn, and yellow corners are left for the next step.',
    source:EDGES_SOURCE,
  }, CORNER_CYCLE),
  example({
    id:'beginner-yellow-corner-cycle', number:12, lessonId:'yellow-corner-position', group:'6 · Position yellow corners',
    name:'Yellow corners: cycle the other three', diagramStage:'PLL', alg:CORNER_CYCLE,
    recipe:'Extra pattern: corner cycle (Niklas variant)',
    recognition:'All edges are solved. Only the upper-front-right corner has the right three colors for its slot, even though it is twisted.',
    tip:'Keep that correct corner at upper-front-right. This eight-move corner cycle is a Niklas variant that leaves the edges fixed.',
    goal:'Every piece is in its correct slot. Orient the yellow corners to finish.',
    practiceNote:'Worked example: the second extra pattern places the remaining corners. Two yellow corners are still twisted.',
    source:POSITION_SOURCE,
  }, FINISH_TWISTS),
  example({
    id:'beginner-final-corner-twists', number:13, lessonId:'yellow-corner-orientation', group:'7 · Orient yellow corners',
    name:'Finish two twisted yellow corners', diagramStage:'PLL', alg:FINISH_TWISTS,
    recipe:'Flip → Inverse Sexy × 4 → D′ → Inverse Sexy × 2 → align → flip back',
    recognition:'Every piece is in its correct slot. The upper-front-right and upper-back-right corners need twisting.',
    tip:'x2 flips white up and yellow down, with blue front. Do four Inverse Sexy blocks, D\', two blocks, then D. Only after all twists and the alignment are complete does x2 return yellow up.',
    goal:'Cube solved. Every face matches its center.',
    practiceNote:'Complete worked example: flip the cube to reuse Inverse Sexy. While yellow is down, keep the same grip and move only D between corners. The other layers look disturbed until the full process is finished.',
    source:JHCUBING,
  }, ''),
];

export const BEGINNER_LESSONS = [
  {
    id:'white-cross', number:1, title:'Build the white cross',
    pattern:'Intuitive setup: match an edge, then turn its side twice.',
    goal:'Four white edges surround the white center, and their side colors match the side centers.',
    hold:'Yellow center up, white center down. Examples start with green front and orange right.',
    instructions:[
      'Start with a daisy: bring the four white edge stickers to the top around the yellow center. Edges have two stickers; ignore corners for now.',
      'A white edge pointing down comes up with a half turn of its side face. An edge in the middle needs a side turn that brings white to the top. Turn U first if the destination already holds a white petal.',
      'If white faces sideways on a top or bottom edge, turn that side once to move the edge into the middle, then lift it using the neighboring side. Use U to clear any white petal from the next destination before turning that side.',
      'For each petal, turn U until its other color lines up with the matching side center. Turn that side face twice to send white to the bottom.',
      'Repeat the align-and-half-turn step for all four edges. Check the four side matches as well as the white cross before continuing.',
    ],
    caution:'The daisy drill starts with all four petals already aligned. On a scrambled cube, find and align each edge first.',
    caseIds:['beginner-daisy','beginner-cross-align'],
  },
  {
    id:'white-corners', number:2, title:'Finish the white layer',
    pattern:'Reuse Inverse Sexy: U R U′ R′.',
    goal:'The white face is complete and the bottom row of each side matches its center.',
    hold:'Keep white down. Regrip around the vertical axis so the destination is at bottom-front-right.',
    instructions:[
      'Find a top-layer white corner. Match its other two colors to the centers, then use U to put it directly above its destination at upper-front-right.',
      'Repeat the same Inverse Sexy block, U R U\' R\', until that corner is solved. White facing front takes one block; white up takes three; white right takes five.',
      'Check only after each full four-move block. Keep the same grip while repeating; the other white corners and cross return after each block.',
      'To release a misplaced or twisted white corner from the bottom, hold it at bottom-front-right and do Inverse Sexy once. Find it on top and line it up over the correct slot.',
      'Repeat for the other white corners. Regrip between targets while keeping white down.',
    ],
    caution:'More repeats can mean more turns, but you only memorize one four-move pattern for these three orientations.',
    caseIds:['beginner-corner-right','beginner-corner-front','beginner-corner-up'],
  },
  {
    id:'middle-edges', number:3, title:'Fill the middle layer',
    pattern:'Inverse Sexy + regrip + mirrored Inverse Sexy. Reverse the order for the left slot.',
    goal:'The first two layers match their centers all the way around.',
    hold:'White down. Face the center matching the edge\'s side-facing sticker.',
    instructions:[
      'Find a top edge with no yellow. Use U to match its side-facing color to a center and hold that center at the front. The color on top tells you whether its slot is on the right or left.',
      'Right slot: do Inverse Sexy (U R U\' R\'), then y to face the old right side, then the mirrored block (U\' L\' U L). Our example finishes with y\' to return to its starting grip.',
      'Left slot: do the mirrored block, then y\' to face the old left side, then Inverse Sexy. Our example finishes with y to return to its starting grip.',
      'The y moves turn the whole cube. Perform them as part of the sequence; rotating the simulator camera only changes your view.',
      'If the needed edge is stuck or flipped in a middle slot, use the matching insert to put any top edge there. Find the released edge on top, align it, and insert it correctly. Continue until all four middle edges are solved.',
    ],
    caseIds:['beginner-middle-right','beginner-middle-left'],
  },
  {
    id:'yellow-cross', number:4, title:'Make the yellow cross',
    pattern:'Wrap Inverse Sexy: F → U R U′ R′ → F′.',
    goal:'All four yellow edges point up. Their side colors can wait for the next step.',
    hold:'Yellow up. View the top from above, with the front edge nearest you.',
    instructions:[
      'Use one reusable recipe: F, one Inverse Sexy block, then F\'. Each pass has the same front-face setup and undo.',
      'Look only at the four edge stickers around the yellow center. If they already form a cross, skip this step.',
      'L shape: put the yellow arms at back and left, then do one pass. Line: put it left to right, then do two passes with the same grip; the first makes the back-left L.',
      'Dot: do one pass to make a front-to-back line, then U to turn that line sideways. Do two more passes to finish the cross.',
    ],
    caution:'These holding instructions and repeat counts use Inverse Sexy inside F and F′. Always complete the full wrapped block before inspecting the shape.',
    caseIds:['beginner-yellow-line','beginner-yellow-elbow','beginner-yellow-dot'],
  },
  {
    id:'yellow-edges', number:5, title:'Align the yellow edges',
    pattern:'Extra pattern 1: Sune (R U R′ U R U2 R′), then U to align.',
    goal:'Each yellow edge\'s side color matches the center below it.',
    hold:'Yellow up. For the swap, hold two adjacent matching edges at back and right.',
    instructions:[
      'Turn U and compare the yellow edges with their side centers. Find two matches, or four. Four matches means this step is done.',
      'This step adds Sune, R U R\' U R U2 R\'. When two adjacent edges match, regrip them to back and right. Do Sune followed by U to swap the front and left edges.',
      'If the two matches are opposite, do Sune and U once. Use U to find adjacent matches, regrip them to back and right, then repeat.',
      'Check all four edge side colors. The final U is the alignment included in each worked sequence.',
    ],
    caseIds:['beginner-yellow-edge-swap'],
  },
  {
    id:'yellow-corner-position', number:6, title:'Put yellow corners in their slots',
    pattern:'Extra pattern 2: corner cycle (Niklas variant), U R U′ L′ U R′ U′ L.',
    goal:'Each yellow corner has the three colors of its surrounding centers. Its yellow sticker may still face sideways.',
    hold:'Yellow up. Regrip so a correctly placed corner is at upper-front-right.',
    instructions:[
      'Match each corner\'s three colors to the three centers around its slot. Ignore the direction its yellow sticker faces. Skip this step if every corner belongs in its slot.',
      'Keep one correct corner at upper-front-right and use U R U\' L\' U R\' U\' L. This is the second extra pattern: a corner cycle from the Niklas family. Repeat if the other three corners still need to cycle.',
      'If no corner is correctly placed, use the sequence once. Find the resulting correct corner, regrip it to upper-front-right, then continue.',
      'Use a whole-cube regrip when choosing the front for this step. A U turn alone would move the already aligned edges.',
    ],
    caseIds:['beginner-yellow-corner-cycle'],
  },
  {
    id:'yellow-corner-orientation', number:7, title:'Twist the last corners and finish',
    pattern:'Flip yellow down and reuse Inverse Sexy. D turns bring the next corner to the working spot.',
    goal:'All six faces are solved, including the layers temporarily disturbed while twisting corners.',
    hold:'First flip the whole cube with x2 so white is up and yellow is down. Put a twisted corner at bottom-front-right, then keep that whole-cube grip until all corners are finished.',
    instructions:[
      'At bottom-front-right, repeat Inverse Sexy (U R U\' R\') until that corner\'s yellow sticker points down. A twisted corner needs two or four complete blocks.',
      'Always finish the final R\' in the block. Inspect the corner only after all four moves, even if a useful sticker appears earlier.',
      'Keep the same front center facing you. Turn only D, D\', or D2 to bring another unfinished yellow corner to bottom-front-right. Repeat the same block for it; skip corners already yellow-down.',
      'After every yellow corner points down, align the bottom side colors with a D turn. The other layers recover when the complete process is finished.',
      'The worked example starts yellow-up, so its first x2 performs the flip. After four blocks, D\', two blocks, and D, its last x2 returns the solved cube to yellow-up. On your own cube the repeat counts depend on each corner.',
    ],
    caution:'The other layers look scrambled partway through this step. Keep the same grip, finish each block, and use only D turns between corners. Flip back only after every corner and the final alignment are complete.',
    caseIds:['beginner-final-corner-twists'],
  },
];

export const BEGINNER_SOURCES = [
  {title:'Rubik\'s official guide: daisy and white cross',url:RUBIKS},
  {title:'JH Cubing: beginner method using Inverse Sexy and its mirror',url:JHCUBING},
  {title:'J Perm: repeated-trigger beginner method and flipped final corners',url:JPERM},
  {title:'Ruwix: Sune for yellow-edge alignment',url:EDGES_SOURCE},
  {title:'Ruwix: corner cycle with the correct corner at front-right',url:POSITION_SOURCE},
];
