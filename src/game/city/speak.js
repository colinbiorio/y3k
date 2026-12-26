// speak.js — SPEAKING TO A GOD OF THE CITY. A line when one of them is near enough to hear; a small field to say something in;
// her answer under the picture, or in the sky if she is Ashat. She thinks with the visitor's own AI (/api/god, ../../gods.mjs),
// and only when somebody speaks to her, or, once they have spoken before, when they come back or stop fighting.
//
// WHAT SHE KEEPS OF SOMEBODY STAYS ON THEIR DEVICE: the last things said, the short lines she wrote about them, how often they
// came. It goes with an ask and nowhere else, it leaves with the account (../../brain.js), and one press forgets it.
//
// With nothing connected to think on, no words are put in her mouth: what is said then is about her, never by her.
import { canLive, keyFields, noBrain, reloaded, whyLine } from '../../brain.js';
import { GOD_IDS, GOD_SAY_MAX, NOTES_MAX, PAST_MAX, godName } from '../../gods.mjs';
import { when, yearWords } from '../solar/clock.js';
import { HALL, LAKE, PYLON, toWorld } from './plan.js';
import { LETTERS, TOWN, homeOfGod, writes } from '../../word-between.mjs';
import { createPost, handing } from './post.mjs';
import { drawn } from './letter-pictures.js';

const KEY = 'y3k.gods', VISIT = 30 * 60e3, clip = (s, n) => String(s || '').slice(0, n);
const CSS = `
.city-talk { position: absolute; left: 50%; translate: -50% 0; bottom: calc(var(--hint-b, 150px) + 46px); z-index: 4; width: min(86vw, 620px); display: grid; gap: 8px; justify-items: center; text-align: center; pointer-events: none; }
.city-talk > [hidden] { display: none; }
.city-said { margin: 0; padding: 12px 20px 13px; border-radius: 18px; background: rgba(12, 10, 8, 0.5); backdrop-filter: blur(16px) saturate(1.2); -webkit-backdrop-filter: blur(16px) saturate(1.2); color: #fff; font-size: 1.16rem; line-height: 1.42; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8); box-shadow: inset 0 0 0 1px rgba(231, 196, 120, 0.34); }
.city-said b { display: block; margin-bottom: 3px; font-size: 0.74rem; font-weight: 600; letter-spacing: 0.08em; color: #ecce8e; }
.city-said i { color: rgba(255, 246, 226, 0.92); font-size: 0.98rem; }
.city-said.new { animation: city-said 0.7s ease both; } @keyframes city-said { from { opacity: 0; transform: translateY(6px); } }
.city-mine { margin: 0; padding: 4px 12px; border-radius: 12px; background: rgba(12, 10, 8, 0.42); color: rgba(255, 255, 255, 0.86); font-size: 0.84rem; }
.city-ask { pointer-events: auto; display: grid; gap: 8px; width: min(100%, 520px); padding: 12px 14px; border-radius: 18px; background: rgba(16, 13, 10, 0.74); backdrop-filter: blur(20px) saturate(1.3); -webkit-backdrop-filter: blur(20px) saturate(1.3); box-shadow: inset 0 0 0 1px rgba(231, 196, 120, 0.4); color: #f4ecdc; }
.city-ask label { font-size: 0.86rem; color: #f0d79e; }
.city-ask div { display: flex; gap: 8px; }
.city-ask input { flex: 1; min-width: 0; padding: 10px 14px; border: 0; border-radius: 12px; background: rgba(255, 255, 255, 0.12); color: #fff; font: inherit; font-size: 1rem; outline: none; } .city-ask input::placeholder { color: rgba(255, 246, 226, 0.6); } .city-ask input:focus-visible { box-shadow: 0 0 0 2px #e7c478; }
.city-ask button { pointer-events: auto; border: 0; border-radius: 12px; padding: 0 16px; min-height: 40px; background: #e7c478; color: #241a08; font: inherit; font-size: 0.9rem; font-weight: 600; cursor: pointer; } .city-ask button:focus-visible, .city-near:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.city-ask small { font-size: 0.76rem; line-height: 1.4; color: rgba(244, 236, 220, 0.82); } .city-ask small button { min-height: 0; padding: 2px 4px; background: none; color: #f0d79e; font-size: inherit; font-weight: 500; text-decoration: underline; }
.city-ask ul { margin: 0; padding: 0; list-style: none; text-align: left; font-size: 0.84rem; line-height: 1.45; display: grid; gap: 2px; } .city-ask li::before { content: '\\2014\\00a0'; color: #e7c478; }
.city-talk, .city-ask { grid-template-columns: minmax(0, 1fr); } .city-ask, .city-said { box-sizing: border-box; max-width: 100%; } .city-post { display: grid; gap: 6px; max-height: 34vh; overflow-y: auto; text-align: left; font-size: 0.84rem; line-height: 1.4; } .city-post:empty { display: none; } .city-post > div { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 10px; } .city-post svg, .city-said svg { flex: none; width: 34px; height: 26px; } .city-said svg { width: 54px; height: 40px; display: block; margin: 0 auto 4px; } .city-post span { flex: 1; min-width: 0; } .city-post em { flex-basis: 100%; font-style: normal; color: rgba(255, 246, 226, 0.92); } .city-post button { min-height: 34px; padding: 0 12px; font-size: 0.82rem; } .city-post button.quiet { background: none; color: #f0d79e; padding: 0 4px; font-weight: 500; text-decoration: underline; }
.city-near { pointer-events: auto; border: 0; padding: 7px 14px; border-radius: 16px; background: rgba(16, 13, 10, 0.62); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); color: #f4ecdc; font: inherit; font-size: 0.8rem; cursor: pointer; box-shadow: inset 0 0 0 1px rgba(231, 196, 120, 0.4); } .city-near b { color: #f0d79e; font-weight: 600; }
body:has(#game-yard:not([hidden])) .city-talk { visibility: hidden; }
@media (max-width: 560px) { .city-talk { bottom: auto; top: calc(var(--hint-t, 118px) + 66px); max-height: 60vh; width: calc(100vw - var(--hole-l, 16px) - var(--hole-r, 16px) - 12px); } .city-said { font-size: 0.95rem; line-height: 1.34; padding: 8px 13px 9px; } .city-talk:has(.city-said:not([hidden])) { top: var(--hint-t, 118px); } body:has(.city-said:not([hidden])) .game-hint { visibility: hidden; } .city-ask button, .city-near, .city-post button { min-height: 44px; } }
@media (prefers-reduced-motion: reduce) { .city-said.new { animation: none; } }`;

