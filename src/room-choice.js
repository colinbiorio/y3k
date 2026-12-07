// ============================================================================
// room-choice.js — THE ROOM'S MODEL, CHOSEN FROM THE ORB SCREEN.
//
// Colin, 6 Dec 2026: "add a model dropdown from the orb screen, also making
// sure that the model name at the top is accurate (it says fable now, but i'm
// using opus 5.5)". The name under the wordmark (#home-model, model-mark.js)
// is the way in: a press on it opens the room's models right under it, in the
// house glass, the same two clicks as kode's picker (model-picker.js: each
// family's newest first, then every model); a drag still only turns its
// metal, told apart the way the download glyph tells them (download-glyph.js
// TURNED). The list sits in a row of its own (#home-choice) that goes away
// when the person goes on to something else. A pick is the room's
// (own-brain.js setRoomModel): the next turn thinks on it, the name says it,
// and Settings → Brain's Model row shows the same.
//
// Offered while your own Claude Code thinks here (main.js showThinking); a key
// in use keeps its model in Settings → Brain, beside its key.
// ============================================================================

import { modelPicker } from './model-picker.js';
import { TURNED } from './download-glyph.js';
import { modelName } from './code/render/maker.js';

// The words a press on the name says it does, heard and seen (its title).
export const MARK_HINT = 'choose the model and effort';

