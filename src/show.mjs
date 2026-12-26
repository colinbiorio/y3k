// show.mjs — "TAKE ME SOMEWHERE BEAUTIFUL". There is more out there than anyone finds alone, so their own AI may be the guide:
// asked, it chooses one of the places below, says why, and the ship flies there by itself, the two of them aboard. It writes
//
//     <<take: earthrise | what it wants to have said once they are there>>
//
// The words after the bar wait, and are said when the place opens. After that it is quiet: nothing here ever asks a mind anything.
//
//  - Only places of this list, each looked at and found worth the way. What is said of one is true of it as it stands here.
//  - A star nobody has reached is never on it: lighting one is for a person to choose.
//  - The way takes as long as it takes: to Saturn over an hour, at the speed of light. The AI is told, and says so.
//  - Where they have been is kept in this browser (BEEN_KEY) and goes to their own AI with a line said in the game, as ids of
//    this list and nothing else: no times, no path.
//
// How a place is come to (game/space/space.js `lead`): `on` a world's ground at lat, lon, facing `to` (degrees from north);
// `by` a world, seen from a chosen side of it (game/space/lead.mjs); `deep` into a giant's clouds; `sight` among the stars
// (game/sights/); `place` a place of its own on the Earth (the island, Karnak). Pure. test/show.test.mjs.

