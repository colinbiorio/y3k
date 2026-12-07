// ============================================================================
// model-picker.js — THE MODEL PICKER, kode's and the orb screen's.
//
// Lifted whole from kode's toolbar (src/code/code-view.js modelSelect, #187) so
// the orb screen's dropdown is the same two clicks (src/room-choice.js; Colin,
// 6 Dec 2026: "add a model dropdown from the orb screen"). kode keeps exactly
// what it had (test/code-client.test.mjs holds it). What a pick does is each
// one's own (`choose`): kode asks first mid-conversation and tells the coder;
// the orb screen sets the room's model.
// ============================================================================

import { glassSelect } from './glass-select.js';
import { familiesFor, claudeVersion, modelVersion } from './models.js';

// WHICH OPTION IS THE SESSION'S MODEL. Exact first — with or without the
// context-window suffix Claude Code puts on an id ("claude-fable-5-1[1m]"),
// and against the id the tool says the option resolves to ("opus" →
// "claude-opus-5-5"). Only then by containment, and then the LONGEST id
// wins: it used to mark every option the model's id contained, so a
// fable-5-1 session also lit a fable-5 option and whichever came last in
// the list was the one drawn. Colin, 2026-10-06: "i kept trying to change
// to fable 5.1 but it would reset to fable 5". Nothing else is guessed.
// (exactOnly: the picker places what is left by its version instead.)
export function pickOption(opts, cur, exactOnly) {
  if (!cur) return null;
  const bare = (x) => String(x || '').replace(/\[[^\]]*\]$/, '');
  const exact = opts.find((o) => o.id === cur) || opts.find((o) => bare(o.id) === bare(cur)) || opts.find((o) => o.resolved && bare(o.resolved) === bare(cur));
  if (exact || exactOnly) return exact || null;
  const within = opts.filter((o) => o.id !== 'default' && (bare(cur).includes(bare(o.id)) || bare(o.id).includes(bare(cur))));
  within.sort((a, b) => b.id.length - a.id.length);
  return within[0] || null;
}

