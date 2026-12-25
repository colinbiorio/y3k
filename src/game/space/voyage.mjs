// voyage.mjs: WHAT A LONG WAY IS LIKE, as numbers and words. No page, no three (test/voyage.test.mjs).
//
// A journey is hours long, by the real clock, and goes on while its traveller is away (flight.mjs). Nothing is made up to fill it:
// what is told of is what a ship on that way at that minute truly comes to. All of it is known when it sets out, so whoever was
// away can be told afterwards what they passed, and when.
//
//  - still: going away at the speed of light, one goes along with the light that left with one: home stands as it was.
//  - path:  as far from the star as another world goes round it. That world is most often somewhere else on its round.
//  - near:  a world that truly comes near the way, at its nearest.
//  - belt:  where the asteroids go round. There is nothing to be seen: that is what it is like.
//  - gone:  the world one left is too small to be told from a star by eye;  ball: the one ahead has grown large enough.
//  - sun:   the Sun itself no wider than a point;  half: half way.
import { AU, C } from './sol.mjs';
import { along, farWords, len, sub, timeWords } from './flight.mjs';

export const EYE = Math.PI / 180 / 60;                  // what an eye can tell from a point: a minute of arc
export const LONG = 240;                                // s: a way shorter than this is only flown
const BELT = 2.2 * AU, NEAR = 0.9 * AU, N = 260, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const KINDS = ['still', 'path', 'near', 'belt', 'gone', 'ball', 'sun', 'half'];

/** what is come to on a journey: [{ k, id?, km?, in?, at }], `at` an instant, in the order they come. `sys.update` is asked for
 *  other times and put back to `ms`. */
export function wayside(J, sys, ms) {
  const T = J.arrives - J.left; if (!(T > LONG * 1000)) return [];
  const out = [], T0 = sys.by[J.to], root = T0.parent && T0.parent !== 'sun' && sys.by[T0.parent] ? T0.parent : J.to, from = own(sys.by, J.from || '') && J.from !== J.to ? sys.by[J.from] : null, home = from && from.parent && from.parent !== 'sun' && sys.by[from.parent] ? from.parent : from?.id;
  const tops = sys.list.filter((b) => b !== sys.star && (!b.parent || b.parent === 'sun') && !b.comet), rows = tops.map((b) => ({ b, d: [], r: [] })), R = [], away = [], left = [], ts = [];
  for (let i = 0; i <= N; i += 1) {
    const t = J.left + T * i / N, p = along(J, t).at; sys.update(t); ts.push(t); R.push(len(p)); left.push(len(sub(T0.at, p))); away.push(from ? len(sub(from.at, p)) : 0);
    for (const x of rows) { x.d.push(len(sub(x.b.at, p))); x.r.push(len(x.b.at)); }
  }
  sys.update(ms);
  // the instant a row of numbers goes through nought
  const when = (f) => { for (let i = 1; i <= N; i += 1) { const a = f(i - 1), b = f(i); if (a * b < 0 || (b === 0 && a !== 0)) return { at: ts[i - 1] + (ts[i] - ts[i - 1]) * a / (a - b), up: b > a }; } return null; };
  const put = (k, at, more = {}) => { if (at > J.left + 5000 && at < J.arrives - 5000) out.push({ k, at: Math.round(at), ...more }); };
  if (from && from.kind !== 'star') { put('still', J.left + 60000); const g = when((i) => away[i] - 2 * from.r / EYE); if (g?.up) put('gone', g.at, { id: from.id }); }
  for (const x of rows) {
    const id = x.b.id; if (x.b.r > 1500 && id !== root && id !== home) { const w = when((i) => R[i] - x.r[i]); if (w) put('path', w.at, { id, in: !w.up }); }
    let m = 0; for (let i = 1; i <= N; i += 1) if (x.d[i] < x.d[m]) m = i;
    if (id !== root && id !== home && m > 3 && m < N - 3 && x.d[m] < NEAR) put('near', ts[m], { id, km: Math.round(x.d[m]) });
  }
  if (sys.id === 'sol') { const w = when((i) => R[i] - BELT); if (w?.up) put('belt', w.at); else { const e = when((i) => R[i] - 3.3 * AU); if (e) put('belt', e.at); } const s = when((i) => R[i] - 2 * sys.star.r / EYE); if (s) put('sun', s.at, { in: !s.up }); }
  put('half', J.left + T / 2);
  const g = when((i) => left[i] - 2 * T0.r / EYE); if (g) put('ball', g.at, { id: J.to });
  return out.sort((a, b) => a.at - b.at);
}

