// LIVE: a living thing, described by an AI, that grows and lives by the rules living things have.
//
// What is built (build.mjs) stands as it was made. What is grown begins as a seed or a young one, and the world does the rest:
// a plant needs ground its roots can take, water, warmth and light, a stem that can hold it up, and it grows old; an animal's
// legs carry its weight or they do not, its wings lift it in the air there is or they do not, and it eats, tires, sleeps and
// ages. Nothing is picked from a list: its AI writes the plant's or the creature's own measures.
//
//   <<grow: a silver birch            <<grow: a moss deer
//   plant                             animal
//   stem 12 0.11 #d9d4c8              body 0 .8 -.35  0 .82 .35  .17 .2 #6d5a3a
//   branches 34 from 0.25 long 2.4    ...
//   leaves 0.06 0.045 #6f9440 oval    >>
//   >>
//
// Data, never code: words off the lists below and a few numbers, each held between two ends. Pure and shared, as build.mjs is.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r3 = (v) => Math.round(v * 1000) / 1000, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const plain = (s) => String(s || '').replace(/[<>\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim();
export const GROW_MAX_TEXT = 4000, NAME_MAX = 48, MOST_PLANTS = 300, MOST_BEASTS = 8, MAX_PARTS = 40, MAX_YEARS = 5000;
export const LEAVES = ['oval', 'needle', 'round', 'heart', 'blade', 'frond', 'lobed'];
export const CROWNS = ['round', 'cone', 'spread', 'column', 'weeping'];
export const LIKES = ['cold', 'hot', 'dry', 'sand', 'salt', 'rock', 'shade', 'water'];
export const PARTS = { body: 8, neck: 8, head: 8, tail: 8, leg: 11, arm: 11, wing: 7, fin: 7, ear: 7, horn: 7, beak: 7, eye: 4 };
export const SKINS = ['fur', 'feathers', 'scales', 'smooth', 'shell'], MARKS = ['spots', 'stripes', 'patches', 'belly'];
export const FOODS = ['plants', 'seeds', 'insects', 'fish', 'meat', 'light'], TEMPERS = ['shy', 'calm', 'bold'];
const HEX = /^#(?:[0-9a-f]{6}|[0-9a-f]{3})$/;
const hex = (c, or) => { c = String(c || '').toLowerCase(); if (!HEX.test(c)) return or; return c.length === 4 ? '#' + [...c.slice(1)].map((x) => x + x).join('') : c; };
const num = (v, lo, hi, or) => (Number.isFinite(v) ? r3(clamp(v, lo, hi)) : or), many = (v, hi) => Math.round(num(v, 1, hi, 1));

