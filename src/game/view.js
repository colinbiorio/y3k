// view.js — THE VOID, ON THE PAGE: its canvas, the eye that follows the body,
// the frame, the bar, the hands.
//
// One frame, in order: the hands are read (input.js); the eye turns; the body
// moves (body.js, in steps of its own); what it did since the last frame
// (jumped, landed, dashed, took off) becomes rings on the water; the figure
// takes its pose (figure.js); the origin is moved under the body if it has
// gone far (rings.js, rebase); the water's mirror is drawn, then the void.
//
// The eye is a third person's: it looks at the body from behind and a little
// to one side, turned by the mouse or the right stick, moved in and out by
// the wheel. It never goes under the water.
//
// The canvas, the void and the figure are made once and kept: leaving the
// world tab hands back the drawing buffers (they are large) and stops the
// frame, and coming back finds the body standing where it was left.
//
// How fine it is drawn is the void's own to decide (fine.js): the screen's own
// pixels, edges smoothed, turned down only when its own drawing is what makes
// the frames long. The page's guess at a tier (../gfx.js) is not read.
//
// What stands in the void (world.js) is built from the bar's build list (the
// five: the shelter, the house, the workshop, the tower and the hall) or with the build key (the kind last
// chosen), a few steps in front, its door toward the body.
// The body is pushed out of its walls and stands on its floor (body.js); the
// eye comes in rather than go through them; inside, the body is seen by the
// light that gets in (the hearth, the skylight, the doorway), and its steps
// make no rings on a dry floor.
//
// The body is one of five kinds (kinds.js), made by figure.js as the body
// sheet (chooser.js) says. While that sheet is open the game does not wait
// as it does under the controls: the hands are not read, the body turns to
// face the person, and the eye stands it in what the sheet leaves of the
// canvas.
import * as THREE from 'three';
import { createVoid } from './void.js';
import { bodies, createFigure } from './figure-soon.js';
export { ready } from './figure-soon.js';      // (gate.js asks, before it opens this)
import { createBody, advance, shown, shift, setMode, wish, WATER, SPRINT } from './body.js';
import { ready } from './ready.js';
import { climbBy, settleAt, settleTime, takesOver, thumbs, CLIMBS } from './thumbs.mjs';
import { createInput, wireInput, loadBindings, keyLabel, padLabel, DOES, ABOARD } from './input.js';
import { rebase } from './rings.js';
import { LIGHTS } from './lights.js';
import { loadState, saveState, ZOOM, cleanPlace } from './state.js';
import { cleanKind, cleanLook } from './kinds.js';
import { createMenu } from './menu.js';
import { createChooser, standIn } from './chooser.js';
import { ratios, createWatch, watch, rest, chosen } from './fine.js';
import { createWorld, BODY, KINDS, BUILDINGS } from './world.js';
import { createShelterArt } from './buildings/shelter.js';
import { createHouseArt } from './buildings/house.js';
import { createPlinthArt } from './buildings/plinth.js';
import { createBlueprint } from './blueprint.js';
import { glyphSvg, BAR } from './glyphs.js';
import { createWorkshopArt } from './buildings/workshop.js';
import { createTowerArt } from './buildings/tower.js';
import { createHallArt } from './buildings/hall.js';
import { SHIPS, KIND as SHIP_KIND, placeShip, stepShip, nearShip, shipGap, board, carry, leave, carryOn, setThrottle, lightLine, THROTTLE } from './ships.js';
import { GLOBE, midOf, roundOf, wentRound, comeOut } from './wrap.js';
import { createSkiffArt } from './ships/skiff.js';
import { createDartArt } from './ships/dart.js';
import { createDhowArt } from './ships/dhow.js';
import { createArkArt } from './ships/ark.js';
import { createCarrierArt } from './ships/carrier.js';
import { loadLooks, saveLooks, reshapes } from './ships/looks.js';
import { createShipyard } from './shipyard.js';
import { eyeOf, mateOf, turnHead, stepIn, paneOf } from './ships/seat.js';          // SEAT
import { createPane } from './ships/pane.js';
import { createCombat, comingAt, stepCombat, spawnBot, clearBots, sendAway, shiftCombat, chooseWeapon, nextWeapon, LEVELS, PLAYER, WEAPONS } from './combat.js';
import { createFightArt } from './fight.js';
import { createLightArt } from './light.js';
import { createIsland } from './island/island.js';
import { loadIsland, createGround } from './island/ground.js';
import { seatsNear, trunksNear } from './island/life.js';
import { STORM, createWeather } from './weather.js';
import { createWeatherArt } from './weather-art.js';
import { createRain } from './things/rain.js';
import { nearest as nearestOf, ray as rayOf } from './things/hull.js';
import { blockCells } from './island/rocks.js';
import { engineCmd } from '../own-brain.js';
import { SIGHTS, WORLD_GROUND, hourAt, wayTo as bearing } from '../there.mjs';
import { createSkyWatch } from './space/watch.js';          // SKY
import { createTown, townThere } from './town.js';
import { createTownArt } from './town-art.js';
import { createFolkArt } from './folk-art.js';
import { BEEN_KEY, SHOWS, STAY, readBeen, showFrom, shownAt, toldOf } from '../show.mjs';
import { toSpace, CLIMB, SPACE_KEY } from './space/door.js';                 // SPACE
import { openCity, cityWorld, cityArrival, cityLine, cityEdge, cityMooring, CITY_AT, CITY_NAME } from './city/door.js';     // CITY
import { cameTo } from './road/came.js';                 // ROAD
import { lightEarth, ownAt, degrees, AIR, ENTER, MOVE_ON } from './earth/door.js';                 // EARTH
import { createBeside, tintsOf } from './beside.js';
import { heard as worldHeard, setHeard } from '../heard.mjs';
import { earAt, windIn } from './ear.mjs';
import { createGameSound, FIRST_NOTE, weatherOf, shoreAt, heardFrom, MOVES } from './sound.js';
import { createJourney, WORDS as JOURNEY, litWords, LAMPS } from './journey.js';
import { createJourneyArt } from './journey-art.js';
import { createBesideArt } from './beside-art.js';
import { createDronesArt } from './drones-art.js';          // SHOW
import { LOOK_UP } from './drones.js';
import { createThings } from './things/things.js';
import { createThingsArt } from './things/things-art.js';
import { partsOf, voiceOf } from './things/voice.js';
import { loadThings, saveThings, SITES, loadLiving, saveLiving } from './things/kept.js';
import { createLiving } from './living/living.js';
import { createLivingArt } from './living/living-art.js';
import { callOf, throatOf } from './living/voice.js';
import { siteOf as siteAt } from './space/site.mjs';
import { MATTER } from '../build.mjs';
const NO_BLOCKS = Object.freeze([]);
import { SHAPE } from './island/lordhowe-shape.js';

const PITCH = [-1.25, 1.2];             // how far down and up the eye may look
const SHOULDER = 0.3;                   // the eye stands this far to the body's right (and looks at it as high as its own eyes: figure.look)
const POSE = { pitch: -0.05, every: 200 };     // the body sheet: how the eye is tipped while it looks at the body, and how often (ms) the page is asked where the sheet is      // the body sheet: the eye nearly level; a body is this much taller than its eyes; where on it the eye looks; how wide it is taken to be
const FOV = 55;
const ISLAND_URL = 'src/game/island/lordhowe.bin';
// ?sky=true (exactly) in the address: the island under the true sky (sky.js; SOLAR.md step 2), not yet the island's own.
// The question is asked here, in the view's own lines, so that a page without the switch reads no file of the sky's.
const skyAsked = (search) => { try { return new URLSearchParams(search || '').get('sky') === 'true'; } catch { return false; } };
const TRUE_SKY = skyAsked(globalThis.location?.search);
let SKY = null;                         // sky.js itself, fetched the first time the island is come to with the switch on: a page without the switch never reads it
const FAR = { void: 20000, island: 45000, town: 20000, earth: 260000, city: 60000, road: 9000 };   // how far the eye sees: the island's needs Ball's Pyramid, 28 km off
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const worn = (st, sealed = false) => st.kind + ' ' + JSON.stringify(st.looks[st.kind]) + (sealed && st.kind === 'human' ? ' sealed' : '');
const LEARNED = 14, THUMBED = 4;        // seconds of moving after which the standing hint is put away
// the island's middle: its flat map is a globe laid flat about it (wrap.js, until the planets are built)
const MID = midOf(SHAPE.extent);
const IDLE = { move: [0, 0], look: [0, 0], zoom: 0, jump: false, jumpPressed: false, dash: false, flyToggle: false, sprint: false, walk: false, up: false, down: false, modeToggle: false, menu: false, device: 'keys',
  attack: false, attackPressed: false, whirl: false, guard: false, guardPressed: false, bind: false, bindPressed: false, spawn: false };
const turnTo = (a, b, max) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d) <= max ? b : a + Math.sign(d) * max; };

// how tall and how wide a body is as it stands at `at` (the body sheet fits the eye to it): the reach of what it
// is made of, measured when it is first looked at. Its lights in the air (points, sprites) are not counted.
function sized(figure, at) {
  const v = new THREE.Vector3(); let top = -Infinity, far = 0;
  figure.group.updateMatrixWorld(true);
  figure.group.traverse((o) => {
    const p = o.isMesh && o.visible ? o.geometry?.getAttribute('position') : null; if (!p) return;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.y > top) top = v.y; far = Math.max(far, Math.abs(v.x - at[0]), Math.abs(v.z - at[2])); }
  });
  const tall = top - at[1], ok = (x, lo, hi, or) => (Number.isFinite(x) && x > 0 ? Math.min(hi, Math.max(lo, x)) : or);
  return { tall: ok(tall, 0.8, 3.4, figure.look + 0.35), wide: ok(2 * far, 0.6, 3.4, 1.5) };
}

// the eye's line (the fight aims along it), and the fall's turn about the feet
const AIM = new THREE.Vector3(), TIP = new THREE.Quaternion(), ROLL = new THREE.Quaternion(), TIPV = new THREE.Vector3(), TIPA = new THREE.Vector3();
const SHIPQ = new THREE.Quaternion(), SHIPE = new THREE.Euler(), YAWQ = new THREE.Quaternion(), UPV = new THREE.Vector3(0, 1, 0);
// the whole body turned about its feet: over backward when struck down (k: 0 standing, 1 lying), and leaning
// sideways (roll, radians; + to its right) as it runs along a wall; aboard a ship, turned as the ship is (its nose up or
// down, its bank: ships.js posePoint carries the seat round with it)
function tip(figure, at, yaw, k, roll = 0, ship = null) {
  const g = figure.group, turned = !!ship && (Math.abs(ship.tilt || 0) > 1e-3 || Math.abs(ship.bank || 0) > 1e-3);
  if (k < 1e-3 && Math.abs(roll) < 1e-3 && !turned) { if (g.position.lengthSq() > 0 || g.quaternion.w < 1) { g.position.set(0, 0, 0); g.quaternion.identity(); } return; }
  TIPA.set(-Math.cos(yaw), 0, Math.sin(yaw));
  TIP.setFromAxisAngle(TIPA, 1.38 * k);
  TIPA.set(Math.sin(yaw), 0, Math.cos(yaw));
  ROLL.setFromAxisAngle(TIPA, roll); TIP.premultiply(ROLL);
  if (turned) { SHIPE.set(ship.tilt || 0, ship.yaw, ship.bank || 0, 'YXZ'); SHIPQ.setFromEuler(SHIPE); YAWQ.setFromAxisAngle(UPV, -ship.yaw); SHIPQ.multiply(YAWQ); TIP.premultiply(SHIPQ); }
  TIPV.set(at[0], at[1], at[2]).applyQuaternion(TIP);
  g.quaternion.copy(TIP); g.position.set(at[0] - TIPV.x, at[1] - TIPV.y, at[2] - TIPV.z);
}

// what stays for the next visit: the canvas and its programs, the void, the figure, the body where it stood
// a broken program must still say so where somebody is looking for it: in a browser that is driven, or with ?debug
const proving = () => !!navigator.webdriver && !globalThis.y3kTimed || /[?&]debug\b/.test(location.search);
let kept = null;
function stage(lite, st) {
  if (kept && (kept.renderer.getContext().isContextLost() || kept.lite !== lite)) {
    kept.figure.dispose(); kept.skyWatch?.dispose(); kept.besideArt?.dispose(); kept.mateArt?.dispose(); kept.pane?.dispose(); kept.journeyArt?.dispose(); kept.thingsArt?.dispose(); kept.livingArt?.dispose(); kept.sky?.dispose(); kept.fight?.dispose(); kept.void.dispose(); kept.renderer.dispose(); kept.renderer.domElement.remove();
    kept = { body: kept.body, worlds: kept.worlds, at: kept.at, island: kept.island, combat: kept.combat, eye: kept.eye, clock: kept.clock, ms: kept.ms, learned: kept.learned, fine: kept.fine, rs: kept.rs, aboard: kept.aboard, beside: kept.beside };
  }
  if (!kept?.renderer) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });       // edges smoothed, whatever else is plain
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.debug.checkShaderErrors = proving();          // three asks after each program at its first use, and waits for the answer: a held frame each time (as body.js)
    // the canvas takes the keys: it is focused when the void opens, so the jump key is the body's and not
    // a second press of whatever button brought the person here
    const cv = renderer.domElement; cv.tabIndex = 0; cv.setAttribute('role', 'application');
    cv.setAttribute('aria-label', 'the void: an endless still water. the keys move the body; the controls button lists them.');
    const v = createVoid({ renderer, lite, light: st.light });
    const figure = createFigure({ kind: st.kind, look: st.looks[st.kind], lite });
    v.scene.add(figure.group);
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 20000);
    camera.layers.enable(1);            // the sky's dome is on layer 1: this eye sees it, the mirror's does not
    // the body begins with its back to the eye, looking where the eye looks
    kept = { body: createBody({ yaw: Math.PI }), worlds: { void: createWorld(), island: createWorld(), town: createWorld() }, at: {}, combat: createCombat({ seed: (Math.random() * 1e9) | 0 }), eye: null, clock: 0, ms: 16.7, learned: 0, fine: createWatch(), rs: null, ...(kept || {}), renderer, lite, void: v, figure, camera, worn: worn(st), size: null, arts: new Map(), shipArts: new Map(), aboard: null, indoor: 1, fallen: 0, place: 'void' };
    kept.world = kept.worlds.void;
    // the ring and the bots, drawn in the void's scene (combat.js's numbers are kept in kept.combat)
    kept.fight = createFightArt(v.scene, { lite }); kept.fight.setDrop((x, z, a) => kept.void.drop(x, z, a));
    // the hearths' light: always in the scene (a light that came and went would make every material be compiled again)
    kept.hearth = new THREE.PointLight(0x8fb4ff, 0, 7, 2);
    kept.lamps = lite ? [] : [0, 1].map(() => new THREE.PointLight(0xffa050, 0, 9, 2)); v.scene.add(kept.hearth, ...kept.lamps);
  }
  kept.world = kept.worlds[kept.place]; kept.body.world = kept.world;
  return kept;
}

