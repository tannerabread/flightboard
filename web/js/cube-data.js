/* Cube corner data: everything the three pages show. Edit here; the view code only draws it.

   Algorithm lines are arrays of parts:
     "R U R' U'"                      plain moves
     ["sexy", "(R U R' U')", "sexy"]  a chip: [kind, moves, label?, "side"?]  (label shows under the chip, or beside it with "side")
   chip kinds: sexy (cyan), sledge (violet), wide (wide sexy, cyan outline), grp (grey plain group), sune (violet, beginner)

   OLL cases: grid = the 3x3 top (1 = yellow), edges = the yellow-or-not side bars (t/r/b/l, 3 each).
   PLL cases: bars = the coloured side bars (G green, O orange, B blue, R red; t/r/b/l, 3 each, top is all yellow),
              arrows = [colour c|v, x1, y1, x2, y2, "one"?] ("one" = head at x2,y2 only, for a 3-cycle; otherwise a double-headed swap) on a 0..90 grid (one cell = 30). The algorithms and diagrams were
              verified in a cube simulator: copy, do not "fix". */
(function () {
  'use strict';
  var FB = window.FB = window.FB || {};
  var BEGINNER = [
    {"n": 1, "title": "White cross", "goal": "Make a white plus on top, edges matching side centres.", "note": "Intuitive — no formula"},
    {"n": 2, "title": "White corners", "goal": "Corner above its spot, then repeat.", "rows": [[["sexy", "(R U R' U')", "sexy"]]], "hint": "repeat until the corner is white-side down", "foot": "(flip cube: white on bottom)"},
    {"n": 3, "title": "Middle edges", "goal": "Slot each top edge into the middle layer.", "rows": [{"cap": "EDGE GOES RIGHT", "parts": ["U", ["grp", "(R U' R')"], ["grp", "(U' F' U F)"]]}, {"cap": "EDGE GOES LEFT", "parts": ["U'", ["grp", "(L' U L)"], ["grp", "(U F U' F')"]]}], "foot": "Match front colour to centre first."},
    {"n": 4, "title": "Yellow cross", "goal": "Make a yellow plus on top.", "rows": [["F", ["sexy", "(R U R' U')", "sexy"], "F'"]], "hint": "dot → L → line → cross; hold the L at back-left, the line horizontal"},
    {"n": 5, "title": "Yellow face", "goal": "Get all yellow stickers facing up.", "rows": [[["sune", "R U R' U R U2 R'", "SUNE"]]], "hint": "repeat, one yellow corner at front-left"},
    {"n": 6, "title": "Place yellow corners", "goal": "Move corners to their right spots.", "rows": [["U R U' L' U R' U' L"]], "hint": "repeat with the correct corner at front-right"},
    {"n": 7, "title": "Place yellow edges", "goal": "Cycle the last edges into place.", "rows": [["R U' R U R U R U' R' U' R2"]], "hint": "solved side at the back; repeat if needed"}
  ];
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
