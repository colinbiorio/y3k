// ships/looks.js — HOW A SHIP IS MADE TO LOOK, AS WORDS AND NUMBERS. Colin, 24 Dec 2026: "let's upgrade those 5 ships
// we've got so far, and also add a customization menu -- that'd be fun". Six choices, the same six for each of the five
// kinds, each ship remembering its own. No page and no three (the suite runs it): ../shipyard.js offers them, hull.js
// paints with them, and each ship's own drawing reads `fins` for its outline.
//
// `paint`, `trim`, `marks`, `finish` and `drive` are numbers handed to the one material a hull is drawn with: changed,
// nothing is built again. `fins` is the ship's shape: changed, that ship is made again.
export const LOOK_KEY = 'y3k.game.ships';
export const SHIP_KINDS = ['skiff', 'dart', 'dhow', 'ark', 'carrier'];

// a paint: the plates, and the second colour (its underside, its inlaid panels). Linear colours, as three keeps them
export const PAINTS = {
  bone: { a: [0.50, 0.485, 0.44], b: [0.075, 0.08, 0.085] },
  graphite: { a: [0.095, 0.1, 0.108], b: [0.30, 0.30, 0.29] },
  clay: { a: [0.44, 0.175, 0.095], b: [0.52, 0.45, 0.35] },
  verdigris: { a: [0.135, 0.31, 0.265], b: [0.075, 0.085, 0.08] },
  sandstone: { a: [0.56, 0.45, 0.30], b: [0.24, 0.17, 0.11] },
  indigo: { a: [0.045, 0.085, 0.24], b: [0.48, 0.47, 0.44] },
  ember: { a: [0.40, 0.035, 0.025], b: [0.05, 0.05, 0.055] },
  snow: { a: [0.76, 0.78, 0.80], b: [0.34, 0.37, 0.41] },
  moss: { a: [0.14, 0.17, 0.075], b: [0.36, 0.31, 0.21] },
  nightshade: { a: [0.085, 0.04, 0.125], b: [0.03, 0.03, 0.04] },
};
// the bright metal: ribs, rims, rails, leading edges, the marks
export const TRIMS = { bronze: [0.62, 0.37, 0.15], steel: [0.56, 0.58, 0.60], gold: [0.90, 0.60, 0.20], copper: [0.74, 0.30, 0.17], black: [0.03, 0.03, 0.034] };
export const MARKS = ['plain', 'stripes', 'chevrons', 'sunburst', 'orbits'];
// how the plates are kept: how rough, how much of them is bare metal, how worn at the edges, how streaked and dirty
export const FINISHES = {
  weathered: { rough: 0.56, metal: 0.32, wear: 0.55, grime: 0.7 },
  matte: { rough: 0.78, metal: 0.05, wear: 0.16, grime: 0.28 },
  satin: { rough: 0.40, metal: 0.45, wear: 0.12, grime: 0.2 },
  polished: { rough: 0.17, metal: 0.85, wear: 0.03, grime: 0.06 },
  scarred: { rough: 0.66, metal: 0.38, wear: 1.0, grime: 1.0 },
};
// the fins: how long, how far swept back, how far raised, how broad, and whether there are two to a side
export const FINS = {
  blade: { len: 1.0, sweep: 1.0, rise: 1.0, chord: 1.0, twin: false },
  swept: { len: 1.12, sweep: 1.75, rise: 0.55, chord: 0.8, twin: false },
  crown: { len: 0.95, sweep: 0.75, rise: 2.3, chord: 0.9, twin: false },
  twin: { len: 0.86, sweep: 1.15, rise: 1.0, chord: 0.62, twin: true },
  clipped: { len: 0.6, sweep: 0.45, rise: 0.45, chord: 1.2, twin: false },
};
export const DRIVES = { blue: [0.32, 0.6, 1.0], gold: [1.0, 0.58, 0.16], violet: [0.62, 0.34, 1.0], jade: [0.2, 1.0, 0.6], rose: [1.0, 0.3, 0.46] };

