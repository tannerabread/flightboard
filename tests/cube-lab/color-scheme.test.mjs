import test from 'node:test';
import assert from 'node:assert/strict';
import { Cube, COLORS, COLOR_NAMES, caseSVG } from '../../web/cube-lab/cube.js';

// Primary reference: white U / green F gives red R and orange L.
// A z2 regrip keeps green F while placing white D, orange R, and red L.
// https://standards.cubing.net/draft/1/fundamental-cube-terms/
// J Perm independently specifies white U / green F and a white-red UR buffer:
// https://jperm.net/bld
// Face letters mean positions, and unprimed moves are clockwise:
// https://www.worldcubeassociation.org/regulations/#article-12-notation
const expectedNames = {
  U: 'yellow', D: 'white', F: 'green', B: 'blue', R: 'orange', L: 'red',
};
const paletteByName = {
  yellow: '#f3ce48', white: '#f1f1e8', green: '#4fb691',
  blue: '#609be6', orange: '#ed9454', red: '#ee655b',
};
const positionEquals = (actual, expected) => actual.every((v, i) => v === expected[i]);
const centerColor = (cube, face) => COLOR_NAMES[cube.getFaces()[face][4]];

test('White-down, green-front grip has conventional color handedness in names and paint', () => {
  const cube = new Cube();
  for (const [face, name] of Object.entries(expectedNames)) {
    assert.equal(COLOR_NAMES[face], name, `${face} names the correct color`);
    assert.equal(centerColor(cube, face), name, `${face} center has the correct color`);
    assert.equal(COLORS[face], paletteByName[name], `${face} renderer paint matches its name`);
  }
});

test('Every unprimed face move rotates uniquely tagged facelets clockwise', () => {
  for (const face of ['U', 'R', 'F', 'D', 'L', 'B']) {
    const cube = new Cube();
    cube.stickers.forEach((sticker, index) => { sticker.c = `tag-${index}`; });
    const before = cube.getFaces()[face];
    const expected = [before[6], before[3], before[0], before[7], before[4], before[1], before[8], before[5], before[2]];
    cube.apply(face);
    assert.deepEqual(cube.getFaces()[face], expected, `${face} is clockwise when viewed directly from that face`);
  }
});

test('R, U, and F move physical corners in their conventional directions', () => {
  const transfers = [
    { move: 'R', from: [1, 1, 1], to: [1, 1, -1], label: 'upper-front-right to upper-back-right' },
    { move: 'U', from: [1, 1, 1], to: [-1, 1, 1], label: 'upper-front-right to upper-front-left' },
    { move: 'F', from: [-1, 1, 1], to: [1, 1, 1], label: 'upper-front-left to upper-front-right' },
  ];
  for (const { move, from, to, label } of transfers) {
    const cube = new Cube();
    const corner = cube.stickers.filter(sticker => positionEquals(sticker.p, from));
    assert.equal(corner.length, 3, 'the tracked corner has exactly three stickers');
    cube.apply(move);
    for (const sticker of corner) assert.deepEqual(sticker.p, to, `${move}: ${label}`);
  }
});

test('Leftward whole-cube turns with white down cycle red, green, orange, blue', () => {
  const cube = new Cube().apply("y'");
  const seen = [];
  for (let turn = 0; turn < 5; turn++) {
    seen.push(centerColor(cube, 'F'));
    assert.equal(centerColor(cube, 'D'), 'white', 'white stays underneath');
    assert.equal(centerColor(cube, 'U'), 'yellow', 'yellow stays on top');
    cube.apply('y');
  }
  assert.deepEqual(seen, ['red', 'green', 'orange', 'blue', 'red']);
});

test('Solved three-face case diagrams show orange on the visible right face', () => {
  const svg = caseSVG(new Cube(), { stage: 'F2L' });
  const paintedFaces = [...svg.matchAll(/<polygon[^>]+fill="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(paintedFaces, [
    ...Array(9).fill(paletteByName.yellow),
    ...Array(9).fill(paletteByName.green),
    ...Array(9).fill(paletteByName.orange),
  ]);
});
