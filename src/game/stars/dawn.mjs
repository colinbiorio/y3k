// dawn.mjs: FIRST LIGHT, seen by whoever comes to a star before anybody else. Pure numbers. Its worlds are made already; they are
// there in the dark, and the light finds them one after another, the near ones first. The ship waits behind the first world, in
// its shadow; when the light has come that far, the ship is carried round to the day side, and the star rises on the way.
//
// What is true: the order, by how far each is from the star, and where each stands. What is chosen: the pace. Light would need
// minutes to the near worlds and hours to the far ones. The star itself is never dark: it has always shone, and only its worlds
// had nobody to be there for.
/** AWAY: how far off it waits (in the world's own radii): far enough that the near worlds are seen on both sides of the dark one */
export const AWAY = 14, HOLD = 4.2, RISE = 17, WAIT = 1.2, FADE = 1.8, ROUND = 122 * Math.PI / 180, OVER = 11 * Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };
const top = (sys, b) => { let p = b; while (p.parent && p.parent !== 'sun' && sys.by[p.parent]) p = sys.by[p.parent]; return p; };

/** how many worlds nearer in than this one stand clear of it, and of the star, in its sky */
export const inSky = (sys, b) => { const p = top(sys, b), l = Math.hypot(...b.at); return sys.list.filter((x) => { if (x.parent !== 'sun' || !x.look || x.look.a >= p.look.a) return false; const d = x.at.map((v, i) => v - b.at[i]), c = -(d[0] * b.at[0] + d[1] * b.at[1] + d[2] * b.at[2]) / (l * Math.hypot(...d)), o = Math.acos(clamp(c, -1, 1)); return o > 0.07 && o < 0.6; }).length; };
/** the world it is seen from: the one a ship comes to anyway, unless the others are lost behind it or in the star's own light */
export function seatOf(sys) {
  const b0 = sys.by[sys.first], n0 = inSky(sys, b0), worth = (b) => inSky(sys, b) + (b.look.ring ? 0.8 : 0) + (b.look.t === 'giant' || b.look.t === 'blue' ? 0.4 : 0); if (n0 >= 3) return b0;
  const best = sys.list.filter((b) => b.parent === 'sun' && b.look).sort((x, y) => worth(y) - worth(x))[0]; return best && inSky(sys, best) > n0 ? best : b0;
}
/** when the light comes to each world (s after the ship has stopped): { at: { id: s }, order: [ids, the near ones first], from, end } */
export function timesOf(sys, first = sys.by[sys.first]) {
  const home = top(sys, first), a = (b) => b.look.a, all = sys.list.filter((b) => b.parent === 'sun' && b.look).sort((x, y) => a(x) - a(y)), i = all.indexOf(home), near = all.slice(0, i), far = all.slice(i + 1), at = {};
  const g = near.length ? clamp(6.5 / near.length, 0.6, 1.5) : 0, from = HOLD + g * near.length; near.forEach((b, k) => { at[b.id] = HOLD + g * k; }); at[home.id] = from;
  const h = far.length ? clamp(8 / far.length, 0.6, 1.5) : 0, then = from + WAIT + RISE * 0.42; far.forEach((b, k) => { at[b.id] = then + h * k; });
  for (const b of sys.list) if (b.look && at[b.id] === undefined) at[b.id] = at[top(sys, b).id] + (b === first ? 0 : 0.5);
  return { at, order: all.map((b) => b.id), from, end: Math.max(from + WAIT + RISE, then + h * far.length + 1) };
}
/** the notes, the slower its year the deeper: { id: Hz }, on five notes that never quarrel */
const FIVE = [0, 2, 4, 7, 9];
export function notesOf(order) { const n = order.length; return Object.fromEntries(order.map((id, i) => { const k = n - 1 - i + Math.max(0, 5 - Math.floor(n / 2)); return [id, 73.42 * 2 ** ((12 * Math.floor(k / 5) + FIVE[k % 5]) / 12)]; })); }

