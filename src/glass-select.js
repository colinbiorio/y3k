// ============================================================================
// glass-select.js — y3k'S DROPDOWN. Every <select> on the site was the
// browser's own: a grey system list dropped over frosted glass and liquid
// metal. This wears a select in the room's glass instead — a button showing
// the choice, and a list of the options under it, each with a line of
// description where there is one, a filter when there are many, and, where
// asked for, a way to type a choice the list does not have.
//
// THE SELECT STAYS THE SOURCE OF TRUTH. It is kept (hidden) in the page; the
// list writes its value and fires its 'change', and whatever already read or
// set it — Settings, y3kode's toolbar — goes on working unchanged. Setting its
// value from code, or replacing its options, redraws the button.
//
//   glassSelect(select, {
//     describe: (option) => string,        a line under each option (default: data-desc)
//     other: { label, placeholder, pick(text) }   "Another model…", typed
//     brief: { more, keep(option) }        a short list first (below)
//   }) -> the wrapper element, in the select's place
//
// A SHORT LIST FIRST (Colin, 29 Nov 2026: "the first click on the model
// dropdown should only list the top model tiers -- a second click or 'more
// models' option lists a longer, scrollable list of all offered models"). With
// `brief`, the first open shows only the options `keep` says (and the one
// chosen, wherever it is), then a last row, `more`. That row, or a second
// click on the button, opens the whole list: every option under its
// <optgroup>'s name (a group to a screen reader), scrollable, with the filter
// when there are many and the typed choice last. A third click closes it, as
// Escape does at any time.
// ============================================================================

const FILTER_FROM = 9;   // options before the list grows a filter
let made = 0;            // each dropdown's ids are its own

