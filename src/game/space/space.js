// space.js: A SHIP OUT AMONG THE WORLDS, on the page. view.js hands it the frame when a ship climbs out of the air (or the map asks
// for space) and takes it back when the ship comes down over the island: `frame` is a whole frame, its picture included. The
// numbers are flight.mjs's, the places sol.mjs's, the picture draw.js's; here is the ship, the eye behind it, the names in the
// sky, the list of where to go, the way there and back, and what is kept for the next visit.
import { airOf, airWords, amongDecks, barAt, fallOf, heatAt, latOf, levelAt, upAt, windAt } from '../giants/air.mjs';
import { reshapes } from '../ships/looks.js';
import { vantage, bodyOf, phaseOf } from './lead.mjs';
import { SHOWS, STAY, showFrom } from '../../show.mjs';
import { groundWay } from './way.mjs';
import { landable, worldAt } from '../worlds/recipe.mjs';
import { keyOf, solid } from '../stars/ground.mjs';
import { meet } from '../stars/down.js';
import { OWN } from '../earth/door.js';
import * as THREE from 'three';
import { when, yearWords } from '../solar/clock.js';
import { KIND, cleanShip } from '../ships.js';
import { createSol, AU, C } from './sol.mjs';
import { ISLAND, readSite } from './site.mjs';
import { createSky3 } from './draw.js';
import { createIce } from './ice.js';
import { ringSample } from '../solar/globes.js';
import { add, sub, len, unit, dot, cross, looking, turned, slerp, qmul, qaxis, shipFor, aheadOf, createFlight, stepFlight, nearest, ringNear, whereIs, orbitSpeed, depart, along, arrive, giveUp, standOff,
  farWords, speedWords, timeWords, clockWords, keepFlight, cleanFlight, highOver, ride } from './flight.mjs';

