/* Cube corner data: everything the three pages show. Edit here; the view code only draws it.

   Algorithm lines are arrays of parts:
     "R U R' U'"                      plain moves
     ["sexy", "(R U R' U')", "sexy"]  a chip: [kind, moves, label?, "side"?]  (label shows under the chip, or beside it with "side")
   chip kinds: sexy (cyan), sledge (violet), wide (wide sexy, cyan outline), grp (grey plain group), sune (violet, beginner)

   BEGINNER: intro = [heading, how-to-read text]; steps[] = {n, w (card width px), title, blocks[]}. Blocks, in order:
     {t:"p", s, pic?}  paragraph (pic floats to its right)     {t:"cap", s}  small caption     {t:"foot", s}  grey footnote
     {t:"alg", rows}   algorithm rows (parts as above)         {t:"pics", list}  a row of small pictures
   A picture is {label, grid} (3x3 top, 1 = yellow, 2 = white) with optional edges (yellow-or-not bars, as OLL) or
   {label, bars, arrows} (coloured bars + arrows, as PLL). Rules and algorithms were checked in a cube simulator.

   OLL cases: grid = the 3x3 top (1 = yellow), edges = the yellow-or-not side bars (t/r/b/l, 3 each).
   PLL cases: bars = the coloured side bars (G green, O orange, B blue, R red; t/r/b/l, 3 each, top is all yellow),
              arrows = [colour c|v, x1, y1, x2, y2, "one"?] ("one" = head at x2,y2 only, for a 3-cycle; otherwise a double-headed swap) on a 0..90 grid (one cell = 30). The algorithms and diagrams were
              verified in a cube simulator: copy, do not "fix". */
