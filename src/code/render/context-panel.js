// ============================================================================
// THE CONTEXT PANEL — what is in the coder's head, and how much of the plan is
// left, in one look. Opens from the context ring on y3kode's toolbar. It is
// Claude Code's own context-window popover, in y3k's glass:
//
//   Context window                       671.8k / 1M (67%)   ⌄
//   ███████████████████████▌▌▏░░░░░░░░░░
//   290k until auto-compact                     [Compact session]
//   ──────────────────────────────────────────────────────────
//   Plan usage limits · Max
//   5-hour limit            Resets in 2 hr 19 min          13%
//   Weekly · all models     Resets in 17 hr 29 min         93%
//   [See detailed breakdown]
//
// and, opened, every part of the context with its share: messages, tools,
// MCP, the system prompt, skills, the auto-compact buffer, free space, and what
// is deferred (loaded only when asked for). The numbers are Claude Code's own
// (get_context_usage, get_usage) — nothing here is estimated.
// ============================================================================

import { h } from '../dom.js';

// Each part of the context, a colour of y3k's palettes (body.js SCHEMES):
// aurora for the conversation, ember for tools, verdant for MCP, amber for
// the prompt, silver for the rest.
const PART_COLOR = [
  [/^messages$/i, '#6c8cff'],
  [/^system tools$/i, '#ff6a4a'],
  [/^mcp tools$/i, '#3fc27a'],
  [/^system prompt$/i, '#e9a23b'],
  [/^skills$/i, '#b5b9c4'],
  [/^mcp server instructions$/i, '#8f94a0'],
  [/memory/i, '#c58cff'],
  [/agent/i, '#ff7ab8'],
  [/autocompact/i, '#4b4f59'],
];
const colorOf = (part) => {
  if (part.kind === 'free') return 'transparent';
  if (part.kind === 'deferred') return '#3a3d46';
  for (const [re, c] of PART_COLOR) if (re.test(part.name)) return c;
  return '#9aa0ab';
};

// 671.8k · 1M · 4k · 950
export function fmtTokens(n) {
  if (n == null || !Number.isFinite(n)) return '—';
  if (n >= 1e6) return `${+(n / 1e6).toFixed(n % 1e6 ? 1 : 0)}M`;
  if (n >= 1000) return `${+(n / 1000).toFixed(1)}k`;
  return String(Math.round(n));
}
const pct = (n, of) => (of ? `${(100 * n / of).toFixed(1)}%` : '—');

// "Resets in 2 hr 19 min" — the way Claude's own panel says it
export function resetsIn(at, now = Date.now()) {
  if (!at) return '';
  if (at <= now) return 'Has reset';                      // a reading older than its window ("Resets in 1 min" it was not)
  const m = Math.max(1, Math.round((at - now) / 60000));
  if (m < 60) return `Resets in ${m} min`;
  const hrs = Math.floor(m / 60);
  if (hrs < 48) return `Resets in ${hrs} hr${m % 60 ? ` ${m % 60} min` : ''}`;
  return `Resets in ${Math.round(hrs / 24)} days`;
}

// `label`: the server's own name for a model's weekly window, where it gave one.
export function windowLabel(kind, label) {
  if (typeof label === 'string' && label) return 'Weekly · ' + label;
  if (kind === 'five_hour') return '5-hour limit';
  if (kind === 'seven_day') return 'Weekly · all models';
  const m = /^seven_day_([a-z0-9]+)$/.exec(String(kind));
  if (m) return 'Weekly · ' + m[1][0].toUpperCase() + m[1].slice(1);
  return String(kind).replace(/_/g, ' ');
}
const tone = (p) => (p >= 90 ? 'hot' : p >= 70 ? 'warm' : 'ok');

// ctx:    { used, limit, percent, breakdown: [{ name, tokens, kind }] } | null
// limits: { windows: [{ kind, utilization, resetsAt }] } | null
// plan:   'Max' | 'Pro' | null
// open:   whether the breakdown is showing
// busy:   a turn is running (no compacting mid-turn)
// room:   { window, own, choices } | null — how full a conversation gets before it makes room (y3kode 0.3.28)
// awake:  { on, held, why, plugged } | null — whether y3kode keeps this computer awake while there is work (y3kode 0.3.52)
const AWAKE_WHY = { turn: 'a turn is running', background: 'something is working in the background', keep: 'keep going is due to go on by itself',
  wake: 'a line is waiting for your plan\'s limit to reset', burn: 'burn is on' };
