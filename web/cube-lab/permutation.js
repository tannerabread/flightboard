/* Exact directed graphs of sticker positions. Colors are carried by stickers;
 * a graph node is a location, not a color or an entire cube state. */
import { Cube, parseAlgorithm } from './cube.js';

const geometryKey = sticker => `${sticker.p.join(',')}|${sticker.n.join(',')}`;
const counts = {};

/** Face positions are numbered left-to-right, top-to-bottom, viewed from outside. */
export const SLOTS = Object.freeze(new Cube().getState().map((sticker, index) => {
  const number = counts[sticker.c] = (counts[sticker.c] || 0) + 1;
  return Object.freeze({
    id: `${sticker.c}${number}`,
    face: sticker.c,
    row: Math.floor((number - 1) / 3),
    col: (number - 1) % 3,
    p: Object.freeze([...sticker.p]),
    n: Object.freeze([...sticker.n]),
    index,
  });
}));

const slotsByGeometry = new Map(SLOTS.map(slot => [geometryKey(slot), slot.id]));

/** Return the occupied position, regardless of the sticker's color or identity. */
export function slotId(sticker) {
  if (!sticker || !Array.isArray(sticker.p) || !Array.isArray(sticker.n)) {
    throw new TypeError('A sticker needs a position and an outward normal.');
  }
  const id = slotsByGeometry.get(geometryKey(sticker));
  if (!id) throw new Error('The sticker is not at a valid cube surface position.');
  return id;
}

/** Index is the stable physical-sticker identity used by the Cube model. */
export function stateAtSlots(stateArray) {
  if (!Array.isArray(stateArray) || stateArray.length !== SLOTS.length) {
    throw new Error('A cube state needs 54 stickers.');
  }
  const result = {};
  stateArray.forEach((sticker, stickerIndex) => {
    const slot = slotId(sticker);
    if (Object.hasOwn(result, slot)) throw new Error(`Two stickers occupy ${slot}.`);
    result[slot] = { slot, stickerIndex, color: sticker.c };
  });
  return result;
}

/** Directed edges: result[source] is the destination after the complete input. */
export function permutationFor(input) {
  const tokens = parseAlgorithm(input);
  const after = new Cube().applyAlgorithm(tokens).getState();
  return Object.fromEntries(SLOTS.map((source, index) => [source.id, slotId(after[index])]));
}

/** Decompose a bijection into directed cycles; unchanged positions are omitted. */
export function cyclesFor(permutation) {
  if (!permutation || typeof permutation !== 'object' || Array.isArray(permutation)) {
    throw new TypeError('A permutation must map source positions to destination positions.');
  }
  const positions = Object.keys(permutation);
  const destinations = Object.values(permutation);
  if (new Set(destinations).size !== positions.length ||
      destinations.some(destination => !Object.hasOwn(permutation, destination))) {
    throw new Error('Every position must have exactly one incoming and one outgoing edge.');
  }
  const visited = new Set();
  const cycles = [];
  for (const start of positions) {
    if (visited.has(start)) continue;
    const cycle = [];
    let current = start;
    do {
      visited.add(current);
      cycle.push(current);
      current = permutation[current];
    } while (current !== start);
    if (cycle.length > 1) cycles.push(cycle);
  }
  return cycles;
}

const gcd = (a, b) => b ? gcd(b, a % b) : a;

/** Order counts repetitions of the entire input until all sticker positions return.
 * Center twists are not represented by this ordinary six-color cube model. */
export function analyzePermutation(input) {
  const tokens = parseAlgorithm(input);
  const permutation = permutationFor(tokens);
  const cycles = cyclesFor(permutation);
  const moved = cycles.reduce((sum, cycle) => sum + cycle.length, 0);
  const order = cycles.reduce((value, cycle) => value / gcd(value, cycle.length) * cycle.length, 1);
  return { tokens, permutation, cycles, moved, fixed: SLOTS.length - moved, order };
}

/** The initial slot and the slot after each move, for one physical sticker. */
export function traceSticker(stateArray, input, stickerIndex) {
  stateAtSlots(stateArray);
  if (!Number.isInteger(stickerIndex) || stickerIndex < 0 || stickerIndex >= SLOTS.length) {
    throw new RangeError('Choose a sticker index from 0 to 53.');
  }
  const cube = new Cube(stateArray);
  const route = [slotId(cube.stickers[stickerIndex])];
  for (const token of parseAlgorithm(input)) {
    cube.apply(token);
    route.push(slotId(cube.stickers[stickerIndex]));
  }
  return route;
}
