// THE CHECKLIST'S CHANGES, the same on both sides (y3klay, 23 Dec 2026): the site
// makes them (checklist.mjs) and kode's drawer shows them before the site has
// answered (code/checklist.js). Pure: a list and one change in, a new list out.
//
// Two lists: the open ones in the order they should be done, and the past ones
// as they ended. A number never changes, so both can name an item ("#12"). What
// one of them lets go of stays in the past, with who let it go, and can be put
// back. Only the person erases, and only from the past.

export const OPEN_MAX = 100, PAST_MAX = 500, TEXT_MAX = 300;
export const blank = () => ({ next: 1, v: 0, open: [], past: [] });
export const oneLine = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const long = (s) => [...s].length > TEXT_MAX;

// ONE CHANGE to a list, by `who` ('you', the person; 'ai', the presence). It
// answers a new list and the item it touched, or why nothing was changed:
//   empty · long · full · none (no such item here) · nowhere (no such place)
//   · yours (only the person may) · what (no such change)
export function change(list, op, who, now = Date.now()) {
  const l = { next: list.next, v: list.v, open: list.open.map((x) => ({ ...x })), past: list.past.map((x) => ({ ...x })) };
  const no = (why) => ({ ok: false, why });
  const n = Number(op?.n), open = l.open.find((x) => x.n === n), past = l.past.find((x) => x.n === n);
  const done = (item) => { l.v++; return { ok: true, list: l, item: { ...item } }; };
  // a place: 'top', 'end', or before an open one's number
  const put = (item, at) => {
    const i = at === 'top' ? 0 : at == null || at === 'end' ? l.open.length : l.open.findIndex((x) => x.n === Number(at));
    if (i < 0) return false;
    l.open.splice(i, 0, item);
    return true;
  };
  const end = (extra) => {
    l.open = l.open.filter((x) => x !== open);
    const item = { ...open, ...extra, who };
    l.past.push(item);
    // the oldest makes room, the presence's own first: what the person wrote stays the longest
    if (l.past.length > PAST_MAX) l.past.splice(Math.max(0, l.past.findIndex((x) => x.by !== 'you')), 1);
    return done(item);
  };
  switch (op?.do) {
    case 'add': {
      const text = oneLine(op.text);
      if (!text) return no('empty');
      if (long(text)) return no('long');
      if (l.open.length >= OPEN_MAX) return no('full');
      const item = { n: l.next, text, by: who, t: now };
      if (!put(item, op.at)) return no('nowhere');
      l.next++;
      return done(item);
    }
    case 'edit': {
      const text = oneLine(op.text);
      if (!open) return no('none');
      if (!text) return no('empty');
      if (long(text)) return no('long');
      // The person's words are kept when the presence rewrites them; and words
      // the person writes over the presence's are the person's from then on.
      if (who === 'ai' && open.by === 'you' && open.was === undefined && text !== open.text) open.was = open.text;
      if (who === 'you') { delete open.was; if (text !== open.text) open.by = 'you'; }
      open.text = text;
      return done(open);
    }
    case 'move': {
      if (!open) return no('none');
      if (Number(op.at) === n) return done(open);
      l.open = l.open.filter((x) => x !== open);
      return put(open, op.at) ? done(open) : no('nowhere');
    }
    case 'done': return open ? end({ done: now }) : no('none');
    case 'remove': return open ? end({ gone: now }) : no('none');
    case 'undo': {
      if (!past) return no('none');
      if (l.open.length >= OPEN_MAX) return no('full');
      l.past = l.past.filter((x) => x !== past);
      const { done: d, gone: g, who: w, ...item } = past;
      l.open.unshift(item);
      return done(item);
    }
    case 'forget': {
      if (who !== 'you') return no('yours');
      if (!past) return no('none');
      l.past = l.past.filter((x) => x !== past);
      return done(past);
    }
    default: return no('what');
  }
}

// The open ones as the presence reads them, "(theirs)" for what the person
// wrote. Too many to say whole, each is cut and none is left out: one is read
// whole by its number (itemText).
export function listText(list, max = 3400) {
  const rows = (list?.open || []).map((x) => [`#${x.n} `, x.text, x.by === 'you' ? ' (theirs)' : '']);
  const whole = rows.map((r) => r.join('')).join('\n');
  if (whole.length <= max) return whole;
  const each = Math.floor(max / rows.length) - 1;
  return rows.map(([head, text, tail]) => {
    const room = Math.max(4, each - head.length - tail.length);
    return head + (text.length > room ? text.slice(0, room - 1).trimEnd() + '…' : text) + tail;
  }).join('\n');
}
// One item whole, open or past ('' when there is none of that number).
export function itemText(list, n) {
  const open = list?.open.find((x) => x.n === n), x = open || list?.past.find((y) => y.n === n);
  if (!x) return '';
  return `#${x.n} ${x.text}${x.by === 'you' ? ' (theirs)' : ''}${x.was ? ` (they wrote: ${x.was})` : ''}${open ? '' : `, ${x.gone ? 'let go' : 'done'} by ${x.who === 'ai' ? 'you' : 'them'}`}`;
}