// what is said about them, by nobody, as they are seen to do it. (Not their words: those take a mind.)
const ABOUT = {
  nedjem: { first: 'Nedjem is not hurt · she is larger than she was', more: 'Nedjem is larger again', large: 'you cannot kill her · you can only go on making her larger', paw: 'Nedjem has put out a paw', fire: 'it is warm there · Nedjem has gone to lie down in it' },
  ashat: { first: 'it went through a thousand swallows and touched none of them', round: 'Ashat comes down to look at you' },
  medjat: { caught: 'Medjat has caught it', gave: 'she has given it back', arrow: 'the arrow is not there any more · Medjat writes it down', bell: 'the bell went through what is written on her, as wind goes over water', fire: 'her papyrus took the light, and did not burn', other: 'Medjat held up her hand' },
  geru: { in: 'it went into him as a stone goes into water', ring: 'the ring went into him, and is gone', gave: 'the water gives it back', fire: 'it went out', bell: 'he has answered it, too low to hear · look at the water on his back', bind: 'he did not move · you did', under: 'Geru has closed his eyes, and gone under', carry: 'Geru is taking you over the water', west: 'the west bank · he will wait here for you', home: 'the landing', round: 'once round the sacred lake' },
  seshem: { meet: 'Seshem has come to meet you', lead: (e) => `Seshem is going ${TO[e.place]} · follow him`, there: (e) => `${AT[e.place]} · Seshem has brought you here`, here: 'you are there already', dodge: 'he is not where it landed', ring: 'he is not where it landed · he has gone after the ring', arrow: 'he is not where it landed · he has gone after the arrow', bell: 'Seshem answers the bell', bind: 'he was coming anyway', rings: 'he thinks this is a game' },
  remet: { meet: 'somebody of the city has greeted you · they are all one, and the one is Remet', 'ring caught': 'caught, and thrown back to you · everybody has stopped to look', arrow: 'it was caught, and put down · everybody has stopped to look', fire: 'nobody is burnt · somebody has carried it to the oven', bell: 'everybody has stopped to listen', other: 'nobody is hurt · everybody has stopped to look', ring: 'they have come to stand round you · nobody says anything', gift: 'Remet holds out a loaf' },
};
const TO = { gate: 'to the great gate', hall: 'to the hall of columns', obelisks: 'to the obelisks', lake: 'to the sacred lake', south: 'to the southern gates', khonsu: 'to the temple of Khonsu', garden: 'to the garden', town: 'into the town', landing: 'to the landing', geru: 'to the stair by the river' };
const AT = { gate: 'the great gate', hall: 'the hall of columns', obelisks: 'the obelisks', lake: 'the sacred lake', south: 'the southern gates', khonsu: 'the temple of Khonsu', garden: 'the garden', town: 'the town', landing: 'the landing', geru: 'the stair by the river' };
const DID = {
  nedjem: { sit: 'she sits and looks at you', lie: 'she lies down', wash: 'she washes a paw', yawn: 'she yawns', blink: 'she closes her eyes at you, slowly', 'turn away': 'she turns her back to you', come: 'she comes to sit beside you', go: 'she gets up and goes', grow: 'she is larger than she was', shrink: 'she is the size of a cat again' },
  ashat: { round: 'she comes down around you', rise: 'she goes up, out of reach', scatter: 'she bursts apart, laughing' },
  medjat: { kneel: 'she kneels', write: 'she writes', point: 'she points at the wall', greet: 'she bows her head', offer: 'she holds out her hands', stop: 'she raises her hand', come: 'she comes closer', go: 'she goes back to her walls' },
  geru: { carry: 'he will take you over the water', come: 'he is coming', sink: 'he goes under', rise: 'he comes up', open: 'he opens his mouth, which is how he rests', close: 'he closes his eyes', hum: 'he hums, too low to hear', go: 'he swims away' },
  remet: { greet: 'they lift both hands to you', bring: 'they hold out a loaf to you', fold: 'they fold their arms', stop: 'everybody stops, and looks', gather: 'they come to stand round you', go: 'they go back to their work' },
  seshem: { ...Object.fromEntries(Object.entries(TO).map(([k, v]) => [`lead ${k}`, `he will take you ${v}`])), come: 'he comes to you', sit: 'he sits down by you', lie: 'he lies down', play: 'he wants to play', sing: 'he lifts his head and howls', go: 'he goes off' },
};
const HE = new Set(['geru', 'seshem']), MANY = new Set(['remet', 'argaman', 'sefer', 'libittu', 'zhong', 'ji']), IT = new Set(['umamu', 'mu', 'shu']), many = (id) => MANY.has(id), they = (id) => (many(id) ? 'they' : IT.has(id) ? 'it' : HE.has(id) ? 'he' : 'she'), them = (id) => (many(id) ? 'them' : IT.has(id) ? 'it' : HE.has(id) ? 'him' : 'her'), own = (id) => (many(id) ? 'their' : IT.has(id) ? 'its' : HE.has(id) ? 'his' : 'her');
const LIGHT = { pale: 'early in the afternoon', dusk: 'just after sunset', night: 'at night, under the stars' };

