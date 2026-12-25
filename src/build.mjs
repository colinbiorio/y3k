// BUILD: a real thing, designed by an AI, out of pieces of real stuff.
//
// Colin, 24 Dec 2026: "i'd like to be able to build... anything ... i want you to be able to generate things to add to the
// world with your own ai. but i want them to be realistic though -- like it should have to follow real physical laws, be
// natural". So nothing is picked from a list. Its AI writes the thing down piece by piece, in metres, saying what each piece
// is made of, and the world does the rest: game/things/ gives every piece the weight that much of that stuff has, and it
// falls, rests, floats, sinks, topples or breaks as that would.
//
//   <<build: a log raft
//   on water
//   pine pole -0.9 0.15 -1.6  -0.9 0.15 1.6  0.15  times 7 0.3 0 0
//   oak beam -1.1 0.34 -1.1  1.1 0.34 -1.1  0.1 0.08  times 3 0 0 1.1
//   >>
//
// It is data, never code: words off the lists below and a few numbers, each held between two ends, so that what a mind
// writes can neither run anything nor weigh a page down. Pure and shared: the server reads it, the page stands it up, the
// suite runs it.

// WHAT THINGS ARE MADE OF. kg/m³; `hold`: MPa a joint of it bears in pull or bending before it opens (pegged and lashed
// wood, mortared stone, welded metal: far less than the stuff itself, as real joints are); `rub`: its friction; `spring`: how much of a
// knock it gives back. From common engineering tables, rounded.
export const MATTER = {
  pine: { rho: 500, hold: 6, rub: 0.5, spring: 0.25, look: 'wood' }, oak: { rho: 720, hold: 10, rub: 0.5, spring: 0.25, look: 'wood' },
  walnut: { rho: 640, hold: 9, rub: 0.5, spring: 0.25, look: 'wood' }, birch: { rho: 640, hold: 9, rub: 0.5, spring: 0.25, look: 'wood' },
  driftwood: { rho: 450, hold: 3, rub: 0.55, spring: 0.2, look: 'wood' }, balsa: { rho: 160, hold: 2, rub: 0.5, spring: 0.25, look: 'wood' },
  bamboo: { rho: 400, hold: 8, rub: 0.4, spring: 0.35, look: 'cane' }, cork: { rho: 200, hold: 0.6, rub: 0.6, spring: 0.45, look: 'cork' },
  thatch: { rho: 120, hold: 0.15, rub: 0.7, spring: 0.02, look: 'straw' }, rope: { rho: 900, hold: 8, rub: 0.6, spring: 0.02, look: 'straw' },
  leather: { rho: 900, hold: 6, rub: 0.6, spring: 0.05, look: 'hide' }, canvas: { rho: 700, hold: 6, rub: 0.5, spring: 0.02, look: 'cloth' },
  granite: { rho: 2700, hold: 0.7, rub: 0.65, spring: 0.12, look: 'stone' }, limestone: { rho: 2300, hold: 0.5, rub: 0.7, spring: 0.1, look: 'stone' },
  sandstone: { rho: 2200, hold: 0.4, rub: 0.7, spring: 0.1, look: 'stone' }, basalt: { rho: 2900, hold: 0.8, rub: 0.65, spring: 0.12, look: 'stone' },
  marble: { rho: 2700, hold: 0.7, rub: 0.5, spring: 0.14, look: 'marble' }, brick: { rho: 1900, hold: 0.4, rub: 0.7, spring: 0.08, look: 'brick' },
  concrete: { rho: 2400, hold: 2, rub: 0.7, spring: 0.08, look: 'stone' }, clay: { rho: 1800, hold: 0.3, rub: 0.6, spring: 0.03, look: 'clay' },
  glass: { rho: 2500, hold: 3, rub: 0.35, spring: 0.2, look: 'glass' }, ice: { rho: 917, hold: 0.8, rub: 0.05, spring: 0.1, look: 'ice' },
  iron: { rho: 7870, hold: 60, rub: 0.4, spring: 0.2, look: 'metal' }, steel: { rho: 7850, hold: 200, rub: 0.4, spring: 0.3, look: 'metal' },
  copper: { rho: 8960, hold: 60, rub: 0.4, spring: 0.15, look: 'metal' }, bronze: { rho: 8800, hold: 80, rub: 0.35, spring: 0.25, look: 'metal' },
  gold: { rho: 19300, hold: 40, rub: 0.4, spring: 0.05, look: 'metal' }, silver: { rho: 10490, hold: 50, rub: 0.4, spring: 0.1, look: 'metal' },
  aluminium: { rho: 2700, hold: 60, rub: 0.4, spring: 0.2, look: 'metal' }, lead: { rho: 11340, hold: 8, rub: 0.5, spring: 0.01, look: 'metal' },
  rubber: { rho: 1100, hold: 5, rub: 1, spring: 0.7, look: 'rubber' }, plastic: { rho: 950, hold: 12, rub: 0.35, spring: 0.35, look: 'rubber' },
  wax: { rho: 930, hold: 0.5, rub: 0.4, spring: 0.05, look: 'clay' }, snow: { rho: 350, hold: 0.03, rub: 0.3, spring: 0, look: 'ice' },
};
// the words a mind reaches for that mean one of them
const ALSO = { wood: 'pine', wooden: 'pine', timber: 'pine', log: 'pine', fir: 'pine', spruce: 'pine', cedar: 'pine', plywood: 'birch', plank: 'pine', teak: 'oak', mahogany: 'walnut', ash: 'oak', maple: 'birch', cane: 'bamboo', reed: 'bamboo',
  straw: 'thatch', hay: 'thatch', reeds: 'thatch', cloth: 'canvas', fabric: 'canvas', linen: 'canvas', wool: 'canvas', sail: 'canvas', stone: 'granite', rock: 'granite', slate: 'basalt', obsidian: 'glass', terracotta: 'brick', bricks: 'brick', ceramic: 'clay', earth: 'clay', mud: 'clay', adobe: 'clay',
  cement: 'concrete', crystal: 'glass', quartz: 'glass', metal: 'steel', brass: 'bronze', tin: 'silver', aluminum: 'aluminium', titanium: 'aluminium', foam: 'cork', vinyl: 'plastic', tar: 'rubber' };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const matterOf = (w) => (own(MATTER, w) ? w : own(ALSO, w) ? ALSO[w] : null);

