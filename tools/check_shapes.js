#!/usr/bin/env node
/* Checks that every ICAO type in flightboard/data/icao_types.json resolves to an existing tar1090 shape through the
   same code the browser runs (web/js/plane.js), and prints coverage numbers. Exit code 1 on any problem.
   Usage: node tools/check_shapes.js  [--quiet] */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = { console, window: {} };
vm.createContext(ctx);
for (const f of ['web/js/vendor/tar1090-markers.js', 'web/js/plane.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const FB = ctx.window.FB, shapes = FB.tar1090.shapes, explicit = FB.tar1090.TypeDesignatorIcons;
const types = JSON.parse(fs.readFileSync(path.join(root, 'flightboard/data/icao_types.json'), 'utf8'));
let problems = 0, own = 0, cls = 0, none = 0;
const used = {};
function check(label, a) {
  const r = FB.planeShape(a), sh = shapes[r.name];
  if (!sh || sh.svg || !(r.scale > 0) || !(sh.w > 0) || !(sh.h > 0) || !(sh.viewBox || '').trim()) { problems++; console.log('BAD', label, JSON.stringify(r)); return null; }
  const svg = FB.planeMarkup(a, 1);
  if (!svg.includes('<path') || svg.includes('undefined') || svg.includes('NaN')) { problems++; console.log('BAD markup', label); }
  return r;
}
for (const [code, row] of Object.entries(types)) {
  const desc = row[1] === '-0-' ? null : row[1], wtc = row[2] === '-' ? null : row[2];
  const r = check(code, { type_code: code, type_desc: desc, wtc: wtc });
  if (!r) continue;
  used[r.name] = 1;
  if (explicit[code]) own++; else if (desc) cls++; else none++;
}
for (const code of Object.keys(explicit)) if (!shapes[explicit[code][0]]) { problems++; console.log('explicit entry points at a missing shape', code); }
// fallbacks for aircraft the table does not know
for (const em of ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'B1', 'B2', 'B4', 'B6', 'C0', 'C1', 'C2', 'C3', 'X9', null]) {
  check('emitter ' + em, { type_code: 'QQQQ', emitter: em });
  check('emitter only ' + em, { emitter: em });
}
for (const c of ['narrow', 'wide', 'regional', 'turboprop', 'bizjet', 'light', 'heli', 'other', undefined]) check('category ' + c, { category: c });
check('nothing', {}); check('null', null);
if (!process.argv.includes('--quiet')) {
  console.log('types in table:', Object.keys(types).length, '| own tar1090 shape:', own, '| class shape from description/WTC:', cls, '| no usable description (emitter/category fallback):', none);
  console.log('shapes used by the table:', Object.keys(used).length, 'of', Object.keys(shapes).length, '| explicit mappings:', Object.keys(explicit).length);
}
process.exit(problems ? 1 : 0);
