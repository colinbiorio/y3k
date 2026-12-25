// One transcript item → one element. The view keeps the element per item and
// calls this again only when that item changed — and for the one that changes
// many times a second, a reply being written, updateItem() patches the element
// it already has instead of making a new one (see assistant() below).
//
// Every card that asks the person something shows WHAT would happen first — the
// diff, the command and the folder it runs in, the URL — and the buttons after.

import { h, icon, add, swap } from '../dom.js';
import { markdown, mdStream, codeBlock, copyText } from './markdown.js';
import { renderDiff, diffStat } from './diff.js';
import { langOf, highlight } from './highlight.js';
import { fmtTokens } from './context-panel.js';
import { usdText, resetText } from './meters.js';
import { LOGIN } from '../sign-in.js';
import { askedHost, hostTail } from '../state.js';

// How Claude Code ends a turn the plan's limit refused ("You've hit your usage limit · resets 4pm", "Claude AI usage
// limit reached", a 429): y3k-code/keep.mjs LIMIT_TEXT, which reads it the same way, narrowed to what a turn says.
const LIMIT_SAID = /usage limit|rate[_ -]?limit|hit your (?:[\w.-]+ ){0,2}limit|limit reached|\b429\b/i;

const KIND_ICON = { bash: 'terminal', edit: 'edit', write: 'file', read: 'read', search: 'search', web: 'web', mcp: 'plug', task: 'agent', todo: 'todo', plan: 'plan', question: 'question', other: 'dot' };
const STATUS = { running: 'running', waiting: 'waiting on you', ok: '', error: 'error', denied: 'denied', stopped: 'stopped' };

