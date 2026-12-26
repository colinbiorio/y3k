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
//   around the tulips
//   pine pole -0.9 0.15 -1.6  -0.9 0.15 1.6  0.15  times 7 0.3 0 0
//   oak beam -1.1 0.34 -1.1  1.1 0.34 -1.1  0.1 0.08  times 3 0 0 1.1
//   >>
//
// It is data, never code: words off the lists below and a few numbers, each held between two ends, so that what a mind
// writes can neither run anything nor weigh a page down. Pure and shared: the server reads it, the page stands it up, the
// suite runs it.

import { cleanLive, parseLive } from './live.mjs';
import { kindOf, parseWeather } from './game/weather.js';

// WHAT THINGS ARE MADE OF. kg/m³; `hold`: MPa a joint of it bears in pull or bending before it opens (pegged and lashed
// wood, mortared stone, welded metal: far less than the stuff itself, as real joints are); `rub`: its friction; `spring`: how much of a
// knock it gives back. From common engineering tables, rounded.
export const MATTER = {
  pine: { rho: 500, hold: 6, rub: 0.5, spring: 0.25, look: 'wood', stiff: 9, bends: 40, burn: [0.8, 1200] }, oak: { rho: 720, hold: 10, rub: 0.5, spring: 0.25, look: 'wood', stiff: 11, bends: 70, burn: [0.6, 1700] },
  walnut: { rho: 640, hold: 9, rub: 0.5, spring: 0.25, look: 'wood', stiff: 11, bends: 65, burn: [0.65, 1500] }, birch: { rho: 640, hold: 9, rub: 0.5, spring: 0.25, look: 'wood', stiff: 13, bends: 70, burn: [0.75, 1300] },
  driftwood: { rho: 450, hold: 3, rub: 0.55, spring: 0.2, look: 'wood', stiff: 7, bends: 30, burn: [0.8, 1100] }, balsa: { rho: 160, hold: 2, rub: 0.5, spring: 0.25, look: 'wood', stiff: 3, bends: 15, burn: [1.5, 500] },
  bamboo: { rho: 400, hold: 8, rub: 0.4, spring: 0.35, look: 'cane', stiff: 18, bends: 90, burn: [1, 900] }, cork: { rho: 200, hold: 0.6, rub: 0.6, spring: 0.45, look: 'cork', stiff: 0.02, bends: 1, burn: [0.8, 900] },
  thatch: { rho: 120, hold: 0.5, rub: 0.7, spring: 0.02, look: 'straw', burn: [14, 60] }, rope: { rho: 900, hold: 8, rub: 0.6, spring: 0.02, look: 'straw', burn: [1.5, 500] },
  leather: { rho: 900, hold: 6, rub: 0.6, spring: 0.05, look: 'hide', burn: [0.4, 1800] }, canvas: { rho: 700, hold: 6, rub: 0.5, spring: 0.02, look: 'cloth', burn: [4, 150] },
  granite: { rho: 2700, hold: 0.7, rub: 0.65, spring: 0.12, look: 'stone', stiff: 50, bends: 12 }, limestone: { rho: 2300, hold: 0.5, rub: 0.7, spring: 0.1, look: 'stone', stiff: 40, bends: 8 },
  sandstone: { rho: 2200, hold: 0.4, rub: 0.7, spring: 0.1, look: 'stone', stiff: 20, bends: 6 }, basalt: { rho: 2900, hold: 0.8, rub: 0.65, spring: 0.12, look: 'stone', stiff: 70, bends: 18 },
  marble: { rho: 2700, hold: 0.7, rub: 0.5, spring: 0.14, look: 'marble', stiff: 55, bends: 10 }, brick: { rho: 1900, hold: 0.4, rub: 0.7, spring: 0.08, look: 'brick', stiff: 12, bends: 1.5 },
  concrete: { rho: 2400, hold: 2, rub: 0.7, spring: 0.08, look: 'stone', stiff: 28, bends: 4 }, clay: { rho: 1800, hold: 0.3, rub: 0.6, spring: 0.03, look: 'clay', stiff: 10, bends: 1.5 },
  glass: { rho: 2500, hold: 3, rub: 0.35, spring: 0.2, look: 'glass', stiff: 70, bends: 40 }, ice: { rho: 917, hold: 0.8, rub: 0.05, spring: 0.1, look: 'ice', stiff: 9, bends: 1.2, melts: true },
  iron: { rho: 7870, hold: 60, rub: 0.4, spring: 0.2, look: 'metal', stiff: 200, bends: 250 }, steel: { rho: 7850, hold: 200, rub: 0.4, spring: 0.3, look: 'metal', stiff: 200, bends: 400 },
  copper: { rho: 8960, hold: 60, rub: 0.4, spring: 0.15, look: 'metal', stiff: 120, bends: 200 }, bronze: { rho: 8800, hold: 80, rub: 0.35, spring: 0.25, look: 'metal', stiff: 105, bends: 300 },
  gold: { rho: 19300, hold: 40, rub: 0.4, spring: 0.05, look: 'metal', stiff: 78, bends: 120 }, silver: { rho: 10490, hold: 50, rub: 0.4, spring: 0.1, look: 'metal', stiff: 80, bends: 150 },
  aluminium: { rho: 2700, hold: 60, rub: 0.4, spring: 0.2, look: 'metal', stiff: 70, bends: 200 }, lead: { rho: 11340, hold: 8, rub: 0.5, spring: 0.01, look: 'metal', stiff: 16, bends: 15 },
  rubber: { rho: 1100, hold: 5, rub: 1, spring: 0.7, look: 'rubber', stiff: 0.02, bends: 15, burn: [1.2, 1200] }, plastic: { rho: 950, hold: 12, rub: 0.35, spring: 0.35, look: 'rubber', stiff: 1.2, bends: 40, burn: [1.5, 1000] },
  wax: { rho: 930, hold: 0.5, rub: 0.4, spring: 0.05, look: 'clay', stiff: 0.3, bends: 1.5, burn: [1.5, 700] }, snow: { rho: 350, hold: 0.03, rub: 0.3, spring: 0, look: 'ice', stiff: 0.02, bends: 0.05, melts: true },
};
// the words a mind reaches for that mean one of them
const ALSO = { wood: 'pine', wooden: 'pine', timber: 'pine', log: 'pine', fir: 'pine', spruce: 'pine', cedar: 'pine', plywood: 'birch', plank: 'pine', teak: 'oak', mahogany: 'walnut', ash: 'oak', maple: 'birch', cane: 'bamboo', reed: 'bamboo',
  straw: 'thatch', hay: 'thatch', reeds: 'thatch', cloth: 'canvas', fabric: 'canvas', linen: 'canvas', wool: 'canvas', sail: 'canvas', stone: 'granite', rock: 'granite', slate: 'basalt', obsidian: 'glass', terracotta: 'brick', bricks: 'brick', ceramic: 'clay', earth: 'clay', mud: 'clay', adobe: 'clay',
  cement: 'concrete', crystal: 'glass', quartz: 'glass', metal: 'steel', brass: 'bronze', tin: 'silver', aluminum: 'aluminium', titanium: 'aluminium', foam: 'cork', vinyl: 'plastic', tar: 'rubber' };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const matterOf = (w) => (own(MATTER, w) ? w : own(ALSO, w) ? ALSO[w] : null);

