// events.mjs: WHAT HAPPENS IN THE SKY, from wherever one stands. Nothing here is a timetable: every eclipse and every
// meeting is found by asking the clockwork (../solar/ephemeris.js) where things are, for the instant and for the place, 3,000
// years back like everything else in the game. No page and no three in it; a worker looks ahead (events-worker.js).
//
// What is true: the eclipses of the Sun and the Moon and how deep they are from that very place, which planets meet and
// how close, what crosses the Sun as seen from another world. (How far the Earth's turning had slipped 3,000 years ago is
// known to some minutes only, so the edge of an eclipse's path could lie a hundred kilometres and more to either side.)
// What is reckoned: the meteor showers. A shower is a comet's old road, and it keeps its place among the stars, so the Earth
// comes to it some six weeks earlier in the year than now. Only those with old records or old comets are here, at the strength
// they have today, as nobody knows what they had then. The Geminids and the Quadrantids, two of today's best, are left out:
// their roads have crossed ours for only a few hundred years.
import { sky, position, relative } from '../solar/ephemeris.js';
import { createSol, toAxes } from './sol.mjs';
import { groundWay } from './way.mjs';

export const HOUR = 3600000, DAY = 24 * HOUR;
const D = Math.PI / 180, SUN_R = 695700, SM = ['sun', 'moon'], clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const between = (a, b) => Math.acos(clamp(a.east * b.east + a.north * b.north + a.up * b.up, -1, 1)) / D;

/** the share of a disc of radius R that one of radius r hides, their middles d apart */
export function covered(R, r, d) {
  if (d >= R + r) return 0; if (d <= r - R) return 1; if (d <= R - r) return (r / R) ** 2;
  const a = Math.acos(clamp((d * d + R * R - r * r) / (2 * d * R), -1, 1)), b = Math.acos(clamp((d * d + r * r - R * R) / (2 * d * r), -1, 1));
  return clamp((R * R * (a - Math.sin(2 * a) / 2) + r * r * (b - Math.sin(2 * b) / 2)) / (Math.PI * R * R), 0, 1);
}
/** the Sun and the Moon over a place on the Earth: the share of the Sun hidden, and how far apart and how wide they are (degrees) */
const S1 = {};
export function sunOver(lat, lon, ms) {
  const s = sky(lat, lon, ms, S1, { ids: SM, refraction: false }), sep = between(s.sun, s.moon), R = s.sun.diameter / 2, r = s.moon.diameter / 2;
  return { hid: covered(R, r, sep), sep, R, r, alt: s.sun.alt, sun: s.sun, moon: s.moon };
}
/** the Earth's shadow on the Moon: how much of its width is in the dark part (0 to 1 and over), and in the paler ring round that */
const E0 = [0, 0, 0], M0 = [0, 0, 0];
export function moonIn(ms) {
  position('earth', ms, E0); relative('moon', ms, M0); const e = Math.hypot(...E0), m = Math.hypot(...M0), k = (E0[0] * M0[0] + E0[1] * M0[1] + E0[2] * M0[2]) / (e * m);
  const off = Math.acos(clamp(k, -1, 1)) / D, R = 6378.14, pm = 1.01 * Math.asin(R / m) / D, ps = Math.asin(R / e) / D, s = Math.asin(SUN_R / e) / D, r = Math.asin(1737.4 / m) / D;
  return { off, r, dark: Math.max(0, (pm + ps - s + r - off) / (2 * r)), pale: Math.max(0, (pm + ps + s + r - off) / (2 * r)), umbra: pm + ps - s };
}
/** what the Earth's shadow leaves of the Moon: `light`, of all it sends (a deep one leaves a ten-thousandth), and `face`, of its plain bright disc, which a
 *  darkened one is drawn over (heavens.js) */
export function shadeOf(ms) { const I = moonIn(ms), p = Math.min(1, I.pale), f = Math.min(1, p / 0.2); return { light: I.pale > 0 ? Math.max(1e-4, (1 - 0.5 * p) * (1 - Math.min(1, I.dark)) ** 1.3) : 1, face: 1 - f * f * (3 - 2 * f) }; }
/** where the Sun stands among the stars (degrees of ecliptic longitude, J2000): what a shower keeps time by */
export function sunAlong(ms) { position('earth', ms, E0); return ((Math.atan2(-E0[1], -E0[0]) / D) + 360) % 360; }

