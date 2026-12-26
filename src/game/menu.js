// menu.js — THE CONTROLS SHEET: the mode, every key and button and what it
// does, how fast the eye turns, the light. Colin, 13 Nov 2026: "should be
// options for both controller and keyboard/mouse, with a dedicated 'controls'
// menu option from inside 'world' tab." And on 17 Nov: "add this island under
// the world settings as a new tap called 'map'": the sheet has two tabs, the
// controls and the map (where a body can be, and Lord Howe Island drawn). It
// opens on the map (25 December 2026): a newcomer is told that everywhere is on
// it, and behind a button called "controls" nobody found it.
//
// The sheet itself is in index.html (#game-menu), a .modal like the others,
// so the page's keeper of sheets (inert-hidden.js) gives it what it gives
// them: the page behind it goes still, the focus comes in and goes home,
// Escape closes it. This fills it and listens.
//
// Changing a key: press its box, then the key (or mouse button, or controller
// button) wanted there. While a box is listening the key is taken before
// anything else on the page can hear it, so the Escape that leaves a box as
// it was does not also close the sheet.
import { degrees } from './earth/door.js';
import { LAMPS } from './journey.js';
import { ACTIONS, defaults, bindKey, bindPad, keyLabel, padLabel, saveBindings, readPad } from './input.js';
import { LIGHT_NAMES } from './lights.js';
import { MODES } from './state.js';
import { SHAPE } from './island/lordhowe-shape.js';
import { mapSvg } from './island/map.js';
import { GROUPS, groupOf, glyphSvg } from './glyphs.js';