const the = (n) => (/^the /.test(n) ? n : /^(Sun|Moon|Earth)$/i.test(n) ? `the ${n}` : n), cap = (s) => s[0].toUpperCase() + s.slice(1);
/** one of them, said. name(id) */
export function wayWords(m, name, J = null) {
  const n = m.id ? the(name(m.id)) : '';
  return m.k === 'still' ? `the light of ${J?.from ? the(name(J.from)) : 'home'} goes along with you: in the telescope it stands as it was when you left`
    : m.k === 'path' ? (m.in ? `inside the path of ${n}` : `past the path of ${n}`)
    : m.k === 'near' ? `${n} at its nearest, ${farWords(m.km)} off`
    : m.k === 'belt' ? 'among the asteroids: a million kilometres from one to the next, and nothing to see'
    : m.k === 'gone' ? `${n} is only a star now`
    : m.k === 'ball' ? `${n} is no longer a star: it is a small ball`
    : m.k === 'sun' ? (m.in ? 'the Sun has a face again' : 'the Sun is no wider than a point now, and still too bright to look at')
    : 'half way';
}
export const passed = (list, ms) => list.filter((m) => m.at <= ms);
export const next = (list, ms) => list.find((m) => m.at > ms) || null;
/** what was come to while nobody was aboard, for whoever comes back: '' where it was no time at all */
export function backWords(J, list, was, ms, name) {
  const gone = (Math.min(ms, J.arrives) - was) / 1000; if (!(gone > 60)) return '';
  const l = list.filter((m) => m.at > was && m.at <= ms && m.k !== 'still' && !(m.k === 'ball' && ms >= J.arrives)).slice(-2).map((m) => wayWords(m, name, J));
  if (ms >= J.arrives) return `${ms - J.arrives > 90000 ? `you came to ${the(name(J.to))} ${timeWords((ms - J.arrives) / 1000)} ago` : `you have just come to ${the(name(J.to))}`}${l.length ? ` · on the way: ${l.join(' · ')}` : ''}`;
  return `it flew on ${timeWords(gone)} without you${l.length ? ` · ${l.join(' · ')}` : ''}`;
}

// ---- THE TELESCOPE. As strong as an observatory's with a mirror of a metre, and no air before it: Jupiter is a ball with bands,
// Saturn has its rings, Neptune from the Earth is a small blue disc. It sees by light, and light takes its time: a far world is seen as it was.
export const GLASS = { wide: 12, narrow: 0.02, full: 0.42 };        // degrees, upright; full: how much of the picture a world fills when it is turned to
/** how wide to look (degrees) at something `r` km wide each way, `d` km off */
export const glassFor = (r, d) => Math.min(GLASS.wide, Math.max(GLASS.narrow, 2 * Math.atan(r / Math.max(d, r * 1.01)) * 180 / Math.PI / GLASS.full));
/** the instant one sees of a thing that far off (km) */
export const seenAt = (ms, d) => ms - 1000 * d / C;
const arc = (rad) => { const s = rad * 180 / Math.PI * 3600; return s >= 3600 ? `${(s / 3600).toFixed(1)}°` : s >= 60 ? `${(s / 60).toFixed(1)}′` : `${s < 10 ? s.toFixed(1) : Math.round(s)}″`; };
/** what stands before all of it from a place, or null: there the telescope shows only that */
export const before = (sys, p, b) => { const to = sub(b.at, p), d = len(to); return sys.list.find((x) => { if (x === b) return false; const o = sub(x.at, p), e = len(o); if (!(e < d) || !(e > x.r)) return false;
  return Math.acos(Math.min(1, Math.max(-1, (o[0] * to[0] + o[1] * to[1] + o[2] * to[2]) / e / d))) + Math.asin(Math.min(1, b.r / d)) < Math.asin(x.r / e); }) || null; };
/** what stands by the thing looked at: how far, how wide it is seen, how old its light */
export const glassWords = (b, d, by = null) => by ? `${the(b.name)} is behind ${the(by.name)} from here` : `${the(b.name)} · ${farWords(Math.max(0, d - b.r))} · ${arc(2 * Math.asin(Math.min(1, b.r / d)))} wide${d / C > 2 ? ` · its light is ${timeWords(d / C)} old` : ''}`;
/** what is worth turning to from a place, the widest first: every world of this system that shows as more than a point there, and the Sun */
export const worthALook = (sys, p, most = 9) => sys.list.map((b) => ({ b, d: len(sub(b.at, p)) })).filter((x) => x.d > x.b.r * 1.5 && !x.b.comet).map((x) => ({ ...x, w: 2 * x.b.r / x.d })).filter((x) => x.w > 4e-6).sort((a, b) => b.w - a.w).slice(0, most);

// ---- THE LOG: the ways that were flown, kept in this browser
export const LOG_KEY = 'y3k.voyages', KEPT = 12;
const id = (x) => typeof x === 'string' && /^[a-z0-9-]{1,24}$/i.test(x);
/** what was kept, or nothing: [{ star, from, to, left, arrives, seen }], the newest first */
export function readLog(text) {
  let l; try { l = JSON.parse(text || '[]'); } catch { return []; }
  return (Array.isArray(l) ? l : []).filter((v) => v && id(v.star) && id(v.to) && Number.isFinite(v.left) && Number.isFinite(v.arrives) && v.arrives > v.left).slice(0, KEPT)
    .map((v) => ({ star: v.star, from: id(v.from) ? v.from : '', to: v.to, left: v.left, arrives: v.arrives, seen: (Array.isArray(v.seen) ? v.seen : []).filter(id).slice(0, 40), ...(v.off === true ? { off: true } : {}) }));
}
export const addWay = (log, J, star) => [{ star, from: J.from || '', to: J.to, left: J.left, arrives: J.arrives, seen: [] }, ...log.filter((v) => v.left !== J.left)].slice(0, KEPT);