export const CHOICES = [
  { id: 'paint', options: Object.keys(PAINTS) }, { id: 'trim', options: Object.keys(TRIMS) }, { id: 'marks', options: MARKS },
  { id: 'finish', options: Object.keys(FINISHES) }, { id: 'fins', options: Object.keys(FINS) }, { id: 'drive', options: Object.keys(DRIVES) },
];
// as each came: five ships, five characters
export const FRESH = {
  skiff: { paint: 'bone', trim: 'bronze', marks: 'plain', finish: 'weathered', fins: 'blade', drive: 'blue' },
  dart: { paint: 'graphite', trim: 'copper', marks: 'stripes', finish: 'satin', fins: 'blade', drive: 'blue' },
  dhow: { paint: 'clay', trim: 'gold', marks: 'plain', finish: 'weathered', fins: 'blade', drive: 'gold' },
  ark: { paint: 'snow', trim: 'steel', marks: 'orbits', finish: 'matte', fins: 'blade', drive: 'jade' },
  carrier: { paint: 'sandstone', trim: 'bronze', marks: 'plain', finish: 'matte', fins: 'blade', drive: 'blue' },
};
const kindIs = (k) => (SHIP_KINDS.includes(k) ? k : 'skiff');
export const freshLook = (kind) => ({ ...FRESH[kindIs(kind)] });
// kept things are not believed when they are not what they should be
export function cleanLook(kind, look) {
  const out = freshLook(kind);
  if (look && typeof look === 'object') for (const c of CHOICES) if (c.options.includes(look[c.id])) out[c.id] = look[c.id];
  return out;
}
export const randomLook = (rnd = Math.random) => Object.fromEntries(CHOICES.map((c) => [c.id, c.options[Math.min(c.options.length - 1, Math.floor(rnd() * c.options.length))]]));
export const sameLook = (a, b) => CHOICES.every((c) => a?.[c.id] === b?.[c.id]);
// does going from one look to the other need the ship made again (its shape), or only painted
export const reshapes = (a, b) => a?.fins !== b?.fins;

export function loadLooks(storage) {
  let kept = null;
  try { kept = JSON.parse(storage?.getItem?.(LOOK_KEY) || 'null'); } catch { kept = null; }
  return Object.fromEntries(SHIP_KINDS.map((k) => [k, cleanLook(k, kept?.[k])]));
}
export function saveLooks(storage, looks) {
  try { storage?.setItem?.(LOOK_KEY, JSON.stringify(Object.fromEntries(SHIP_KINDS.map((k) => [k, cleanLook(k, looks?.[k])])))); return true; } catch { return false; }
}
// a colour as the screen writes it (the menu's dots)
const srgb = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
const css = (c) => '#' + c.map((v) => srgb(v).toString(16).padStart(2, '0')).join('');
export function swatchOf(choice, option) {
  if (choice === 'paint' && PAINTS[option]) return [css(PAINTS[option].a), css(PAINTS[option].b)];
  if (choice === 'trim' && TRIMS[option]) return [css(TRIMS[option])];
  if (choice === 'drive' && DRIVES[option]) return [css(DRIVES[option])];
  return null;
}
// what the menu shows for a ship as it looks: its six rows, each option's colour and whether it is on
export const rowsOf = (kind, look) => { const l = cleanLook(kind, look); return CHOICES.map((c) => ({ id: c.id, options: c.options.map((o) => ({ id: o, on: l[c.id] === o, swatch: swatchOf(c.id, o) })) })); };

// what of the canvas is left to see a ship in: the larger of what is beside the sheet and what is over it, inside the room the
// page's own frame leaves. All are rectangles on the page; answered as parts of the canvas [x0, y0, x1, y1]
export function roomLeft(canvas, room, sheet) {
  const W = canvas.right - canvas.left, H = canvas.bottom - canvas.top; if (!(W > 0) || !(H > 0)) return [0, 0, 1, 1];
  const R = { l: Math.max(canvas.left, room.left), r: Math.min(canvas.right, room.right), t: Math.max(canvas.top, room.top), b: Math.min(canvas.bottom, room.bottom) }, area = (q) => Math.max(0, q.r - q.l) * Math.max(0, q.b - q.t);
  const beside = { ...R, r: Math.min(R.r, sheet.left) }, over = { ...R, b: Math.min(R.b, sheet.top) }, best = area(beside) >= area(over) ? beside : over, q = area(best) > 0 ? best : area(R) > 0 ? R : { l: canvas.left, r: canvas.right, t: canvas.top, b: canvas.bottom };
  return [(q.l - canvas.left) / W, (q.t - canvas.top) / H, (q.r - canvas.left) / W, (q.b - canvas.top) / H];
}