// ---- a plant: every number between two ends, whatever wrote it
export function cleanPlant(d) {
  const s = d.stem || {}, tall = num(+s.tall, 0.01, 60, 0.4), o = { stem: { tall, r: num(+s.r, 0.0005, 3, r3(Math.max(0.0008, tall * 0.012))), color: hex(s.color, '#6a7f3a'), bend: num(+s.bend, 0, 1, 0.15), many: many(+s.many, 24) } };
  if (d.branches) { const b = d.branches; o.branches = { n: many(+b.n, 70), from: num(+b.from, 0, 0.95, 0.3), long: num(+b.long, 0.01, 20, r3(tall * 0.25)), up: num(+b.up, -80, 88, 35), crown: CROWNS.includes(b.crown) ? b.crown : 'round' }; }
  if (d.leaves) { const l = d.leaves, long = num(+l.long, 0.002, 6, 0.05); o.leaves = { long, wide: num(+l.wide, 0.0008, 3, r3(long * 0.6)), color: hex(l.color, '#5f8a3a'), shape: LEAVES.includes(l.shape) ? l.shape : 'oval', ...(l.n > 0 ? { n: many(+l.n, 3000) } : {}) }; }
  if (d.flowers) { const f = d.flowers; o.flowers = { n: many(+f.n, 3000), size: num(+f.size, 0.002, 1.2, 0.04), color: hex(f.color, '#f4f0e6'), heart: hex(f.heart, '#e5b93a'), petals: Math.round(num(+f.petals, 3, 34, 6)), cup: num(+f.cup, 0, 1, 0.3) }; const mix = (Array.isArray(f.mix) ? f.mix : []).map((c) => hex(c, null)).filter(Boolean).slice(0, 5); if (mix.length) o.flowers.mix = mix; }
  if (d.fruit) { const f = d.fruit; o.fruit = { n: many(+f.n, 120), size: num(+f.size, 0.002, 0.6, 0.03), color: hex(f.color, '#b3362a') }; }
  if (d.cap) { const c = d.cap; o.cap = { r: num(+c.r, 0.003, 4, r3(tall * 0.4)), high: num(+c.high, 0.002, 3, r3(tall * 0.25)), color: hex(c.color, '#b5553a'), dots: hex(c.dots, null) }; if (!o.cap.dots) delete o.cap.dots; }
  const likes = [...new Set((Array.isArray(d.likes) ? d.likes : []).filter((x) => LIKES.includes(x)))]; if (likes.length) o.likes = likes;
  o.many = many(+d.many, MOST_PLANTS); o.over = num(+d.over, 0.05, 20, r3(Math.min(20, Math.sqrt(o.many) * Math.max(0.12, tall * 0.35)))); o.years = num(+d.years, 0.05, MAX_YEARS, tall > 2 ? 80 : 2);
  // a field is as close as such plants stand, however wide it was said to be
  const room = Math.max(clamp(tall * 0.7, 0.07, 9), o.branches ? o.branches.long : 0, o.cap ? o.cap.r * 2 : 0); o.over = r3(Math.min(o.over, Math.max(0.05, Math.sqrt(o.many) * room * 0.62)));
  if (hex(d.glow, null)) o.glow = hex(d.glow, null);
  return o;
}
// ---- an animal, in parts: metres, feet at 0, its head toward z+; what is drawn on one side is on both
const FARP = 6;
export function cleanBeast(d) {
  const parts = [];
  for (const p of (Array.isArray(d.parts) ? d.parts : []).slice(0, MAX_PARTS)) {
    if (!p || !own(PARTS, p.is) || !Array.isArray(p.n)) continue; const need = PARTS[p.is], n = p.n.slice(0, need).map(Number); if (n.length < need - 1 || n.some((v) => !Number.isFinite(v))) continue; if (n.length < need) n.push(n[need - 2]);
    const at = p.is === 'eye' ? 3 : need === 11 ? 9 : 6, q = n.map((v, i) => (i < at ? r3(clamp(v, i % 3 === 1 ? -3 : -FARP, FARP)) : r3(clamp(Math.abs(v), 0.001, i === 6 && /wing|fin/.test(p.is) ? 4 : 2))));
    parts.push({ is: p.is, n: q, color: hex(p.color, null) });
  }
  if (!parts.some((p) => p.is === 'body')) return null;
  const first = parts.find((p) => p.is === 'body').color || '#8a7458'; for (const p of parts) p.color ||= p.is === 'eye' ? '#1a1410' : p.is === 'horn' || p.is === 'beak' ? '#cbb98f' : first;
  const o = { parts, skin: SKINS.includes(d.skin) ? d.skin : 'smooth', eats: FOODS.includes(d.eats) ? d.eats : 'plants', temper: TEMPERS.includes(d.temper) ? d.temper : 'calm', years: num(+d.years, 0.05, MAX_YEARS, 12), many: many(+d.many, MOST_BEASTS) };
  if (MARKS.includes(d.mark)) o.mark = d.mark; if (hex(d.second, null)) o.second = hex(d.second, null); if (hex(d.glow, null)) o.glow = hex(d.glow, null); for (const k of ['swims', 'hops']) if (d[k] === true) o[k] = true;
  return o;
}
/** A living thing come from anywhere (an answer, the wire, storage), or null. */
export function cleanLive(d) {
  if (!d || typeof d !== 'object') return null; const kind = d.kind === 'animal' ? 'animal' : d.kind === 'plant' ? 'plant' : null; if (!kind) return null;
  const o = kind === 'plant' ? cleanPlant(d) : cleanBeast(d); return o ? { name: plain(d.name).slice(0, NAME_MAX) || (kind === 'plant' ? 'a plant' : 'a creature'), kind, ...o } : null;
}

