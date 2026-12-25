// weather.js — THE WEATHER OF A PLACE, AS NUMBERS. It comes and goes by itself with the clock, the same for a place whether
// anybody is there or not: cloud gathers, then the wind freshens, then it rains, and it stops raining before it clears. Its AI may
// ask for some (`<<weather: rain>>`), and that comes as weather does, cloud first. A storm never comes unasked: it can take down
// what is built. Pure numbers: weather-art.js draws it, things/rain.js is what it does to what is built.
export const KINDS = {
  clear: { cloud: 0.05, rain: 0, wind: 4 }, cloudy: { cloud: 0.85, rain: 0, wind: 6 }, wind: { cloud: 0.35, rain: 0, wind: 12 },
  drizzle: { cloud: 0.85, rain: 1.5, wind: 3 }, rain: { cloud: 0.95, rain: 12, wind: 7 }, downpour: { cloud: 1, rain: 60, wind: 9 }, storm: { cloud: 1, rain: 80, wind: 24 },
};
const ALSO = { sun: 'clear', sunny: 'clear', sunshine: 'clear', fair: 'clear', fine: 'clear', stop: 'clear', clouds: 'cloudy', cloud: 'cloudy', overcast: 'cloudy', grey: 'cloudy', gray: 'cloudy', windy: 'wind', breeze: 'wind', gale: 'storm', shower: 'rain', showers: 'rain', rainy: 'rain', raining: 'rain', snow: 'rain', snowing: 'rain', heavy: 'downpour', pouring: 'downpour', cloudburst: 'downpour', stormy: 'storm', thunder: 'storm', thunderstorm: 'storm', lightning: 'storm' };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** the kind a word means, or null */
export const kindOf = (s) => { for (const w of String(s || '').toLowerCase().match(/[a-z]+/g)?.slice(0, 6) || []) { if (own(KINDS, w)) return w; if (own(ALSO, w)) return ALSO[w]; } return null; };
export const parseWeather = (s) => { const m = /<<\s?weather\s?[:=]([^<>]{1,40})>>/i.exec(String(s || '')); return m ? kindOf(m[1]) : null; };

export const USUAL = 5, ASKED = 600, STORM = 14;      // m/s, the trade wind a place is used to; s that what is asked for lasts; m/s from which wind leans on what stands
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (t, seed) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return hash(i + seed) * (1 - u) + hash(i + 1 + seed) * u; };
const seedOf = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
/** what the sky of a place tends to at a second of the clock. `wet` 0..1: how damp the country is (a desert's sky seldom rains) */
export function skyOf(site, t, wet = 0.75) {
  const k = seedOf(site), c = noise(t / 540, k) * 0.7 + noise(t / 170, k + 57) * 0.3 + (wet - 0.75) * 0.35, r = clamp((c - 0.7) / 0.2, 0, 1);
  return { cloud: 0.08 + 0.9 * smooth(0.36, 0.68, c), rain: r > 0.02 ? 1 + 34 * r * r : 0, wind: 3 + 5 * noise(t / 260, k + 91) + 3 * r };
}