export function contextPanel({ ctx, limits, plan = null, open = false, busy = false, room = null, reread = null, helpers = null, awake = null, onToggle, onCompact, onRoom, onHelpers, onAwake, now = Date.now() } = {}) {
  const parts = Array.isArray(ctx?.breakdown) ? ctx.breakdown.filter((p) => p && typeof p.tokens === 'number') : [];
  const limit = ctx?.limit || null;
  const used = ctx?.used ?? null;
  const percent = ctx?.percent ?? (used != null && limit ? Math.round(100 * used / limit) : null);
  const free = parts.find((p) => p.kind === 'free');

  const head = h('button.cx-head', { type: 'button', 'aria-expanded': String(!!open) },
    h('span.cx-title', 'Context window'),
    h('span.cx-sum', used != null ? `${fmtTokens(used)} / ${fmtTokens(limit)}${percent != null ? ` (${percent}%)` : ''}` : 'after the first reply'),
    h('span.cx-chev' + (open ? '.open' : ''), '›'));
  head.addEventListener('click', () => onToggle?.());

  // the bar: what is loaded, in order, against the whole window
  const bar = h('div.cx-bar', { role: 'img', 'aria-label': percent != null ? `${percent}% of the context window used` : 'Context window' },
    ...(limit ? parts.filter((p) => p.kind !== 'free' && p.kind !== 'deferred' && p.tokens > 0)
      .map((p) => h('span.cx-seg', { title: `${p.name}: ${fmtTokens(p.tokens)}`, style: { width: `${Math.max(0.4, 100 * p.tokens / limit)}%`, background: colorOf(p) } })) : []));

  const rows = open && parts.length ? h('div.cx-parts',
    ...parts.map((p) => h('div.cx-part' + (p.kind === 'deferred' ? '.deferred' : ''),
      h('i.cx-swatch', { style: { background: p.kind === 'free' ? '#24262c' : colorOf(p) } }),
      h('span.cx-name', p.name),
      h('span.cx-tok', fmtTokens(p.tokens)),
      h('span.cx-pct', p.kind === 'deferred' ? '—' : pct(p.tokens, limit))))) : null;

  const compact = h('button.cx-btn', { type: 'button', disabled: busy || used == null, title: busy ? 'After this turn finishes' : 'Summarise the conversation so far, to free the window' }, 'Compact session');
  compact.addEventListener('click', () => onCompact?.());
  const foot = h('div.cx-foot',
    h('span.cx-muted', free ? `${fmtTokens(free.tokens)} until auto-compact` : ''),
    compact);

  // HOW FULL IT GETS BEFORE IT MAKES ROOM (y3kode 0.3.28). Every step of a turn re-reads the whole conversation, so its
  // size is what a turn costs; left alone, Claude Code waits until the model's whole window is nearly full. The person
  // chooses the room here; it holds for conversations started from then on. `room`: { window, own, choices } from the
  // engine (null from one that has no such setting, or for a coder that is not Claude Code: nothing is drawn).
  // What is in force is said where the buttons do not say it: a room set outside y3k (`own`, shown and left alone); one
  // chosen that is not among the buttons; and the room this conversation was really given, where that is another (it
  // began before the choice; a setting of Claude Code's own decides, whose settings outrank the engine's word: tried
  // with 2.1.332; or the model's window is smaller).
  // (its buttons are their own kind, never .cx-btn: the panel keeps the keyboard by what a control is, and a room
  // option taken for the Compact button put the keyboard there, one Enter from compacting. A reader, 9 Dec 2026.)
  const roomNotes = [];
  if (room?.own) roomNotes.push(`set outside y3k: ${Number.isFinite(Number(room.own)) ? fmtTokens(Number(room.own)) : room.own}`);
  else if (room?.window) {
    if (!(room.choices || []).includes(room.window)) roomNotes.push(`now ${fmtTokens(room.window)}`);
    if (used != null && limit && limit !== room.window) roomNotes.push(`this conversation: ${fmtTokens(limit)}`);
  }
  const roomRow = room && Array.isArray(room.choices) ? h('div.cx-room',
    h('div.cx-roomhead', h('span.cx-roomname', 'Makes room at'), roomNotes.length ? h('span.cx-muted', roomNotes.join(' · ')) : null),
    h('div.cx-roomopts', { role: 'group', 'aria-label': 'How full the conversation gets before it makes room' },
      ...[...room.choices, 0].map((n) => {
        const on = !room.own && (room.window | 0) === n;
        const b = h('button.cx-roomopt' + (on ? '.on' : ''), { type: 'button', 'aria-pressed': String(on), disabled: !!room.own,
          title: n ? `Make room when the conversation nears ${fmtTokens(n)} tokens` : 'Leave it to Claude Code: the model\'s whole window' }, n ? fmtTokens(n) : 'whole window');
        b.addEventListener('click', () => { if (!on) onRoom?.(n); });
        return b;
      })),
    // what this conversation has read again so far (state.js usage.reread): said here, beside the one choice that
    // keeps it down
    reread?.tokens > 0 ? h('div.cx-reread', `So far this conversation has re-read ${fmtTokens(reread.tokens)} tokens over ${reread.turns} ${reread.turns === 1 ? 'turn' : 'turns'}.`) : null,
    h('div.cx-muted.cx-roomnote', 'A smaller room stops to make room more often and forgets sooner; a larger one re-reads more at every step. Long, busy work spends least at 300k. It holds from the next time a conversation starts.')) : null;

  // STAYS AWAKE WHILE THERE IS WORK (y3kode 0.3.52). Colin, 24 Dec 2026: "i keep leaving my computer running and i come
  // back to see that the work has stopped": his Mac put itself to sleep ten minutes after he left it. The engine holds
  // it awake now, and this is its switch; under it, what holds at this moment, in plain words. Drawn as the room's row
  // is, with its kind of button (the panel gives the keyboard back to one by its word).
  const awakeSays = !awake ? '' : !awake.on ? 'Off: this computer goes to sleep when it is idle, and the work stops with it.'
    : !awake.held ? 'Nothing to stay awake for right now.'
    : awake.held === 'wait' && awake.plugged === false ? 'On battery it stays awake only while a turn is running. Plugged in, it stays awake for work that waits too.'
    : `Awake now: ${AWAKE_WHY[awake.why] || 'there is work'}.`;
  const awakeRow = awake ? h('div.cx-room.cx-awake',
    h('div.cx-roomhead', h('span.cx-roomname', 'Stays awake while there is work')),
    h('div.cx-roomopts', { role: 'group', 'aria-label': 'Whether y3kode keeps this computer awake while there is work' },
      ...[['on', true], ['off', false]].map(([word, v]) => {
        const sel = !!awake.on === v;
        const b = h('button.cx-roomopt' + (sel ? '.on' : ''), { type: 'button', 'aria-pressed': String(sel),
          title: v ? 'Keep this computer awake while a turn runs and, plugged in, while work waits to go on' : 'Let this computer go to sleep when it is idle, whatever is running' }, word);
        b.addEventListener('click', () => { if (!sel) onAwake?.(v); });
        return b;
      })),
    h('div.cx-muted.cx-roomnote', `${awakeSays} The screen still sleeps, and a closed lid still puts the computer to sleep.`)) : null;

  // LIGHTER HELPERS, BY CHOICE (2026-12-10). A helper the coder sends out (a subagent) that names no model runs on the
  // coder's own, the largest; measured over two weeks, helpers were about a fifth of all re-reading. The person may
  // choose a lighter one here, for conversations started from then on. Left alone, Claude Code decides, and keeps its
  // own moves of some built-in helpers to lighter models (a choice here turns those off: read from Claude Code
  // 2.1.332). A model a brief names itself still wins. `helpers`: { model, own, choices } (null: nothing drawn).
  // (its buttons are room options, .cx-roomopt: the panel keeps the keyboard on one by its words)
  const HELPER_NAMES = { sonnet: 'Sonnet', haiku: 'Haiku', opus: 'Opus', inherit: 'the coder\'s model' };
  const helpersRow = helpers && Array.isArray(helpers.choices) ? h('div.cx-room.cx-helpers',
    h('div.cx-roomhead', h('span.cx-roomname', 'Helpers run on'), helpers.own ? h('span.cx-muted', `set outside y3k: ${helpers.own}`) : null),
    h('div.cx-roomopts', { role: 'group', 'aria-label': 'The model helpers run on when they name none' },
      ...[null, ...helpers.choices].map((m) => {
        const on = !helpers.own && (helpers.model || null) === m;
        const b = h('button.cx-roomopt' + (on ? '.on' : ''), { type: 'button', 'aria-pressed': String(on), disabled: !!helpers.own,
          title: m ? `A helper that names no model runs on ${HELPER_NAMES[m] || m}` : 'Leave it to Claude Code, which moves some of its own helpers to lighter models by itself' },
        m ? (HELPER_NAMES[m] || m) : 'Claude Code decides');
        b.addEventListener('click', () => { if (!on) onHelpers?.(m); });
        return b;
      })),
    h('div.cx-muted.cx-roomnote', 'A lighter model for helpers spends your plan slower; a brief that names its own model keeps it. It holds from the next time a conversation starts.')) : null;

  // the plan
  const ws = (limits?.windows || []).filter((w) => w && w.utilization != null);
  const plansec = ws.length ? h('div.cx-plan',
    h('div.cx-planhead', 'Plan usage limits' + (plan ? ` · ${plan}` : '')),
    ...ws.map((w) => {
      const p = Math.round(Math.max(0, Math.min(1, w.utilization)) * 100);
      return h('div.cx-limit.' + tone(p),
        h('div.cx-limrow', h('span.cx-limname', windowLabel(w.kind, w.label)), h('span.cx-muted', resetsIn(w.resetsAt, now)), h('span.cx-limpct', `${p}%`)),
        h('div.cx-limbar', h('span', { style: { width: `${p}%` } })));
    })) : h('div.cx-plan', h('div.cx-planhead', 'Plan usage limits'), h('div.cx-muted', 'They show after the first reply.'));

  const more = h('button.cx-btn.cx-more', { type: 'button' }, open ? 'Hide breakdown' : 'See detailed breakdown');
  more.addEventListener('click', () => onToggle?.());

  return h('div.cx-panel', { role: 'dialog', 'aria-label': 'Context window and plan usage' },
    h('div.cx-ctx', head, bar, rows, foot, roomRow, helpersRow, awakeRow),
    h('div.cx-rule'),
    plansec,
    parts.length ? more : null);
}
