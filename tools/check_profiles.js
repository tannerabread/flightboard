/* Run with node tools/check_profiles.js. These are the passenger layouts
   shown in the drawings, not a claim about every airline configuration. */
'use strict';
const assert = require('node:assert/strict');
global.window = {};
require('../web/js/profiles.js');
const { sideProfile } = window.FB;

// Read the board's actual type list rather than maintaining a second copy.
const types = require('node:child_process').execFileSync('python3', [
  '-c', 'from flightboard.aircraft_types import TYPES; print(*TYPES)'
], { cwd: require('node:path').resolve(__dirname, '..'), encoding: 'utf8' }).trim().split(/\s+/);
const missing = types.filter(code => !sideProfile(code));
assert.equal(missing.length, 0, `Missing ${missing.length} side profiles: ${missing.join(' ')}`);
for (const code of types) {
  assert.match(sideProfile(code), /<path /, code);
  assert.doesNotMatch(sideProfile(code), /undefined|NaN|Infinity/, code);
}
assert.equal(sideProfile('ZZZZ'), null);
console.log(`Side profiles cover all ${types.length} handpicked aircraft codes.`);

// Group outlined exits by deck, top first. Full doors are about twice as
// tall as wide; the smaller overwing hatches have a squarer outline.
function check(codes, ...expected) {
  for (const code of codes.split(' ')) {
    const decks = new Map();
    for (const [tag] of sideProfile(code).matchAll(/<rect [^>]*fill="none"[^>]*>/g)) {
      const attr = name => Number(tag.match(new RegExp(` ${name}="([0-9.]+)"`))[1]);
      const top = attr('y');
      const y = [...decks.keys()].find(row => Math.abs(row - top) < 5) ?? top;
      if (!decks.has(y)) decks.set(y, [0, 0]);
      decks.get(y)[attr('height') > 1.8 * attr('width') ? 0 : 1]++;
    }
    const actual = [...decks.keys()].sort((a, b) => a - b).map(y => decks.get(y));
    assert.deepEqual(actual, expected, `${code}: [doors, hatches] per deck`);
  }
}
check('B737 A319 A19N B762 E190 E195', [2, 1]);
check('B738 B739 B37M B38M B39M A320 A20N B763', [2, 2]);
check('B3XM A21N', [3, 2]);
check('E170 E75L E75S', [2, 0]);
check('CRJ7', [1, 1]);
check('CRJ9 CRJX', [1, 2]);
check('A321 B752 B764 B772 B77L B788 B789 B78X A332 A333 A338 A339 A359 A35K MD11', [4, 0]);
check('B773 B77W', [5, 0]);
check('B744 B748', [1, 0], [5, 0]);
check('A388', [3, 0], [5, 0]);
check('BCS1 BCS3 E290', [2, 1]);
check('E295 MD80 MD81 MD82 MD83 MD88 B722', [2, 2]);
check('B712', [1, 2]);
check('E145', [1, 1]);
check('A342 A343 DC10', [4, 0]);
check('AT43 AT45 DH8A DH8B DH8C SF34 E120 CRJ1 CRJ2 E135 F70', [1, 1]);
check('F100', [1, 2]);
check('B461 B462 B463 AR85 RJ70 RJ85 RJ1H', [2, 0]);
check('A318 B732 B733 B735 B736 A310', [2, 1]);
check('SB20', [1, 1]);
check('B734 MD90 C919', [2, 2]);
check('B721 MD87 DC93 DC95', [1, 2]);
check('SU95 D328', [2, 0]);
check('A306 A345 IL96', [4, 0]);
check('A346', [5, 0]);
check('B741 B742 BSCA', [0, 1], [5, 0]);
check('B743', [1, 0], [5, 0]);