//   mark      the name under the wordmark (#home-model): a press, or Enter or Space on it, opens the list
//   row       where the dropdowns sit (#home-choice), hidden until then
//   current   () => the room's model now (own-brain.js roomPick), or null: Claude Code's own default
//   options   async () => the models to offer, [{ id, label, description, resolved }]
//   choose    (model) => makes it the room's (own-brain.js setRoomModel)
// → { available (on), press (), close (), shown () }
export function wireRoomChoice({ mark, row, current = () => null, options = async () => null, choose = () => {},
  win = globalThis.window, doc = globalThis.document } = {}) {
  if (!mark || !row) return null;
  let on = false;          // offered: your own Claude Code thinks here
  let model = null;        // the model dropdown as last built: { wrap, key }
  let offered = null;      // what options() last gave
  let asking = null;
  // asked once it is offered, and again as the name is reached for, so a press finds the list ready
  const ask = () => {
    if (!asking) {
      asking = Promise.resolve().then(options).catch(() => null).then((o) => {
        asking = null;
        if (Array.isArray(o) && o.length) offered = o;
        return offered;
      });
    }
    return asking;
  };

  // THE MODEL'S DROPDOWN, built from what the room is on now, and built again
  // only when that or the models offered changed: a pick redraws it in place.
  function build() {
    const list = offered || [{ id: 'default', label: 'Default (recommended)', description: 'Claude Code\'s own default for your plan' }];
    const cur = current() || 'default';
    const key = JSON.stringify([cur, list.map((o) => [o.id, o.label, o.resolved || '', o.description || ''])]);
    if (model?.key === key && model.wrap.parentNode === row) return model.wrap;
    const sel = doc.createElement('select');
    sel.setAttribute('aria-label', 'Model');
    sel.setAttribute('title', 'Model');
    const { wrap } = modelPicker(sel, { provider: 'claude', options: list, current: cur, name: modelName,
      // no question first: each turn of the room is asked afresh, the conversation in its words, so a new
      // model reads nothing more than the old one would have (kode's coder does, and asks)
      choose: async (m) => { choose(m); return true; } });
    wrap.classList.add('home-choice-model');
    if (model?.wrap?.parentNode === row) model.wrap.replaceWith(wrap); else row.prepend(wrap);
    model = { wrap, key };
    return wrap;
  }
  const listState = () => model?.wrap?.glass?.state?.() || '';
  const shown = () => !row.hidden;
  function show() {
    row.hidden = false;
    mark.setAttribute('aria-expanded', 'true');
  }
  function close({ focus = false } = {}) {
    model?.wrap?.glass?.close();
    if (!shown()) return;
    row.hidden = true;
    mark.setAttribute('aria-expanded', 'false');
    if (focus && on) mark.focus?.();
  }

  // A PRESS ON THE NAME, as the list's own button answers a click: the first
  // opens the short list, the second the whole one, the third closes it.
  //   was   what the row was doing when the press began: '' closed, 'row' open with no list, 'short', 'whole'
  async function press(was = shown() ? listState() || 'row' : '') {
    if (!on) return;
    if (was === 'whole') { close(); return; }
    if (was === 'short') { model?.wrap?.glass?.open(true); return; }
    if (!offered) await Promise.race([ask(), new Promise((r) => setTimeout(r, 1500))]);
    else ask();   // looked again for next time (a model heard since, kode's first session)
    if (!on) return;
    const w = build();
    show();
    w.glass?.open();
  }

  // A DRAG TURNS IT (download-glyph.js): the spin captures the pointer, so a
  // drag ends with a click on the name wherever it is let go, and the travel
  // since the press says which it was. The press also closes an open list
  // before its click arrives (glass-select.js closes on any press outside it),
  // so what the list was doing is read as the press begins, ahead of that.
  let travel = 0, last = null, before = '';
  // a dropdown's open list, or a sheet asked over the row (ultracode's), belongs with the row
  const withRow = (el) => !!el && (row.contains(el) || mark.contains(el) || !!el.closest?.('.gs-pop') || !!el.closest?.('.consent-scrim'));
  win?.addEventListener?.('pointerdown', (e) => {
    if (mark.contains(e.target)) {
      before = shown() ? listState() || 'row' : '';
      travel = 0;
      last = { x: e.clientX, y: e.clientY };
      return;
    }
    // a press anywhere else puts the row away
    if (shown() && !withRow(e.target)) close();
  }, true);
  win?.addEventListener?.('pointermove', (e) => {
    if (!last) return;
    travel += Math.abs(e.clientX - last.x) + Math.abs(e.clientY - last.y);
    last = { x: e.clientX, y: e.clientY };
  }, { passive: true });
  const up = () => { last = null; };
  win?.addEventListener?.('pointerup', up);
  win?.addEventListener?.('pointercancel', up);
  mark.addEventListener('click', (e) => {
    const pressed = (e?.detail ?? 1) > 0;   // a screen reader's click has no press
    const turned = pressed && travel >= TURNED;
    const was = pressed ? before : undefined;
    travel = 0; before = '';
    if (!turned) press(was);
  });
  mark.addEventListener('keydown', (e) => {
    if (!on) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); press(); }
    else if (e.key === 'Escape' && shown()) { e.preventDefault(); close(); }
  });
  const early = () => { if (on && !offered) ask(); };
  mark.addEventListener('pointerenter', early);
  mark.addEventListener('focus', early);
  // Escape from the row (a list's own Escape closes only the list), or the keys going on past it, put it away
  row.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !listState()) { e.preventDefault(); close({ focus: true }); } });
  row.addEventListener('focusout', (e) => { if (e.relatedTarget && !withRow(e.relatedTarget)) close(); });

  // OFFERED OR NOT: a name that opens nothing is no button, to the keys or to a screen reader.
  function available(next) {
    next = !!next;
    if (next === on) return;
    on = next;
    mark.classList.toggle('choosable', on);
    if (on) {
      mark.setAttribute('role', 'button');
      mark.setAttribute('tabindex', '0');
      mark.setAttribute('aria-haspopup', 'listbox');
      mark.setAttribute('aria-controls', row.id || 'home-choice');
      mark.setAttribute('aria-expanded', String(shown()));
      mark.setAttribute('title', MARK_HINT);
      ask();
    } else {
      close();
      mark.setAttribute('role', 'img');
      for (const a of ['tabindex', 'aria-haspopup', 'aria-controls', 'aria-expanded', 'title']) mark.removeAttribute(a);
    }
  }
  return { available, press, close, shown };
}
