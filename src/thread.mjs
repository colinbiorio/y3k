// THE CONVERSATION IS STILL THERE. What the presence is sent of a conversation
// (brain.js: the last dozen lines) lived in the page alone, so a reload, a phone
// that let the tab go, or an update of the site ended it in the middle of a
// sentence: the person came back to someone who had forgotten them. The same
// few lines are kept in this browser now, and picked up when they come home.
//
// In this browser and nowhere else: the site is not asked to hold it. It is the
// account's, so it goes with a sign-out like the keys do (brain.js ACCOUNT_KEYS),
// and it is one conversation per presence. Pure but for the storage handed in.
export const THREAD_KEY = 'y3k.thread';
export const KEEP = 24;                          // twice what a turn is sent
export const LINE_MAX = 6000;
export const LASTS = 7 * 24 * 60 * 60 * 1000;    // after a week its own memory is what it has of it

// Only whole exchanges: a line that was never answered is not kept as if it had
// been (brain.js unanswered), so what is kept ends with the presence's words.
export function whole(list) {
  const l = list.slice(-KEEP);
  while (l.length && l.at(-1).role !== 'assistant') l.pop();
  while (l.length && l[0].role !== 'user') l.shift();
  return l;
}

// One line, as it was, with the marks that matter: when it was said, that it was
// said unasked, and that someone else's words were in it. The last is a guard
// (brain.js strangerInWindow): a reload must not wash it off.
function line(m, now) {
  if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string' || !m.content || !Number.isFinite(m.t) || m.t > now + 60000) return null;
  const cut = m.content.length > LINE_MAX;
  return { role: m.role, content: cut ? m.content.slice(0, LINE_MAX) + '…' : m.content, t: m.t,
    ...(typeof m.spoken === 'string' ? { spoken: m.spoken.slice(-LINE_MAX) } : {}), ...(m.stranger ? { stranger: true } : {}) };
}

export function keepThread(store, whose, list, now = Date.now()) {
  if (!whose) return;
  try {
    const l = whole(list).map((m) => line(m, now)).filter(Boolean);
    if (l.length) store.setItem(THREAD_KEY, JSON.stringify({ whose, l }));
  } catch { /* a private window, or no room: it lasts as long as the page, as before */ }
}

// What was kept for this one, or nothing: another's, an old one, or anything
// that is not what was written.
export function keptThread(store, whose, now = Date.now()) {
  try {
    const d = JSON.parse(store.getItem(THREAD_KEY));
    if (!whose || d?.whose !== whose || !Array.isArray(d.l)) return [];
    const l = whole(d.l.map((m) => line(m, now)).filter(Boolean));
    return l.length && now - l.at(-1).t < LASTS ? l : [];
  } catch { return []; }
}

export function dropThread(store) { try { store.removeItem(THREAD_KEY); } catch { /* nothing was kept */ } }
