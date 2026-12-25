// shipyard.js — THE SHIPYARD: where a person makes the five ships their own. Colin, 24 Dec 2026: "let's upgrade those 5
// ships we've got so far, and also add a customization menu -- that'd be fun".
//
// A sheet in index.html (#game-yard), a .modal like the body sheet beside it (chooser.js), so the page's keeper of sheets
// (inert-hidden.js) gives it what it gives them. While it is open the game waits, and its canvas shows the hangar
// (ships/hangar.js) instead: the ship stands in what the sheet leaves of the room, turned by a drag, nearer by the wheel or
// two fingers. Every choice is seen on it at once: paint, trim, marks, finish and drive are only numbers to its hull; other
// fins make it again. What is chosen is kept for each ship (ships/looks.js), and the ship already out there wears it too.
import { SHIPS, KIND } from './ships.js';
import { CHOICES, SHIP_KINDS, freshLook, randomLook, cleanLook, reshapes, swatchOf } from './ships/looks.js';
import { stepTo } from './chooser.js';
import { createHangar } from './ships/hangar.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const LINES = {
  skiff: 'the small open one: a seat, a windscreen and one ring behind it',
  dart: 'the quick one: a glass canopy between two long engines',
  dhow: 'the trader: clay strakes, a wooden deck, sails of solar foil',
  ark: 'the explorer: a garden in a turning ring, and a dome to steer from',
  carrier: 'the temple: five terraces, hangars in its sides, four hundred metres of it',
};
export const rowsOf = (kind, look) => { const l = cleanLook(kind, look); return CHOICES.map((c) => ({ id: c.id, options: c.options.map((o) => ({ id: o, on: l[c.id] === o, swatch: swatchOf(c.id, o) })) })); };

// what of the canvas is left to see a ship in: the larger of what is beside the sheet and what is over it, inside the room the
// page's own frame leaves. All are rectangles on the page; answered as parts of the canvas [x0, y0, x1, y1]
export function roomLeft(canvas, room, sheet) {
  const W = canvas.right - canvas.left, H = canvas.bottom - canvas.top; if (!(W > 0) || !(H > 0)) return [0, 0, 1, 1];
  const R = { l: Math.max(canvas.left, room.left), r: Math.min(canvas.right, room.right), t: Math.max(canvas.top, room.top), b: Math.min(canvas.bottom, room.bottom) }, area = (q) => Math.max(0, q.r - q.l) * Math.max(0, q.b - q.t);
  const beside = { ...R, r: Math.min(R.r, sheet.left) }, over = { ...R, b: Math.min(R.b, sheet.top) }, best = area(beside) >= area(over) ? beside : over, q = area(best) > 0 ? best : area(R) > 0 ? R : { l: canvas.left, r: canvas.right, t: canvas.top, b: canvas.bottom };
  return [(q.l - canvas.left) / W, (q.t - canvas.top) / H, (q.r - canvas.left) / W, (q.b - canvas.top) / H];
}

