// ============================================================================
// room-choice.js — THE ROOM'S MODEL AND EFFORT, CHOSEN FROM THE ORB SCREEN.
//
// Colin, 6 Dec 2026: "add a model dropdown from the orb screen, also making
// sure that the model name at the top is accurate (it says fable now, but i'm
// using opus 5.5) -- and effort level with ultracode as an option should be
// available from the orb screen too". The name under the wordmark
// (#home-model, model-mark.js) is the way in: a press on it opens the room's
// models right under it, in the house glass, the same two clicks as kode's
// picker (model-picker.js: each family's newest first, then every model), and
// the effort beside them; a drag still only turns its metal, told apart the
// way the download glyph tells them (download-glyph.js TURNED). The two sit
// in a row of their own (#home-choice) that goes away when the person goes on
// to something else. A pick is the room's (own-brain.js setRoomModel,
// setRoomEffort): the next turn thinks on it, the name says it, and Settings
// → Brain's Model row shows the same model.
//
// Offered while your own Claude Code thinks here (main.js showThinking); a key
// in use keeps its model in Settings → Brain, beside its key. Rapid is not
// here: it is billed to usage credits, and stays kode's, asked every time.
// ============================================================================

import { modelPicker, pickOption } from './model-picker.js';
import { glassSelect } from './glass-select.js';
import { TURNED } from './download-glyph.js';
import { modelName } from './code/render/maker.js';

// The words a press on the name says it does, heard and seen (its title).
export const MARK_HINT = 'choose the model and effort';

// HOW HARD IT THINKS, as Claude Code's own /effort lists it: [value, name, its line].
export const EFFORT_CHOICES = [
  ['', 'default', 'The house\'s own: a medium think before each reply.'],
  ['low', 'low', 'Quickest to answer; thinks the least.'],
  ['medium', 'medium', 'A balance of speed and depth.'],
  ['high', 'high', 'Thinks more before it speaks.'],
  ['xhigh', 'extra high', 'Deeper still; the first word takes longer.'],
  ['max', 'max', 'The deepest think; the first word can take a while.'],
  ['ultracode', 'ultracode', 'For its hands: big tasks run as workflows of many agents, spending your plan faster. Its voice thinks at max.'],
];
// …the levels among them, lowest first
export const LEVELS = EFFORT_CHOICES.map(([v]) => v).filter((v) => v && v !== 'ultracode');

// THE LEVELS A MODEL HAS, as Claude Code listed them when it offered the model
// (own-brain.js heardModels, y3kode 0.3.27): the effort list offers those, as
// kode's does (code-view.js effortSelect). A model it listed none for, or one it
// did not offer, gets all five, as kode's does too.
export function levelsOf(offered, model) {
  const hit = Array.isArray(offered) && offered.length ? pickOption(offered, model || 'default', true) : null;
  const has = Array.isArray(hit?.efforts) ? LEVELS.filter((l) => hit.efforts.includes(l)) : [];
  return has.length ? has : LEVELS;
}
// A level chosen on another model that this one does not have is said as the
// one Claude Code thinks at instead: the nearest it has below (its lowest, when
// none is lower). Claude Code lowers such a level by itself and still answers,
// so the choice is kept as it was, and comes back with a model that has it.
export function shownLevel(pick, levels) {
  if (!pick || pick === 'ultracode' || levels.includes(pick)) return pick;
  const at = LEVELS.indexOf(pick);
  return [...levels].reverse().find((l) => LEVELS.indexOf(l) < at) || levels[0];
}