const secs = (ms) => (ms == null ? '' : ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(ms < 10000 ? 1 : 0)}s`);
const lines = (t) => (t ? t.split('\n').length : 0);

// A TASK OF THE CODER'S (a subagent, or a command left running in the
// background), named and measured the way Claude Code does under each one.
// Its name: the subagent's type (general-purpose, Explore…), or "shell".
export function taskName(a) {
  if (!a) return 'agent';
  if (a.kind === 'shell' || a.agentType === 'local_bash') return 'shell';
  return a.agentType && !/^local_/.test(a.agentType) ? a.agentType : a.kind === 'task' ? 'task' : 'agent';
}
// WHEN: every message and action carries its time (Colin, 2026-11-17: "add timestamps to each action/message in kode").
// Today: "11:14 pm"; another day: "Nov 16, 11:14 pm". Held over it: the whole date and time, to the second.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function whenOf(at, now = Date.now()) {
  const d = new Date(at), n = new Date(now), h12 = d.getHours() % 12 || 12;
  const clock = `${h12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'am' : 'pm'}`;
  const today = d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
  return today ? clock : `${MONTHS[d.getMonth()]} ${d.getDate()}${d.getFullYear() === n.getFullYear() ? '' : ` ${d.getFullYear()}`}, ${clock}`;
}
const hasAt = (it) => !!it && Number.isFinite(it.at) && it.at > 0;
const wholeWhen = (at) => new Date(at).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'medium' });
export const stamp = (it, cls = 'it-at') => (hasAt(it)
  ? h('time.' + cls, { datetime: new Date(it.at).toISOString(), title: wholeWhen(it.at) }, whenOf(it.at))
  : null);

// How long: whole seconds while it runs (a clock that ticks), tenths once done.
const taskTime = (ms, running) => {
  const t = Math.max(0, ms) / 1000;
  if (t < 60) return running ? `${Math.floor(t)}s` : `${t.toFixed(1)}s`;
  const m = Math.floor(t / 60), sec = Math.floor(t % 60);
  return m < 60 ? `${m}m ${String(sec).padStart(2, '0')}s` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
};
// How far it has come: "4 tool uses · 14.1k tokens · 10.5s". While it runs,
// the time counts on from when it started.
export function taskStats(a, now = Date.now()) {
  if (!a) return '';
  const parts = [];
  if (a.tools != null && taskName(a) !== 'shell') parts.push(`${a.tools} tool use${a.tools === 1 ? '' : 's'}`);
  if (a.tokens != null) parts.push(`${fmtTokens(a.tokens)} tokens`);
  const running = a.status === 'running';
  const ms = running ? (a.at ? now - a.at : a.ms) : (a.ms ?? (a.end && a.at ? a.end - a.at : null));
  if (ms != null) parts.push(taskTime(ms, running));
  return parts.join(' · ');
}

// Collapsible block: a head that toggles a body. It follows its default (which
// can change as a tool runs and finishes) until the person opens or closes it;
// from then on their choice is kept on the item.
//
// `body` may be a function: then the body is built the first time the fold
// opens, not before. Most folds are never opened — a Read card holds up to
// 64 KB of coloured file (10-25k nodes) behind a closed head — and a session
// with dozens of them was hundreds of thousands of nodes nobody looked at.
function fold(it, key, head, body, openByDefault) {
  const openKey = 'open_' + key;
  const open = it[openKey] ?? !!openByDefault;
  const wrap = h('div.fold' + (open ? '.open' : ''));
  const btn = h('button.fold-head', { type: 'button', 'aria-expanded': String(open) }, head, icon('chevron', 'fold-chev'));
  const bodyEl = h('div.fold-body');
  let built = false;
  const build = () => { if (!built) { built = true; add(bodyEl, [typeof body === 'function' ? body() : body]); } };
  if (open) build();
  btn.addEventListener('click', () => {
    it[openKey] = !wrap.classList.contains('open');
    if (it[openKey]) build();
    wrap.classList.toggle('open', it[openKey]);
    btn.setAttribute('aria-expanded', String(it[openKey]));
  });
  wrap.append(btn, bodyEl);
  return wrap;
}

// Where the n-th line ends (or the end of the text).
function afterLine(text, n) {
  let i = -1;
  for (let k = 0; k < n; k++) { i = text.indexOf('\n', i + 1); if (i < 0) return text.length; }
  return i;
}

// A long output is clipped to its first ~14 lines (.tl-out.long, 15.5em) until
// "show all", so only the first 24 are coloured — the clip plus a margin; the
// rest waits as one plain text node (still there to select and find) and is
// coloured, whole, the first time it is asked for. A 64 KB Read was 10-25k
// nodes built for a box that shows fourteen lines.
const SHOWN_LINES = 24;
function outputBlock(out, lang) {
  if (!out?.text) return null;
  const text = out.text.replace(/\n+$/, '');
  const n = lines(text);
  const long = n > 14;
  const code = h('code.cm');
  if (long && lang) { const at = afterLine(text, SHOWN_LINES); add(code, [highlight(text.slice(0, at), lang), text.slice(at)]); }
  else add(code, [lang ? highlight(text, lang) : text]);
  const pre = h('pre.tl-out' + (long ? '.long' : ''), code);
  const box = h('div.tl-outwrap', pre);
  if (long) {
    let whole = !lang;
    const more = h('button.tl-more', { type: 'button' }, `show all ${n} lines`);
    more.addEventListener('click', () => {
      if (!whole) { whole = true; swap(code, highlight(text, lang)); }
      pre.classList.toggle('long');
      more.textContent = pre.classList.contains('long') ? `show all ${n} lines` : 'show less';
    });
    box.appendChild(more);
  }
  if (out.truncated) box.appendChild(h('div.tl-trunc.muted', `output cut at 64 KB of ${Math.round(out.bytes / 1024)} KB`));
  return box;
}

// How a tool stands: running (an amber ring that turns, and how long it has been running, counting on: the view's clock
// rewrites it each second), done (a still green dot and how long it took), stopped (a grey square), an error (red).
export const runningFor = (it, now = Date.now()) => (Number.isFinite(it?.at) ? taskTime(now - it.at, true) : '');
function statusDot(it) {
  const st = it.status || 'running';
  const said = st === 'running' ? runningFor(it) : st === 'ok' ? (it.ms != null ? secs(it.ms) : '') : STATUS[st];
  return h('span.tl-status.st-' + st, { title: STATUS[st] || (st === 'ok' ? 'done' : st) }, h('i'), h('span.tl-st-t', said));
}

function toolBody(it) {
  const inp = it.input || {};
  switch (it.tkind) {
    case 'bash': return [
      h('div.tl-cmd', h('span.tl-prompt', '$'), h('code.cm', String(inp.command || '')),
        h('button.md-copy', { type: 'button', title: 'Copy command', onclick: (e) => copyText(String(inp.command || ''), e.currentTarget) }, 'copy')),
      outputBlock(it.output),
      it.exitCode != null && it.exitCode !== 0 ? h('div.tl-exit', `exit ${it.exitCode}`) : null,
    ];
    case 'edit': case 'write': {
      const diffs = it.diff || it.preview?.diff;
      if (diffs?.length) return diffs.map((d) => renderDiff(d, { header: diffs.length > 1 }));
      if (it.status === 'error' || it.status === 'denied') return outputBlock(it.output);
      return h('div.muted.tl-note', it.preview?.edits ? `${it.preview.edits} edits` : '');
    }
    case 'read': return outputBlock(it.output, langOf(inp.file_path || inp.path || ''));
    case 'todo': return todoList((inp.todos || []).map((x) => ({ text: x.content, status: x.status })));
    case 'task': return null; // children render below
    default: {
      const args = Object.keys(inp).length ? codeBlock(JSON.stringify(inp, null, 2), 'json', { copy: false }) : null;
      return [args, outputBlock(it.output)];
    }
  }
}

function toolSummary(it, now) {
  const o = it.output?.text || '';
  const away = it.background && it.status === 'running' ? 'in the background' : '';
  if (it.tkind === 'task') return [away, taskStats(it.agent, now)].filter(Boolean).join(' · ');
  if (away) return away;
  switch (it.tkind) {
    case 'read': return it.status === 'ok' ? `${lines(o.replace(/\n$/, ''))} lines` : '';
    case 'search': return it.status === 'ok' ? (o.trim() ? `${lines(o.trim())} results` : 'nothing found') : '';
    case 'edit': case 'write': { const d = (it.diff || it.preview?.diff || [])[0]; return d ? diffStat(d) : ''; }
    case 'web': return it.status === 'ok' ? `${Math.round(o.length / 1024) || '<1'} KB` : '';
    case 'todo': { const t = it.input?.todos || []; return `${t.filter((x) => x.status === 'completed').length} of ${t.length} done`; }
    default: return '';
  }
}

export function todoList(items) {
  return h('ul.todos', items.map((t) => h('li.todo.td-' + (t.status || 'pending'),
    h('span.td-box', t.status === 'completed' ? icon('check') : t.status === 'in_progress' ? h('i.td-spin') : null),
    h('span.td-text', t.status === 'in_progress' && t.activeForm ? t.activeForm : t.text))));
}

// The coder moving the orb (its `orb` tool, y3k-code/orb.mjs) — every client
// names it its own way (mcp__y3k__orb, y3k_orb, "orb (y3k MCP Server)").
export const isOrbCall = (it) => it?.kind === 'tool' && typeof it.input?.kommand === 'string'
  && (/(^|_)y3k(__|_)orb$/i.test(String(it.name || '')) || (/\by3k\b/i.test(String(it.title || it.name || '')) && /\borb\b/i.test(String(it.title || it.name || ''))));

// Not a tool card: a line in the orb's own colours — what it asked for, and,
// when the orb would not, why.
function orbCard(it) {
  const st = it.status || 'running';
  const out = String(it.output?.text || '');
  // a body it made of its own is a list of parts: its beginning here, the whole under the pointer
  const k = it.input.kommand.trim(), short = k.length > 90 ? k.slice(0, 88).trimEnd() + '…' : k;
  return h('div.it.tl.orbcall.st-' + st,
    h('span.or-dot'),
    h('span.orb-what', st === 'running' ? 'moving the orb' : st === 'ok' ? 'moved the orb' : 'the orb did not move'),
    h('code.orb-k', short === k ? null : { title: k }, short),
    st === 'error' && out ? h('span.orb-why.muted', out.replace(/^The orb did not move:\s*/, '')) : null);
}

// A picture the coder showed (its `show` tool, y3k-code/show.mjs, y3kode 0.3.64). The engine keeps a copy of the
// file and answers the call with the name it keeps it by, `[picture <name> <wide>x<tall>]`: the view asks the engine
// for it by that name (ctx.picture) and it is drawn here, where it was shown, over the line the coder wrote for it.
// Not a tool card: until now a picture was a path, and the person could not see what was made.
export const isShowCall = (it) => it?.kind === 'tool' && typeof it.input?.path === 'string'
  && (/(^|_)y3k(__|_)show$/i.test(String(it.name || '')) || (/\by3k\b/i.test(String(it.title || it.name || '')) && /\bshow\b/i.test(String(it.title || it.name || ''))));
export function shownPicture(it) {
  const m = /\[picture ([a-f0-9]{16})(?: (\d{1,6})x(\d{1,6}))?\]/.exec(String(it?.output?.text || ''));
  return m ? { id: m[1], w: Number(m[2]) || 0, h: Number(m[3]) || 0 } : null;
}
function showCard(it, ctx) {
  const st = it.status || 'running';
  const out = String(it.output?.text || '');
  const pic = st === 'ok' ? shownPicture(it) : null;
  const name = String(it.input.path).split(/[\\/]/).pop().slice(0, 80) || 'a picture';
  const cap = String(it.input.caption || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!pic) {
    const going = st === 'running' || st === 'waiting';
    return h('div.it.tl.orbcall.showcall.st-' + st,
      h('span.or-dot'),
      h('span.orb-what', going ? 'showing a picture' : 'the picture was not shown'),
      h('code.orb-k', { title: it.input.path }, name),
      !going && out ? h('span.orb-why.muted', out.replace(/^Not shown:\s*/, '').replace(/\s*\[picture [^\]]*\]\s*$/, '')) : null);
  }
  const img = h('img.pic-img', { alt: cap || name });
  if (pic.w && pic.h) { img.setAttribute('width', String(pic.w)); img.setAttribute('height', String(pic.h)); }
  const frame = h('button.pic-frame', { type: 'button', 'aria-label': cap ? `Open the picture: ${cap}` : 'Open the picture' }, img);
  frame.disabled = true;
  const why = h('span.pic-why.muted', 'fetching the picture…');
  const fig = h('figure.it.picture', { title: it.input.path }, frame,
    h('figcaption.pic-cap', cap ? h('span.pic-said', cap) : null, h('span.pic-name.muted', name), why));
  const got = (r) => {
    if (r?.url) { img.src = r.url; frame.disabled = false; why.remove(); } else why.textContent = r?.why || 'the picture could not be fetched';
  };
  frame.addEventListener('click', () => { if (!frame.disabled) ctx.openPicture?.({ url: img.src, caption: cap || name }); });
  pictureFor(ctx, fig, pic.id, got);
  return fig;
}
// A picture is asked of the engine when its place comes near what is seen (ctx.whenNear, code-view.js), not when it
// is drawn: a conversation is drawn whole when it is opened, and may hold many pictures, megabytes each. One this
// page already holds is drawn at once. (A page with neither, a test's, asks at once.)
function pictureFor(ctx, el, id, got) {
  const held = ctx.pictureHeld?.(id);
  if (held) { got(held); return; }
  const ask = () => {
    const now = ctx.picture ? ctx.picture(id) : { why: 'this page cannot fetch a picture' };
    if (typeof now?.then === 'function') now.then(got, () => got(null)); else got(now);
  };
  if (ctx.whenNear) ctx.whenNear(el, ask); else ask();
}

// THE PERSON'S OWN PICTURES, IN THEIR OWN WORDS (y3kode 0.3.65). The engine keeps the first few pictures a message
// carried, as it keeps the ones the coder shows, and names them in the message's own event (`pics`, state.js): each
// is drawn here, small, and a press opens it large. Until now they were a count ("2 images"), and not even that once
// the conversation was opened again. Those past what the engine keeps of one message are counted under them ("and 3
// more images"), and one that is no longer kept is said there in words. Each place is sized from what the engine
// read of its picture, before the picture comes, so nothing jumps.
const PIC_LOST = { gone: 'no longer kept on this computer', 'other-account': 'kept for another account on this site' };
export function picPlace(p, alone) {
  const most = alone ? { w: 320, h: 220 } : { w: 150, h: 96 };
  if (!(p?.w > 0 && p?.h > 0)) return { width: `${alone ? 160 : 96}px`, aspectRatio: '1' };
  const r = Math.min(3, Math.max(0.5, p.w / p.h));              // (a very long or a very tall one shows its middle)
  const w = Math.max(48, Math.min(most.w, most.h * r, p.w));    // (never drawn larger than it is, nor too small to press)
  return { width: `${Math.round(w)}px`, aspectRatio: String(Math.round(r * 1000) / 1000) };
}
function userPictures(ctx, el, row, lost, pics) {
  const why = new Map();   // why one is not drawn → how many
  pics.forEach((p, i) => {
    const img = h('img.pic-img', { alt: pics.length === 1 ? 'The picture in this message' : `Picture ${i + 1} of ${pics.length} in this message` });
    const frame = h('button.pic-frame.us-pic', { type: 'button', 'aria-label': 'Open the picture', style: picPlace(p, pics.length === 1) }, img);
    frame.disabled = true;
    frame.addEventListener('click', () => { if (!frame.disabled) ctx.openPicture?.({ url: img.src, caption: '' }); });
    row.append(frame);
    pictureFor(ctx, el, p.id, (r) => {
      if (r?.url) { img.src = r.url; frame.disabled = false; return; }
      frame.remove();
      if (!row.firstChild) row.remove();
      const said = PIC_LOST[r?.code] || 'could not be fetched';
      why.set(said, (why.get(said) || 0) + 1);
      lost.textContent = [...why].map(([w, n]) => `${n} picture${n === 1 ? '' : 's'} ${w}`).join(' · ');
      lost.hidden = false;
    });
  });
}
function userItem(it, ctx) {
  const pics = Array.isArray(it.pics) ? it.pics : [];
  const more = (it.images || 0) - pics.length;
  const row = pics.length ? h('div.us-pics') : null;
  const lost = row ? h('div.us-img.us-lost.muted', { hidden: true }) : null;
  const el = h('div.it.us' + (it.auto ? '.auto' : '') + (it.queued ? '.queued' : ''),
    it.auto ? h('div.us-note', it.auto === 'wake' ? 'went on by itself, after the limit' : 'keep going, on its own') : it.withNote ? h('div.us-note', 'with a note from ' + (ctx.companionName || 'your companion')) : null,
    it.queued ? h('div.us-note.us-queued', 'follows up: it goes when this turn ends') : null,
    h('div.us-text', it.text), row,
    !row ? (it.images ? h('div.us-img.muted', `${it.images} image${it.images === 1 ? '' : 's'}`) : null)
      : more > 0 ? h('div.us-img.muted', `and ${more} more image${more === 1 ? '' : 's'}`) : null,
    lost, backButton(ctx, it), stamp(it, 'us-at'));
  if (row) userPictures(ctx, el, row, lost, pics);
  return el;
}

function toolCard(it, ctx) {
  if (isOrbCall(it)) return orbCard(it);
  if (isShowCall(it)) return showCard(it, ctx);
  // An edit opens once it has happened (while it waits, its permission card
  // shows the change); a command opens while it runs or when it fails.
  const done = it.status === 'ok' || it.status === 'error';
  const openDefault = ((it.tkind === 'edit' || it.tkind === 'write') && (done || it.status === 'running'))
    || it.tkind === 'task' || (it.tkind === 'bash' && it.status !== 'ok' && it.status !== 'waiting') || it.status === 'error';
  // (the time is held on the whole head too: in a narrow card it gives its room to the title, styles.css .tl-at)
  const head = h('span.tl-head', hasAt(it) ? { title: wholeWhen(it.at) } : null,
    icon(KIND_ICON[it.tkind] || 'dot', 'tl-ic k-' + it.tkind),
    h('span.tl-name', it.tkind === 'mcp' ? it.name.replace(/^mcp__/, '').replace(/__/, ' · ') : it.name),
    h('span.tl-title', it.title && it.title !== it.name ? it.title : ''),
    h('span.tl-sum', toolSummary(it)),
    stamp(it, 'tl-at'),
    statusDot(it));
  // built when the card first opens (see fold)
  const body = () => {
    const parts = [toolBody(it)];
    if (it.tkind === 'task') {
      // A subagent's own items. ctx.renderChild hands back the element the view
      // already has for a child when it has one, so rebuilding this card's head
      // moves its children across rather than drawing them all again.
      const kids = h('div.tl-children');
      for (const c of it.children || []) kids.appendChild(ctx.renderChild(c));
      const a = it.agent;
      parts.push(h('div.ag-head', h('span.ag-chip', taskName(a)), h('span.ag-desc', it.input?.description || ''), a?.text ? h('span.ag-prog.muted', a.text) : null));
      parts.push(kids);
      if (it.status === 'ok' && it.output?.text) parts.push(fold(it, 'res', h('span.muted', 'what it reported'), () => h('div.ag-res', markdown(it.output.text)), false));
    }
    return parts;
  };
  return h('div.it.tl.tk-' + it.tkind + '.st-' + (it.status || 'running'), fold(it, 'body', head, body, openDefault));
}

// Where a Task card keeps its subagent's items — for the view to add a new one
// to, without drawing the card again. Null while the card is folded shut and
// has never been opened (then the child is drawn when it is).
export function childrenOf(el) {
  return el?.querySelector(':scope > .fold > .fold-body > .tl-children') || null;
}

// A subagent's latest progress line, written into its card where it stands.
// It used to show only because the whole card was redrawn on every change
// inside it; now that nothing redraws the card, the line is set on its own.
// And its numbers in the card's head (sum: what toolSummary would say now),
// which shows whether the card is open or not.
export function agentLine(el, text, sum) {
  if (sum != null) {
    const s = el?.querySelector(':scope > .fold > .fold-head .tl-sum');
    if (s && s.textContent !== sum) s.textContent = sum;
  }
  if (text === null) return;   // the numbers only (the strip's clock)
  const head = el?.querySelector(':scope > .fold > .fold-body > .ag-head');
  if (!head) return;
  let p = head.querySelector('.ag-prog');
  if (!text) { p?.remove(); return; }
  if (!p) { p = h('span.ag-prog.muted'); head.appendChild(p); }
  if (p.textContent !== text) p.textContent = text;
}
// what a task card's head says, for agentLine
export const taskSummary = (it, now) => toolSummary(it, now);

// --- the cards that ask ----------------------------------------------------------
function riskLabel(r) { return r === 'exec' ? 'runs a command' : r === 'write' ? 'changes files' : r === 'network' ? 'uses the network' : r === 'mcp' ? 'uses a connector' : 'reads'; }

function permissionCard(it, ctx) {
  const p = it.preview || {};
  // a host a command asks to reach (y3kode 0.3.31): a yes lasts the conversation, so the card says so (state.js askedHost)
  const host = askedHost(it);
  const verb = host ? `reach ${hostTail(host)}` : it.door === 'push' ? 'push to GitHub' : it.tkind === 'bash' ? 'run a command' : it.tkind === 'edit' ? `edit ${short(p.path || it.input?.file_path)}` : it.tkind === 'write' ? `${p.diff?.[0]?.created ? 'create' : 'write'} ${short(p.path || it.input?.file_path)}`
    : it.tkind === 'web' ? 'use the web' : it.tkind === 'mcp' ? `use ${it.tool.replace(/^mcp__/, '').replace(/__/, ' · ')}` : `use ${it.tool}`;
  if (it.resolved) {
    const said = it.resolved === 'allow' ? (it.lasts === 'session' && it.scope === 'session' ? 'Allowed for this conversation' : it.scope && it.scope !== 'once' ? 'Allowed, and remembered' : 'Allowed') : it.resolved === 'deny' ? 'Declined' : 'No longer waiting';
    return h('div.it.pm.done.pm-' + it.resolved, icon(it.resolved === 'allow' ? 'check' : 'close'), h('span', `${said}: ${verb}`));
  }
  // what would happen, first
  const what = [];
  if (p.diff?.length) for (const d of p.diff) what.push(renderDiff(d, { header: true }));
  else if (it.tkind === 'edit' || it.tkind === 'write') what.push(h('div.pm-warn', 'The change could not be previewed — the file may have moved since. Look before allowing.'), codeBlock(JSON.stringify(it.input, null, 2), 'json', { copy: false }));
  if (it.tkind === 'bash') {
    what.push(h('div.tl-cmd.pm-cmd', h('span.tl-prompt', '$'), h('code.cm', String(p.command || it.input?.command || ''))));
    what.push(h('div.pm-where.muted', `in ${p.cwd || ''}${p.background ? ' · keeps running in the background' : ''}`));
  }
  if (host) what.push(h('div.pm-url', host));
  else if (it.tkind === 'web') what.push(h('div.pm-url', p.url || p.query || ''));
  if (!what.length) what.push(codeBlock(JSON.stringify(it.input || {}, null, 2), 'json', { copy: false }));

  const note = h('input.pm-note', { type: 'text', placeholder: 'tell it why, or what to do instead (optional)', maxlength: 4000 });
  // (the plain yes is sent as it always is; where a yes lasts the conversation, the button says that it does)
  // (a push to GitHub is allowed by a click on this button only, so Enter is not offered: code-view.js)
  const allow = it.door === 'push' ? h('button.btn.btn-allow', { type: 'button' }, 'Allow')
    : h('button.btn.btn-allow', { type: 'button', title: 'Enter' }, it.lasts === 'session' ? 'Allow for this conversation' : 'Allow', h('kbd', '⏎'));
  allow.addEventListener('click', () => ctx.answerPermission(it, 'allow', 'once'));
  const deny = h('button.btn.btn-deny', { type: 'button', title: 'Esc' }, 'Decline', h('kbd', 'esc'));
  deny.addEventListener('click', () => ctx.answerPermission(it, 'deny', 'once', note.value.trim()));
  note.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ctx.answerPermission(it, 'deny', 'once', note.value.trim()); } });
  const always = (it.suggestions || []).map((sg) => {
    const b = h('button.btn.btn-always', { type: 'button' }, sg.label);
    b.addEventListener('click', () => ctx.answerPermission(it, 'allow', sg.scope || 'always'));
    return b;
  });
  return h('div.it.pm.risk-' + (it.risk || 'read'),
    h('div.pm-head', h('span.pm-pulse'), h('span.pm-q', `${ctx.agentName} wants to ${verb}`), h('span.pm-risk', riskLabel(it.risk))),
    // where it goes and what goes up, in the door's own words, before anything else
    it.door === 'push' ? h('div.pm-title', String(it.title || '')) : null,
    it.reason ? h('div.pm-reason.muted', String(it.reason)) : null,
    h('div.pm-what', what),
    h('div.pm-acts', allow, always, deny, note));
}

function questionCard(it, ctx) {
  if (it.resolved) {
    return h('div.it.qs.done', icon('question'), h('div', Object.entries(it.answers || {}).map(([q, a]) => h('div', h('span.muted', q + ' '), h('b', a)))));
  }
  const picked = new Map(); // question → Set(labels)
  const others = new Map();
  const blocks = (it.questions || []).map((q) => {
    picked.set(q.question, new Set());
    const opts = h('div.qs-opts');
    for (const o of q.options || []) {
      const b = h('button.qs-opt', { type: 'button', 'aria-pressed': 'false' }, h('b', o.label), o.description ? h('span', o.description) : null);
      b.addEventListener('click', () => {
        const set = picked.get(q.question);
        if (!q.multiSelect) { set.clear(); for (const x of opts.children) x.setAttribute('aria-pressed', 'false'); }
        if (set.has(o.label)) set.delete(o.label); else set.add(o.label);
        b.setAttribute('aria-pressed', String(set.has(o.label)));
      });
      opts.appendChild(b);
    }
    const other = h('input.qs-other', { type: 'text', placeholder: 'something else…', maxlength: 2000 });
    others.set(q.question, other);
    return h('div.qs-q', q.header ? h('span.qs-tag', q.header) : null, h('div.qs-text', q.question), opts, other);
  });
  const send = h('button.btn.btn-allow', { type: 'button' }, 'Answer');
  send.addEventListener('click', () => {
    const answers = {};
    for (const q of it.questions || []) {
      const extra = others.get(q.question).value.trim();
      const vals = [...picked.get(q.question), ...(extra ? [extra] : [])];
      if (vals.length) answers[q.question] = vals.join(', ');
    }
    if (Object.keys(answers).length) ctx.answerQuestion(it, answers);
  });
  return h('div.it.qs', h('div.pm-head', h('span.pm-pulse'), h('span.pm-q', `${ctx.agentName} has a question`)), blocks, h('div.pm-acts', send));
}

function planCard(it, ctx) {
  if (it.resolved) return h('div.it.pl.done', fold(it, 'plan', h('span', icon('plan'), it.resolved === 'allow' ? ' Plan approved' : ' Plan sent back'), () => h('div.pl-body', markdown(it.plan)), false));
  const body = h('div.pl-body', markdown(it.plan));
  const note = h('input.pm-note', { type: 'text', placeholder: 'what to change in the plan (optional)', maxlength: 4000 });
  const go = h('button.btn.btn-allow', { type: 'button' }, 'Approve plan', h('kbd', '⏎'));
  go.addEventListener('click', () => ctx.answerPermission(it, 'allow', 'once'));
  const back = h('button.btn.btn-deny', { type: 'button' }, 'Keep planning');
  back.addEventListener('click', () => ctx.answerPermission(it, 'deny', 'once', note.value.trim()));
  return h('div.it.pl', h('div.pm-head', h('span.pm-pulse'), h('span.pm-q', `${ctx.agentName} has a plan`)), body, h('div.pm-acts', go, back, note));
}

// --- everything else ---------------------------------------------------------------
// Going back to just before a message of the person's (Claude Code's rewind):
// on each one the coder's conversation has a place for.
function backButton(ctx, it) {
  if (!ctx.canGoBack?.(it)) return null;
  const b = h('button.us-back', { type: 'button', title: 'Go back to before this message', 'aria-label': 'Go back to before this message' }, icon('back'));
  b.addEventListener('click', () => ctx.goBack(it));
  return b;
}

// "Pass to": words from one side put in the other's composer, never sent alone.
function passButton(ctx, target, label, text) {
  if (!ctx.canPass || !text) return null;
  const b = h('button.pass', { type: 'button', title: `Copy into your message to ${label}` }, `pass to ${label}`);
  b.addEventListener('click', () => ctx.passTo(target, text));
  return b;
}

// A reply, and the one item patched in place. It used to be drawn anew for every
// few words that arrived; each new element replayed the rise-in animation, so a
// streaming answer sat at a third of its opacity, a few pixels low, flickering,
// and snapped into place only when the stream paused. Now the element, and
// every block in it, lives as long as the reply: a thinking block's text node
// grows, a text block is an mdStream (only its unfinished tail is redrawn).
const VIEWS = new WeakMap(); // element → { blocks: Map(i → view), pass }

function assistant(it, ctx) {
  const el = h('div.it.as');
  VIEWS.set(el, { blocks: new Map(), pass: null });
  // its time, after its words (the blocks go in before it, in order: patchAssistant)
  const at = stamp(it, 'as-at');
  if (at) el.appendChild(at);
  patchAssistant(it, el, ctx);
  return el;
}

function thinkingView(b) {
  if (!b.text) return { kind: 'thinking', empty: true, el: h('div.th-live', h('span.th-shimmer', 'thinking…')) };
  const v = { kind: 'thinking', empty: false, head: h('span.th-head'), text: null };
  v.el = fold(b, 'th', v.head, () => { v.text = document.createTextNode(b.text); return h('div.th-body', v.text); }, false);
  return v;
}

function patchAssistant(it, el, ctx) {
  const V = VIEWS.get(el);
  el.classList.toggle('live', !it.done);
  let prev = null;
  const seen = new Set();
  for (const b of it.blocks) {
    let v = V.blocks.get(b.i);
    if (b.kind === 'thinking') {
      // (a reply that is over is not thinking, whatever its block says)
      if (!b.text && (b.done || it.done)) continue;
      if (!v || v.kind !== 'thinking' || (v.empty && b.text)) { v?.el.remove(); v = thinkingView(b); }
      if (!v.empty) {
        const said = b.done || it.done ? 'thought' : 'thinking…';
        if (v.head.textContent !== said) v.head.textContent = said;
        if (v.text && v.text.data !== b.text) v.text.data = b.text;
      }
    } else {
      if (!b.text) continue;
      if (!v || v.kind !== 'text') { v?.el.remove(); const md = mdStream(); v = { kind: 'text', md, el: md.el }; }
      // Orion's version once the translator has said it (voice.js); until then,
      // and whenever it could not, the coder's own words.
      v.md.update(b.voice || b.text, b.done || it.done);
      v.el.classList.toggle('voiced', !!b.voice);
    }
    V.blocks.set(b.i, v);
    seen.add(b.i);
    // keep the blocks in order, moving nothing that is already in place
    const want = prev ? prev.nextSibling : el.firstChild;
    if (v.el !== want) el.insertBefore(v.el, want);
    prev = v.el;
  }
  for (const [i, v] of V.blocks) if (!seen.has(i)) { v.el.remove(); V.blocks.delete(i); }
  // a reply that says nothing (thinking kept to itself, before a tool) is not drawn: it stood as an empty bubble with a
  // time in it, one between every two tools
  el.hidden = !V.blocks.size;
  if (it.done && it.parentUid == null && !V.pass) {
    const said = it.blocks.filter((b) => b.kind === 'text').map((b) => b.text).join('\n\n').trim();
    const p = passButton(ctx, 'orion', ctx.companionName, said);
    if (p) { V.pass = h('div.pass-row', p); el.appendChild(V.pass); }
  }
}

const short = (p) => String(p || '').split(/[\\/]/).slice(-2).join('/');

// WHAT A TURN AMOUNTED TO (state.js turnSummary, 2026-10-08), on a hairline
// under it, as Claude Code's own terminal says when a turn lands:
//   Worked 1m 42s · 3 files +120 −14 · 18.4k tokens · $0.31 covered
// A part is there only where the tool reported it; nothing is estimated. The
// files open the folder's changes. The cost says who pays, as the toolbar's
// chip does (meters.js billingOf): a Claude plan covers it, or a key is billed.
export function workedFor(ms) {
  if (ms < 100) return '<0.1s';
  if (ms < 1000) return `${(ms / 1000).toFixed(1)}s`;
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m${s % 60 ? ` ${s % 60}s` : ''}`;
  return `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`;
}