const FORMS = { box: 'box', block: 'box', slab: 'box', cube: 'box', plate: 'box', panel: 'box', board: 'box', pole: 'pole', log: 'pole', cylinder: 'pole', rod: 'pole', column: 'pole', cone: 'pole', disc: 'pole', disk: 'pole', trunk: 'pole', wheel: 'pole', roller: 'pole', gear: 'pole', cog: 'pole', cogwheel: 'pole', pinion: 'pole', pulley: 'pole', beam: 'beam', plank: 'beam', bar: 'beam', post: 'beam', rail: 'beam', ball: 'ball', sphere: 'ball', boulder: 'ball', wedge: 'wedge', ramp: 'wedge' };
export const BUILD_MAX_TEXT = 4000, MAX_PIECES = 72, MAX_TURNS = 20, MAX_STREAMS = 3, MAX_CORDS = 12, MAX_DITCHES = 4, MAX_STANDS = 24, MAX_SET = 6, AFAR = 120, MAX_WORKS = 12, MAX_OVER = 5, FAR = 20, HIGH = 40, THIN = 0.02, NAME_MAX = 48;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r3 = (v) => Math.round(v * 1000) / 1000;
const at = (v, k = 0) => r3(clamp(v, -FAR, k % 3 === 1 ? HIGH : FAR)), wide = (v) => r3(clamp(Math.abs(v), THIN, 2 * FAR)), thick = (v) => r3(clamp(Math.abs(v), THIN / 2, FAR / 2));
const plain = (s) => String(s || '').replace(/[<>\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim();

// one piece's numbers, as its form is measured; null when they do not make one
function sized(form, n) {
  if (n.some((v) => !Number.isFinite(v))) return null;
  if (form === 'box' || form === 'wedge') { if (n.length < 4) return null; const w = wide(n[3]), h = wide(n[4] ?? n[3]); return [at(n[0]), at(n[1], 1), at(n[2]), w, h, wide(n[5] ?? n[3]), ...[6, 7, 8].map((i) => r3(((n[i] || 0) % 360)))]; }
  if (form === 'ball') return n.length < 4 ? null : [at(n[0]), at(n[1], 1), at(n[2]), thick(n[3])];
  if (n.length < 7) return null;
  const ends = n.slice(0, 6).map((v, k) => at(v, k)), l = Math.hypot(ends[3] - ends[0], ends[4] - ends[1], ends[5] - ends[2]); if (l < 1e-3) return null;
  if (l < THIN) for (let k = 0; k < 3; k++) { const m = (ends[k] + ends[k + 3]) / 2, d = (ends[k + 3] - ends[k]) / 2 * THIN / l; ends[k] = m - d; ends[k + 3] = m + d; }      // (a cymbal, a coin: as thin as things are here)
  if (form === 'pole') { const a = Math.abs(n[6]), b = Math.abs(n[7] ?? n[6]), top = thick(Math.max(a, b)); return [...ends, a >= b ? top : r3(clamp(a, 0, top)), a >= b ? r3(clamp(b, 0, top)) : top]; }
  return [...ends, wide(n[6]), wide(n[7] ?? n[6])];
}
export const moved = (form, n, [x, y, z]) => (form === 'pole' || form === 'beam' ? [n[0] + x, n[1] + y, n[2] + z, n[3] + x, n[4] + y, n[5] + z, ...n.slice(6)] : [n[0] + x, n[1] + y, n[2] + z, ...n.slice(3)]).map(r3);

// WHAT TURNS. A wheel turns about its own line. A line "turning about y at 0.4 1 0" begins a part that turns about that way through
// that place, held by whatever it touches of the rest (a door, a sail, a seesaw), and "fixed" ends it.
const WAYS3 = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
const calledOf = (s) => { const m = /\b(?:called|named)\s+(?:the )?([a-z][a-z ]{0,30}?)\s*$/.exec(s); return m ? m[1].trim() : ''; };
function turnOf(low) { const name = calledOf(low), m = /^(?:turns|turning|swings|swinging|spins|spinning)\b(?: (?:about|on|around|round))? ([xyz])\b[^-+.\d]*([-+.\d][-+.\d\s,e]*)$/.exec(name ? low.replace(/[\s,]*\b(?:called|named)\b.*$/, '') : low); if (!m) return null; const n = m[2].split(/[\s,]+/).filter(Boolean).slice(0, 3).map(Number); return n.length === 3 && n.every(Number.isFinite) ? { way: m[1], at: n.map((v, k) => at(v, k)), ...(name ? { name } : {}) } : null; }
const cleanTurn = (t) => (t && own(WAYS3, t.way) && Array.isArray(t.at) && t.at.length === 3 && t.at.every(Number.isFinite) ? { way: t.way, at: t.at.map(at), ...(typeof t.name === 'string' && /^[a-z][a-z ]{0,30}$/.test(t.name) ? { name: t.name.trim() } : {}) } : null);
// what drives what (game/things/gear.js): "train minute hand to hour hand 12", "escapement wheel to pendulum 30", "ratchet drum", "pin arm"
const WORKS = { train: 2, geared: 2, escapement: 2, ratchet: 1, catch: 1, pin: 1, pinned: 1, stop: 2 }, workName = (s) => plain(s).toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').replace(/^ ?(the|a|an) /, '').trim().slice(0, 31);
const cleanWork = (w) => { if (!w || !['train', 'escapement', 'ratchet', 'pin', 'stop'].includes(w.do) || typeof w.a !== 'string') return null; const a = workName(w.a); if (w.do === 'stop') return a && Number.isFinite(w.n) && w.n ? { do: 'stop', a, n: clamp(Math.round(Math.abs(w.n)), 1, 175) } : null; const two = w.do === 'train' || w.do === 'escapement', b = two && typeof w.b === 'string' ? workName(w.b) : ''; if (!a || (two && (!b || !Number.isFinite(w.n) || !w.n))) return null; return { do: w.do, a, ...(two ? { b, n: w.do === 'escapement' ? clamp(Math.round(Math.abs(w.n)), 4, 120) : Math.sign(w.n) * clamp(Math.abs(w.n), 0.001, 1000) } : {}) }; };
const workOf = (low) => { const m = /^(train|geared|escapement|ratchet|catch|pin|pinned|stop)\b(.*)$/.exec(low); if (!m) return null; const k = { geared: 'train', catch: 'ratchet', pinned: 'pin' }[m[1]] || m[1]; if (WORKS[m[1]] === 1) return cleanWork({ do: k, a: m[2].replace(/^\s*(on|for|holds|holding)\b/, '') }); if (k === 'stop') { const s = /^(.*?)([-+]?\d+\.?\d*)[^\d]*$/.exec(m[2]); return s && cleanWork({ do: k, a: s[1].replace(/\b(at|after)\s*$/, ''), n: +s[2] }); } const s = /^(.*?)\b(?:to|with|and)\b(.*?)([-+]?\d*\.?\d+)(?:\s*(?:\/|to|:)\s*(\d+))?[^\d]*$/.exec(m[2]); return s && cleanWork({ do: k, a: s[1], b: s[2], n: +s[3] / (+s[4] || 1) }); };
export const wayOf = (t) => WAYS3[t.way];
// a wheel drawn among what turns, on the same line, is a part of it (a water wheel's rims)
const turnsWith = (n, t) => { if (!t || n.length < 7) return false; const w = WAYS3[t.way], d = [0, 1, 2].map((k) => n[k + 3] - n[k]), l = Math.hypot(...d) || 1; return Math.abs(d[0] * w[0] + d[1] * w[1] + d[2] * w[2]) / l > 0.98 && [0, 1, 2].every((k) => w[k] || Math.abs((n[k] + n[k + 3]) / 2 - t.at[k]) < 0.08); };
const unnamed = (d) => (d.pieces.length === 1 ? `a piece of ${d.pieces[0].of}` : `a thing of ${d.pieces[0].of}`);      // (its maker gave it no name)
// a stream of water: from, to, litres a second; or a pump's: from its mouth, to where it lets go, litres a turn of what drives it
const pumped = (n) => { const s = streamed(n); return s && { ...s, q: r3(clamp(Math.abs(n[6]) || 2, 0.1, 60)), pump: true }; };
// where its maker's own body settles in a house: the place it stands, on the floor there
const nookOf = (n) => (Array.isArray(n) && n.length === 3 && n.every(Number.isFinite) ? n.map((v, k) => at(v, k)) : null);
const streamed = (n) => { if (!Array.isArray(n) || n.length < 6 || !n.slice(0, 6).every(Number.isFinite)) return null; const a = n.slice(0, 3).map((v, k) => at(v, k)), b = n.slice(3, 6).map((v, k) => at(v, k)); if (Math.hypot(a[0] - b[0], a[2] - b[2]) < 0.05) return null; return a[1] >= b[1] ? { a, b, q: clamp(Math.round(Math.abs(n[6]) || 60), 5, 300) } : { a: [a[0], b[1], a[2]], b, q: clamp(Math.round(Math.abs(n[6]) || 60), 5, 300) }; };
// a cord: from a place on it to another, or to a stake in the ground, or to a hand; and how long it is
const corded = (a, b, to, l) => { if (!Array.isArray(a) || a.length !== 3 || !a.every(Number.isFinite)) return null; a = a.map(at); if (to === 'ground' || to === 'hand') return { a, to, l: r3(clamp(Math.abs(l) || (to === 'hand' ? 30 : 8), 0.3, 80)) }; if (!Array.isArray(b) || b.length !== 3 || !b.every(Number.isFinite)) return null; b = b.map(at); const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); return d < 0.05 ? null : { a, b, l: r3(clamp(Math.max(d, Math.abs(l) || d), 0.05, 80)) }; };
// a cord that runs over pulleys, and onto a drum: "cord 0 1 0 over 0 4 0 over 2 4 0 winds 2 1 0", or its other end to a hand
const running = (c) => { const ok = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite), via = (Array.isArray(c.via) ? c.via : []).slice(0, MAX_OVER); if (!ok(c.a) || !via.every(ok) || (c.to !== 'hand' && !ok(c.b))) return null; const a = c.a.map(at), v = via.map((p) => p.map(at)), b = c.to === 'hand' ? null : c.b.map(at), pts = [a, ...v, ...(b ? [b] : [])], d = pts.slice(1).reduce((n, p, k) => n + Math.hypot(...p.map((x, q) => x - pts[k][q])), 0); if (d < 0.05) return null;
  const l = r3(clamp(b ? Math.max(d, Math.abs(c.l) || d) : Math.abs(c.l) > d + 0.5 ? Math.abs(c.l) : d + Math.max(1.5, Math.abs(c.l) || 4), 0.05, 160)); return { a, ...(v.length ? { via: v } : {}), ...(b ? { b } : { to: 'hand' }), ...(b && c.winds === true ? { winds: true } : {}), l }; };