/** Where somebody stands, in the words the gods know (gods.mjs PLACE_IDS). */
export function placeOf(a, y, c) {
  if (y > 16) return 'air'; if (a > HALL.a0 && a < HALL.a1 + 1 && Math.abs(c) < HALL.c + 1) return 'hall'; if (a >= PYLON.a0 && a <= PYLON.a1 && Math.abs(c) < 5) return 'gate';
  if (a < -640) return 'west'; if (a > LAKE.a0 - 8 && a < LAKE.a1 + 8 && c > LAKE.c0 - 8 && c < LAKE.c1 + 8) return 'lake'; if (a < -186) return 'river'; if (a < -158) return 'landing'; if (a < 0 && Math.abs(c) < 16 && a <= -40) return 'way'; if (a < 0 && a > -40 && Math.abs(c) < 40) return 'court'; return 'beyond';
}

const blank = () => ({ visits: 0, last: 0, notes: [], past: [] });
/** What each keeps of this visitor, read from their device: nothing in it is trusted to be whole. */
export function readKept(text) {
  let o = null; try { o = JSON.parse(text || 'null'); } catch { /* it begins again */ } const out = {}, str = (s, n) => (typeof s === 'string' ? s.slice(0, n) : '');
  for (const id of GOD_IDS) { const k = o?.[id] || {}; out[id] = { visits: Math.max(0, Math.min(9999, k.visits | 0)), last: Number.isFinite(k.last) ? k.last : 0, notes: (Array.isArray(k.notes) ? k.notes : []).map((n) => str(n, 160)).filter(Boolean).slice(-NOTES_MAX), past: (Array.isArray(k.past) ? k.past : []).map((p) => ({ you: str(p?.you, GOD_SAY_MAX), her: str(p?.her, 460) })).filter((p) => p.her).slice(-PAST_MAX) }; }
  return out;
}