const COST_SAYS = {
  covered: 'Not charged. This is what the turn would cost at API prices; your Claude plan covers it.',
  billed: 'Charged to the API key the coding tool is using, at API prices.',
};
function turnSum(it, ctx) {
  const parts = [];
  if (it.ms != null) parts.push('Worked ' + workedFor(it.ms));
  const files = it.files || [];
  if (files.length) {
    let added = 0, removed = 0;
    for (const f of files) { added += f.added; removed += f.removed; }
    const kids = [`${files.length} file${files.length === 1 ? '' : 's'}`, added ? [' ', h('span.df-plus', `+${added}`)] : null, removed ? [' ', h('span.df-minus', `−${removed}`)] : null];
    const list = files.map((f) => `${short(f.path)} +${f.added} −${f.removed}`).join('\n');
    if (ctx.openChanges) {
      const b = h('button.cv-turnfiles', { type: 'button', title: `${list}\nOpens the changes in this folder` }, kids);
      b.addEventListener('click', () => ctx.openChanges());
      parts.push(b);
    } else parts.push(h('span', { title: list }, kids));
  }
  if (it.tokens) parts.push(h('span', { title: `${(it.tin || 0).toLocaleString()} in, ${(it.tout || 0).toLocaleString()} out, as the coding tool reported them` }, `${fmtTokens(it.tokens)} tokens`));
  // WHAT IT READ AGAIN (2026-12-10). Every step of a turn reads the whole
  // conversation again, from the cache; the tool counts that apart from the
  // tokens above, and in a long conversation it is most of the cost (measured
  // 9 Dec: three quarters). Said beside the tokens so the weight is seen.
  if (it.reread) parts.push(h('span.cv-reread', { title: `${it.reread.toLocaleString()} tokens of the conversation read again from the cache this turn${it.cwrite ? `, and ${it.cwrite.toLocaleString()} newly written to it` : ''}, as the coding tool reported them. Every step reads the whole conversation again, so a long one costs most here. A smaller room, under the context ring, keeps it down.` }, `${fmtTokens(it.reread)} re-read`));
  // how fast it wrote (state.js turnRate): marked ~ when the tool gave only the
  // turn's whole length, tools included, which undercounts the model
  if (it.tps) parts.push(h('span', { title: it.tpsRough ? 'Output tokens over the whole turn, tools included: the model itself wrote faster.' : 'Output tokens over the time the model spent writing, as the coding tool timed it.' }, `${it.tpsRough ? '~' : ''}${Math.round(it.tps)} tok/s`));
  // a turn whose running total did not move (a local /cost, say) cost nothing,
  // and '<$0.01 covered' would claim a charge, so it says no price at all
  if (it.cost != null && it.cost > 0) {
    const who = ctx.billing;
    parts.push(h('span', { title: COST_SAYS[who] || 'What the coding tool reported this turn cost.' }, usdText(it.cost) + (who === 'covered' || who === 'billed' ? ' ' + who : '')));
  }
  const line = h('span.cv-turnsumtext');
  parts.forEach((p, i) => add(line, [i ? ' · ' : null, p]));
  return h('div.it.sys.cv-turnsum', h('i'), line, h('i'));
}