// peak: the Sun's place at its best (degrees, J2000); ra, dec: where they come from; rate: an hour at best, straight overhead;
// falls: how quickly it is over (a tenth part in 1/falls degrees); v: km/s. From the International Meteor Organization's lists.
export const SHOWERS = {
  lyrids: { name: 'the Lyrids', peak: 32.3, ra: 271, dec: 34, rate: 18, falls: 0.22, v: 49, from: 'comet Thatcher' },
  aquariids: { name: 'the Eta Aquariids', peak: 45.5, ra: 338, dec: -1, rate: 50, falls: 0.08, v: 66, from: 'Halley\'s comet' },
  deltas: { name: 'the Delta Aquariids', peak: 127, ra: 340, dec: -16, rate: 25, falls: 0.09, v: 41, from: 'a comet long broken up' },
  perseids: { name: 'the Perseids', peak: 140, ra: 48, dec: 58, rate: 100, falls: 0.2, v: 59, from: 'comet Swift-Tuttle' },
  orionids: { name: 'the Orionids', peak: 208, ra: 95, dec: 16, rate: 20, falls: 0.12, v: 66, from: 'Halley\'s comet' },
  taurids: { name: 'the Taurids', peak: 223, ra: 54, dec: 18, rate: 7, falls: 0.03, v: 28, from: 'comet Encke' },
  leonids: { name: 'the Leonids', peak: 235.3, ra: 152, dec: 22, rate: 15, falls: 0.39, v: 71, from: 'comet Tempel-Tuttle' },
};
const turn = (x) => x - 360 * Math.round(x / 360);
/** the showers running at an instant, with their rate straight overhead, the best first */
export function showersAt(ms, least = 2) {
  const L = sunAlong(ms), out = [];
  for (const [id, s] of Object.entries(SHOWERS)) { const rate = s.rate * 10 ** (-s.falls * Math.abs(turn(L - s.peak))); if (rate >= least) out.push({ id, rate }); }
  return out.sort((a, b) => b.rate - a.rate);
}
/** toward a J2000 place (degrees) over a spot on the Earth, by its horizon's matrix: east, up, south */
export function wayOver(H, ra, dec, out = [0, 0, 0]) {
  const c = Math.cos(dec * D), x = c * Math.cos(ra * D), y = c * Math.sin(ra * D), z = Math.sin(dec * D);
  out[0] = H[0] * x + H[1] * y + H[2] * z; out[2] = -(H[3] * x + H[4] * y + H[5] * z); out[1] = H[6] * x + H[7] * y + H[8] * z; return out;
}

// ---- looking ahead
function lowest(f, a, b, n = 40) { const g = (Math.sqrt(5) - 1) / 2; let c = b - g * (b - a), d = a + g * (b - a), fc = f(c), fd = f(d); for (let i = 0; i < n && b - a > 500; i += 1) { if (fc < fd) { b = d; d = c; fd = fc; c = b - g * (b - a); fc = f(c); } else { a = c; c = d; fc = fd; d = a + g * (b - a); fd = f(d); } } return (a + b) / 2; }
function edge(f, a, b) { for (let i = 0; i < 24; i += 1) { const m = (a + b) / 2; if (f(m)) b = m; else a = m; } return (a + b) / 2; }          // f false at a, true at b
/** the Moon's lead on the Sun (degrees, 0 when new) */
export function lead(ms) { relative('moon', ms, M0); return ((Math.atan2(M0[1], M0[0]) / D - sunAlong(ms)) % 360 + 360) % 360; }
/** the next time the Moon's lead is `want` (0 new, 180 full), after `ms` */
export function nextMoon(ms, want) { let t = ms + (((want - lead(ms)) % 360 + 360) % 360) / 360 * 29.530589 * DAY; for (let i = 0; i < 8; i += 1) t -= turn(lead(t) - want) / 360 * 29.530589 * DAY; return t < ms - 6 * HOUR ? nextMoon(ms + 3 * DAY, want) : t; }