export function glassSelect(sel, { describe = null, other = null, brief = null } = {}) {
  if (!sel || sel.__glass) return sel?.__glass || null;
  const doc = sel.ownerDocument || document;
  const uid = 'gs' + (++made);
  // What the control is called: the select's own aria-label, or the words
  // beside it in a Settings row (<span>Frame rate</span><select>).
  const label = sel.getAttribute('aria-label') || sel.closest?.('.row')?.querySelector(':scope > span')?.textContent.trim() || '';
  const wrap = doc.createElement('span');
  wrap.className = 'gs';
  // A select-only combobox, as the native select was: focus stays on it while
  // the list is open, and aria-activedescendant says which row is lit, so a
  // screen reader hears each row the arrows reach.
  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.className = 'gs-btn';
  btn.setAttribute('role', 'combobox');
  btn.setAttribute('aria-haspopup', 'listbox');
  btn.setAttribute('aria-expanded', 'false');
  if (sel.title) btn.title = sel.title;
  const text = doc.createElement('span');
  text.className = 'gs-text';
  const chev = doc.createElement('span');
  chev.className = 'gs-chev';
  chev.setAttribute('aria-hidden', 'true');
  chev.textContent = '⌄';
  btn.append(text, chev);
  if (sel.parentNode) sel.parentNode.replaceChild(wrap, sel);
  sel.classList.add('gs-native');
  sel.tabIndex = -1;
  sel.setAttribute('aria-hidden', 'true');
  wrap.append(sel, btn);
  sel.__glass = wrap;

  const desc = (o) => (describe ? describe(o) : o.dataset?.desc) || '';
  // its options, read live each time (a select whose list is replaced is still this one), those in an <optgroup> too
  const kids = (n) => [...(n.children || n.childNodes || [])];
  const optionsOf = () => (sel.options ? [...sel.options] : kids(sel).flatMap((n) => (n.tagName === 'OPTGROUP' ? kids(n) : [n])).filter((n) => n.tagName === 'OPTION'));
  const groupOf = (o) => (o.parentNode?.tagName === 'OPTGROUP' ? o.parentNode.getAttribute('label') || '' : '');
  const current = () => { const os = optionsOf(); return os.find((o) => o.selected) || os.find((o) => o.value === sel.value) || os[0] || null; };
  // A CHOICE KEPT THAT THE LIST DOES NOT OFFER: a hidden option, chosen, named as one the list does offer (the orb
  // screen's effort, src/room-choice.js: a level kept for another model, said as the one this model thinks at). The
  // button says its name, and the list lights the option offered under that name, which a pick then chooses (its
  // value is another, so the pick tells 'change'). → that option, or null
  const standIn = () => { const c = current(); return c?.hidden ? optionsOf().find((o) => !o.hidden && o.textContent === c.textContent) || null : null; };
  function refresh() {
    const o = current();
    const t = o ? o.textContent : '';
    if (text.textContent !== t) text.textContent = t;
    // The name carries the choice as well as the label: "Model, <the one
    // chosen>" is heard on arrival, and a voice-control user can say the words
    // they see.
    const name = label && t ? label + ', ' + t : label || t;
    if (!name) btn.removeAttribute('aria-label');
    else if (btn.getAttribute('aria-label') !== name) btn.setAttribute('aria-label', name);
    btn.disabled = !!sel.disabled;
  }
  refresh();
  // value set from code redraws the button (no 'change' fires for that)
  const proto = typeof HTMLSelectElement === 'function' ? Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value') : null;
  if (proto?.set) {
    Object.defineProperty(sel, 'value', { configurable: true, get() { return proto.get.call(this); }, set(v) { proto.set.call(this, v); refresh(); } });
  }
  sel.addEventListener('change', refresh);
  if (typeof MutationObserver === 'function') {
    new MutationObserver(refresh).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'selected'] });
  }

  let pop = null, filterEl = null, active = -1, rows = [], typing = false, short = false;
  function close({ focus = false } = {}) {
    if (!pop) return;
    pop.remove(); pop = null; filterEl = null; rows = []; active = -1; typing = false; short = false;
    wrap.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    btn.removeAttribute('aria-controls');
    btn.removeAttribute('aria-activedescendant');
    doc.removeEventListener('pointerdown', outside, true);
    window.removeEventListener('resize', place);
    if (focus) btn.focus();
  }
  function outside(e) { if (pop && !pop.contains(e.target) && !wrap.contains(e.target)) close(); }
  function pick(value) {
    if (sel.value !== value) {
      sel.value = value;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    close({ focus: true });
  }
  function place() {
    if (!pop) return;
    const r = btn.getBoundingClientRect();
    const w = Math.max(r.width, 230);
    pop.style.minWidth = w + 'px';
    // by the width it is drawn at (its lines can make it wider than its least), so a narrow screen keeps it whole. Its
    // layout width, not its box on screen: it enters scaled to 0.985 (cx-in), and measured mid-entrance it came out
    // 1.5% narrow and ended 4 px inside the margin (seen at a phone's size, 1 Dec 2026)
    const across = () => pop.offsetWidth || pop.getBoundingClientRect?.().width || 0;
    const drawn = Math.max(w, across());
    const left = Math.max(8, Math.min(r.left, window.innerWidth - drawn - 8));
    pop.style.left = left + 'px';
    // and once more where it now stands: a list measured squeezed can widen once placed
    if (left + across() > window.innerWidth - 8) pop.style.left = Math.max(8, window.innerWidth - across() - 8) + 'px';
    const below = window.innerHeight - r.bottom - 12;
    // the whole of a long list keeps to a reading height, and scrolls
    const cap = brief && !short ? Math.max(160, Math.min(560, window.innerHeight * 0.7)) : Infinity;
    if (below < 220 && r.top > below) { pop.style.top = ''; pop.style.bottom = (window.innerHeight - r.top + 6) + 'px'; pop.style.maxHeight = Math.min(cap, Math.max(160, r.top - 18)) + 'px'; }
    else { pop.style.bottom = ''; pop.style.top = (r.bottom + 6) + 'px'; pop.style.maxHeight = Math.min(cap, Math.max(160, below)) + 'px'; }
  }
  function highlight(i) {
    active = Math.max(0, Math.min(rows.length - 1, i));
    rows.forEach((r, k) => r.classList.toggle('active', k === active));
    rows[active]?.scrollIntoView?.({ block: 'nearest' });
    // told to whichever control has focus: the filter when there is one
    const owner = filterEl || btn;
    if (rows[active]) owner.setAttribute('aria-activedescendant', rows[active].getAttribute('id'));
    else owner.removeAttribute('aria-activedescendant');
  }
  function build(filter = '') {
    const list = pop.querySelector('.gs-list');
    list.textContent = '';
    rows = [];
    const f = filter.trim().toLowerCase();
    // the whole list goes under its groups' names; the short one is the rows alone
    let group = null, named = null;
    const stand = standIn();
    for (const o of optionsOf()) {
      if (o.hidden) continue;
      const chosen = !!o.selected || o === stand;
      if (short && !chosen && !brief.keep(o)) continue;
      const d = desc(o);
      if (f && !(o.textContent.toLowerCase().includes(f) || d.toLowerCase().includes(f) || o.value.toLowerCase().includes(f))) continue;
      const g = short ? '' : groupOf(o);
      if (g !== named) {
        named = g;
        group = null;
        if (g) {
          group = doc.createElement('div');
          group.className = 'gs-group';
          group.setAttribute('role', 'group');
          group.setAttribute('aria-label', g);
          const head = doc.createElement('div');
          head.className = 'gs-ghead';
          head.setAttribute('aria-hidden', 'true');
          head.textContent = g;
          group.append(head);
          list.append(group);
        }
      }
      const row = doc.createElement('div');
      row.className = 'gs-opt' + (chosen ? ' on' : '') + (o.disabled ? ' off' : '');
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', String(chosen));
      if (o.disabled) row.setAttribute('aria-disabled', 'true');
      const t = doc.createElement('span');
      t.className = 'gs-label';
      t.textContent = o.textContent;
      row.append(t);
      if (d) { const ds = doc.createElement('span'); ds.className = 'gs-desc'; ds.textContent = d; row.append(ds); }
      if (!o.disabled) {
        row.setAttribute('id', uid + '-' + rows.length);
        row.addEventListener('click', () => pick(o.value));
        row.addEventListener('pointermove', () => highlight(rows.indexOf(row)));
        rows.push(row);
      }
      (group || list).append(row);
    }
    if (short) {
      // the last row of the short list opens the whole one
      const row = doc.createElement('div');
      row.className = 'gs-opt gs-more';
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', 'false');
      row.setAttribute('id', uid + '-' + rows.length);
      row.textContent = brief.more || 'More…';
      row.addEventListener('click', () => expand());
      row.addEventListener('pointermove', () => highlight(rows.indexOf(row)));
      rows.push(row);
      list.append(row);
    } else if (other) {
      const row = doc.createElement('div');
      row.className = 'gs-opt gs-other';
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', 'false');
      row.setAttribute('id', uid + '-' + rows.length);
      row.textContent = other.label || 'Another…';
      row.addEventListener('click', () => askOther());
      row.addEventListener('pointermove', () => highlight(rows.indexOf(row)));
      rows.push(row);
      list.append(row);
    }
    if (!rows.length) { const none = doc.createElement('div'); none.className = 'gs-none'; none.textContent = 'Nothing matches'; list.append(none); }
    const on = rows.findIndex((r) => r.classList.contains('on'));
    highlight(on >= 0 ? on : 0);
  }
  // "Another model…": the row becomes a field; Enter takes what was typed
  function askOther() {
    const row = rows[rows.length - 1];
    if (!row || typing) return;
    typing = true;
    row.textContent = '';
    const input = doc.createElement('input');
    input.className = 'gs-input';
    input.placeholder = other.placeholder || '';
    input.setAttribute('aria-label', other.label || 'Another');
    input.spellcheck = false;
    input.autocomplete = 'off';
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); const v = input.value.trim(); if (v) { close({ focus: true }); other.pick(v); } }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close({ focus: true }); }
    });
    row.append(input);
    input.focus();
  }
  // `whole`: the whole list, even where there is a short one
  function open(whole = false) {
    if (pop || sel.disabled) return;
    short = !!brief && !whole;
    pop = doc.createElement('div');
    pop.className = 'gs-pop' + (brief ? (short ? ' gs-short' : ' gs-whole') : '');
    // The list is the listbox, not the pop around it: a filter field is no
    // option, and does not belong inside one.
    const list = doc.createElement('div');
    list.className = 'gs-list';
    list.setAttribute('role', 'listbox');
    list.setAttribute('id', uid + '-list');
    if (label) list.setAttribute('aria-label', label);
    btn.setAttribute('aria-controls', uid + '-list');
    const many = !short && optionsOf().length >= FILTER_FROM;
    if (many) {
      const f = doc.createElement('input');
      f.className = 'gs-filter';
      f.placeholder = 'Filter…';
      f.spellcheck = false;
      f.autocomplete = 'off';
      f.setAttribute('role', 'combobox');
      f.setAttribute('aria-autocomplete', 'list');
      f.setAttribute('aria-expanded', 'true');
      f.setAttribute('aria-controls', uid + '-list');
      f.setAttribute('aria-label', label ? label + ' filter' : 'Filter');
      f.addEventListener('input', () => build(f.value));
      // Its keys reach the pop's listener as they bubble; listening here as
      // well ran every arrow twice, and the highlight skipped a row.
      pop.append(f);
      filterEl = f;
    }
    pop.append(list);
    pop.addEventListener('keydown', keys);
    doc.body.append(pop);
    wrap.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    build();
    place();
    (filterEl || btn).focus();
    doc.addEventListener('pointerdown', outside, true);
    window.addEventListener('resize', place);
  }
  // the short list grows into the whole one, in its place: the lit row is the one chosen
  function expand() {
    if (!pop || !short) return;
    close();
    open(true);
  }
  function keys(e) {
    if (!pop) return;
    // Tab leaves from the button, wherever in the list focus was, so it goes
    // on to the next control rather than from a field that is about to vanish.
    if (e.key === 'Tab') { close({ focus: true }); return; }
    if (typing) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); highlight(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(active - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); rows[active]?.click(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close({ focus: true }); }
  }
  // a second click on a short list opens the whole one; any other closes it
  btn.addEventListener('click', () => (!pop ? open() : short ? expand() : close()));
  btn.addEventListener('keydown', (e) => {
    if (pop) { keys(e); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); }
  });
  // THE LIST, FROM OUTSIDE IT (the orb screen's chooser, src/room-choice.js: a press on the name above it opens this
  // list, a second press the whole of it, and the list closes with the row it sits in). What a click on the button
  // does, said directly: open(true) is the whole list, from the short one too; state() is 'short', 'whole' or ''.
  wrap.glass = {
    open(whole = false) { if (!pop) open(whole); else if (whole && short) expand(); },
    close: (o) => close(o),
    state: () => (pop ? (short ? 'short' : 'whole') : ''),
  };
  return wrap;
}

// Every <select> under `root` that is not yet glass. Settings calls this once
// it has built its panes.
export function glassSelectAll(root, opts) {
  for (const sel of root.querySelectorAll('select')) if (!sel.__glass) glassSelect(sel, opts);
}