(function () {
  'use strict';
  var FB = window.FB = window.FB || {};
  var BEGINNER = {
    intro: ["HOW TO READ THE MOVES", "Yellow on top, white on the bottom; the side facing you is the FRONT.  R = right side turns away from you · R' = toward you · L = left side turns toward you · U = top turns to the left · U' = top to the right · F = front turns clockwise · 2 = turn twice"],
    steps: [
      {"n": 1, "w": 212, "title": "White cross (daisy)", "blocks": [{"t": "p", "s": "Yellow centre on top. Bring all 4 white edges up around it like petals. Then, one petal at a time: turn the top until the petal's side colour matches the centre below it, and turn that side twice.", "pic": {"label": "daisy", "grid": [0, 2, 0, 2, 1, 2, 0, 2, 0]}}, {"t": "foot", "s": "Now white is on the bottom — keep it there."}]},
      {"n": 2, "w": 238, "title": "White corners", "blocks": [{"t": "p", "s": "Find a top-layer corner with white. Turn the top until it sits above its spot (its two colours match the side centres). Hold that spot at front-right and repeat:"}, {"t": "alg", "rows": [[["sexy", "(R U R' U')", "sexy"]]]}, {"t": "p", "s": "until the corner drops in white-side down (1, 3 or 5 times). Do all 4."}]},
      {"n": 3, "w": 268, "title": "Middle edges", "blocks": [{"t": "p", "s": "Find a top edge with no yellow. Turn the top until its front colour matches the front centre. Its top colour tells you which way it goes:"}, {"t": "cap", "s": "Goes right:"}, {"t": "alg", "rows": [["U", ["grp", "(R U' R')"], ["grp", "(U' F' U F)"]]]}, {"t": "cap", "s": "Goes left:"}, {"t": "alg", "rows": [["U'", ["grp", "(L' U L)"], ["grp", "(U F U' F')"]]]}, {"t": "foot", "s": "Edge stuck in the middle the wrong way? Do either one to pop it out."}]},
      {"n": 4, "w": 250, "title": "Yellow cross", "blocks": [{"t": "p", "s": "Look only at the yellow edges on top. Hold your shape as shown, then do:"}, {"t": "pics", "list": [{"label": "dot", "grid": [0, 0, 0, 0, 1, 0, 0, 0, 0]}, {"label": "L: back & left", "grid": [0, 1, 0, 1, 1, 0, 0, 0, 0]}, {"label": "line: left–right", "grid": [0, 0, 0, 1, 1, 1, 0, 0, 0]}]}, {"t": "alg", "rows": [["F", ["sexy", "(R U R' U')", "sexy"], "F'"]]}, {"t": "p", "s": "Repeat until it's a cross."}]},
      {"n": 5, "w": 376, "title": "Yellow top", "blocks": [{"t": "p", "s": "Count the yellow corners on top. Hold as shown, do the moves, and repeat until the top is all yellow."}, {"t": "pics", "list": [{"label": "1 corner: front-left", "grid": [0, 1, 0, 1, 1, 1, 1, 1, 0], "edges": {"t": [1, 0, 0], "r": [1, 0, 0], "b": [0, 0, 1], "l": [0, 0, 0]}}, {"label": "none: yellow on the left", "grid": [0, 1, 0, 1, 1, 1, 0, 1, 0], "edges": {"t": [0, 0, 0], "r": [1, 0, 1], "b": [0, 0, 0], "l": [1, 0, 1]}}, {"label": "2 corners: yellow facing you", "grid": [1, 1, 1, 1, 1, 1, 0, 1, 0], "edges": {"t": [0, 0, 0], "r": [0, 0, 0], "b": [1, 0, 1], "l": [0, 0, 0]}}]}, {"t": "alg", "rows": [[["sune", "R U R' U R U2 R'", "SUNE"]]]}]},
      {"n": 6, "w": 298, "title": "Corners in place", "blocks": [{"t": "p", "s": "Turn the top until one side has 'headlights' (both top corners the same colour). Hold them at the back and do:", "pic": {"label": "headlights at the back", "bars": {"t": ["O", "B", "O"], "r": ["G", "O", "R"], "b": ["G", "G", "B"], "l": ["B", "R", "R"]}, "arrows": []}}, {"t": "alg", "rows": [["R' F R' B2 R F' R' B2 R2"]]}, {"t": "p", "s": "No headlights anywhere? Do it once, then look again."}]},
      {"n": 7, "w": 298, "title": "Edges in place", "blocks": [{"t": "p", "s": "Turn the top so the corners match the sides. Find the side whose top row is all one colour and hold it at the back. Do:", "pic": {"label": "solved side at the back", "bars": {"t": ["B", "B", "B"], "r": ["O", "R", "O"], "b": ["G", "O", "G"], "l": ["R", "G", "R"]}, "arrows": [["c", 49.2, 70.8, 70.8, 49.2, "one"], ["c", 69.0, 45.0, 21.0, 45.0, "one"], ["c", 19.2, 49.2, 40.8, 70.8, "one"]]}}, {"t": "alg", "rows": [["R U' R U R U R U' R' U' R2"]]}, {"t": "p", "s": "Repeat until solved (no full side yet? do it once first)."}]}
    ]
  };
  var OLL = {
    sections: [["LOOK 1 · YELLOW CROSS", "3 CASES"], ["LOOK 2 · YELLOW CORNERS", "7 CASES"]],
    cases: [
      {"name": "Line", "sec": 0, "grid": [0, 0, 1, 1, 1, 1, 0, 0, 1], "edges": {"t": [0, 1, 0], "r": [0, 0, 0], "b": [0, 1, 0], "l": [1, 0, 1]}, "lines": [["F", ["sexy", "(R U R' U')", "sexy"], "F'"]]},
      {"name": "L shape", "sec": 0, "grid": [0, 0, 1, 0, 1, 1, 0, 1, 1], "edges": {"t": [0, 1, 0], "r": [0, 0, 0], "b": [0, 0, 0], "l": [1, 1, 1]}, "lines": [["f", ["sexy", "(R U R' U')", "sexy"], "f'"]]},
      {"name": "Dot", "sec": 0, "grid": [0, 0, 0, 0, 1, 0, 0, 0, 0], "edges": {"t": [0, 1, 1], "r": [0, 1, 0], "b": [0, 1, 1], "l": [1, 1, 1]}, "lines": [["F", ["sexy", "(R U R' U')", "sexy"], "F'"], ["f", ["sexy", "(R U R' U')", "sexy"], "f'"]]},
      {"name": "Sune", "sec": 1, "grid": [0, 1, 0, 1, 1, 1, 1, 1, 0], "edges": {"t": [1, 0, 0], "r": [1, 0, 0], "b": [0, 0, 1], "l": [0, 0, 0]}, "lines": [["R U R' U R U2 R'"]]},
      {"name": "Antisune", "sec": 1, "grid": [0, 1, 1, 1, 1, 1, 0, 1, 0], "edges": {"t": [0, 0, 0], "r": [0, 0, 1], "b": [1, 0, 0], "l": [1, 0, 0]}, "lines": [["R U2 R' U' R U' R'"]]},
      {"name": "H", "sec": 1, "grid": [0, 1, 0, 1, 1, 1, 0, 1, 0], "edges": {"t": [1, 0, 1], "r": [0, 0, 0], "b": [1, 0, 1], "l": [0, 0, 0]}, "lines": [["R U2 R' U'"], [["sexy", "(R U R' U')", "sexy", "side"]], ["R U' R'"]]},
      {"name": "Pi", "sec": 1, "grid": [0, 1, 0, 1, 1, 1, 0, 1, 0], "edges": {"t": [0, 0, 1], "r": [0, 0, 0], "b": [0, 0, 1], "l": [1, 0, 1]}, "lines": [["R U2 R2 U' R2 U'"], ["R2 U2 R"]]},
      {"name": "U", "sec": 1, "grid": [0, 1, 0, 1, 1, 1, 1, 1, 1], "edges": {"t": [1, 0, 1], "r": [0, 0, 0], "b": [0, 0, 0], "l": [0, 0, 0]}, "lines": [["R2 D'", ["grp", "(R U2 R')"]], ["D", ["grp", "(R U2 R)"]]]},
      {"name": "T", "sec": 1, "grid": [0, 1, 1, 1, 1, 1, 0, 1, 1], "edges": {"t": [1, 0, 0], "r": [0, 0, 0], "b": [1, 0, 0], "l": [0, 0, 0]}, "lines": [[["wide", "(r U R' U')", "wide sexy"]], [["sledge", "(r' F R F')", "sledge (wide)"]]]},
      {"name": "L", "sec": 1, "grid": [0, 1, 1, 1, 1, 1, 1, 1, 0], "edges": {"t": [0, 0, 0], "r": [0, 0, 0], "b": [0, 0, 1], "l": [1, 0, 0]}, "lines": [["F'", ["wide", "(r U R' U')", "wide sexy"]], [["grp", "(r' F R)"]]]}
    ]
  };
  var PLL = {
    sections: [["LOOK 1 · CORNERS", "2 CASES · FIX THESE FIRST"], ["LOOK 2 · EDGES", "4 CASES · THEN MOVE THE EDGES"]],
    cases: [
      {"h": 160, "bars": {"t": ["B", "B", "O"], "r": ["G", "R", "B"], "b": ["G", "G", "O"], "l": ["R", "O", "R"]}, "arrows": [["v", 75.0, 69.0, 75.0, 21.0], ["c", 21.0, 45.0, 69.0, 45.0]], "front": "FRONT ▼", "name": "T perm", "tag": "T-PERM", "desc": "headlights on the left · ignore the edges", "lines": [[["sexy", "(R U R' U')", "sexy"], "R' F R2 U' R'"], ["U'", ["grp", "(R U R')"], "F'"]], "sec": 0},
      {"h": 160, "bars": {"t": ["G", "R", "B"], "r": ["O", "O", "R"], "b": ["G", "G", "B"], "l": ["O", "B", "R"]}, "arrows": [["v", 70.8, 70.8, 19.2, 19.2], ["c", 40.8, 19.2, 19.2, 40.8]], "front": "FRONT ▼", "name": "Diagonal", "tag": "Y-PERM", "desc": "no headlights anywhere", "lines": [["F", ["grp", "(R U' R' U')"], ["grp", "(R U R')"], "F'"], [["sexy", "(R U R' U')", "sexy"], ["sledge", "(R' F R F')", "sledge"]]], "sec": 0},
      {"h": 118, "bars": {"t": ["B", "B", "B"], "r": ["O", "R", "O"], "b": ["G", "O", "G"], "l": ["R", "G", "R"]}, "arrows": [["c", 49.2, 70.8, 70.8, 49.2, "one"], ["c", 69.0, 45.0, 21.0, 45.0, "one"], ["c", 19.2, 49.2, 40.8, 70.8, "one"]], "front": "FRONT ▼", "name": "Ua", "tag": "3-CYCLE", "desc": "solved side at back", "lines": [["R U' R U R U R U' R' U' R2"]], "sec": 1},
      {"h": 118, "bars": {"t": ["B", "B", "B"], "r": ["O", "G", "O"], "b": ["G", "R", "G"], "l": ["R", "O", "R"]}, "arrows": [["c", 40.8, 70.8, 19.2, 49.2, "one"], ["c", 21.0, 45.0, 69.0, 45.0, "one"], ["c", 70.8, 49.2, 49.2, 70.8, "one"]], "front": "FRONT ▼", "name": "Ub", "tag": "3-CYCLE", "desc": "solved side at back · reverse of Ua", "lines": [["R2 U", ["grp", "(R U R')"], "U' R' U' R' U R'"]], "sec": 1},
      {"h": 118, "bars": {"t": ["B", "G", "B"], "r": ["O", "R", "O"], "b": ["G", "B", "G"], "l": ["R", "O", "R"]}, "arrows": [["c", 45.0, 69.0, 45.0, 21.0], ["c", 21.0, 45.0, 69.0, 45.0]], "front": "FRONT ▼", "name": "H", "tag": "2 SWAPS", "desc": "no solved side · opposite edges swap", "lines": [["M2 U M2 U2 M2 U M2"]], "sec": 1},
      {"h": 118, "bars": {"t": ["B", "O", "B"], "r": ["O", "B", "O"], "b": ["G", "R", "G"], "l": ["R", "G", "R"]}, "arrows": [["c", 40.8, 70.8, 19.2, 49.2], ["c", 70.8, 40.8, 49.2, 19.2]], "front": "FRONT ▼", "name": "Z", "tag": "2 SWAPS", "desc": "no solved side · neighbours swap in pairs", "lines": [["M' U M2 U M2 U M' U2 M2 U'"]], "sec": 1}
    ]
  };

  FB.cubeData = { beginner: BEGINNER, oll: OLL, pll: PLL };
})();