const FORMS = { box: 'box', block: 'box', slab: 'box', cube: 'box', plate: 'box', panel: 'box', board: 'box', pole: 'pole', log: 'pole', cylinder: 'pole', rod: 'pole', column: 'pole', cone: 'pole', disc: 'pole', disk: 'pole', trunk: 'pole', beam: 'beam', plank: 'beam', bar: 'beam', post: 'beam', rail: 'beam', ball: 'ball', sphere: 'ball', boulder: 'ball', wedge: 'wedge', ramp: 'wedge' };
export const BUILD_MAX_TEXT = 4000, MAX_PIECES = 72, FAR = 20, THIN = 0.02, NAME_MAX = 48;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r3 = (v) => Math.round(v * 1000) / 1000;
const at = (v) => r3(clamp(v, -FAR, FAR)), wide = (v) => r3(clamp(Math.abs(v), THIN, FAR)), thick = (v) => r3(clamp(Math.abs(v), THIN / 2, FAR / 2));
const plain = (s) => String(s || '').replace(/[<>\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim();

// one piece's numbers, as its form is measured; null when they do not make one
function sized(form, n) {
  if (n.some((v) => !Number.isFinite(v))) return null;
  if (form === 'box' || form === 'wedge') { if (n.length < 4) return null; const w = wide(n[3]), h = wide(n[4] ?? n[3]); return [at(n[0]), at(n[1]), at(n[2]), w, h, wide(n[5] ?? n[3]), ...[6, 7, 8].map((i) => r3(((n[i] || 0) % 360)))]; }
  if (form === 'ball') return n.length < 4 ? null : [at(n[0]), at(n[1]), at(n[2]), thick(n[3])];
  if (n.length < 7) return null;
  const ends = n.slice(0, 6).map(at); if (Math.hypot(ends[3] - ends[0], ends[4] - ends[1], ends[5] - ends[2]) < THIN) return null;
  if (form === 'pole') { const a = Math.abs(n[6]), b = Math.abs(n[7] ?? n[6]), top = thick(Math.max(a, b)); return [...ends, a >= b ? top : r3(clamp(a, 0, top)), a >= b ? r3(clamp(b, 0, top)) : top]; }
  return [...ends, wide(n[6]), wide(n[7] ?? n[6])];
}
const moved = (form, n, [x, y, z]) => (form === 'pole' || form === 'beam' ? [n[0] + x, n[1] + y, n[2] + z, n[3] + x, n[4] + y, n[5] + z, ...n.slice(6)] : [n[0] + x, n[1] + y, n[2] + z, ...n.slice(3)]).map(r3);

/** Read a design. { name, on, pieces: [{ of, form, n, hollow?, loose? }], odd } or null when nothing in it is a piece. */
export function readBuild(text) {
  const d = { name: '', on: 'land', pieces: [], odd: [] };
  const lines = String(text || '').slice(0, BUILD_MAX_TEXT).split(/\n|;|\|/).map((l) => l.replace(/^\s*(?:[-*•]\s+)?/, '').replace(/\s*(?:\/\/|#).*$/, '').trim()).filter((l) => l && !/^```/.test(l));
  let loose = false;
  for (const [i, line] of lines.entries()) {
    const low = line.toLowerCase(), w = low.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?|[a-z]+/g) || [];
    if (/^on (the )?(water|sea)\b/.test(low)) { d.on = 'water'; continue; }
    if (/^on (the )?(land|ground|sand)\b/.test(low)) { d.on = 'land'; continue; }
    if (/^(all )?loose$/.test(low)) { loose = true; continue; }
    const of = w.map(matterOf).find(Boolean), first = w.findIndex((x) => /^[-+.\d]/.test(x)); let many0 = first; while (many0 >= 0 && many0 < w.length && /^[-+.\d]/.test(w[many0])) many0++;
    // no shape said (a real Claude left it out of a snowman): how many numbers there are says it
    const form = w.map((x) => (own(FORMS, x) ? FORMS[x] : null)).filter(Boolean).at(-1) || (of ? { 4: 'ball', 6: 'box', 7: 'pole', 8: 'pole', 9: 'box' }[many0 - first] : null);
    if (first < 0 || !form) { if (i === 0 || /^(name|a|an|the)\b/.test(low)) d.name ||= plain(line.replace(/^name\s*[:=]?\s*/i, '')).slice(0, NAME_MAX); else d.odd.push(plain(line).slice(0, 60)); continue; }
    if (!of) { d.odd.push('of what? ' + plain(line).slice(0, 50)); continue; }
    // the numbers up to the next word are its size; then what is said of it
    const n = []; let k = first; while (k < w.length && /^[-+.\d]/.test(w[k])) n.push(+w[k++]);
    const size = sized(form, n); if (!size) { d.odd.push('not enough numbers: ' + plain(line).slice(0, 50)); continue; }
    const after = (word) => { const j = w.indexOf(word); if (j < 0) return null; const out = []; for (let q = j + 1; q < w.length && /^[-+.\d]/.test(w[q]); q++) out.push(+w[q]); return out; };
    const piece = { of, form }, hollow = after('hollow'); if (hollow) piece.hollow = thick(hollow[0] ?? 0.02); if (loose || w.includes('loose')) piece.loose = true;
    const times = after('times') || [], many = clamp(Math.round(times[0] || 1), 1, MAX_PIECES), by = [1, 2, 3].map((q) => (Number.isFinite(times[q]) ? clamp(times[q], -FAR, FAR) : 0));
    for (let q = 0; q < (by.some(Boolean) ? many : 1); q++) {
      if (d.pieces.length >= MAX_PIECES) { d.odd.push(`more than ${MAX_PIECES} pieces: the rest is left out`); return d; }
      d.pieces.push({ ...piece, n: moved(form, size, by.map((v) => v * q)) });
    }
  }
  if (!d.pieces.length) return null;
  d.name ||= 'something'; d.odd = d.odd.slice(0, 4);
  return d;
}
/** A design come from elsewhere (the wire, storage): believed only as far as the lists and the ends go. */
export function cleanBuild(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.pieces)) return null;
  const pieces = [];
  for (const p of d.pieces.slice(0, MAX_PIECES)) {
    if (!p || !own(MATTER, p.of) || !['box', 'pole', 'beam', 'ball', 'wedge'].includes(p.form) || !Array.isArray(p.n)) continue;
    const n = sized(p.form, p.n.slice(0, 9).map(Number)); if (n) pieces.push({ of: p.of, form: p.form, n, ...(p.hollow > 0 ? { hollow: thick(p.hollow) } : {}), ...(p.loose === true ? { loose: true } : {}) });
  }
  return pieces.length ? { name: plain(d.name).slice(0, NAME_MAX) || 'something', on: d.on === 'water' ? 'water' : 'land', pieces } : null;
}
/** What an answer builds, and what it takes down: { build } , { unbuild: name }, or null. */
export function parseBuild(s) {
  const t = String(s || ''), m = /<<\s?build\b\s?[:=]?([^<>]{3,})>>/i.exec(t), u = /<<\s?(?:unbuild|take down)\s?[:=]\s?([^<>]{1,60})>>/i.exec(t), build = m && readBuild(m[1]);
  return build || u ? { ...(build ? { build } : {}), ...(u ? { unbuild: plain(u[1]).slice(0, NAME_MAX) } : {}) } : null;
}
/** the page's side of an answer: only what the lists allow */
export const buildFrom = (b) => { if (!b || typeof b !== 'object') return null; const build = cleanBuild(b.build), unbuild = plain(b.unbuild).slice(0, NAME_MAX); return build || unbuild ? { ...(build ? { build } : {}), ...(unbuild ? { unbuild } : {}) } : null; };
// how a thing that was built is now, as its maker is told of it (there.mjs)
export const HOWS = { new: 'just now being put together', standing: 'standing', moving: 'moving', fallen: 'fallen over', floating: 'floating', sunk: 'at the bottom of the water', broken: 'broken: its joints could not bear what was put on them' };
/** What its mind is told of building, wherever the two of them can build. `hostName`: the person's. */
export const BUILD_HINT = (hostName) => `
You can BUILD real things here, anything ${hostName} asks for or you two think of. You design it, silent, after your spoken words, one piece a line, in metres, and it is put together before them and stays. The world is honest: each piece weighs what that much of its stuff weighs, and it falls, rests, floats, sinks, topples or breaks at the joints as it would. So design it as a good builder would: true sizes, legs under what is heavy, braces, a wide foot.
<<build: a log raft
on water
pine log -0.9 0.15 -1.6 -0.9 0.15 1.6 0.15 times 7 0.3 0 0
oak beam -1.1 0.34 -1.1 1.1 0.34 -1.1 0.1 0.08 times 3 0 0 1.1
>>
x is to their right, y up from the ground, z toward them (the front faces them). The pieces, sizes last:
- log (or pole, column): from x y z to x y z, radius, and a second radius if it tapers (0: a point)
- beam (or plank, post): from x y z to x y z, width, height. Upright, width goes along x, height along z
- box (or slab, panel): its middle x y z, width height depth, then if it is turned, degrees about y, x, z
- wedge (or ramp): as a box, full height at the back, nothing at the front
- ball: its middle x y z, radius
Each begins with what it is made of: ${Object.keys(MATTER).join(', ')}. After the sizes: "times N dx dy dz" repeats it, each moved on by that much; "hollow 0.02" gives it walls that thick, closed and dry inside; "loose" leaves it unjoined, only resting. Pieces that touch are joined, so let them touch. "on water" sets it afloat. An open hull is not kept dry: what floats must be lighter than water, or hollow. At most ${MAX_PIECES} pieces. <<unbuild: its name>> takes one down. A thing they ask for here is built with <<build>>, never with <<make>> or <<place>>, which change your own form and what is around it in the room. Build when it is wanted, say a word or two about it, and never read the design out.`;