export function createDawn(sys, seat = sys.by[sys.first]) {
  const T = timesOf(sys, seat), hz = notesOf(T.order); let t = -1, free = 0, loose = false, told = 0, notes = [];
  return {
    /** how much of its light a world has, 0..1 */
    of: (b) => (T.at[b.id] === undefined ? 1 : Math.max(free, soft((t - T.at[b.id]) / FADE))),
    /** as it is reached a world is brighter for a moment, slowly up and slowly down: 1, or up to 4 */
    swell: (b) => { const x = (t - T.at[b.id]) / 3.2; return loose || !(x > 0 && x < 1) ? 1 : 1 + 3 * Math.sin(Math.PI * x) ** 2; },
    /** the ship has stopped */
    begin() { t = 0; },
    /** a hand has taken the ship: what is still dark is lit at once, and nothing more is played */
    let() { loose = true; },
    step(dt) { if (t < 0) return; t += dt; if (loose) free = Math.min(1, free + dt / FADE); const n = T.order.filter((id) => T.at[id] <= t).length; if (n > told) { if (!loose) for (const id of T.order.slice(told, n)) notes.push(hz[id]); told = n; } },
    /** the notes of the worlds just reached, each given once */
    heard() { const l = notes; notes = []; return l; },
    /** how far round the ship is, 0..1 */
    get round() { return clamp((t - T.from - WAIT) / RISE, 0, 1); },
    /** an eye that has been long in the dark, 1..0: it sees more, until the star comes over the edge */
    get dark() { return t < 0 ? 1 : (1 - soft((t - T.from - WAIT) / RISE / 0.36)) * (1 - free); },
    get done() { return loose ? free >= 1 : t >= T.end; }, get t() { return t; }, get lit() { return loose ? T.order.length : told; }, get many() { return T.order.length; }, get held() { return !loose; },
    just: (b) => t - T.at[b.id] > 0.3 && t - T.at[b.id] < 5,
  };
}

/** as far to the side as the star stays hidden: so that half of the near worlds, which stand close about it, are seen from the start. r: the world's radius, R: the star's, far: how far apart */
export const hidBy = (r, r0, R, far) => Math.max(0, Math.asin(Math.min(1, r * 0.985 / r0)) - R / far - 0.003);
/** where the ship is, from the middle of the first world: in its shadow at u 0, over its day at 1. sun: the way to the star; r0, r1: how far off; side: 1 or -1, over which of its rings' faces; hid: how far to one side it waits (hidBy) */
export function besideDawn(sun, u, r0, r1, side = 1, hid = 0) {
  const e = u * u * u * (u * (6 * u - 15) + 10), az = hid + (ROUND - hid) * e, el = OVER * side * e, l = Math.hypot(sun[0], sun[2]) || 1, A = sun.map((x) => -x), S = [-sun[2] / l, 0, sun[0] / l], N = [A[1] * S[2] - A[2] * S[1], A[2] * S[0] - A[0] * S[2], A[0] * S[1] - A[1] * S[0]], k = N[1] < 0 ? -1 : 1, r = Math.exp(Math.log(r0) + (Math.log(r1) - Math.log(r0)) * e);
  return [0, 1, 2].map((i) => r * (Math.cos(el) * (Math.cos(az) * A[i] + Math.sin(az) * S[i]) + Math.sin(el) * k * N[i]));
}

// ---- which stars this browser was the first to light. It stays here: the server keeps the day and never the person
export const LIT_KEY = 'y3k.lit', MOST_LIT = 400;
export function readLit(raw) { try { const o = JSON.parse(raw); return Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).filter(([k, v]) => /^[\w-]{1,40}$/.test(k) && Number.isFinite(v) && v > 0).slice(-MOST_LIT)); } catch { return {}; } }
/** the day of a star, as the server keeps it (s), in words */
export const dayWords = (s) => new Date(s * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