/** The weather of one place. `air`: whether there is any (the Moon has none); `still`: nothing comes unasked. step() eases to it */
export function createWeather({ site = 'island', now = Date.now() / 1000, still = false, dry = false, way = [2.6, 0, 4.2] } = {}) {
  const l = Math.hypot(way[0], way[2]) || 1, dir = [way[0] / l, 0, way[2] / l], usual = l > 0.1 ? l : USUAL;
  const aim = (t, wet) => { if (dry) return { cloud: 0, rain: 0, wind: usual }; if (W.asked && t < W.until) return KINDS[W.asked]; W.asked = null; return still ? { cloud: 0, rain: 0, wind: usual } : skyOf(site, t, wet); };
  const W = { asked: null, until: 0, cloud: 0, rain: 0, speed: usual, wind: [...way], snow: false, damp: 0, flash: 0, t: 0, dry };
  { const a = aim(now, 0.75); W.cloud = a.cloud; W.rain = a.rain; W.speed = a.wind; W.damp = a.rain > 0 ? 1 : 0; }
  /** asked for: it gathers from now. False where there is no weather */
  W.ask = (kind, t = Date.now() / 1000) => { if (dry || !own(KINDS, kind)) return false; W.asked = kind; W.until = t + ASKED; return true; };
  let next = 9; W.bolts = [];
  W.step = (dt, { now: t = Date.now() / 1000, wet = 0.75, warm = 20, R = Math.random } = {}) => {
    const a = aim(t, wet), fast = W.asked ? 1 : 0.4; W.t += dt; const to = (v, w, rate) => v + clamp(w - v, -rate * dt, rate * dt);
    // what is raining does not clear while it rains, and nothing rains from a sky that has not closed
    W.cloud = to(W.cloud, W.rain > 0.3 ? Math.max(a.cloud, 0.8) : a.cloud, 0.024 * fast);
    const pours = W.cloud > 0.78 ? a.rain : 0; W.rain = pours > W.rain ? Math.min(pours, W.rain + (0.3 + W.rain * 0.08) * dt * fast) : Math.max(pours, W.rain - (0.3 + W.rain * 0.14) * dt); if (W.rain < 0.05 && !pours) W.rain = 0;
    W.speed = to(W.speed, a.wind, 0.6 * fast); W.snow = W.snow ? warm < 2 : warm < 0.5;
    // the gusts: a wind is never even, and the harder it blows the less so
    const g = 1 + (0.12 + W.speed * 0.008) * (Math.sin(t * 0.61) * Math.sin(t * 0.23 + 1) + 0.5 * Math.sin(t * 1.7)); W.wind = dry ? [...way] : dir.map((v) => v * W.speed * g);
    W.damp = clamp(W.damp + (W.rain > 0.2 && !W.snow ? W.rain / 200 : -0.006 * (1 - 0.7 * W.cloud)) * dt, 0, 1);
    // lightning, in a storm only: seen at once, and heard as long after as its sound takes to come
    W.flash = Math.max(0, W.flash - dt * 3.2);
    if (W.speed > 18 && W.rain > 30) { next -= dt; if (next < 0) { next = 9 + R() * 22; const m = 500 + R() * 4500; W.flash = clamp(1.3 - m / 5000, 0.3, 1); W.bolts.push({ left: m / 343, m }); } }
    W.thunder = null; for (const b of W.bolts) { b.left -= dt; if (b.left <= 0) W.thunder = b.m; } if (W.thunder) W.bolts = W.bolts.filter((b) => b.left > 0); return W;
  };
  /** in a word, for its AI and the line under the picture */
  W.word = () => (dry ? null : W.speed > 18 && W.rain > 5 ? 'storm' : W.rain > 30 ? 'downpour' : W.rain > 3 ? 'rain' : W.rain > 0.2 ? 'drizzle' : W.speed > 10 ? 'wind' : W.cloud > 0.6 ? 'cloudy' : 'clear');
  return W;
}
/** a named light (island.js, earth/land.js: colours as [r, g, b]) under so much cloud: greyer, softer, its Sun and stars put out; rain draws the distance in */
export function under(L, cloud, rain = 0) {
  const k = smooth(0.35, 0.95, cloud); if (k <= 0 && rain <= 0) return L; const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], dark = 1 - 0.3 * clamp(rain / 60, 0, 1), g = lum(L.horizon) * 0.55 + lum(L.zenith) * 0.45, mix = (c, b) => c.map((v, i) => v + (g * b * dark * [0.96, 1, 1.06][i] - v) * k * 0.9);
  return { ...L, sunAmt: L.sunAmt * (1 - 0.88 * k), zenith: mix(L.zenith, 0.8), horizon: mix(L.horizon, 1.12), sky: L.sky.map((v) => v + (lum(L.sky) * 1.02 - v) * k), hemi: L.hemi * (1 + 0.12 * k) * dark, stars: L.stars * (1 - k), env: L.env, fog: L.fog + 1.8e-3 * clamp(rain / 60, 0, 1) ** 0.6, sunCol: L.sunCol.map((v) => v * (1 - 0.96 * k)) };
}