/** the next eclipse of the Sun seen from a place, within `days`: from, at (its deepest while the Sun is up), to, much (the share hidden) */
export function nextSunHid(lat, lon, ms, days = 2200, least = 0.02) {
  for (let t = nextMoon(ms - DAY / 2, 0); t < ms + days * DAY; t = nextMoon(t + 20 * DAY, 0)) {
    relative('moon', t, M0); if (Math.abs(M0[2]) / Math.hypot(...M0) > 0.03) continue;                       // too far above or below the Sun for any of the Earth
    const f = (x) => { const s = sunOver(lat, lon, x); return s.alt < -0.3 ? 0 : s.hid; }; let best = 0, at = t;
    for (let x = t - 4 * HOUR; x <= t + 4 * HOUR; x += 5 * 60000) { const h = f(x); if (h > best) { best = h; at = x; } }
    if (best < 0.002) continue; at = lowest((x) => -f(x), at - 5 * 60000, at + 5 * 60000); best = Math.max(best, f(at)); if (best < least) continue;
    let a = at, b = at; while (f(a) > 0) a -= 5 * 60000; while (f(b) > 0) b += 5 * 60000;
    const from = edge((x) => f(x) > 0, a, a + 5 * 60000), to = edge((x) => f(x) > 0, b, b - 5 * 60000); if (to < ms) continue;
    return { kind: 'sunhid', by: 'moon', from, at, to, much: best };
  }
  return null;
}
/** the next eclipse of the Moon with the Moon up there: much is how much of its width is in the dark (over 1: all of it, and to spare) */
export function nextMoonHid(lat, lon, ms, days = 1500, least = 0.05) {
  const up = (x) => sky(lat, lon, x, S1, { ids: SM, refraction: false }).moon.alt > 2;
  for (let t = nextMoon(ms - DAY / 2, 180); t < ms + days * DAY; t = nextMoon(t + 20 * DAY, 180)) {
    if (moonIn(t).off > 1.6) continue; const mid = lowest((x) => moonIn(x).off, t - 4 * HOUR, t + 4 * HOUR); if (moonIn(mid).dark < least) continue;
    const f = (x) => moonIn(x).dark, from = edge((x) => f(x) > 0, mid - 4 * HOUR, mid), to = edge((x) => f(x) > 0, mid + 4 * HOUR, mid); if (to < ms) continue;
    let at = 0, best = 0; for (let k = 0; k <= 24; k += 1) { const x = from + (to - from) * k / 24, d = f(x); if (d > best && up(x)) { best = d; at = x; } } if (up(mid)) { at = mid; best = f(mid); }
    if (best < least) continue; return { kind: 'moonhid', by: 'earth', from, at, to, much: best };
  }
  return null;
}
export const WANDERERS = ['moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
function fromEarth(id, t, out) { if (id === 'moon') return relative(id, t, out); position(id, t, out); position('earth', t, E0); for (let k = 0; k < 3; k += 1) out[k] -= E0[k]; return out; }
/** the close meetings ahead, two and two, each at the hour it is best seen from there: ids, at, much (degrees apart) */
export function meetings(lat, lon, ms, days = 60, near = 1.5) {
  const out = [], N = WANDERERS.length, way = (id, t) => { fromEarth(id, t, M0); const l = Math.hypot(...M0); return [M0[0] / l, M0[1] / l, M0[2] / l]; }, sep = (i, j, t) => { const a = way(WANDERERS[i], t), b = way(WANDERERS[j], t); return Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)) / D; };
  const seen = {}, rows = (step, n, from, ids) => Array.from({ length: n }, (_, k) => ids.map((i) => way(WANDERERS[i], from + k * step))), ang = (a, b) => Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)) / D;
  const scan = (step, from, pairs, wide) => { const R = rows(step, Math.ceil((days + 4) * DAY / step), from, [...Array(N).keys()]); for (const [i, j] of pairs) for (let k = 1; k < R.length - 1; k += 1) { const s = ang(R[k][i], R[k][j]); if (s < wide && s <= ang(R[k - 1][i], R[k - 1][j]) && s < ang(R[k + 1][i], R[k + 1][j])) best(i, j, lowest((x) => sep(i, j, x), from + (k - 1) * step, from + (k + 1) * step)); } };
  function best(i, j, t) {
    if (sep(i, j, t) > near + (i ? 0 : 1)) return; const ids = ['sun', WANDERERS[i], WANDERERS[j]], reach = i ? 1.5 * DAY : 5 * HOUR; let at = 0, m = near;
    for (let x = t - reach; x <= t + reach; x += 20 * 60000) { const s = sky(lat, lon, x, seen, { ids, refraction: false }), a = s[ids[1]], b = s[ids[2]]; if (s.sun.alt > -7 || Math.min(a.alt, b.alt) < 6) continue; const d = between(a, b); if (d < m && x > ms - HOUR) { m = d; at = x; } }
    if (at) out.push({ kind: 'meet', ids: [WANDERERS[i], WANDERERS[j]], from: at - (i ? DAY : 2 * HOUR), at, to: at + (i ? DAY : 2 * HOUR), much: m });
  }
  const P = []; for (let i = 1; i < N; i += 1) for (let j = i + 1; j < N; j += 1) P.push([i, j]);
  scan(DAY, ms - 2 * DAY, P, 3); scan(6 * HOUR, ms - DAY, [1, 2, 3, 4, 5].map((j) => [0, j]), 6);
  return out.sort((a, b) => a.at - b.at);
}
/** the next shower worth staying up for from a latitude: at its best, `much` an hour with the place it comes from as high as it gets */
export function nextShower(lat, ms, least = 8) {
  let best = null; const L = sunAlong(ms);
  for (const [id, s] of Object.entries(SHOWERS)) {
    const high = Math.sin((90 - Math.abs(lat - s.dec)) * D), much = s.rate * high; if (much < least) continue;
    const w = Math.log10(much / Math.max(least / 2, 4)) / s.falls, d = turn(s.peak - L), go = d < -w ? d + 360 : d, at = ms + go * 365.2564 / 360 * DAY; if (!best || at < best.at) best = { kind: 'shower', id, from: at - w * DAY, at, to: at + w * DAY, much };
  }
  // (the Earth goes round unevenly: the day itself, from where the Sun truly stands then)
  if (best) { const t0 = best.at; for (let i = 0; i < 4; i += 1) best.at += turn(SHOWERS[best.id].peak - sunAlong(best.at)) * 365.2564 / 360 * DAY; best.from += best.at - t0; best.to += best.at - t0; }
  return best;
}
/** what crosses the Sun next as seen from a place on another world of ours: its planet, or a moon; much is the share hidden */
export function nextCrossing(body, lat, lon, ms, most = 400) {
  const sys = createSol(), me = sys.by[body]; if (!me) return null; const p = sys.by[me.parent], kin = sys.list.filter((b) => b !== me && !b.comet && b.kind !== 'star' && (b.parent === body || (p.id !== 'sun' && (b === p || b.parent === p.id))));
  const round = (b, c) => 2 * Math.PI * Math.sqrt(Math.hypot(...b.at.map((x, k) => x - c.at[k])) ** 3 / (b.gm + c.gm)) * 1000; sys.update(ms); let best = null;
  const put = (b, t) => { toAxes(position(b.id, t, M0), b.at); b.then = t; }, here = (t) => { put(me, t); const G = groundWay(sys.turn(me), lat, lon); return { at: me.at.map((x, k) => x + G.up[k] * me.r), up: G.up }; };
  const look = (b, t) => { put(b, t); const h = here(t), to = b.at.map((x, k) => x - h.at[k]), d = Math.hypot(...to), s = Math.hypot(...h.at), c = -(to[0] * h.at[0] + to[1] * h.at[1] + to[2] * h.at[2]) / (d * s), sep = Math.acos(clamp(c, -1, 1)), R = Math.asin(SUN_R / s), r = Math.asin(Math.min(1, b.r / d)), alt = -(h.at[0] * h.up[0] + h.at[1] * h.up[1] + h.at[2] * h.up[2]) / s; return { sep, R, r, hid: alt < -0.005 || d > s ? 0 : covered(R, r, sep) }; };
  for (const b of kin) {
    const T = Math.min(b.parent === body ? round(b, me) : Infinity, p.id !== 'sun' ? round(me, p) : Infinity, b.parent === p.id && p.id !== 'sun' ? round(b, p) : Infinity), step = T / 120, end = Math.min(ms + most * DAY, ms + (p.id === 'sun' ? 40 * DAY : 14 * T), best ? best.at : Infinity); if (!Number.isFinite(T)) continue; sys.update(ms);
    let a = Infinity, c = look(b, ms - 7 * step).sep;
    for (let t = ms - 6 * step; t < end; t += step) {
      const n = look(b, t), q = n.sep;
      if (c <= a && c < q && c < 0.12 + n.r) {
        const f = (x) => look(b, x).hid, m0 = lowest((x) => look(b, x).sep, t - 2 * step, t); let at = m0, much = f(m0);
        if (!much) for (let k = -12; k <= 12; k += 1) { const x = m0 + k * step / 8, h = f(x); if (h > much) { much = h; at = x; } }
        if (much > 0.01) { let u = at, v = at; const g = Math.max(4000, step / 40); while (f(u) > 0 && at - u < T) u -= g; while (f(v) > 0 && v - at < T) v += g; if (v > ms) { const e = { kind: 'sunhid', by: b.id, from: edge((x) => f(x) > 0, u, u + g), at, to: edge((x) => f(x) > 0, v, v - g), much }; if (!best || e.at < best.at) best = e; break; } }
      }
      a = c; c = q;
    }
  }
  return best;
}
/** all of it, for a place: a list in the order of its hours */
export function ahead(body, lat, lon, ms) {
  if (body !== 'earth') return [nextCrossing(body, lat, lon, ms)].filter(Boolean);
  return [nextSunHid(lat, lon, ms), nextMoonHid(lat, lon, ms), ...meetings(lat, lon, ms).slice(0, 3), nextShower(lat, ms)].filter(Boolean).sort((a, b) => a.at - b.at);
}
