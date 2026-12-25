// folk.js — THE PEOPLE OF THE TOWN (town.js; GAME.md, 24 December 2026). Each person the life has spoken with stands by the
// place it last met them (y3k-code/walk.mjs folkOf), in a body cut from the life's own few words about them: "an old woman
// in a soft lavender cardigan, silver hair pinned loosely". They turn to whoever comes, keep to their place as it turns,
// and are the one who speaks when what is heard there was theirs.
//
//  - What is not said of someone is left plain, and never guessed at in words. Nobody here thinks: they say what they said.
//  - The numbers are here, with no page and no three (the suite runs them); folk-art.js draws them.
export const FOLK = 4;               // bodies at once, the nearest
export const MET = 30;               // m: a person has a body within this
export const LOST = 42;              // m: and no longer, past this
const WALK = 1.05, HURRY = 2.7, BESIDE = 2.9, BEFORE = 1.1;       // m/s, and when it is far; m: to the side of the picture, and in front of it

const COLOURS = {
  black: '#1d1d22', white: '#ece8df', grey: '#7d8088', gray: '#7d8088', silver: '#c3c6cc', red: '#a8322e', crimson: '#8e2233', scarlet: '#b5302a', rust: '#a8492b', orange: '#c9702f', ochre: '#b98a3c',
  yellow: '#d6b248', gold: '#c9a040', golden: '#c9a040', green: '#4c7a4e', olive: '#6b6d3a', moss: '#5f6d3a', teal: '#2d7278', blue: '#3f5f96', navy: '#27324f', indigo: '#34437a', lavender: '#a79bc9',
  lilac: '#ae9cc8', violet: '#6d519c', purple: '#6a4684', plum: '#5d3450', pink: '#cf8fa0', rose: '#c0707f', brown: '#6b4a33', tan: '#b48d62', cream: '#e4d9c0', beige: '#cbb994', tweed: '#75695a', denim: '#44597e',
};
const HAIRS = { black: '#17130f', dark: '#241a14', brown: '#4a3222', chestnut: '#5b3421', auburn: '#6e3320', red: '#8b3d1f', ginger: '#a4501f', copper: '#96491f', fair: '#c8a468', blond: '#cfae70', blonde: '#cfae70', golden: '#c79f55', sandy: '#a98a5c', grey: '#8d8f94', gray: '#8d8f94', silver: '#c6c9cf', white: '#e6e4df' };
const SKINS = { pale: 'pearl', fair: 'pearl', rosy: 'pearl', tanned: 'ochre', olive: 'ochre', bronze: 'ochre', brown: 'sienna', dark: 'umber', black: 'umber' };
const PLAIN = ['#5d6b78', '#7a6250', '#5f6d56', '#74596a', '#4f6470', '#86704e'];
// what a thing that is worn is: what is over, what is under, what hangs, what is on the feet
const WORN = { cardigan: 'over', coat: 'long', overcoat: 'long', cloak: 'long', robe: 'long', jacket: 'over', waistcoat: 'vest', vest: 'vest', shirt: 'top', blouse: 'top', jumper: 'top', sweater: 'top', pullover: 'top', tunic: 'top',
  dress: 'dress', gown: 'dress', frock: 'dress', skirt: 'skirt', skirts: 'skirt', apron: 'apron', braces: 'braces', suspenders: 'braces', trousers: 'legs', breeches: 'legs', jeans: 'legs', boots: 'feet', shoes: 'feet', slippers: 'feet', cap: 'hat', hat: 'hat', shawl: 'scarf', scarf: 'scarf' };