// THE PICKER: THE NEWEST OF EACH FAMILY FIRST, AND EVERY MODEL A CLICK AWAY.
// Colin, 29 Nov 2026: "when any model is selected, the first click on the
// model dropdown should only list the top model tiers -- a second click or
// 'more models' option lists a longer, scrollable list of all offered models
// from your provider -- so for claude, the most recent fable, opus, sonnet,
// and haiku model should be the first click -- second expand click goes to
// the longer list of models". Every model the tool offers (for Claude, with
// every one the site knows: kode's modelOptions) is placed by family
// (src/models.js familiesFor: Claude's own reading for Claude Code, a plain
// one for the others), each family newest first; nothing is hard-coded, so a
// model that ships tomorrow heads its family the day the catalogue has it. The
// first click shows each family's newest and the model the session is on,
// wherever it is; "More models", or a second click, shows all of them under
// their families' names, with the filter and "Another model…"
// (src/glass-select.js brief). What fits no family is kept, under "Other".
// (The families are the parked picker's of 13 Nov,
// claude/families-and-slider 9fb0110; its version slider was not what Colin
// asked for, and is not here.)
//   The picker keeps what the session is on in itself (cur) and redraws from
// that: kode's toolbar does not rebuild a slot that holds the focus, and the
// old one compared against the value it was first built with, so after one
// change made without leaving it, choosing the first model again did nothing.
//
//   sel       the <select>, made by its caller (its class, title and aria-label)
//   provider  'claude', or another tool kode drives
//   options   [{ id, label, description, resolved, efforts }]: what it offers
//   current   the model on now (none: 'default')
//   name      (id) => a name for a model the menu does not have
//   choose    async (model, { label, keep }) => true once it is on that model;
//             false puts the menu back. label: the new one's name; keep: the
//             one on now, by name (kode's "Keep …" button says it)
//   lead      { id, label, description } | null: a choice that is no model,
//             first on both lists (the orb screen's "Same as kode",
//             own-brain.js SAME_AS_KODE); kode has none
//   → { wrap (the glass dropdown, in the select's place), set (model), current () }
export const MORE_MODELS = 'More models';
export function modelPicker(sel, { provider, options, current, name = (id) => String(id || ''), choose, lead = null }) {
  const opts = options || [];
  const { families, rest } = familiesFor(provider, opts);
  let cur = current || 'default';
  const doc = sel.ownerDocument || globalThis.document;
  // where a model stands on the menu: { lead } on the lead · { f, stop } on a family's stop · { row } on a row of its own · {} nowhere
  const locate = (model) => {
    if (lead && model === lead.id) return { lead };
    const hit = pickOption(opts, model, true);
    if (hit) {
      for (const f of families) { const stop = f.stops.find((x) => x.ids.includes(hit.id)); if (stop) return { f, stop }; }
      return { row: hit };
    }
    // not offered by that name: by the version its id says ("claude-opus-5-5[1m]"); a family's bare name is its newest
    const v = provider === 'claude' ? claudeVersion(model) : null;
    const vv = v ? null : modelVersion(model);
    const f = families.find((x) => (v ? x.family === v.family : vv ? x.family === vv.key : provider === 'claude' && x.family === String(model).replace(/\[[^\]]*\]$/, '').toLowerCase()));
    if (!f) return {};
    if (!v && !vv) return { f, stop: f.stops[0] };
    const wide = /\[1m\]$/i.test(model);
    const same = f.stops.filter((x) => (v ? x.major === v.major && x.minor === v.minor : x.version.join('.') === vv.version.join('.')));
    const stop = same.find((x) => x.wide === wide) || same[0];
    return stop ? { f, stop } : {};
  };
  let at = {};
  // data-brief marks what the first click shows: each family's newest (and a model the menu does not have)
  const option = (value, label, desc, on, brief) => {
    const op = doc.createElement('option');
    op.value = value;
    op.textContent = label;
    if (desc) op.dataset.desc = desc;
    if (brief) op.dataset.brief = '1';
    if (on) op.selected = true;
    return op;
  };
  const draw = () => {
    at = locate(cur);
    sel.textContent = '';
    if (lead) sel.appendChild(option(lead.id, lead.label, lead.description, !!at.lead, true));
    if (!at.stop && !at.row && !at.lead) sel.appendChild(option(cur, name(cur), '', true, true));   // only one option is ever selected
    for (const f of families) {
      const g = doc.createElement('optgroup');
      g.setAttribute('label', f.label);
      f.stops.forEach((x, i) => g.appendChild(option(x.id, x.label, x.description, at.stop === x, i === 0)));
      sel.appendChild(g);
    }
    if (rest.length) {
      const g = doc.createElement('optgroup');
      g.setAttribute('label', families.length ? 'Other' : 'Models');
      for (const o of rest) g.appendChild(option(o.id, o.label, o.description, at.row === o, !families.length));
      sel.appendChild(g);
    }
    sel.value = at.lead ? at.lead.id : at.stop ? at.stop.id : at.row ? at.row.id : cur;
  };
  const back = () => draw();   // the menu says what it is on, again
  const set = async (model) => {
    if (!model) return;
    const to = locate(model);
    if (model === cur || (to.stop && to.stop === at.stop)) { back(); return; }   // already on it (a version's other name is the same stop)
    const label = to.lead?.label || to.stop?.label || opts.find((o) => o.id === model)?.label || name(model);
    const keep = at.lead?.label || at.stop?.label || at.row?.label || name(cur);
    if (!(await choose(model, { label, keep }))) { back(); return; }
    cur = model; draw();
  };
  sel.addEventListener('change', () => set(sel.value));
  draw();
  // the newest of each family first, and every model the tool offers a click away, each with its line; any other by name
  const wrap = glassSelect(sel, {
    brief: families.length ? { more: MORE_MODELS, keep: (o) => o.dataset?.brief === '1' } : null,
    other: { label: 'Another model…', placeholder: 'type a model name, then Return', pick: set },
  });
  return { wrap, set, current: () => cur };
}
