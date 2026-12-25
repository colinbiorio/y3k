// arrive.js — WHAT COMES WHEN. The city is drawn with some four megabytes that are not its code: its painted walls, their carving,
// the statues, the gods' bodies, the light reckoned for it. On a slow line, all asked for at once, each held up the others, and the
// gate stood bare for a minute. So they are asked for here, in a line: what the eye is on first, by the hour and by where one stands.
// (The very first of them door.js asks for, before this file has come: FIRST.)
// Nothing here knows how any of it is read. (No three.js: Node tests it.)

// which light is wanted first at which hour (light.js; the files are light.mjs's: one for the hall and one for outside, for each)
const WANTED = { pale: ['sky', 'pale'], dusk: ['sky', 'dusk', 'fire'], night: ['fire', 'sky'] }, LIGHT = /^light-(in|out)-(\w+)\.pack$/;
const TURN = { 'ram.pack': 0, 'first.webp': 0.1, 'nedjem.pack': 2, 'medjat.pack': 2.1, 'king.pack': 2.2, 'geru.pack': 2.3, 'seshem.pack': 2.25, 'remet.pack': 2.6, basis: 4, 'colour-lite.ktx2': 4.1, 'relief-lite.ktx2': 5, 'colour.ktx2': 7, 'relief.ktx2': 7.1 };
/** Where a file stands in the line: lower comes sooner. `hour`: 'pale', 'dusk' or 'night', as the sky has it; `inside`: somebody is by the hall, or in it. */
export function turnOf(file, { hour = 'pale', inside = false } = {}) {
  const L = LIGHT.exec(file); if (L) { const k = WANTED[hour].indexOf(L[2]); return (k < 0 ? 6 : (L[1] === 'in') === inside ? 1 : 3) + 0.1 * Math.max(0, k) + (L[1] === 'in' ? 0.05 : 0); }
  if (file === 'milky-way') return hour === 'pale' ? 9 : 3.5; if (file === 'moon') return hour === 'pale' ? 9.1 : 6.5;          // (what the sky asks for itself: sky.js pictures)
  return file === 'medjat.pack' && inside ? 0.5 : TURN[file] ?? 8;
}

// how fine the walls are wanted: on a quick line the finest at once (on a phone the paint only: its memory is the smaller), on a slow one
// the plainer first, and there a phone, the lighter picture, or whoever has asked their browser to save data, keeps to those
const phone = () => !!globalThis.matchMedia?.('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
export function sizes({ quick, lite, hand = phone(), save = !!globalThis.navigator?.connection?.saveData }) {
  const plain = [['colour', '-lite'], ['relief', '-lite']], fine = [['colour', ''], ['relief', '']];
  return lite || save || (hand && !quick) ? plain : hand ? [fine[0], plain[1]] : quick ? fine : [...plain, ...fine];
}

// a line that brings more than this (bytes a millisecond: thousands of them a second) is asked for several at once; a slow one for two
// small things, so that nothing is lost between them, or for one large thing alone
export const FAST = 1000, LANES = 4, AGAIN = [1200, 4000, 9000]; const LARGE = /\.ktx2$|^milky-way$|^moon$/;
/**
 * The line. `at(file)`: its address. `by`: { file: () => a promise }, what is brought some other way, in its turn. `now()`: { hour, inside },
 * asked each time one is chosen. `already`: what was asked for before there was a line ({ file: a promise of its bytes }).
 *   ask(file)   a promise of its bytes, when its turn has come and it has arrived (tried again, if the connection breaks)
 *   quick()     whether the last large ones came quickly, or were kept here from before
 *   rest(fn)    calls fn once, when nothing is waiting and nothing is on its way
 *   close()     the place is left: nothing more is asked for, and what is on its way is let go
 */
export function createLine({ at, by = {}, now = () => ({}), already = {}, get = (u, o) => fetch(u, o), clock = () => performance.now(), wait = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const line = [], out = new Set(), stop = typeof AbortController === 'function' ? new AbortController() : null; let quick = false, gone = false, resting = [], stirring = false;
  // how fast it came, from the asking to its last byte (several at once share what there is between them); what is small says nothing
  const learn = (bytes, ms) => { if (bytes > 3e4) quick = (bytes * out.size) / Math.max(1, ms) > FAST; };
  // what was sent, where the answer says so; else about what a pack comes to when it is squeezed
  const sent = (file, r, b) => Number(r.headers?.get?.('content-length')) || b.byteLength * (file.endsWith('.pack') ? 0.45 : 1);
  async function bring(file) {
    if (by[file]) return by[file]();
    for (let k = 0; ; k++) {
      const was = !k && already[file];
      try {
        if (was) return await was;
        const t0 = clock(), r = await get(at(file), stop ? { signal: stop.signal } : {}); if (!r.ok) throw new Error(`${file} did not arrive (${r.status})`);
        const b = await r.arrayBuffer(); learn(sent(file, r, b), clock() - t0); return b;
      } catch (e) { if (gone || k > AGAIN.length) throw e; if (!was) await wait(AGAIN[Math.min(k, AGAIN.length - 1)]); if (gone) throw e; }
    }
  }
  function next() {
    while (!gone && line.length && out.size < (quick ? LANES : [...out].some((f) => LARGE.test(f)) ? 0 : 2)) {
      const N = now(); let best = 0; line.forEach((j, i) => { if (turnOf(j.file, N) < turnOf(line[best].file, N)) best = i; });
      const [j] = line.splice(best, 1); out.add(j.file); bring(j.file).then(j.ok, j.no).finally(() => { out.delete(j.file); stir(); });
    }
    if (!gone && !line.length && !out.size) { const L = resting; resting = []; for (const f of L) f(); }
  }
  // (what is asked for in one breath is weighed together; and whoever was handed a file may ask for the next before the line looks)
  function stir() { if (stirring) return; stirring = true; wait(0).then(() => { stirring = false; next(); }); }
  return {
    ask: (file) => new Promise((ok, no) => { if (gone) return no(new Error('the city was left')); line.push({ file, ok, no }); stir(); }), quick: () => quick, rest(fn) { resting.push(fn); stir(); },
    close() { gone = true; stop?.abort(); for (const j of line.splice(0)) j.no(new Error('the city was left')); resting = []; }, get left() { return gone; },
  };
}