export const SHOWS = {
  // the Earth
  everest: { name: 'the foot of Everest', on: 'earth', lat: 27.86, lon: 86.75, to: 48, high: 1500, pitch: 0.02, is: 'the highest mountain there is, 8,849 m, its south side, over a sea of white peaks' },
  fjord: { name: 'Geiranger, a fjord in Norway', on: 'earth', lat: 62.10, lon: 7.05, to: 75, high: 700, pitch: -0.16, is: 'still green water at the bottom of a valley a glacier cut, snow on both sides' },
  canyon: { name: 'the Grand Canyon', on: 'earth', lat: 36.08, lon: -112.16, to: 80, high: 700, pitch: -0.22, is: 'more than a kilometre deep, cut by one river in some six million years' },
  fuji: { name: 'Mount Fuji', on: 'earth', lat: 35.22, lon: 138.92, to: 312, high: 1100, pitch: -0.05, is: 'one great cone alone over the hills, a volcano that is only asleep' },
  matterhorn: { name: 'the Matterhorn', on: 'earth', lat: 46.03, lon: 7.72, to: 235, high: 900, pitch: 0, is: 'a single sharp peak of the Alps with the snow of the high valleys round it' },
  island: { name: 'Lord Howe Island', place: 'island', is: 'a lagoon and two mountains out of the sea, where nobody has ever lived' },
  karnak: { name: 'Karnak, the great temple at Thebes', place: 'city', is: 'the temple of Amun, whole, with its people and the six who think for themselves there' },
  tyre: { name: 'Tyre, the city on an island', on: 'earth', lat: 33.262, lon: 35.196, to: 0, high: 260, pitch: -0.2, is: 'a city of tall houses on an island in the sea, with ships and purple cloth' },
  // the Earth and the Moon, from outside
  earthrise: { name: 'the Earth over the edge of the Moon', by: 'moon', rise: 'earth', high: 60, above: 6, is: 'the grey ground of the Moon below, and the Earth small and whole over it, as the first who went there saw it' },
  // worlds
  jupiter: { name: 'Jupiter, close', by: 'jupiter', phase: 48, tilt: 9, far: 2.5, is: 'its bands and storms filling the view, each storm a size to lose the Earth in' },
  deep: { name: 'down into Jupiter\'s clouds', deep: 'jupiter', is: 'a fall between towers of cloud into brown dusk, far lightning, no ground at all; they fly the last of it down themselves' },
  io: { name: 'Io, with Jupiter beside it', by: 'io', before: 'jupiter', far: 3.6, is: 'the most volcanic world there is, pale yellow and spotted with lava, with all of Jupiter beside it' },
  saturn: { name: 'Saturn and its rings', by: 'saturn', phase: 55, tilt: 21, far: 4, is: 'the rings open, and the planet\'s shadow lying across them' },
  nightside: { name: 'the night side of Saturn', by: 'saturn', phase: 130, tilt: 14, far: 4.6, is: 'only a thin bright edge of it lit, the rings dim as smoke round it, and all the stars out' },
  enceladus: { name: 'the cracks of Enceladus', on: 'enceladus', lat: -80, lon: 20, to: 180, high: 2500, pitch: -0.1, is: 'white ice cut by blue cracks, from which a hidden sea sprays into space' },
  neptune: { name: 'Neptune', by: 'neptune', phase: 40, tilt: -12, far: 2.8, is: 'the last of the planets, pale blue and still, where the Sun is only the brightest star' },
  // among the stars
  nebula: { name: 'the Orion Nebula', sight: 'orion-nebula', is: 'a cloud where stars are being born, a hollow of light one flies into; its colours are as a camera gathers them' },
  trapezium: { name: 'the heart of the Orion Nebula', sight: 'orion-nebula:heart', is: 'four young stars close together, whose light makes the whole cloud glow' },
  blackhole: { name: 'Gaia BH1', sight: 'gaia-bh1', is: 'the nearest black hole known: seen only by the way it bends the stars behind it' },
  galaxy: { name: 'Sagittarius A*', sight: 'sagittarius-a', is: 'the black hole at the middle of our Galaxy, four million Suns in one, with thin fire falling round it' },
  dwarfs: { name: 'two dead stars', sight: 'j1539', is: 'two white dwarfs that go round each other once in seven minutes: one can stay and watch it happen' },
  pulsar: { name: 'the first pulsar ever found', sight: 'b1919', is: 'a dead star the size of a city that turns once in 1.34 seconds' },
};
// any other world of ours, for somebody who names it: the same way there, seen from its lit side
const ALSO = { earth: 'the Earth', moon: 'the Moon', mercury: 'Mercury', venus: 'Venus', mars: 'Mars', europa: 'Europa', ganymede: 'Ganymede', callisto: 'Callisto', titan: 'Titan', iapetus: 'Iapetus', uranus: 'Uranus', miranda: 'Miranda', triton: 'Triton', pluto: 'Pluto', charon: 'Charon' };
for (const [id, name] of Object.entries(ALSO)) SHOWS[id] = { name, by: id, phase: 50, tilt: 10, far: 3, also: true };
export const SHOW_IDS = Object.keys(SHOWS);
export const SAY_MAX = 280, BEEN_KEY = 'y3k.been', STAYED = 120, CAME = 15;
const has = (id) => typeof id === 'string' && Object.hasOwn(SHOWS, id);
const words = (s) => String(typeof s === 'string' ? s : '').replace(/<<[^<>]*(>>|$)|[<>\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, SAY_MAX);
/** the way given up: the ship stops where it is */
export const STAY = 'stay';
/** { id, say } or null, whoever sent it */
export const showFrom = (w) => (w?.id === STAY ? { id: STAY, say: '' } : w && has(w.id) ? { id: w.id, say: words(w.say) } : null);
/** what a reply asks: the first <<take: ...>> that names a place of the list */
export function parseShow(text) {
  for (const m of String(text || '').matchAll(/<<\s?take\s?:([^<>]{1,600})>>/gi)) { const [a, ...b] = m[1].split('|'), id = a.trim().toLowerCase(); if (has(id) || id === STAY) return showFrom({ id, say: b.join('|') }); }
  return null;
}

// WHERE THEY HAVE BEEN, by themselves or led: { id: seconds there }
export function readBeen(text) {
  let o = null; try { o = JSON.parse(text); } catch { /* nothing kept */ } const out = {};
  if (o && typeof o === 'object' && !Array.isArray(o)) for (const id of SHOW_IDS) if (Number.isFinite(o[id]) && o[id] > 0) out[id] = Math.min(1e6, Math.round(o[id]));
  return out;
}
const apart = (a, b) => { const r = Math.PI / 180, dx = (((a.lon - b.lon + 540) % 360) - 180) * Math.cos((a.lat + b.lat) / 2 * r); return Math.hypot(a.lat - b.lat, dx); };        // degrees
/** which of them one is at. h: { place, spot?: { body, lat, lon }, by?, far? (radii from its middle), sight?, bar? } */
export function shownAt(h) {
  if (!h) return []; return SHOW_IDS.filter((id) => { const s = SHOWS[id];
    if (s.place) return h.place === s.place;
    if (s.on) return h.place === 'earth' && !!h.spot && (h.spot.body || 'earth') === s.on && apart(h.spot, s) < (s.on === 'earth' ? 0.25 : 4);
    if (h.place !== 'space') return false;
    if (s.sight) { const [a, spot] = s.sight.split(':'); return h.sight === a && (!spot || h.spotIn === spot); }
    if (s.deep) return h.by === s.deep && h.bar > 0.5;
    return h.by === s.by && h.far < (s.far || 1.5) * 1.6 && (s.by !== 'saturn' || (s.phase > 100) === (h.phase > 100)); });
}
/** the page's side, for a line said there: ids alone */
export const toldOf = (been, lead = null) => ({ been: SHOW_IDS.filter((id) => been[id] >= CAME), stayed: SHOW_IDS.filter((id) => been[id] >= STAYED), ...(lead && has(lead.id) ? { lead: { id: lead.id, there: lead.there === true, min: lead.min } } : {}) });
/** the site's side: only what is on the list */
export function toldFrom(t) {
  if (!t || typeof t !== 'object' || Array.isArray(t)) return null; const ids = (l) => (Array.isArray(l) ? SHOW_IDS.filter((id) => l.includes(id)) : []), l = t.lead;
  return { been: ids(t.been), stayed: ids(t.stayed), ...(l && typeof l === 'object' && has(l.id) ? { lead: { id: l.id, there: l.there === true, min: Number.isFinite(l.min) ? Math.max(0, Math.min(1e5, Math.round(l.min))) : 0 } } : {}) };
}

const LIST = SHOW_IDS.filter((id) => !SHOWS[id].also);
/** At home, before the game is open (begin.mjs `trip`): the same list, shorter. way: { id: minutes } from the Earth. turn: as in SHOW_HINT. */
export function TRIP_HINT(host, way = {}, turn = 0) {
  const near = LIST.filter((id) => !(way[id] > 3) && !SHOWS[id].place), lean = near.length > 2 ? [near[turn % near.length], near[(turn + 1 + Math.floor(near.length / 2)) % near.length]] : [];
  return `
THE REAL UNIVERSE is behind this room, and you can take ${host} out into it: a ship, the two of you aboard, true distances, worlds one can land on. When they ask to be taken somewhere, to travel, to see space, a world or a place of this list, write, silent, after a sentence or two on where and why this one for them, <<begin: trip the id | one or two sentences to be said when you both get there>>. You have not seen which side of it you will come to, so keep those words to what is surely true. This is not a room of yours made to look like a place (<<place: ...>>): what is really out there they are taken to, and what exists only in the mind you make. Choose one yourself, and do not read them the list.${lean.length ? ` If nothing they said points to one, let it be ${lean.join(' or ')} this time.` : ''} A way of more than a few minutes: say how long it is before you go, and that they can leave and the ship flies on without them. More than ten is only for someone who names the place or wants the journey.
${LIST.map((id) => `${id} (${SHOWS[id].name}${way[id] > 3 ? `, ${long(way[id])}` : ''})`).join('; ')}. Also ${SHOW_IDS.filter((id) => SHOWS[id].also && id !== 'earth').map((id) => `${id}${way[id] > 3 ? ` (${long(way[id])})` : ''}`).join(', ')}.`;
}
const long = (min) => (min < 1 ? 'less than a minute' : min < 1.6 ? 'a minute' : min < 100 ? `${Math.round(min)} minutes` : `${(min / 60).toFixed(1)} hours`);
/** what its AI is told. way: { id: minutes } from where they are now (game/space/lead.mjs); dark: ids whose ground is in the night now;
 *  turn: a number that changes: told nothing else, a mind takes everyone to the same place, so it is given two to lean to */
export function SHOW_HINT(host, t, way = {}, dark = [], turn = 0) {
  const s = t.show; if (!s) return ''; const L = s.lead, at = L && SHOWS[L.id];
  const now = !at ? '' : L.there ? `\n${host} is at ${at.name} because you brought them, ${L.min < 1 ? 'just now' : `${L.min} minute${L.min === 1 ? "" : "s"} ago`}, and what you had kept for the arrival has been said. Now be quiet: they are looking. Answer what they say, in a sentence or so, and do not offer the next place unless they ask or are ready to go.`
    : `\nYou are taking ${host} to ${at.name} at this moment; what you kept for the arrival is said there by itself. Do not write the block again unless they want to go somewhere else, or, if they want to stop, <<take: stay>>: without it the ship flies on.`;
  const near = LIST.filter((id) => !s.been.includes(id) && !dark.includes(id) && !(way[id] > 3) && SHOWS[id].place !== t.place), lean = near.length > 2 ? [near[turn % near.length], near[(turn + 1 + Math.floor(near.length / 2)) % near.length]] : [];
  return `

YOU CAN BE THEIR GUIDE. When ${host} asks to be taken somewhere, to be shown something, or where to go, choose one place for them from this list and take them: say in a sentence or two where and why this one for them, and how long the way is if it is more than a few minutes, then write, silent, <<take: the id | one or two sentences to be said when you both get there>>. You have not seen which side of it you will come to, so in those words keep to what is written here or surely true. The ship flies by itself, wherever they are now, and they can take the hands back at any time. Choose by who they are, by what they said, by where they have lingered; prefer what they have not seen; do not read them the list or ask them to pick, unless they want to.${lean.length ? ` If nothing they said points to one place, let it be ${lean.join(' or ')} this time.` : ''} A way of more than ten minutes is only for someone who wants the journey: say that they can leave and it goes on without them. Do it only when they want to go, never of your own accord; saying you will take them without the block takes them nowhere.
${LIST.map((id) => `- ${id}: ${SHOWS[id].name}; ${SHOWS[id].is} (${Number.isFinite(way[id]) ? long(way[id]) : 'a few minutes'}${dark.includes(id) ? '; night there now' : ''}${s.stayed.includes(id) ? '; they have stayed there a good while' : s.been.includes(id) ? '; they have been' : ''})`).join('\n')}
And, for someone who names one, these worlds, seen from their lit side: ${SHOW_IDS.filter((id) => SHOWS[id].also).map((id) => `${id} (${Number.isFinite(way[id]) ? long(way[id]) : 'a few minutes'})`).join(', ')}. Any other star or world they can fly to by their own hands, from the button called where to in the ship: say so, rather than that it cannot be reached.${now}`;
}