// `arts`: each kind's drawing; `looks()`: how all five look now; `set(kind, look)`: one of them looks otherwise (kept, and worn
// out there); `rects()`: { canvas, room } on the page
export function createShipyard({ doc = globalThis.document, arts, looks, set, rects, onClose = () => {} } = {}) {
  const sheet = doc?.getElementById?.('game-yard'), bodyEl = doc?.getElementById?.('game-yard-body'), x = doc?.getElementById?.('game-yard-close');
  if (!sheet || !bodyEl) return { open() {}, close() {}, isOpen: () => false, frame() {}, off() {} };
  const offs = [], on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); offs.push(() => t.removeEventListener(ev, fn, opt)); };
  let kind = 'skiff', hangar = null, lite = false, shown = null, revved = 0;
  const radio = (cls, data, isOn, inner) => `<button type="button" role="radio" class="${cls}${isOn ? ' on' : ''}" ${data} aria-checked="${isOn}" tabindex="${isOn ? 0 : -1}">${inner}</button>`;
  function render() {
    bodyEl.innerHTML = `
      <div class="yard-kinds" role="radiogroup" aria-label="Which ship">${SHIPS.map((s) => radio('body-opt yard-kind', `data-kind="${esc(s.kind)}"`, s.kind === kind, `<span>${esc(s.kind)}</span><small>${Math.round(KIND[s.kind].length)} m</small>`)).join('')}</div>
      <p class="muted game-line">${esc(LINES[kind])}</p>
      ${rowsOf(kind, looks()[kind]).map((r) => `<div class="body-row"><span class="body-label" id="game-yard-l-${esc(r.id)}">${esc(r.id)}</span>
      <div class="body-opts" role="radiogroup" aria-labelledby="game-yard-l-${esc(r.id)}">${r.options.map((o) =>
        radio(`body-opt${o.swatch ? ' dotted' : ''}`, `data-choice="${esc(r.id)}" data-option="${esc(o.id)}"`, o.on, `${o.swatch ? `<i class="body-dot" data-swatch="${esc(o.swatch.join(' '))}"></i>` : ''}<span>${esc(o.id)}</span>`)).join('')}</div></div>`).join('')}
      <div class="body-foot">
        <button type="button" class="login-alt" id="game-yard-left" aria-label="Turn the ship to its left">‹ turn</button>
        <button type="button" class="login-alt" id="game-yard-right" aria-label="Turn the ship to its right">turn ›</button>
        <button type="button" class="login-alt" id="game-yard-random">surprise me</button>
        <button type="button" class="login-alt" id="game-yard-fresh">as it came</button>
      </div>`;
    // the colours are put on by the page's own hand: a style written into markup is not always let through
    for (const el of bodyEl.querySelectorAll('[data-swatch]')) { const [a, b] = el.dataset.swatch.split(' '); el.style.background = b ? `linear-gradient(135deg, ${a} 50%, ${b} 50%)` : a; }
  }
  // the ship in the hangar as it is chosen to look: painted again, or (another ship, other fins) made again
  function dress() {
    if (!hangar) return;
    const look = cleanLook(kind, looks()[kind]);
    if (!shown || shown.kind !== kind || reshapes(shown.look, look)) hangar.show(kind, arts[kind]({ lite, look })); else hangar.wear(look);
    shown = { kind, look };
  }
  function choose(k, look, focus) {
    kind = k; if (look) set(kind, look);
    const top = bodyEl.scrollTop; render(); bodyEl.scrollTop = top; dress();
    bodyEl.querySelector(focus)?.focus?.({ preventScroll: true });
  }
  const pick = (t) => {
    const d = t.dataset;
    if (d.kind) choose(d.kind, null, `[data-kind="${d.kind}"]`);
    else { if (d.choice === 'drive') revved = 2.5; choose(kind, { ...looks()[kind], [d.choice]: d.option }, `[data-choice="${d.choice}"][data-option="${d.option}"]`); }
  };
  on(bodyEl, 'click', (e) => {
    const t = e.target.closest?.('button'); if (!t) return;
    if (t.dataset.kind || t.dataset.choice) pick(t);
    else if (t.id === 'game-yard-random') choose(kind, randomLook(), '#game-yard-random');
    else if (t.id === 'game-yard-fresh') choose(kind, freshLook(kind), '#game-yard-fresh');
    else if (t.id === 'game-yard-left') hangar?.turn(-Math.PI / 4, 0);
    else if (t.id === 'game-yard-right') hangar?.turn(Math.PI / 4, 0);
  });
  // along a row by the arrows, choosing as they go
  on(bodyEl, 'keydown', (e) => {
    const t = e.target.closest?.('[role="radio"]'); if (!t) return;
    const all = [...t.parentElement.querySelectorAll('[role="radio"]')], id = (el) => el.dataset.kind || el.dataset.option, to = stepTo(all.map(id), id(t), e.key);
    if (to === null) return;
    e.preventDefault(); pick(all.find((el) => id(el) === to));
  });
  // the room round the sheet is the sheet's own (the game behind it is out of reach): a drag there turns the ship, the wheel or
  // two fingers bring it nearer
  const fingers = new Map(); let apart = 0;
  const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  on(sheet, 'pointerdown', (e) => { if (e.target !== sheet) return; e.preventDefault(); fingers.set(e.pointerId, [e.clientX, e.clientY]); try { sheet.setPointerCapture(e.pointerId); } catch { /* it still turns */ } if (fingers.size === 2) apart = gap(); });
  on(sheet, 'pointermove', (e) => {
    const was = fingers.get(e.pointerId); if (!was) return;
    const now = [e.clientX, e.clientY]; fingers.set(e.pointerId, now);
    if (fingers.size === 1) hangar?.turn(-(now[0] - was[0]) * 0.008, (now[1] - was[1]) * 0.006);
    else if (fingers.size === 2) { const g = gap(); if (apart > 0 && g > 0) hangar?.nearer(apart / g); apart = g; }
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) on(sheet, ev, (e) => { fingers.delete(e.pointerId); apart = 0; });
  on(sheet, 'wheel', (e) => { if (e.target !== sheet) return; e.preventDefault(); hangar?.nearer(Math.exp(e.deltaY * 0.0014)); }, { passive: false });
  const close = () => { if (sheet.hidden) return; sheet.hidden = true; fingers.clear(); hangar?.dispose(); hangar = null; shown = null; onClose(); };
  if (x) on(x, 'click', close);
  return {
    open(renderer, { at = kind, plain = false } = {}) {
      if (!sheet.hidden) return;
      if (SHIP_KINDS.includes(at)) kind = at;
      lite = plain; hangar = createHangar(renderer, { lite, calm: !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches });
      render(); bodyEl.scrollTop = 0; dress(); sheet.hidden = false;
    },
    close, isOpen: () => !sheet.hidden,
    frame(dt) {
      if (!hangar) return;
      const { canvas, room } = rects(), box = sheet.querySelector('.sheet')?.getBoundingClientRect() || { left: canvas.right, top: canvas.bottom };
      revved = Math.max(0, revved - dt);
      hangar.frame(dt, { w: canvas.right - canvas.left, h: canvas.bottom - canvas.top, room: roomLeft(canvas, room, box), drive: revved > 0 ? 1 : 0.3 });
    },
    read: () => ({ open: !sheet.hidden, kind, look: { ...looks()[kind] } }),
    off() { close(); for (const f of offs.splice(0)) f(); },
  };
}