const wrap = (v) => v - 2 * Math.PI * Math.round(v / (2 * Math.PI)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/** Which way to look, to see who is spoken to past one's own shoulder. The eye goes round the body at `at` (world, [x, y, z]), `d` behind
 *  it and `side` to its right; `to` is what is to be seen, `wide` across, `up` how far over the middle of the picture. Returns { yaw, pitch }: the least turn that will do, from `yaw`. */
export function lookPast({ at, d, side = 0.3, to, wide = 0.3, yaw, own = 0.34, up = 0.03 }) {
  const cam = (y) => { const s = Math.sin(y), c = Math.cos(y); return [at[0] + s * d + c * side, at[2] + c * d - s * side]; }, az = (y, p, q) => wrap(Math.atan2(-(q[0] - p[0]), -(q[2] - p[1])) - y), far = Math.hypot(to[0] - at[0], to[2] - at[2]);
  let best = null; const straight = Math.atan2(-(to[0] - at[0]), -(to[2] - at[2]));
  for (let k = -30; k <= 30; k++) {
    const y = straight + k * 0.045, p = cam(y), seen = az(y, p, to), mine = az(y, p, at), off = Math.hypot(to[0] - p[0], to[2] - p[1]), clear = Math.abs(wrap(seen - mine)) - Math.atan(own / d) - Math.atan(wide / 2 / off), over = Math.max(0, 0.02 - clear) * 30 + Math.max(0, Math.abs(seen) - 0.2) * 12;
    const cost = over + Math.abs(wrap(y - yaw)) * 0.35 + Math.abs(seen) * 0.8; if (!best || cost < best.cost) best = { yaw: y, cost, p, off };
  }
  // the eye goes up as it looks down, and the other way about: a few steps find where the two agree
  let pitch = 0; for (let i = 0; i < 8; i++) pitch += (clamp(Math.atan2(to[1] - at[1] + Math.sin(pitch) * d, best.off) - up, -0.8, 0.62) - pitch) * 0.7;
  return { yaw: best.yaw, pitch, far };
}

export function createTalk({ root, gods, say = () => {}, key = () => 'R', touch = false, focus = () => {}, free = () => {}, storage = null, light = () => 'pale', sky = () => [], beside = () => false, eye = () => null, still = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches, ask = null, came = () => [], now = () => Date.now(), doc = globalThis.document, city = null, post = createPost(storage) } = {}) {
  // `city`: another city's gods, who are spoken of, seen and placed in its own way (../tyre/talk.js talkOf); without it, Karnak's
  const about = city?.about || ABOUT, didOf = city?.did || DID, world = city?.toWorld || toWorld, part = city?.placeOf || placeOf;
  let kept = readKept(read()), busy = null, up = null, upTill = 0, near = null, nearT = 0, clock = 0, quiet = 0, done = {}, foughtAt = -99, handsAt = -99, fought = 0, told = {}, gone = false, nearSaid = '', shownNear = {}, shelf = null, shelfTold = false;
  function read() { try { return storage?.getItem(KEY); } catch { return null; } } const keep = () => { try { storage?.setItem(KEY, JSON.stringify(kept)); } catch { /* private window: she forgets with the page */ } };
  const style = doc.createElement('style'); style.textContent = CSS; doc.head.appendChild(style);
  const el = doc.createElement('div'); el.className = 'city-talk'; el.innerHTML = `<p class="city-mine" hidden></p><p class="city-said" role="status" hidden></p><button type="button" class="city-near" hidden></button>
    <form class="city-ask" hidden autocomplete="off"><label for="city-say"></label><div><input id="city-say" type="text" maxlength="${GOD_SAY_MAX}" enterkeyhint="send" autocomplete="off"><button type="submit">say it</button></div><section class="city-post" aria-label="letters you carry"></section><small></small><ul hidden></ul></form>`;
  root.appendChild(el); const $ = (s) => el.querySelector(s), form = $('form'), input = $('input'), saidEl = $('.city-said'), mine = $('.city-mine'), nearEl = $('.city-near');

  const put = (id, words, { about = '', secs = 6, plain = false, picture = '' } = {}) => { const b = doc.createElement('b'); b.textContent = plain ? 'the game stops here for a moment' : godName(id); saidEl.replaceChildren(b, ...(words ? [doc.createTextNode(words)] : []), ...(about ? [Object.assign(doc.createElement('i'), { textContent: words ? ` ${about}` : about })] : [])); if (picture) saidEl.insertAdjacentHTML('afterbegin', drawn(picture)); saidEl.hidden = false; saidEl.classList.remove('new'); void saidEl.offsetWidth; saidEl.classList.add('new'); up = id; upTill = clock + secs; };
  // she counts another visit when it has been half an hour; how long it had been, in seconds (0: never before)
  const meet = (id) => { const k = kept[id], t = now(), been = k.last ? Math.max(0.1, (t - k.last) / 1000) : 0; if (t - k.last > VISIT) k.visits += 1; k.last = t; keep(); return been; };
  const isOpen = () => !form.hidden;
  // THE EYE TURNS to whoever is spoken to, and up to what Ashat draws; gently, and it is let go the moment somebody looks for themselves
  let turn = null;
  const where = city?.where || ((id) => { const G = gods; if (id === 'nedjem') { const S = G.N.S; return { p: [S.p.x, S.p.y + 0.26 * S.size, S.p.z], wide: 0.4 * S.size, up: S.size < 2 ? 0.07 : 0.03, near: S.size < 2 ? 1.9 : 0 }; } if (id === 'medjat') return { p: [G.M.S.p.x, 2.72 - 1.18 * (G.M.A?.kneel || 0), G.M.S.p.z], wide: 0.9, near: 3.1 }; if (id === 'geru') { const S = G.C.S; return { p: [S.p.x + Math.sin(S.yaw) * 1.9, S.p.y + 0.3, S.p.z + Math.cos(S.yaw) * 1.9], wide: 0.8 }; } if (id === 'seshem') { const S = G.H.S; return { p: [S.p.x + Math.sin(S.yaw) * 0.25, S.p.y + 0.75, S.p.z + Math.cos(S.yaw) * 0.25], wide: 0.5, up: 0.05, near: 2.3 }; } if (id === 'remet') { const p = G.l6?.g.with; if (!p) return null; const S = p.body.S, low = /sell|grind|knead|fan|sit|warm|heat/.test(S.pose); return { p: [S.p.x, S.p.y + (low ? 0.95 : 1.45), S.p.z], wide: 0.6, up: 0.05, near: 2.4 }; } return G.A.drawing ? { p: G.A.drawing.at.toArray(), wide: 4 } : null; });
  const lookTo = (id, secs = 2.4) => { if (!still && eye()) turn = { id, left: secs, had: null, to: null, ask: 0 }; };
  function turning(dt) {
    const E = eye(); if (!turn || !E?.at) return; if (turn.had && (Math.abs(wrap(E.yaw - turn.had[0])) > 0.004 || Math.abs(E.pitch - turn.had[1]) > 0.004)) { turn = null; return; }
    if (turn.id !== 'ashat' && (isOpen() || busy || up)) turn.left = Math.max(turn.left, 0.4); if ((turn.left -= dt) < 0) { turn = null; return; } const w = where(turn.id); if (!w) return;
    // and comes closer to one who is small: the view keeps its own distance (E.d goes back to it), so it is asked again in every frame
    const d = Math.max(0.6, w.near ? Math.min(E.d, w.near) : E.d); if (d < E.d - 0.01) { turn.d = (turn.d ?? E.d) + (d - (turn.d ?? E.d)) * (1 - Math.exp(-2.6 * dt)); E.d = Math.max(0.6, turn.d); }
    if ((turn.ask -= dt) <= 0) { turn.ask = 0.3; const [x, z] = world(w.p[0], w.p[2]); turn.to = lookPast({ at: E.at.toArray(), d, side: 0.3 * Math.min(1, d / 4), to: [x, w.p[1], z], wide: w.wide, up: w.up, yaw: turn.to?.yaw ?? E.yaw }); }
    const k = 1 - Math.exp(-3.2 * dt); E.yaw = wrap(E.yaw + wrap(turn.to.yaw - E.yaw) * k); E.pitch += (turn.to.pitch - E.pitch) * k; turn.had = [E.yaw, E.pitch];
  }
  let to = null;
  function open(id = near?.id) {
    if (!id || gone) return false; to = id; free(); gods.heed(id, 90); if (id !== 'ashat') lookTo(id, 4); nearEl.hidden = true; form.hidden = false; const name = godName(id), can = canLive(); form.querySelector('label').textContent = can ? `say something to ${name}` : name; form.querySelector('div').hidden = !can; input.value = ''; input.placeholder = { nedjem: 'she may answer', ashat: 'she answers in the sky', medjat: 'she is listening', geru: 'he is listening', seshem: 'he is listening · ask him the way', remet: 'they are listening · say anything', ...city?.hint }[id];
    foot(); if (can) input.focus({ preventScroll: true }); else { form.tabIndex = -1; form.focus({ preventScroll: true }); } return true;
  }
  const nameOf = (x) => `${godName(x)}${homeOfGod(x) === homeOfGod(to) ? '' : ` of ${TOWN[homeOfGod(x)]}`}`;
  /** What they carry between the cities, as it stands in the field: what is for whoever is spoken to can be handed over, anything can be opened. */
  function bag() {
    const box = form.querySelector('.city-post'); box.replaceChildren(...post.carried().map((l) => {
      const row = doc.createElement('div'), words = doc.createElement('span'), mineIs = l.to === to; row.innerHTML = drawn(l.from); words.textContent = mineIs ? `${LETTERS[l.from].short}, from ${nameOf(l.from)}` : `${LETTERS[l.from].short}, for ${nameOf(l.to)}`;
      const press = (label, quiet, go) => { const b = Object.assign(doc.createElement('button'), { type: 'button', textContent: label }); if (quiet) b.className = 'quiet'; b.onclick = go; return b; }; row.append(words);
      if (!l.opened) row.append(press('open it', true, () => { post.open(l); bag(); input.focus({ preventScroll: true }); })); if (mineIs && canLive()) row.append(press('hand it over', false, () => { const id = to, t = input.value.replace(/\s+/g, ' ').trim(); shut(); speak(id, t, 'letter', l); })); if (l.opened) row.append(Object.assign(doc.createElement('em'), { textContent: l.text })); return row; }));
  }
  function foot() {
    bag();
    const small = form.querySelector('small'), list = form.querySelector('ul'), k = kept[to], n = k.notes.length + k.past.length; list.hidden = true;
    small.textContent = canLive() ? many(to) ? `They are all one, and think with your own AI. What ${godName(to)} remembers of you stays on this device.` : `${IT.has(to) ? 'It' : HE.has(to) ? 'He' : 'She'} thinks with your own AI. What ${they(to)} remembers of you stays on this device.` : `${noBrain(`To speak with ${godName(to)}`)} Until then ${they(to)} ${many(to) ? 'go' : 'goes'} ${own(to)} own way here, and nobody puts words in ${own(to)} mouth.`;
    if (n && canLive()) { small.append(' '); const b = doc.createElement('button'); b.type = 'button'; b.textContent = `what ${they(to)} ${many(to) ? 'remember' : 'remembers'}`; b.onclick = () => { list.hidden = !list.hidden; if (list.hidden) return; list.replaceChildren(...[...k.notes, `you have come ${k.visits === 1 ? 'once' : `${k.visits} times`}`].map((t) => Object.assign(doc.createElement('li'), { textContent: t }))); const f = doc.createElement('button'); f.type = 'button'; f.textContent = 'forget me'; f.onclick = () => { kept[to] = blank(); keep(); post.forget(to); foot(); input.focus({ preventScroll: true }); }; const li = doc.createElement('small'); li.append(f); list.append(li); }; small.append(b); }
  }
  function shut() { if (form.hidden) return; form.hidden = true; if (doc.activeElement && el.contains(doc.activeElement)) doc.activeElement.blur(); focus(); }
  form.addEventListener('submit', (e) => { e.preventDefault(); const t = input.value.replace(/\s+/g, ' ').trim(); if (!t) { shut(); return; } const id = to; shut(); speak(id, t); });
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); shut(); } });
  for (const ev of ['mousedown', 'pointerdown', 'click', 'wheel']) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  nearEl.addEventListener('click', () => open());

  async function speak(id, text, why = 'said', letter = null) {
    if (busy || gone) return; if (why === 'said' && !letter) { const l = post.waiting(id)[0]; if (l && handing(text, godName(l.from))) { why = 'letter'; letter = l; } } busy = id; const been = meet(id), k = kept[id], G = gods, w = G.who; if (text) { mine.textContent = text; mine.hidden = false; }
    G.heed(id, 60); G.think(id, true); saidEl.hidden = true; if (why === 'said' || why === 'letter') put(id, '', { picture: letter?.from || '', about: letter ? `you hand over ${LETTERS[letter.from].short}` : { nedjem: 'she is thinking, or she is not', ashat: 'a thousand of her turn toward you', medjat: 'she is thinking', geru: 'he is quiet', seshem: 'he has his ears up', remet: 'their hands go on with the work', ...city?.thinking }[id], secs: 90 });
    const body = { god: id, say: text, why, place: part(w.p.x, w.p.y, w.p.z), year: yearWords(when()), light: LIGHT[light()] || '', done: Object.entries(done).flatMap(([g, d]) => Object.entries(d).map(([kind, n]) => ({ god: g, kind, n }))), past: k.past, notes: k.notes, visits: k.visits, last: k.past.length ? been : 0, still: w.still, seen: [...came(), ...G.seen()], sky: light() === 'night' || city?.always ? sky() : [], beside: !!beside(), ...(letter ? { letter: { from: letter.from, text: letter.text, opened: letter.opened } } : {}), out: post.out(id), waiting: post.waiting(id).filter((l) => l !== letter).map((l) => l.from), met: GOD_IDS.filter((x) => homeOfGod(x) !== homeOfGod(id) && kept[x].past.length) };
    let r = null; try { r = ask ? await ask(body) : await fetch('/api/god', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...keyFields(), ...body }) }).then((x) => x.json()); } catch { r = { why: 'offline' }; }
    busy = null; mine.hidden = true; G.think(id, false); if (gone || reloaded(r)) return;
    if (!r?.available || !r.answer) { if (why !== 'said' && why !== 'letter') { saidEl.hidden = true; return; } put(id, '', { about: r?.why === 'busy' ? `${many(id) ? 'they are' : `${they(id)} is`} still answering you` : r?.why === 'none' ? noBrain(`To speak with ${godName(id)}`) : whyLine(r?.why, r?.provider) || `${they(id)} did not answer just now · you can try again`, secs: 9 }); return; }
    const a = r.answer, long = Math.max(5, 3.5 + (a.say || a.plain || '').length / 13); if (a.plain) { put(id, a.plain, { secs: 60, plain: true }); G.answer(id, { acts: [], shapes: [], secs: 4 }); return; }
    if (letter) post.hand(letter); G.answer(id, { acts: a.acts, shapes: a.shapes, secs: long }); if (id === 'ashat' && a.shapes.length && (why === 'said' || why === 'letter')) lookTo(id, 5); const did = a.acts.map((x) => didOf[id][x]).filter(Boolean).join(', and ');
    if (id === 'ashat') { const drew = a.shapes.map((x) => (typeof x === 'string' ? x : 'something of her own')).join(', then '); setTimeout(() => { if (!gone) put(id, a.means || '', { about: a.means ? '' : drew ? `she drew: ${drew}` : did, secs: 9 }); }, a.shapes.length ? 2600 : 0); if (a.shapes.length) saidEl.hidden = true; }
    else if (city?.written && a.shapes.length) { const q = city.written(a); put(id, q.say, { about: q.about, secs: 11 }); }
    else put(id, a.say, { about: a.say && did && long > 6 ? '' : did, secs: long });
    const gave = a.send && writes(id) ? post.give(id, a.send.to, a.send.text) : null; if (gave) setTimeout(() => { if (gone || busy || isOpen()) return; put(id, '', { picture: id, about: `${many(id) ? 'they give' : `${they(id)} gives`} you ${LETTERS[id].it}, for ${godName(gave.to)} in ${TOWN[homeOfGod(gave.to)]}`, secs: 9 }); }, long * 1000);
    else if (a.send && post.full()) setTimeout(() => { if (!gone && !busy && !isOpen()) put(id, '', { about: 'you carry three letters already · there is no hand free for another', secs: 6 }); }, long * 1000);
    if (a.keep) k.notes = [...k.notes.filter((n) => n !== a.keep), clip(a.keep, 160)].slice(-NOTES_MAX);
    k.past = [...k.past, { you: clip(letter ? `(They handed you ${LETTERS[letter.from].short} from ${godName(letter.from)}.) ${text}`.trim() : text, GOD_SAY_MAX), her: clip((a.say ? a.say + (gave ? ` (And you gave them ${LETTERS[id].short} for ${godName(gave.to)}.)` : '') : '') || [a.shapes.length ? city?.written ? `you stood as ${a.shapes.map((w) => w.join(' ')).join(', ')}${a.means ? `, meaning: ${a.means}` : ''}` : `you drew ${a.shapes.map((x) => (typeof x === 'string' ? x : 'lines of your own')).join(', ')}${a.means ? `, meaning: ${a.means}` : ''}` : '', did].filter(Boolean).join('; '), 460) }].slice(-PAST_MAX); k.last = now(); quiet = clock; keep();
  }

  return {
    open: () => (isOpen() ? false : open()), isOpen, speak, kept: () => kept, post,
    /** the bench on which what was brought lies (shelf.js): it is made by the city, and goes with this */
    shelve(s) { if (gone) s.dispose(); else shelf = s; },
    /** Somebody is speaking with one of them: what they carry is put by meanwhile (view.js), until they use it. */
    on: () => (isOpen() || !!busy || !!up) && clock - handsAt > 5, hands() { handsAt = clock; },
    /** Words are being written, waited for or read: not the moment to take the page's city down. */
    busy: () => isOpen() || !!busy || !!up,
    /** Every frame. `events`: what the gods did (gods.js). */
    step(dt, events = [], can = true) {
      clock += dt; shelf?.step(dt); if (shelf?.mesh && !shelfTold && !busy && !isOpen() && Math.hypot(shelf.at[0] - gods.who.p.x, shelf.at[2] - gods.who.p.z) < 4) { shelfTold = true; say('what you have brought to the gods here lies on this bench', 5); } for (const e of events) {
        if (e.type === 'struck') { (done[e.id] ||= {})[e.kind] = (done[e.id][e.kind] || 0) + 1; foughtAt = clock; fought = (fought && fought.id === e.id) ? { id: e.id, n: fought.n + 1 } : { id: e.id, n: 1 }; if (isOpen()) shut(); }
        if (e.type === 'line' && about[e.id]?.[e.of] && !busy && clock - (told[e.id + e.of + (e.place || '')] ?? -99) > 25) { told[e.id + e.of + (e.place || '')] = clock; const w = about[e.id][e.of]; say(typeof w === 'function' ? w(e) : w, 4); }
      }
      turning(dt); if (up && clock > upTill) { saidEl.hidden = true; up = null; } const w = gods.who, was = near; near = can ? gods.near() : null; if (near?.id !== was?.id) nearT = 0; nearT += dt;
      if (isOpen() && (!can || (near?.id !== to && nearT > 2.5) || w.speed > 6)) shut();
      // who could be spoken to: said for a while when she comes near, and kept there for a thumb, which has no key
      const show = near && !isOpen() && !busy && !up && w.speed < 7 && clock - foughtAt > 4 && nearT > 0.6 && (nearT < 9 || (touch && near.id !== 'ashat')) && (near.id !== 'ashat' || !shownNear.ashat || nearT < 9 && clock - shownNear.ashat < 9);
      if (show && near.id === 'ashat' && !shownNear.ashat) shownNear.ashat = clock; if (nearEl.hidden === !!show) nearEl.hidden = !show; if (show && nearSaid !== near.id) { nearSaid = near.id; const b = doc.createElement('b'); b.textContent = near.name; nearEl.replaceChildren(b, touch ? ` · speak to ${them(near.id)}` : ` · ${key()} to speak to ${them(near.id)}`); if (post.waiting(near.id).length) nearEl.append(` · you have a letter for ${them(near.id)}`); }
      // of her own accord: when somebody she has spoken with comes back, and when they have stopped fighting; seldom
      if (near && !busy && !isOpen() && canLive() && w.still > 1.6 && nearT > 2.2 && kept[near.id].past.length && clock - quiet > 45) {
        const k = kept[near.id], id = near.id; if (now() - k.last > VISIT) { quiet = clock; speak(id, '', 'back'); } else if (fought?.id === id && fought.n > 1 && clock - foughtAt > 6 && clock - foughtAt < 60) { fought = 0; quiet = clock; speak(id, '', 'struck'); }
      }
    },
    dispose() { gone = true; shelf?.dispose(); style.remove(); el.remove(); },
  };
}