export const MODE_LINES = {
  survival: 'a tap jumps; held, the jump rises to twice the height, and the ground still takes you back. a dash goes any way you lean, once more in the air. jump at a wall along it and you run along the wall; jump again to leap off.',
  creative: 'all of survival, and flight: the fly key, or a second jump in the air. jump climbs, sink comes down; on the water, sink lands.',
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FEAST = { city: 'karnak', tyre: 'tyre', babylon: 'babylon' };          // FEASTS: what is kept there today, or comes next (city/feast-day.js)
const feasts = (el) => import('./city/feast-day.js').then((D) => { for (const i of el.querySelectorAll('[data-feast]')) { const l = D.feastLine(i.dataset.feast); if (l) i.textContent = ` · ${l}`; } }).catch(() => {});
const SLOT_WORDS = { 0: 'first key', 1: 'second key', pad: 'controller button' };
export const PLACE_LINES = {
  space: 'in a ship, among the Sun, the planets and their moons, where they stood 3,000 years ago',
  earth: 'the wild ground of the Earth, lit when somebody first comes to it. to come down somewhere new, fly there from space',
  away: 'the ground of another world, where you two last stood. to come down somewhere new, fly there from space',
  void: 'an endless still water, an inch deep: where every stage begins',
  city: 'Karnak, in Thebes, as it stood 3,000 years ago: the river landing, the rams, the painted gate, the hall of 134 columns; and the gods who live there',
  tyre: 'an island city of 974 BC, in the sea where it stood',
  babylon: 'a city of mud brick on the Euphrates, in 974 BC, before its blue gate: the tower, the palms, and whoever sees the lion come in',
  zhou: 'the walled city of the Zhou under Mount Qi, in 974 BC: halls round their courts, bronze being cast, and a field that draws',          // ZHOU
  road: 'aboard Oni, between Tyre and Karnak: some weeks of coast and river, in seven minutes',
  town: 'the places your AI has lived in, standing in the water, and what was said there. walk up to one and its streets go on',
  island: `31.55° S, 159.08° E, in the Tasman Sea: a crescent ${Math.round(SHAPE.length / 100) / 10} km long, Mount Gower at its south end, a coral lagoon in its hollow`,
};
// what the map says of the island, plainly: where its numbers come from, and what is not there yet
// several keys in one cell: a run of them (1 2 3 … 9) is said by its ends, others side by side
export function runOf(labels) {
  if (labels.length > 2 && labels.every((l, i) => l.length === 1 && (!i || l.charCodeAt(0) === labels[i - 1].charCodeAt(0) + 1))) return `${labels[0]} to ${labels.at(-1)}`;
  return labels.join(' ');
}
export const EARTH_NOTE = 'The heights of the Earth are from the Terrain Tiles by Mapzen on AWS: SRTM, 3DEP and GMTED2010 courtesy of the U.S. Geological Survey, ETOPO1 of NOAA, ArcticDEM, EU-DEM (Copernicus), and the surveys of Australia, Austria, Canada, Mexico, New Zealand, Norway and the United Kingdom. All of it: NOTICE.md in the source.';
export const ISLAND_NOTE = `Its land and peaks are from elevation data (the AWS Terrain Tiles; here SRTM, about 30 m apart), which trims the summits (Gower reads ${SHAPE.peaks[0].h} m; it is 875) and blurs the shore outward (${SHAPE.landKm2} km² of land; the island's own is 14.55). The lagoon's floor and its reef are shaped by rule, and Ball's Pyramid is modelled from its size: the data misses it. What lives there: kentia palms in its forests; the woodhen, found nowhere else, curious on the forest floor; sooty terns over the sea and the land; red-tailed tropicbirds along Gower's and Lidgbird's cliffs; green turtles in the lagoon. Still to come: the Lord Howe stick insect, by night.`;

// what a box says, and what it says to someone who cannot see it
export function cellText(b, action, slot) {
  if (slot === 'pad') return padLabel(b.pad[action]) || '—';
  return keyLabel(b.keys[action][slot]) || '—';
}

export function createMenu({ doc = globalThis.document, win = globalThis.window, input, storage, getMode, setMode, getLight, setLight, getPlace = () => 'void', getSpot = null, setPlace = () => {}, hasTown = async () => false, where = () => null, getBeside = null, setBeside = () => {}, getLit = null, setLit = () => {}, getSound = null, setSound = () => {}, onClose = () => {} } = {}) {
  const sheet = doc?.getElementById?.('game-menu'), bodyEl = doc?.getElementById?.('game-menu-body'), x = doc?.getElementById?.('game-menu-close');
  if (!sheet || !bodyEl) return { open() {}, close() {}, isOpen: () => false, off() {} };
  const offs = [];
  const on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); offs.push(() => t.removeEventListener(ev, fn, opt)); };
  let listening = null;                 // { action, slot } while a box waits for its key
  let tab = 'map';                      // the sheet's tab: the map, or the controls
  let town = false;                     // is there a life whose town can be walked (town.js)? asked when the sheet opens
  const askTown = () => hasTown().then((yes) => { if (yes === town) return; town = yes; if (!sheet.hidden && tab === 'map') { const on = doc.activeElement?.dataset?.place; render(); if (on) bodyEl.querySelector(`[data-place="${on}"]`)?.focus?.(); } }).catch(() => {});
  let padRaf = 0, padWas = null, padId = '';
  const b = () => input.bindings;
  const keep = () => { saveBindings(storage, b()); input.setBindings(b()); };

  const seg = (name, values, now, label) => `<div class="game-seg" role="group" aria-label="${esc(label)}">${values.map((v) =>
    `<button type="button" class="game-segb${v === now ? ' on' : ''}" data-${name}="${esc(v)}" aria-pressed="${v === now}">${esc(v)}</button>`).join('')}</div>`;
  const box = (action, slot, label) => {
    const hear = listening && listening.action === action && String(listening.slot) === String(slot);
    const text = hear ? (slot === 'pad' ? 'press a button…' : 'press a key…') : cellText(b(), action, slot);
    return `<span role="cell"><button type="button" class="game-key${hear ? ' hearing' : ''}" data-act="${action}" data-slot="${slot}" aria-label="${esc(`${label}, ${SLOT_WORDS[slot]}: ${hear ? 'waiting' : (text === '—' ? 'none' : text)}. Press to change`)}">${esc(text)}</button></span>`;
  };
  // THE GLYPHS, POURED (../mercury-buttons.js): each drawing becomes its own body of the one material. A poured glyph is
  // kept across the sheet's redraws (a box pressed redraws it), put back in its new place, and let go when the sheet closes.
  const poured = new Map();             // action id -> { el, h }
  function pour() {
    const fresh = [...bodyEl.querySelectorAll('.game-glyph')];
    for (const el of fresh) { const p = poured.get(el.dataset.glyph); if (p) el.replaceWith(p.el); }
    if (!doc.body?.classList?.contains('merc-sdf')) return;   // the liquid is off here: the drawings stand as they are
    const todo = [...bodyEl.querySelectorAll('.game-glyph:not(.mercury)')];
    if (!todo.length) return;
    import('../mercury-buttons.js').then(({ mount }) => {
      todo.forEach((el, i) => {
        if (sheet.hidden || !el.isConnected || poured.has(el.dataset.glyph)) return;
        el.classList.add('mercury');                                                 // its own drawing stands in until the bake lands
        let h = null;
        try { h = mount(el, { svgEl: el.querySelector('svg'), size: 23, interactive: false, thicken: 1.3, rim: 0.04, envFloor: 0.16, seed: 17 + i * 3.7 }); } catch { h = null; }
        if (h) poured.set(el.dataset.glyph, { el, h }); else el.classList.remove('mercury');
      });
    }).catch(() => { /* the drawings stand on their own */ });
  }
  function unpour() { for (const { h } of poured.values()) { try { h.destroy(); } catch { /* gone */ } } poured.clear(); }
  function render() {
    const tabs = `<div class="game-tabs" role="tablist" aria-label="The world's settings">${['map', 'controls'].map((t) =>
      `<button type="button" role="tab" class="game-tab${t === tab ? ' on' : ''}" data-tab="${t}" aria-selected="${t === tab}">${t}</button>`).join('')}</div>`;
    bodyEl.innerHTML = tabs + (tab === 'map' ? mapPane() : controlsPane());
    if (tab === 'controls') { padLine(); pour(); } else feasts(bodyEl);
  }
  // the map: where a body can be (the void; the island), and the island drawn, with where the body is on it
  function mapPane() {
    const place = getPlace(), w = where(), spot = getSpot?.();
    const places = [{ id: 'void', name: 'the void' }, { id: 'island', name: SHAPE.name }, { id: 'city', name: 'Karnak' }, { id: 'tyre', name: 'Tyre' }, { id: 'babylon', name: 'Babylon' }, { id: 'zhou', name: 'Zhouyuan' }, { id: 'space', name: 'space' }, ...(place === 'road' ? [{ id: 'road', name: 'the sea road' }] : []), ...(spot ? [{ id: 'earth', name: degrees(spot.lat, spot.lon, spot.body), line: spot.body ? 'away' : 'earth' }] : []), ...(town || place === 'town' ? [{ id: 'town', name: 'the town it lives in' }] : [])];
    return `
      <div class="sec"><h3>where you are</h3><div class="game-places" role="group" aria-label="Places">${places.map((p) =>
        `<button type="button" class="game-place${p.id === place ? ' on' : ''}" data-place="${p.id}" aria-pressed="${p.id === place}"><b>${esc(p.name)}</b><small>${esc(PLACE_LINES[p.line || p.id])}${FEAST[p.id] ? `<i class="game-feast" data-feast="${FEAST[p.id]}"></i>` : ''}</small></button>`).join('')}</div></div>
      ${getLit ? `<div class="sec"><h3>the lights</h3><p class="muted game-line">${getLit() ? `${getLit()} of ${LAMPS.length} awake. ${getLit() < LAMPS.length ? 'the next one is waiting for the two of you.' : 'you two woke them all.'}` : 'a light stands far off in the void. it takes two to wake it: you, and your AI beside you.'}</p>${getLit() ? '<div class="game-seg"><button type="button" class="game-segb" id="game-lit-again">let them sleep, and begin again</button></div>' : ''}</div>` : ''}
      <div class="sec"><h3>${esc(SHAPE.name)}</h3><div class="game-map">${mapSvg(SHAPE, place === 'island' && w ? { at: [w.p[0], w.p[2]], facing: w.yaw } : {})}</div>
        <p class="muted game-line">${esc(ISLAND_NOTE)}</p>${spot && !spot.body ? `<p class="muted game-line">${esc(EARTH_NOTE)}</p>` : ''}</div>`;
  }
  // a control's glyph: the drawing, poured in unimat once the sheet is open (pour, below)
  const glyph = (id) => `<span class="game-glyph" data-glyph="${esc(id)}">${glyphSvg(id)}</span>`;
  const label = (id, text, note) => `<span class="game-act" role="cell">${glyph(id)}<span class="game-act-text">${esc(text)}${note ? `<small>${esc(note)}</small>` : ''}</span></span>`;
  const heads = '<div class="game-bind game-bind-head" role="row"><span role="columnheader">to</span><span role="columnheader">key</span><span role="columnheader">or</span><span role="columnheader">controller</span></div>';
  // the controls in their groups (glyphs.js GROUPS): moving, flying, building, ships, weapons, the eye; each a table of its own
  function controlsPane() {
    const mode = getMode(), look = b().look;
    const rows = (g) => {
      const fix = (id, text, note, cells) => `<div class="game-bind" role="row">${label(id, text, note)}${cells.map((c) => `<span class="game-fixed" role="cell">${esc(c)}</span>`).join('')}</div>`;
      const fixed = g.id === 'move' ? fix('look', 'look', '', ['the mouse', 'a drag', 'right stick']) : '';
      // the blueprint's hands are others' (view.js plan): they are said as those keys are now
      const of = (id, slot) => { const t = cellText(b(), id, slot); return t === '—' ? '' : t; };
      const after = g.id === 'build' ? fix('place', 'put it there', 'while the blueprint shows', [of('attack', 0) || 'click', 'enter', of('attack', 'pad')])
        + fix('turn', 'turn it', 'an eighth of a turn', [of('board', 0), of('board', 1), of('board', 'pad')])
        + fix('cancel', 'leave it', 'the build key again does too', [of('menu', 1) || of('menu', 0), of('build', 0), of('menu', 'pad')])
        + fix('level', 'level the ground', 'where it is uneven; the whirl key changes the choice', ['1', '', ''])
        + fix('platform', 'build a platform', 'where it is uneven', ['2', '', '']) : '';
      // a row said `as` other actions' keys (input.js ABOARD_ROWS: a ship's throttle) shows those keys as they are now
      const all = (a, slot) => runOf(a.as.map((id) => (ACTIONS.find((x) => x.id === id)?.stick && slot === 'pad' ? ACTIONS.find((x) => x.id === id).stick : of(id, slot))).filter(Boolean));
      return fixed + ACTIONS.filter((a) => groupOf(a) === g.id).map((a) => (a.as ? fix(a.id, a.label, a.note, [all(a, 0), all(a, 1), all(a, 'pad')]) : `<div class="game-bind" role="row">${label(a.id, a.label, a.note)}${box(a.id, 0, a.label)}${box(a.id, 1, a.label)}${
        a.stick ? `<span class="game-fixed" role="cell">${esc(a.stick)}</span>` : box(a.id, 'pad', a.label)}</div>`)).join('') + after;
    };
    const groups = GROUPS.map((g) => ({ g, html: rows(g) })).filter((x) => x.html).map(({ g, html }) =>
      `<section class="game-group" aria-labelledby="game-g-${g.id}"><h4 class="game-group-name" id="game-g-${g.id}">${esc(g.name)}</h4>
        <div class="game-binds" role="table" aria-labelledby="game-g-${g.id}">${heads}${html}</div></section>`).join('');
    return `
      <div class="sec"><h3>mode</h3>${seg('mode', MODES, mode, 'Mode')}<p class="muted game-line">${esc(MODE_LINES[mode])}</p></div>
      ${getBeside ? `<div class="sec"><h3>company</h3>${seg('beside', ['together', 'alone'], getBeside() ? 'together' : 'alone', 'Company')}<p class="muted game-line">${getBeside() ? 'your AI walks beside you, in a body of light. talk to it as you do anywhere here.' : 'you walk alone. your AI still hears you when you talk to it.'}</p></div>` : ''}
      ${getSound ? `<div class="sec"><h3>sound</h3>${seg('sound', ['on', 'off'], getSound() ? 'on' : 'off', 'Sound')}<p class="muted game-line">${getSound() ? 'the sea, the wind, your steps, and where a shot comes from. it goes low while either of you speaks.' : 'the world is silent.'}</p></div>` : ''}
      <div class="sec"><h3>controls</h3>
        <p class="muted game-line">press a box, then the key, mouse button or controller button you want there. backspace empties it; esc leaves it as it was.</p>
        <div class="game-legend" aria-hidden="true"><span></span><span>key</span><span>or</span><span>controller</span></div>
        <div class="game-groups">${groups}</div>
        <p class="muted game-line" id="game-pad-line"></p>
      </div>
      <div class="sec"><h3>looking</h3>
        <label class="game-range"><span>mouse</span><input type="range" id="game-look-mouse" min="0.2" max="3" step="0.05" value="${look.mouse}" aria-label="How fast the mouse turns the eye" /><output>${look.mouse.toFixed(2)}</output></label>
        <label class="game-range"><span>stick</span><input type="range" id="game-look-stick" min="0.2" max="3" step="0.05" value="${look.stick}" aria-label="How fast the stick turns the eye" /><output>${look.stick.toFixed(2)}</output></label>
        <label class="game-check"><input type="checkbox" id="game-look-invert" aria-label="Invert looking up and down"${look.invertY ? ' checked' : ''} /><span>invert up and down</span></label>
      </div>
      <div class="sec"><h3>the light</h3>${seg('light', LIGHT_NAMES, getLight(), 'The light')}</div>
      <div class="sec"><button type="button" class="login-alt" id="game-defaults">back to the defaults</button></div>`;
  }
  function padLine() {
    const el = bodyEl.querySelector('#game-pad-line');
    if (el) el.textContent = padId ? `a controller is heard: ${padId.slice(0, 80)}` : 'no controller heard yet: press any button on it and it will be.';
  }
  // re-render, and put the focus back on the box it was on
  function redraw(focus) {
    render();
    if (focus) bodyEl.querySelector(`.game-key[data-act="${focus.action}"][data-slot="${focus.slot}"]`)?.focus?.();
  }
  function stopListening(focus = listening) { listening = null; redraw(focus); }

  on(bodyEl, 'click', (e) => {
    const t = e.target.closest?.('button');
    if (!t) return;
    if (t.dataset.tab) { tab = t.dataset.tab === 'map' ? 'map' : 'controls'; listening = null; render(); bodyEl.querySelector(`[data-tab="${tab}"]`)?.focus?.(); return; }
    if (t.dataset.place) { const p = t.dataset.place; close(); setPlace(p); return; }
    if (t.id === 'game-lit-again') { setLit(); close(); return; }
    if (t.dataset.mode) { setMode(t.dataset.mode); listening = null; render(); bodyEl.querySelector(`[data-mode="${getMode()}"]`)?.focus?.(); return; }
    if (t.dataset.beside) { setBeside(t.dataset.beside === 'together'); listening = null; render(); bodyEl.querySelector('[data-beside].on')?.focus?.(); return; }
    if (t.dataset.sound) { setSound(t.dataset.sound === 'on'); listening = null; render(); bodyEl.querySelector('[data-sound].on')?.focus?.(); return; }
    if (t.dataset.light) { setLight(t.dataset.light); listening = null; render(); bodyEl.querySelector(`[data-light="${getLight()}"]`)?.focus?.(); return; }
    if (t.id === 'game-defaults') { const d = defaults(); input.setBindings(d); saveBindings(storage, d); listening = null; render(); bodyEl.querySelector('#game-defaults')?.focus?.(); return; }
    if (t.dataset.act) {
      const slot = t.dataset.slot === 'pad' ? 'pad' : +t.dataset.slot, same = listening && listening.action === t.dataset.act && listening.slot === slot;
      listening = same ? null : { action: t.dataset.act, slot };
      redraw({ action: t.dataset.act, slot });
    }
  });
  on(bodyEl, 'input', (e) => {
    const t = e.target, look = b().look;
    if (t.id === 'game-look-mouse' || t.id === 'game-look-stick') {
      look[t.id === 'game-look-mouse' ? 'mouse' : 'stick'] = Math.min(3, Math.max(0.2, +t.value || 1));
      const out = t.parentElement?.querySelector('output'); if (out) out.textContent = (+t.value).toFixed(2);
      keep();
    } else if (t.id === 'game-look-invert') { look.invertY = !!t.checked; keep(); }
  });
  // a listening box takes the next key before the page hears it
  on(win, 'keydown', (e) => {
    if (!listening || sheet.hidden) return;
    e.preventDefault(); e.stopPropagation();
    if (e.repeat) return;
    const was = listening;
    if (e.code === 'Escape') { stopListening(was); return; }
    if (e.code === 'Backspace' || e.code === 'Delete') { if (was.slot === 'pad') bindPad(b(), was.action, -1); else bindKey(b(), was.action, was.slot, ''); keep(); stopListening(was); return; }
    if (was.slot === 'pad' || /^(Meta|OS)/.test(e.code) || !e.code) return;      // a key is not a controller's button; ⌘ is the machine's
    bindKey(b(), was.action, was.slot, e.code); keep(); stopListening(was);
  }, true);
  // and a mouse button other than the left one (the left one is how boxes are pressed)
  on(sheet, 'mousedown', (e) => {
    if (!listening || listening.slot === 'pad' || e.button === 0) return;
    e.preventDefault(); e.stopPropagation();
    const was = listening;
    bindKey(b(), was.action, was.slot, 'Mouse' + e.button); keep(); stopListening(was);
  }, true);
  on(sheet, 'contextmenu', (e) => { if (listening || e.target.closest?.('.game-key')) e.preventDefault(); });

  // the controller is asked each frame while the sheet is open: is one heard, and which button went down
  function padTick() {
    padRaf = win.requestAnimationFrame(padTick);
    const p = readPad(win.navigator), id = p ? p.id : '';
    if (id !== padId) { padId = id; padLine(); }
    if (p && listening && listening.slot === 'pad' && padWas) {
      const n = p.buttons.findIndex((down, i) => down && !padWas[i]);
      if (n >= 0) { const was = listening; bindPad(b(), was.action, n); keep(); stopListening(was); }
    }
    padWas = p ? p.buttons : null;
  }
  const close = () => {
    if (sheet.hidden) return;
    listening = null; sheet.hidden = true;
    win.cancelAnimationFrame(padRaf); padRaf = 0; padWas = null;
    unpour();
    onClose();
  };
  if (x) on(x, 'click', close);
  on(sheet, 'mousedown', (e) => { if (e.target === sheet && !listening) close(); });   // the dark round the sheet closes it, as on the other sheets
  return {
    open(at = 'map') { if (!sheet.hidden) return; listening = null; tab = at === 'controls' ? 'controls' : 'map'; render(); sheet.hidden = false; askTown(); padWas = null; padRaf = win.requestAnimationFrame(padTick); },
    close,
    isOpen: () => !sheet.hidden,
    render: () => { if (!sheet.hidden) render(); },
    off() { close(); for (const f of offs.splice(0)) f(); },
  };
}