export const tint = (hex, k) => '#' + [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');

/** A few words about how someone looks → what their body is made of (bodies/human.js `as`). */
export function bodyOfWords(words, seed = '') {
  const text = String(words || '').toLowerCase(), all = text.match(/[a-z]+/g) || [], has = (...w) => w.some((x) => all.includes(x));
  let h = 7; for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const child = has('boy', 'girl', 'child', 'lad'), woman = has('woman', 'girl', 'lady', 'grandmother', 'mother', 'she', 'dress', 'gown'), old = has('old', 'elderly', 'aged', 'ancient');
  // hair: the colour nearest before the word, or a colour said of it just after
  const hair = {}, worn = {};
  let skin = null;
  for (const part of text.split(/[,;.]|\band\b|\bwith\b|\bin\b/)) {
    const w = part.match(/[a-z]+/g) || [];
    let near = null, tone = 0;                         // the last colour said in this part, and how pale or deep it is
    const hairy = w.some((x) => /^(hair|haired|curls|braid|braids|bun)$/.test(x));
    for (const x of w) {
      if (hairy && HAIRS[x]) hair.colour ||= HAIRS[x];
      if (x === 'pale' || x === 'light' || x === 'soft') tone = 0.4; else if (x === 'dark' || x === 'deep') tone = -0.45;
      if (COLOURS[x]) near = tint(COLOURS[x], tone);
      else if (WORN[x]) { worn[WORN[x]] ||= near || (tone < 0 ? '#34333a' : '') || (x === 'braces' ? '#4a372b' : 'plain'); near = null; tone = 0; }
      if (x === 'skin' || x === 'skinned' || x === 'complexion') skin = w.map((y) => SKINS[y]).find(Boolean) || skin;
    }
  }
  const curls = has('curls', 'curly', 'curled'), up = has('bun', 'pinned', 'knot'), tail = has('ponytail', 'tail'), braid = has('braid', 'braided', 'plait');
  const own = PLAIN[h % PLAIN.length], or = (c, d) => (c && c !== 'plain' ? c : c ? d : null);
  const dress = or(worn.dress, own), skirt = dress || or(worn.skirt, own) || (woman && !worn.legs && !has('trousers') ? tint(own, -0.2) : null);
  const top = dress || or(worn.top, '#ded6c4') || (worn.over || worn.vest || worn.long ? '#ded6c4' : worn.apron || worn.braces ? '#ded6c4' : tint(own, 0.15));
  return {
    look: { hair: has('bald') ? 'shaved' : curls ? 'curls' : braid ? 'braid' : tail ? 'tail' : 'crop',
      build: has('stout', 'heavy', 'plump', 'round', 'fat') ? 'heavy' : has('broad', 'burly') ? 'broad' : has('thin', 'lean', 'lanky', 'gaunt') ? 'lean' : woman || child ? 'slight' : 'even', skin: skin || (woman || has('pale', 'red') ? 'pearl' : 'sand') },
    tall: (child ? 0.82 : 1) * (woman ? 0.97 : 1) * (old ? 0.97 : 1), stoop: has('stooped', 'bent', 'hunched') ? 0.3 : old ? 0.13 : 0,
    hair: hair.colour || (old ? HAIRS.silver : /\bgr[ae]y (man|woman)\b/.test(text) ? HAIRS.grey : HAIRS.brown), bun: up || (woman && !curls && !braid && !tail && !has('loose', 'short', 'cropped')), long: woman && has('loose'),
    top, over: or(worn.over, own), vest: or(worn.vest, '#33333a'), coat: or(worn.long, '#3a3b44'), skirt, apron: or(worn.apron, '#e6e0d2'), braces: or(worn.braces, '#4a372b'),
    legs: or(worn.legs, '#3a3a40') || '#3a3a40', feet: or(worn.feet, '#4a3628') || '#4a3628', hat: or(worn.hat, '#4b4a48'), scarf: or(worn.scarf, own), rolled: has('rolled', 'pushed'),
    // whose face it is (figures/person.js): nothing here is said of them that their words did not say; the rest is a seed, the same each time
    woman, child, old, beard: has('beard', 'bearded', 'beards') ? 1 : has('stubble', 'unshaven') ? 0.45 : 0, seed: 1 + (h % 9973),
  };
}

export function createFolk() {
  const all = new Map();             // person → { id, name, as, pane, side, p, v, yaw, out }
  const f = { all, here: [], line: null };
  // a place to stand by a picture: the first beside it that nobody has
  f.stand = (a, pane) => {
    a.pane = pane;
    for (let i = 0; i < 8; i++) { a.side = i % 2 ? -1 : 1; a.row = i >> 1; if (![...all.values()].some((b) => b !== a && b.pane === pane && b.side === a.side && b.row === a.row)) break; }
  };
  /** Time passes with a body at (x, z), in the town as it stands; `line`: what is heard there now. */
  f.step = (dt, town, x, z) => {
    for (const pane of town.panes.values()) (pane.folk || []).forEach((o, i) => {
      if (!o?.id) return;
      let a = all.get(o.id);
      if (!a) all.set(o.id, a = { id: o.id, name: o.name || '', as: bodyOfWords(o.looks, o.id), home: null, pane: null, side: 1, row: 0, p: null, v: [0, 0, 0], yaw: 0, look: 0, out: false, going: false, grounded: true, flying: false, dashT: 0, speaks: 0 });
      if (o.home && !a.home) { a.home = pane; if (!a.pane) f.stand(a, pane); }
    });
    // whoever said what is heard here, and stands somewhere else, comes: over the water, from the side they will stand on
    const line = town.line, caller = line?.with ? all.get(line.with) : null;
    if (caller && town.at && caller.pane !== town.at) { f.stand(caller, town.at); if (!caller.p || Math.hypot(caller.p[0] - town.at.x, caller.p[2] - town.at.z) > 26) caller.p = null, caller.from = 6; }
    for (const a of all.values()) {
      if (!a.pane) continue;
      const q = a.pane, dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz);
      a.d = a.p ? Math.hypot(a.p[0] - x, a.p[2] - z) : d;
      if (a.d > LOST) { a.p = null; if (a.home && a.pane !== a.home) f.stand(a, a.home); continue; }
      // where they stand: beside the picture and a little before it, on the side whoever comes sees it from
      const ux = d > 0.5 ? dx / d : 0, uz = d > 0.5 ? dz / d : 1, by = a.side * (BESIDE + 0.9 * a.row), hx = q.x + uz * by + ux * (BEFORE - 0.7 * a.row), hz = q.z - ux * by + uz * (BEFORE - 0.7 * a.row);
      if (!a.p) { const w = a.side * (a.from || 0); a.from = 0; a.p = [hx + uz * w, 0, hz - ux * w]; a.yaw = Math.atan2(x - hx, z - hz); }
      // they keep to it as it turns, at a walk: only once it is well away from them, and only while nobody is close to talk to
      const gx = hx - a.p[0], gz = hz - a.p[2], g = Math.hypot(gx, gz);
      if (a.going ? g < 0.12 : !(g > 1.6 && (a.d > 2.2 || g > 5))) a.going = false; else a.going = true;
      const to = a.going ? Math.min(g > 7 ? HURRY : WALK, g * 1.6 + 0.15) : 0, k = 1 - Math.exp(-5 * dt);
      a.v[0] += ((a.going ? gx / g : 0) * to - a.v[0]) * k; a.v[2] += ((a.going ? gz / g : 0) * to - a.v[2]) * k;
      a.p[0] += a.v[0] * dt; a.p[2] += a.v[2] * dt;
      // the body turns to where it goes, or to whoever has come; the head goes first
      const want = a.going && Math.hypot(a.v[0], a.v[2]) > 0.25 ? Math.atan2(a.v[0], a.v[2]) : Math.atan2(x - a.p[0], z - a.p[2]);
      const off = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw));
      if (a.going || Math.abs(off) > 0.5 || a.turning) { a.turning = Math.abs(off) > 0.06; a.yaw += off * (1 - Math.exp(-2.4 * dt)); }
      const see = Math.atan2(x - a.p[0], z - a.p[2]) - a.yaw, s = Math.atan2(Math.sin(see), Math.cos(see));
      a.look += ((Math.abs(s) < 1.9 && a.d < 14 ? Math.max(-0.95, Math.min(0.95, s)) : 0) - a.look) * (1 - Math.exp(-4 * dt));
      a.speaks += ((line?.with === a.id ? 1 : 0) - a.speaks) * (1 - Math.exp(-3 * dt));
    }
    f.here = [...all.values()].filter((a) => a.p && a.d < (a.out ? LOST : MET)).sort((a, b) => a.d - b.d).slice(0, FOLK);
    for (const a of all.values()) a.out = f.here.includes(a);
  };
  f.shift = (dx, dz) => { for (const a of all.values()) if (a.p) { a.p[0] -= dx; a.p[2] -= dz; } };
  return f;
}