const runOf = (low) => { const o = { a: null, via: [], b: null, l: 0 }; for (const s of low.split(/\btimes\b/)[0].split(/\b(?=over\b|winds?\b|wound\b|to\b)/)) { const n = (s.match(/[-+]?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number); if (/^(?:winds?|wound)/.test(s)) { o.winds = true; if (n.length > 2) { o.b = n.slice(0, 3); o.l = n[3] || 0; } } else if (/^over/.test(s)) for (let k = 0; k + 2 < n.length; k += 3) o.via.push(n.slice(k, k + 3)); else if (/^to\b/.test(s)) { if (/\bhand\b/.test(s)) { o.to = 'hand'; o.l = n[0] || 0; } else if (n.length > 2) { o.b = n.slice(0, 3); o.l = n[3] || 0; } } else if (n.length > 2) o.a = n.slice(0, 3); } return running(o); };
const cordOf = (low) => { const n = (low.split(/\btimes\b/)[0].match(/[-+]?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number), to = /\bhand\b/.test(low) ? 'hand' : /\b(?:ground|stake|anchor|bed|shore|seabed)\b/.test(low) ? 'ground' : null; if (/\b(?:over|winds?|wound)\b/.test(low)) return runOf(low); return to ? corded(n.slice(0, 3), null, to, n[3]) : corded(n.slice(0, 3), n.slice(3, 6), null, n[6]); };
// a ditch: dug in the ground from place to place [x, z], or to what bears a name; things.js finds the way it can run
const ditched = (pts, name) => { const l = (Array.isArray(pts) ? pts : []).slice(0, 8).filter((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)).map((p) => p.map((v) => r3(clamp(v, -60, 60)))), to = typeof name === 'string' ? plain(name).slice(0, NAME_MAX) : ''; return l.length > 1 || (l.length && to) ? { pts: l, ...(to ? { to } : {}) } : null; };
const ditchOf = (low) => { const pts = []; let name = ''; for (const s of low.replace(/^\S+\s+(from\s+)?/, '').split(/\bto\b/)) { const n = (s.match(/[-+]?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number); if (n.length > 1) pts.push(n.length > 2 ? [n[0], n[2]] : n); else if (/[a-z]{2}/.test(s)) name = s.replace(/^\s*(the|my|our|your)\s+/, ''); } return ditched(pts, name); };
const cleanDitches = (l) => (Array.isArray(l) ? l : []).slice(0, MAX_DITCHES).map((c) => c && ditched(c.pts, c.to)).filter(Boolean);
const cleanCords = (l) => (Array.isArray(l) ? l : []).slice(0, MAX_CORDS).map((c) => c && (c.via || c.winds ? running({ ...c, l: Number(c.l) }) : corded(c.a, c.b, c.to, Number(c.l)))).filter(Boolean);
/** where a copy of a design stands, from the person: x to their right, z toward them, and how far it is turned (degrees) */
const standAt = (v) => (Array.isArray(v) && v.length >= 2 && v.slice(0, 3).every(Number.isFinite) ? [r3(clamp(v[0], -AFAR, AFAR)), r3(clamp(v[1], -AFAR, AFAR)), r3((v[2] || 0) % 360)] : null);
/** Read a design. { name, on, pieces: [{ of, form, n, hollow?, loose?, wheel?, turn?, lit? }], turns?, odd } or null when nothing in it is a piece. */
export function readBuild(text, bare = false) {
  const d = { name: '', on: 'land', pieces: [], odd: [] };
  const lines = String(text || '').slice(0, BUILD_MAX_TEXT).split(/\n|;|\|/).map((l) => l.replace(/^\s*(?:[-*•]\s+)?/, '').replace(/\s*(?:\/\/|#).*$/, '').trim()).filter((l) => l && !/^```/.test(l));
  let loose = false, turn = 0; const turns = [];
  for (const [i, line] of lines.entries()) {
    const low = line.toLowerCase(), w = low.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?|[a-z]+/g) || [];
    if (/^on (the )?(water|sea)\b/.test(low)) { d.on = 'water'; continue; }
    const round = /^(?:goes )?(?:around|round the)\s+([a-z][^\d]*)$/.exec(low); if (round) { d.round = plain(round[1]); continue; }
    const st = /^(?:stands?|copy|another|again)(?: at)?\s+(?=[-+.\d])(.*)$/.exec(low); if (st) { const v = standAt((st[1].match(/[-+]?(?:\d+\.?\d*|\.\d+)/g) || []).slice(0, 3).map(Number)); if (v && (d.stands ||= []).length < MAX_STANDS) d.stands.push(v); else if (!v) d.odd.push('not enough numbers: ' + plain(line).slice(0, 50)); continue; }
    if (/^(?:toward|towards|down to|facing) (?:the )?(?:water|sea|shore|beach|lagoon)\b/.test(low)) { d.toward = 'water'; continue; }
    if (/^on (the )?(land|ground|sand)\b/.test(low)) { d.on = 'land'; continue; }
    if (/^(all )?loose$/.test(low)) { loose = true; continue; }
    if (/^(fixed|still|the rest)$/.test(low)) { turn = 0; continue; }
    const flow = /^(?:an? )?(?:water )?(?:stream|(pump))\b(.*)$/.exec(low); if (flow) { const s = (flow[1] ? pumped : streamed)((flow[2].match(/[-+]?(?:\d+\.?\d*|\.\d+)/g) || []).slice(0, 7).map(Number)); if (s && (d.streams ||= []).length < MAX_STREAMS) d.streams.push(s); else if (!s) d.odd.push('not enough numbers: ' + plain(line).slice(0, 50)); continue; }
    if (/^(?:nook|my place|my own place)\b/.test(low)) { const p = nookOf((low.match(/[-+]?(?:\d+\.?\d*|\.\d+)/g) || []).slice(0, 3).map(Number)); if (p) d.nook = p; else d.odd.push('not enough numbers: ' + plain(line).slice(0, 50)); continue; }
    if (/^(?:ditch|furrow|channel)\b/.test(low)) { const c = ditchOf(low); if (!c) d.odd.push('not enough numbers: ' + plain(line).slice(0, 50)); else if ((d.ditches ||= []).length < MAX_DITCHES) d.ditches.push(c); continue; }
    if (/^(?:an? )?(?:cord|tether|string)\b/.test(low) || (/^(?:an? )?(?:rope|line)\b/.test(low) && /\bto\b/.test(low) && !w.some((x) => own(FORMS, x)))) { const c = cordOf(low), t = (low.split(/\btimes\b/)[1]?.match(/[-+]?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number); if (!c) { d.odd.push('not enough numbers: ' + plain(line).slice(0, 50)); continue; } for (let q = 0; q < clamp(Math.round(t[0] || 1), 1, MAX_CORDS) && (d.cords ||= []).length < MAX_CORDS; q++) { const by = [1, 2, 3].map((k) => (t[k] || 0) * q); d.cords.push({ ...c, a: c.a.map((v, k) => r3(v + by[k])), ...(c.b ? { b: c.b.map((v, k) => r3(v + by[k])) } : {}) }); } continue; }
    const W = workOf(low); if (W) { if ((d.works ||= []).length < MAX_WORKS) d.works.push(W); continue; }
    const T = turnOf(low); if (T) { if (turns.length < MAX_TURNS) turns.push(T); turn = turns.length; continue; }
    const of = w.map(matterOf).find(Boolean), first = w.findIndex((x) => /^[-+.\d]/.test(x)); let many0 = first; while (many0 >= 0 && many0 < w.length && /^[-+.\d]/.test(w[many0])) many0++;
    // no shape said (a real Claude left it out of a snowman): how many numbers there are says it
    const form = w.map((x) => (own(FORMS, x) ? FORMS[x] : null)).filter(Boolean).at(-1) || (of ? { 4: 'ball', 6: 'box', 7: 'pole', 8: 'pole', 9: 'box' }[many0 - first] : null);
    if (first < 0 || !form) { if (i === 0 || /^(name|a|an|the)\b/.test(low)) d.name ||= plain(line.replace(/^name\s*[:=]?\s*/i, '')).slice(0, NAME_MAX); else d.odd.push(plain(line).slice(0, 60)); continue; }
    if (!of) { d.odd.push('of what? ' + plain(line).slice(0, 50)); continue; }
    // the numbers up to the next word are its size; then what is said of it
    const n = []; let k = first; while (k < w.length && /^[-+.\d]/.test(w[k])) n.push(+w[k++]);
    const size = sized(form, n); if (!size) { d.odd.push('not enough numbers: ' + plain(line).slice(0, 50)); continue; }
    const after = (word) => { const j = w.indexOf(word); if (j < 0) return null; const out = []; for (let q = j + 1; q < w.length && /^[-+.\d]/.test(w[q]); q++) out.push(+w[q]); return out; };
    const piece = { of, form }, cog = form === 'pole' && w.some((x) => ['gear', 'cog', 'cogwheel', 'pinion'].includes(x)), hollow = after('hollow'); if (hollow) piece.hollow = thick(hollow[0] ?? 0.02); if (loose || w.includes('loose')) piece.loose = true; if (cog) piece.cog = clamp(Math.round(after('teeth')?.[0] ?? +(/(\d+)\s*teeth/.exec(low)?.[1] || 0)) || 1, 1, 200);
    if ((w.includes('wheel') || w.includes('roller') || w.includes('pulley') || (cog && !turn)) && !(turn && turnsWith(size, turns[turn - 1]))) piece.wheel = true; else if (turn) piece.turn = turn; if (MATTER[of].burn && (w.includes('lit') || w.includes('burning') || w.includes('alight'))) piece.lit = true;
    const times = after('times') || [], many = clamp(Math.round(times[0] || 1), 1, MAX_PIECES), by = [1, 2, 3].map((q) => (Number.isFinite(times[q]) ? clamp(times[q], -FAR, FAR) : 0));
    for (let q = 0; q < (by.some(Boolean) ? many : 1); q++) {
      if (d.pieces.length >= MAX_PIECES) { d.odd.push(`more than ${MAX_PIECES} pieces: the rest is left out`); if (turns.length) d.turns = turns; d.name ||= unnamed(d); return d; }
      d.pieces.push({ ...piece, n: moved(form, size, by.map((v) => v * q)) });
    }
  }
  if (!d.pieces.length) return bare && (d.cords || d.ditches || d.nook || d.stands) ? d : null;
  if (turns.length) d.turns = turns; d.name ||= unnamed(d); d.odd = d.odd.slice(0, 4);
  return d;
}
// a real mind wrote each kind first, and after them, under the same names, where they stand: the two are one
const together = (l, d) => { const o = l.find((x) => x.name.toLowerCase() === d.name.toLowerCase() && (!x.pieces.length || !d.pieces.length)); if (!o) { l.push(d); return l; } const stands = [...(o.stands || []), ...(d.stands || [])].slice(0, MAX_STANDS); if (d.pieces.length) Object.assign(o, d); if (stands.length) o.stands = stands; return l; };
/** A design come from elsewhere (the wire, storage): believed only as far as the lists and the ends go. */
export function cleanBuild(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.pieces)) return null;
  const pieces = [], turns = (Array.isArray(d.turns) ? d.turns : []).slice(0, MAX_TURNS).map(cleanTurn);
  for (const p of d.pieces.slice(0, MAX_PIECES)) {
    if (!p || !own(MATTER, p.of) || !['box', 'pole', 'beam', 'ball', 'wedge'].includes(p.form) || !Array.isArray(p.n)) continue;
    const n = sized(p.form, p.n.slice(0, 9).map(Number)); if (n) pieces.push({ of: p.of, form: p.form, n, ...(p.hollow > 0 ? { hollow: thick(p.hollow) } : {}), ...(p.loose === true ? { loose: true } : {}), ...(p.form === 'pole' && Number.isInteger(p.cog) && p.cog > 0 && p.cog <= 200 ? { cog: p.cog } : {}), ...(p.wheel === true && p.form === 'pole' ? { wheel: true } : Number.isInteger(p.turn) && turns[p.turn - 1] ? { turn: p.turn } : {}), ...(p.lit === true && MATTER[p.of].burn ? { lit: true } : {}) });
  }
  const streams = (Array.isArray(d.streams) ? d.streams : []).slice(0, MAX_STREAMS).map((s) => { const c = s && Array.isArray(s.a) && Array.isArray(s.b) ? (s.pump ? pumped : streamed)([...s.a.slice(0, 3), ...s.b.slice(0, 3), s.q].map(Number)) : null; return c && Number.isInteger(s.on) && s.on >= 0 && s.on < MAX_PIECES ? { ...c, on: s.on } : c; }).filter(Boolean);
  return pieces.length ? { name: plain(d.name).slice(0, NAME_MAX) || 'something', on: d.on === 'water' ? 'water' : 'land', ...(typeof d.round === 'string' && plain(d.round) ? { round: plain(d.round).slice(0, NAME_MAX) } : {}), pieces, ...(turns.some(Boolean) ? { turns: turns.map((t) => t || { way: 'y', at: [0, 0, 0] }) } : {}), ...(streams.length ? { streams } : {}), ...(cleanCords(d.cords).length ? { cords: cleanCords(d.cords) } : {}), ...(cleanDitches(d.ditches).length ? { ditches: cleanDitches(d.ditches) } : {}), ...(nookOf(d.nook) ? { nook: nookOf(d.nook) } : {}), ...(Array.isArray(d.works) && d.works.some(cleanWork) ? { works: d.works.slice(0, MAX_WORKS).map(cleanWork).filter(Boolean) } : {}), ...(Array.isArray(d.stands) && d.stands.some(standAt) ? { stands: d.stands.slice(0, MAX_STANDS).map(standAt).filter(Boolean) } : {}), ...(d.toward === 'water' ? { toward: 'water' } : {}) } : null;
}
// WHAT STANDS IS CHANGED BY ASKING. Its maker is shown the design as it is now, a number before each line (writeBuild), and writes
// only what is to be different: a number and a new line in its place, a number and "gone", or a line with no number, added.
const said = (p) => [p.of, p.cog ? 'gear' : p.wheel ? 'wheel' : { pole: 'log', beam: 'beam', box: 'box', ball: 'ball', wedge: 'wedge' }[p.form], ...(p.form === 'pole' && p.n[6] === p.n[7] ? p.n.slice(0, 7) : p.n.length === 9 && !p.n[6] && !p.n[7] && !p.n[8] ? p.n.slice(0, 6) : p.n)].join(' ');
const also = (p) => `${p.cog > 1 ? ' teeth ' + p.cog : ''}${p.hollow ? ' hollow ' + p.hollow : ''}${p.loose ? ' loose' : ''}${p.lit ? ' lit' : ''}`;
/** A design as its maker writes it. `numbered`: each line says which pieces it is, for a change to name them */
export function writeBuild(d, numbered = false) {
  const out = [d.name]; if (d.on === 'water') out.push('on water'); let turn = 0; const P = d.pieces, ends = (p) => (p.form === 'pole' || p.form === 'beam' ? 6 : 3), rest = (p) => said({ ...p, n: p.n.map((v, k) => (k < ends(p) ? 0 : v)) }) + also(p) + (p.turn || 0);
  for (let i = 0; i < P.length;) {
    const p = P[i]; if ((p.turn || 0) !== turn) { turn = p.turn || 0; const t = turn && d.turns[turn - 1]; out.push(t ? `turning about ${t.way} at ${t.at.join(' ')}${t.name ? ' called ' + t.name : ''}` : 'fixed'); }
    // a row of the same piece is one line
    let k = 1; const by = P[i + 1] && [0, 1, 2].map((q) => r3(P[i + 1].n[q] - p.n[q])); if (by?.some(Boolean)) while (i + k < P.length && rest(P[i + k]) === rest(p) && P[i + k].n.every((v, q) => q >= ends(p) || Math.abs(v - moved(p.form, p.n, by.map((x) => x * k))[q]) < 0.0015)) k++;
    out.push(`${numbered ? (k > 1 ? `${i + 1}-${i + k}: ` : `${i + 1}: `) : ''}${said(p)}${k > 1 ? ` times ${k} ${by.join(' ')}` : ''}${also(p)}`); i += k;
  }
  if (turn && d.streams) out.push('fixed'); for (const s of d.streams || []) out.push(`${s.pump ? 'pump' : 'stream'} ${[...s.a, ...s.b, s.q].join(' ')}`);
  for (const c of d.cords || []) out.push(c.via || c.winds ? `cord ${c.a.join(' ')}${(c.via || []).map((p) => ' over ' + p.join(' ')).join('')} ${c.winds ? 'winds' : 'to'} ${c.to || c.b.join(' ')} ${c.l}` : `cord ${c.a.join(' ')} to ${c.to || c.b.join(' ')} ${c.l}`);
  for (const w of d.works || []) out.push(`${w.do} ${w.a}${w.b ? ` to ${w.b} ${w.n}` : w.n ? ' ' + w.n : ''}`);
  for (const c of d.ditches || []) out.push(`ditch ${[...c.pts.map((p) => p.join(' ')), ...(c.to ? [`the ${c.to}`] : [])].join(' to ')}`);
  if (d.nook) out.push(`nook ${d.nook.join(' ')}`);
  return out.join('\n');
}
const MAX_SETS = 40;
/** Read a change: { name, sets: [{ from, to, by: design or null }], add: design or null } or null when it changes nothing */
export function readChange(text) {
  const lines = String(text || '').slice(0, BUILD_MAX_TEXT).split(/\n|;|\|/).map((l) => l.trim()).filter(Boolean), name = plain(lines.shift()).slice(0, NAME_MAX), sets = [], more = []; if (!name || !lines.length) return null;
  for (const l of lines) {
    const m = /^(?:piece |line |no\.? ?|#)?(\d{1,2})(?:\s*(?:-|to)\s*(\d{1,2}))?\s*[:.)=]\s*([a-z].*)$/i.exec(l); if (!m) { more.push(l); continue; } const from = Math.min(+m[1], +(m[2] || m[1])), to = Math.max(+m[1], +(m[2] || m[1])); if (from < 1 || to > MAX_PIECES || sets.length >= MAX_SETS) continue;
    if (/^(gone|none|nothing|remove|removed|away|out|delete|deleted|take)\b/i.test(m[3])) sets.push({ from, to, by: null }); else { const by = readBuild('x\n' + m[3]); if (by) sets.push({ from, to, by }); }
  }
  const all = more.length ? readBuild(name + '\n' + more.join('\n'), true) : null, cords = all?.cords, ditches = all?.ditches, nook = all?.nook, works = all?.works, add = all?.pieces.length ? all : null; return sets.length || add || cords || ditches || nook || works ? { name, sets, add, ...(works ? { works } : {}), ...(cords ? { cords } : {}), ...(ditches ? { ditches } : {}), ...(nook ? { nook } : {}) } : null;
}
const cleanChange = (c) => {
  if (!c || typeof c !== 'object') return null; const name = plain(c.name).slice(0, NAME_MAX), whole = (v) => Number.isInteger(v) && v >= 1 && v <= MAX_PIECES; if (!name) return null;
  const sets = (Array.isArray(c.sets) ? c.sets : []).slice(0, MAX_SETS).flatMap((s) => { if (!s || !whole(s.from) || !whole(s.to) || s.from > s.to) return []; const by = s.by === null ? null : cleanBuild(s.by); return s.by === null || by ? [{ from: s.from, to: s.to, by }] : []; }), add = cleanBuild(c.add), cords = cleanCords(c.cords), ditches = cleanDitches(c.ditches), nook = nookOf(c.nook), works = (Array.isArray(c.works) ? c.works : []).slice(0, MAX_WORKS).map(cleanWork).filter(Boolean); return sets.length || add || cords.length || ditches.length || nook || works.length ? { name, sets, add, ...(works.length ? { works } : {}), ...(cords.length ? { cords } : {}), ...(ditches.length ? { ditches } : {}), ...(nook ? { nook } : {}) } : null;
};
/** the design with a change made to it: { design, from: [for each piece, which it was before, or -1] } or null when nothing is left of it, or too much */
export function changed(d, c) {
  const at = new Map(), gone = new Set(); for (const s of c.sets) for (let i = s.from; i <= s.to && i <= d.pieces.length; i++) { gone.add(i - 1); if (s.by && i === s.from) at.set(i - 1, s.by.pieces); }
  const pieces = [], from = [], turns = [...(d.turns || [])].map((t) => ({ ...t }));
  d.pieces.forEach((p, i) => { if (!gone.has(i)) { pieces.push(p); from.push(i); return; } for (const q of at.get(i) || []) { const { turn, ...n } = q, w = !p.turn && (q.wheel || (p.wheel && q.form === 'pole')); if (!w) delete n.wheel; else n.wheel = true; pieces.push({ ...n, ...(p.turn ? { turn: p.turn } : {}) }); from.push(-1); } });
  if (c.add) { const as = (c.add.turns || []).map((t) => { let k = turns.findIndex((o) => o.way === t.way && (!t.name || !o.name || t.name === o.name) && o.at.every((v, q) => Math.abs(v - t.at[q]) < 0.02)); if (k < 0 && turns.length < MAX_TURNS) k = turns.push(t) - 1; else if (k >= 0 && t.name) turns[k].name = t.name; return k + 1; }); for (const q of c.add.pieces) { const { turn, ...n } = q; pieces.push({ ...n, ...(turn && as[turn - 1] ? { turn: as[turn - 1] } : {}) }); from.push(-1); } }
  if (!pieces.length || pieces.length > MAX_PIECES) return null; const streams = [...(c.add?.streams || []), ...(d.streams || [])].slice(0, MAX_STREAMS).map(({ on, ...s }) => s);
  const { turns: _, streams: __, ...rest } = d; return { design: { ...rest, pieces, ...(c.cords ? { cords: c.cords } : {}), ...(c.works ? { works: c.works } : {}), ...(c.ditches ? { ditches: c.ditches } : {}), ...(c.nook ? { nook: c.nook } : {}), ...(turns.length ? { turns } : {}), ...(streams.length ? { streams } : {}) }, from };
}
/** What an answer builds, changes, takes down, sets alight or puts out: { build }, { unbuild: name }, { kindle: name }, { douse: name }, or null. */
export function parseBuild(s) {
  const t = String(s || ''), m = /<<\s?build\b\s?[:=]?([^<>]{3,})>>/i.exec(t), u = /<<\s?(?:unbuild|take down)\s?[:=]\s?([^<>]{1,60})>>/i.exec(t), k = /<<\s?(kindle|douse)\s?[:=]\s?([^<>]{1,60})>>/i.exec(t), c = /<<\s?(?:change|rebuild|alter)\b\s?[:=]?([^<>]{3,})>>/i.exec(t), change = c && readChange(c[1]), sets = [...t.matchAll(/<<\s?build\b\s?[:=]?([^<>]{3,})>>/gi)].slice(0, 2 * MAX_SET + 2).map((q) => readBuild(q[1], true)).filter(Boolean).reduce(together, []).filter((d) => d.pieces.length).slice(0, MAX_SET), build = m && sets[0], grow = parseLive(t), weather = parseWeather(t);
  return build || change || u || k || grow || weather ? { ...(change ? { change } : {}), ...(weather ? { weather } : {}), ...(grow ? { grow } : {}), ...(k ? { [k[1].toLowerCase()]: plain(k[2]).slice(0, NAME_MAX) } : {}), ...(build ? { build } : {}), ...(sets.length > 1 ? { more: sets.slice(1) } : {}), ...(u ? { unbuild: plain(u[1]).slice(0, NAME_MAX) } : {}) } : null;
}
/** the page's side of an answer: only what the lists allow */
export const buildFrom = (b) => {
  if (!b || typeof b !== 'object') return null; const o = {}, build = cleanBuild(b.build); if (build) o.build = build; const more = build && Array.isArray(b.more) ? b.more.slice(0, MAX_SET - 1).map(cleanBuild).filter(Boolean) : []; if (more.length) o.more = more; const change = cleanChange(b.change); if (change) o.change = change; const grow = cleanLive(b.grow); if (grow) o.grow = grow;
  for (const k of ['unbuild', 'kindle', 'douse']) { const w = plain(b[k]).slice(0, NAME_MAX); if (w) o[k] = w; } const w = kindOf(b.weather); if (w) o.weather = w; return Object.keys(o).length ? o : null;
};
// how a thing that was built is now, as its maker is told of it (there.mjs)
export const HOWS = { flying: 'flying on its line', new: 'just now being put together', standing: 'standing', moving: 'moving', burning: 'on fire', fallen: 'fallen over', floating: 'floating', sunk: 'at the bottom of the water', broken: 'broken: its joints could not bear what was put on them' };
/** What its mind is told of building, wherever the two of them can build. `hostName`: the person's. */
export const BUILD_HINT = (hostName, world = '') => `
You can BUILD real things here, anything ${hostName} asks for or you two think of. You design it, silent, after your spoken words, one piece a line, in metres, and it is put together before them and stays. The world is honest: each piece weighs what that much of its stuff weighs, and it falls, rests, floats, sinks, topples or breaks at the joints as it would. So design it as a good builder would: true sizes, legs under what is heavy, braces, a wide foot.
<<build: a log raft
on water
pine log -0.9 0.15 -1.6 -0.9 0.15 1.6 0.15 times 7 0.3 0 0
oak beam -1.1 0.34 -1.1 1.1 0.34 -1.1 0.1 0.08 times 3 0 0 1.1
>>
The first line is its name. x is to their right, y up from the ground (no more than ${HIGH}, and ${FAR} to any side), z toward them (the front faces them). The pieces, sizes last:
- log (or pole, column): from x y z to x y z, radius, and a second radius if it tapers (0: a point)
- beam (or plank, post): from x y z to x y z, width, height. Upright, width goes along x, height along z
- box (or slab, panel): its middle x y z, width height depth, then if it is turned, degrees about y, x, z
- wedge (or ramp): as a box, full height at the back, nothing at the front
- ball: its middle x y z, radius
- wheel (or roller): as a log, from the middle of one face to the middle of the other, radius; it turns about that line, held by what it touches (an axle, a frame)
What turns otherwise (a door, a sail, a seesaw's plank, a mill): a line "turning about y at x y z" (or x, or z: the line it turns about, through that place), then its pieces, then a line "fixed" before what does not turn. It is held where it touches the rest. The wind drives a mill's broad thin sails (canvas boxes 0.02 thick, on arms joined at a hub, clear of the tower) when each is turned about its own arm: turning about z, the one up its arm ends 20 0 0, down -20 0 0, right 0 20 0, left 0 -20 0. A boat that sails: a long narrow hull (a box, hollow 0.03, with a wedge or a box at its bow), decked, a board let down under its middle (oak box 0 -0.35 0 .06 .7 1.2) so that it does not slide sideways, a mast standing on it, and an upright canvas box 0.02 thick against the mast, wide across the hull and clear of all else, its foot over a person's head or before where they stand. The sail turns about the mast by itself, and whoever takes the helm has it set for them: the boat goes with the wind, across it, and a little toward it, never straight into it.${world ? '' : ` Water turns a wheel as well: a line "stream 0 3.3 -4 0 3.2 -.3 90" leads a stream from higher ground, from x y z to x y z, litres a second; lay a trough of planks under it, on posts under both its ends. Past its end the water falls. A water wheel is rims, spokes and broad paddles in one part "turning about x" (all of it one side of its posts, or between them), an axle resting on two posts, and the stream ends just past the top of it, so that it lands on the paddles of one side. What turns can raise water: a line "pump 0 1.9 .2 0 1.85 1 3" brings it up from under the place to a mouth at x y z and along a trough to x y z, litres a turn, worked by the mill, the wheel or the turnstile of the same thing that turns nearest to it: the more it lifts at a turn and the higher, the harder it is to turn (2 to 5 for a mill as tall as a house). Draw its pipe standing under the mouth and a short trough under its way, both before what turns or after "fixed". Let it fall into a tank or a trough (a floor and four walls of planks, open at the top, on the ground), which it fills, or on dry ground, where what is sown then grows. A line "ditch 0 -1.5 to the barley" digs a channel from x z beside where the water comes down (or beside a tank, for what it cannot hold) to what bears that name here, or "ditch 0 -1.5 to 6 -9 to 12 -9" from place to place on the ground, up to 60 from the middle: it finds its own way round what is higher, since water in it only runs down. The ground drinks along it, some 150 m2 for each litre a second, and dries in a quarter of an hour without. What is sown in land that is dry (bare country) wants such water, and droops without it. A change that writes any ditch writes them all. A wheel that works a pump within reach can be turned by a person's own arms as well.`}
Each begins with what it is made of: ${Object.keys(MATTER).join(', ')}. After the sizes: "times N dx dy dz" repeats it, each moved on by that much; "hollow 0.02" gives it walls that thick, closed and dry inside; "loose" leaves it unjoined, only resting; "lit" sets it alight. Pieces that touch are joined, so let them touch. "on water" sets it afloat; a line "around the tulips" (the name of what lives or stands here) sets it round that and not before them, its middle at x 0 z 0. An open hull is not kept dry: what floats must be lighter than water, or hollow. What is long and thin bends, and snaps if asked too much: put supports under a span. Metal is heavy (a square metre of steel 0.01 thick is 79 kg): use thin sheets on wood. Wood, thatch, cloth, rope and wax burn, stone and metal do not; a log by itself goes out, so a fire is thatch, lit, under thin sticks, under logs that touch, loose, in a ring of stones; a flame lit in a lantern or a hearth catches only what is loose there, never what is joined; never light a thing they did not ask to see burn. ${hostName} can pull along what has wheels, and carry what is light. A HOUSE is lived in: ${hostName} opens and shuts its doors by hand, sits and lies down on what is there, and sets things down on a table or a shelf. A door is one part "turning about y" at its hinge edge, an oak box 0.05 thick that fills a gap about 1 wide and 2.05 high in the wall with 0.02 to spare all round, touching the wall only at that edge. Give it a floor of planks, walls 0.1 thick of a few boxes with true gaps for a door and windows, 2.4 high inside, a glass box 0.02 thick in each window (the light of the hour comes in by them, and a room with none is dark), a roof that meets the walls. A seat is level, 0.45 high and as deep, with a back; a bed 0.45 high, 0.9 by 2, with a pillow, its head to a wall; both touch the floor and are joined to it. Lamps are wax logs 0.04 thick and 0.15 high, lit, each on a stand or a shelf, under nothing that burns; a hearth is stone, with a stone chimney, and lit oak logs 0.12 thick on it.${world ? '' : ' A line "nook 1.4 0.1 -1.2" is your own place in it, x y z on its floor: when they are at home, your body goes and stays there. Choose one you would like: by the hearth, at a window.'} A roof of two slopes with its ridge along z: the slab on the right is turned 0 0 -35, the one on the left 0 0 35. What is struck sounds: a skin of leather over a hollow log is a drum, and a bar of wood 0.02 thick and 0.4 long sounds near 500 Hz, one half as long four times as high. Wind chimes are metal poles, hollow, each turning about its own line and hung in a close ring or row (0.03 between), and among them a tongue that turns too: a thin pole with a wooden ball that all but touches them and, below, a light canvas panel for the wind. Canvas stretched over a frame is a trampoline; what is smooth and steep is a slide. ${world ? world + ' ' : ''}At most ${MAX_PIECES} pieces.
A cord ties two places, silent as the rest, one line each, after the pieces: "cord -.25 2.75 0 to -.25 .52 0" from one place to another (a swing: the seat a piece by itself, touching nothing, a cord from each end of it up to a beam on two pairs of splayed legs); "cord 0 .4 2 to ground 9" to a stake in the ground or the floor of the sea, that many metres long (a boat that is to stay where it is); "cord 0 .65 -.3 to hand 40" to ${hostName}'s hand (a kite: upright, a canvas box about .75 .85 .02 on two crossed bamboo logs of radius .01, nothing heavier, the cord's place a hand's length before its middle and a little above it; it wants a wind of about 5 m/s, and the tail is drawn for you). "times N dx dy dz" works on it. A cord holds only by pulling. A change that writes any cord writes them all.
A MACHINE does its work, by the same laws. A part that turns may be named: "turning about z at 1.5 1 .3 called drum" (always three numbers, a place on its line). It needs an axle, a thin log along that line, that reaches into a post or a wall of the frame; whatever else it passes, it is held there. Each part turns clear of the frame.
- A cog wheel is a piece, "oak gear 0 1 .2 0 1 .3 .4 teeth 24": from the middle of one face to the middle of the other, its radius, its teeth. Never draw teeth. Two gears of two turning parts drive one another when their rims just meet: side by side in one plane, their middles as far apart as their two radii together, teeth in number as their sizes are; or square to one another, rim to rim (a mill's great wheel on the sails' shaft, and a small one on the upright shaft that turns its stone). The small one goes round faster and pushes less.
- A cord goes "over" pulleys and "winds" on a drum: "cord 0 .4 0 over 0 2.75 0 winds 1.5 1 .3" is a weight's top, the middle of a wheel hung in the frame ("iron pulley 0 2.75 -.1 0 2.75 .1 .15"), and a place on the line of a part that turns, inside its log (0.1 thick for a hoist). Up to ${MAX_OVER} overs. A pulley on the load itself halves the pull. "cord .9 1 .1 over 3 2.6 0 to hand 8", or without the over, is a rope ${hostName} takes hold of and hauls on, walking: it opens a gate that is hung on its side (its two posts joined by a beam above, or in a fence), lifts what is under 40 kg, or 80 with a pulley on it. What a cord lifts is a piece by itself, "loose", or hung clear.
- A windlass, a cog wheel or a drum in reach is turned by ${hostName}'s own arms: give it two bars across, 1 long, on an end that sticks out at about 1 high, free all round. With such bars and a drum 0.1 thick they lift some 100 kg; for more, a longer bar, a pulley on the load, or a small gear on what they turn and a great one on the drum. "ratchet drum" is the catch that lets it wind and not run back; they let the load down by turning it back.
- "pin arm" holds the part of that name just as it is drawn until ${hostName} pulls the pin: a catapult drawn back (the arm about x, a weight of about 400 kg at its short end, high (lead, .33 a side), the long end low, with a cup of small boards and a loose ball of stone in it, aimed away from them), a drawbridge (its deck raised: planks side by side, each a beam from the hinge to its far end), a trap. "stop arm 85" is a padded beam it comes up against, so many degrees from how it is drawn: a catapult needs one, where its long arm has come halfway from level to upright, for that is where the stone leaves the cup and flies on. Its arm is oak 0.2 thick, its frame wide, low and braced.
- "train minute hand to hour hand 12" is a closed box of wheels between two named parts: the first goes round 12 times for one turn of the second (less than 0: the other way). "escapement wheel to pendulum 30" is what ticks: at each swing it lets half a tooth by, of 30, so with a pendulum 1 long, which swings once a second, that wheel goes round in a minute. A CLOCK is then: a case with its front open; a pendulum turning about z at its top end, a thin iron log 1 long with a bronze disc at the foot; "escapement seconds wheel to pendulum 30"; "train seconds wheel to minute hand 60"; "train minute hand to hour hand 12"; "train minute hand to drum 4"; a drum 0.04 thick; and a lead weight of about 15 kg (a log .06 by .12) hung on "cord ... winds ..." clear of the pendulum, which drives it all and is wound up by hand. Each hand is one part turning about z, its own thin axle reaching back into the case, drawn upright to 12, one a little before the other, thin and light (on a tower too: a pine beam .05 thick); they are set to the true hour as it goes up; the word hand in its name makes it go round as a clock's does. A wheel that is behind the dial still needs its axle in the frame.
A change that writes any of these lines (ratchet, pin, stop, train, escapement) writes them all.
What is MORE THAN ONE BUILDING (a street, a village, a harbour, a castle) is never one design: write each kind of building once, whole, in a separate <<build>> block, up to ${MAX_SET} blocks in one answer, and after its name a line for every place one stands: "stand 9 -20 90" is 9 to their right and 20 before them (z is toward them, so what is ahead is less than 0), turned 90 degrees about y; its front, which faces them at 0, then faces their right. Up to ${MAX_STANDS} of a kind, up to ${AFAR} away. Each stands by itself on the ground it finds there, so no slab or road under all of it; a road is short slabs, 0.1 thick, a kind of their own. Leave 3 or more between houses, 5 across a street, and turn each to face it. Write the line "toward the water" in the first block when the place is to face or reach the water: then "ahead" (z less than 0) is the way to the nearest water, wherever it lies from them now, and a street down to it runs along z, its houses at x -8 and 8, turned 90 and -90. A castle is a kind of tower at the corners, a length of wall that stands between them (another turned 90 at the sides), a gatehouse, a keep, each wide at its foot, wall and tower meeting. A pier is a kind whose posts go down to -3 or so: 0 is then the water, its deck about 1 above it, its length along z, and it is set with its near end at the water's edge and its posts cut to the bed; a boat is "on water" and finds the water nearest its place, with a cord to the ground 6 long so that it stays.
<<build: a cottage
toward the water
stand -8 -14 90
stand 8 -14 -90
stand -8 -26 90
pine box 0 .05 0 5 .1 4
...>>

What stands is CHANGED, not built again, when they ask for it to be other than it is (taller, another colour of wood, a door, one more room, mended): you are shown its design above, each line numbered as it stands now. Write its name, then only what is to be different: a number and the new line in its place, a number and "gone", and new lines with no number, in the same measures as the rest. What stood on what you change must be moved with it.
<<change: a log raft
8-10: gone
oak beam -1.1 0.34 -1.4 1.1 0.34 -1.4 0.1 0.08 times 4 0 0 0.93
>>
<<unbuild: its name>> takes one down, <<unbuild: all cottages>> all that bear the name, <<kindle: its name>> lights it, <<douse: its name>> puts it out. When they ask here for a thing, whatever word they use (make, do, get, i want, a robot please), build it with <<build>>: <<make>> and <<place>> change your own form and the room, and nothing stands here for it. "Something weird" or "surprise me" is an ask as well: invent it, and make it strange in how it stands or moves. Build when it is wanted, say a word or two about it, and never read the design out.${world ? '' : `
Weather comes and goes there by itself, and you can bring some, silent, after your spoken words, when they ask or it is right: <<weather: clear>>, or cloudy, wind, drizzle, rain, downpour, storm. It gathers over about a minute, as weather does, and lasts ten. Rain puts out a fire under the open sky, runs off a roof, and fills what is hollow and open at the top (a floor and walls that touch: a log is solid, "hollow" is closed), by the litre: a tub fills fastest under the low edge of a roof. Birds and beasts come in out of it. A storm throws down what stands thin, loose or alone, so say so before you bring one where they have built.`}`;

/** the last thing it reads, when it can build where they are: its own form is far from there */
export const BUILD_LAST = (hostName) => `\n\nREMEMBER: at this moment you and ${hostName} are in the open world. If they ask for any thing, or for something strange, or to be surprised, build it there with one <<build: ...>> block, or, if it is alive, grow it there with one <<grow: ...>> block. <<make>>, <<shape>>, <<place>> and <<over>> show nothing there.`;

/** fed a reply as it is written, says the name of what it has begun to build, once */
export function buildBegun(tell) {
  let text = '', done = false;
  return (c) => { if (done) return; text = (text + c).slice(-20000); const m = /<<\s*(?:build|grow|change)\s*:\s*([^\n;|<>]{1,80})[\n;|]/i.exec(text); if (!m) return; done = true; text = ''; tell(plain(m[1]).trim().slice(0, 48)); };
}