// The element for an item that changed, given the one on screen: the same
// element, patched, where that is possible (a reply); otherwise a new one for
// the view to put in its place.
export function updateItem(it, el, ctx) {
  if (it.kind === 'assistant' && VIEWS.has(el)) { patchAssistant(it, el, ctx); return el; }
  return renderItem(it, ctx);
}

export function renderItem(it, ctx) {
  switch (it.kind) {
    case 'user': return userItem(it, ctx);
    case 'assistant': return assistant(it, ctx);
    case 'orion': return h('div.it.or.or-' + it.who,
      h('div.or-who', h('span.or-dot'), it.who === 'you' ? `you → ${it.name || ctx.companionName}` : (it.name || ctx.companionName), h('span.muted', ' · the coder does not see this')),
      h('div.or-text', it.text),
      it.who === 'orion' ? h('div.pass-row', passButton(ctx, 'coder', ctx.agentName, it.text)) : null);
    case 'tool': return toolCard(it, ctx);
    case 'permission': return permissionCard(it, ctx);
    case 'question': return questionCard(it, ctx);
    case 'plan': return planCard(it, ctx);
    case 'compact': return h('div.it.sys', icon('compact'), `The conversation was compacted${it.preTokens ? ` (from ${Math.round(it.preTokens / 1000)}k tokens)` : ''}.`);
    case 'turn-sum': return turnSum(it, ctx);
    // a task sent to the background finished: said where the conversation is,
    // as Claude Code says it (the coder is told too, and answers below)
    case 'task-done': {
      const t = it.task || {};
      const st = t.status === 'completed' ? 'ok' : /^(killed|stopped|cancelled)$/.test(String(t.status)) ? 'stopped' : 'error';
      const stats = taskStats(t);
      return h('div.it.sys.cv-taskdone.st-' + st, h('i.cv-taskmark'),
        h('span', `${it.description || taskName(t)} ${st === 'ok' ? 'finished' : st === 'stopped' ? 'was stopped' : 'failed'}`),
        h('span.ag-chip', taskName(t)), stats ? h('span.muted', stats) : null, stamp(it, 'sys-at'));
    }
    case 'turn-end':
      if (it.auth) return h('div.it.sys.st-error', 'Not sent — Claude Code needs you to sign in again (see above).');
      // the plan's limit: said once, plainly, in the line above it (case 'limit'); not again in Claude Code's raw words
      if (it.status === 'error' && LIMIT_SAID.test(String(it.error || ''))) return h('div.it.sys.st-stopped', `Not sent: ${/hit your (fable|opus|sonnet|haiku) limit/i.test(it.error) ? 'this model' : 'your plan'}'s limit is reached (see above).`, stamp(it, 'sys-at'));
      return h('div.it.sys.' + (it.status === 'interrupted' ? 'st-stopped' : 'st-error'), it.status === 'interrupted' ? 'Stopped.' : `Something went wrong${it.error ? ': ' + it.error : ''}.`, stamp(it, 'sys-at'));
    // the room's own lines (state.js local.note, local.shell)
    case 'note':
      return h('div.it.sys.cv-localnote', it.title ? h('b.cv-notetitle', it.title) : null, markdown(it.text || ''), stamp(it, 'sys-at'));
    case 'shell': {
      const running = it.status === 'running';
      const send = h('button.cv-link', { type: 'button', title: 'put this line and its output in the composer' }, 'to the coder');
      send.addEventListener('click', () => { if (typeof CustomEvent === 'function') send.dispatchEvent(new CustomEvent('y3k:shell-to-coder', { bubbles: true, detail: it })); });
      return h('div.it.sys.cv-shell' + (running ? '.running' : it.error || it.code ? '.st-error' : ''),
        h('div.cv-shellcmd', h('span.cv-shelldollar', '$ '), it.command, stamp(it, 'sys-at')),
        it.output ? h('pre.cv-shellout', it.output) : running ? h('div.th-live', h('span.th-shimmer', 'running… (if this computer asks, say yes there)')) : null,
        it.error ? h('div.cv-shellerr', it.error) : null,
        running ? null : h('div.cv-shellfoot',
          h('span.muted', [it.code === 0 ? 'done' : it.code == null ? '' : `exit ${it.code}`, it.ms ? `${(it.ms / 1000).toFixed(1)}s` : '', it.truncated ? 'cut at 64KB' : ''].filter(Boolean).join(' · ')),
          send));
    }
    // REFUSED BY THE PLAN'S LIMIT (slice 4; Colin, 29 Nov 2026: "you can't reset your limit in y3k"). Nobody can reset
    // it, from here or anywhere: the line says when it is back, and where usage credits, which carry work past it, are
    // his to turn on and cap. A link to his own page; nothing here buys or spends.
    case 'limit': {
      const named = (w) => w.label || (w.kind === 'five_hour' ? '5-hour' : w.kind === 'seven_day' ? 'weekly' : String(w.kind || '').replace(/^seven_day_/, '').replace(/_/g, ' '));
      const full = (it.windows || []).filter((w) => w.utilization >= 0.95 && w.resetsAt);
      const ws = full.length ? full : (it.windows || []).filter((w) => w.resetsAt).slice(0, 1);
      const when = ws.map((w) => `the ${named(w)} limit is back ${/^\d/.test(resetText(w.resetsAt)) ? 'at ' : ''}${resetText(w.resetsAt)}`).join('; ');
      // one model's own weekly window, the plan's own two still open: it is that model's, and the next one down answers
      const own = full.length && full.every((w) => w.label) ? [...new Set(full.map((w) => w.label))].join(' and ') : null;
      const off = it.credits?.required || it.credits?.on === false;
      return h('div.it.sys.lv-warn.cv-limitline', h('b', own ? `${own}'s own limit is reached` : 'Your plan\'s limit is reached'), h('span', when ? `: ${when}${/\.$/.test(when) ? ' ' : '. '}` : '. '),
        h('span', 'Nobody can reset it early, from here or anywhere. '),
        h('span', off ? 'Usage credits carry work past it; they are off now, and yours to turn on and cap at ' : 'Usage credits carry work past it, and are yours to manage at '),
        h('a.cv-usagelink', { href: 'https://claude.ai/settings/usage', target: '_blank', rel: 'noopener noreferrer' }, 'claude.ai/settings/usage'),
        h('span', '. y3k never buys anything.'), stamp(it, 'sys-at'));
    }
    case 'notice':
      // signed out: the fix, as steps, with the two things to type set apart
      if (it.code === 'signed-out') {
        return h('div.it.sys.lv-error.cv-signedout',
          h('b', 'Claude Code is signed out on this computer.'),
          h('span', ' Its sign-in expired, so your message never reached Claude. To fix it: open Terminal, type '), h('code', LOGIN.claude),
          h('span', ' and press Return, then approve the page that opens in your browser. Then send your message again here.'));
      }
      // the line between a conversation and the one it continues
      if (it.code === 'prior') return h('div.it.sys.cv-priorline', h('i'), h('span', it.text), h('i'));
      // (a long one runs to several lines: the pill's round ends cut its first and last letters, 25 Dec 2026)
      return h('div.it.sys.lv-' + (it.level || 'info') + (String(it.text || '').length > 90 ? '.cv-longnote' : ''), it.text);
    default: return h('div.it.sys', it.kind);
  }
}