import { SPACE_KEY } from './door.js';
import { PC, known, nearestTo, places, star, starAt, lyWords } from '../stars/star.mjs';
import { createSystem } from '../stars/system.mjs';
import { KIND_WORDS } from '../stars/settle.mjs';
import { OWN as ITS } from '../stars/own.mjs';
import { createCross, crossAt, stepCross } from '../stars/cross.mjs';
import { isSight, PLACES_IN, SIGHTS, createSight, sight } from '../sights/sights.mjs';
import { createGather } from '../stars/gather.js';
import { deedIn } from '../thumbs.mjs';
import { AWAY, LIT_KEY, besideDawn, createDawn, dayWords, hidBy, readLit, seatOf } from '../stars/dawn.mjs';
import { comeTo, createPainter, setOut, starsLit, turnBack } from '../stars/house.js';
import { addWay, backWords, before, GLASS, glassFor, glassWords, LOG_KEY, next as nextOf, passed, readLog, seenAt, wayside, wayWords, worthALook } from './voyage.mjs';
import { SHIP_KEY } from './ashore.mjs';
// what lies out there: one of the great sights (../sights/), or a star
const whose = (id) => sight(id) || star(id), isOne = (id) => !!sight(id) || known(id), LIT = { lit: 1, ready: true, ticket: '' };
export const OUT = 14, HOME = 15, HOME_WIDE = 0.06;   // km up where it comes out; km up, and radians off, where the island takes it back
const HOME_AT = readSite(ISLAND), FOV = 55, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (r, dt) => 1 - Math.exp(-r * dt);
// what one is taken down to by itself: the island; and Karnak, as it stood (../city/)
const DOWN = { home: { ...HOME_AT, row: 'home, the island', say: 'home, down to the island' }, city: { ...OWN.find((o) => o.place === 'city'), row: 'Karnak, in Thebes', say: 'down to Karnak, on the Nile' } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const the = (n) => (/^the /.test(n) ? n : /^(Sun|Moon|Earth)$/i.test(n) ? `the ${n}` : n);

export { groundWay };
/** the eye's turn out there for one that looked `yaw`, `pitch` over the island (its map: x east, z south) */
export function eyeFrom(G, yaw, pitch) {
  const c = Math.cos(pitch), e = -Math.sin(yaw) * c, u = Math.sin(pitch), n = Math.cos(yaw) * c;
  return looking([0, 1, 2].map((i) => G.east[i] * e + G.up[i] * u + G.north[i] * n), G.up);
}
/** and back: { yaw, pitch } over the island of an eye out there */
export function eyeBack(G, q) { const f = turned(q, [0, 0, -1]); return { yaw: Math.atan2(-dot(f, G.east), dot(f, G.north)), pitch: Math.asin(clamp(dot(f, G.up), -1, 1)) }; }

/** what was kept, or null */
export function keptSpace(storage) { try { const k = JSON.parse(storage?.getItem?.(SPACE_KEY) || 'null'); return k && typeof k === 'object' ? k : null; } catch { return null; } }

export function createSpace({ renderer, root, storage, arts, look = () => null, lite = false, kind = 'skiff', from = null, figure = null, say = () => {}, key = (x) => x, touch = false, onHome = () => {}, onGround = () => {}, onLed = null }) {
  const sol = createSol(), kept = keptSpace(storage); let ms = when(); const up = from && worldAt(from.body)?.page ? worldAt(from.body) : null, by0 = up ? up.o.id : from?.body || 'earth';       // up: off the ground of another star's world
  let sys = up ? createSystem(star(up.star), up.page) : sol; sol.update(ms); sys.update(ms);
  // another star's worlds, where it was left: asked for again, and only the star until they come
  const back0 = !from && (isOne(kept?.star) || isOne(kept?.cross?.to)) && (kept.star !== 'sol' || kept.cross) ? { at: isOne(kept.star) ? kept.star : 'sol', cross: isOne(kept.cross?.to) ? kept.cross : null } : null;
  const earth = sol.by.earth, G0 = () => groundWay(sol.turn(earth), HOME_AT.lat, HOME_AT.lon);
  let F = null;
  if (from) { const G = from.lat === undefined ? G0() : groundWay(sys.turn(sys.by[by0]), from.lat, from.lon); F = createFlight({ near: by0, rel: G.up.map((x) => x * (sys.by[by0].r + OUT)), eye: eyeFrom(G, from.yaw, clamp(from.pitch, -0.05, 0.06)), kind }); F.v = turned(F.eye, [0, 0, -1]).map((x) => x * 6); F.thr = Math.min(4, from.thr || 0); }
  else F = back0 ? null : cleanFlight(kept?.flight, sys);
  // asked for from the map, for the first time: beside the Earth, in the light, the Moon somewhere behind it
  if (!F) { const s = unit(earth.at).map((x) => -x), n = unit(cross(s, [0, 1, 0])), w = unit(add(add(s, n, 0.75), [0, 1, 0], 0.18)); F = createFlight({ near: 'earth', rel: w.map((x) => x * earth.r * 2.6), eye: looking(w.map((x) => -x), [0, 1, 0]), kind }); }
  F.kind = cleanShip(kept && !from ? kept.flight?.kind || kind : kind);
  let onward = null;          // where on the Earth, once it is come to
  let target = sys.by[kept?.target] && !from && !back0 ? kept.target : null, armed = !from, guide = null, light = F.journey ? 1 : 0, sinceSave = 0, listAt = 0, fov = FOV, zoom = 0, clock = 0, aim = null, still = 0, sayLow = 0, coming = 0;
  // led: the place its AI takes them to (lead.mjs, ../../show.mjs): { id, say, fin }; kept, for the way may be long
  let quiet = 0, led = !from && !back0 ? showFrom(kept?.led) : null;
  const sky = createSky3({ renderer, lite });

  // ---- the ship, in metres about its own middle, in the sunlight there
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 6000), hull = new THREE.Group(), sunL = new THREE.DirectionalLight(0xfff4e6, 3.4), shine = new THREE.DirectionalLight(0xffffff, 0), fill = new THREE.AmbientLight(0xbcc8ff, 0.05), glow = new THREE.PointLight(0xaab8ff, 0, 0, 0);
  scene.add(hull, sunL, sunL.target, shine, shine.target, fill, glow);
  const ice = createIce(scene, { lite }), HOLD = { wp: [0, 0, 0], T: 1 }; let ringSay = -99;
  // how full a planet's rings are, so far (km) from its middle
  const ringFull = (b) => (b.id === 'saturn' ? (r) => 1 - ringSample(r, HOLD).T : () => Math.min(0.8, b.look.ring[2] || 0.5));
  const env = (() => {                                    // what bronze and glass have to mirror out here: a small hard sun, a wide soft light, the dark
    const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v; void main() { v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 v; void main() { vec3 d = normalize(v); float a = dot(d, normalize(vec3(0.4, 0.8, 0.45))); gl_FragColor = vec4(vec3(0.012, 0.016, 0.03) + vec3(1.0, 0.96, 0.9) * (6.0 * smoothstep(0.93, 0.97, a) + 0.35 * smoothstep(-0.1, 1.0, a)) + vec3(0.10, 0.17, 0.32) * smoothstep(0.1, -0.9, d.y), 1.0); }' });
    s.add(new THREE.Mesh(g, m)); const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.02); p.dispose(); g.dispose(); m.dispose(); return t;
  })();
  scene.environment = env.texture;
  let art = null, mats = [], envK = -1; const sh = { kind: F.kind, p: [0, 0, 0], v: [0, 0, 0], yaw: 0, spin: 0, bank: 0, tilt: 0, thrust: 0, t: 0, bob: 0, thr: 0, light: null, jet: [0, 0, -1], lift: 0, gear: 0 };
  function ship(kind) {
    if (art) { hull.remove(art.group); art.dispose(); }
    F.kind = sh.kind = cleanShip(kind); art = arts[sh.kind]({ lite, look: look(sh.kind) }); hull.add(art.group); mats = []; envK = -1;
    art.group.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.envMapIntensity !== undefined && !mats.some((x) => x.m === m)) mats.push({ m, k: m.envMapIntensity }); });
  }
  // a new look from the shipyard: put on at once (other fins: it is made again)
  const wear = (kind, l) => { if (kind !== sh.kind) return; if (reshapes(art.look(), l)) ship(kind); else art.wear(l); };
  ship(F.kind); if (figure) hull.add(figure.group);

  // ---- the names in the sky, the target's mark, the list
  const hud = document.createElement('div'); hud.className = 'space-hud';
  hud.innerHTML = '<div class="space-names" aria-hidden="true"></div><i class="space-mark" hidden></i><i class="space-to" hidden></i><div class="space-veil"></div>';
  const list = document.createElement('div'); list.className = 'space-list'; list.hidden = true; list.setAttribute('role', 'dialog'); list.setAttribute('aria-label', 'where to');
  const open = document.createElement('button'); open.type = 'button'; open.className = 'space-open login-alt'; open.textContent = 'where to';
  const glassOpen = document.createElement('button'), bookOpen = document.createElement('button'), book = document.createElement('div'), eyepiece = document.createElement('div');
  glassOpen.type = bookOpen.type = 'button'; glassOpen.className = 'space-open space-to-glass login-alt'; bookOpen.className = 'space-open space-to-book login-alt'; glassOpen.textContent = 'telescope'; bookOpen.textContent = 'the log'; glassOpen.setAttribute('aria-pressed', 'false');
  book.className = 'space-list space-book'; book.hidden = true; book.setAttribute('role', 'dialog'); book.setAttribute('aria-label', 'the log');
  eyepiece.className = 'space-glass'; eyepiece.hidden = true; eyepiece.innerHTML = '<i class="space-rim" aria-hidden="true"></i><div class="space-seen"><p aria-live="polite"></p><div class="space-chips"></div><div class="space-near"><button type="button" data-near="-" aria-label="wider">−</button><button type="button" data-near="+" aria-label="closer">+</button><button type="button" data-near="x">close</button></div></div>';
  const caption = eyepiece.querySelector('p'), chips = eyepiece.querySelector('.space-chips');
  root.append(hud, eyepiece, open, glassOpen, bookOpen, list, book);
  const names = hud.querySelector('.space-names'), mark = hud.querySelector('.space-mark'), to = hud.querySelector('.space-to'), veil = hud.querySelector('.space-veil'), pool = [];
  const groundKey = () => (sys === sol ? (landable(F.near) ? F.near : null) : solid(sys.by[F.near]?.look) ? keyOf(sys.id, F.near) : null);
  const haze = () => { const k = sys === sol && ['moon', 'mars'].includes(F.near) ? null : worldAt(groundKey()), c = k && (k.air ? k.sky : [0.004, 0.004, 0.006]).map((v) => Math.round(255 * Math.min(1, v * 1.2) ** 0.4545)); veil.style.background = c ? `rgb(${c})` : ''; veil.dataset.over = F.near === 'moon' || F.near === 'mars' ? F.near : 'earth'; };      // what the way down and up goes through: the Earth's cloud, Mars's dust, the Moon's nothing
  haze();
  // ---- the other stars: the way there (X), and which this one is
  let X = null, wait = null, asked = false, brush = createPainter(), queue = [], told = { lit: new Set(), near: new Set() }, find = '', starAim = null, starLook = 0; const pages = new Map();
  let dawn = null, newly = null, mine9 = readLit((() => { try { return storage?.getItem?.(LIT_KEY); } catch { return null; } })());          // first light under way (../stars/dawn.mjs); the star it was last given to; and those this browser lit
  const place = () => (X ? crossAt(X.c) : (sys.place || [0, 0, 0]).map((x, i) => x + whereIs(F, sys)[i] / PC));
  const starOf = (t) => (typeof t === 'string' && t[0] === '*' && isOne(t.slice(1)) ? whose(t.slice(1)) : null), called = (t) => the(sys.by[t]?.name || starOf(t)?.name || 'it'), offTo = (s) => { const p = place(); return Math.hypot(s.p[0] - p[0], s.p[1] - p[1], s.p[2] - p[2]); };
  const at = () => whereIs(F, sys), gap = (b, p = at()) => (b.deep ? highOver(sys, b, p) : Math.max(0, len(sub(b.at, p)) - b.r));
  function draw() {
    const p = at(), row = (b, moon) => { const d = gap(b, p); return `<button type="button" class="space-row${moon ? ' moon' : ''}${b.id === target ? ' on' : ''}" data-to="${b.id}"><b>${esc(b.name)}${b.look?.own ? `<i>${ITS[b.look.own].far}</i>` : ''}</b><small>${farWords(d)} · ${timeWords(d / C)}</small></button>`; };
    const tops = sys.list.filter((b) => !b.parent || b.parent === 'sun').sort((a, b) => len(a.at) - len(b.at));
    list.innerHTML = `<div class="space-head"><h3>where to</h3><small>${esc(yearWords(ms))} · the times are light's own</small><button type="button" class="space-x" data-x aria-label="close">×</button><button type="button" class="space-stars-open" data-stars>to the stars</button></div>
      <button type="button" class="space-row home" data-to="home"><b>home, ${sys === sol && !X ? 'the island' : 'the solar system'}</b><small>${sys !== sol || X ? lyWords(offTo(star('sol'))) : F.near === 'earth' && !F.journey ? 'down through the air' : 'to the Earth, and down'}</small></button>
      ${sys === sol && !X && !wait ? `<button type="button" class="space-row home" data-to="city"><b>${DOWN.city.row}</b><small>${F.near === 'earth' && !F.journey ? 'down through the air' : 'to the Earth, and down'}</small></button>` : ''}
      ${!X && !wait && !F.journey && sys.by[F.near]?.deep ? `<button type="button" class="space-row home" data-to="down"><b>down into ${esc(the(sys.by[F.near].name))}'s clouds</b><small>as deep as the ship goes</small></button>` : ''}
      ${X || wait ? '' : tops.map((b) => row(b) + sys.list.filter((m) => m.parent === b.id && b.id !== 'sun').map((m) => row(m, true)).join('')).join('')}
      <div class="space-head sights"><h3>the great sights</h3><small>real ones, each where it is</small></div>${greatRows()}
      <div class="space-head stars"><h3>the stars</h3><small>nobody has seen most of these: a star's worlds form while you fly there, and stay for everyone</small></div>
      <input class="space-find" type="search" placeholder="find a star" aria-label="find a star" autocomplete="off" spellcheck="false" maxlength="40" value="${esc(find)}"><div class="space-stars"></div>`; drawStars();
  }
  // the great sights; at one that has places in it, those first
  function greatRows() {
    const inside = !X && sys.sight ? Object.entries(PLACES_IN[sys.id] || {}).map(([k, v]) => [`${sys.id}:${k}`, v.name]) : [], one = ([id, name]) => { const s = sight(id), d = offTo(s); return `<button type="button" class="space-row great${'*' + id === target ? ' on' : ''}" data-to="*${id}"><b>${esc(name)}</b><small>${d < 1e-3 ? 'you are here' : `${id.includes(':') ? '' : `${esc(s.name)} · `}${lyWords(d)}`}</small></button>`; };
    return [...inside, ...Object.entries(SIGHTS).filter(([id]) => id !== sys.id || X).sort((a, b) => a[1].far - b[1].far).map(([id, s]) => [id, s.row])].map(one).join('');
  }
  let names9 = null;
  function drawStars() {
    const box = list.querySelector('.space-stars'); if (!box) return; const p = place(), q = find.trim().toLowerCase(); let ids;
    if (q) { names9 ||= places().map((_, i) => { const s = starAt(i); return [s.id, s.name.toLowerCase()]; }); ids = names9.filter((x) => x[1].includes(q)).sort((a, b) => b[1].startsWith(q) - a[1].startsWith(q) || a[1].length - b[1].length).slice(0, 24).map((x) => x[0]); }
    else ids = nearestTo(p, 24, (id) => id !== sys.id || !!X).map((x) => x[0]);
    box.innerHTML = ids.map((id) => { const s = star(id); return `<button type="button" class="space-row${'*' + id === target ? ' on' : ''}" data-to="*${id}"><b>${esc(s.name)}</b><small>${lyWords(offTo(s))} · ${mine9[id] ? 'lit by you' : told.lit.has(id) ? 'lit' : told.near.has(id) ? 'nearly made' : s.known.length ? `${s.known.length} known world${s.known.length > 1 ? 's' : ''}` : s.kind}</small></button>`; }).join('') || '<p class="space-none">no star of that name here</p>';
  }
  const onFind = (e) => { if (e.target.matches?.('.space-find')) { find = e.target.value; drawStars(); } };
  const learn = () => starsLit().then((k) => { told = k; if (!gone && !list.hidden) drawStars(); }).catch(() => {});
  function showList(on = list.hidden) { list.hidden = !on; root.classList.toggle('space-listing', on); if (on) { document.exitPointerLock?.(); learn(); draw(); (list.querySelector('.on') || list.querySelector('.space-row')).focus({ preventScroll: false }); } else renderer.domElement.focus({ preventScroll: true }); }
  const onList = (e) => { if (e.target.closest?.('[data-stars]')) { list.querySelector('.space-head.stars').scrollIntoView({ block: 'start' }); list.querySelector('.space-stars .space-row')?.focus({ preventScroll: true }); return; } const b = e.target.closest?.('[data-to],[data-x]'); if (!b) return; showList(false); if (b.dataset.to) { unled(); choose(b.dataset.to); } };
  const onKey = (e) => { if (e.target.matches?.('.space-find') && !/^(Escape|Arrow(Up|Down))$/.test(e.key)) { e.stopPropagation(); return; } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); showList(false); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const r = [...list.querySelectorAll('.space-row')], i = r.indexOf(document.activeElement); e.preventDefault(); r[clamp(i + (e.key === 'ArrowDown' ? 1 : -1), 0, r.length - 1)]?.focus(); } };
  const onOpen = () => showList();
  list.addEventListener('click', onList); list.addEventListener('keydown', onKey); open.addEventListener('click', onOpen); list.addEventListener('input', onFind);

  // ---- down into a giant (../giants/): how far in, and what it is like there
  const GIANT_IN = 260, inAir = (p = at()) => { const b = sys.by[F.near]; if (!b?.deep || F.journey || X || wait) return null; const z = highOver(sys, b, p); if (z > GIANT_IN) return null; const f = sys.turn(b); return { b, z, bar: barAt(airOf(b.id), z), lat: latOf(f, upAt(b, f, sub(p, b.at))) }; };
  const goKey = () => key('build_hall');
  /** a place chosen: on the way already, the way bends to it; else it is marked, and the light key goes */
  function choose(id) {
    if (id === 'down') { if (!X && !F.journey && sys.by[F.near]?.deep) sink(sys.by[F.near]); return; }
    if (id === 'home' && (sys !== sol || X)) { if (X?.id === 'sol') return; target = '*sol'; go(); onward = 'home'; return; }
    const s = starOf(id); if (s) { if (s.id === sys.id && !X && offTo(s) < 1e-3) return; target = id; if (X) return go(); say(`${s.name} · ${lyWords(offTo(s))} · ${s.sight ? s.what : mine9[s.id] ? `lit by you, ${dayWords(mine9[s.id])}` : told.lit.has(s.id) ? 'somebody has been there' : 'nobody has been there: its worlds form while you fly'}${touch ? '' : ` · ${goKey()} goes`}`, 9); keep(); return; }
    if (DOWN[id]) { if (sys !== sol || X) return; if (F.near === 'earth' && !F.journey) { target = null; return homeward(DOWN[id]); } target = 'earth'; go(); onward = F.journey?.to === 'earth' ? id : null; return; }
    const b = sys.by[id]; if (!b || X) return; target = id;
    if (F.journey) return go();
    const d = gap(b); say(`${the(b.name)} · ${farWords(d)} · ${timeWords(d / C)} at the speed of light${touch ? '' : ` · ${goKey()} goes`}`, 9); keep();
  }
  function go() {
    onward = null;
    if (wait) { say('the stars are being asked', 3); return; }
    if (starOf(target)) return crossTo(target.slice(1)); if (X) return;
    const b = sys.by[target]; if (!b) { say(`choose where to first: look at a world and ${touch ? 'tap where to' : 'click it'}, or press ${key('board')} for the list`, 6); return; }
    const p = at(); guide = null;
    if (F.journey?.to === target) return;
    { const g = inAir(p); if (g && g.z < 60) { climb(80, go); say('up out of the clouds first', 4); return; } }
    if (len(sub(b.at, p)) < standOff(b) * 1.3) { say(`${the(b.name)} is right here`, 3); return; }
    const past = !!F.journey; if (past) giveUp(F, sys, p);
    const left = past ? '' : F.near; F.journey = depart((id, t) => { sys.update(t); const q = [...sys.by[id].at]; sys.update(ms); return q; }, sys, p, target, ms); if (left && left !== sys.star.id) F.journey.from = left; setOff();
    F.thr = 0; F.orbit = null;
    // the light goes straight: a world in the way is stepped round first (to its side, a little out)
    say(`${past ? 'turned, ' : ''}to ${the(b.name)}, at the speed of light · there in ${timeWords((F.journey.arrives - ms) / 1000)}${F.journey.arrives - ms > 90000 ? ' · you can leave, it goes on without you' : ''}`, 7); keep();
  }
  // ---- to another star. What it is by falls behind; its worlds form while it is on its way (../stars/)
  async function crossTo(id) {
    if (asked || X?.id === id) return; const s = whose(id); if (!X && sys.id === id && !s.spot) return; let k = LIT;
    if (id !== 'sol' && !s.sight) { asked = true; try { k = pages.get(id)?.lit ? pages.get(id) : await setOut(id); } catch { asked = false; F.thr = Math.min(F.thr, 9); say('the way there could not be found just now', 5); return; } asked = false; if (gone) return; pages.set(id, k); }
    const was = X; if (was) leave(was, id !== was.from); set(s, k, { from: was ? was.from : sys.id }); target = null;
    say(k.ready ? `to ${s.spot && sys.id === s.id ? PLACES_IN[s.id][s.spot].name : s.name} · ${lyWords(X.c.L)}` : `to ${s.name} · ${lyWords(X.c.L)} · nobody has been there: its worlds form while you fly`, 7); keep();
  }
  function set(s, k, { from, under = false }) {
    const p = under ? whose(from).p : place(), key9 = s.key || s.id, start = X || under ? null : { sys, at: at() }, N = s.id === sys.id ? sys : s.id === 'sol' ? sol : s.sight ? createSight(s.id) : createSystem(s, k.S); if (F.journey) giveUp(F, sys, at()); X?.gather?.dispose(); guide = null; coming = 0;
    X = { id: key9, name: s.spot && N === sys ? PLACES_IN[s.id][s.spot].name : s.name, from, k, sys: N, start, c: createCross(p, s.p, { quick: k.ready, under, glide: !!s.sight && N === sys, slow: s.sight === 'cloud' && N !== sys ? 9 : 0 }), made: s.id === 'sol' ? 1 : 0, sight: s.sight ? s : null, begun: s.sight ? sky.ready(s) : null, open: !!k.lit, end: null, gather: null }; F.cross = true; F.orbit = null; F.v = [0, 0, 0]; F.thr = 0; F.low = false; queue = [];
    if (!k.ready) X.gather = createGather(sky.layer, { seed: k.S.seed, way: X.c.way, lite }); if (s.sight) X.open = true; else if (s.id !== 'sol' && N !== sys) paint(X, !k.ready); else { X.made = 1; X.open = true; }
  }
  function paint(x, fine, rest = 0) { const id = x.id; brush.paint(x.k.S, { first: x.sys.first, fine, lite, rest }, { face: (w, m) => queue.push([id, w, m]), made: (v) => { if (X === x) { x.made = v; if (v >= 1 && !x.open && !x.asking) light1(x); } } }); }
  // everything is made: from now on it is so for everyone
  async function light1(x) {
    x.asking = true;
    for (let i = 0; !gone; i++) {
      try {
        const r = await comeTo(x.id, x.k.ticket); if (r?.early) { await new Promise((f) => setTimeout(f, r.early + 60)); if (X !== x) return; i--; continue; }
        if (r?.full) { x.loose = true; x.open = true; return; } if (r) { x.first = r.first; x.k.lit = r.lit; x.open = true; told.lit.add(x.id); return; }
        const k = await setOut(x.id, x.k.ticket); if (k.S.seed !== x.k.S.seed) { if (X !== x) return; pages.set(x.id, k); X = null; F.cross = false; set(star(x.id), k, { from: x.from, under: true }); return; } x.k.ticket = k.ticket; if (k.lit) { x.k.lit = k.lit; x.open = true; return; }
      } catch { if (i === 2) { x.open = true; say('these worlds could not be kept just yet: it is tried again', 6); } }
      if (X !== x && sys !== x.sys) return; await new Promise((f) => setTimeout(f, i < 3 ? 3300 : 20000));
    }
  }
  /** off that way: what had formed there is left for the nearest star nobody has reached */
  function leave(x, quiet) { if (x.k.lit || x.id === 'sol' || x.sight) return; pages.delete(x.id); turnBack(x.id, x.from, x.k.ticket).then((r) => { const s = r?.left && star(r.left); if (s && !gone) { told.near.add(s.id); say(`what had formed for ${x.name} goes to ${s.name}, the nearest star nobody has reached`, 8); } }).catch(() => {}); void quiet; }
  function turnRound() {
    if (X.c.part === 'in' || X.c.part === 'there') { say('nearly there', 2); return; } onward = null; const x = X, id = x.from; leave(x);
    const k = id === 'sol' || isSight(id) ? LIT : pages.get(id); if (!k) { target = '*sol'; go(); return; } set(whose(id), k, { from: id }); say(`turned round, back to ${the(whose(id).name)}`, 5); keep();
  }
  function crossing(dt) {
    const x = X, c = x.c; if (x.begun) x.made = x.begun(); const part = stepCross(c, dt, x.made, x.open);
    if (sys !== x.sys && c.gone > c.L / 2) { sky.forget(); sys = x.sys; sys.update(ms); haze(); }
    const near = sys === x.sys && c.gone > c.L / 2;
    if (near && !x.end && x.sight) { const w = x.sys.come(x.sight); x.world = x.sys.by[w.id]; x.end = w.rel; x.look = w.look; }
    if (near && !x.end) { const b = x.sys.by[x.id === 'sol' ? 'earth' : x.sys.first], back = c.way.map((v) => -v), sun = unit(b.at).map((v) => -v), Z = x.sys.turn(b).slice(6, 9), lit = dot(Z, sun) < 0 ? -1 : 1;
      // on the side its star lights, and over the lit face of its rings
      const d = b === sys.star ? back : unit(add(add(sun, back, 0.55), Z, b.look?.ring ? 0.45 * lit : 0)); x.world = b; x.end = d.map((v) => v * standOff(b)); }
    if (part === 'in' && x.first && !dawn && x.world !== sys.star) { if (!x.k.ready) x.world = seatOf(sys); dawn = sys.dawn = createDawn(sys, x.world); dawn.side = dot(sys.turn(x.world).slice(6, 9), x.world.at) > 0 ? -1 : 1; x.end = aside(x.world, 0); }          // nobody has been here: it comes to rest in the dark behind it
    F.at = near ? add(add(x.world.at, x.end), c.way, -c.rest * PC) : x.start && sys === x.start.sys ? add(x.start.at, c.way, c.gone * PC) : crossAt(c).map((v, i) => (v - (sys.place?.[i] || 0)) * PC);
    F.near = 'sun'; F.rel = [...F.at];
    x.gather?.frame(dt, x.made, (part === 'away' && c.t > c.R * 0.6) || (part === 'over' && c.m < 0.985) ? 1 : 0);
    if (part === 'there') {
      const b = x.world; X = null; x.gather?.dispose(); F.cross = false; F.at = null; F.near = b.id; if (x.first) { newly = { id: x.id, at: performance.now() }; mine9 = { ...mine9, [x.id]: x.k.lit }; try { storage?.setItem?.(LIT_KEY, JSON.stringify(mine9)); } catch { /* for this visit */ } } F.rel = [...x.end]; F.v = [0, 0, 0]; F.thr = 0; F.idle = 0; armed = true; target = null; light = Math.min(light, 0.3);
      if (dawn) { dawn.begin(); dawn.words = `${b.name} · ${KIND_WORDS[b.look.t]} · first light, ${dayWords(x.k.lit)} · these worlds are here for everyone now`; guide = { dawn, b }; say('nobody has ever been here', 6); keep(); return null; }
      say(x.id === 'sol' ? 'the Earth' : x.sight ? (c.calm < 1 ? x.name : `${x.name} · ${touch ? SIGHTS[x.sight.id].what : SIGHTS[x.sight.id].say}`) : `${b.name}${b.look ? ` · ${KIND_WORDS[b.look.t]}${b.look.own ? ` · ${ITS[b.look.own].far}` : ''}` : ''}${x.first ? ' · you are the first here, and these worlds are now the same for everyone' : x.k.lit > 1e6 ? ` · ${mine9[x.id] ? 'lit by you' : 'first lit'}, ${dayWords(x.k.lit)}` : x.loose ? ' · you have lit many stars today, so these worlds are not kept yet' : ''}`, x.sight ? 14 : 9); keep(); if (x.id !== 'sol' && !x.sight && x.k.ready && x.sys.list.length > 1) paint(x, true, 12); return null;
    }
    return { world: part === 'in', way: part === 'in' && c.in > c.Rin * 0.45 ? (x.sight ? x.look : unit(sub(x.world.at, F.at))) : c.way, up: part === 'in' ? x.sys.up || (dawn ? [0, 1, 0] : null) : null, v: C * c.v, begun: true, gone: c.age < 3 || part === 'in' ? 0 : Infinity, along: c.way };
  }
  // ---- FIRST LIGHT (../stars/dawn.mjs): from the shadow of the first world round to its day, as the light goes from world to world
  const aside = (b, u) => { const far = standOff(b), r0 = Math.max(far * 1.35, b.r * AWAY); return besideDawn(unit(b.at).map((x) => -x), u, r0, far, dawn.side, hidBy(b.r, r0, sys.star.r, len(b.at))); };
  function dawning(dt) {
    if (X || F.journey || !sys.dawn) { if (sys.dawn) sys.dawn = null; dawn = null; if (guide?.dawn) guide = null; return; }
    if (dawn.held && !guide?.dawn) { dawn.let(); quiet = 0; } dawn.step(dt); if (!dawn.done) return;
    if (dawn.held) say(dawn.words, 14); if (guide?.dawn) guide = null; F.idle = 0; sys.dawn = null; dawn = null; keep();
  }
  function carried(dt) {
    const b = guide.b, was = F.rel, u = guide.dawn.round; F.rel = aside(b, u); const way9 = sub(F.rel, was), on = unit(F.rel).map((x) => -x), lead9 = len(way9) > 1e-6 ? unit(way9) : [0, 0, 0];
    F.eye = slerp(F.eye, looking(unit(add(on, unit(b.at).map((x) => -x), 0.75 * Math.sin(Math.PI * clamp(u / (camera.aspect < 1 ? 0.44 : 0.62), 0, 1)) ** 2)), [0, 1, 0]), ease(1.6, dt)); F.q = slerp(F.q, shipFor(looking(unit(add(on, lead9, 0.5 * Math.sin(Math.PI * u))), [0, 1, 0])), ease(1.4, dt)); F.push += (0.35 * Math.sin(Math.PI * u) - F.push) * ease(3, dt); F.bank *= 1 - ease(3, dt); F.v = [0, 0, 0];
  }
  // left here last time: its worlds are asked for again, and it goes on
  async function again0() {
    wait = back0; F.near = 'sun'; const s0 = whose(back0.at); if (back0.at !== 'sol') { sys = s0.sight ? createSight(s0.id) : createSystem(s0, { list: [] }); if (s0.sight) sky.ready(s0); sys.update(ms); } F.rel = [0, sys.star.r * 400, sys.star.r * 900]; F.eye = looking(F.rel.map((x) => -x)); F.q = shipFor(F.eye);
    for (let i = 0; !gone; i++) {
      try {
        if (back0.at !== 'sol' && !s0.sight) { const k = await setOut(back0.at); pages.set(back0.at, k); }
        const w = back0.cross, k = w && w.to !== 'sol' && !sight(w.to) ? await setOut(w.to, String(w.ticket || '')) : { lit: 1, ready: true }; if (gone) return; wait = null;
        if (w) { if (w.to !== 'sol' && !sight(w.to)) pages.set(w.to, k); set(whose(w.to), k, { from: isOne(w.from) ? w.from : 'sol', under: true }); return; }
        if (s0.sight) { const f = cleanFlight(kept.flight, sys), at9 = sys.come(s0), kind = F.kind; if (f) { Object.assign(F, f); F.kind = kind; } else { F.near = at9.id; F.rel = at9.rel; F.eye = looking(at9.look, sys.up || [0, 1, 0]); F.q = shipFor(F.eye); } target = sys.by[kept.target] ? kept.target : null; clock = 0; return; }
        const h = pages.get(back0.at); sky.forget(); sys = createSystem(s0, h.S); sys.update(ms); const f = cleanFlight(kept.flight, sys), b = sys.by[sys.first]; if (f) { const kind = F.kind; Object.assign(F, f); F.kind = kind; } else { F.near = b.id; F.rel = unit(add(unit(b.at).map((x) => -x), [0, 1, 0], 0.4)).map((x) => x * standOff(b)); F.eye = looking(F.rel.map((x) => -x)); F.q = shipFor(F.eye); }
        target = sys.by[kept.target] ? kept.target : null; clock = 0; paint({ id: sys.id, sys, k: h }, false); const mine = sys; setTimeout(() => { if (!gone && sys === mine && !X) paint({ id: sys.id, sys, k: h }, true, 12); }, 6000); return;
      } catch (e) { if (i === 0) say('the stars do not answer just now: it is tried again', 6); await new Promise((f) => setTimeout(f, 5000)); }
    }
  }
  function stop() { onward = null; if (X) return turnRound(); const p = at(); if (F.journey) log = writeLog(log.map((v) => (v.left === F.journey.left ? { ...v, off: true } : v))); F.at = null; giveUp(F, sys, p); say('out of the light', 3); keep(); }
  // down to the island by itself (or to Karnak): round the Earth and down through the air
  function homeward(d) {
    const on = d.on || earth, R = len(F.rel), G = groundWay(sys.turn(on), d.lat, d.lon), a = Math.acos(clamp(dot(unit(F.rel), G.up), -1, 1)), high = R - on.r;
    guide = { d, t: 0, T: 5 + 3 * a + 1.1 * Math.log10(1 + high / 10), a, high: Math.max(high, 20), from: unit(F.rel) }; F.thr = 0; F.orbit = null; F.v = [0, 0, 0]; armed = true; say(d.say, 4);
  }
  // ---- under a thumb (../thumbs.mjs): the next thing there is to do here, and it done
  function deed() {
    const b = sys.by[F.near], s = starOf(target), t = s || sys.by[target], here = t && !s && len(sub(t.at, at())) < standOff(t) * 1.3;
    return deedIn({ wait: !!wait || asked, busy: !!coming || !!rise || homing, dawn: !!dawn?.held, cross: !!X, turned: X?.id === X?.from || X?.c.part === 'in' || X?.c.part === 'there', journey: !!F.journey, guide: !!guide, target: t && !here ? the(t.name) : '', by: b ? the(b.name) : '', high: b ? gap(b) : Infinity, stand: b ? standOff(b) * 1.5 : 0, home: sys === sol && F.near === 'earth', ground: !!groundKey(), deep: !!b?.deep });
  }
  function act(id) {
    if (id === 'go') { unled(); go(); } else if (id === 'home' || id === 'down') choose(id); else if (id === 'land') land(sys.by[F.near]);
    else if (id === 'back') { unled(); turnRound(); } else if (id === 'stop') { unled(); if (guide) { guide = null; F.v = [0, 0, 0]; } else stop(); }
  }
  /** a way toward the day: the first place on the way there where the sun stands well up */
  const toDay = (u, sun) => { for (let i = 0; i < 60 && dot(u, sun) < 0.5; i++) u = unit(add(u, sun, 0.08)); return u; };
  /** down to the ground of the world it is by, by itself: what is under the ship, or the nearest of it that is in daylight */
  function land(b) {
    const f = sys.turn(b), u = toDay(unit(F.rel), unit(b.at).map((x) => -x)), c = (k) => dot(u, [f[k], f[k + 1], f[k + 2]]);
    homeward({ lat: Math.asin(clamp(c(6), -1, 1)) * 180 / Math.PI, lon: Math.atan2(c(3), c(0)) * 180 / Math.PI, on: b, say: `down to ${the(b.name)}` });
  }
  /** down to a giant's clouds by itself, on the side the Sun lights; from there it is flown */
  function sink(b) {
    const f = sys.turn(b), sun = unit(b.at).map((x) => -x), u0 = upAt(b, f, F.rel); if (highOver(sys, b, at()) < 200) { say('the clouds are under you: fly down', 4); return; }
    let u = u0; for (let i = 0; i < 40 && dot(u, sun) < 0.5; i++) u = unit(add(u, sun, 0.08)); const c = (k) => dot(u, [f[k], f[k + 1], f[k + 2]]), lat = clamp(Math.asin(clamp(c(6), -1, 1)) * 180 / Math.PI, -35, 35), lon = Math.atan2(c(3), c(0)) * 180 / Math.PI, G = groundWay(f, lat, lon), high = highOver(sys, b, at()), a = Math.acos(clamp(dot(unit(F.rel), G.up), -1, 1));
    guide = { d: { lat, lon }, b, stop: 75, t: 0, T: 6 + 3 * a + 1.3 * Math.log10(1 + high / 10), a, high, from: unit(F.rel) }; F.thr = 0; F.orbit = null; F.v = [0, 0, 0]; say(`down to ${the(b.name)}'s clouds`, 4);
  }
  /** up to so high over the clouds by itself; then what was asked for */
  function climb(to9, then = null) { rise = { to: to9, then, t: 0 }; F.thr = 0; F.low = false; }
  function rising(dt) {
    const b = sys.by[F.near], z = highOver(sys, b, at()), up = upAt(b, sys.turn(b), F.rel), v = clamp((rise.to - z) * 0.5 + 0.4, 0.4, rise.then ? 28 : 3) * Math.min(1, (rise.t += dt) / 1.5); F.v = up.map((x) => x * v); F.rel = add(F.rel, F.v, dt); ride(F, sys, b, z, dt); F.push += (1 - F.push) * ease(3, dt); F.bank *= 1 - ease(3, dt);
    const f = turned(F.eye, [0, 0, -1]), on = unit(sub(f, up.map((x) => x * dot(f, up)))), want = looking(unit(add(on, up, 0.55)), up); F.eye = slerp(F.eye, want, ease(1.1, dt)); F.q = slerp(F.q, shipFor(F.eye), ease(2, dt)); if (z >= rise.to - 0.5) { const n = rise.then; rise = null; n?.(); }
  }
  function guided(dt) {
    if (guide.dawn) return carried(dt); if (guide.view) return guidedTo(dt); if (guide.b) return guidedIn(dt); const g = guide, on = g.d.on || earth; g.t += dt; const u = clamp(g.t / g.T, 0, 1), e = u * u * (3 - 2 * u), G = groundWay(sys.turn(on), g.d.lat, g.d.lon), s = Math.sin(g.a);
    const dir = s < 1e-4 ? G.up : unit(g.from.map((x, i) => (x * Math.sin((1 - e) * g.a) + G.up[i] * Math.sin(e * g.a)) / s));
    // over the ground first, then down
    const high = Math.exp(Math.log(g.high) + (Math.log(HOME - 3) - Math.log(g.high)) * e ** 1.4), was = F.rel; F.rel = dir.map((x) => x * (on.r + high));
    const way = sub(F.rel, was); if (len(way) > 1e-6) { const f = unit(add(unit(way), dir, u < 0.8 ? -0.12 : 0)); F.eye = slerp(F.eye, looking(f, dir), ease(1.7, dt)); F.q = slerp(F.q, shipFor(F.eye), ease(2.2, dt)); }
    F.push += (0.8 - F.push) * ease(3, dt); F.bank *= 1 - ease(3, dt); F.v = way.map((x) => x / Math.max(dt, 1e-3));
    if (u >= 1) guide = null;
  }
  // ---- taken somewhere by their AI: each leg of the way is what a hand would have chosen, one after the other
  function unled() { if (!led) return; led = null; onLed?.(null); keep(); }
  function lead(w) { const n = showFrom(w); if (!n) return false; if (n.id === STAY) { if (led) { const g = guide; unled(); guide = null; if (g) F.v = [0, 0, 0]; if (F.journey || X) stop(); } return false; } led = n; guide = null; showList(false); showBook(false); showGlass(false); keep(); return true; }
  function leading() {
    if (!led || X || wait || asked || guide || rise || coming || gone) return; const s = SHOWS[led.id];
    if (led.fin && (s.on || s.place)) return;          // (its ground says when it is there: ledOn)
    if (led.fin) { const l = led; led = null; quiet = clock + 60; keep(); onLed?.(l); return; }          // (and no words of the ship's over it, till a hand moves)
    if (s.sight) { const w = whose(s.sight); if (sys.id === w.id && offTo(w) < 1e-3) { led.fin = true; return; } target = '*' + s.sight; return go(); }
    if (sys !== sol) { target = '*sol'; return go(); }
    const b = sys.by[bodyOf(s)]; if (F.journey?.to === b.id) return;
    if (F.journey || len(sub(b.at, at())) > standOff(b) * 1.31) { target = b.id; return go(); }
    if (F.near !== b.id) { F.rel = sub(at(), b.at); F.near = b.id; F.v = [0, 0, 0]; F.orbit = null; }
    led.fin = true; target = null; if (s.deep) return sink(b);
    if (s.on || s.place) return homeward(s.place ? DOWN[s.place === 'island' ? 'home' : s.place] : { lat: s.lat, lon: s.lon, on: b.id === 'earth' ? null : b, say: `down to ${s.name}` });
    const v = vantage(sys, s), high = len(F.rel); guide = { view: s, t: 0, a: Math.acos(clamp(dot(unit(F.rel), unit(v.rel)), -1, 1)), from: unit(F.rel), high, T: 0 }; guide.T = 6 + 3.2 * guide.a + 1.2 * Math.abs(Math.log(high / len(v.rel))); F.thr = 0; F.orbit = null; F.v = [0, 0, 0];
  }
  // round to the side it is best seen from; the world keeps turning under it meanwhile
  function guidedTo(dt) {
    const g = guide, b = sys.by[F.near], v = vantage(sys, g.view), r1 = len(v.rel), to9 = unit(v.rel); g.t += dt; const u = clamp(g.t / g.T, 0, 1), e = u * u * u * (u * (6 * u - 15) + 10); let from9 = g.from, a = g.a, s = Math.sin(a);
    if (s < 1e-3 && a > 1) { from9 = unit(add(from9, unit(cross(from9, [0.3, 1, 0.2])), 0.02)); a = Math.acos(clamp(dot(from9, to9), -1, 1)); s = Math.sin(a); }          // (from right across: any way round)
    const dir = s < 1e-4 ? to9 : unit(from9.map((x, i) => (x * Math.sin((1 - e) * a) + to9[i] * Math.sin(e * a)) / s)), was = F.rel; F.rel = dir.map((x) => x * Math.exp(Math.log(g.high) + (Math.log(r1) - Math.log(g.high)) * e));
    const way = sub(F.rel, was), in9 = u > 0.35 ? v.look : unit(add(dir.map((x) => -x), len(way) > 1e-6 ? unit(way) : [0, 0, 0], 0.4)); F.eye = slerp(F.eye, looking(in9, u > 0.35 ? v.up : turned(F.eye, [0, 1, 0])), ease(1.4, dt)); F.q = slerp(F.q, shipFor(F.eye), ease(2, dt));
    F.push += (0.5 * (1 - u) - F.push) * ease(3, dt); F.bank *= 1 - ease(3, dt); F.v = [0, 0, 0]; if (u >= 1) guide = null; void b;
  }
  function guidedIn(dt) {
    const g = guide, b = g.b; g.t += dt; const u = clamp(g.t / g.T, 0, 1), e = u * u * (3 - 2 * u), f = sys.turn(b), G = groundWay(f, g.d.lat, g.d.lon), s = Math.sin(g.a), dir = s < 1e-4 ? G.up : unit(g.from.map((x, i) => (x * Math.sin((1 - e) * g.a) + G.up[i] * Math.sin(e * g.a)) / s));
    const high = Math.exp(Math.log(g.high) + (Math.log(g.stop) - Math.log(g.high)) * e ** 1.3), was = F.rel; F.rel = dir.map((x) => x * (levelAt(b, f, dir) + high)); const way = sub(F.rel, was); if (len(way) > 1e-6) { const w = unit(add(unit(way), dir, u < 0.75 ? -0.12 : 0.05)), on = unit(sub(turned(F.eye, [0, 0, -1]), dir.map((x) => x * dot(turned(F.eye, [0, 0, -1]), dir)))); F.eye = slerp(F.eye, looking(u < 0.8 ? w : unit(add(on, dir, -0.18)), dir), ease(1.7, dt)); F.q = slerp(F.q, shipFor(F.eye), ease(2.2, dt)); }
    F.push += (0.8 - F.push) * ease(3, dt); F.bank *= 1 - ease(3, dt); F.v = way.map((x) => x / Math.max(dt, 1e-3)); if (u >= 1) { guide = null; F.v = turned(F.q, [0, 0, 1]).map((x) => x * 0.8); say(`over ${the(b.name)}'s clouds · there is no ground under them · fly down`, 8); }
  }
  // (what waited for the ground goes down with them: ../view.js says it there)
  const ledOn = () => { const l = led?.fin ? led : null; led = null; return l ? { led: { id: l.id, say: l.say } } : {}; };
  // the ground under it is lit as it comes, and it is let down there
  function downOn(b) {
    if (sys !== sol && !worldAt(groundKey())) meet(sys.id, pages.get(sys.id).S); haze();
    const f = sys.turn(b), u = unit(F.rel), c = (k) => dot(u, [f[k], f[k + 1], f[k + 2]]), lat = Math.asin(clamp(c(6), -1, 1)) * 180 / Math.PI, lon = Math.atan2(c(3), c(0)) * 180 / Math.PI, e = eyeBack(groundWay(f, lat, lon), F.eye), thr = F.thr; coming = 1e-3; F.thr = 0; F.v = [0, 0, 0]; F.orbit = null; const L9 = ledOn(); keep(); onGround({ ...e, lat, lon, thr, kind: F.kind, ...L9, ...(b === earth ? {} : { body: groundKey() }) });
  }
  function keep() { sinceSave = 0; if (wait) return; try { const f = keepFlight(F); storage?.setItem?.(SPACE_KEY, JSON.stringify({ v: 1, in: !gone, flight: f, target, ...(led ? { led: { id: led.id, say: led.say } } : {}), star: X ? X.from : sys.id, at: Date.now(), ...(X ? { cross: { to: X.id, from: X.from, ticket: X.k.ticket || '' } } : {}) })); ; if (F.journey && !gone) storage?.setItem?.(SHIP_KEY, JSON.stringify({ to: sys.by[F.journey.to].name, due: Date.now() + F.journey.arrives - ms })); else storage?.removeItem?.(SHIP_KEY); } catch { /* it is still flown */ } }
  let again = () => {}, rise = null, fell = null, rough = 0, gone = false, homing = false, braked = false, turnedBack = false;

  // ---- THE VOYAGE (voyage.mjs): what is come to on the way, the log of it, and the telescope
  const nameOf = (id) => sys.by[id]?.name || id, writeLog = (l) => { try { storage?.setItem?.(LOG_KEY, JSON.stringify(l)); } catch { /* for this visit */ } return l; };
  let log = readLog((() => { try { return storage?.getItem?.(LOG_KEY); } catch { return null; } })()), way = [], told9 = 0, back9 = null, glass = null, sideways = false;
  /** a journey under way: what will be come to, and its line in the log */
  function setOff(at0 = ms) { way = wayside(F.journey, sys, ms); told9 = passed(way, at0).length; log = writeLog(addWay(log, F.journey, sys.id)); if (!book.hidden) drawBook(); }
  function sights() { return worthALook(sys, at()).filter((x) => x.b.id !== 'earth' || F.near !== 'earth' || F.journey); }
  function showGlass(on = !glass, id = null) {
    if (!!on === !!glass && !id) return; if (on && (inAir()?.z ?? 99) < 40) { say('nothing to be seen from in here but cloud', 4); return; } if (on && (X || wait)) { say('between the stars there is nothing near enough to turn it to', 4); return; }
    if (!on) { glass = null; root.classList.remove('in-glass'); eyepiece.hidden = true; glassOpen.setAttribute('aria-pressed', 'false'); return; }
    showBook(false); showList(false); const l = sights(), first = id || [F.journey?.to, target, aim].find((x) => l.some((y) => y.b.id === x)) || (l.find((x) => x.b.kind !== 'star') || l[0])?.b.id;
    glass ||= { q: [...F.eye], fov: GLASS.wide, want: GLASS.wide, on: null, said: '', listed: '', t: 0 }; root.classList.add('in-glass'); eyepiece.hidden = false; glassOpen.setAttribute('aria-pressed', 'true'); if (first) turnGlass(first);
  }
  function turnGlass(id) { const b = sys.by[id]; if (!b || !glass) return; glass.on = id; const d = len(sub(b.at, at())); glass.want = glassFor(b.ring ? b.ring[1] : b.look?.ring ? b.look.ring[1] * b.r : b.r, d); glass.seen = 0; }
  function lookThrough(hands, dt) {
    const g = glass, l = sights(), k = g.fov / FOV, lx = hands?.look?.[0] || 0, ly = hands?.look?.[1] || 0, z = (hands?.zoom || 0) + (hands?.glass || 0), side = hands?.move?.[0] || 0;
    if (Math.hypot(lx, ly) > 0.004) g.on = null; if (lx || ly) g.q = qnorm(qmul(g.q, qmul(qaxis([0, 1, 0], lx * k * 1.6), qaxis([1, 0, 0], ly * k * 1.6))));
    if (z) g.want = clamp(g.want * Math.exp(z * 1.2), GLASS.narrow, GLASS.wide); if (Math.abs(side) < 0.3) sideways = false; else if (!sideways && l.length) { sideways = true; const i = l.findIndex((x) => x.b.id === g.on); turnGlass(l[(i + (side > 0 ? 1 : -1) + l.length) % l.length].b.id); }
    if (g.on && !sys.by[g.on]) g.on = null; g.fov *= Math.exp(Math.log(g.want / g.fov) * ease(3.2, dt));
    if (g.on) { const o = unit(sub(sys.by[g.on].at, at())), up = turned(g.q, [0, 1, 0]), to9 = looking(o, up); g.q = slerp(g.q, to9, g.seen > 1.2 ? 1 : ease(5, dt)); g.seen = Math.acos(clamp(dot(turned(g.q, [0, 0, -1]), o), -1, 1)) < 2e-5 ? 2 : g.seen; }
    // the chips, and what is said under it
    const list9 = l.map((x) => x.b.id).join() + g.on; if (list9 !== g.listed) { g.listed = list9; chips.innerHTML = l.map((x) => `<button type="button" data-see="${x.b.id}" aria-pressed="${x.b.id === g.on}">${esc(x.b.name)}</button>`).join(''); }
    if (clock > g.t) { g.t = clock + 0.4; const b = g.on ? sys.by[g.on] : null, d = b ? len(sub(b.at, at())) : 0, by = b ? before(sys, at(), b) : null, text = b ? glassWords(b, d, by) : `${Math.round(FOV / g.fov)} times as large as by eye`; if (text !== g.said) { g.said = text; caption.textContent = text; } if (b && !by && g.seen === 2 && F.journey && log[0]?.left === F.journey.left && !log[0].seen.includes(b.id)) log = writeLog([{ ...log[0], seen: [...log[0].seen, b.id] }, ...log.slice(1)]); }
  }
  // ---- the log: what has been come to on this way and what is still to come; and the ways before it
  function showBook(on = book.hidden) { book.hidden = !on; root.classList.toggle('space-listing', on || !list.hidden); if (on) { document.exitPointerLock?.(); showGlass(false); drawBook(); book.querySelector('.space-x').focus({ preventScroll: true }); } else if (book.contains(document.activeElement)) renderer.domElement.focus({ preventScroll: true }); }
  const sols = createSol().by, nameIn = (v, id) => (v.star === sys.id ? sys.by[id]?.name : v.star === 'sol' ? sols[id]?.name : null) || id;
  function drawBook() {
    const J = F.journey, ago = (v) => { const s = (ms - v.arrives) / 1000; return s < 0 ? '' : s < 86400 ? `${timeWords(s)} ago` : `${Math.floor(s / 86400)} day${s < 172800 ? '' : 's'} ago`; }, saw = (v) => (v.seen.length ? `<i>through the telescope: ${esc(v.seen.map((x) => nameIn(v, x)).join(', '))}</i>` : '');
    const now = J ? `<ol class="space-way">${[{ words: J.from ? `left ${the(nameOf(J.from))}` : 'set out', at: J.left }, ...way.map((m) => ({ words: wayWords(m, nameOf, J), at: m.at })), { words: the(nameOf(J.to)), at: J.arrives }].map((m) => `<li class="${m.at <= ms ? 'gone' : ''}"><b>${esc(m.words)}</b><small>${m.at <= ms ? (ms - m.at < 45000 ? 'now' : `${timeWords((ms - m.at) / 1000)} ago`) : `in ${timeWords((m.at - ms) / 1000)}`}</small></li>`).join('')}</ol>${log[0]?.left === J.left ? saw(log[0]) : ''}` : '';
    const old = log.filter((v) => !J || v.left !== J.left);
    book.innerHTML = `<div class="space-head"><h3>${J ? `to ${esc(the(nameOf(J.to)))}` : 'the log'}</h3><small>${J ? `${timeWords((J.arrives - ms) / 1000)} left · it goes on while you are away` : 'the ways this ship has gone'}</small><button type="button" class="space-x" data-x aria-label="close">×</button></div>${now}${old.length ? `${J ? '<div class="space-head stars"><h3>before</h3></div>' : ''}<ol class="space-way old">${old.map((v) => `<li><b>${v.from ? `${esc(the(nameIn(v, v.from)))} to ` : 'to '}${esc(the(nameIn(v, v.to)))}${v.star === 'sol' ? '' : ` · ${esc(whose(v.star)?.name || '')}`}${saw(v)}</b><small>${timeWords((v.arrives - v.left) / 1000)}${v.off ? ' · turned off' : ago(v) ? ` · ${ago(v)}` : ''}</small></li>`).join('')}</ol>` : J ? '' : '<p class="space-none">no way of any length has been flown yet: choose a far world, and go at the speed of light</p>'}`;
  }
  const onBook = (e) => { if (e.target.closest?.('[data-x]')) showBook(false); }, onBookKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); showBook(false); } }, onGlass = (e) => { const b = e.target.closest?.('[data-see],[data-near]'); if (!b || !glass) return; if (b.dataset.see) turnGlass(b.dataset.see); else if (b.dataset.near === 'x') showGlass(false); else glass.want = clamp(glass.want * (b.dataset.near === '+' ? 0.6 : 1.7), GLASS.narrow, GLASS.wide); b.blur?.(); }, onGlassOpen = () => showGlass(), onBookOpen = () => showBook();
  book.addEventListener('click', onBook); book.addEventListener('keydown', onBookKey); eyepiece.addEventListener('click', onGlass); glassOpen.addEventListener('click', onGlassOpen); bookOpen.addEventListener('click', onBookOpen);
  // aboard again on a way that went on alone: what was come to meanwhile
  if (!from && F.journey) { sys.update(ms); const was = clamp(ms - Math.max(0, Date.now() - (Number(kept?.at) || Date.now())), F.journey.left, ms); if (log[0]?.left === F.journey.left) { way = wayside(F.journey, sys, ms); told9 = passed(way, ms).length; } else setOff(); back9 = { words: backWords(F.journey, way, was, ms, nameOf), min: Math.round((Math.min(ms, F.journey.arrives) - was) / 60000), t: performance.now() }; }
  // what is come to on the way down, each said once; and the depth where the ship turns back
  function falling(p) {
    const g = inAir(p); if (!g) { fell = null; return; } if (fell?.id !== g.b.id) fell = { id: g.b.id, L: fallOf(g.b.id), i: 0, warned: false }; if (rise) return; if (g.bar < fell.L[0][0] * 0.5) { fell.i = 0; fell.warned = false; }
    while (fell.i < fell.L.length && g.bar > (fell.L[fell.i + 1]?.[0] ?? Infinity)) fell.i++;
    if (fell.i < fell.L.length && g.bar >= fell.L[fell.i][0]) say(fell.L[fell.i++][1], 9);
    else if (!fell.warned && g.bar > 19) { fell.warned = true; say('the hull groans: it is made for 22 times the weight of the air at home, and no more', 8); }
    if (F.low) { say('as deep as the ship goes. It turns back by itself', 8); climb(g.z + (g.b.deep * 0.22)); }
  }
  function voyage() {          // each thing as it is come to
    const n = passed(way, ms).length; if (n > told9) { told9 = n; if (F.journey) say(wayWords(way[n - 1], nameOf, F.journey), 9); if (!book.hidden) drawBook(); }
    if (!book.hidden && clock > bookAt) { bookAt = clock + 10; const y = book.scrollTop, x = document.activeElement?.matches?.('.space-book .space-x'); drawBook(); book.scrollTop = y; if (x) book.querySelector('.space-x').focus({ preventScroll: true }); }
  }
  let bookAt = 0;

  const V = new THREE.Vector3(), IQ = new THREE.Quaternion(), WHITE = new THREE.Color(1, 1, 1);
  function labels(w, h) {
    const p = at(), k = 1 / Math.tan(camera.fov * Math.PI / 360), rows = []; IQ.copy(camera.quaternion).invert();
    const muffled = sys.by[F.near]?.deep && !F.journey && !X && !wait && highOver(sys, sys.by[F.near], p) < 70, dip = sys.by[F.near]?.deep && !F.journey && !X && !wait ? highOver(sys, sys.by[F.near], p) : Infinity, floor9 = dip < 6000 ? { up: upAt(sys.by[F.near], sys.turn(sys.by[F.near]), F.rel), low: -Math.sqrt(2 * Math.max(0, dip) / sys.by[F.near].r) } : null, bodies = X || wait || muffled || (dawn && dawn.t < 0) || len(p) > 3000 * AU * Math.sqrt(sys.star.L || 1) ? [] : sys.list, seen = [];
    if (muffled) starAim = null; else if (dawn) starAim = null; else if (!X && !wait) lookStars(p); for (const t of new Set([target, starAim && '*' + starAim])) { const s = starOf(t); if (s && s.id !== sys.id) { const o = sub(s.p, place()), l = len(o) || 1; seen.push({ id: t, name: s.name, r: 0, parent: null, at: add(p, o.map((x) => x / l), l * PC) }); } }
    for (const b of [...bodies, ...seen]) {
      const o = sub(b.at, p), d = len(o); if (floor9 && b.id !== F.near && dot(o, floor9.up) < floor9.low * d) continue; V.set(...o).divideScalar(d).applyQuaternion(IQ);
      const px = b.r / d * k * h, x = (V.x / -V.z * k / camera.aspect + 1) / 2 * w, y = (1 - V.y / -V.z * k) / 2 * h, on = V.z < -0.05 && x > -20 && x < w + 20 && y > -20 && y < h + 20;
      rows.push({ b, d, px, x, y, on, off: Math.acos(clamp(-V.z, -1, 1)), dir: [V.x, V.y], wide: sys.by[b.parent] && b.parent !== 'sun' ? len(sub(b.at, sys.by[b.parent].at)) / d * (glass ? FOV / glass.fov : 1) : 9 });
    }
    // is it behind a nearer world?
    const behind = (r) => rows.some((s) => s !== r && s.d < r.d && s.px > 8 && Math.hypot(s.x - r.x, s.y - r.y) < s.px * 0.97 && s.on);
    aim = null; let best = 0.055;
    const unseen = (r) => !!dawn && r.b.id[0] !== '*' && (dawn.of(r.b) < 0.5 || (r.b === sys.star && dawn.round < 0.3));          // (what the first light has not come to has no name yet)
    for (const r of rows) if (r.on && r.b.id[0] !== '*' && !behind(r) && !unseen(r)) { const o = Math.max(0, r.off - r.b.r / r.d); if (o < best && r.px < h * 0.45) { best = o; aim = r.b.id; } }
    if (!aim && starAim && !X && !wait) { const s = rows.find((r) => r.b.id === '*' + starAim); if (s && !behind(s)) aim = s.b.id; }
    const show = rows.filter((r) => r.on && !unseen(r) && !(glass && r.b.id === glass.on) && r.px < h * 0.4 && ((r.b.id === target && !(r.b.id[0] === '*' && behind(r))) || r.b.id === aim || (dawn?.just(r.b) && !behind(r)) || (r.b.id[0] !== '*' && r.wide > 0.05 && !behind(r)))).sort((a, b) => (b.b.id === target) - (a.b.id === target) || (b.b.id === aim) - (a.b.id === aim) || (b.b.parent === 'sun' || !b.b.parent) - (a.b.parent === 'sun' || !a.b.parent) || b.b.r - a.b.r), put = [];
    for (const r of show) { const x = r.x, y = r.y + r.px + 9; if (put.length < 16 && !put.some((q) => Math.abs(q.lx - x) < 74 && Math.abs(q.ly - y) < 26)) { r.lx = x; r.ly = y; put.push(r); } }
    while (pool.length < put.length) { const e = document.createElement('span'); names.append(e); pool.push({ e, text: '' }); }
    pool.forEach((o, i) => { const r = put[i]; if (!r) { if (!o.e.hidden) o.e.hidden = true; return; } const full = r.b.id === target || r.b.id === aim, text = full ? `${r.b.name}\n${farWords(Math.max(0, r.d - r.b.r))}` : r.b.name; if (o.text !== text) { o.text = text; o.e.textContent = text; } o.e.hidden = false; o.e.classList.toggle('on', full); o.e.style.transform = `translate(${r.lx.toFixed(1)}px, ${r.ly.toFixed(1)}px) translateX(-50%)`; });
    const T = rows.find((r) => r.b.id === target);
    mark.hidden = !!glass || !(T && T.on && T.px < h * 0.4); if (!mark.hidden) { const s = Math.max(26, 2 * T.px + 16); mark.style.transform = `translate(${(T.x - s / 2).toFixed(1)}px, ${(T.y - s / 2).toFixed(1)}px)`; mark.style.width = mark.style.height = `${s.toFixed(0)}px`; }
    to.hidden = !!glass || !(T && !T.on); if (!to.hidden) { const a = Math.atan2(-T.dir[1], T.dir[0]), m = Math.min(w, h) * 0.3; to.style.transform = `translate(${(w / 2 + Math.cos(a) * m).toFixed(1)}px, ${(h / 2 + Math.sin(a) * m).toFixed(1)}px) rotate(${a.toFixed(3)}rad)`; }
  }
  // the star it looks at: among those the eye can see, the one nearest the middle, a bright one sooner
  function lookStars() {
    if (clock < starLook) return; starLook = clock + 0.12; const f = turned([camera.quaternion.x, camera.quaternion.y, camera.quaternion.z, camera.quaternion.w], [0, 0, -1]), e = place(); let best = 0.03; starAim = null;
    if (!eyes) { const all = places(); eyes = new Float32Array(4 * all.length + 4); all.forEach((s, i) => { eyes.set([s[1], s[2], s[3], starAt(i).M], 4 * i); }); eyes.set([0, 0, 0, 4.83], 4 * all.length); }
    for (let i = 0; i < eyes.length; i += 4) { const x = eyes[i] - e[0], y = eyes[i + 1] - e[1], z = eyes[i + 2] - e[2], l = Math.sqrt(x * x + y * y + z * z), k = (x * f[0] + y * f[1] + z * f[2]) / l; if (k < 0.9995 || l < 1e-3) continue; const m = eyes[i + 3] + 5 * Math.log10(l) - 5; if (m > 6.3) continue; const o = Math.acos(Math.min(1, k)) + 0.0025 * Math.max(0, m); if (o < best) { best = o; starAim = i / 4 < places().length ? places()[i / 4][0] : 'sol'; } }
    if (starAim === sys.id) starAim = null;
  }
  let eyes = null;
  // what it is by: the world whose pull rules there; out between the planets, the nearest
  const beside = (p) => { const b = sys.by[F.near]; return b === sys.star && gap(b, p) > 60 * b.r ? nearest(sys, p) : { b, high: gap(b, p) }; };
  function line() {
    if (wait) return `${whose(wait.at).name}${sight(wait.at) ? '' : ' · its worlds are being found again'}`;
    if (X) { const c = X.c; if (touch) return `to ${the(X.name)} · ${c.part === 'in' ? 'coming in' : X.k.ready ? `${lyWords(c.L - c.gone)} left` : X.made >= 1 ? 'its worlds have formed' : `its worlds form · ${Math.floor(X.made * 100)}%`}`; return `to ${the(X.name)} · ${c.part === 'in' ? 'coming in' : `${lyWords(c.L - c.gone)} left`}${X.k.ready ? '' : c.part === 'in' ? '' : X.made >= 1 ? ' · its worlds have formed' : ` · its worlds are ${X.made < 0.3 ? 'gathering' : X.made < 0.75 ? 'forming' : 'nearly there'} · ${Math.floor(X.made * 100)}%`}`; }
    if (dawn?.held) return `${sys.name} · ${dawn.lit ? `the light has reached ${dawn.lit === dawn.many ? 'all' : dawn.lit} of ${dawn.lit === dawn.many ? `its ${dawn.many}` : dawn.many} worlds` : 'its worlds are still dark'}`;
    const p = at(), J = F.journey, N = beside(p);
    if (J) { const a = along(J, ms); return `to ${the(sys.by[J.to].name)} · ${clockWords(a.left)} · ${farWords(a.rest)} left · ${speedWords(a.v)}`; }
    const g = inAir(p); if (g && touch) return `${Math.round(Math.abs(g.z))} km ${g.z >= 0 ? 'over the clouds' : 'down'} · ${airWords(g.b.id, g.z, g.lat).split(' · ').slice(0, 2).join(' · ')}`; if (g) return `${g.z >= 0 ? `${Math.round(g.z)} km over` : `${Math.round(-g.z)} km down in`} ${the(g.b.name)}'s clouds · ${airWords(g.b.id, g.z, g.lat)}`;
    const v = guide ? len(F.v) : F.orbit && F.idle > 1.2 ? orbitSpeed(F, sys) : len(F.v), where = `${farWords(N.high)} from ${the(N.b.name)}`;
    return `${where} · ${F.orbit && F.orbit.in > 0.5 ? 'going round it at ' : ''}${speedWords(v)}`;
  }
  function hint() {
    if (!list.hidden) return '';
    if (glass) return touch ? 'drag to turn it · choose a world below' : `${key('left')} and ${key('right')} to the next world · the wheel, closer · ${key('fly')} puts it down`;
    if (wait) return ''; if (X) return touch ? '' : `look about · ${key('board')} for the list turns the way · ${key('back')} turns round`;
    const J = F.journey; if (J) return touch ? '' : `look about · ${key('fly')} the telescope · ${key('mode')} the log · ${key('board')} for the list turns the way · ${key('back')} comes out of the light`;
    if (guide || (clock < quiet && F.idle > 0)) return '';
    const a = aim && aim !== target && !touch ? `click for ${called(aim)} · ` : '';
    return touch ? 'a thumb on the left flies it · on the right it turns' : `${a}${target ? `${goKey()} goes to ${called(target)} · ` : ''}${key('forward')} flies · it turns where you look · 1 to 9 the throttle · ${key('back')} brakes · ${key('board')} where to`;
  }
  /** One frame. inp: the hands (or null: it waits); o: { dt, zoom, w, h, throttleTo } */
  function frame(inp, { dt, zoom: z = 0, w, h, paused = false, seat = null }) {
    if (gone) return; clock += dt; ms = when(); sys.update(ms); if (onward && sys === sol && !X && !wait && !asked && !F.journey && !guide) { const h = onward; onward = null; choose(h); }
    root.classList.toggle('in-cross', !!X); root.classList.toggle('in-dawn', !!dawn?.held);
    const S = KIND[F.kind];
    if (inp && !paused) {
      if (inp.board) { showGlass(false); showBook(false); showList(); } if (inp.flyToggle) showGlass(); if (inp.modeToggle) showBook();
      const hands = glass && !X ? { look: [0, 0], move: [0, 0] } : list.hidden && book.hidden ? inp : { look: [0, 0], move: [0, 0] }, back = (hands.move?.[1] || 0) < -0.3; if (!back) braked = false; else if (F.journey || X) braked = true;
      if (hands.attackPressed && aim) { unled(); choose(aim); }
      if ((F.journey || (X && !turnedBack)) && back) { turnedBack = !!X; unled(); stop(); } if (!back) turnedBack = false;
      if (guide && (back || Math.abs(hands.move?.[0] || 0) > 0.3 || hands.move?.[1] > 0.3)) { guide = null; F.v = [0, 0, 0]; unled(); }
      if (F.thr >= 9.99) { F.thr = 9; if (target) go(); else { F.thr = 9; say(`the light needs somewhere to go · ${touch ? 'where to' : key('board')} lists the worlds`, 5); } }
      if (rise) { stepLook(hands); rising(dt); }
      else if (coming) { coming += dt; stepLook(hands); }                   // the ground under it is being lit: it waits in the haze over it
      else if (guide) { stepLook(hands); guided(dt); }
      else stepFlight(F, sys, { look: hands.look, move: braked ? [0, 0] : hands.move, up: hands.up, down: hands.down, sprint: hands.sprintHeld ?? hands.sprint }, dt, { turn: S.turn || 2 });
      if (F.thr > 9 && F.thr < 9.9 && !(hands.sprintHeld ?? hands.sprint)) F.thr = 9;
    }
    if (inp && !paused) leading(); if (dawn && dawn.t >= 0 && !paused) dawning(dt);
    // ---- the way
    let a = null;
    if (!wait && queue.length && queue[0][0] !== (X || sys).id && queue[0][0] !== sys.id) queue.shift(); else if (queue.length && queue[0][0] === sys.id) { const q = queue.shift(); sky.face(q[1], q[2]); }
    if (X) { a = crossing(dt); if (a) { const want = looking(a.way, a.up || turned(F.eye, [0, 1, 0])); F.q = slerp(F.q, shipFor(want), ease(2.4, dt)); if (a.gone < C) F.eye = slerp(F.eye, want, ease(a.world ? 5 : 2.6, dt)); F.push += (1.2 - F.push) * ease(3, dt); F.bank *= 1 - ease(3, dt); a.way = a.along; } }
    if (F.journey) {
      a = along(F.journey, ms); F.at = a.at;
      if (a.done) { const b = sys.by[F.journey.to]; arrive(F); F.eye = looking(sub(b.at, at()), [0, 1, 0]); F.q = shipFor(F.eye); target = null; a = null; armed = true; if (back9?.words) { say(back9.words, 14); back9.words = ''; } else say(`${the(b.name)}`, 5); way = []; told9 = 0; if (!book.hidden) drawBook(); const on9 = onward; onward = null; keep(); if (on9 && b === earth) { homeward(DOWN[on9]); } }
      else { const want = looking(a.way, turned(F.eye, [0, 1, 0])); F.q = slerp(F.q, shipFor(want), ease(2.4, dt)); if (!a.begun || a.gone < C) F.eye = slerp(F.eye, want, ease(2.6, dt)); F.push += (1.2 - F.push) * ease(3, dt); F.bank *= 1 - ease(3, dt); }
    }
    const inLight = a && X ? X.c.v * X.c.calm : a ? clamp(Math.min(1, a.v / C * 1.05) + (a.begun ? 0 : 0.12 * clamp(1 - (F.journey.left - ms) / 1800, 0, 1)), 0, 1) : 0; light += (inLight - light) * (dt > 0 ? ease(inLight > light ? 5 : 3.2, dt) : 1);
    // ---- home again
    const p = at();
    if (F.near === 'earth' && !F.journey) {
      const high = len(F.rel) - earth.r, G = G0(), off = Math.acos(clamp(dot(unit(F.rel), G.up), -1, 1)); if (high > 22) armed = true;
      if (armed && high < HOME && off < HOME_WIDE) { const e = eyeBack(G, F.eye); gone = homing = true; const L9 = ledOn(); keep(); veil.style.opacity = 1; onHome({ ...e, thr: F.thr, kind: F.kind, ...L9 }); return; }
      // …or down anywhere else on the Earth (../earth/): where nobody has been, the ground is lit as the ship comes to it
      if (armed && high < HOME && !guide && !coming) downOn(earth);
    } else if (groundKey() && !F.journey && !X && !wait) {          // …or on another world whose ground is known (../worlds/)
      const b = sys.by[F.near], high = len(F.rel) - b.r; if (high > 22) armed = true;
      if (armed && high < HOME && !coming && !guide) downOn(b);
    } else if (sys.by[F.near]?.deep && !F.journey && !X && !wait) falling(p);
    else if (F.low && clock > sayLow) { sayLow = clock + 14; const b = nearest(sys, p).b; say(b.still ? `${the(b.name)} · nothing that goes much nearer comes back, light too` : b.solid ? `${the(b.name)} · ${b.comet ? 'a heap of ice and black dust, too small and loose to stand a ship on' : 'its ground is unlit: nobody has come down on it yet'}` : `${the(b.name)} has no ground to come down on`, 6); }
    if (glass && X) showGlass(false); if (F.journey) { voyage(); if (back9?.words && clock > 2) { say(back9.words, 14); back9.words = ''; } }
    // ---- the eye, behind the ship
    zoom = Math.max(z || 0, S.view); const aspect = w / h, wantFov = FOV + 8 * F.thr / 9 + 16 * light; fov += (wantFov - fov) * ease(4, dt); camera.fov = fov; camera.aspect = aspect; camera.near = Math.max(0.1, zoom * 0.02); camera.far = 4000 + zoom * 10; camera.updateProjectionMatrix();
    camera.quaternion.set(...F.eye); const off = turned(F.eye, [0, zoom * 0.22, zoom]); camera.position.set(0, 0, 0); camera.updateMatrixWorld();
    // the ship is shaken a little at the light's edge, and stands still in it
    const sh3 = Math.sin(light * Math.PI) * 0.012 * S.length; hull.position.set(-off[0] + sh3 * Math.sin(clock * 61), -off[1] + sh3 * Math.sin(clock * 47 + 1), -off[2]);
    if (rough > 0.01) { const n9 = (a, b) => Math.sin(clock * a + b) * Math.sin(clock * a * 0.37 + 2 * b); hull.position.x += rough * S.length * 0.022 * n9(3.1, 1); hull.position.y += rough * S.length * 0.034 * n9(2.3, 4); }
    const q = qmul(F.q, qaxis([0, 0, 1], F.bank + rough * 0.06 * Math.sin(clock * 1.7) * Math.sin(clock * 0.61 + 1))); hull.quaternion.set(...q);
    // from its pilot's seat (../ships/seat.js): the eye is in the ship, leans as it leans, and turns as the head does
    if (seat) {
      camera.near = 0.06; camera.updateProjectionMatrix(); const o = turned(q, seat.eye); hull.position.set(-o[0], -o[1], -o[2]);
      camera.quaternion.set(...qmul(qmul(F.eye, qaxis([0, 0, 1], -F.bank * seat.lean)), qmul(qaxis([0, 1, 0], seat.yaw), qaxis([1, 0, 0], seat.pitch)))); camera.updateMatrixWorld();
    }
    sh.thr = F.thr; sh.thrust = F.push; art.update(sh, { t: clock, dt, aboard: true, night: 0.6 });
    // ---- its light: the Sun's, as much of it as is in sight; the world it is by; the light's own glow
    const N = nearest(sys, p), deep = sky.read.deep?.id && highOver(sys, sys.by[sky.read.deep.id], p) < 6000 ? sky.read.deep : null, seen = (deep ? (deep.k > 0 ? deep.sun + ((deep.sunE ?? 1) - deep.sun) * deep.k : deep.sun) : sys.sunSeen(p, null)) / (1 + (len(p) / (400 * AU * Math.sqrt(sys.star.L || 1))) ** 1.5), s = unit(p).map((x) => -x), nb = N.b === sys.star ? null : N.b;
    sunL.position.set(...s).multiplyScalar(100); sunL.intensity = 3.4 * seen; { const hu = sys.star.hue || [1, 1, 1]; sunL.color.setRGB(hu[0], 0.9 * hu[1], 0.79 * hu[2]); }
    if (nb) { const o = sub(nb.at, p), d = len(o), lit = Math.max(0, 1 + dot(unit(o).map((x) => -x), unit(nb.at).map((x) => -x))) / 2, m = sky.read.rows?.find((r) => r.b === nb)?.W?.mean || [0.3, 0.3, 0.3], t = Math.max(...m); shine.position.set(...unit(o)).multiplyScalar(100); shine.color.setRGB(m[0] / t, m[1] / t, m[2] / t).lerp(WHITE, 0.3); shine.intensity = 5 * t * (nb.r / d) ** 2 * lit ** 1.5; } else shine.intensity = 0;
    if (deep?.k > 0) { const l = deep.light, m = Math.max(...l, 1e-3), f = deep.flash || 0; fill.color.setRGB(l[0] / m, l[1] / m, l[2] / m).lerp(WHITE, 0.25 + 0.6 * Math.min(1, f)); fill9 = deep.k * (0.75 * Math.min(1, m) + 1.6 * f); rough += ((airOf(deep.id) ? Math.min(1, barAt(airOf(deep.id), deep.high)) : 0) * (0.25 + 0.75 * deep.inCloud) * Math.min(1, 0.3 + len(F.v)) - rough) * ease(1.5, dt); } else { fill.color.setHex(0xbcc8ff); fill9 = 0; rough = 0; }
    glow.position.copy(hull.position).addScaledVector(V.set(...aheadOf(F.q)), S.length * 1.2); glow.intensity = 1.6 * light; fill.intensity = 0.06 + 0.5 * light + fill9;
    const ek = 0.10 + 0.75 * seen + 0.25 * Math.min(1, shine.intensity) + 0.3 * light; if (Math.abs(ek - envK) > 0.02) { envK = ek; for (const x of mats) x.m.envMapIntensity = x.k * ek; }
    // ---- among a planet's rings: their ice
    { const R = F.journey || X ? { gap: Infinity } : ringNear(sys, p), b = R.b; let on = false; if (R.gap < 4) { const k = b.ring || [b.look.ring[0] * b.r, b.look.ring[1] * b.r]; on = ice.update(sub(p, b.at), sys.turn(b), k, ringFull(b), b.id === 'saturn' ? [0.95, 0.86, 0.74] : [0.9, 0.9, 0.92]); const off9 = on && ice.push(hull.position.toArray(), Math.min(6, S.length * 0.4)); if (off9) { const l = len(off9), n = unit(off9), s = dot(F.v, n); F.rel = add(F.rel, n, Math.min(l, 40 * dt) / 1000); if (s < 0) F.v = add(F.v, n, -s); } if (on && ice.read() > 20 && clock - ringSay > 90) { ringSay = clock; say(`among ${the(b.name)}'s rings · ice, from grains to the size of a house`, 6); } } if (!on) ice.hide(); }
    // ---- the picture
    if (glass) {          // through the telescope: only the sky, and each world as it was when the light one sees left it
      lookThrough(inp && !paused ? inp : null, dt); const b = glass.on ? sys.by[glass.on] : null, fam = (id) => (sys.by[id]?.parent && sys.by[id].parent !== 'sun' ? sys.by[id].parent : id), late = b && b !== sys.star && len(sub(b.at, p)) > 2 * C && (F.at || fam(F.near) !== fam(b.id)) ? { id: b.id, ms: seenAt(ms, len(sub(b.at, p))) } : null;
      camera.fov = glass.fov; camera.near = 0.1; camera.updateProjectionMatrix(); if (late) { sys.update(ms, late); if (glass.seen === 2) glass.q = looking(unit(sub(b.at, p)), turned(glass.q, [0, 1, 0])); }
      camera.quaternion.set(...glass.q); camera.updateMatrixWorld();
      again = (d = 0) => { sky.draw(sys, p, camera, { dt: d, light: 0, way: null, t: clock, glass: glass?.on || '' }); }; again(dt); labels(w, h); if (late) sys.update(ms);
      veil.style.opacity = 0; if ((sinceSave += dt) > 4) keep(); return;
    }
    again = (d = 0) => { sky.draw(sys, p, camera, { dt: d, light, way: a ? a.way : light > 0.01 ? aheadOf(F.q) : null, t: clock, from: X ? place() : null, v: F.v }); renderer.clearDepth(); renderer.render(scene, camera); };
    again(dt);
    labels(w, h); veil.style.opacity = Math.max(coming ? Math.min(0.86, coming * 0.7) : 0, wait ? 0.25 : 0, 1 - clock / 1.6).toFixed(3); if (!list.hidden && clock > listAt && !document.activeElement?.matches?.('.space-find')) { listAt = clock + 5; const f = document.activeElement?.dataset?.to; draw(); if (f) list.querySelector(`[data-to="${f}"]`)?.focus({ preventScroll: true }); }
    if ((sinceSave += dt) > 4) keep();
  }
  // while it is taken home the eye may still look about a little
  const stepLook = (i) => { if (i.look?.[0] || i.look?.[1]) F.eye = qmul(F.eye, qmul(qaxis([0, 1, 0], i.look[0]), qaxis([1, 0, 0], i.look[1]))); };
  /** the ground would not come: it flies on, from higher up */
  function back() { gone = homing = false; coming = 0; F.rel = unit(F.rel).map((x) => x * (sys.by[F.near].r + 60)); F.v = [0, 0, 0]; F.thr = 0; armed = true; }
  /** left behind. forget: false where the page is closed while it flies (it is there again next time) */
  function dispose({ stay = false } = {}) {
    gone = !stay; keep(); gone = true; list.removeEventListener('click', onList); list.removeEventListener('input', onFind); brush.stop(); X?.gather?.dispose(); list.removeEventListener('keydown', onKey); open.removeEventListener('click', onOpen); hud.remove(); list.remove(); open.remove(); for (const e of [eyepiece, glassOpen, bookOpen, book]) e.remove(); root.classList.remove('in-glass', 'in-cross', 'in-dawn', 'space-listing');
    if (figure) hull.remove(figure.group); for (const x of mats) x.m.envMapIntensity = x.k; art.dispose(); env.dispose(); ice.dispose(); sky.dispose(); renderer.autoClear = true;
  }
  const thrustOf = () => (F.journey || X ? 1 : clamp(F.thr / 10, 0, 1));          // how hard the ship pushes, for its hum (heard.js)
  let fill9 = 0;
  if (back0) again0();
  if (up) { const k = { S: up.page, lit: 1, ready: true, ticket: '' }, mine = sys; pages.set(sys.id, k); paint({ id: sys.id, sys, k }, false); setTimeout(() => { if (!gone && sys === mine && !X) paint({ id: sys.id, sys, k }, true, 12); }, 6000); }
  return { frame, back, again: () => again(1e-6), dispose, hint, line, ship, wear, act, get deed() { return deed(); }, get still() { return !!(F.journey || X || wait || guide || coming || rise); }, get art() { return art; }, env: env.texture, choose: (id) => { unled(); choose(id); }, go, lead, get led() { return led; }, showList, camera, sh, flight: F, get sys() { return sys; }, get cross() { return X; }, get dawn() { return dawn; }, set thr(v) { if ((F.journey || X) && v < 9.5) stop(); F.thr = clamp(v, 0, 10); }, get thr() { return F.journey || X ? 10 : F.thr; }, get light() { return light; }, get homing() { return homing || coming > 0; }, get listing() { return !list.hidden || !book.hidden; }, get glass() { return !!glass; }, showGlass, showBook,
    /** what is heard there: the wind of a giant's air, and its thunder, late by as long as the sound takes */
    hear: (dt) => { if (dawn) return { wind: 0, boom: 0, notes: dawn.heard(), on: true, hull: thrustOf() }; const g = inAir(), D = sky.read.deep; let boom = 0; for (const x of D?.thunder || []) { x.after -= dt; if (x.after <= 0) boom = Math.max(boom, x.near); } if (D?.thunder?.length) D.thunder = D.thunder.filter((x) => x.after > 0); if (!g) return { wind: 0, boom: 0, hull: thrustOf(), ...(sys.cap ? { P: sys.cap.P, ms, near: clamp(9000 / Math.max(1, len(F.rel)), 0.12, 1) ** 0.4 } : {}) }; const w = Math.min(1, g.bar / 1.5) ** 0.5; return { wind: w * (0.22 + 0.4 * rough + 0.25 * Math.min(1, len(F.v) / 2)), boom: boom * w, hull: thrustOf() * 0.6 }; },
    /** what its AI is told of the way: what has been come to, what comes next, whether they have just come back */
    voyage: () => { if (!F.journey && !glass && !(back9 && performance.now() - back9.t < 600000 && back9.min >= 1)) return null; const l = passed(way, ms), n = nextOf(way, ms), short = (m) => ({ k: m.k, ...(m.id ? { id: m.id } : {}), ...(m.in ? { in: true } : {}), min: Math.round(Math.abs(m.at - ms) / 60000) }); return { from: F.journey?.from || '', past: l.slice(-3).map(short), next: n ? short(n) : null, glass: glass?.on || '', away: back9 && performance.now() - back9.t < 600000 ? back9.min : 0 }; },
    read: () => ({ star: { id: sys.id, name: sys.id === 'sol' ? 'the Sun' : sys.name, by: beside(at()).b.name, t: beside(at()).b.look?.t || '', own: beside(at()).b.look?.own || '', sight: sys.sight ? sys.id : '', ...(newly?.id === sys.id && performance.now() - newly.at < 900000 ? { first: true } : {}) }, cross: X ? { to: X.id, name: X.name, made: X.made, part: X.c.part, m: X.c.m, ready: X.k.ready, first: X.first, great: !!X.sight } : null, near: F.near, far: len(F.rel) / sys.by[F.near].r, phase: sys === sol && F.near !== 'sun' ? phaseOf(sys.by[F.near], F.rel) : 0, spotIn: sys.sight ? Object.keys(PLACES_IN[sys.id] || {}).find((k) => offTo(sight(`${sys.id}:${k}`)) < 1e-3) || '' : '', air: (() => { const g = inAir(); if (!g) return null; const A = airOf(g.b.id), d = amongDecks(A, g.z); return { bar: g.bar, down: -g.z, warm: heatAt(A, g.z) - 273.15, wind: windAt(A, g.lat, g.z), ...d, dark: g.bar > 12, back: !!rise }; })(), high: beside(at()).high, by: beside(at()).b.id, v: len(F.v), thr: F.thr, target, aim, journey: F.journey ? { to: F.journey.to, ...along(F.journey, ms), at: undefined, way: undefined } : null, guide: !!guide, light, orbit: !!F.orbit, kind: F.kind, line: line(), at: at(), gain: sky.read.gain }) };
}
