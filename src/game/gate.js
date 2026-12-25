// gate.js — THE WORLD TAB'S DOOR. The tab holds two worlds for now: the void
// (the game: GAME.md) and the societies (the world that was here first, kept
// whole and one press away). It opens on the one the person was last in; the
// first time, the void.
//
// The void's code is fetched the first time it is wanted and not before, so
// the page's start does not pay for a game nobody has opened. If the void
// cannot be drawn on this machine (no canvas to be had), the door says so and
// opens the societies instead, and the next visit tries again. If its code did
// not come (no connection), it is still the void they asked for: the page says
// so and asks again (../not-here.mjs).
import { notHere } from '../not-here.mjs';
import { loadWhich, saveWhich } from './which.js';

const pageStore = () => { try { return globalThis.localStorage || null; } catch { return null; } };

export function createWorldGate({ societies, loadVoid = () => import('./view.js'), toast = () => {}, storage = pageStore(), heart = null, sorry = notHere } = {}) {
  let which = loadWhich(storage), grid = null, isOpen = false, view = null, token = 0, times = 0;
  async function openVoid() {
    const mine = ++token;
    grid.innerHTML = '';
    // its code is about a megabyte: over a slow connection that is eight seconds in which the tap looked unheard
    const wait = view ? 0 : setTimeout(() => { if (mine === token && isOpen) grid.innerHTML = '<p class="game-coming" role="status">the world is coming…</p>'; }, 350);
    let here = !!view;
    try {
      if (!view) { const t0 = performance.now(), m = await loadVoid(); here = true; await m.ready?.(performance.now() - t0); view = view || m.createGameView({ toast, storage, heart, toSocieties: () => go('societies') }); }
      clearTimeout(wait);
      if (mine !== token || !isOpen || which !== 'void') return;     // they left, or chose the other world, while it was fetched
      grid.innerHTML = '';
      view.open(grid);
    } catch (err) {
      clearTimeout(wait);
      try { view?.close(); } catch { /* it never opened */ }
      if (mine !== token || !isOpen) return;
      globalThis.console?.warn?.('the void could not open:', err);
      if (!here) { times += 1; sorry(grid, () => { if (isOpen && which === 'void') openVoid(); }, { times }); return; }
      which = 'societies';                                           // for this visit only: not kept
      toast('the void could not be drawn here. the societies instead.');
      societies.open(grid);
    }
  }
  function show() { if (which === 'void') openVoid(); else { token += 1; societies.open(grid); } }
  function hide() { token += 1; try { view?.close(); } catch { /* gone already */ } societies.close(); }
  function open(g) {
    grid = g;
    if (isOpen) return;                                              // the rail's world glyph, pressed while the world is open
    isOpen = true; show();
  }
  function close() { const was = isOpen; isOpen = false; if (was) hide(); else societies.close(); }
  function go(next) {
    const to = next === 'societies' ? 'societies' : 'void';
    if (to === which && isOpen) return;
    which = to; saveWhich(storage, which);
    if (isOpen) { hide(); show(); }
  }
  return { open, close, go, which: () => which, isOpen: () => isOpen,
    // where the person is in the game, for a line said there, and what the answer asks of the body beside them (../there.mjs)
    eyes: (to) => (isOpen && which === 'void' ? view?.eyes?.(to) || null : null),
    there: () => (isOpen && which === 'void' ? view?.there?.() || null : null), walk: (w) => { if (isOpen && which === 'void') view?.walk?.(w); }, take: (w) => { if (isOpen && which === 'void') view?.take?.(w); }, make: (b) => { if (isOpen && which === 'void') view?.make?.(b); },
    sky: (give) => (isOpen && which === 'void' ? view?.sky?.(give) || null : null), canSky: () => isOpen && which === 'void' && !!view?.canSky?.() };       // its performance in the sky there (drones.js)
}