// ULTRACODE'S SHEET, FROM THE ORB SCREEN (src/consent.js, main.js asks it as
// 'room-ultracode'). A kind of its own, not kode's 'kode-ultracode': the two
// sheets say different things (here it stays on until another effort is
// chosen, it is for the hands, and the voice thinks at max), and a remembered
// "always" holds only for what its own sheet said. It is forgotten at sign-out
// with the room's other choices (brain.js ACCOUNT_KEYS). Its words are kode's
// own sheet's (code-view.js ultraNote), said of the hands, and the terms say
// the same (legal.html, terms-ultracode).
export const ultraTitle = (name) => `Switch ultracode on for ${name}'s hands?`;
export function ultraNote(name) {
  return `Ultracode is for ${name}'s hands, the tools ${name} reaches for on your computer while you talk. `
    + 'With it, Claude Code plans each substantial task as a workflow: a script that runs many agents at once, often more than one workflow for a single request. '
    + 'It spends your plan\'s 5-hour and weekly limits several times faster than the same work without it: every agent starts with about 22,000 tokens of its own before it does anything. '
    + `Meanwhile ${name}'s voice thinks at max effort. It stays on until you choose another effort here.`;
}

//   mark      the name under the wordmark (#home-model): a press, or Enter or Space on it, opens the list
//   row       where the dropdowns sit (#home-choice), hidden until then
//   current   () => the model the room thinks on now (own-brain.js roomPick), or null: Claude Code's own default
//   options   async () => the models to offer, [{ id, label, description, resolved, efforts }]
//   choose    (model) => makes it the room's (own-brain.js setRoomModel), follow.id included
//   follow    { id, label, chosen (), line () } | null: "Same as kode", first on the list and on while nothing is
//             chosen for the room (chosen () => own-brain.js roomChosen); its line says what that is now
//   effort    { current () => '' | a level | 'ultracode' (own-brain.js roomEffortPick),
//               choose (pick) (setRoomEffort), ultra () => truthy once ultracode's sheet says yes }
// → { available (on), press (), close (), shown () }
export function wireRoomChoice({ mark, row, current = () => null, options = async () => null, choose = () => {}, follow = null, effort: effortOf = null,
  win = globalThis.window, doc = globalThis.document } = {}) {
  if (!mark || !row) return null;
  let on = false;          // offered: your own Claude Code thinks here
  let model = null;        // the model dropdown as last built: { wrap, key }
  let effort = null;       // the effort dropdown: { wrap, sel, set (pick) }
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
  // With "Same as kode" (follow), the list says that while nothing is chosen
  // for the room, and the name under the wordmark says the model it is.
  function build() {
    const list = offered || [{ id: 'default', label: 'Default (recommended)', description: 'Claude Code\'s own default for your plan' }];
    const lead = follow ? { id: follow.id, label: follow.label, description: follow.line?.() || '' } : null;
    const cur = (follow ? follow.chosen() || follow.id : current()) || 'default';
    const key = JSON.stringify([cur, lead?.description || '', list.map((o) => [o.id, o.label, o.resolved || '', o.description || ''])]);
    buildEffort();   // (says the room's effort as it is now, chosen elsewhere since or not)
    if (model?.key === key && model.wrap.parentNode === row) return model.wrap;
    const sel = doc.createElement('select');
    sel.setAttribute('aria-label', 'Model');
    sel.setAttribute('title', 'Model');
    const { wrap } = modelPicker(sel, { provider: 'claude', options: list, current: cur, name: modelName, lead,
      // no question first: each turn of the room is asked afresh, the conversation in its words, so a new
      // model reads nothing more than the old one would have (kode's coder does, and asks). The effort beside
      // it then offers the new model's levels.
      choose: async (m) => { choose(m); buildEffort(); return true; } });
    wrap.classList.add('home-choice-model');
    if (model?.wrap?.parentNode === row) model.wrap.replaceWith(wrap); else row.prepend(wrap);
    model = { wrap, key };
    return wrap;
  }
  // THE EFFORT'S DROPDOWN, beside it in the same glass: default, the levels the
  // room's model has (levelsOf), and ultracode. Ultracode goes on only through
  // its sheet; a no puts the list back on what it was.
  function buildEffort() {
    if (!effortOf) return;
    const pick = effortOf.current() || '';
    const levels = levelsOf(offered, current());
    if (effort) { effort.set(pick, levels); return; }
    const sel = doc.createElement('select');
    sel.setAttribute('aria-label', 'Effort');
    sel.setAttribute('title', 'Effort');
    let was = pick, now = levels, drawn = '';
    let sheet = null;   // ultracode's sheet while it is up: its answer decides, and nothing else is chosen meanwhile
    // the options for the model now, and the choice as it thinks on it; what the sheet is asking is left showing
    // until it is answered. A level kept that this model lacks stays the list's value, in an option the list does not
    // show, under the name of the level it thinks at (shownLevel): the button says that one and the list lights it
    // (glass-select.js), and picking it is a new value, so it is chosen. (The list's value was the level shown, and a
    // pick tells 'change' only for a new one, so picking it chose nothing, and the kept level came back on the next
    // model that has it.)
    const sync = () => {
      if (sheet) return;
      const as = shownLevel(was, now), kept = as === was ? '' : was;
      const redraw = now.join(' ') + '|' + kept !== drawn;
      if (redraw) {
        drawn = now.join(' ') + '|' + kept;
        sel.textContent = '';
        for (const [value, name, line] of EFFORT_CHOICES) {
          if (value && value !== 'ultracode' && !now.includes(value)) continue;
          const o = doc.createElement('option');
          o.value = value; o.textContent = name; o.dataset.desc = line;
          sel.appendChild(o);
        }
        if (kept) {
          const o = doc.createElement('option');
          o.value = kept; o.hidden = true; o.textContent = EFFORT_CHOICES.find(([v]) => v === as)?.[1] || as;
          sel.appendChild(o);
        }
      }
      // (said again after a redraw, the same value too: the button says the option it stands on now)
      if (redraw || sel.value !== was) sel.value = was;
    };
    sync();
    sel.addEventListener('change', async () => {
      const to = sel.value;
      // (the keys can still reach this list behind the sheet: the list keeps saying ultracode until it is answered)
      if (sheet) { if (to !== 'ultracode') sel.value = 'ultracode'; return; }
      if (to === was) return;
      if (to === 'ultracode') {
        // asked once the list has closed: a pick tells 'change' first and then gives the focus back to the list's
        // button (glass-select.js pick), which took it from the sheet's buttons, behind the sheet
        sheet = Promise.resolve().then(() => effortOf.ultra?.());
        let yes = false;
        try { yes = !!(await sheet); } catch { yes = false; } finally { sheet = null; }
        if (!yes) { sync(); return; }
      }
      was = to;
      effortOf.choose(to);
      sync();
    });
    const wrap = glassSelect(sel);
    wrap.classList.add('home-choice-effort');
    row.append(wrap);
    // said again from outside: the row reopened (the room's effort, chosen elsewhere since or not), or another model
    effort = { wrap, sel, set: (p, lv) => { was = p; now = lv; sync(); } };
  }
  const listState = () => model?.wrap?.glass?.state?.() || '';
  const shown = () => !row.hidden;
  // where the home is not: off it, under a panel, at the door, each a class on the body (as inert-hidden.js reads
  // them). The name hides there (styles.css), and the row goes with it (below)
  const away = () => { const c = doc?.body?.classList; return !!c && (!c.contains('in-home') || c.contains('panel-open') || c.contains('gated')); };
  function show() {
    row.hidden = false;
    mark.setAttribute('aria-expanded', 'true');
  }
  function close({ focus = false } = {}) {
    model?.wrap?.glass?.close();
    effort?.wrap?.glass?.close();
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
    // (the first time, the models can take a moment to come, a y3kode just woken say, and the home can go meanwhile:
    // the row and its list then opened over the view that came instead)
    if (!on || away()) return;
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
  row.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !listState() && !effort?.wrap?.glass?.state?.()) { e.preventDefault(); close({ focus: true }); } });
  row.addEventListener('focusout', (e) => { if (e.relatedTarget && !withRow(e.relatedTarget)) close(); });
  // …and so does the home going away some other way: a reply that moves to a room or the world, a key, a sheet
  // opened by code. The row only fades there (styles.css hides it where the name hides: off the home, under a panel,
  // at the door), and an open list, which sits over everything (glass-select.js), stayed up over the new view while
  // the name still said it was open. Every such state is a class on the body (away, above).
  if (typeof win?.MutationObserver === 'function' && doc?.body) {
    new win.MutationObserver(() => { if (away()) close(); }).observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  }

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