export function createGameView({ toast = () => {}, toSocieties = null, storage = null, cmd = engineCmd, heart = null } = {}) {
  let root = null, raf = 0, ro = null, wire = null, menu = null, chooser = null, yard = null, K = null, input = null, st = null;
  let pose = 0, turned = 0, stand = null, standT = 0;      // the body sheet: how far the eye has gone to it (0..1), how far its buttons have turned the body, where the body stands, when that is asked again
  let last = 0, wake = 0, sayUntil = 0, standing = '', menuShut = 0, saveT = 0, locked = false, touch = false, still = 0, beckonAt = 0;
  let hand = 0;                     // how fine it is drawn (fine.js): a person's own choice of fewer pixels (0: none)
  const offs = [];
  const pos = [0, 0, 0];
  const $ = (sel) => root?.querySelector(sel);

  const save = () => { if (st) saveState(storage, st); };
  const focusCanvas = () => { try { K?.renderer.domElement.focus({ preventScroll: true }); } catch { /* it still draws */ } };
  function say(text, seconds = 4) { const el = $('.game-hint'); if (!el) return; el.textContent = text; el.hidden = !text; sayUntil = text ? performance.now() + seconds * 1000 : 0; seatHint(); }
  // WHERE THE HINT STANDS, MEASURED (Colin, 19 Nov 2026, with a picture: the pill over the bottom bar). A formula for the
  // chat bar's seat was off by its own height when the bottom rail was folded, and on a phone the line under the bar met
  // the bar's second row: so what is there is measured, and the line stands 8px clear of it, under the top's things on a
  // phone (the bar, its lists, the top grip), over the foot's on a wider screen (the chat bar, the grip, the air mark, the
  // thumbs' buttons where they are under it). Asked again whenever it says something, and twice a second while it shows.
  let seatAt = 0;
  function seatHint() {
    const hintEl = $('.game-hint'), panel = $('.game-plan'), el = panel && !panel.hidden ? panel : hintEl;
    if (!el || el.hidden || !root) return;
    seatAt = performance.now();
    const shown = (e) => { if (!e) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? r : null; };
    const me = el.getBoundingClientRect(), across = (r) => r.left < me.right && me.left < r.right;
    if (matchMedia('(max-width: 560px)').matches) {
      let top = 0;
      for (const sel of ['.game-bar', '.nav-collapse-top', '.game-foes']) { const r = shown(root.querySelector(sel) || document.querySelector(sel)); if (r && r.top < innerHeight / 2) top = Math.max(top, r.bottom); }
      if (top) root.style.setProperty('--hint-t', `${Math.round(top + 8)}px`);
    } else {
      let low = innerHeight;
      for (const sel of ['#chat .chat-menu', '#chat .chat-box', '.nav-collapse-bottom', '#chat-air', '.game-touch']) {
        const r = shown(document.querySelector(sel));
        if (r && r.bottom > innerHeight / 2 && (sel !== '.game-touch' || across(r))) low = Math.min(low, r.top);
      }
      if (low < innerHeight) root.style.setProperty('--hint-b', `${Math.round(innerHeight - low + 8)}px`);
    }
    if (tipAt) tipOver();                              // the line has moved: is the bar's word standing on it now?
  }
  // the line that stands when nothing else is being said
  // the standing line is for the first steps: once the body has been moved for a while it is put away
  // (the controls button and its key stay), until the page is opened again
  let work = null;                                    // its AI is at an answer: { who, thing, t }
  function hint() {
    if (chooser?.isOpen()) return '';                 // the body is what is looked at: nothing is said over its feet
    if (plan) return '';                              // the blueprint's own panel says what may be done
    if (work && performance.now() - work.t > 180000) work = null;
    if (work) return work.thing ? `${work.who} is building ${work.thing}…` : `${work.who} is thinking…`;
    const b = input.bindings, k = (id) => keyLabel(b.keys[id][0] || b.keys[id][1]) || '—';
    // in the light: how to come out of it (its speed and distance are on the line at the top)
    if (K.space) return K.space.hint();               // SPACE
    const L = K.body.light;
    if (L) return L.phase === 'go' ? `steer where you look · 1 to 9 or ${input.device === 'pad' ? 'the stick back' : k('back')} to come out of the light` : '';
    // aboard a ship, its own short line, as long as the body is in its seat
    if (K.aboard && K.led?.there && performance.now() - K.led.t < 45000) return '';          // (brought here by their AI: first they look)
    if (K.aboard && !touch) return input.device === 'pad' ? `left stick drives · ${padLabel(b.pad.jump) || '—'} rises · ${padLabel(b.pad.down) || '—'} sinks · ${padLabel(b.pad.sprint) || '—'} held, the throttle · ${padLabel(b.pad.board) || '—'} steps off`
      : `${k('forward')} drives · it turns where you look · ${k('jump')} rises · ${k('down')} sinks · ${k('sprint')} held, the throttle · 1 to 9 set it, 0 lightspeed · ${k('back')} brakes · ${k('board')} steps off`;
    if (K.learned > LEARNED) return '';
    if (K.aboard && touch) return '';                 // (its buttons say what they do: thumbs.mjs)
    if (touch) return K.learned > THUMBED ? '' : 'a thumb on the left walks · on the right it looks around';   // nothing on a phone said how to move
    if (input.device === 'pad') return `left stick moves · ${padLabel(b.pad.jump) || '—'} jumps, held longer rises higher · ${padLabel(b.pad.dash) || '—'} dashes · ${padLabel(b.pad.menu) || '—'} for the map and controls`;
    return `${locked ? 'esc frees the pointer · ' : 'click to look around · '}${k('forward')} ${k('left')} ${k('back')} ${k('right')} move · ${k('jump')} jumps, held longer rises higher · ${k('dash')} dashes · ${k('menu')} for the map and controls`;
  }
  function showMode() {
    const el = $('#game-mode'); if (!el) return;
    barGlyph(el, BAR.mode(K.body.mode), K.body.mode); el.setAttribute('aria-pressed', String(K.body.mode === 'creative'));
    root.classList.toggle('creative', K.body.mode === 'creative');
    thumbing();
  }
  // ---- UNDER THE THUMB (thumbs.mjs): the buttons on the glass say what they do where the body is now; asked every frame, touched when it changes
  let thumbed = '', climbing = 0, settling = null;
  const overLand = (p) => !!K.world.ground && K.world.ground.height(p[0], p[2]) > 0.5;
  function thumbing() {
    if (!touch || !root || !K) return; const S = K.space, near = !S && !K.aboard && K.body.grounded !== false ? nearShip(K.world.ships, K.body.p) : null;
    const T = thumbs({ inSpace: !!S, space: S?.deed, still: !!S?.still, aboard: !!K.aboard, climbing: climbing > 0, settling: !!settling, ...(K.aboard && !S ? { high: K.aboard.p[1] - floorAt(K.aboard.p[0], K.aboard.p[2]) - SHIP_KIND[K.aboard.kind].hover, under: overLand(K.aboard.p) ? 'the ground' : K.place === 'island' ? 'the island' : 'the water' } : {}), light: !!K.aboard?.light, sky: K.place !== 'town', near: near?.kind, ours: S || K.aboard || K.place === 'city' || K.place === 'road' ? '' : K.world.ships[0]?.kind, flying: K.body.flying });
    const key = `${T.up}|${T.down}|${T.dash}|${T.off?.text}|${T.deed?.id}|${T.deed?.text}`; if (key === thumbed) return; thumbed = key;
    const set = (id, text, label) => { const el = $(id); if (!el) return; el.hidden = !text; if (!text) { if (label) input.hold(label, false); return; } if (el.textContent !== text) { el.textContent = text; el.setAttribute('aria-label', text[0].toUpperCase() + text.slice(1)); } };
    set('#game-t-jump', T.up, 'jump'); set('#game-t-sink', T.down, 'down'); set('#game-t-dash', T.dash ? 'dash' : '', 'dash'); set('#game-t-deed', T.deed?.text || ''); set('#game-off', T.off?.text || ''); $('#game-off').dataset.deed = T.off?.id || '';
    const d = $('#game-t-deed'); if (d) d.dataset.deed = T.deed?.id || ''; $('.game-touch')?.classList.toggle('flies', !!S || !!K.aboard);
  }
  // down by itself: to what is under the ship, or, off the island, to the beach there
  function settle() {
    const s = K.aboard; if (!s || s.light) return; climbing = 0; const S = SHIP_KIND[s.kind], a = SHAPE.arrive, there = K.place === 'island' && !overLand(s.p) && a, x = there ? a.x : s.p[0], z = there ? a.z : s.p[2];
    setThrottle(s, 0); const from = [...s.p], to = [x, floorAt(x, z) + S.hover + 0.6, z]; settling = { from, to, t: 0, T: settleTime(from, to), yaw: there ? a.facing : null };
  }
  function settles(dt, eye) {
    const s = K.aboard, g = settling; if (!s) { settling = null; return; } g.t += dt; const u = Math.min(1, g.t / g.T), was = s.p, p = settleAt(g.from, g.to, u, floorAt), k = 1 - Math.exp(-1.4 * dt), far = Math.hypot(g.to[0] - p[0], g.to[2] - p[2]);
    s.p = p; s.v = p.map((x, i) => clamp((x - was[i]) / Math.max(dt, 1e-3), -300, 300)); eye.pitch += ((u < 0.75 ? -0.45 : -0.16) - eye.pitch) * k;
    const want = far > 60 ? Math.atan2(p[0] - g.to[0], p[2] - g.to[2]) : g.yaw === null ? eye.yaw : g.yaw + Math.PI; let e = want - eye.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); eye.yaw += e * k;
    if (u >= 1) { settling = null; s.v = [0, 0, 0]; }
  }
  function deed(id) {
    if (!K || menu.isOpen() || chooser.isOpen()) return;
    if (id === 'climb') { climbing = K.aboard ? 1e-3 : 0; if (climbing) say('up through the air · the stick takes it back', 4); } else if (id === 'level') { climbing = 0; settling = null; if (K.aboard) { setThrottle(K.aboard, 0); K.aboard.v = [0, 0, 0]; } } else if (id === 'settle') settle(); else if (id === 'call') { const s = K.world.ships[0]; if (s) putShip(s.kind); } else if (id === 'board' || id === 'off') boardOrLeave(); else K.space?.act(id);
    thumbing();
  }
  function modeTo(mode, tell = true) {
    st.mode = setMode(K.body, mode); save(); showMode(); menu?.render();
    if (!tell) return;
    const b = input.bindings;
    say(st.mode === 'creative'
      ? (touch ? 'creative: jump again in the air to fly' : `creative: ${input.device === 'pad' ? padLabel(b.pad.fly) : keyLabel(b.keys.fly[0] || b.keys.fly[1])} flies, or a second jump in the air`)
      : 'survival: the ground takes you back', 5);
  }
  function lightTo(name) { st.light = K.void.setLight(name); K.figure.setEnv(LIGHTS[st.light].env); root.dataset.light = st.light; still = 0; save(); }
  function openMenu() {
    if (!menu || menu.isOpen() || performance.now() - menuShut < 250) return;
    wire?.release(); input.clear(); hideTip(); menu.open();        // (a sheet takes the pointer from the bar: its word would never hear it leave)
  }
  function openBody() {
    if (K?.space) return;                              // SPACE: the body is changed where there is ground
    if (!chooser || chooser.isOpen() || menu.isOpen() || performance.now() - menuShut < 250) return;
    wire?.release(); input.clear(); hideTip(); turned = 0; chooser.open();
    if (!st.bodyMet) { st.bodyMet = true; save(); beckon(); }
    beckonAt = 0; if ($('.game-hint')?.textContent === BECKON) say('', 0);      // found: the line has done its work
  }
  // a first visitor is pointed to the body sheet: its button breathes, and once, a few seconds in, a line says what it
  // is for; both stop for good once the sheet has been opened (state.js bodyMet)
  const BECKON = 'five kinds of body, and this is one · the body button makes it yours';
  function beckon() { $('#game-body-open')?.classList.toggle('beckon', !st.bodyMet); }
  // ---- THE BAR IN GLYPHS (glyphs.js BAR; Colin, 19 Nov 2026: "this bar still needs to be turned into glyphs"). Each button
  // is its glyph, poured in unimat by the same mount the rail's glyphs use (../mercury-buttons.js; until the pour lands, or
  // where there is no WebGL2, the drawing stands in), and its word: the button's name, shown under it on hover, on focus,
  // and to a finger when held (a finger cannot hover; the press that showed the word does not also press the button).
  const barFace = (glyph) => `<span class="game-barg" data-glyph="${glyph}">${glyphSvg(glyph)}</span>`;
  const barPoured = new Map();          // button id -> { el, h }
  // a button's word, and its glyph drawn again (and poured again) only when it is another
  function barGlyph(btn, glyph, word) {
    btn.setAttribute('aria-label', word);
    if (tipAt === btn) placeTip();
    const g = btn.querySelector('.game-barg'); if (!g || g.dataset.glyph === glyph) return;
    const was = barPoured.get(btn.id); if (was) { try { was.h.destroy(); } catch { /* gone */ } barPoured.delete(btn.id); }
    g.classList.remove('mercury'); g.dataset.glyph = glyph; g.innerHTML = glyphSvg(glyph);
    pourBar();
  }
  function pourBar() {
    if (!root || !document.body.classList.contains('merc-sdf')) return;   // the liquid is off here: the drawings stand as they are
    const todo = [...root.querySelectorAll('.game-barg:not(.mercury)')];
    if (!todo.length) return;
    import('../mercury-buttons.js').then(({ mount }) => {
      todo.forEach((el, i) => {
        const id = el.parentElement?.id;
        if (!root || !el.isConnected || !id || barPoured.has(id)) return;
        el.classList.add('mercury');                                       // its own drawing stands in until the bake lands
        let h = null;
        // a bright floor and less of the glass let through: silver that reads on a pale sky as on the night (the sheet's glyphs stand on a dark sheet and keep 0.16)
        try { h = mount(el, { svgEl: el.querySelector('svg'), size: 24, thicken: 1.3, rim: 0.04, envFloor: 0.4, trans: 0.55, seed: 41 + i * 5.3 }); } catch { h = null; }
        if (h) barPoured.set(id, { el, h }); else el.classList.remove('mercury');
      });
    }).catch(() => { /* the drawings stand on their own */ });
  }
  function unpourBar() { clearInterval(lookT); lookT = 0; for (const { h } of barPoured.values()) { try { h.destroy(); } catch { /* gone */ } } barPoured.clear(); blank.clear(); }
  // THE BAR IS NEVER BLANK. A glyph's pour is the liquid's business (the drawing stands in while its bake lands), but one
  // whose pour cannot be seen (the liquid's canvas lost, as a starved machine loses it: seen once, the whole page's metal
  // gone and the bar with it) would be an empty seat in the only bar there is. So the glyphs are looked at: all of them
  // 2, 4 and 6 s after the bar is poured, then one a second; one that shows nothing twice running wears its own drawing
  // (`bare`, styles.css) until its pour is seen again. Looked at through a 12 px copy: the liquid's own canvas is not read.
  let lookT = 0, lookN = 0, lookC = null;
  const blank = new Map();              // button id -> how many looks running it showed nothing
  function lookAt(b) {
    const g = b.querySelector('.game-barg'); if (!g || !g.offsetWidth) return;
    if (!g.classList.contains('mercury')) { b.classList.remove('bare'); blank.delete(b.id); return; }   // not poured: its drawing already stands
    let seen = false;
    try {
      const c = g.querySelector('canvas.mercury-blob');
      if (c && c.width) {
        lookC ||= Object.assign(document.createElement('canvas'), { width: 12, height: 12 }).getContext('2d', { willReadFrequently: true });
        lookC.clearRect(0, 0, 12, 12); lookC.drawImage(c, 0, 0, 12, 12);
        const d = lookC.getImageData(0, 0, 12, 12).data; let k = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 20) k++;
        seen = k >= 3;
      }
    } catch { seen = true; }            // it cannot be looked at here: the pour is left as it is
    const n = seen ? 0 : (blank.get(b.id) || 0) + 1;
    blank.set(b.id, n); b.classList.toggle('bare', n >= 2);
  }
  function lookBar() {
    const bs = root ? [...root.querySelectorAll('.game-barb')] : []; if (!bs.length) return;
    lookN += 1;
    if (lookN <= 6) { if (lookN % 2 === 0) bs.forEach(lookAt); } else lookAt(bs[lookN % bs.length]);
  }
  // THE WORD, under the glyph it names: one tip for the bar, standing outside it (a glass inside the bar's glass could only
  // blur the bar, not the picture). The mouse's hover and the keyboard's focus show it; held by a finger it shows and the
  // press does nothing else; tapped, it shows a moment too, so a phone learns the bar as it is used.
  let tipAt = null, tipBy = '', tipT = 0;
  // the word put where it stands; asked again when its button's word changes or a list opens under it (which must not
  // also keep it there: a tap's word goes after its moment, so only showTip touches the clock)
  function placeTip() {
    const t = $('.game-tip'), b = tipAt; if (!t || !b) return;
    t.textContent = b.getAttribute('aria-label') || '';
    // under the bar, not just the glyph: with a list open the word would stand on the list. And clear of the bright edge
    // where the page's top band meets its hole (it is drawn over the world): between the bar and the edge where it fits,
    // else just inside the hole
    const r = b.getBoundingClientRect(), under = b.closest('.game-bar')?.getBoundingClientRect() || r, w = t.offsetWidth, h = t.offsetHeight;
    const hole = $('.game-room')?.getBoundingClientRect();
    let top = Math.max(r.bottom, under.bottom) + 4;
    if (hole && top + h > hole.top - 4 && top < hole.top + 8) top = hole.top + 8;
    t.style.left = `${Math.round(Math.min(innerWidth - w - 6, Math.max(6, r.left + r.width / 2 - w / 2)))}px`;
    t.style.top = `${Math.round(top)}px`;
    t.classList.add('on');
    tipOver();
  }
  function showTip(b, by) { if (!b) return; clearTimeout(tipT); tipAt = b; tipBy = by; placeTip(); }
  // a line the word would stand on gives way while it is said (on a phone the hint is under the bar too); asked again
  // whenever the hint is seated, since a list opening under the word moves the hint to where the word is
  function tipOver() {
    const t = $('.game-tip'); if (!t || !root) return;
    const on = t.classList.contains('on'), a = on ? t.getBoundingClientRect() : null;
    for (const el of root.querySelectorAll('.game-hint, .game-foes, .game-light')) {
      const q = on && !el.hidden ? el.getBoundingClientRect() : null;
      el.classList.toggle('under-tip', !!q && q.width > 0 && a.left < q.right && q.left < a.right && a.top < q.bottom && q.top < a.bottom);
    }
  }
  // a list opened or shut under a shown word: the word moves to stay under the bar
  function reTip() { placeTip(); }
  function hideTip(ms = 0) { clearTimeout(tipT); tipT = setTimeout(() => { $('.game-tip')?.classList.remove('on'); tipAt = null; tipBy = ''; tipOver(); }, ms); }
  function wireWords(bar, on) {
    if (!bar) return;
    let holdT = 0, held = null;
    const barb = (e) => e.target.closest?.('.game-barb');
    on(bar, 'pointerover', (e) => { const b = barb(e); if (b && e.pointerType === 'mouse') showTip(b, 'hover'); });
    on(bar, 'pointerout', (e) => { const b = barb(e); if (b && e.pointerType === 'mouse' && !b.contains(e.relatedTarget) && tipBy === 'hover') hideTip(); });
    on(bar, 'focusin', (e) => { const b = barb(e); if (b && b.matches(':focus-visible')) showTip(b, 'focus'); });
    on(bar, 'focusout', () => { if (tipBy === 'focus') hideTip(); });
    on(bar, 'pointerdown', (e) => {
      held = null; clearTimeout(holdT);
      const b = barb(e); if (!b || e.pointerType === 'mouse') return;
      holdT = setTimeout(() => { held = b; showTip(b, 'touch'); }, 380);
    });
    on(bar, 'pointerup', (e) => {
      clearTimeout(holdT);
      const b = barb(e); if (!b || e.pointerType === 'mouse') return;
      if (held !== b) showTip(b, 'touch');
      hideTip(held === b ? 1100 : 900);
    });
    on(bar, 'pointercancel', () => { clearTimeout(holdT); if (tipBy === 'touch') hideTip(600); });
    // the long press is not also a press
    on(bar, 'click', (e) => { const b = barb(e); if (b && held === b) { e.preventDefault(); e.stopImmediatePropagation(); } held = null; }, true);
    on(bar, 'contextmenu', (e) => { if (barb(e)) e.preventDefault(); });
  }
  // the body, made again as it was chosen, standing where it stood. One that cannot be made leaves the one that was.
  // where there is nothing to breathe (another world, or space with an open boat under them) a person wears a suit. Not while the
  // body sheet is open: there they see what they choose
  const airless = () => (!!K.space || !!K.toSpace || (K.place === 'earth' && !!K.earth?.body)) && !(root && chooser?.isOpen?.());
  function dress() {
    let made = null; const sealed = airless(), home = K.figure.group.parent || K.void.scene;
    try { made = createFigure({ kind: st.kind, look: st.looks[st.kind], lite: K.lite, sealed }); } catch (e) { console.error('[void] a body could not be made', e); toast('that body could not be made'); return false; }
    home.remove(K.figure.group); K.figure.dispose();
    K.figure = made; K.worn = worn(st, sealed); K.size = null; standT = 0;
    home.add(made.group); made.setEnv(LIGHTS[K.void.light].env);
    shown(K.body, pos); made.update(K.body, 0, pos); still = 0;
    return true;
  }
  // the body sheet's choice: a kind, and how it looks (a null look: as that kind was last made to look)
  function wear(kind, look) {
    const k = cleanKind(kind), was = { kind: st.kind, look: st.looks[k] };
    st.kind = k; if (look) st.looks[k] = cleanLook(k, look);
    if (worn(st, airless()) === K.worn) return;
    if (dress()) save(); else { st.kind = was.kind; st.looks[k] = was.look; }
  }
  // the same canvas, of plainer stuff: the watch asked for it (fine.js). The void and the body are made again;
  // one that cannot be made leaves what was.
  function plain() {
    if (K.space || placing) return;               // SPACE: it is the place under it that would be made plainer
    if (K.place === 'road') { if (K.lite) return; K.later = !!K.void.busy?.(); if (K.later) return; K.lite = true; K.place = ''; placeTo('road', false); return; }          // ROAD: taken up again where she is
    if (K.place === 'city') { if (K.lite) return; K.later = !!K.void.busy?.(); if (K.later) return; K.at.city = { p: [...K.body.p], yaw: K.body.yaw }; K.lite = true; K.place = ''; placeTo('city', false); return; }          // CITY: it is made again, plainer, where they stand; not while one of its gods is answering them
    if (K.void.city) { K.later = !!K.void.busy?.(); if (K.later) return; }          // TYRE: not while one of its gods is answering them
    let v = null, made = null;
    try { v = K.place === 'island' ? createIsland({ renderer: K.renderer, lite: true, light: st.light, ground: K.island.ground, shape: SHAPE, sky: SKY }) : K.place === 'earth' ? K.earth.again({ renderer: K.renderer, lite: true, light: st.light }) : createVoid({ renderer: K.renderer, lite: true, light: st.light }); made = createFigure({ kind: st.kind, look: st.looks[st.kind], lite: true }); } catch (e) { console.error('[void] the plain picture could not be made', e); v?.dispose(); return; }
    K.figure.dispose(); K.fight.dispose(); K.void.dispose();
    for (const art of K.arts.values()) art.dispose();
    K.arts.clear(); dropGround();
    for (const art of K.shipArts.values()) art.dispose();
    K.shipArts.clear();
    v.scene.add(made.group, K.hearth); made.setEnv(LIGHTS[v.light].env);
    K.void = v; K.figure = made; K.lite = true; K.worn = worn(st); K.size = null; standT = 0;
    K.fight = createFightArt(v.scene, { lite: true }); K.fight.setDrop((x, z, a) => K.void.drop(x, z, a));
    shown(K.body, pos); made.update(K.body, 0, pos);
    size();
  }

  // the build key: near a building's door it is taken down; else the kind last chosen goes up in front of the body
  const ARRIVE = { shelter: 'walk in through its door', house: 'up the steps and in; its ladder climbs to the loft', workshop: 'its glass wall slides open as you come; the kiln is at the back', tower: 'in at its door; the stair climbs the wall to the dome', hall: 'up its stairs to the door on top; the hangar is under them' };
  function said(r) {
    const key = keyLabel(input.bindings.keys.build[0] || input.bindings.keys.build[1]) || 'build';
    if (r.did === 'up') say(`${r.base === 'level' ? 'the ground is levelled, and ' : r.base === 'platform' ? 'a platform rises, and on it ' : ''}a ${r.b.kind} goes up · ${ARRIVE[r.b.kind]} · ${touch ? 'build' : key} again near it takes it down`, 6);
    else if (r.did === 'down') say(`the ${r.b.kind} comes down`, 3);
    else if (r.did === 'blocked') say(`too near the ${r.b.kind}: step away from it and build`, 4);
    else if (r.did === 'steep') say(r.rises ? `the ground rises ${r.fall.toFixed(1)} m behind it here: face downhill, or find flatter ground` : `the ground falls ${r.fall.toFixed(1)} m under it here: find flatter ground to build`, 4);
  }
  function buildHere(kind = null) {
    if (plan && !kind) { planEnd(); return; }                                     // the build key again puts the blueprint away
    if (K.place === 'city') { say('nothing is built here: the city stands as it stood', 3); return; }          // CITY
    if (K.place === 'road') { say('nothing is built here: you are on your way', 3); return; }          // ROAD
    if (K.aboard || K.body.flying || !K.body.grounded || K.body.climbing) { say(K.aboard ? 'step off the ship to build' : 'stand on the ground to build'); return; }
    if (!kind) { const near = K.world.near(K.body.p); if (near) { planEnd(); said(K.world.toggle(K.body, st.building)); return; } }
    planStart(kind || st.building);
  }
  // THE HAND THAT HOLDS (bodies/common.js holdArm; Colin, 19 Nov 2026: "it'd be nice if the character actually held the
  // weapon in its hand instead of just rendering it close to their hand"): what the weapon in hand is doing says what
  // the right arm does, eased so nothing snaps: carried (the forearm forward, the fist upright, the fingers closed on it),
  // put out along the eye's line (a bow drawn, a flame sent, a lash, the shield), raised (a bell rung, a ring spun up);
  // while the ring is away the hand is open and follows it a little.
  const HOLD = { carry: 0, reach: 0, lift: 0, aim: [0, 0, 1], closed: false }, GRIP = { p: new THREE.Vector3(), q: new THREE.Quaternion(), reach: 0 };
  function holding(dt) {
    const C = K.combat, R = C.ring, w = C.weapon, aim = [AIM.x, AIM.y, AIM.z];
    let t = { carry: 1, reach: 0, lift: 0, aim, closed: true };
    if (C.player.down > 0 || K.aboard || K.place === 'town' || K.body.lies || K.body.seated === 'rest') t = { carry: 0, reach: 0, lift: 0, aim, closed: false };
    else if (C.guard.up) t = { carry: 0, reach: 1, lift: 0, aim: [Math.sin(C.faceYaw), 0.05, Math.cos(C.faceYaw)], closed: true };
    else if (w === 'ring') {
      if (R.mode === 'out' || R.mode === 'back' || R.mode === 'whirl' || R.mode === 'slam') t = { carry: 0.2, reach: 0.55, lift: 0, aim, closed: false };
      else if (R.mode === 'charging') t.lift = R.charge;
    } else if (w === 'bow') { if (C.bow.mode === 'drawing') t = { carry: 0, reach: 1, lift: 0, aim, closed: true }; }
    else if (w === 'bell') { if (C.bell.mode === 'ringing') t.lift = 0.3 + 0.7 * C.bell.power; }
    else if (w === 'thread') { const Th = C.thread; if (Th.mode === 'spinning') t.lift = 0.4 + 0.6 * Th.power; else if (Th.mode !== 'held' || Th.snare != null) t = { carry: 0.3, reach: 0.8, lift: 0, aim, closed: true }; }
    else if (w === 'torch') { const To = C.torch; if (To.mode === 'flame') t = { carry: 0, reach: 1, lift: 0, aim: To.dir || aim, closed: true }; }
    const k = 1 - Math.exp(-12 * dt);
    HOLD.carry += (t.carry - HOLD.carry) * k; HOLD.reach += (t.reach - HOLD.reach) * k; HOLD.lift += (t.lift - HOLD.lift) * k; HOLD.closed = t.closed;
    for (let i = 0; i < 3; i++) HOLD.aim[i] += (t.aim[i] - HOLD.aim[i]) * Math.min(1, k * 1.6);
    return HOLD;
  }
  // THE BLUEPRINT (blueprint.js; Colin, 19 Nov 2026: "preview a blueprint/holograph of where the item will be placed with
  // an option to confirm placement", and on uneven ground "an option to level the ground around it or build a flat
  // platform"). Chosen, a building is shown as light where it would go: out along the eye's way from the body, nearest
  // with the eye at rest and further as it looks up, its door to the body, turned by the turn key a quarter of a quarter
  // at a time. Its colour says whether it may go up there; the panel says why not, and on uneven ground offers the two
  // ways. It is put there with a click, the place key (Enter) or the panel; the build key again, or the menu key, leaves it.
  let plan = null;                 // { kind, turn, choice: 'level' | 'platform', at, r } while a blueprint is shown
  const PLAN = { reach: 26, lift: 0.55, rest: -0.1, turn: Math.PI / 4 };
  function planStart(kind) {
    st.building = kind; save(); listBuilds(false);
    plan = { kind, turn: 0, choice: 'level', at: null, r: null, said: '' };
    say('', 0); planPanel(true); planStep();
  }
  function planEnd() { if (!plan) return; plan = null; K.blue?.hide(); planPanel(false); }
  // where it would go, from the body and the eye, and what may be done there
  function planStep() {
    if (!plan) return;
    const k = KINDS[plan.kind], b0 = k.place(K.body), near = Math.hypot(b0.x - K.body.p[0], b0.z - K.body.p[2]);
    const out = clamp((K.eye.pitch - PLAN.rest) / PLAN.lift, 0, 1), d = near + PLAN.reach * out * out;
    const fx = -Math.sin(K.eye.yaw), fz = -Math.cos(K.eye.yaw);
    plan.at = { x: K.body.p[0] + fx * d, z: K.body.p[2] + fz * d, yaw: Math.atan2(-fx, -fz) + plan.turn * PLAN.turn };
    const r = K.world.site(K.body, plan.kind, plan.at); plan.r = r;
    const b = r.did === 'blocked' ? r.at : { ...r.b };
    if (r.did === 'steep' && plan.choice === 'platform' && r.platform) b.y = r.platform.top;      // shown on the platform it would have
    if (!K.blue) K.blue = createBlueprint(K.void.scene, { arts: ARTS, lite: K.lite });
    K.blue.show(plan.kind, b, r.did, K.world.ground ? (x, z) => K.world.ground.height(x, z) : null);
    planPanel(true);
  }
  // put it there, as the panel and the keys say
  function planPlace(choice = null) {
    if (!plan || !plan.r) return;
    if (choice) plan.choice = choice;
    const r = plan.r;
    if (r.did === 'blocked') { planSay(`too near the ${r.b.kind}: turn it, or look further off`); return; }
    if (r.did === 'steep' && !r[plan.choice]) { planSay(plan.choice === 'level' ? 'too steep to level here: a platform, or flatter ground' : 'too steep for a platform here: level it, or find flatter ground'); return; }
    const res = K.world.build(K.body, plan.kind, { at: plan.at, base: r.did === 'steep' ? plan.choice : null });
    planEnd(); said(res);
  }
  function planSay(text) { if (!plan) return; plan.said = text; plan.saidAt = performance.now(); planPanel(true); }
  // the panel: what it is and what may be done, the keys for it; on uneven ground, the two ways
  function planPanel(show) {
    const el = $('.game-plan'); if (!el) return;
    if (!show || !plan) { el.hidden = true; return; }
    const b = input.bindings, k = (id, i = 0) => keyLabel(b.keys[id][i] || b.keys[id][1 - i]) || '';
    const r = plan.r, did = r ? r.did : 'up', steep = did === 'steep';
    if (plan.said && performance.now() - plan.saidAt > 3500) plan.said = '';
    const line = plan.said || (did === 'blocked' ? `too near the ${r.b.kind} · turn it, or look further off`
      : steep ? `the ground ${r.rises ? 'rises' : 'falls'} ${r.fall.toFixed(1)} m across it · level it, or raise it on a platform`
        : `the ${plan.kind} · look up to put it further off · it goes up where it shows`);
    const key = `${plan.kind}|${did}|${plan.choice}|${line}|${!!r?.level}|${!!r?.platform}|${touch}`;
    el.hidden = false; el.dataset.did = did;
    if (el.dataset.key === key) return;
    el.dataset.key = key;
    const kb = (t) => (t && !touch ? `<kbd>${esc(t)}</kbd>` : '');
    const btn = (act, text, keys, extra = '') => `<button type="button" class="game-plan-btn${extra}" data-plan="${act}">${glyphSvg(act, 18)}<span>${esc(text)}</span>${kb(keys)}</button>`;
    el.innerHTML = `<p class="game-plan-say" role="status">${esc(line)}</p>
      ${steep ? `<div class="game-plan-row">${btn('level', 'level the ground', '1', `${plan.choice === 'level' ? ' on' : ''}${r.level ? '' : ' off'}`)}${btn('platform', 'build a platform', '2', `${plan.choice === 'platform' ? ' on' : ''}${r.platform ? '' : ' off'}`)}</div>` : ''}
      <div class="game-plan-row">${btn('turn', 'turn', k('board'))}${btn('place', steep ? (plan.choice === 'level' ? 'level and build' : 'raise and build') : 'build here', 'enter', ` main${did === 'blocked' || (steep && !r[plan.choice]) ? ' off' : ''}`)}${btn('cancel', 'cancel', k('menu', 1) || k('menu'))}</div>`;
    seatHint();
  }
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // the platforms and the blueprint live in the scene: they go with it
  function dropGround() { for (const a of (K.plinths || new Map()).values()) a.dispose(); K.plinths?.clear(); K.blue?.dispose(); K.blue = null; planEnd(); }
  // the bar's build list: the five, those not made yet greyed; near a building, the first line takes it down
  // the key that does a list's item at once (input.js SHORT), shown on its button where there are keys
  const capOf = (id) => { const c = !touch && input?.bindings.keys[id]?.find(Boolean); return c ? `<kbd class="game-cap">${keyLabel(c)}</kbd>` : ''; };
  function listBuilds(show) {
    const el = $('#game-build-list'), btn = $('#game-build'); if (!el || !btn) return;
    const open = show ?? el.hidden;
    if (open) {
      listBots(false); listShips(false);
      const near = K.world.near(K.body.p);
      const mine = K.world.things?.tell(K.body.p).slice(0, 6) || [], esc = (x) => x.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
      el.innerHTML = (near ? `<button type="button" class="login-alt game-build-down" data-build="down">take down the ${near.kind}</button>` : '')
        + mine.map((t) => `<button type="button" class="login-alt game-build-down" data-thing="${t.id}">take down ${esc(t.name)}</button>${t.burns && K.world.things?.physics.here.burns ? `<button type="button" class="login-alt game-build-down" data-fire="${t.id}">${t.how === 'burning' ? 'put out' : 'light'} ${esc(t.name)}</button>` : ''}`).join('')
        + (K.world.living?.tell(K.body.p).slice(0, 5) || []).map((t) => `<button type="button" class="login-alt game-build-down" data-living="${t.id}">let ${esc(t.name)} go</button>`).join('')
        + (heart ? '<small class="game-build-ask">anything else: ask your AI for it</small>' : '')
        + BUILDINGS.map((b) => `<button type="button" class="login-alt${b.kind === st.building ? ' on' : ''}" data-build="${b.kind}"${b.ready ? '' : ' disabled aria-disabled="true"'}>${b.label}${b.ready ? capOf('build_' + b.kind) : '<small>to come</small>'}</button>`).join('');
    }
    el.hidden = !open; btn.setAttribute('aria-expanded', String(open)); reTip();
  }
  // ---- the places (the map tab): the void, or Lord Howe Island. Everything that lives in a scene goes to the new one;
  // each place keeps its own buildings and where the body last stood in it; the first time on the island, its beach
  let placing = null;
  // EARTH: `at` { lat, lon, yaw } is anywhere on the Earth ('earth'; without it, where they last were there), and { ready } one lit already;
  // with { kind, thr, high } the body comes to it aboard
  // CITY: on foot, off the landing; or aboard, over the river with the temple ahead. And what its gods are spoken to and heard with (city/speak.js)
  const cityPage = () => ({ came: () => (K.place === 'city' ? cameTo(storage, 'karnak') : K.place === 'earth' && !['babylon', 'zhou'].includes(K.void.city?.id) ? cameTo(storage, 'tyre') : []), root, storage, touch, say, focus: focusCanvas, free: () => { wire?.release(); input.clear(); }, key: () => actKey('board'), beside: () => !!K?.beside?.p, can: () => !K.aboard && !K.body.light && !chooser?.isOpen() && !menu?.isOpen(), play: (...a) => sound.play(...a), eye: () => K?.eye, yaw: () => K.eye.yaw + Math.PI });
  function cityIn(to, at, tell) {
    if (at?.kind) { K.body.seated = null; const sh = K.aboard?.kind === at.kind ? K.aboard : placeShip(K.body, floorAt, at.kind), f = [Math.sin(to.yaw), Math.cos(to.yaw)]; K.world.ships = [sh]; sh.p = [...to.over]; sh.yaw = to.yaw; sh.thr = clamp(at.thr || 3, 1, 6); sh.v = [f[0] * 60, -8, f[1] * 60]; sh.gear = 0; sh.light = null; K.aboard = sh; board(sh, K.body); K.eye.yaw = to.yaw + Math.PI; K.eye.pitch = -0.2; }
    if (tell) say(cityLine(!!K.aboard), 8); else say('', 0);      // (it said that it was coming)
  }
  async function placeTo(name, tell = true, at = null) {
    name = cleanPlace(name); if (name === 'earth') { at ||= st.spot; if (!at) return; }
    if (K?.space && name !== 'space' && !placing && name === cleanPlace(name) && !K.space.homing) endSpace();          // SPACE: the map brings the body back to a place
    if (!K || placing || (name === K.place && !at)) return;
    if (name === 'city' && name === K.place && at.kind) { const to = await cityArrival(); if (root && K.place === 'city') { endSpace(); cityIn(to, at, tell); } return; }          // CITY: down out of space over the city one left
    placing = name;
    try {
      let E = null, shipReady = null;
      if (name === 'earth') {
        if (!at.ready && tell) say(`first light · ${degrees(at.lat, at.lon, at.body)}…`, 60);
        E = at.ready || await lightEarth({ ...at, high: at.kind ? at.high ?? ENTER : 0 }, { renderer: K.renderer, lite: K.lite, light: st.light, alive: () => !!root }); if (!E || !root) return;
        // coming down out of space, the ship flies on in the haze while the ground, and its ship there, are got ready
        if (K.space && at.kind && !at.ready && !E.ground.town) {
          const sky = K.space, kind = SHIP_ARTS[at.kind] ? at.kind : 'skiff', art = SHIP_ARTS[kind]({ lite: K.lite, look: looks[kind] }); E.land.scene.add(art.group);
          await ready(K.renderer, E.land.scene, K.camera, { lights: [K.hearth, ...(K.lamps || [])], others: [K.figure.group], alive: () => !!root && K?.space === sky }); if (!root) { art.dispose(); E.land.dispose(); return; } shipReady = { kind, art };
        }
        if (K.space) endSpace();
      }
      if (name === 'island' && !K.island) {
        say('the island is coming…', 30);
        const { head, hts } = await loadIsland(ISLAND_URL);
        K.island = { ground: createGround(head, hts) }; K.worlds.island.ground = K.island.ground;
        K.worlds.island.trunks = (x, z) => trunksNear(K.island.ground, x, z); K.worlds.island.seats = (x, z, r) => seatsNear(K.island.ground, x, z, r);
        // the rocks in a body's way: the island's rock field is made with the island (island.js: ground.rocks); until
        // then there are none
        let blocks = null;
        K.worlds.island.blocks = (x, z) => (K.island.ground.rocks ? (blocks ||= blockCells(K.island.ground.rocks, K.island.ground))(x, z) : NO_BLOCKS);
      }
      // the town: its first place is asked for before anything here is let go
      if (name === 'town') {
        K.town ||= createTown({ cmd });
        if (!await K.town.begin()) { K.town = null; if (tell) say('there is no town to walk here: it is the one your AI has lived in, kept by y3kode on this computer', 6); return; }
      }
      // the true sky's own files are read only where the address asks for it; if they cannot be, the island keeps the sky it had
      if (name === 'island' && TRUE_SKY && !SKY) { try { SKY = await import('./sky.js'); } catch (e) { console.error('[island] the true sky could not be fetched', e); } }
      if (!root) return;
      if (name === 'city' && !K.worlds.city) say('the city is coming…', 60);          // CITY
      let city = name === 'city' ? { stage: await openCity({ renderer: K.renderer, lite: K.lite, light: st.light, own: TRUE_SKY, page: cityPage() }), at: await cityArrival(), world: (K.worlds.city ||= await cityWorld()) } : null;          // CITY
      if (!root) { city?.stage.dispose(); return; }          // CITY
      if (name === 'road') { say('the sea road…', 60); const { openRoad } = await import('./road/door.js'); city = await openRoad({ renderer: K.renderer, lite: K.lite, storage, page: cityPage(), alive: () => !!root }); if (!root) { city?.stage.dispose(); return; } if (!city) return; K.worlds.road = city.world; K.at.road = null; }          // ROAD
      else if (city) await (await import('./road/door.js')).atKarnak({ stage: city.stage, world: city.world, storage, lite: K.lite, say });          // ROAD: the ship they came by lies there
      if (city && K.space) endSpace();          // CITY
      if (E?.ground.town) { E = await (await import('./earth/cities.js')).settled(E, { renderer: K.renderer, lite: K.lite, page: cityPage() }); if (!root) { E.land.dispose(); return; } }          // TYRE: a city stands in this country
      const made = city ? city.stage : E ? E.land : name === 'island' ? createIsland({ renderer: K.renderer, lite: K.lite, light: st.light, ground: K.island.ground, shape: SHAPE, sky: SKY }) : createVoid({ renderer: K.renderer, lite: K.lite, light: st.light });
      if (K.aboard) { leave(K.aboard, K.body); K.aboard = null; }
      K.at[K.place] = { p: [...K.body.p], yaw: K.body.yaw };
      K.void.scene.remove(K.figure.group, K.hearth, ...(K.lamps || []));
      for (const art of K.shipArts.values()) art.dispose();
      K.shipArts.clear();
      for (const art of K.arts.values()) art.dispose();
      K.arts.clear(); dropGround(); K.fight.dispose(); clearBots(K.combat); K.combat.bolts = []; K.combat.events.length = 0;
      K.void.dispose(); K.townArt?.dispose(); K.townArt = null; K.folkArt?.dispose(); K.folkArt = null; hearTown(null); K.besideArt?.dispose(); K.besideArt = null; K.beside = null; K.journeyArt?.dispose(); K.journeyArt = null; K.thingsArt?.dispose(); K.thingsArt = null; keepThings();
      if (K.place === 'earth') { spotNow(); K.world.things = null; K.world.living = null; }
      if (E) { const w = K.worlds.earth = createWorld(); w.ground = E.ground; w.pull = E.body ? siteAt(E.site).g / 9.81 : 1; w.trunks = (x, z) => E.land.trees.near(x, z); w.seats = (x, z, r) => E.land.trees.seats(x, z, r); K.earth = { ...E, again: (o) => { const land = E.make(o); w.trunks = (x, z) => land.trees.near(x, z); w.seats = (x, z, r) => land.trees.seats(x, z, r); return land; } }; K.at.earth = null; }
      if (E?.dress) E.dress(K.worlds.earth);          // TYRE
      K.void = made; K.place = name; K.world = K.worlds[name]; K.body.world = K.world; canBuild();
      made.scene.add(K.figure.group, K.hearth, ...(K.lamps || []));
      K.fight = createFightArt(made.scene, { lite: K.lite }); K.fight.setDrop((x, z, a) => K.void.drop(x, z, a)); K.fight.away(name === 'town');
      const back = at?.kind ? null : K.at[name], a = SHAPE.arrive;
      if (back) { K.body.p = [...back.p]; K.body.yaw = back.yaw; }
      else if (E) { for (let i = 0; i < 300 && !at.kind && !at.ready; i++) { const r = Math.sqrt(i) * 1.6, x = E.x + Math.cos(i * 2.4) * r, z = E.z + Math.sin(i * 2.4) * r; if (!E.land.trees.near(x, z).length && E.ground.free?.(x, z, i < 200 ? 4.8 : 2.4) !== false && Math.hypot(...E.ground.slope(x, z, 2)) < 0.8) { E.x = x; E.z = z; break; } } K.body.p = [E.x, E.ground.floor(E.x, E.z), E.z]; E.stand?.(K.body.p); K.body.yaw = at.yaw || 0; }          // (not inside a tree, nor what a world has of its own)
      else if (name === 'island') { K.body.p = [a.x, K.island.ground.floor(a.x, a.z), a.z]; K.body.yaw = a.facing; }
      else if (city) { K.body.p = [...city.at.p]; K.body.yaw = city.at.yaw; }          // CITY
      else { K.body.p = [0, 0, 0]; K.body.yaw = Math.PI; }
      K.body.v = [0, 0, 0]; K.body.was = [...K.body.p]; K.body.light = null; K.body.grounded = true; K.body.rising = false; K.body.wallrun = null; K.body.climbing = false;
      K.eye.yaw = K.body.yaw + Math.PI; K.eye.has = false;
      K.camera.far = FAR[name]; K.camera.updateProjectionMatrix();
      K.figure.setEnv(LIGHTS[st.light].env); root.dataset.place = name;
      st.place = name; save(); size(); still = 0;
      if (E && at.kind) {                     // aboard: over it, coming down
        const sh = at.ship || placeShip(K.body, floorAt, at.kind), f = [Math.sin(at.yaw), Math.cos(at.yaw)], up = at.high ?? ENTER; K.world.ships = [sh]; if (shipReady) K.shipArts.set(sh, shipReady.art); sh.p = [E.x, floorAt(E.x, E.z) + up, E.z]; if (at.y !== undefined) sh.p[1] = at.y;
        sh.yaw = at.yaw; sh.thr = clamp(at.thr || 0, 0, 9); if (!at.ship) { sh.v = [f[0] * 60, -20, f[1] * 60]; sh.gear = 0; } sh.light = null; K.aboard = sh; board(sh, K.body); K.eye.yaw = at.yaw + Math.PI; if (at.pitch !== undefined) K.eye.pitch = at.pitch;
      }
      if (name === 'road') say(tell ? city.stage.city.line : '', tell ? 6 : 0);          // ROAD
      else if (city) cityIn(city.at, at, tell);          // CITY
      else if (E) { spotNow(); if (tell) say(made.city?.near(K.body.p) ? made.city.line : E.first ? `first light · ${degrees(at.lat, at.lon, at.body)} · nobody had been here` : degrees(at.lat, at.lon, at.body), 8); }
      else if (tell && name === 'town') say('where it has lived · walk up to a place and its streets go on', 6);
      else if (tell) say(name === 'island' ? `${SHAPE.name} · on the lagoon's beach, Mount Gower ahead · the map is under controls` : 'the void', name === 'island' ? 7 : 3);
    } catch (e) { console.error('[void] the place could not be opened', e); say(name === 'earth' ? 'the ground there could not be lit just now · try again in a little while' : `${name === 'town' ? 'the town' : name === 'city' ? 'the city' : 'the island'} could not be opened here`, 6); K?.space?.back?.(); }
    finally { placing = null; }
  }

  // ---- the town (town.js): what it is, drawn; what was said where the body stands, in words under the picture
  let heard = null;
  function hearTown(line) {
    const key = line ? line.place + '|' + (line.n ?? '') : null; if (key === heard) return;
    heard = key; const el = $('.game-said'); if (!el) return;
    el.hidden = !line; if (!line) return;
    const put = (cls, text) => { el.querySelector(cls).textContent = text || ''; };
    put('.game-said-place', [line.place, line.when].filter(Boolean).join(' · '));
    put('.game-said-it', line.say ? `“${line.say}”` : line.thought); put('.game-said-back', line.answer);
    el.classList.remove('new'); void el.offsetWidth; el.classList.add('new');
  }
  function town(dt) {
    if (K.place !== 'town' || !K.town) return;
    const T = K.town, V = K.void, [x, , z] = K.body.p;
    if (!K.townArt) K.townArt = createTownArt();
    if (K.townArt.group.parent !== V.scene) V.scene.add(K.townArt.group);          // the void made again (plain, above): it stands in the new one
    if (dt > 0) T.step(dt, x, z);
    for (const p of T.came.splice(0)) V.drop(p.x, p.z, 0.3);                        // the water rings where one has come to
    K.townArt.update(T, dt, x, z, LIGHTS[V.light].stars > 0);
    // the people of it (folk.js)
    if (!K.folkArt) K.folkArt = createFolkArt();
    if (K.folkArt.group.parent !== V.scene) V.scene.add(K.folkArt.group);
    for (const [fx, fz] of K.folkArt.update(T.folk, dt, LIGHTS[V.light].env)) V.drop(fx, fz, 0.08);
    hearTown(chooser?.isOpen() ? null : T.line);
  }

  // ---- THINGS: what is built here (things/): designed by its AI (../build.mjs), and from then on the world's. `inp`: the hands
  const hold0 = () => K.world.things?.held();
  const board0 = () => K.world.things?.afloat();
  let sailSaid = null, kiteSaid = null, swingSaid = false, pourT = 0, roarT = 0, reachSaid = null, homeT = 0, homeSaid = new Set(), thingsT = 0, paddles = false, afloatSaid = null;
  function thingsHere() {
    const w = K.world, site = siteNow(); if (!site || (K.place === 'island' && !w.ground)) return null;
    if (!w.things) { const G = w.ground, at = K.place === 'earth' && K.earth.body, S = at && siteAt(site), here = at ? { g: S.g, air: S.air, burns: false } : undefined; w.things = createThings({ most: K.lite ? 1200 : 2400, site, here, wind: at ? HERE[at]?.wind || S.wind || [0, 0, 0] : [2.6, 0, 4.2], floor: G ? (x, z) => G.height(x, z) : () => 0, sea: at && !S.water ? null : G ? 0 : WATER, trunks: w.trunks && ((x, z) => K.world.trunks?.(x, z) || []), kept: loadThings(storage, site) }); w.things.clock = () => { const p = skyAt(); return p?.body === 'earth' && Number.isFinite(p.lon) ? hourAt(p.lon) : NaN; }; if (!G && K.origin) w.things.shift(K.origin[0], K.origin[1]); }
    return w.things;
  }
  // LIVING: what its AI has grown here (living/): under the sky, the ground and the air of the place
  function livingHere() {
    const w = K.world, T = thingsHere(); if (!T) return null; const site = siteNow();
    if (!w.living) { const G = w.ground, at = K.place === 'earth' && K.earth.body, land = K.place === 'earth' && !at; w.living = createLiving({ site, floor: G ? (x, z) => G.height(x, z) : () => WATER, sea: at || !G ? null : 0, here: { ...T.physics.here, breath: !at }, bed: !G, things: () => w.things, trunks: w.trunks && ((x, z) => w.trunks(x, z) || []), seats: w.seats && ((x, z, r) => w.seats?.(x, z, r) || []),
      ground: !G ? null : at ? () => ({ is: 'soil', warm: 20, wet: 0.6 }) : land ? (x, z) => { const c = K.earth.land.country([x, 0, z]); return { is: { wood: 'soil', grass: 'soil', bare: 'soil', snow: 'snow', shore: 'shore', sea: 'sea' }[c.is], warm: c.warm ?? 18, wet: { wood: 0.85, grass: 0.6, bare: 0.12, snow: 0.5, shore: 0.6, sea: 1 }[c.is] }; } : (x, z) => ({ is: G.height(x, z) < 2.2 ? 'shore' : 'soil', warm: 21, wet: 0.75 }), kept: loadLiving(storage, site) }); if (!G && K.origin) w.living.shift(K.origin[0], K.origin[1]); }
    if (w.living.came && !sayUntil) { const n = w.living.came; w.living.came = null; say(`while you were away ${n.slice(0, 2).join(' and ')} grew on`, 7); }
    return w.living;
  }
  function livingStep(dt) {
    const L = livingHere(); if (!L) return; const l = LIGHTS[K.void.light]; if (L.list.length) L.step(dt, K.body, { night: l.stars > 0, rain: K.world.weather?.rain || 0 });
    // what calls is heard, where there is air to carry it (living/voice.js)
    let calls = 0; for (const e of L.events.splice(0)) if (e.type === 'call' && calls < 3 && K.world.things.physics.here.air > 0.05) { const V = e.L.throat === undefined ? (e.L.throat = throatOf(e.L)) : e.L.throat; if (V && Math.hypot(e.at[0] - K.body.p[0], e.at[2] - K.body.p[2]) < 70 && sound.play(`call${e.L.id}`, heardFrom(e.at, K.body.p, K.eye.yaw + Math.PI), 1, callOf(V, { why: e.why, young: e.young, lilt: Math.random() * 2 - 1 }))) calls++; }
    const V = K.void; if (K.livingArt && K.livingArt.scene !== V.scene) { K.livingArt.dispose(); K.livingArt = null; }
    if (!K.livingArt && !L.list.length) return;
    K.livingArt ||= createLivingArt(V.scene, { lite: K.lite }); K.livingArt.update(L, { dt, wind: K.world.things.physics.here.air > 0.3 ? K.world.things.physics.wind : [0, 0, 0], night: l.stars > 0 ? 1 : 0, eye: K.camera.position });
  }
  // WEATHER (weather.js): over the island, the open Earth, and the void when it is asked for. What it does to what is built is
  // things/rain.js's; what it looks like, weather-art.js's
  let dark = false, darkT = 0;
  function weatherHere() {
    const w = K.world; if (K.space || !['island', 'earth', 'void'].includes(K.place) || (K.place === 'island' && !w.ground)) return null; const site = siteNow(); if (!site) return null;
    return (w.weather ||= createWeather({ site, still: K.place === 'void', dry: !!(K.place === 'earth' && K.earth.body), way: thingsHere().physics.wind }));
  }
  const roofed = (p, high = 1.9) => { if (K.world.inside(p)) return true; for (const b of K.world.things?.physics.bodies || []) if (Math.hypot(b.p[0] - p[0], b.p[2] - p[2]) < b.r) for (const o of b.at) if (o.hi > p[1] + 1 && rayOf(o, [p[0], p[1] + Math.min(high, 1), p[2]], [0, 1, 0], 30)) return true; return false; };
  function weatherStep(dt, now) {
    const W = weatherHere(), V = K.void; if (K.weatherArt && (K.weatherArt.scene !== V.scene || !W)) { K.weatherArt.dispose(); K.weatherArt = null; } if (!W) return; const T = thingsHere(), P = T.physics, w = K.world;
    if (dt > 0) {
      const c = K.place === 'earth' && !W.dry ? K.earth.land.country(K.body.p) : null; W.step(dt, c ? { warm: c.warm ?? 18, wet: { wood: 0.85, grass: 0.7, bare: 0.3, snow: 0.7, shore: 0.7, sea: 0.75 }[c.is] } : {}); if (still0?.matches) W.flash = 0; if (!W.dry) P.wind = W.wind;
      w.rain ||= createRain(T, { floor: P.floor }); w.rain.step(dt, { rain: W.rain, wind: W.wind, snow: W.snow, leans: W.asked === 'storm' ? STORM : 0 });
      if (now > darkT) { darkT = now + 300; dark = roofed(K.body.p); }
      if (!W.snow && Math.random() < Math.min(9, W.rain * 0.4) * dt) { const a = Math.random() * 6.283, r = 1 + Math.random() * 7; V.drop(K.body.p[0] + Math.cos(a) * r, K.body.p[2] + Math.sin(a) * r, 0.05); }          // rings, where it falls on water
      if (W.thunder && P.here.air) sound.play('thunder', null, clamp(1.25 - W.thunder / 4500, 0.2, 1));
    }
    V.setWeather?.(W, dt); if (!W.rain && !w.rain?.pools.length && !K.weatherArt) return; const sh = K.aboard, sea = P.sea;
    K.weatherArt ||= createWeatherArt(V.scene, { lite: K.lite, lands: (x, z) => Math.max(P.floor(x, z), sea ?? -1e4), roofs: (put) => {
      const e = K.camera.position; for (const b of P.bodies) if (Math.hypot(b.p[0] - e.x, b.p[2] - e.z) < b.r + 16) for (const o of b.at) { if (o.r < 0.12) continue; const q = o.r + 0.26; put(o.p[0] - q, o.p[0] + q, o.p[2] - q, o.p[2] + q, (x, z) => { const s = o.hi + 0.5, h = rayOf(o, [x, s, z], [0, -1, 0], s - o.lo + 0.1); if (h) return s - h.t; if (o.r < 0.4) return null; const n = nearestOf(o, [x, o.hi, z]); return Math.hypot(n.p[0] - x, n.p[2] - z) < 0.24 ? n.p[1] : null; }); }
      for (const b of K.world.buildings) if (!(b.down >= 0) && Math.hypot(b.x - e.x, b.z - e.z) < 32) put(b.x - 14, b.x + 14, b.z - 14, b.z + 14, (x, z) => { for (const y of [14, 10, 7, 5, 3.4, 2.4, 1.2]) if (K.world.within(b, [x, (b.y || 0) + y, z])) return (b.y || 0) + y + 0.4; return null; });
    } });
    K.weatherArt.update(W, w.rain, { dt, camera: K.camera, high: K.renderer.domElement.height, light: { pale: 1, dusk: 0.55, night: 0.1 }[V.light] ?? 1, hole: sh ? [sh.p[0], sh.p[1] + SHIP_KIND[sh.kind].length * 0.15, sh.p[2], SHIP_KIND[sh.kind].length * 0.6] : null });
  }
  // the wind of the worlds one can stand on (m/s), in the air that is there. Mars's air is carbon dioxide: nothing burns in it either
  const HERE = { moon: { wind: [0, 0, 0] }, mars: { wind: [3.7, 0, 6] } };
  const siteNow = () => (K.place === 'earth' ? K.earth?.site : SITES[K.place]);
  // written down again only when something of it has changed: a village is half a million letters
  let keptAs = '', keepFull = false, lay = null, see = null;
  function keepThings() { thingsT = 0; for (const [place, w] of Object.entries(K?.worlds || {})) if (w.things) { const ok = saveThings(storage, place === 'earth' ? K.earth.site : SITES[place], w.things.keep(), place === 'void' ? K.origin : null); keptAs = K.world.things?.mark(); if (!ok && !keepFull) { keepFull = true; say('this browser has no room left to keep what is built here now · what was kept before is safe · take something down, or make room for this site in the browser’s settings', 12); } else if (ok) keepFull = false; } for (const [place, w] of Object.entries(K?.worlds || {})) if (w.living) saveLiving(storage, place === 'earth' ? K.earth.site : SITES[place], w.living.keep(), place === 'void' ? K.origin : null); }
  const heavy = (kg) => (kg < 1000 ? `${Math.max(1, Math.round(kg))} kg` : `${(kg / 1000).toFixed(kg < 10000 ? 1 : 0)} t`);
  function thingsStep(dt, inp, now) {
    const T = thingsHere(); if (!T) return; const { body, eye } = K;
    const w = wish({ ...inp, yaw: eye.yaw }), on = !K.aboard && !body.flying && !body.light;
    if (paddles && (!T.paddling() || inp.jumpPressed || !on)) { T.paddle(false); paddles = false; }
    if (T.resting() && (!on || inp.jumpPressed || Math.hypot(...inp.move) > 0.3)) { T.rise(body); body.seated = null; }
    T.step(dt, on ? body : null, on ? { push: [w[0], w[2]], paddle: paddles ? inp.move : null, yaw: eye.yaw + Math.PI } : {});
    const sat = on ? T.seated() : undefined; if (sat !== undefined) { body.seated = 'swing'; if (sat !== null) body.yaw = sat; } else if (body.seated === 'swing') body.seated = null;
    // on a chair or a bed of a house (things/home.js): seated, or laid down on their back, their feet at its foot
    const rest = on ? T.resting() : null; body.lies = rest?.how === 'lie'; if (rest) { body.seated = rest.how === 'sit' ? 'rest' : null; body.yaw = rest.face; body.v = [0, 0, 0]; } else if (body.seated === 'rest') body.seated = null;
    if (on && T.turned) eye.yaw += T.turned;
    const ear = (at) => heardFrom(at, body.p, eye.yaw + Math.PI); heard = (...a) => { if (T.physics.here.air) sound.play(...a); }; let knocks = 0;      // (no air, no sound)
    // what the hand comes down on is struck, and sounds as it would (things/voice.js)
    if (on && inp.attackPressed && !T.held()) T.tap(body.p, eye.yaw + Math.PI, clamp(-0.1 - Math.max(0, -eye.pitch) * 0.6, -0.9, 0.5));
    const ring = (x, at, loud) => { const v = voiceOf(x); if (v) heard(`voice${Math.round(v.hz)}`, ear(at), loud, partsOf(v)); return !!v; };
    for (const e of T.events.splice(0)) {
      if (e.type === 'tick') { heard(e.beat % 2 ? 'tick' : 'tock', ear(e.at), 0.5); continue; }
      if (e.type === 'pin') { heard('wood', ear(e.at), 0.6); thingsT = now + 1500; if (e.home) say('the pin goes home, and holds it', 3); continue; }
      if (e.type === 'door') { sound.play('wood', null, 0.35); continue; }
      if (e.type === 'struck') { if (!ring(e.x, e.at, e.hard)) heard(MATTER[e.x.of].look === 'metal' ? 'metal' : ['stone', 'marble', 'brick'].includes(MATTER[e.x.of].look) ? 'stone' : 'wood', ear(e.at), e.hard * 0.6); continue; }
      // a light thing of metal, glass or cane that knocks rings with its own note: a wind chime
      if (e.type === 'knock' && e.m < 12 && knocks < 3 && e.hard > 0.1) { const x = e.x.find((q) => q && ['metal', 'glass', 'cane'].includes(MATTER[q.of].look) && voiceOf(q)); if (x) { knocks += 1; ring(x, e.at, clamp(Math.sqrt(e.hard) * 0.5, 0.14, 0.8)); continue; } }
      if (e.type === 'knock' && knocks < 3) { const look = MATTER[e.of[0]].look, loud = clamp(e.hard / 5, 0.1, 1.2) * clamp(Math.cbrt(e.m / 200), 0.3, 1.3); if (loud > 0.14) { knocks += 1; heard(look === 'metal' ? 'metal' : ['stone', 'marble', 'brick', 'glass', 'clay'].includes(look) ? 'stone' : 'wood', ear(e.at), loud); } if (e.at[1] < 0.2 && K.world.wet(e.at[0], e.at[2])) K.void.drop(e.at[0], e.at[2], clamp(e.hard * 0.1, 0.1, 0.6)); }
      else if (e.type === 'broke') { heard('crack', ear(e.at), 1); if (!e.said && !sayUntil) say(e.snap ? `the ${e.of[0]} snapped · it was asked to bear ${e.load.toFixed(1)} times what it can` : `a joint of ${e.of[0]} let go · it was asked to bear ${e.load < 10 ? e.load.toFixed(1) : Math.round(e.load)} times what it can`, 5); }
      else if (e.type === 'braced') { if (!sayUntil) say(`${T.at(e.from.thing)?.name || 'it'} was weak at a joint · it is braced there`, 4); }
      else if (e.type === 'dug') { thingsT = now + 1500; if (!sayUntil || e.stuck) say(e.stuck ? `a ditch, ${e.m} m · then the ground rises, and water does not run uphill` : `a ditch, ${e.m} m · it runs downhill all the way`, 6); }
      else if (e.type === 'hiss') heard('quench', ear(e.at), 0.8); else if (e.type === 'ash') thingsT = now + 1500;
      if (e.type === 'broke' || e.type === 'parted') thingsT = now + 1500;
    }
    // a fire is heard: it crackles, by how much of it there is
    if (T.physics.fire.lit && K.thingsArt?.fireLight()) { const q = T.physics.fire.kw, at = K.thingsArt.fireLight().p; if (Math.random() < dt * Math.min(14, 2 + Math.sqrt(q) * 0.4)) heard('crackle', ear(at), 0.35 + Math.random() * 0.6); if (now > roarT) { roarT = now + 620; heard('roar', ear(at), clamp(Math.sqrt(q) / 26, 0.12, 1.3)); } }
    // water that falls is heard
    if (T.water.list.length && now > pourT) { pourT = now + 640; for (const w of T.water.list.slice(0, 2)) heard('pour', ear(w.hits[0]?.x || w.end || w.pts.at(-1)), clamp(Math.sqrt(w.q) / 9, 0.3, 1.6)); }
    // the torch and the fires it lays heat what stands in them (combat.js)
    { const C = K.combat, To = C.torch; if (To.from && (To.mode === 'flame' || To.mode === 'jet')) for (let d = 0.4; d < (To.reach || 0) + 0.6; d += 0.5) T.physics.heat([To.from[0] + To.dir[0] * d, To.from[1] + To.dir[1] * d, To.from[2] + To.dir[2] * d], 0.55, 90); for (const F of C.fires) if (F.p || F.at) T.physics.heat(F.p || F.at, F.r || 0.9, 70); }
    // the hands: what is in reach may be taken hold of
    const kt = T.line(); if (kt && !on) T.letLine(); if (kt && on && kt.t > 9 && kt.id !== kiteSaid && !sayUntil && T.how(kt) !== 'flying') { kiteSaid = kt.id; say('the wind is not enough to lift it · run with it, or ask for some wind', 5); }
    if (!T.swing() && !T.seatNear(body.p)) swingSaid = false; else if (on && !paddles && !hold0() && !swingSaid && !sayUntil) { swingSaid = true; say(`a swing · ${touch ? 'board, under ships,' : actKey('board')} sits you on it`, 4); }
    // a door, a chair, a bed before them: said once for each
    if (on && !T.held() && !T.resting() && !sayUntil && !board0() && now > homeT) { homeT = now + 250; const y = eye.yaw + Math.PI, D = T.doorNear(body.p, y), r = !D && T.home.restNear(body.p, y), k = D ? 'door' + D.open : r ? r.how : ''; if (k && !homeSaid.has(k)) { homeSaid.add(k); reachSaid = T.reach(body.p)?.id ?? reachSaid; say(`${touch ? 'board, under ships,' : actKey('board')} ${D ? (D.open ? 'shuts the door' : 'opens the door') : r.how === 'lie' ? 'lies down on it' : 'sits down on it'}`, 4); } }
    const hold = T.held(); if (hold && !on) T.letGo(); if (on && !hold && !kt && !T.swing() && !T.seatNear(body.p) && !board0() && !nearShip(K.world.ships, body.p)) { const t = T.reach(body.p); if (t && t.id !== reachSaid && !sayUntil && t.t > 2) { reachSaid = t.id; say(`${t.name} · ${touch ? 'board, under ships, takes hold of it' : `${actKey('board')} takes hold of it`}`, 4); } }
    const sl = paddles && T.sailing(), how = sl && (sl.wind < 0.8 ? 'calm' : sl.off > 150 ? 'ahead' : 'drives'); if (sl && how !== sailSaid && !sayUntil) { if (how !== 'drives') say(how === 'calm' ? 'no wind to speak of · ahead paddles' : 'straight into the wind no sail drives · steer to one side of it', 5); sailSaid = how; } const board = board0(); if (board && !paddles && board.thing !== afloatSaid && !sayUntil) { afloatSaid = board.thing; say(`it carries you · ${touch ? 'board, under ships,' : actKey('board')} takes the ${T.hasSail() ? 'helm' : 'paddle'}`, 6); } else if (!board) afloatSaid = null;
    if ((T.list.length || K.world.living?.list.length) && !thingsT) thingsT = now + (T.list.length > 12 ? 20000 : 6000);
    if (thingsT && now > thingsT) { if (!K.world.living?.list.length && T.mark() && T.mark() === keptAs) thingsT = 0; else keepThings(); }
  }
  function thingsDraw(dt) {
    const V = K.void, T = K.world.things;
    if (K.thingsArt && K.thingsArt.scene !== V.scene) { K.thingsArt.dispose(); K.thingsArt = null; }
    if (!T || (!K.thingsArt && !T.list.length)) return;
    K.thingsArt ||= createThingsArt(V.scene, { lite: K.lite }); K.thingsArt.update(T, { sea: T.physics.sea, dt, eye: K.camera.position, at: K.body.p, pale: !(LIGHTS[V.light].stars > 0) });
  }
  function fireOn(t, lit) { const T = K.world.things, did = lit ? T.kindle(t) : T.douse(t); still = 0; say(did ? (lit ? `${t.name} is lit` : `${t.name} is put out`) : lit ? (!T.physics.here.burns ? T.physics.here.air ? 'nothing burns here · the air of Mars does not feed a flame' : 'nothing burns here · there is no air to feed a flame' : T.burning(t) ? `${t.name} burns already` : T.wet(t) ? `${t.name} is too wet to catch yet` : `${t.name} has nothing that will catch`) : `${t.name} was not burning`, 4); if (did && !lit) sound.play('quench', null, 0.7); thingsT = performance.now() + 1500; }
  function grow(d) {
    const L = livingHere(), p = K.aboard ? K.aboard.p : K.body.p, r = L.grow(d, { p: [...p], yaw: K.eye.yaw + Math.PI }); still = 0; if (r.did !== 'up') { say(r.did === 'full' ? 'there is no more room for living things here · let one go first, under build' : r.said || 'that could not be grown', 5); return r; }
    sound.play('wood', null, 0.35); say(`${r.t.name} · ${r.said || (r.noair ? 'there is no air here: it cannot live in the open · build a glasshouse for it' : r.dry ? 'the ground is too dry here: it waits for rain, or for water led to it' : r.poor ? 'it has poor ground here and may not do well' : `${r.t.list.length > 1 ? `${r.t.list.length} seeds are` : 'the seed is'} in the ground`)}${r.m > 9 ? ` · ${r.m} m off` : ''}`, 7); thingsT = performance.now() + 2500; return r;
  }
  // several at once: one goes up after another, so that no picture waits for them. `laid()`: what is left of it, all now (they are going elsewhere)
  function layOne() { const { design, at } = lay.jobs.shift(), r = lay.T.build(design, at); if (r.did === 'up') lay.up += 1; else lay.no.push(design.name); return r; }
  function laid() { if (!lay) return; while (lay.jobs.length) layOne(); lay = null; thingsT = performance.now() + 500; }
  // THE EYE GOES ROUND TO IT: what is built by the nearest water may be behind whoever asked, and it goes up only once. The first hand on
  // the view, or the first step, and it is theirs again. Never for somebody who asked their device for less motion: they get the words.
  function seeing(dt, inp) {
    if (!see) return; if ((see.t -= dt) <= 0 || K.aboard || inp.look[0] || inp.look[1] || inp.move[0] || inp.move[1]) { see = null; return; }
    const k = ease(1.6, dt); K.eye.yaw += turnBy(see.to - Math.PI - K.eye.yaw) * k; K.eye.pitch += (-0.12 - K.eye.pitch) * k; still = 0;
  }
  function laying(dt) {
    if (!lay) return; if (lay.T !== K.world.things) return laid(); lay.t -= dt; if (lay.t > 0) return; lay.t = 0.22; still = 0;
    if (lay.jobs.length) { if (layOne().did === 'up') sound.play('wood', null, 0.4); return; }
    const { up, no, n, to } = lay; lay = null; const side = ['', ', to your left', ', behind you', ', to your right'][bearing(K.eye.yaw + Math.PI, Math.sin(to), Math.cos(to))];
    say(`${up} of ${n} stand${side}${no.length ? ` · there was no room for ${no.slice(0, 3).join(', ')}${no.length > 3 ? ` and ${no.length - 3} more` : ''}` : ''}`, 7); thingsT = performance.now() + 1500;
  }
  /** what its AI's answer builds here, or takes down: { build, unbuild } as ../build.mjs buildFrom gives it */
  function make(b) {
    if (!root || !K || !b) return null; if ('work' in b) { work = b.work ? { who: String(b.work.who).slice(0, 40), thing: b.work.thing || '', t: performance.now() } : null; return null; }
    if (K.space) { say('nothing is built out here yet · come down to the ground first', 4); return null; }          // SPACE
    const T = thingsHere(); if (!T) { say('nothing can be built here', 3); return null; }
    const many = b.unbuild && T.allNamed(b.unbuild); if (many?.length) { for (const t of many) T.remove(t); say(`${many.length === 1 ? many[0].name : `${many.length} of them`}, taken down`, 4); }
    else if (b.unbuild) { const t = T.named(b.unbuild); if (t) { T.remove(t); say(`${t.name}, taken down`, 3); } else { const a = livingHere()?.named(b.unbuild); if (a) { livingHere().remove(a); say(`${a.name}, gone back to the earth`, 3); } } }
    for (const k of ['kindle', 'douse']) if (b[k]) { const t = T.named(b[k]); if (t) fireOn(t, k === 'kindle'); }
    if (b.weather) { const W = weatherHere(); still = 0; say(W?.ask(b.weather) ? { clear: 'the sky will clear', cloudy: 'cloud is coming over', wind: 'the wind is getting up', drizzle: 'cloud is coming over · a little rain with it', rain: 'cloud is coming over · rain behind it', downpour: 'dark cloud is coming over · heavy rain behind it', storm: 'a storm is coming · what stands loose may not stand after it' }[b.weather] : 'there is no weather here', 5); }
    if (b.change) {
      const t = T.named(b.change.name), r = t ? T.alter(t, b.change) : null; still = 0; if (r?.did === 'up') { sound.play('wood', null, 0.6); keepThings(); thingsT = performance.now() + 2500; }
      say(!t ? 'there is nothing by that name here to change' : r.did === 'up' ? `${t.name}, changed · ${heavy(t.kg)}` : r.did === 'full' ? `there is no room for that where ${t.name} stands` : r.did === 'heavy' ? 'there is no more room for things here · take one down first, under build' : `${t.name} is as it was`, 5); if (!b.build && !b.grow) return r;
    }
    if (!b.build) { if (b.grow) return grow(b.grow); keepThings(); return null; }
    if (b.more || b.build.stands || b.build.toward) { laid(); const at = K.aboard ? K.aboard.p : K.body.p, jobs = T.lay([b.build, ...(b.more || [])], { p: [...at], yaw: K.eye.yaw + Math.PI }); lay = { T, jobs, n: jobs.length, up: 0, no: [], t: 0, to: jobs[0]?.at.yaw ?? 0 }; see = still0?.matches || !jobs.length ? null : { to: lay.to, t: 5 }; still = 0; say(`${jobs.length} to put up · they go up one after another`, 4); return { did: 'laid', n: jobs.length }; }
    const p = K.aboard ? K.aboard.p : K.body.p, r = T.build(b.build, { p: [...p], yaw: K.eye.yaw + Math.PI, round: b.build.round ? livingHere()?.middle(b.build.round) || T.middle(b.build.round) : null }); still = 0;
    if (r.did !== 'up') { say(r.did === 'full' || r.did === 'heavy' ? 'there is no more room for things here · take one down first, under build' : 'that could not be built', 5); return r; }
    const pull = T.physics.here.g / 9.81; const m = Math.round(Math.hypot(...(([b0]) => [b0.p[0] - p[0], b0.p[2] - p[2]])(T.bodies(r.t))));
    sound.play('wood', null, 0.7); say(`${r.t.name} · ${heavy(r.t.kg)}${pull < 0.95 || pull > 1.05 ? `, as ${pull < 1 ? 'light' : 'heavy'} here as ${heavy(r.t.kg * pull)} on the Earth` : ''}${m > 9 ? ` · ${m} m off` : ''}${r.t.dry ? T.physics.sea === null ? ' · there is no water here, so it stands on the ground' : ' · there is no deep water near, so it stands on the ground' : ''}${r.t.noWater ? (T.physics.here.burns ? ' · there is no higher ground near to lead water from' : ' · there is no water here to lead to it') : ''}`, 7); thingsT = performance.now() + 2500; if (b.grow) grow(b.grow); return r;          // (and what lives in it, once it stands: a glasshouse)
  }

  // ---- its own body here, beside the person's (beside.js): not aboard a ship, not at the speed of light, not while the
  // body sheet has the eye
  function beside(dt) {
    const V = K.void;
    if (K.besideArt && K.besideArt.scene !== V.scene) { K.besideArt.dispose(); K.besideArt = null; }
    if (!heart || !st.beside || K.aboard || K.body.light || pose > 0.05) { K.beside = null; K.besideArt?.update(null); return; }
    const nook = K.world.things?.nook(K.body.p), B0 = K.beside; if (B0?.p) { const at = B0.at(); if (nook && (at === 'beside' || at === 'look')) { B0.go('stand', null, [nook[0], nook[2]]); K.nook = true; } else if (!nook && K.nook) { K.nook = false; if (at === 'stand') B0.go('beside'); } if (at !== 'stand' && at !== 'beside') K.nook = false; }          // in a house it has a place of its own, and goes to it
    const h = heart(), B = (K.beside ||= createBeside()), who = K.place === 'town' ? K.town?.folk.here.find((a) => a.p && a.speaks > 0.5) : null;
    B.step(dt, K.body, { floor: K.world.ground ? K.world.city ? K.world.ground.floor : (x, z) => (K.nook && nook && Math.hypot(x - nook[0], z - nook[2]) < 2.5 ? nook[1] : Math.max(0, K.world.ground.floor(x, z))) : undefined, speaking: h.speaking || h.mood === 'listening',
      fight: K.combat.bots.some((b) => b.mode === 'fight'), other: who ? [who.p[0], who.p[2]] : null, sheet: K.place === 'town' && K.town?.at ? [K.town.at.x, K.town.at.z] : null, side: K.camera.aspect < 0.9 ? 1.05 : undefined, from: comingAt(K.combat, K.body, K.eye.yaw + Math.PI) });
    if (!K.besideArt) K.besideArt = createBesideArt(V.scene, { lite: K.lite || touch });
    K.besideArt.update(B, K.gladT > 0 ? { ...h, mood: 'excited' } : h, dt, LIGHTS[V.light].env, !(LIGHTS[V.light].stars > 0));
  }

  // SHOW: its performance over them (drones.js), and the look up at it as it goes, unless they are looking somewhere themselves
  function skyStep(dt, inp) {
    const S = K.sky, V = K.void; if (!S || (!S.stage.on && !S.up)) return;
    const G = K.world.ground, h = heart?.(), night = V.air ? V.air.state.night : LIGHTS[V.light].stars, b = K.beside, from = b?.p ? [...b.p] : [...K.body.p];
    K.camera.getWorldDirection(AIM);
    S.update(dt, { scene: V.scene, camera: K.camera, at: K.body.p, look: K.eye.yaw, from, high: G ? (x, z) => Math.max(0, G.height(x, z)) : undefined, sea: !!G, day: 1 - clamp(night, 0, 1), tint: h?.tints?.length ? tintsOf(h.tints)[1] : null,
      reach: !!inp?.attack, aimed: [K.camera.position.toArray(), AIM.toArray()] });
    if (S.up > 0.3) K.besideArt?.hide(true);          // its light is up there
    const D = S.drones; if (Math.abs(inp?.look?.[0] || 0) + Math.abs(inp?.look?.[1] || 0) > 0.002) D.looks = 0;
    if (D.p && D.looks > 0 && !K.aboard) { const k = ease(1.3, dt); K.eye.pitch += (LOOK_UP - K.eye.pitch) * k; K.eye.yaw += turnBy(Math.atan2(K.body.p[0] - D.p[0], K.body.p[2] - D.p[2]) - K.eye.yaw) * k; }
  }
  const turnBy = (d) => d - 2 * Math.PI * Math.round(d / (2 * Math.PI));
  /** What the page hands it: { letters, senses, hears, held }. → the stage it performs on there, or null while there is none */
  function sky(give) { if (!root || !K?.void || K.space) return null; K.sky ||= createDronesArt({ renderer: K.renderer, lite: K.lite || touch, ...give }); return K.sky.stage; }

  // ---- the first journey (journey.js): lights that take the two of them to wake
  function journey(dt, now) {
    const V = K.void, J = (K.journey ||= createJourney(st.lit)), B = K.beside, p = K.body.p;
    if (K.place === 'town') { wayTo(null); K.journeyArt?.dispose(); K.journeyArt = null; J.step(dt, { place: 'town', them: [p[0], p[2]] }); return; }
    if (K.journeyArt && K.journeyArt.scene !== V.scene) { K.journeyArt.dispose(); K.journeyArt = null; }
    K.gladT = Math.max(0, (K.gladT || 0) - dt);
    const free = pose < 0.05 && !K.aboard && !K.body.light, look = K.eye.yaw + Math.PI, quiet = !menu?.isOpen() && !chooser?.isOpen();
    J.step(dt, { place: K.place, them: [p[0], p[2]], mate: B?.p ? [B.p[0], B.p[2]] : null, yaw: look, foes: K.combat.bots.filter((b) => K.guards?.includes(b.id) && b.mode !== 'broken').length, able: free && !K.body.flying });
    // the one beside them takes its ring by itself, unless its own mind has just told its body something else (walk, below)
    if (B?.p && now > (K.mindT || 0)) { if (J.post && B.at() !== 'stand') B.go('stand', null, J.post); else if (!J.post && !K.nook && B.at() === 'stand') B.go('beside'); else if (J.post) B.move(J.post); }
    for (const e of J.events.splice(0)) {
      const at = e.at && [e.at[0], 2, e.at[1]], ear = at && heardFrom(at, p, look), i = J.lamp ? LAMPS.indexOf(J.lamp) : 0;
      if (e.type === 'call') {
        if (e.d < 400) sound.play('lamp' + i, { ...ear, near: Math.max(0.3, ear.near) });      // a call carries further than a step does
        if (!K.called && !J.lit.length && !sayUntil && quiet) { K.called = true; say(JOURNEY.far, 7); }
        const h = heart?.(); if (B?.p && e.d > 15 && B.still > 3 && B.at() === 'beside' && !K.world.things?.nook(K.body.p) && !h?.speaking && h?.mood !== 'listening') B.go('look', e.at);
      } else if (e.type === 'guard') {
        K.guards = [spawnBot(K.combat, K.body, K.eye.yaw, 1, 10), spawnBot(K.combat, K.body, K.eye.yaw + Math.PI, 1, 9)].filter(Boolean).map((b) => b.id); say(JOURNEY.guard, 6);
      } else if (e.type === 'leave') { sendAway(K.combat, K.guards || []); K.guards = null; }
      else if (e.type === 'lit') {
        st.lit = J.lit; save(); K.guards = null; K.gladT = 6; still = 0; sound.play('wake' + e.i, { pan: ear.pan, dull: 0, near: 1 });
        if (K.world.wet(e.at[0], e.at[1])) for (const a of [0.6, 0.4, 0.2]) V.drop(e.at[0] + a, e.at[1], a);
        if (!J.whole()) say(litWords(e.id, J.lit.length), 8);
      } else if (e.type === 'whole') { sound.play('chord'); K.gladT = 14; say(litWords('', LAMPS.length), 12); }
      else if (e.type === 'through') placeTo('island');
      else if (JOURNEY[e.type] && quiet) say(e.type !== 'alone' && e.type !== 'sight' && awayFrom(J.at) ? `${JOURNEY.back} · ${JOURNEY[e.type]}` : JOURNEY[e.type], 8);
    }
    wayTo(!free || J.guarding() ? null : J.at || (K.place === 'void' && J.lit.length === 1 ? J.where(LAMPS[0]) : null));          // (awake, it is still the way on)
    if (!K.journeyArt) K.journeyArt = createJourneyArt(V.scene);
    K.journeyArt.update(J, dt, { floor: K.world.ground ? (x, z) => K.world.ground.floor(x, z) : undefined, camera: K.camera, them: pos, mate: B?.p || null, dark: LIGHTS[V.light].stars > 0, tint: heart ? tintsOf(heart().tints, !(LIGHTS[V.light].stars > 0))[1] : undefined });
  }

  // THE WAY TO IT. On a phone the picture is narrow, and a newcomer who walked straight on went by the first light and was
  // asked to stand in a ring that was behind them (a stranger's walk, 25 Dec 2026). While the light that calls is out of
  // the picture, a small gold mark breathes at the edge it is nearer to. -1 left, 1 right, 0 in the picture (or none, or far)
  const WAY = new THREE.Vector3();
  function awayFrom(at) {
    if (!at || Math.hypot(at[0] - K.body.p[0], at[1] - K.body.p[2]) > 600) return 0;
    WAY.set(at[0], K.camera.position.y, at[1]).applyMatrix4(K.camera.matrixWorldInverse);
    const half = Math.tan(K.camera.fov * Math.PI / 360) * K.camera.aspect * 0.72;          // (the glass is narrower than the page)
    return WAY.z < 0 && Math.abs(WAY.x) < half * -WAY.z ? 0 : WAY.x < 0 ? -1 : 1;
  }
  function wayTo(at) {
    const w = awayFrom(at), el = $('.game-way'); if (el && el.dataset.to !== String(w)) el.dataset.to = String(w);
  }

  // ---- what is heard (sound.js): the weather of where the body stands, low while the person or their AI speaks
  const sound = createGameSound(); let shore = 0, shoreT = 0;
  let earOf = null;
  /** on another world: how its own air carries a sound (ear.mjs), the suit, the ship, the ground (heard.js) */
  function hearThere(paused, pos, dt) {
    const id = K.earth.body, v = K.aboard?.v || K.body.v, g = K.world.ground, h = heart?.(), site = K.earth.site; if (earOf?.site !== site) earOf = { site, S: siteAt(site) };
    const S = earOf.S, high = pos[1] - (g ? g.height(pos[0], pos[2]) : 0), goes = K.body.light || !Array.isArray(v) ? 0 : Math.hypot(...v), E = earAt(S, high), blow = Math.hypot(...(S?.wind || [0, 0, 0])), speed = Math.max(blow, K.aboard || goes > 9 ? goes : 0);
    const talking = !!h && (h.speaking || h.mood === 'listening'), more = sound.there(E, paused ? 0 : dt, { E, speed, work: K.aboard ? 0 : clamp(goes / 8, 0, 1), suit: airless(), ship: !!K.aboard, thr: clamp((K.aboard?.thr || 0) / 9, 0, 1), id: high < 4 ? id : '', dusty: high < 30 && blow > 3 && !S?.water }), w = windIn(E, speed);
    const sea = S?.water ? weatherOf({ place: 'island', shore, high }).sea * (E?.loud || 0) * (S.brine < 800 ? 0.5 : 1) : 0;          // (Titan's lakes are light, thin and slow)
    sound.step({ sea, wind: Math.min(1, w.v * more), hz: w.hz * (0.8 + 0.2 * more), night: 0, rain: 0, all: talking ? 0.3 : 1, surf: S?.brine < 800 ? 420 : 0 }, paused);
  }
  function hear(now, paused, pos, dt = 0) {
    if (now > shoreT) { shoreT = now + 400; shore = K.world.ground ? shoreAt((x, z) => K.world.wet(x, z), pos[0], pos[2]) : 0; }
    if (K.place === 'earth' && K.earth?.body) return hearThere(paused, pos, dt);
    sound.there(null); const v = K.aboard?.v || K.body.v, h = heart?.(), g = K.world.ground;
    sound.step(weatherOf({ place: K.place === 'earth' ? 'island' : K.place, shore, high: pos[1] - (g ? Math.max(0, g.height(pos[0], pos[2])) : 0), speed: K.body.light || !Array.isArray(v) ? 0 : Math.hypot(...v), night: LIGHTS[K.void.light].stars >= 1, talking: !!h && (h.speaking || h.mood === 'listening'), ...(K.world.weather && !K.world.weather.dry && K.place !== 'city' ? { blows: Math.hypot(...K.world.weather.wind), rain: K.world.weather.snow ? 0 : K.world.weather.rain, roofed: dark || !!K.aboard } : {}) }), paused);
  }

  // ---- the fight. The bar's bots list: the five levels (the one last chosen marked), and a line to clear them
  function listBots(show) {
    const el = $('#game-bot-list'), btn = $('#game-bots'); if (!el || !btn) return;
    const open = show ?? el.hidden;
    if (open) {
      listBuilds(false); listShips(false); listWeapons(false);
      const n = K.combat.bots.length;
      el.innerHTML = LEVELS.map((L, i) => `<button type="button" class="login-alt${i + 1 === st.level ? ' on' : ''}" data-bot="${i + 1}">${i + 1} · ${L.name}<small>${['easy', 'steady', 'quick', 'hard', 'fierce'][i]}</small></button>`).join('')
        + (n ? `<button type="button" class="login-alt game-build-down" data-bot="clear">clear them (${n})</button>` : '');
    }
    el.hidden = !open; btn.setAttribute('aria-expanded', String(open)); reTip();
  }
  // ---- the weapons (stage 5): the bar's list of the five (those not made yet greyed); T, or the list, changes the one in hand
  function listWeapons(show) {
    const el = $('#game-weapon-list'), btn = $('#game-weapons'); if (!el || !btn) return;
    const open = show ?? el.hidden;
    if (open) {
      listBuilds(false); listBots(false); listShips(false);
      el.innerHTML = WEAPONS.map((w) => `<button type="button" class="login-alt${w.id === K.combat.weapon ? ' on' : ''}" data-weapon="${w.id}"${w.ready ? '' : ' disabled aria-disabled="true"'}>${w.label}${w.ready ? capOf('take_' + w.id) : '<small>to come</small>'}</button>`).join('');
    }
    el.hidden = !open; btn.setAttribute('aria-expanded', String(open)); reTip();
  }
  const weaponWords = (w) => {
    const next = `${actKey('weapon')} the ${nextWeapon(w)}`;
    if (w === 'bow') return `the bow · ${actKey('attack')} looses an arrow, held it draws harder and goes through · ${actKey('whirl')} a volley · drawn in the air, it holds you up · ${next}`;
    if (w === 'bell') return `the bell · ${actKey('attack')} strikes it, held it tolls further and stuns · ${actKey('whirl')} a peal · struck in the air, it rings out below · ${next}`;
    if (w === 'thread') return `the thread · ${actKey('attack')} lashes it out, held it reaches further and snares · ${actKey('whirl')} a circle overhead · in the air, a line that catches and draws you in · ${next}`;
    if (w === 'torch') return `the torch · ${actKey('attack')} throws an ember that sets the ground alight, held it streams a flame (a machine heated all the way flares) · ${actKey('whirl')} a wall of fire · in the air, held, it bears you up · ${next}`;
    return `the ring · ${actKey('attack')} casts it, held it spins up · ${actKey('whirl')} whirls · in the air it slams · ${next}`;
  };
  const WORDS = { ring: ['cast', 'Cast the ring', 'whirl', 'Whirl'], bow: ['loose', 'Loose an arrow', 'volley', 'A volley'], bell: ['strike', 'Strike the bell', 'peal', 'A peal'], thread: ['lash', 'Lash the thread', 'circle', 'A circle overhead'], torch: ['flame', 'Throw an ember, or hold for the flame', 'wall', 'A wall of fire'] };
  // a phone's buttons say what the weapon in hand does
  function labelWeapon() {
    const [c1, c2, w1, w2] = WORDS[K?.combat?.weapon] || WORDS.ring, cast = $('#game-t-cast'), whirl = $('#game-t-whirl');
    if (cast) { cast.textContent = c1; cast.setAttribute('aria-label', c2); }
    if (whirl) { whirl.textContent = w1; whirl.setAttribute('aria-label', w2); }
    const bar = $('#game-weapons'); if (bar) barGlyph(bar, BAR.weapons(K?.combat?.weapon), `weapons · the ${K?.combat?.weapon || 'ring'}`);
  }
  function takeWeapon(w) {
    if (K.place === 'town') { say('nothing is carried here: people live in these streets', 3); return; }
    if (!chooseWeapon(K.combat, w)) return;
    st.weapon = K.combat.weapon; save(); labelWeapon();
    say(weaponWords(st.weapon), 6);
  }
  const actKey = (id) => (touch ? { attack: (WORDS[K?.combat?.weapon] || WORDS.ring)[0], whirl: (WORDS[K?.combat?.weapon] || WORDS.ring)[2], guard: 'guard', bind: 'bind', spawn: 'bots', board: 'ships', weapon: 'weapons' }[id] : input.device === 'pad' ? padLabel(input.bindings.pad[id]) : keyLabel(input.bindings.keys[id][0] || input.bindings.keys[id][1])) || id;

  // ---- the ships (stage 4). The bar's ships list: the five (those not made yet greyed); near one, a line to board it;
  // aboard, one to step off; with one put, one to send it away. One ship is put at a time, in front of the body.
  const floorAt = (x, z) => (K.world.ground ? Math.max(0, K.world.ground.height(x, z)) : 0);
  function listShips(show) {
    const el = $('#game-ship-list'), btn = $('#game-ships'); if (!el || !btn) return;
    const open = show ?? el.hidden;
    if (open) {
      listBuilds(false); listBots(false); listWeapons(false);
      const near = !K.aboard && nearShip(K.world.ships, K.body.p), any = K.world.ships[0];
      el.innerHTML = (K.aboard ? `<button type="button" class="login-alt game-build-down" data-ship="leave">step off the ${K.aboard.kind}</button>` : '')
        + (near ? `<button type="button" class="login-alt game-build-down" data-ship="board">board the ${near.kind}</button>` : '')
        + SHIPS.map((sh) => `<button type="button" class="login-alt" data-ship="${sh.kind}"${sh.ready ? '' : ' disabled aria-disabled="true"'}>${sh.label}${sh.ready ? capOf('call_' + sh.kind) : '<small>to come</small>'}</button>`).join('')
        + (any && !K.aboard ? `<button type="button" class="login-alt game-build-down" data-ship="away">send the ${any.kind} away</button>` : '')
        + '<button type="button" class="login-alt game-build-down" data-ship="yard">customize them</button>';
    }
    el.hidden = !open; btn.setAttribute('aria-expanded', String(open)); reTip();
  }
  // CITY: on the river, by the landing: there is no room for one among the rams
  async function moorShip(kind) {
    const S = SHIP_KIND[kind], m = await cityMooring(Math.max(...S.edges.map((e) => Math.abs(e[0])))); if (!root || K.place !== 'city' || K.aboard) return;
    const sh = placeShip(K.body, floorAt, kind), d = Math.hypot(m.x - K.body.p[0], m.z - K.body.p[2]); sh.p = [m.x, floorAt(m.x, m.z) + S.hover, m.z]; sh.yaw = m.yaw; K.world.ships = [sh]; nearSaid = shipGap(sh, K.body.p) <= S.board ? sh : null;
    say(`${/^[aeiou]/.test(kind) ? 'an' : 'a'} ${kind} waits on the river, by the landing${nearSaid ? '' : ` · ${d < 40 ? Math.round(d) : Math.round(d / 10) * 10} m off`} · ${actKey('board')} ${nearSaid ? '' : 'there '}boards it`, 6);
  }
  function putShip(kind) {
    if (K.aboard) { say(`you are aboard the ${K.aboard.kind}`, 3); return; }
    if (K.place === 'city') { moorShip(kind); return; }          // CITY
    if (K.place === 'road') { say('Oni is ship enough for this road', 3); return; }          // ROAD
    // called from anywhere: on the ground, in the air, on the water or on a deck (in the air it comes to the body's height)
    const aloft = K.body.flying || !K.body.grounded;
    K.world.ships = [placeShip(K.body, floorAt, kind)];
    nearSaid = K.world.ships[0];   // this says how to board it: the hint near its seat is not said over it at once
    const up = { dhow: 'takes you up to its helm', ark: 'lifts you up into its dome', carrier: 'lifts you up to its helm' }[kind] || 'boards it';
    const where = { skiff: 'in front of', ark: 'ahead of', carrier: 'ahead of' }[kind] || 'beside';
    say(`${/^[aeiou]/.test(kind) ? 'an' : 'a'} ${kind} comes ${aloft ? 'up' : 'down'} ${where} you${touch ? '' : ` · ${actKey('board')} ${up}`}`, 5);
  }
  const SAT = () => `you sit on the swing · ${touch ? 'the stick' : actKey('forward')} swings you higher · ${actKey('board')} again, or a jump, leaves it as it flies`;
  function boardOrLeave() {
    if (K.body.light) return;                          // in the light there is no ship to step into
    climbing = 0; settling = null; if (K.aboard) { const s = K.aboard; leave(s, K.body); K.aboard = null; say(`you step off the ${s.kind}`, 2); return; }
    const s = nearShip(K.world.ships, K.body.p), T = K.world.things;
    if (!s && T?.afloat()) { paddles = T.paddle(!T.paddling(), K.eye.yaw + Math.PI); sailSaid = null; say(paddles && T.sailing() ? `you take the helm, and the sail is set for you · ${touch ? 'the stick' : `${actKey('left')} and ${actKey('right')}`} steers · ${touch ? 'back' : actKey('back')} lets the sail go · ${actKey('board')} again leaves it` : paddles ? `you take the paddle · ${touch ? 'the stick drives it' : `${actKey('forward')} drives it, ${actKey('left')} and ${actKey('right')} turn it`} · ${actKey('board')} again puts it down` : 'you put the paddle down', 5); return; }
    if (!s && T?.swing()) { paddles = T.paddle(!T.paddling(), K.eye.yaw + Math.PI); say(paddles ? SAT() : 'you leave the swing', 5); return; }
    if (!s && T?.line()) { T.letLine(); say('you let go of the line', 3); return; }
    if (!s && T?.pulling()) { T.letLine(); say('you let go of the rope', 3); return; }
    if (!s && T?.cranking()) { T.paddle(false); paddles = false; say('you let the wheel go', 3); return; }
    // a house, used: up from the chair, the door before them, a seat or a bed, and what they carry set down where they look
    if (!s && T) {
      const y = K.eye.yaw + Math.PI, p = K.body.p;
      if (T.resting()) { T.rise(K.body); K.body.seated = null; return; }
      if (T.held()?.carry) { say(T.putDown(p, y, clamp(-K.eye.pitch * 0.8, -1, 0.6)) ? 'you set it down' : 'you let go', 2); return; }
      const d = !T.held() && T.useDoor(p, y); if (d) { sound.play('wood', null, d === 'open' ? 0.35 : 0.5); return; }
      const r = !T.held() && !T.seatNear(p) && !T.lightNear(p, y) && T.rest(p, y); if (r) { say(`${r === 'lie' ? 'you lie down' : 'you sit down'} · ${actKey('board')} again, or a step, gets you up`, 4); return; }
    }
    if (!s && T && !T.held() && T.sitDown(K.body.p, K.eye.yaw + Math.PI)) { paddles = true; say(SAT(), 5); return; }
    // a machine: the pin that holds it, the rope that hangs from it, what turns it
    if (!s && T && !T.held()) { const t = T.pullPin(K.body.p); if (t) { say(`you pull the pin of ${t.name}`, 3); return; } if (T.takeRope(K.body.p)) { say(`you have hold of the rope · walk, and you haul on it · ${actKey('board')} again lets go`, 5); return; } }
    if (!s && T && !T.held() && T.takeWheel(K.body.p)) { paddles = true; if (T.winding()) say(`you take hold of it · ${touch ? 'the stick, ahead,' : actKey('forward')} turns it, ${touch ? 'back' : actKey('back')} turns it back · ${actKey('board')} again lets go`, 5); else say(`you take the wheel · ${touch ? 'the stick' : `${actKey('forward')} and ${actKey('back')}`} turns it, and it works the pump · ${actKey('board')} again lets go`, 5); return; }
    if (!s && T) { if (T.held()) { T.letGo(); say('you let go', 2); return; } const h = T.grab(K.body.p); if (h && T.takeLine(T.at(h.b.thing))) { T.letGo(); say(`you have its line, and throw it up · ${actKey('board')} lets go`, 4); return; } if (h) { say(h.carry ? `you carry it · ${actKey('board')} again puts it down` : h.m > 1500 ? `you have hold of it · it is ${heavy(Math.round(h.m))}, and will hardly move` : `you have hold of it · walk, and it comes along · ${actKey('board')} again lets go`, 5); return; } }
    if (!s) { const far = K.world.ships[0]; if (far) say(`the ${far.kind} is ${Math.round(shipGap(far, K.body.p))} m off · come near it to board`, 3); return; }
    board(s, K.body); K.aboard = s;
    if (touch) { say(`aboard the ${s.kind} · a thumb on the left drives it · on the right it turns`, 6); return; }
    say(`aboard the ${s.kind} · ${touch ? 'the stick drives it' : `${actKey('forward')} drives it`} · it turns where you look · ${actKey('jump')} rises · ${actKey('down')} sinks · ${touch ? 'the gauge is its throttle' : `${actKey('sprint')} held opens the throttle (1 to 9 set it, 0 is lightspeed)`} · ${actKey('board')} steps off`, 8);
  }
  // the ships drawn, and those let be coasting to a stop
  const SHIP_ARTS = { skiff: createSkiffArt, dart: createDartArt, dhow: createDhowArt, ark: createArkArt, carrier: createCarrierArt };
  // THE SHIPYARD (shipyard.js): how each of the five looks, kept; a ship already out there wears a new look at once (other fins: it is made again)
  const looks = loadLooks(storage);
  function wearShip(kind, look) {
    looks[kind] = look; saveLooks(storage, looks); K.space?.wear(kind, look);
    for (const [sh, art] of K.shipArts) if (sh.kind === kind) { if (reshapes(art.look(), look)) { K.void.scene.remove(art.group); art.dispose(); K.shipArts.delete(sh); } else art.wear(look); }
  }
  function openYard() {
    if (!yard || yard.isOpen() || menu.isOpen() || chooser.isOpen()) return;
    wire?.release(); input.clear(); hideTip(); yard.open(K.renderer, { at: (K.space?.sh || K.aboard || K.world.ships[0])?.kind, plain: K.lite });
  }
  // ---- SEAT (ships/seat.js): aboard, the eye behind the ship or in its pilot's seat, kept; the one who flies with them;
  // the pane of glass before them
  const SEAT_KEY = 'y3k.game.seat', head = { yaw: 0, pitch: 0 }, EYE = new THREE.Vector3(), still0 = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let inside = false; try { inside = storage?.getItem?.(SEAT_KEY) === '1'; } catch { /* outside, then */ }
  const flown = () => (K?.space ? K.space.sh : K?.aboard) || null, inSeat = () => inside && !!flown() && pose < 0.05;
  function sit(on) {
    if (inside === on) return; inside = on; head.yaw = head.pitch = 0; still = 0; if (K?.eye) K.eye.has = false;
    try { storage?.setItem?.(SEAT_KEY, on ? '1' : '0'); } catch { /* for this visit */ }
    seatButton(); if (on) say(touch ? 'from the seat' : `from the seat · ${actKey('walk')} held looks about · ${actKey('zoomOut')} goes back outside`, 5);
  }
  function seatButton() {
    const b = $('#game-seat'); if (!b) return; const show = !!flown(), text = inside ? 'from outside' : 'from the seat';
    if (b.hidden === show) b.hidden = !show; if (b.textContent !== text) b.textContent = text;
  }
  // the hands aboard, before anything reads them: the zoom goes in and out, and a held head turns by itself
  function seatHands(inp, dt) {
    const s = flown(); if (!s) return; const zoom = inp.zoom - (inp.wheel || 0) * 0.0016;          // (the wheel is the throttle here)
    if (Math.abs(zoom) > 1e-9) { const next = stepIn(inside, zoom, st.zoom <= Math.max(ZOOM.min, SHIP_KIND[s.kind].view)); if (inside || next) { sit(next); inp.zoom = (inp.wheel || 0) * 0.0016; } }
    if (inside && turnHead(head, inp.look, !!inp.walk, dt)) inp.look = [0, 0];
  }
  // EARTH: from the seat one sees a hand's breadth off and 260 km: more than one picture's depth can tell apart, so the country is
  // drawn first, and then the ship round the eye over it
  function seated(V, camera, group) {
    const R = K.renderer, mask = camera.layers.mask, near = camera.near;
    group.visible = false; R.render(V.scene, camera); group.visible = true;
    group.traverse((o) => o.layers.enable(5)); for (const o of V.scene.children) if (o.isLight) o.layers.enable(5);
    const shade = R.shadowMap.autoUpdate; R.autoClear = R.shadowMap.autoUpdate = false; camera.layers.set(5); camera.near = 0.06; camera.updateProjectionMatrix(); R.clearDepth(); R.render(V.scene, camera);
    R.autoClear = true; R.shadowMap.autoUpdate = shade; camera.layers.mask = mask; camera.near = near; camera.updateProjectionMatrix();
  }
  // the ship's own group once it is drawn, and what is in it with the pilot
  function inShip(dt, art, kind, { env, pale, camera, say: said }) {
    seatButton();
    const seated = inSeat(); art?.within(seated); root.classList.toggle('in-seat', seated);
    const h = heart?.(), mate = !!art && !!h && st.beside;
    if (K.mateArt && (!mate || K.mateArt.scene !== art.body)) { K.mateArt.dispose(); K.mateArt = null; }
    if (mate) (K.mateArt ||= createBesideArt(art.body, { lite: K.lite || touch, aboard: true })).update(mateOf(kind), h, dt, env, pale);
    if (art && seated) (K.pane ||= createPane()).show(art.body, kind, said, { dt, aspect: camera.aspect, fov: camera.fov, tint: mate ? tintsOf(h.tints)[0] : null, level: h?.speaking ? 0.3 + 0.7 * (h.level || 0) : 0 });
    else K.pane?.hide();
    return seated;
  }
  let shipWake = 0, nearSaid = null, throttleTo = null, thrShown = -1, wheelQuiet = 1, wheelGate = false;
  // COMING OUT OF THE LIGHT, AND GOING ROUND (wrap.js; Colin, 19 Nov 2026: "when you exit lightspeed, you should always
  // continue going forward, and in front of you, there's the island. like, a globe"). A ship that has gone round comes
  // out with the island's middle straight ahead (under the veil, so it is not seen put there), flying on toward it; in
  // the void there is nothing to come to, and it only comes down to where the water can be seen. These two are all of
  // the globe there is in the view: with a real globe to fly round, they go.
  function outOfLight(sh) {
    const L = sh.light;
    if (!L || L.phase !== 'out' || L.placed) return;
    L.placed = true; L.round = wentRound(L.dist);
    if (!L.round) return;                                // a short hop: it is where it is
    const to = K.place === 'island' ? comeOut(sh.p, sh.yaw, MID) : [sh.p[0], Math.min(sh.p[1], GLOBE.high), sh.p[2]];
    K.eye.at.x += to[0] - sh.p[0]; K.eye.at.y += to[1] - sh.p[1]; K.eye.at.z += to[2] - sh.p[2];
    sh.p = to;
  }
  function globe() {
    if (K.place !== 'island') return;
    const p = K.aboard ? K.aboard.p : K.body.p, far = roundOf(p[0], p[2], MID);
    if (!far) return;
    if (K.aboard) { K.aboard.p[0] -= far[0]; K.aboard.p[2] -= far[1]; }
    shift(K.body, far[0], far[1]); K.eye.at.x -= far[0]; K.eye.at.z -= far[1];
  }
  // the wheel is a ship's throttle: a notch for every hundred of its turning (a mouse's click, a short stroke of two
  // fingers). A stroke stops at 9: only one begun there (after a moment's rest) goes on to the light
  function wheelThrottle(sh, turned, dt) {
    wheelQuiet += dt;
    if (!turned) return;
    const thr = sh.light && sh.light.phase !== 'out' ? 10 : sh.thr || 0;
    if (wheelQuiet > 0.3) wheelGate = thr >= THROTTLE.notches;
    wheelQuiet = 0;
    setThrottle(sh, clamp(thr - turned / 100, 0, wheelGate ? 10 : THROTTLE.notches));
  }
  // the throttle's gauge: shown aboard while it is open (or sprint is held, or the light is about the ship); a drag on it
  // sets it (the pointer free), the wheel too (ships.js THROTTLE)
  function gauge(inp) {
    thumbing();
    const el = $('.game-throttle'); if (!el) return;
    const sh = K.space || K.aboard, thr = sh ? (sh.light && sh.light.phase !== 'out' && !K.space ? 10 : sh.thr || 0) : 0, show = !!sh && (touch || thr > 0.01 || (!!sh.light && !K.space) || !!inp?.sprintHeld);
    if (el.hidden === show) el.hidden = !show;
    if (!show || Math.abs(thr - thrShown) < 0.01) return;
    thrShown = thr; el.style.setProperty('--thr', (thr / 10).toFixed(3)); el.classList.toggle('light', thr >= 10); el.setAttribute('aria-valuenow', String(Math.round(thr)));
    const n = el.querySelector('.game-throttle-n'); if (n) n.textContent = thr >= 10 ? 'c' : thr >= 0.5 ? String(Math.round(thr)) : '';
  }
  // the ships no one flies: they slow to a hover and ride it (ships.js), and a body standing on one goes with it
  function drift(dt) {
    for (const sh of K.world.ships) {
      if (sh === K.aboard) continue;
      const was = [...sh.p], wasYaw = sh.yaw, wasBob = sh.bob || 0;
      stepShip(sh, { move: [0, 0], yaw: sh.yaw - Math.PI, pitch: 0 }, dt, { floorAt, solid: (q) => K.world.solid(q) });
      if (K.body.on === sh && !K.body.light && K.body.p[1] - (K.body.floorY ?? 0) < 4) carryOn(sh, K.body, was, wasYaw, wasBob);
    }
  }
  function ships(dt) {
    const V = K.void, seen = new Set();
    for (const sh of K.world.ships) {
      let art = K.shipArts.get(sh);
      if (!art) { art = (SHIP_ARTS[sh.kind] || createSkiffArt)({ lite: K.lite, look: looks[sh.kind] }); K.shipArts.set(sh, art); V.scene.add(art.group); }
      seen.add(sh);
      art.update(sh, { t: K.clock, dt, aboard: sh === K.aboard, night: V.air ? V.air.state.night : LIGHTS[V.light].stars });
      // low and quick over the water, it drags a wake from its stern
      const v = Math.hypot(sh.v[0], sh.v[2]), lowOver = sh.p[1] - floorAt(sh.p[0], sh.p[2]);
      if (sh === K.aboard && v > 4 && lowOver < 2.4 && (shipWake -= dt) <= 0) {
        const back = SHIP_KIND[sh.kind].length / 2 + 0.1, bx = sh.p[0] - Math.sin(sh.yaw) * back, bz = sh.p[2] - Math.cos(sh.yaw) * back;
        if (K.world.wet(bx, bz)) V.drop(bx, bz, Math.min(0.5, 0.12 + v * 0.012) * (1 - lowOver / 2.6));
        shipWake = 0.05;
      }
    }
    for (const [sh, art] of K.shipArts) if (!seen.has(sh)) { V.scene.remove(art.group); art.dispose(); K.shipArts.delete(sh); }
    // coming near a ship (any part of it), the hint says how to board it (once each time)
    const near = !K.aboard && nearShip(K.world.ships, K.body.p);
    if (near && near !== nearSaid && !touch) say(`${actKey('board')} boards the ${near.kind}`, 3);
    nearSaid = near || null;
  }
  // a bot of a level comes up out of the water ahead, where the eye looks
  function callBot(level = st.level) {
    if (K.place === 'town') { say('not here: people live in these streets', 3); return; }
    if (K.place === 'city') { say('no machines here · its gods will answer you themselves', 3); return; }          // CITY
    if (K.place === 'road') { say('no machines here · Oni will answer you herself', 3); return; }          // ROAD
    const b = spawnBot(K.combat, K.body, K.eye.yaw, level);
    if (!b) { say('twelve is as many as the void holds at once', 3); return; }
    const w = K.combat.weapon, does = { bow: ['looses an arrow, held it draws harder', 'a volley'], bell: ['strikes the bell, held it tolls', 'a peal'], thread: ['lashes the thread, held it snares', 'a circle overhead'], torch: ['throws an ember, held it streams a flame', 'a wall of fire'] }[w] || ['casts the ring, held it spins up', 'whirls'];
    // (a phone's buttons are their own words: "cast casts the ring" said nothing)
    say(touch ? `a ${b.L.name} rises · tap ${actKey('attack')}, or hold it for more · guard blocks` : `a ${b.L.name} rises (level ${b.level}) · ${actKey('attack')} ${does[0]} · ${actKey('whirl')} ${does[1]} · ${actKey('guard')} guards · ${actKey('bind')} held binds it`, 6);
  }
  let hurtT = 0, foes = '', hpShown = -1, lightT = 0, lightSaid = '';
  function fought(e) {
    if (e.type === 'hurt') hurtT = Math.min(1, hurtT + 0.35 + e.damage / 30);
    else if (e.type === 'down') say('struck down · you stand again in a moment', PLAYER.down);
    else if (e.type === 'rise') say('standing again', 2);
  }
  // what the fight shows over the picture: the mark the ring goes for, how much the body has left, a flush when it is hit
  function hud(dt) {
    const C = K.combat, live = C.bots.length, hudEl = $('.game-hud'); if (!hudEl) return;
    const engaged = live > 0 || C.ring.mode !== 'held' || C.guard.up || C.bow.mode === 'drawing' || C.bell.mode === 'ringing' || C.torch.mode !== 'held' || C.fires.length > 0;
    hudEl.classList.toggle('on', !stand && (locked || engaged));
    hudEl.style.setProperty('--charge', C.ring.mode === 'charging' ? C.ring.charge.toFixed(2) : C.bow.mode === 'drawing' ? C.bow.draw.toFixed(2) : C.bell.mode === 'ringing' ? C.bell.power.toFixed(2) : '0');
    hudEl.classList.toggle('guard', C.guard.up);
    // a phone's fighting buttons come with a fight, or with a weapon taken from the bar's list: until then they stood over
    // whoever walks beside them, four words for something that had not happened yet
    if (touch) { if (engaged || C.player.hp < PLAYER.hp) K.fightT = 20; else K.fightT = Math.max(0, (K.fightT || 0) - dt); root.classList.toggle('at-peace', !K.armed && !K.fightT); }
    const hp = Math.round(C.player.hp), showHp = K.body.mode === 'survival' && (live > 0 || hp < PLAYER.hp);
    if (hp !== hpShown) { hpShown = hp; hudEl.style.setProperty('--hp', (hp / PLAYER.hp).toFixed(3)); }
    hudEl.classList.toggle('hp', showHp);
    hurtT = Math.max(0, hurtT - dt * 1.6);
    hudEl.style.setProperty('--hurt', hurtT.toFixed(3));
    hudEl.classList.toggle('down', C.player.down > 0);
    const line = K.body.light ? '' : live || C.broken ? `${live ? `${live} bot${live > 1 ? 's' : ''}` : 'no bots'} · ${C.broken} broken` : '';
    if (line !== foes) { foes = line; const el = $('.game-foes'); if (el) { el.textContent = line; el.hidden = !line; } }
  }

  // what stands, drawn: a drawing for each building, kept while it stands; and the light a body inside is seen by
  const SUN = new THREE.Vector3(), skyCol = new THREE.Color(), sunCol = new THREE.Color(), hearthCol = new THREE.Color(0.5, 0.62, 1.0);
  const ARTS = { shelter: createShelterArt, house: createHouseArt, workshop: createWorkshopArt, tower: createTowerArt, hall: createHallArt };
  function builds(dt) {
    const V = K.void, L = LIGHTS[V.light], seen = new Set(), A = V.air ? V.air.state : null;      // A: the true sky's own light, where it is drawn
    SUN.copy(V.key.position).sub(V.key.target.position).normalize();
    if (A) { sunCol.copy(A.sunCol); skyCol.copy(A.skyCol); }
    else { sunCol.set(L.key).multiplyScalar(L.keyAmt); skyCol.set(L.horizon).lerp(new THREE.Color(L.zenith), 0.5).multiplyScalar(0.55 * L.env); }
    let flame = 0, flameAt = null, fireCol = hearthCol, best = Infinity;
    for (const b of K.world.buildings) {
      let art = K.arts.get(b);
      if (!art) { art = ARTS[b.kind]({ lite: K.lite }); K.arts.set(b, art); V.scene.add(art.group); }
      seen.add(b);
      const k = KINDS[b.kind], [dx, dz] = k.door(b), inIt = K.world.within(b, K.body.p);
      const near = k.opens ? k.opens(b, K.body.p) : Math.hypot(K.body.p[0] - dx, K.body.p[2] - dz) < 2.6 || inIt;
      const r = art.update(b, { t: K.clock, dt, sun: [SUN.x, SUN.y, SUN.z], sunCol, sky: skyCol, near, hearthCol, night: A ? A.night : L.stars });
      // the light of the fire nearest the body (one light for all of them: a light that came and went would make every material again)
      const at = art.flameAt.clone().applyMatrix4(art.group.matrixWorld), d = at.distanceTo(new THREE.Vector3(K.body.p[0], K.body.p[1], K.body.p[2])) - (inIt ? 100 : 0);
      if (r.flame > 0 && d < best) { best = d; flame = r.flame; flameAt = at; fireCol = art.fireCol || hearthCol; }
    }
    for (const [b, art] of K.arts) if (!seen.has(b)) { V.scene.remove(art.group); art.dispose(); K.arts.delete(b); }
    // the platforms under buildings (buildings/plinth.js), risen as far as each is
    K.plinths ||= new Map();
    for (const b of K.world.buildings) if (b.plinth) { let a = K.plinths.get(b); if (!a) { a = createPlinthArt({ lite: K.lite }); K.plinths.set(b, a); V.scene.add(a.group); } a.update(b); }
    for (const [b, a] of K.plinths) if (!seen.has(b)) { V.scene.remove(a.group); a.dispose(); K.plinths.delete(b); }
    // the fire's light; and inside, the body seen by what gets in (the sun's own patch, or the shade)
    K.hearth.intensity = 2.2 * flame;
    if (flameAt) { K.hearth.position.copy(flameAt); K.hearth.color.copy(fireCol); }
    // or of what burns, if that is nearer or greater: the same one light
    const F = K.thingsArt?.fireLight(); K.hearth.distance = 7; if (F?.k > 0.01 && (!flameAt || F.k > flame || Math.hypot(F.p[0] - K.body.p[0], F.p[2] - K.body.p[2]) < best)) { K.hearth.position.set(...F.p); K.hearth.color.setRGB(1, 0.46, 0.16); K.hearth.distance = 14 + 6 * F.k; K.hearth.intensity = 26 * F.k * F.k ** 0.5; }
    // the lamps and hearths nearest them, each a light of its own, warm; a building's own fire keeps the first
    { const l = K.thingsArt?.fireLights() || [], at = K.body.p, by = l.map((q) => [q, Math.hypot(q.p[0] - at[0], q.p[1] - at[1] - 1, q.p[2] - at[2]) / (1 + q.k)]).sort((a, b) => a[1] - b[1]).slice(0, 3).map((q) => q[0]), own = flameAt && K.hearth.position.equals(flameAt), to = own ? K.lamps || [] : [K.hearth, ...(K.lamps || [])];
      if (l.length > 1 || own) to.forEach((h, i) => { const q = by[i]; h.intensity = q ? 26 * q.k ** 1.5 : 0; if (q) { h.position.set(...q.p); h.color.setRGB(1, 0.46 + 0.14 * Math.max(0, 1 - q.k), 0.16 + 0.12 * Math.max(0, 1 - q.k)); h.distance = 9 + 8 * q.k; } }); else for (const h of K.lamps || []) h.intensity = 0; if (l.length === 1 && !own) K.hearth.intensity = Math.max(K.hearth.intensity, 26 * l[0].k ** 1.5); }
    const inside = K.world.inside(K.body.p), head = [K.body.p[0], K.body.p[1] + BODY.tall * (K.body.lies ? 0.35 : 0.8), K.body.p[2]];
    const want = inside ? 0.12 + 0.88 * K.world.sunAt(head, [SUN.x, SUN.y, SUN.z]) : 1;
    K.indoor += (want - K.indoor) * ease(5, dt);
    V.setIndoor(K.indoor);
    K.figure.setEnv((A ? A.env : LIGHTS[V.light].env) * (0.3 + 0.7 * K.indoor) * (K.thingsArt ? 0.12 + 0.88 * K.thingsArt.skyAt(head) : 1));
  }

  // ---- SPACE (space/space.js): a ship that climbs out of the air flies on among the worlds; the place it left waits under it
  let leaving = null;
  // where nothing is built (the city, the town, space) the message box does not offer it (main.js asks)
  const canBuild = () => document.body.classList.toggle('no-building', !!root && (!!K.space || K.place === 'city' || K.place === 'road' || K.place === 'town'));
  async function leaveAir(asked = false) {
    if (K.space || leaving) return; leaving = true; climbing = 0; settling = null;
    try {
      const sh = K.aboard, from = sh && !asked ? { ...(K.place === 'earth' ? spotNow() : K.place === 'city' ? CITY_AT : {}), yaw: K.eye.yaw, pitch: K.eye.pitch, thr: Math.min(9, sh.thr || 0) } : null, make = await toSpace();          // CITY: up from where it stands
      if (!root || K.space || (from && K.aboard !== sh)) return;
      listShips(false); listBuilds(false); listBots(false); listWeapons(false); planEnd();
      K.toSpace = true; if (K.worn !== worn(st, airless())) dress(); K.toSpace = false;
      K.void.scene.remove(K.figure.group); K.at.ground = [...K.body.p]; if (K.aboard && K.aboard.p[1] > CLIMB && K.place !== 'earth') K.aboard.p[1] = CLIMB * 0.7;
      K.space = make({ renderer: K.renderer, root, storage, arts: SHIP_ARTS, look: (k) => looks[k], lite: K.lite, kind: sh?.kind || 'skiff', from, figure: K.figure, say, key: actKey, touch, onHome: (h) => { backDown(h); }, onGround: (h) => { comeDown(h); }, onLed: ledTo });
      if (sh) { sh.thr = 0; sh.v = [0, 0, 0]; }
      root.classList.add('in-space'); canBuild(); if (!from) say('', 0); standing = ''; still = 0; showMode();
    } catch (e) { console.error('[space]', e); say('space could not be opened here', 5); if (K.aboard) K.aboard.p[1] = Math.min(K.aboard.p[1], (K.place === 'earth' ? AIR + (K.world.ground.lift || 0) : CLIMB) - 200); }
    finally { leaving = null; }
  }
  // out of space: `h` over the island with its ship under the hands, or (none) back to the body where the place had it
  function endSpace(stay = false) {
    const s = K.space; if (!s) return; K.space = null; s.dispose({ stay }); K.body.seated = K.aboard; if (K.aboard) carry(K.aboard, K.body); else if (K.at.ground) { K.body.p = [...K.at.ground]; K.body.was = [...K.body.p]; K.body.v = [0, 0, 0]; } K.figure.group.position.set(0, 0, 0); K.figure.group.quaternion.identity(); K.void.scene.add(K.figure.group);
    root?.classList.remove('in-space'); canBuild(); K.eye.has = false; thrShown = -1; standing = ''; if (root) size();
    const el = $('.game-light'); if (el) { el.hidden = true; lightSaid = ''; }
  }
  // EARTH (earth/): down out of space anywhere but by the island; and on from one country's ground to the next
  async function comeDown(h) {
    const own = ownAt(h.lat, h.lon, h.body); if (own) { if (own === 'island') return backDown(h); await placeTo(own, true, h); if (h.led && K?.place === own) ledTo(h.led); return; }          // CITY: aboard still
    // (the frame it comes to is its anchor's: over a few tens of km north is north enough)
    const s = h.led && SHOWS[h.led.id];          // (taken there by their AI: it comes out where the place is seen, facing it)
    await placeTo('earth', true, { lat: h.lat, lon: h.lon, body: h.body, yaw: s ? -s.to * Math.PI / 180 - Math.PI : h.yaw + Math.PI, pitch: s ? s.pitch : clamp(h.pitch, -0.6, -0.12), kind: h.kind, thr: Math.min(5, h.thr || 0), ...(s ? { high: s.high } : {}) });
    if (s && root && K?.place === 'earth' && !K.space) ledTo(h.led);
  }
  // ---- TAKEN SOMEWHERE by their AI (../show.mjs; the way there: space/space.js lead). K.led: where to, or where one is; what it
  // kept to say is said when the place opens (main.js), once
  let been = null, beenT = 0;
  const wasAt = () => { if (!been) { try { been = readBeen(storage?.getItem?.(BEEN_KEY)); } catch { been = {}; } } return been; };
  const placeNow = () => { if (!K || placing) return null; if (K.space) { const s = K.space.read(); return s.journey || s.cross ? null : { place: 'space', by: s.star.id === 'sol' ? s.by : '', far: s.far, phase: s.phase, sight: s.star.sight, spotIn: s.spotIn, bar: s.air?.bar || 0 }; } return { place: K.place, ...(K.place === 'earth' ? { spot: spotNow() } : {}) }; };
  function ledTo(w) { if (!K) return; if (!w) { K.led = null; return; } K.led = { id: w.id, there: true, t: performance.now() }; const line = w.say; if (line) setTimeout(() => { if (root) window.dispatchEvent(new CustomEvent('y3k:taken', { detail: { say: line } })); }, 1200); }
  async function take(w) {
    const n = showFrom(w); if (!n || !root || !K) return; for (let i = 0; (placing || leaving) && i < 100; i++) await new Promise((f) => setTimeout(f, 200));          // (a place still opening is let open first)
    if (!root || !K || placing || leaving) return; if (n.id === STAY) { K.space?.lead(n); return; } menu?.close?.();
    if (shownAt(placeNow()).includes(n.id) && !SHOWS[n.id].by) { ledTo(n); return; }
    if (!K.space) { say(`to ${SHOWS[n.id].name}`, 5); await leaveAir(true); } if (!root || !K?.space) return;
    if (K.space.lead(n)) K.led = { id: n.id, there: false, t: performance.now() };
  }
  // where they have been, kept in this browser
  function beenStep(now) {
    if (now < beenT) return; const was = beenT; beenT = now + 5000; if (!was || document.hidden) return; const l = shownAt(placeNow()); if (K.led?.there && !l.includes(K.led.id) && !placing) K.led = null; if (!l.length) return;
    const b = wasAt(); for (const id of l) b[id] = (b[id] || 0) + 5; try { storage?.setItem?.(BEEN_KEY, JSON.stringify(b)); } catch { /* for this visit */ }
  }
  const showTold = () => { const l = K.space?.led && !K.led ? (K.led = { id: K.space.led.id, there: false, t: performance.now() }) : K.led; return toldOf(wasAt(), l && { id: l.id, there: l.there, min: (performance.now() - l.t) / 60000 }); };
  function spotNow() { if (K.place !== 'earth' || !K.earth) return st.spot; const p = K.aboard ? K.aboard.p : K.body.p, [lat, lon] = K.earth.ground.frame.from(p[0], p[2]); return (st.spot = { lat, lon, yaw: K.body.yaw, ...(K.earth.body ? { body: K.earth.body } : {}) }); }
  let moving = null, spotT = 0, ownT = 0, edgeT = 0;
  // CITY: past its last fields the wild country goes on, as it is there (tried again after a while where the line is bad)
  function cityStep(now) {
    const sh = K.aboard, p = sh ? sh.p : K.body.p, at = placing || now < edgeT ? null : cityEdge(p); if (!at) return; edgeT = now + 20000;
    placeTo('earth', true, { ...at, yaw: sh ? sh.yaw : K.body.yaw, ...(sh ? { kind: sh.kind, thr: sh.thr, high: Math.max(80, p[1]), pitch: K.eye.pitch } : {}) });
  }
  // ROAD: from Tyre or Karnak onto the sea road, and off it at the other end
  let sailing = false;
  async function sailOn(to) {
    if (sailing) return; sailing = true;
    try { const D = await import('./road/door.js'); if (to === 'road') { D.setOut(storage, K.void.heads || 'karnak'); await placeTo('road'); } else { D.cameIn(storage, to); if (to === 'karnak') { K.at.city = null; await placeTo('city'); } else { const c = await import('./earth/cities.mjs'); await placeTo('earth', true, c.wayTo('tyre')); } } }
    finally { sailing = false; }
  }
  function earthStep(now) {
    if (now > spotT) { spotT = now + 5000; spotNow(); saveT ||= now + 400; }
    const p = K.aboard ? K.aboard.p : K.body.p; if (placing || (Math.hypot(p[0], p[2]) < MOVE_ON && !(K.aboard && now > ownT))) return; ownT = now + 1000;          // CITY: a place made by hand may stand in the middle of a country
    const { lat, lon, body } = spotNow(), high = Math.max(0, p[1] - floorAt(p[0], p[2]));
    const own = ownAt(lat, lon, body, true); if (own && K.aboard) { const sh = K.aboard; if (own === 'island') backDown({ yaw: K.eye.yaw, thr: sh.thr, kind: sh.kind }); else placeTo(own, true, { kind: sh.kind, thr: sh.thr }); return; }          // CITY: aboard still
    if (Math.hypot(p[0], p[2]) < MOVE_ON) return;
    if (!moving) { const m = moving = { E: null, from: K.earth.site }; lightEarth({ lat, lon, high, body }, { renderer: K.renderer, lite: K.lite, light: st.light, alive: () => !!root && K.place === 'earth' && !K.space }).then((E) => { m.E = E; if (!E) moving = null; }).catch(() => { setTimeout(() => { if (moving === m) moving = null; }, 8000); }); }
    const E = moving.E, { from } = moving; if (!E) return; moving = null; if (E.site === K.earth.site || from !== K.earth.site) {          // (or they are somewhere else by now)
      E.land.dispose(); return; }
    // the same ship, the same way through the sky: north there is turned a little from north here
    const [x, z] = E.ground.frame.to(lat, lon), G = K.earth.ground.frame, q = G.from(p[0], p[2] - 100), n = E.ground.frame.to(q[0], q[1]), turn = Math.atan2(n[0] - x, -(n[1] - z)), sh = K.aboard, y = p[1] - (K.world.ground.lift || 0) + (E.ground.lift || 0), yaw = K.eye.yaw - turn, was = K.eye.pitch, v = sh ? sh.v : K.body.v, c = Math.cos(-turn), s = Math.sin(-turn), v2 = [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c], by = (sh ? sh.yaw : K.body.yaw) - turn, fly = K.body.flying; E.x = x; E.z = z;
    placeTo('earth', false, { lat, lon, body, yaw: by, ready: E, ...(sh ? { kind: sh.kind, ship: sh, thr: sh.thr, y } : {}) }).then(() => { if (!root) return; K.eye.yaw = yaw; K.eye.pitch = was; if (sh) sh.v = v2; else { K.body.v = v2; K.body.flying = fly; K.body.p[1] = Math.max(K.body.p[1], y); } });
  }
  async function backDown(h) {
    if (K.place !== 'island') await placeTo('island', false);
    if (!root) return; const kind = h.kind; endSpace();
    if (K.place !== 'island') return;
    K.body.seated = null; let sh = K.aboard; if (!sh || sh.kind !== kind) { sh = placeShip(K.body, floorAt, kind); K.world.ships = [sh]; }
    // over the sea off the lagoon, coming in toward the island whichever way it came down
    const f = [-Math.sin(h.yaw), -Math.cos(h.yaw)];
    sh.p = [MID[0] - f[0] * 7000, 2400, MID[1] - f[1] * 7000]; sh.yaw = h.yaw + Math.PI; sh.v = [f[0] * 60, -20, f[1] * 60]; sh.thr = 4; sh.gear = 0;
    K.aboard = sh; board(sh, K.body); K.eye.yaw = h.yaw; K.eye.pitch = -0.28; say(`${SHAPE.name}, ahead · home`, 6); if (h.led) ledTo(h.led);
  }
  function inSpace(now, dt, inp, paused, posing) {
    const s = K.space, cv = K.renderer.domElement;
    if (!paused) {
      if (!s.glass) seatHands(inp, dt);          // SEAT
      if (inp.wheel) { if (s.glass) inp.glass = inp.wheel * 0.0016; else if (!s.listing && s.thr <= 9) s.thr = clamp(s.thr - inp.wheel / 100, 0, 9); const z = inp.zoom - inp.wheel * 0.0016; inp.zoom = Math.abs(z) < 1e-9 ? 0 : z; }
      if (inp.zoom && !s.glass) { st.zoom = clamp(st.zoom * Math.exp(inp.zoom), ZOOM.min, ZOOM.max); saveT = now + 600; }
      if (throttleTo != null) { s.thr = throttleTo; throttleTo = null; }
      for (const id of inp.shortcuts || []) { if (ABOARD[id]) s.thr = ABOARD[id]; else if (DOES[id][0] === 'ship') s.ship(DOES[id][1]); }
      if (inp.menu) openMenu();
    }
    // the body in its seat, in the ship's own numbers (its cloth is reckoned in the world's: so while it is, the ship is the world)
    const g = K.figure.group; g.position.set(0, 0, 0); g.quaternion.identity(); g.parent?.matrixWorld.identity(); g.matrixWorld.identity();
    if (K.body.seated !== s.sh) board(s.sh, K.body); else carry(s.sh, K.body);
    K.body.light = null; K.body.v = [0, 0, 0]; shown(K.body, pos); K.figure.update(K.body, paused ? 0 : dt, pos); K.figure.group.visible = !inSeat();
    s.frame(paused || posing ? null : inp, { dt: paused ? 0 : dt, zoom: st.zoom, w: cv.clientWidth, h: cv.clientHeight, paused, seat: inShip(paused ? 0 : dt, s.art, s.sh.kind, { env: s.env, pale: false, camera: s.camera, say: paneOf({ line: s.line(), thr: s.thr }) }) ? { eye: eyeOf(s.sh.kind), ...head, lean: still0?.matches ? 0 : 1 } : null });          // SEAT
    if (!K.space) return;
    gauge(paused ? null : inp); { const h = s.hear(paused ? 0 : dt), q = heart?.(); sound.there(null, paused ? 0 : dt, { suit: airless(), ship: true, thr: h.hull || 0, P: h.P, ms: h.ms, near: h.near }); sound.step({ sea: 0, wind: h.wind, night: 0, all: q && (q.speaking || q.mood === 'listening') ? 0.3 : 0.9, roofed: true }, paused); for (const f of h.notes || []) sound.play(`first${Math.round(f)}`, null, 1, FIRST_NOTE(f)); if (h.boom > 0.03) sound.play('thunder', null, h.boom); }          // (only a giant's air is heard out here)
    if (now > lightT) { lightT = now + 120; const line = s.line(); if (line !== lightSaid) { lightSaid = line; const el = $('.game-light'); if (el) { el.textContent = line; el.hidden = !line; } } }
    if (sayUntil && now > sayUntil) sayUntil = 0;
    if (!sayUntil) { const h = hint(); if (h !== standing) { standing = h; const el = $('.game-hint'); if (el) { el.textContent = h; el.hidden = !h; seatHint(); } } } else standing = null;
    if (now - seatAt > 500) seatHint();
    if (saveT && now > saveT) { saveT = 0; save(); }
  }

  function size() {
    const holder = $('.game-canvas'); if (!holder || !K) return;
    const w = holder.clientWidth, h = holder.clientHeight;
    if (!w || !h) return;
    K.rs = ratios(window.devicePixelRatio || 1, w, h, hand);
    const dpr = K.rs[Math.min(K.fine.level, K.rs.length - 1)];
    K.renderer.setPixelRatio(dpr); K.renderer.setSize(w, h, false);
    K.camera.aspect = w / h; K.camera.updateProjectionMatrix();
    K.void.resize(w, h, dpr);
    still = 0;                       // a canvas that changed size is blank until it is drawn again
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!root || document.hidden) { last = 0; return; }
    if (last) K.ms += (now - last - K.ms) * 0.05;       // how long a frame takes, lately (read below)
    const since = last ? now - last : 0;
    const dt = last ? clamp((now - last) / 1000, 0, 0.1) : 1 / 60; last = now;
    if (yard.isOpen()) { yard.frame(dt); still = 0; return; }      // the shipyard has the canvas: the game waits
    const posing = chooser.isOpen();                   // the body sheet is open: the body stands to be looked at, and the hands are not read
    const paused = !posing && (root.inert || menu.isOpen());        // another sheet is open over the game: it waits
    wire.poll();
    // …and a waiting picture is not drawn again (a frosted sheet over a live canvas re-blurs every frame: 32 ms a frame
    // at a phone's size, measured), except for the few frames after something it shows has changed
    if (!paused) still = 0; else if (++still > 4) return;
    // how fine it is drawn (fine.js). The watch is told how long the frames are; what it changes, it changes
    // before this frame is drawn
    if (!since) { if (rest(K.fine) === 'ratio') size(); }
    else if (!paused && K.rs) { const did = watch(K.fine, since, K.rs); if (did === 'ratio') size(); else if (did === 'plain' && !K.lite) plain(); if (K.later && !K.lite) plain(); }          // CITY: later, once nobody is being answered
    if (K.figure.soon && !K.space && bodies() && !dress()) K.figure.soon = false;       // the body is here (figure-soon.js): it takes the place of the light that stood for it
    if (K.worn !== worn(st, airless())) dress();
    const { body, eye, camera, figure } = K, V = K.void;
    const inp = paused || posing ? IDLE : input.frame(dt);
    beenStep(now);
    if (K.space) { inSpace(now, dt, inp, paused, posing); return; }          // SPACE: the frame is its own there
    if (!paused) {
      K.clock += dt;
      if (K.aboard) seatHands(inp, dt);          // SEAT
      eye.yaw += inp.look[0];
      if (eye.yaw > Math.PI) eye.yaw -= 2 * Math.PI; else if (eye.yaw < -Math.PI) eye.yaw += 2 * Math.PI;
      eye.pitch = clamp(eye.pitch + inp.look[1], PITCH[0], PITCH[1]);
      // aboard a ship the wheel is its throttle; the eye's zoom keeps its keys
      if (K.aboard) { wheelThrottle(K.aboard, inp.wheel || 0, dt); if (inp.wheel) { const z = inp.zoom - inp.wheel * 0.0016; inp.zoom = Math.abs(z) < 1e-9 ? 0 : z; } }
      if (inp.zoom) { st.zoom = clamp(st.zoom * Math.exp(inp.zoom), ZOOM.min, ZOOM.max); saveT = now + 600; }
      if (inp.modeToggle) modeTo(body.mode === 'survival' ? 'creative' : 'survival');
      if (inp.build) buildHere();
      if (plan) {
        // the blueprint takes the hands that would cast, turn a ship's seat and open the controls: place, turn, leave
        if (inp.board) { plan.turn = (plan.turn + 1) % 8; inp.board = false; }
        if (inp.menu) { planEnd(); inp.menu = false; }
        if (plan && inp.whirl && plan.r?.did === 'steep') { plan.choice = plan.choice === 'level' ? 'platform' : 'level'; inp.whirl = false; }
        if (plan && inp.attackPressed) planPlace();
        inp.attack = inp.attackPressed = inp.whirl = false;
      }
      if (inp.spawn) callBot();
      if (inp.weapon) takeWeapon(nextWeapon(K.combat.weapon));
      if (inp.board && !K.aboard && V.speak?.()) inp.board = false;          // CITY: a god is spoken to
      if (inp.board) boardOrLeave();
      // one key each: a weapon in hand, a building's blueprint, a ship called down (input.js SHORT), as the bar's lists do;
      // while a blueprint is shown only a building's key acts (that building is shown instead: 1 and 2 are the blueprint's)
      // aboard a ship some of them are its throttle instead (input.js ABOARD: 1 to 9, and the light)
      for (const id of inp.shortcuts || []) {
        if (K.aboard && ABOARD[id]) { setThrottle(K.aboard, ABOARD[id]); continue; }
        if (body.light) continue;
        const [what, kind] = DOES[id]; if (plan && what !== 'build') continue; if (what === 'weapon') takeWeapon(kind); else if (what === 'build') buildHere(kind); else putShip(kind);
      }
      if (inp.menu) openMenu();
      K.world.update(dt);
      if (plan) planStep();
      // struck down, the body does nothing; spinning the ring up or guarding, it walks
      const C = K.combat, down = C.player.down > 0;
      drift(dt);
      const T0 = K.world.things;
      if (K.aboard) {
        // aboard: the ship flies under the hands, and the body sits in it
        if (throttleTo != null) { setThrottle(K.aboard, throttleTo); throttleTo = null; }
        if ((climbing || settling) && (takesOver(inp) || K.aboard.light)) { climbing = 0; settling = null; }
        if (climbing) { climbing += dt; eye.pitch += (CLIMBS.pitch - eye.pitch) * (1 - Math.exp(-1.6 * dt)); if ((K.aboard.thr || 0) < 9) setThrottle(K.aboard, Math.min(9, (K.aboard.thr || 0) + 4 * dt)); K.aboard.p[1] += climbBy(climbing) * dt; }
        stepShip(K.aboard, { move: inp.move, yaw: eye.yaw, pitch: eye.pitch, up: inp.up, down: inp.down, sprint: inp.sprintHeld ?? inp.sprint }, dt, { floorAt, solid: (q) => K.world.solid(q) });
        if (settling) settles(dt, eye);
        if (K.place === 'earth' && K.aboard.light) { K.aboard.light = null; K.aboard.thr = 9; const v = Math.hypot(...K.aboard.v); if (v > 400) K.aboard.v = K.aboard.v.map((x) => x * 288 / v); say('the light is for the space between worlds · climb out of the air first', 5); }          // EARTH
        outOfLight(K.aboard);
        carry(K.aboard, body);
        if (K.aboard.p[1] - (K.world.ground?.lift || 0) > (K.place === 'earth' ? AIR : CLIMB) && !K.aboard.light && K.place !== 'town') leaveAir();          // SPACE
      } else advance(body, { ...(down ? IDLE : paddles && T0?.paddling() ? { ...inp, move: [0, 0], sprint: false, dash: false } : C.slow ? { ...inp, walk: true, sprint: false } : inp), yaw: eye.yaw, pitch: eye.pitch }, dt);
      thingsStep(dt, down ? IDLE : inp, now); seeing(dt, inp); laying(dt);
      body.light = K.aboard?.light || null;          // the light is the ship's: the eye, the line and the drawing read it here
      globe();
      // what the body did, on the water
      for (const e of body.events.splice(0)) {
        const at = e.at || body.p;
        const wet = K.world.wet(at[0], at[2]) && at[1] < 0.05;
        if (MOVES[e.type]) sound.play(wet && e.type === 'land' ? 'splash' : MOVES[e.type], null, e.type === 'land' ? clamp((e.speed || 0) / 8, 0.25, 1.3) : 1);
        if (e.type === 'jump') { if (wet) V.drop(at[0], at[2], 0.2); }
        else if (e.type === 'land') { figure.land(e.speed); if (V.tread && Math.abs(at[1] - K.world.ground.floor(at[0], at[2])) < 0.35) V.tread(at[0], at[2], 1, body.yaw, clamp(e.speed, 0.5, 8)); if (wet) { V.drop(at[0], at[2], clamp(0.12 + 0.045 * e.speed, 0.12, 0.6)); if (e.speed > 5) V.drop(at[0] + 0.05, at[2] - 0.03, 0.25); } }
        else if (e.type === 'dash') wake = 0;
        else if (e.type === 'fly') { showMode(); if (e.tapped) say('you let go of the air', 2); }
        else if (e.type === 'light' && (e.on === 'go' || e.home) && K.world.wet(at[0], at[2]) && at[1] < 8) V.drop(at[0], at[2], e.home ? 0.45 : 0.6);   // the water rings under where it sets out and where it comes home
      }
      // the fight: the ring and the bots, once the body has moved (aimed along the eye's line as it was drawn last)
      camera.getWorldDirection(AIM);
      stepCombat(C, dt, { body, aim: { from: [camera.position.x, camera.position.y, camera.position.z], dir: [AIM.x, AIM.y, AIM.z] },
        hands: down || K.aboard || body.light || K.place === 'town' ? {} : { attack: inp.attack, attackPressed: inp.attackPressed, guard: inp.guard, guardPressed: inp.guardPressed, sweep: inp.whirl, bind: inp.bind, bindPressed: inp.bindPressed },
        creative: body.mode === 'creative', world: K.world, friend: !!K.beside?.p && Math.hypot(K.beside.p[0] - body.p[0], K.beside.p[2] - body.p[2]) < 9 });
      const evs = C.events.splice(0);
      V.fought?.(C, evs, body, { from: [camera.position.x, camera.position.y, camera.position.z], dir: [AIM.x, AIM.y, AIM.z] });          // CITY: what comes at a god, and what she makes of it
      K.fight.events(evs); sound.fight(evs, body.p, eye.yaw + Math.PI);
      for (const e of evs) fought(e);
      if (C.face > 0 && !body.flying) body.yaw = turnTo(body.yaw, C.faceYaw, 16 * dt);
      // something fast and low drags a wake: a dash along the water, a flier skimming it
      const speed = Math.hypot(body.v[0], body.v[2]);
      const low = body.dashT > 0 ? body.p[1] < 0.6 : body.flying && body.p[1] < 1.6 && speed > 5;
      wake -= dt;
      if (low && wake <= 0 && K.world.wet(body.p[0], body.p[2])) { V.drop(body.p[0], body.p[2], body.dashT > 0 ? 0.26 : 0.16 * (1 - body.p[1] / 1.6)); wake = body.dashT > 0 ? 0.04 : 0.09; }
    }
    // the body sheet: the eye goes to it and comes back; the body turns to face the person, and as the sheet's buttons turn it
    pose += ((posing ? 1 : 0) - pose) * ease(7, dt);
    if (posing) { let by = eye.yaw + turned - body.yaw; by -= 2 * Math.PI * Math.round(by / (2 * Math.PI)); body.yaw += by * ease(6, dt); }
    shown(body, pos);
    if (!paused && figure.hold) figure.hold(holding(dt));
    figure.group.position.set(0, 0, 0); figure.group.quaternion.identity(); figure.group.matrixWorld.identity();      // SPACE: its cloth is reckoned in the world's numbers; `tip` turns the whole after (a climbing pilot's cape flew off on its own)
    for (const [x, z] of figure.update(body, paused ? 0 : dt, pos)) {
      const wet = K.world.wet(x, z), hv = Math.hypot(body.v[0], body.v[2]);
      if (pos[1] < 0.05 && wet) V.drop(x, z, 0.1 + 0.012 * hv);
      if (V.tread && body.grounded && Math.abs(pos[1] - K.world.ground.floor(x, z)) < 0.35) V.tread(x, z, hv, body.yaw);          // the dust of another world
      if (!paused && body.grounded) sound.play(wet ? 'water' : K.world.ground && Math.abs(pos[1] - K.world.ground.floor(x, z)) < 0.35 ? 'sand' : 'hard', null, clamp(0.4 + hv / 9, 0.4, 1.2));
    }
    // struck down: the body goes over backward where it stood, and comes up again
    K.fallen += ((K.combat.player.down > 0 ? 1 : 0) - K.fallen) * ease(K.combat.player.down > 0 ? 7 : 4, dt);
    // along a wall the body leans out from it, its feet the nearest of it: leaning in, its head was inside the wall (25 Dec 2026)
    const wr = body.wallrun, lean = wr ? 0.42 * Math.sign(wr.n[0] * -Math.cos(body.yaw) + wr.n[1] * Math.sin(body.yaw)) : 0;
    K.lean = (K.lean || 0) + (lean - (K.lean || 0)) * ease(12, dt);
    K.lain = (K.lain || 0) + ((body.lies ? 1.12 : 0) - (K.lain || 0)) * ease(5, dt); if (K.lain > 0.02) pos[1] += 0.13 * Math.min(1, K.lain);
    tip(figure, pos, body.yaw, Math.max(K.fallen, K.lain), K.lean, K.aboard);
    // far from where the numbers began, they begin again under the body
    if (K.place === 'earth') earthStep(now);          // EARTH
    else if (K.place === 'city') cityStep(now);          // CITY
    { const to = placing || K.aboard ? null : V.onward?.(); if (to) sailOn(to); }          // ROAD
    const far = K.world.ground ? null : rebase(body.p[0], body.p[2]);
    if (far) { K.origin = [(K.origin?.[0] || 0) + far[0], (K.origin?.[1] || 0) + far[1]]; shift(body, far[0], far[1]); V.rebase(far[0], far[1]); K.world.shift(far[0], far[1]); if (K.place === 'town') K.town?.shift(far[0], far[1]); K.beside?.shift(far[0], 0, far[1]); K.sky?.drones.shift(far[0], 0, far[1]); K.journey?.shift(far[0], far[1]); shiftCombat(K.combat, far[0], far[1]); K.fight.shift(far[0], far[1]); eye.at.x -= far[0]; eye.at.z -= far[1]; shown(body, pos); figure.update(body, 0, pos); tip(figure, pos, body.yaw, K.fallen, K.lean || 0, K.aboard); }

    // the eye. While the body sheet is open it stands back far enough for the whole body, level with its middle,
    // and the body is put in what the sheet leaves of the room
    if ((posing || stand) && !K.size) K.size = sized(figure, pos);
    if (posing) {
      if (!stand || now > standT) {
        standT = now + POSE.every;
        const sheet = chooser.rect(), cv = $('.game-canvas').getBoundingClientRect(), room = $('.game-room')?.getBoundingClientRect() || cv, bar = $('.game-bar')?.getBoundingClientRect();
        if (sheet) stand = standIn(cv, { left: room.left, right: room.right, bottom: room.bottom, top: Math.max(room.top, bar ? bar.bottom : room.top) }, sheet, { fov: FOV, tall: K.size.tall, wide: K.size.wide });
        if (sheet) stand.near = standIn(cv, { left: room.left, right: room.right, bottom: room.bottom, top: Math.max(room.top, bar ? bar.bottom : room.top) }, sheet, { fov: FOV, tall: 0.56, wide: 0.5, least: 0.7 });
      }
    } else if (stand && pose < 0.002) { stand = null; pose = 0; camera.clearViewOffset(); }
    K.near = (K.near || 0) + ((posing && chooser.near() ? 1 : 0) - (K.near || 0)) * ease(5, dt);       // choosing a face, the eye comes up to it
    const u = stand ? pose : 0, abed = Math.min(1, (K.lain || 0) / 1.12) * (1 - u), pitch0 = eye.pitch + (POSE.pitch - eye.pitch) * u - 0.5 * abed;          // (someone lying down is looked at from over them)
    const tx = pos[0] - Math.sin(body.yaw) * 0.8 * abed, ty = pos[1] - 0.95 * abed + figure.look + ((K.size ? K.size.tall / 2 + (figure.look * 1.09 - K.size.tall / 2) * K.near : figure.look) - figure.look) * u, tz = pos[2] - Math.cos(body.yaw) * 0.8 * abed;
    if (!eye.has) { eye.at.set(tx, ty, tz); eye.has = true; eye.d = st.zoom; }
    else if (body.light && body.light.phase !== 'gather') eye.at.set(tx, ty, tz);     // in the light the eye keeps up at once
    else { const kh = ease(16, dt), kv = ease(10, dt); eye.at.x += (tx - eye.at.x) * kh; eye.at.z += (tz - eye.at.z) * kh; eye.at.y += (ty - eye.at.y) * kv; }
    // a ship at its throttle's top would leave the eye behind (a skiff at 288 m/s, eighteen metres): it pulls ahead of
    // the eye by a third of how far back the eye stands, and no more
    if (K.aboard && !stand) {
      const lx = tx - eye.at.x, ly = ty - eye.at.y, lz = tz - eye.at.z, lag = Math.hypot(lx, ly, lz), most = 0.33 * Math.max(st.zoom, SHIP_KIND[K.aboard.kind].view);
      if (lag > most) { const k = 1 - most / lag; eye.at.x += lx * k; eye.at.y += ly * k; eye.at.z += lz * k; }
    }
    const sy = Math.sin(eye.yaw), cy = Math.cos(eye.yaw);
    const along = (p) => { const c = Math.cos(p); return [-sy * c, Math.sin(p), -cy * c]; };
    const zoomNow = K.aboard ? Math.max(st.zoom, SHIP_KIND[K.aboard.kind].view) : st.zoom;          // aboard, the eye stands back enough for the ship
    let d = zoomNow + ((stand ? stand.d + (stand.near.d - stand.d) * K.near : zoomNow) - zoomNow) * u;
    // running along a wall on the eye's right, the eye stands off the body's other shoulder (the wall would bring it in close)
    const onWall = body.wallrun, flip = onWall && onWall.n[0] * cy - onWall.n[1] * sy < 0 ? -1 : 1;
    eye.side = (eye.side ?? 1) + (flip - (eye.side ?? 1)) * ease(onWall ? 14 : 5, dt);
    eye.wall = (eye.wall || 0) + ((onWall ? 1 : 0) - (eye.wall || 0)) * ease(onWall ? 9 : 2.5, dt);     // and steps a metre out from it
    // a building in the way: the eye comes in rather than go into a wall or a dome; where that would leave it too near
    // the body (its back to a wall), the eye rises instead and looks down over it
    const from = [eye.at.x, eye.at.y, eye.at.z], walls = (K.world.buildings.length || K.world.ground || K.world.ships.length) && !stand;
    // the lowest the eye goes: over the water, or inside a building over the floor the body stands on
    const indoors = walls && K.world.inside(body.p), lowest = indoors ? Math.max(WATER, body.floorY ?? 0) : WATER;
    const room = (p, dd) => { const f = along(p), s0 = eye.side * (SHOULDER * Math.min(1, dd / 4) + eye.wall); return dd * K.world.eye(from, [from[0] - f[0] * dd + cy * s0, Math.max(lowest + 0.1, from[1] - f[1] * dd), from[2] - f[2] * dd - sy * s0], K.aboard); };
    let lift = 0;
    if (walls) {
      let best = room(pitch0, d);
      for (const l of [0.35, 0.7, 1.0]) { if (best >= Math.min(d, 1.3)) break; const dd = room(clamp(pitch0 - l, PITCH[0], PITCH[1]), d); if (dd > best + 0.05) { best = dd; lift = l; } }
      if (best < 0.6) lift = 0;               // nowhere gives it room: it stays just behind the head, looking where it was looking
    }
    eye.lift = (eye.lift || 0) + (lift - (eye.lift || 0)) * ease(6, dt);
    const pitch = clamp(pitch0 - eye.lift, PITCH[0], PITCH[1]), [fx, fy, fz] = along(pitch);
    let squeezed = false;
    if (walls) { const dd = Math.max(0.35, room(pitch, d)); squeezed = dd < d - 1e-3; d = dd; }
    if (fy > 1e-4 && (!K.world.ground || indoors)) d = Math.min(d, Math.max(0.5, (eye.at.y - (lowest + 0.14)) / fy));   // looking up: the eye comes in rather than go under the water or the floor (on the island the ground's own line keeps it out)
    eye.d = d < eye.d ? d : eye.d + (d - eye.d) * ease(8, dt);
    // an eye that a wall has brought within arm's length of the head would be inside the body: it is not drawn then
    // (until the eye has room again; with nothing built, as it always was)
    if (squeezed && eye.d < 0.65) eye.hide = true; else if (eye.d >= 0.65 || !walls) eye.hide = false;
    figure.group.visible = !eye.hide;
    const side = eye.side * (SHOULDER * Math.min(1, eye.d / 4) + eye.wall) * (1 - u);
    camera.position.set(eye.at.x - fx * eye.d + cy * side, Math.max(lowest + 0.1, eye.at.y - fy * eye.d), eye.at.z - fz * eye.d - sy * side);
    camera.rotation.set(pitch, eye.yaw, 0, 'YXZ');
    const fov = FOV + 12 * smooth(SPRINT + 1, 46, Math.hypot(body.v[0], body.v[2])) + (K.aboard ? 9 * Math.min(1, (K.aboard.thr || 0) / THROTTLE.notches) : 0) + 20 * (body.light ? body.light.frac : 0);    // the view opens a little at speed (a ship's throttle too), and more toward light
    eye.fov += (fov - eye.fov) * ease(6, dt);
    if (Math.abs(camera.fov - eye.fov) > 0.02) { camera.fov = eye.fov; camera.updateProjectionMatrix(); }
    // the picture is slid so the body stands in what the sheet leaves (the mirror's eye takes the same slide: void.js copies this one's projection)
    if (stand) { const cv = K.renderer.domElement; camera.setViewOffset(cv.clientWidth || 1, cv.clientHeight || 1, stand.x * u, stand.y * u, cv.clientWidth || 1, cv.clientHeight || 1); }
    camera.updateMatrixWorld();

    builds(dt);
    ships(paused ? 0 : dt);
    // SEAT: the eye put in the ship where it is drawn now, leaning as it leans
    { const sh = K.aboard, art = sh && K.shipArts.get(sh), L = LIGHTS[V.light];
      if (inShip(paused ? 0 : dt, art || null, sh?.kind, { env: L.env, pale: !(L.stars > 0), camera, say: sh && paneOf({ v: Math.hypot(...sh.v), high: sh.p[1] - floorAt(sh.p[0], sh.p[2]), place: K.place === 'island' ? SHAPE.name : K.place === 'earth' ? degrees(...K.world.ground.frame.from(sh.p[0], sh.p[2]), K.earth.body) : K.place === 'city' ? CITY_NAME : 'the void', thr: sh.light ? 10 : sh.thr || 0 }) })) {
        art.body.updateWorldMatrix(true, false); art.body.localToWorld(EYE.set(...eyeOf(sh.kind))); camera.position.copy(EYE); figure.group.visible = false;
        camera.rotation.set(eye.pitch + head.pitch, eye.yaw + head.yaw, still0?.matches ? 0 : -(sh.bank || 0), 'YXZ'); camera.updateMatrixWorld();
      } }
    town(paused ? 0 : dt);
    beside(paused ? 0 : dt);
    skyStep(paused ? 0 : dt, inp);          // SHOW
    journey(paused ? 0 : dt, now);
    thingsDraw(paused ? 0 : dt); livingStep(paused ? 0 : dt); weatherStep(paused ? 0 : dt, now);
    hear(now, paused, pos, dt);
    if (V.live && !paused) V.live(dt, K.clock, body, K.world);   // the island's palms, birds, woodhens and turtles
    // the fist, from the body's own bones: what is in hand is drawn in it, and leaves from it (combat.js handOf)
    let fist = null;
    if (figure.grip && figure.group.visible && !K.aboard) {
      figure.grip.getWorldPosition(GRIP.p); figure.grip.getWorldQuaternion(GRIP.q); GRIP.reach = HOLD.reach; fist = GRIP;
      body.grip = [GRIP.p.x, GRIP.p.y, GRIP.p.z];
    } else body.grip = null;
    K.fight.update(K.combat, paused ? 0 : dt, camera, body, fist);
    { const off = K.place === 'town' || body.lies || body.seated === 'rest' || inSeat() || !!V.talking?.(); if (K.fight.off !== off) { K.fight.off = off; K.fight.away(off); } }          // SEAT: what is in hand is put by at the controls; CITY: and while one of its gods is spoken with
    if (body.light || K.lightArt) {
      if (K.lightArt?.scene !== V.scene) { K.lightArt?.dispose(); K.lightArt = createLightArt(V.scene, { lite: K.lite }); }
      const sh = K.aboard, len = sh ? SHIP_KIND[sh.kind].length : 0;                 // about a ship, the light is the ship's size
      K.lightArt.update(body.light, { camera, at: sh ? [sh.p[0], sh.p[1] + (sh.bob || 0), sh.p[2]] : [pos[0], pos[1] + figure.look * 0.8, pos[2]], dt: paused ? 0 : dt, eyeD: eye.d, reach: sh ? len : 6, size: sh ? Math.max(1, len / 5) : 1 });
    }
    gauge(paused ? null : inp);
    if (now > lightT) { lightT = now + 120; const line = lightLine(body.light, K.place === 'island' && body.light?.round ? 'the island ahead' : ''); if (line !== lightSaid) { lightSaid = line; const el = $('.game-light'); if (el) { el.textContent = line; el.hidden = !line; } } }
    K.blue?.update(paused ? 0 : dt);
    hud(dt);
    V.setScale(camera);
    // the bodies' shades on the water: this one's, and the nearest bots' (four in all)
    const shades = [{ x: pos[0], z: pos[2], y: pos[1], k: figure.shade }];
    for (const b of K.combat.bots) { if (shades.length >= 4) break; if (b.mode === 'fight') shades.push({ x: b.p[0], z: b.p[2], y: b.p[1], k: 0.55 }); }
    if (K.place === 'town') for (const a of K.town?.folk.here || []) if (shades.length < 4 && a.p) shades.push({ x: a.p[0], z: a.p[2], y: 0, k: 0.8 });
    V.update(K.clock, camera, shades);
    { const l = (K.skyWatch ||= createSkyWatch()).step(skyAt(), performance.now() > sayUntil && !menu.isOpen()); if (l) say(l, 9); }          // SKY: what is happening overhead
    K.sky?.light(V.scene, V.air ? V.air.state.night : LIGHTS[V.light].stars);          // SHOW
    V.renderMirror(camera);
    if (K.place === 'earth' && inSeat() && K.shipArts.get(K.aboard)) seated(V, camera, K.shipArts.get(K.aboard).group); else if (!V.held) K.renderer.render(V.scene, camera);          // CITY: the picture stays as it was until the city's programs are made

    K.sky?.unlight(); K.sky?.drawn();          // SHOW
    if (!paused && Math.hypot(body.v[0], body.v[2]) > 1) K.learned += dt;
    if (sayUntil && now > sayUntil) sayUntil = 0;
    if (beckonAt && now > beckonAt && !sayUntil && (!touch || K.learned > THUMBED)) { beckonAt = 0; if (!st.bodyMet && !chooser?.isOpen() && !menu?.isOpen()) say(BECKON, 7); }
    if (!sayUntil) { const h = hint(); if (h !== standing) { standing = h; const el = $('.game-hint'); if (el) { el.textContent = h; el.hidden = !h; seatHint(); } } } else standing = null;
    if (now - seatAt > 500) seatHint();
    if (saveT && now > saveT) { saveT = 0; save(); }
  }

  function open() {
    if (root) return;
    hand = chosen(globalThis.window?.Y3K?.gfx?.profile?.());      // a person's own choice of a lighter page; the page's guess is not asked
    const lite = !!hand || !!kept?.fine?.plain;
    st = loadState(storage);
    K = stage(lite, st);                                // throws where a canvas cannot be had: the door (gate.js) answers that
    if (!K.eye) K.eye = { yaw: 0, pitch: -0.1, at: new THREE.Vector3(), has: false, d: st.zoom, fov: FOV };
    K.eye.has = false;
    chooseWeapon(K.combat, st.weapon); K.combat.events.length = 0;
    setMode(K.body, st.mode);
    input = createInput(loadBindings(storage));
    touch = !!globalThis.matchMedia?.('(pointer: coarse)')?.matches;
    root = document.createElement('div');
    root.className = 'game-root';
    root.innerHTML = `
      <div class="game-canvas"></div>
      <div class="world-bar game-bar">
        <button type="button" id="game-mode" class="login-alt game-barb game-mode" aria-pressed="false" aria-label="${BAR.mode(st.mode)}" aria-description="survival or creative">${barFace(BAR.mode(st.mode))}</button>
        <button type="button" id="game-body-open" class="login-alt game-barb" aria-haspopup="dialog" aria-label="body" aria-description="who you are here: five kinds of body">${barFace(BAR.body)}</button>
        <button type="button" id="game-build" class="login-alt game-barb" aria-expanded="false" aria-controls="game-build-list" aria-label="build" aria-description="put up a building, a few steps in front of you">${barFace(BAR.build)}</button>
        <button type="button" id="game-weapons" class="login-alt game-barb" aria-expanded="false" aria-controls="game-weapon-list" aria-label="weapons" aria-description="the weapon in hand: the ring, the bow, the bell, the thread or the torch">${barFace(BAR.weapons(st.weapon))}</button>
        <button type="button" id="game-bots" class="login-alt game-barb" aria-expanded="false" aria-controls="game-bot-list" aria-label="bots" aria-description="call up a bot to fight, at one of five levels">${barFace(BAR.bots)}</button>
        <button type="button" id="game-ships" class="login-alt game-barb" aria-expanded="false" aria-controls="game-ship-list" aria-label="ships" aria-description="a ship in front of you, to board and fly">${barFace(BAR.ships)}</button>
        <button type="button" id="game-controls" class="login-alt game-barb" aria-haspopup="dialog" aria-label="map and controls" aria-description="everywhere there is to go; and every key and button, the mode, the light">${barFace(BAR.controls)}</button>
        ${toSocieties ? `<button type="button" id="game-societies" class="login-alt game-barb" aria-label="the societies" aria-description="the world that was here first">${barFace(BAR.societies)}</button>` : ''}
        <div class="game-build" id="game-build-list" role="group" aria-label="what to build" hidden></div>
        <div class="game-build game-weapons" id="game-weapon-list" role="group" aria-label="the weapon in hand" hidden></div>
        <div class="game-build game-bots" id="game-bot-list" role="group" aria-label="a bot to fight, by level" hidden></div>
        <div class="game-build game-ships" id="game-ship-list" role="group" aria-label="a ship to fly" hidden></div>
      </div>
      <div class="game-hud" aria-hidden="true"><i class="game-reticle"></i><div class="game-hp"><i></i></div><i class="game-hurt"></i></div>
      <div class="game-foes" role="status" hidden></div>
      <div class="game-light" role="status" hidden></div>
      <div class="game-throttle" role="slider" aria-label="throttle" aria-valuemin="0" aria-valuemax="10" hidden><div class="game-throttle-track"><div class="game-throttle-fill"></div></div><span class="game-throttle-c">c</span><b class="game-throttle-n"></b></div>
      <button type="button" id="game-seat" class="space-open game-seat login-alt" hidden>from the seat</button>
      <button type="button" id="game-off" class="space-open game-off login-alt" hidden>step off</button>
      <i class="game-room" aria-hidden="true"></i>
      <div class="game-hint" role="status" hidden></div>
      <div class="game-said" role="status" hidden><p class="game-said-it"></p><p class="game-said-back"></p><p class="game-said-place"></p></div>
      <div class="game-way" data-to="0" aria-hidden="true"></div>
      <div class="game-tip" aria-hidden="true"></div>
      <div class="game-plan" role="group" aria-label="where the building goes" hidden></div>
      <div class="game-touch"${touch ? '' : ' hidden'}>
        <button type="button" id="game-t-sink" class="game-tbtn" aria-label="Sink" hidden>sink</button>
        <div class="game-tfight"><button type="button" id="game-t-guard" class="game-tbtn" aria-label="Guard">guard</button><button type="button" id="game-t-whirl" class="game-tbtn" aria-label="Whirl">whirl</button><button type="button" id="game-t-bind" class="game-tbtn" aria-label="The binding">bind</button><button type="button" id="game-t-cast" class="game-tbtn" aria-label="Cast the ring">cast</button></div>
        <button type="button" id="game-t-dash" class="game-tbtn" aria-label="Dash">dash</button>
        <button type="button" id="game-t-jump" class="game-tbtn game-tbtn-main" aria-label="Jump">jump</button>
        <button type="button" id="game-t-deed" class="game-deed" hidden></button>
      </div>`;
    // on the body, not the grid: the home panel carries transforms (as the societies' root does)
    document.body.appendChild(root);
    const holder = $('.game-canvas');
    holder.appendChild(K.renderer.domElement);
    root.dataset.light = st.light;
    K.figure.setEnv(LIGHTS[K.void.light].env);
    if (K.void.light !== st.light) lightTo(st.light);
    if (K.worn !== worn(st, airless())) dress();                   // chosen somewhere else since it was last here

    menu = createMenu({ input, storage, getMode: () => K.body.mode, setMode: (m) => modeTo(m, false), getLight: () => st.light, setLight: lightTo,
      getSpot: () => (K.place === 'earth' && !K.space ? spotNow() : st.spot), getPlace: () => (K.space ? 'space' : K.void.city?.near(K.body.p) ? K.void.city.id : K.place), setPlace: (p) => { if (p === 'space') leaveAir(true); else if (p === 'tyre' || p === 'babylon' || p === 'zhou') import('./earth/cities.mjs').then((c) => placeTo('earth', true, c.wayTo(p))); else placeTo(p); }, hasTown: () => townThere(cmd), getSound: () => worldHeard(), setSound: (v) => { setHeard(v); sound.on = v; still = 0; }, getBeside: heart ? () => st.beside : null, setBeside: (on) => { st.beside = on; save(); still = 0; }, getLit: () => st.lit.length, setLit: () => { sendAway(K.combat, K.guards || []); K.guards = null; K.called = false; K.journey?.again(); st.lit = []; save(); still = 0; }, where: () => (K.place === 'island' ? { p: [...K.body.p], yaw: K.body.yaw } : null),
      onClose: () => { menuShut = performance.now(); input.clear(); standing = ''; } });
    chooser = createChooser({ get: () => ({ kind: st.kind, look: st.looks[st.kind] }), set: wear, turn: (by) => { turned += by; },
      onClose: () => { menuShut = performance.now(); input.clear(); standing = ''; } });
    yard = createShipyard({ arts: SHIP_ARTS, looks: () => looks, set: wearShip,
      rects: () => { const canvas = $('.game-canvas').getBoundingClientRect(); return { canvas, room: $('.game-room')?.getBoundingClientRect() || canvas }; },
      onClose: () => { menuShut = performance.now(); input.clear(); standing = ''; still = 0; } });
    wire = wireInput(input, { el: holder, paused: () => !root || root.inert || menu.isOpen(), onLock: (on) => { locked = on; root?.classList.toggle('locked', on); standing = ''; } });
    const on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); offs.push(() => t.removeEventListener(ev, fn, opt)); };
    // it is heard from the press that opened it, or the next one where a browser asks for its own; out of sight, it is silent.
    // (one switch with the places it lives in, ../heard.mjs: read as the world opens)
    sound.on = worldHeard(); for (const ev of ['pointerdown', 'keydown']) on(root, ev, () => { if (sound.read().state !== 'running') sound.start(); });
    on(document, 'visibilitychange', () => { if (document.hidden) sound.stop(); else sound.start(); });
    // what was built a moment ago is written down when the page is put away or closed, and what is still to go up goes up first
    const away = () => { if (!K || !(thingsT || lay)) return; laid(); keepThings(); }; on(document, 'visibilitychange', () => { if (document.hidden) away(); }); on(window, 'pagehide', away);
    // the throttle's gauge, dragged (a mouse with the pointer free, or a finger): its height is the throttle, its top the light
    { const g = $('.game-throttle'); let dragT = false;
      const at = (e) => { const r = g.querySelector('.game-throttle-track').getBoundingClientRect(), u = clamp((r.bottom - e.clientY) / (r.height || 1), 0, 1); throttleTo = u > 0.96 ? 10 : Math.round(u * 10 * 2) / 2; };
      if (g) {
        on(g, 'pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); dragT = true; try { g.setPointerCapture(e.pointerId); } catch { /* it still sets */ } at(e); });
        on(g, 'pointermove', (e) => { if (dragT) at(e); });
        on(g, 'pointerup', () => { dragT = false; }); on(g, 'pointercancel', () => { dragT = false; });
        on(g, 'mousedown', (e) => e.stopPropagation());
      } }
    // a bar button pressed with the mouse hands the focus back to the canvas, so the jump key is the body's again
    const press = (sel, fn) => { const el = $(sel); if (el) on(el, 'click', (e) => { if (e.detail > 0) focusCanvas(); fn(); }); };
    press('#game-mode', () => modeTo(K.body.mode === 'survival' ? 'creative' : 'survival'));
    press('#game-controls', openMenu);
    press('#game-body-open', openBody);
    press('#game-build', () => { if (!menu.isOpen() && !chooser.isOpen()) listBuilds(); });
    // the blueprint's panel, and its keys: Enter puts it there, 1 and 2 choose how uneven ground is made fit
    { const el = $('.game-plan');
      on(el, 'click', (e) => {
        const btn = e.target.closest?.('[data-plan]'); if (!btn || !plan) return;
        if (e.detail > 0) focusCanvas();
        const a = btn.dataset.plan;
        if (a === 'place') planPlace(); else if (a === 'cancel') planEnd(); else if (a === 'turn') { plan.turn = (plan.turn + 1) % 8; planStep(); }
        else if (a === 'level' || a === 'platform') { plan.choice = a; planStep(); }
      });
      on(window, 'keydown', (e) => {
        if (!plan || !root || root.inert || menu.isOpen() || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') || document.activeElement?.isContentEditable) return;
        if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); planPlace(); }
        else if ((e.code === 'Digit1' || e.code === 'Numpad1') && plan.r?.did === 'steep') { plan.choice = 'level'; planStep(); }
        else if ((e.code === 'Digit2' || e.code === 'Numpad2') && plan.r?.did === 'steep') { plan.choice = 'platform'; planStep(); }
      }); }
    { const el = $('#game-build-list');
      on(el, 'click', (e) => {
        const btn = e.target.closest?.('[data-build],[data-thing],[data-fire]'); if (!btn || btn.disabled) return;
        if (e.detail > 0) focusCanvas();
        if (btn.dataset.thing) { const T = K.world.things, t = T?.at(+btn.dataset.thing); listBuilds(false); if (t) { T.remove(t); keepThings(); say(`${t.name}, taken down`, 3); } return; }
        if (btn.dataset.living) { const T = K.world.living, t = T?.at(+btn.dataset.living); listBuilds(false); if (t) { T.remove(t); keepThings(); say(`${t.name}, gone back to the earth`, 3); } return; }
        if (btn.dataset.fire) { const t = K.world.things?.at(+btn.dataset.fire); listBuilds(false); if (t) fireOn(t, !K.world.things.burning(t)); return; }
        const k = btn.dataset.build; listBuilds(false);
        if (k === 'down') { planEnd(); said(K.world.toggle(K.body, st.building)); } else buildHere(k);
      });
      on(el, 'keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); listBuilds(false); $('#game-build')?.focus(); } });
      on(holder, 'pointerdown', () => { listBuilds(false); listBots(false); listShips(false); listWeapons(false); }); }
    press('#game-weapons', () => { if (!menu.isOpen() && !chooser.isOpen()) listWeapons(); });
    { const el = $('#game-weapon-list');
      on(el, 'click', (e) => {
        const btn = e.target.closest?.('[data-weapon]'); if (!btn || btn.disabled) return;
        if (e.detail > 0) focusCanvas();
        K.armed = true; listWeapons(false); takeWeapon(btn.dataset.weapon);
      });
      on(el, 'keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); listWeapons(false); $('#game-weapons')?.focus(); } }); }
    press('#game-bots', () => { if (!menu.isOpen() && !chooser.isOpen()) listBots(); });
    { const el = $('#game-bot-list');
      on(el, 'click', (e) => {
        const btn = e.target.closest?.('[data-bot]'); if (!btn) return;
        if (e.detail > 0) focusCanvas();
        const k = btn.dataset.bot; listBots(false);
        if (k === 'clear') { const n = K.combat.bots.length; clearBots(K.combat); say(n ? `the ${n === 1 ? 'bot sinks' : `${n} bots sink`} back into the water` : 'no bots', 3); return; }
        st.level = Math.max(1, Math.min(5, +k || 1)); save(); callBot(st.level);
      });
      on(el, 'keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); listBots(false); $('#game-bots')?.focus(); } }); }
    press('#game-ships', () => { if (!menu.isOpen() && !chooser.isOpen()) listShips(); });
    { const el = $('#game-ship-list');
      on(el, 'click', (e) => {
        const btn = e.target.closest?.('[data-ship]'); if (!btn || btn.disabled) return;
        if (e.detail > 0) focusCanvas();
        const k = btn.dataset.ship; listShips(false); if (K.space && k !== 'yard') { if (SHIP_ARTS[k]) K.space.ship(k); return; }
        if (k === 'board' || k === 'leave') boardOrLeave();
        else if (k === 'yard') openYard();
        else if (k === 'away') { const n = K.world.ships[0]; K.world.ships = []; if (n) say(`the ${n.kind} lifts away`, 2); }
        else putShip(k);
      });
      on(el, 'keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); listShips(false); $('#game-ships')?.focus(); } }); }
    press('#game-t-deed', () => deed($('#game-t-deed').dataset.deed)); press('#game-off', () => { if (K.aboard && !K.space) deed($('#game-off').dataset.deed); }); thumbed = ''; climbing = 0; settling = null;
    press('#game-seat', () => sit(!inside));          // SEAT
    press('#game-societies', () => toSocieties?.());
    for (const [sel, action] of [['#game-t-jump', 'jump'], ['#game-t-dash', 'dash'], ['#game-t-sink', 'down'], ['#game-t-cast', 'attack'], ['#game-t-whirl', 'whirl'], ['#game-t-guard', 'guard'], ['#game-t-bind', 'bind']]) {
      const el = $(sel); if (!el) continue;
      on(el, 'pointerdown', (e) => { e.preventDefault(); input.hold(action, true); try { el.setPointerCapture?.(e.pointerId); } catch { /* it still lifts */ } });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) on(el, ev, () => input.hold(action, false));
      on(el, 'contextmenu', (e) => e.preventDefault());
    }
    labelWeapon(); beckon(); beckonAt = st.bodyMet ? 0 : performance.now() + 6000;
    wireWords($('.game-bar'), on); pourBar(); lookN = 0; lookT = setInterval(lookBar, 1000);
    on(holder, 'pointerdown', (e) => { if (e.pointerType === 'touch' && !touch) { touch = true; $('.game-touch').hidden = false; standing = ' '; thumbed = ''; } });
    ro = new ResizeObserver(size); ro.observe(holder); size();
    // read only, for whoever is checking the game from outside it (a test's browser, the console). `seen` is where the body's middle is on the canvas, in px
    const seen = () => { const cv = K.renderer.domElement, v = new THREE.Vector3(pos[0], pos[1] + (K.size && !(K.near > 0.5) ? K.size.tall / 2 : K.figure.look), pos[2]).project(K.camera); return [Math.round(((v.x + 1) / 2) * cv.clientWidth), Math.round(((1 - v.y) / 2) * cv.clientHeight)]; };
    (globalThis.Y3K ||= {}).game = { space: () => K?.space || null, read: () => (K ? { space: K.space ? K.space.read() : null, p: [...K.body.p], v: [...K.body.v], mode: K.body.mode, flying: K.body.flying, grounded: K.body.grounded,
      dashing: K.body.dashT > 0, lightspeed: K.body.light ? { phase: K.body.light.phase, v: K.body.light.v, dist: K.body.light.dist, frac: Math.round(K.body.light.frac * 1000) / 1000, veil: Math.round(K.body.light.veil * 1000) / 1000, line: $('.game-light')?.textContent || '' } : null, yaw: K.eye.yaw, pitch: K.eye.pitch, zoom: st.zoom, light: st.light, device: input.device, open: !!root, ms: Math.round(K.ms * 10) / 10,
      fine: K.rs ? { ratio: K.rs[Math.min(K.fine.level, K.rs.length - 1)], level: K.fine.level, steps: K.rs.length, plain: K.lite, trying: K.fine.why, trials: K.fine.trials, mean: Math.round(K.fine.mean * 10) / 10, px: [K.renderer.domElement.width, K.renderer.domElement.height] } : null,
      kind: st.kind, look: { ...st.looks[st.kind] }, posing: !!chooser?.isOpen(), facing: K.body.yaw, seen: seen(), gauge: !$('.game-throttle')?.hidden,
      sky: K.void.air ? K.void.air.read() : null,                 // the true sky's numbers, where it is drawn (sky.js)
      plan: plan ? { kind: plan.kind, did: plan.r?.did, choice: plan.choice, turn: plan.turn, at: plan.at && { x: Math.round(plan.at.x * 100) / 100, z: Math.round(plan.at.z * 100) / 100, yaw: Math.round(plan.at.yaw * 1000) / 1000 },
        y: plan.r?.b ? Math.round((plan.r.b.y || 0) * 100) / 100 : 0, level: !!plan.r?.level, platform: !!plan.r?.platform, shown: K.blue?.shown || null, panel: !$('.game-plan')?.hidden } : null,
      world: { buildings: K.world.buildings.map((b) => ({ kind: b.kind, x: b.x, y: b.y || 0, z: b.z, yaw: b.yaw, t: b.t, down: b.down, base: b.base || null,
        flat: b.flat ? { level: Math.round(b.flat.level * 100) / 100, k: Math.round(b.flat.k * 100) / 100, blend: Math.round(b.flat.blend * 10) / 10 } : null,
        plinth: b.plinth ? { top: Math.round(b.plinth.top * 100) / 100, foot: Math.round(b.plinth.foot * 100) / 100, steps: b.plinth.steps, rose: Math.round(b.plinth.rose * 100) / 100 } : null, built: !!(KINDS[b.kind].phase(b).rest >= 1), open: Math.round((K.arts.get(b)?.open ?? 0) * 100) / 100 })), inside: K.world.inside(K.body.p)?.kind || null, indoor: Math.round(K.indoor * 100) / 100, eyeD: Math.round(K.eye.d * 100) / 100,
        climbing: !!K.body.climbing, wallrun: !!K.body.wallrun, place: K.place, town: K.place === 'town' && K.town ? { at: K.town.at?.id, line: K.town.line, list: [...K.town.panes.values()].map((p) => ({ id: p.id, x: p.x, z: p.z, been: p.been })), ...(K.townArt?.read() || {}) } : null, origin: K.origin || [0, 0], beside: K.beside?.p ? { p: K.beside.p.map((v) => Math.round(v * 100) / 100), yaw: Math.round(K.beside.yaw * 100) / 100, ...(K.besideArt?.read() || {}) } : null, journey: K.journey ? { ...K.journey.tell(), k: Math.round(K.journey.k * 100) / 100, thread: Math.round(K.journey.thread * 100) / 100, rings: K.journey.rings, drawn: K.journeyArt?.read() || null } : null, things: K.world.things ? { list: K.world.things.tell(K.body.p), art: K.thingsArt?.read() || null, paddling: K.world.things.paddling(), afloat: !!K.world.things.afloat() } : null, aboard: !!K.aboard, seated: !!K.body.seated, on: K.body.on?.kind || null,
        ships: K.world.ships.map((sh) => ({ kind: sh.kind, p: sh.p.map((v) => Math.round(v * 100) / 100), yaw: Math.round(sh.yaw * 1000) / 1000, tilt: Math.round((sh.tilt || 0) * 1000) / 1000, bank: Math.round((sh.bank || 0) * 1000) / 1000, thr: Math.round((sh.thr || 0) * 100) / 100, jet: (sh.jet || [0, 0, -1]).map((v) => Math.round(v * 1000) / 1000), lift: Math.round((sh.lift || 0) * 100) / 100, gear: Math.round((sh.gear ?? 1) * 100) / 100, speed: Math.round(Math.hypot(...sh.v) * 100) / 100 })), depth: Math.round((K.body.depth || 0) * 100) / 100, swim: !!K.body.swim,
        ground: K.world.ground ? Math.round(K.world.ground.height(K.body.p[0], K.body.p[2]) * 100) / 100 : 0, life: K.void.life ? K.void.life.counts() : null, choice: st.building, hidden: !!K.eye.hide, eye: K.camera.position.toArray().map((v) => Math.round(v * 100) / 100) },
      fist: K.body.grip ? K.body.grip.map((v) => Math.round(v * 1000) / 1000) : null, held: K.fight.held?.() || null, hold: { carry: Math.round(HOLD.carry * 100) / 100, reach: Math.round(HOLD.reach * 100) / 100, closed: HOLD.closed },
      fight: { weapon: K.combat.weapon, bow: K.combat.bow.mode, draw: Math.round(K.combat.bow.draw * 100) / 100, bell: K.combat.bell.mode,
        thread: K.combat.thread.mode, spin: Math.round(K.combat.thread.power * 100) / 100, snare: K.combat.thread.snare, torch: K.combat.torch.mode, reach: K.combat.torch.mode === 'flame' ? Math.round(K.combat.torch.reach * 10) / 10 : 0, fires: K.combat.fires.length, flared: K.combat.flared, embers: K.combat.bolts.filter((x) => x.kind === 'ember').length, power: Math.round(K.combat.bell.power * 100) / 100, tones: K.combat.tones.length, rang: K.combat.bell.rang, ring: K.combat.ring.mode, charge: Math.round(K.combat.ring.charge * 100) / 100, guard: K.combat.guard.up, hp: Math.round(K.combat.player.hp), down: K.combat.player.down > 0, broken: K.combat.broken, turned: K.combat.turned, level: st.level, bolts: K.combat.bolts.length,
        bots: K.combat.bots.map((b) => ({ id: b.id, level: b.level, hp: b.hp, max: b.max, mode: b.mode, heat: Math.round(b.heat * 100) / 100, p: b.p.map((v) => Math.round(v * 100) / 100), over: K.world.ground ? Math.round((b.p[1] - Math.max(0, K.world.ground.height(b.p[0], b.p[2]))) * 100) / 100 : b.p[1] })), ringAt: K.combat.ring.p.map((v) => Math.round(v * 100) / 100) } } : null) };
    globalThis.Y3K.game.take = take;
    globalThis.Y3K.game.placeTo = (n) => placeTo(n); globalThis.Y3K.game.stage = () => K?.void || null;          // ROAD: the probes'
    globalThis.Y3K.game.goTo = (at) => placeTo('earth', true, at);          // EARTH: a place come to without the flight: the probes'
    globalThis.Y3K.game.land = () => K?.void?.read?.() || null;
    globalThis.Y3K.game.heavens = () => K?.void?.heavens || null;          // what truly stands in the painted sky (space/heavens.js), and the eye turned to it: the probes'
    globalThis.Y3K.game.gaze = ([x, y, z], fov = 50, lift = 6, from = null) => { if (!K) return null; const V = K.void, c = new THREE.PerspectiveCamera(fov, K.camera.aspect, 0.1, K.camera.far), hid = K.figure.group.visible; c.layers.mask = K.camera.layers.mask; c.position.copy(K.camera.position); c.position.y += lift; if (from) c.position.set(...from); c.lookAt(c.position.x + x, c.position.y + y, c.position.z + z); K.figure.group.visible = false; try { V.update(K.clock, c); c.updateMatrixWorld(); K.renderer.render(V.scene, c); return K.renderer.domElement.toDataURL('image/jpeg', 0.92); } finally { K.figure.group.visible = hid; } };
    globalThis.Y3K.game.gods = () => K?.void?.gods || null;          // CITY: the gods themselves: the probes'
    globalThis.Y3K.game.weather = (w) => weatherHere()?.ask(w);          // the sky asked for: the probes'
    globalThis.Y3K.game.city = () => K?.void?.city || null;    // TYRE: the city that stands in this country: the probes'
    globalThis.Y3K.game.make = make;                          // a design stood up without a mind: the probes'
    globalThis.Y3K.game.sky = () => K?.void?.air || null;      // the true sky itself, where it is drawn: the probes read its tables
    // the island's ground (terrain.js: its maps, its passes' numbers), and a probe's hand that puts the body down at
    // (x, z) on the island (up in the air, flying, if `up` metres are asked), the eye turned to `yaw`, `pitch` and
    // stood `zoom` back: the fixed views the island's contact sheets are drawn from. Nothing in the game calls either.
    globalThis.Y3K.game.ground = () => K?.void?.ground || null;
    globalThis.Y3K.game.stones = () => K?.void?.stones?.read?.() || null;      // the island's rocks (stones.js): what is planted, what is drawn
    globalThis.Y3K.game.put = ({ x, z, up = 0, yaw = null, pitch = null, zoom = null } = {}) => {
      if ((K?.place === 'city' || K?.void.city) && Number.isFinite(x) && Number.isFinite(z)) { if (K.aboard) { K.aboard.p = [x, up || 3, z]; if (yaw != null) { K.aboard.yaw = yaw + Math.PI; K.eye.yaw = yaw; } if (pitch != null) K.eye.pitch = pitch; carry(K.aboard, K.body); K.eye.has = false; return { p: [...K.body.p] }; } if (up > 1.5) { modeTo('creative', false); K.body.flying = true; K.body.grounded = false; } else { K.body.flying = false; K.body.grounded = true; } K.body.p = [x, up || 0, z]; K.body.v = [0, 0, 0]; K.body.was = [...K.body.p]; K.body.light = null; K.body.wallrun = null; if (yaw != null) { K.body.yaw = yaw + Math.PI; K.eye.yaw = yaw; } if (pitch != null) K.eye.pitch = clamp(pitch, PITCH[0], PITCH[1]); if (zoom != null) st.zoom = clamp(zoom, ZOOM.min, ZOOM.max); K.eye.has = false; still = 0; return { p: [...K.body.p] }; }          // CITY
      if (K?.place === 'town' && Number.isFinite(x) && Number.isFinite(z)) { K.body.p = [x, 0, z]; K.body.v = [0, 0, 0]; K.body.was = [...K.body.p]; if (yaw != null) { K.body.yaw = yaw + Math.PI; K.eye.yaw = yaw; } K.eye.has = false; return { p: [...K.body.p] }; }
      if (!K || K.place !== 'island' || !K.island || !Number.isFinite(x) || !Number.isFinite(z)) return null;
      if (K.aboard) { leave(K.aboard, K.body); K.aboard = null; }
      const floor = K.island.ground.floor(x, z);
      if (up > 0) { modeTo('creative', false); K.body.flying = true; K.body.grounded = false; } else { K.body.flying = false; K.body.grounded = true; }
      K.body.p = [x, floor + Math.max(0, up), z]; K.body.v = [0, 0, 0]; K.body.was = [...K.body.p]; K.body.light = null; K.body.rising = false; K.body.wallrun = null; K.body.climbing = false;
      if (yaw != null) { K.body.yaw = yaw + Math.PI; K.eye.yaw = yaw; }
      if (pitch != null) K.eye.pitch = clamp(pitch, PITCH[0], PITCH[1]);
      if (zoom != null) st.zoom = clamp(zoom, ZOOM.min, ZOOM.max);
      K.eye.has = false; still = 0;
      return { p: [...K.body.p], ground: floor };
    };
    globalThis.Y3K.game.swarm = () => K?.sky || null;      // its performance in the sky (drones-art.js)
    showMode();
    document.body.classList.add('in-void'); canBuild();        // styles.css: what the page puts away while the void is open
    root.dataset.place = K.place;
    if (st.place !== K.place) placeTo(st.place, false).then(inAgain); else inAgain();           // the island, where the person was last
    focusCanvas();
    last = 0; standing = '';
    raf = requestAnimationFrame(frame);
  }

  // SPACE: it was out there when the page was last left: it is there again
  function inAgain() { try { if (root && JSON.parse(storage?.getItem?.(SPACE_KEY) || 'null')?.in) leaveAir(true); } catch { /* it begins where it stands */ } }

  function close() {
    if (!root) return;
    sound.stop();
    endSpace(true);                    // SPACE
    cancelAnimationFrame(raf); raf = 0;
    ro?.disconnect(); ro = null;
    wire?.release(); wire?.off(); wire = null;
    menu?.off(); menu = null;
    unpourBar();
    yard?.off(); yard = null;
    chooser?.off(); chooser = null; pose = 0; stand = null; K?.camera?.clearViewOffset();
    for (const f of offs.splice(0)) f();
    save(); keepThings();
    if (K?.renderer) { K.renderer.domElement.remove(); K.renderer.setSize(1, 1, false); K.void.resize(1, 1, 1); }
    root.remove(); root = null; heard = null;
    document.body.classList.remove('in-void'); document.body.classList.remove('no-building');
  }

  // the spot whose true sky is overhead (space/watch.js), or null where there is none: the void, the town, a made world
  function skyAt() { if (K.space) return null; if (K.place === 'island') return { body: 'earth', lat: SHAPE.lat, lon: SHAPE.lon }; if (K.place === 'city') return { body: 'earth', lat: CITY_AT.lat, lon: CITY_AT.lon }; if (K.place !== 'earth') return null; const s = spotNow(), b = s?.body || K.earth?.body || 'earth'; return s && (b === 'earth' || Object.hasOwn(WORLD_GROUND, b)) ? { body: b, lat: s.lat, lon: s.lon } : null; }
  // WHERE THE TWO OF THEM ARE, for a line said here (../there.mjs), and what its answer asks of the body beside them
  // the nearest water one could float a boat on, and which way: told to who is asked to build toward it
  const shoreOf = (p) => { const s = K.world.things.shore(p); return s && { shore: { m: Math.round(s.m), deep: s.deep, way: bearing(K.body.yaw, Math.sin(s.yaw), Math.cos(s.yaw)) } }; };
  const there = () => { const t = whereNow(); if (t) t.show = showTold(); return t; };
  function whereNow() {
    if (!root || !K || !heart) return null;
    if (K.space) { const s = K.space.read(); return { place: 'space', light: st.light, body: st.kind, doing: s.journey ? 'light' : 'sail', near: [s.kind], space: { by: s.by, km: s.high, ...(s.air ? { air: s.air } : {}), ...(s.journey ? { to: s.journey.to, left: s.journey.left } : {}), ...(K.space.voyage() ? { voyage: K.space.voyage() } : {}), ...(s.star.id !== 'sol' || s.cross ? { star: { ...s.star, ...(s.cross ? { to: s.cross.name, made: Math.floor(s.cross.made * 100), ...(s.cross.great ? { great: true } : {}) } : {}) } } : {}) } }; }          // SPACE
    const b = K.body, p = b.p, hv = Math.hypot(b.v[0], b.v[2]), near = (x, z, m) => Math.hypot(x - p[0], z - p[2]) < m;
    return {
      place: K.place, light: st.light, body: st.kind, p: [...p], yaw: b.yaw, beside: !!K.beside?.p, at: K.beside?.at(),
      doing: b.light ? 'light' : K.aboard ? 'sail' : b.lies ? 'lie' : b.seated === 'rest' ? 'sit' : b.flying ? 'fly' : b.swim ? 'swim' : !b.grounded ? 'air' : hv > 3 ? 'run' : hv > 0.5 ? 'walk' : 'stand',
      high: p[1] - (K.world.ground ? Math.max(0, K.world.ground.height(p[0], p[2])) : 0), bots: K.combat.bots.filter((x) => x.mode === 'fight').length, turned: K.combat.ward.turned,
      near: [...K.world.buildings.filter((x) => !x.down && near(x.x, x.z, 30)).map((x) => x.kind), ...K.world.ships.filter((x) => near(x.p[0], x.p[2], 60)).map((x) => x.kind)],
      folk: K.place === 'town' ? (K.town?.folk.here || []).filter((a) => a.p && near(a.p[0], a.p[2], 14)).length : 0,
      ...(K.place === 'earth' ? { spot: { ...spotNow(), ...K.void.country(p) } } : {}),          // EARTH
      ...(K.place === 'city' || K.void.city ? { city: K.void.tell(p) } : {}),          // CITY; TYRE
      ...(weatherHere()?.word() ? { weather: weatherHere().word(), roofed: roofed(p) } : {}),
      sky: K.skyWatch?.news() || [],          // SKY
      lamp: K.place !== 'town' && K.journey ? K.journey.tell() : null,
      built: K.world.things?.tell(p).slice(0, 5) || [], plans: K.world.things?.plans(p) || [], living: K.world.living?.tell(p).slice(0, 5) || [], ...(K.world.things ? { stands: K.world.things.list.length, ...(shoreOf(p) || {}) } : {}),
    };
  }
  // WHAT IT SEES THERE (../there.mjs EYES): one small picture from its own head, the way the person looks, or toward
  // the peak or the person their line named (looksTo), or what it was looking at already. The town is not seen this way: its pictures are of a life kept on this computer. The eye of the
  // person has its picture back in the same breath, so nothing flickers.
  function eyes(to = null, wide = 640) {
    if (root && K?.space) { const c = document.createElement('canvas'), a = K.space.camera.aspect; c.width = Math.round(Math.min(wide, wide * a)); c.height = Math.round(c.width / a); K.space.again(); c.getContext('2d').drawImage(K.renderer.domElement, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8).split(',')[1] || null; }          // SPACE
    const B = K?.beside, V = K?.void; if (!root || !B?.p || !V || K.place === 'town' || !K.besideArt) return null;
    const cam = new THREE.PerspectiveCamera(62, K.camera.aspect, 0.1, K.camera.far), own = K.besideArt, cv = K.renderer.domElement, them = to === 'them', named = K.place === 'island' && SIGHTS[to] ? [SIGHTS[to][1], SIGHTS[to][2]] : null, see = them ? [K.body.p[0], K.body.p[2]] : named || B.sees(), hid = K.figure.group.visible;
    cam.layers.mask = K.camera.layers.mask;
    cam.position.set(B.p[0], B.p[1] + own.look(), B.p[2]);
    const away = them ? Math.max(0.6, Math.hypot(B.p[0] - see[0], B.p[2] - see[1])) : 0;
    cam.rotation.set(them ? clamp(Math.atan2(K.body.p[1] + 1.1 - cam.position.y, away), -1, 1) : see ? 0.04 : clamp(K.eye.pitch * 0.5, -0.35, 0.3), see ? Math.atan2(B.p[0] - see[0], B.p[2] - see[1]) : K.eye.yaw, 0, 'YXZ');
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const draw = (c) => { V.renderMirror(c); K.renderer.render(V.scene, c); };
    const pic = document.createElement('canvas'); pic.width = Math.round(Math.min(wide, wide * cam.aspect)); pic.height = Math.round(pic.width / cam.aspect);
    try {
      own.hide(true); K.figure.group.visible = true; draw(cam);
      pic.getContext('2d').drawImage(cv, 0, 0, pic.width, pic.height);
      return pic.toDataURL('image/jpeg', 0.8).split(',')[1] || null;
    } catch (e) { console.warn('[void] its eyes could not see', e); return null; } finally { own.hide(false); K.figure.group.visible = hid; draw(K.camera); }
  }
  function walk(w) {
    const s = w?.to === 'look' ? SIGHTS[w.at] : null;
    if (w && K) K.mindT = performance.now() + 9000;
    if (w && !K?.space && (w.to !== 'look' || (s && K?.place === 'island'))) K?.beside?.go(w.to, s ? [s[1], s[2]] : null);
  }
  return { open, close, isOpen: () => !!root, there, walk, take, eyes, make, sky, canSky: () => !!root && !K?.space };
}