/** Read one as it was written: a name, `plant` or `animal`, then a line for each part of it. */
export function readLive(text) {
  const d = { name: '', kind: null, parts: [], likes: [] };
  const lines = String(text || '').slice(0, GROW_MAX_TEXT).split(/\n|;|\|/).map((l) => l.replace(/^\s*(?:[-*•]\s+)?/, '').replace(/\s*\/\/.*$/, '').trim()).filter((l) => l && !/^```/.test(l));
  for (const [i, line] of lines.entries()) {
    const low = line.toLowerCase(), w = low.match(/#[0-9a-f]{3,8}\b|[-+]?(?:\d+\.?\d*|\.\d+)|[a-z]+/g) || [], n = w.filter((x) => /^[-+.\d]/.test(x)).map(Number), cs = w.filter((x) => HEX.test(x)), key = w[0], says = (list) => w.find((x) => list.includes(x));
    const after = (word) => { const j = w.indexOf(word); return j >= 0 && /^[-+.\d]/.test(w[j + 1] || '') ? +w[j + 1] : NaN; };
    // the numbers before the first word that names another (so "from 0.3" is not taken for a size)
    const lead = []; for (let k = 1; k < w.length && !/^[a-z]/.test(w[k]); k++) if (!HEX.test(w[k])) lead.push(+w[k]);
    if (/^(a )?(plant|tree|flower|grass|fungus|mushroom|bush|vine|moss|fern|cactus)$/.test(low)) { d.kind = 'plant'; continue; }
    if (/^(an? )?(animal|creature|beast|bird|fish|insect)$/.test(low)) { d.kind = 'animal'; if (/fish/.test(low)) d.swims = true; continue; }
    const k = { stems: 'stem', trunk: 'stem', stalk: 'stem', branch: 'branches', leaf: 'leaves', fronds: 'leaves', needles: 'leaves', blades: 'leaves', flower: 'flowers', blossom: 'flowers', blossoms: 'flowers', fruits: 'fruit', berries: 'fruit', cones: 'fruit', glows: 'glow', live: 'lives', legs: 'leg', wings: 'wing', eyes: 'eye', ears: 'ear', horns: 'horn', antler: 'horn', antlers: 'horn', claw: 'horn', bill: 'beak', fins: 'fin', arms: 'arm', torso: 'body', eat: 'eats', temperament: 'temper', swim: 'swims', hop: 'hops', like: 'likes' }[key] || key;
    if (k === 'stem' && n.length) { d.kind ||= 'plant'; d.stem = { tall: lead[0], r: lead[1], color: cs[0], bend: after('bend'), many: after('times') }; }
    else if (k === 'branches' && n.length) d.branches = { n: lead[0], from: after('from'), long: after('long'), up: after('up'), crown: says(CROWNS) };
    else if (k === 'leaves' && n.length) d.leaves = { long: lead[0], wide: lead[1], color: cs[0], shape: says(LEAVES) || (key === 'fronds' ? 'frond' : key === 'needles' ? 'needle' : key === 'blades' ? 'blade' : null), n: after('times') };
    else if (k === 'flowers' && n.length) d.flowers = { n: lead[0], size: lead[1], color: cs[0], heart: cs[1], petals: after('petals'), cup: after('cup') };
    else if (k === 'mixed' && d.flowers) d.flowers.mix = cs;
    else if (k === 'fruit' && n.length) d.fruit = { n: lead[0], size: lead[1], color: cs[0] };
    else if (k === 'cap' && n.length) d.cap = { r: lead[0], high: lead[1], color: cs[0], dots: cs[1] };
    else if (k === 'likes') d.likes = w.slice(1);
    else if (k === 'many' && n.length) { d.many = n[0]; d.over = after('over'); }
    else if (k === 'lives' && n.length) d.years = n[0];
    else if (k === 'glow' && cs.length) d.glow = cs[0];
    else if (own(PARTS, k) && n.length >= PARTS[k] - 1) { d.kind ||= 'animal'; d.parts.push({ is: k, n, color: cs[0] }); }
    else if (k === 'skin') { d.skin = says(SKINS) || { furry: 'fur', hair: 'fur', wool: 'fur', feather: 'feathers', feathered: 'feathers', scale: 'scales', scaly: 'scales', armour: 'shell', armor: 'shell' }[w.find((x) => /^(furry|hair|wool|feather|scale|scaly|armou?r)/.test(x))]; d.mark = says(MARKS); d.second = cs[0]; }
    else if (k === 'eats') d.eats = says(FOODS) || (/leaves|grass|moss|fruit|nectar/.test(low) ? 'plants' : /insect|bug|worm/.test(low) ? 'insects' : /fish|krill/.test(low) ? 'fish' : /meat|animal/.test(low) ? 'meat' : null);
    else if (k === 'temper' || TEMPERS.includes(k)) d.temper = says(TEMPERS);
    else if (k === 'swims' || k === 'hops') d[k] = true;
    else if (i === 0 || /^name\b/.test(low)) d.name ||= plain(line.replace(/^name\s*[:=]?\s*/i, '')).slice(0, NAME_MAX);
  }
  if (d.cap && !d.stem) d.stem = { tall: d.cap.r * 1.5 }; if (d.leaves && !d.stem && d.kind !== 'animal') { d.kind = 'plant'; d.stem = { tall: d.leaves.long * 0.2, r: d.leaves.wide * 0.3, color: d.leaves.color }; }
  if (d.kind === 'plant' && !d.stem) return null;
  return cleanLive(d);
}

// ================ THE LAWS ================
/** how thick a stem must be at its foot to hold itself up (m, its radius): Greenhill's height at which a column bends under its own weight, with the margin plants keep */
export function stemNeeds(tall, g = 9.81) { const wood = clamp((tall - 0.8) / 2.5, 0, 1), E = 1e9 * 10 ** wood, spare = 1.5 + 0.65 * wood; return ((tall * spare) / (0.792 * Math.cbrt(E / (900 * Math.max(0.5, g))))) ** 1.5 / 2; }
/** the tallest a tree can lift its water (m): about 125 on the Earth */
export const waterLifts = (g = 9.81) => 125 * 9.81 / Math.max(0.5, g);
const cone = (n, r, q) => Math.PI * Math.hypot(n[3] - n[0], n[4] - n[1], n[5] - n[2]) * (r * r + r * q + q * q) / 3 + Math.PI * 2 / 3 * (r ** 3 + q ** 3);
/** what it weighs, what its legs bear, and whether its wings would lift it: { kg, legs, thin, wing: { S, b, v, beat } | null } , at the pull and in the air of a place */
export function bodyLaws(d, g = 9.81, air = 1.225) {
  let vol = 0; const twice = (p) => (Math.abs(p.n[0]) > 0.004 ? 2 : 1), legs = [];
  for (const p of d.parts) { const n = p.n; if (['body', 'neck', 'head', 'tail'].includes(p.is)) vol += cone(n, n[6], n[7]) * (p.is === 'body' ? 0.85 : 0.75) * (p.is === 'body' && twice(p) === 1 ? 1 : 1); else if (p.is === 'leg' || p.is === 'arm') { const k = twice(p); vol += k * (cone(n, n[9], (n[9] + n[10]) / 2) + cone(n.slice(3), (n[9] + n[10]) / 2, n[10])) * 0.8; if (p.is === 'leg') for (let i = 0; i < k; i++) legs.push(p); } else if (p.is === 'horn') vol += twice(p) * cone(n, n[6], n[6] * 0.3) * 0.5; }
  const feathered = d.skin === 'feathers', kg = Math.max(0.0002, vol * (feathered ? 360 : d.skin === 'fur' ? 750 : 1000));
  // a leg bears two and a half times its share as it runs, half of them on the ground, and flesh and bone together some 1.1 MPa
  const bear = 2.5 * kg * g / Math.max(1, legs.length / 2), needs = Math.sqrt(bear / (Math.PI * 1.1e6)), thin = legs.length ? Math.max(1, ...legs.map((p) => needs / p.n[10])) : 1;
  const wings = d.parts.filter((p) => p.is === 'wing'); let wing = null;
  if (wings.length) {
    let S = 0, b = 0; for (const p of wings) { const l = Math.hypot(p.n[3] - p.n[0], p.n[4] - p.n[1], p.n[5] - p.n[2]); S += twice(p) * l * p.n[6] * 0.8; b = Math.max(b, 2 * Math.hypot(Math.max(Math.abs(p.n[0]), Math.abs(p.n[3])))); }
    // the speed at which so much wing holds up so much weight, in this air; and the power that takes, against what muscle gives
    const v = air > 0.05 ? Math.sqrt(2 * kg * g / (air * S * 1.2)) : Infinity, beat = air > 0.05 ? clamp(kg ** 0.375 * Math.sqrt(g) * Math.max(0.05, b) ** (-23 / 24) * S ** (-1 / 3) * air ** -0.375, 0.6, 28) : 0;
    wing = { S, b, v, beat, lifts: g * v / 12 < 17 };
  }
  return { kg, legs: legs.length, needs, thin, wing };
}
/** wings drawn a little too small for it grow as broad as they must, up to twice as broad; past that it stays on the ground */
export function winged(d, g = 9.81, air = 1.225) {
  if (!d.parts.some((p) => p.is === 'wing') || air < 0.05) return d; let k = 1, o = d;
  while (!bodyLaws(o, g, air).wing.lifts) { k += 0.1; if (k > 2) return d; o = { ...d, parts: d.parts.map((p) => (p.is === 'wing' ? { ...p, n: [...p.n.slice(0, 3), ...[3, 4, 5].map((i) => r3(p.n[i - 3] + (p.n[i] - p.n[i - 3]) * k)), r3(p.n[6] * k)] } : p)) }; }
  return o;
}
/** how fast it goes: at a walk and at a run, by the length of its legs and the pull (Froude) */
export const paces = (leg, g = 9.81) => ({ walk: 0.45 * Math.sqrt(Math.max(0.02, leg) * g), run: Math.min(16, 1.7 * Math.sqrt(Math.max(0.02, leg) * g)) });
/** seconds a life of so many years takes here: a year's flower lives through most of an hour, an oak through a day of being there */
export const lifeOf = (years) => 2400 * Math.max(0.05, years) ** 0.62;
/** seconds from its seed to full size, where all is well */
export const growsIn = (d) => (d.kind === 'plant' ? clamp(26 * d.stem.tall ** 0.62, 14, 240) : 150);

// how a living thing is, as its maker is told (there.mjs)
export const LIFE_HOWS = { hunting: 'hunting', seed: 'just sown', growing: 'growing', grown: 'full grown', flower: 'in flower', old: 'old', thirsty: 'poorly: this ground is wrong for it', dry: 'drooping: its ground is too dry, and it wants water led to it', dark: 'poorly: it has too little light', withering: 'withering', dead: 'dead', noair: 'dying: there is no air for it here, and it is under no glass', young: 'young still', wandering: 'wandering', eating: 'eating', hungry: 'hungry: it has found nothing to eat here', resting: 'lying down, resting', asleep: 'asleep', flying: 'flying', swimming: 'swimming', fleeing: 'keeping away', looking: 'watching them', lying: 'lying where it is: its legs cannot carry it' };

export const GROW_HINT = (hostName, world = '') => `
And you can GROW living things here: a tree, a field of flowers, a bird, a creature nobody has seen. You write its own true measures, silent, after your spoken words; it starts from a seed or a young one, grows up before them within minutes, lives by real rules and grows old. In metres:
<<grow: a silver birch
plant
stem 12 .11 #d9d4c8
branches 34 from .25 long 2.6 up 40 round
leaves .06 .045 #6f9440 oval
lives 90
>>
A plant's lines: "stem" height, radius at its foot, colour, then "bend 0..1" and "times N" if it has many from one root; "branches" how many, "from" what part of its height (0..1), "long" the longest, "up" degrees above level, its crown (${CROWNS.join(', ')}); "leaves" length, width, colour, shape (${LEAVES.join(', ')}), "times N" for how many: without branches they sit along the stem, and fronds at its top; "flowers" how many, size across, colour, colour of the heart, "petals N", "cup 0..1" (0 flat open, 1 closed like a tulip), and a line "mixed #c2453a #e8b93c #7a5fc0" for a field of several colours; "fruit" how many, size, colour; "cap" radius, height, colour, colour of its spots, for a mushroom; "likes" ${LIKES.join(', ')}: only what it truly is made for; "many 200 over 3" sows two hundred within 3 metres (a meadow wants many); "glow #colour" shines in the dark; "lives" years. Its roots need soil, it needs light, water and warmth (in dry bare country a seed that does not like it dry waits, and grows only when it rains or water is led to it: a pump and a ditch, if you can build), and a stem too thin for its height grows thicker.
<<grow: a red fox
animal
body 0 .36 -.18 0 .37 .16 .062 .072 #b5602c
neck 0 .41 .2 0 .5 .31 .06 .05
head 0 .52 .34 0 .49 .5 .055 .018
leg .06 .33 .17 .065 .19 .19 .06 0 .18 .034 .014 #3a2620
leg .06 .34 -.2 .065 .19 -.16 .06 0 -.24 .042 .014 #3a2620
tail 0 .38 -.25 0 .3 -.62 .03 .055
ear .035 .57 .33 .05 .65 .32 .024
eye .03 .54 .41 .008 #c98a2a
skin fur belly #efe3d2
eats meat
temper shy
lives 5
>>
An animal stands on y 0 with its head toward z+, toward them. Draw one side (x more than 0) and the other is made the same. "body", "neck", "head", "tail": from x y z to x y z, radius there, radius there, colour; give two or three bodies for chest, belly and hips, and two or three tails in a row for a long one, each beginning where the last ended. "leg" (or "arm", which does not reach the ground): hip, knee, foot, each x y z, then its radius at the top and at the foot. "wing": from the shoulder x y z to the tip x y z, spread out sideways, then how wide it is front to back. "fin" and "ear" the same, small; "horn" and "beak": from, to, radius; "eye": x y z, radius, colour. "skin" ${SKINS.join(', ')}, with ${MARKS.join(', ')} in a second colour; "eats" ${FOODS.join(', ')}; "temper" ${TEMPERS.join(', ')}; "swims", "hops"; "glow #colour"; "lives" years; "many" up to ${MOST_BEASTS}. Its weight comes from its size: legs too thin for it grow thicker, and wings lift it only if they are broad enough for what it weighs and there is air. No legs: it slithers, or swims. Two or more of a kind keep together and have young, one alone does not; those that eat meat hunt what is smaller, and its voice comes from its size. They live with what is built: birds settle on roofs, others sleep under them, all but the bold keep off a fire, and plant-eaters graze what is sown unless it is fenced. A fence is thin boards (boxes 0.03 thick) on the ground, touching at the corners, higher than the animal leaps, and wider than what it goes "around": both are told you beside each.${world ? ` ${world} Nothing lives in the open here: first <<build>> a closed glasshouse, big enough for it (thin glass boxes on every side and a glass roof, touching, no floor), and after that block, in the same reply, <<grow>> it: it is planted inside.` : ''} At most ${MAX_PARTS} parts. <<unbuild: its name>> takes it away again. One <<grow>> in a reply. When they ask here for something alive, grow it, never build it of wood.`;
export const parseLive = (s) => { const m = /<<\s?grow\b\s?[:=]?([^<>]{3,})>>/i.exec(String(s || '')); return m ? readLive(m[1]) : null; };
