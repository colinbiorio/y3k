// A PLACE, WRITTEN: the whole world around its body, in the words its AI wrote it in.
//
// Colin, 24 Dec 2026: "the ai could have more control over its background, less
// 'choose a background' and more 'create any scene i want'". So a place is not
// picked from a list, it is a page of short lines: a sky and what is in it, the
// land and how high it is anywhere (arithmetic, as in a hologram: holo.mjs),
// water, things built of a few parts and set down once or by the hundred,
// weather, lamps, and where the eye goes. This file reads them, and nothing here
// draws: place-stage.js does. It is read on the page and by the server alike.
//
// Forgiving, as every language here is: a line that says nothing is left out and
// named in `odd`, and the rest stands.
import { exprGlsl, exprValue, flashes, readExpr } from './holo.mjs';
import { readMade } from './make.mjs';
import { readSound, settled } from './holo-sound.mjs';

export const PLACE_MAX_TEXT = 9000;
export const PLACE_MAX_THINGS = 16, PLACE_MAX_MANY = 400, PLACE_MAX_LAMPS = 4, PLACE_MAX_PAINTS = 8, PLACE_MAX_PARTS = 24, PLACE_MAX_SOUNDS = 5;
export const WEATHERS = ['snow', 'rain', 'embers', 'petals', 'leaves', 'dust', 'fireflies', 'bubbles', 'ash'];
const WEATHER_COLOR = { snow: '#eef4ff', rain: '#a9bccb', embers: '#ff8a3a', petals: '#ffc4d8', leaves: '#d9793a', dust: '#d8c8a8', fireflies: '#d8ff8a', bubbles: '#bfeaf5', ash: '#9a948f' };
const HEAD = new RegExp(`^(place|sky|sun|moon|stars|clouds|aurora|fog|mist|land|sea|go|eye|lamp|lightning|sound|thing|many|${WEATHERS.join('|')})\\b\\s*[:=]?\\s*(.*)$`, 'i');

const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const fin = (v, d) => (Number.isFinite(+v) ? +v : d);
const words = (s, n) => String(s || '').replace(/<<|>>/g, '').replace(/[\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const long = (c) => (c && c.length === 4 ? '#' + [...c.slice(1)].map((h) => h + h).join('') : c);
class Odd extends Error {}

// What an expression may read, by where it stands, and the name each has on the card.
const SKY = { a: 'vA', h: 'vH', t: 'uT', voice: 'uVoice', tap: 'uTap' };
const LAND_AT = { x: 'px', z: 'pz', t: 'uT', voice: 'uVoice', tap: 'uTap' };
const LAND = { ...LAND_AT, y: 'py', slope: 'ps' };
const THING = { x: 'P.x', y: 'P.y', z: 'P.z', i: 'iId', t: 'uT', voice: 'uVoice', tap: 'uTap' };
const EYE = { t: 't', voice: 'voice', tap: 'tap' };

// The arithmetic is holo.mjs's own. Its scenes know words these do not (s, r, q…), so what was read is walked once more.
function expr(src, reads, made = new Map(), cost = { nodes: 0, noise: 0 }) {
  const e = readExpr(src, new Set([...Object.keys(reads), ...made.keys()]), cost);
  const walk = (n) => { if (n.k === 'var' && !made.has(n.v) && !Object.hasOwn(reads, n.v)) throw new Odd(`nothing is called ${n.v} here`); n.a?.forEach(walk); };
  walk(e); return e;
}
const glsl = (e, reads, made = new Map()) => exprGlsl(e, new Map([...Object.entries(reads), ...made]));

// The words and numbers of a line: colours as #rrggbb, numbers, and the rest.
function bits(text, colorOf) {
  const toks = text.toLowerCase().match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|[-+]?(?:\d+\.?\d*|\.\d+)|[a-z]+/g) || [], n = [], c = [], w = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (/^[-+.\d]/.test(t)) { n.push(+t); w.push(+t); continue; }
    const two = /^(light|pale|dark|deep)$/.test(t) && toks[i + 1] ? colorOf(t + ' ' + toks[i + 1]) : null;
    if (two) { c.push(long(two)); i += 1; continue; }
    const one = colorOf(t); if (one) c.push(long(one)); else w.push(t);
  }
  return { n, c, w };
}
const after = (w, word, k = 1) => { const i = w.indexOf(word); if (i < 0) return null; const out = []; for (let j = i + 1; j < w.length && out.length < k && typeof w[j] === 'number'; j++) out.push(w[j]); return out.length ? out : null; };

/** Read a place. null when there is nothing of one in it. */
export function readPlace(text, { colorOf } = {}) {
  const p = { title: '', sky: null, sun: null, moon: null, stars: 0, clouds: null, aurora: null, paints: [], fog: null, mist: null, land: null, sea: null, go: null, eye: null, weather: {}, lamps: [], lightning: 0, things: [], sounds: null, odd: [] };
  let on = null, cost = { nodes: 0, noise: 0 }, found = 0, many = 0;
  const color = (s) => long(colorOf(String(s).trim().toLowerCase()));
  for (const raw of String(text || '').slice(0, PLACE_MAX_TEXT).split(/\n|;/)) {
    const line = raw.replace(/^\s*(?:[-*•]\s+)?/, '').replace(/\s+\/\/.*$/, '').trim();
    if (!line || /^```/.test(line)) continue;
    try {
      let m = /^(paint|light)\s+(.+?)\s+(?:by|where)\s+(.+)$/i.exec(line);
      if (m) {
        const land = on?.kind === 'land', list = land ? on.paints : p.paints, c = color(m[2]);
        if (!c) throw new Odd(`no colour is called ${m[2].slice(0, 24)}`);
        if (list.length >= PLACE_MAX_PAINTS) throw new Odd(`more than ${PLACE_MAX_PAINTS} paints`);
        const e = land ? expr(m[3], LAND, on.made, on.cost) : expr(m[3], SKY, new Map(), cost);
        if (!land && tooQuick(e)) throw new Odd('it flashes too fast to be safe');
        list.push({ c, add: m[1].toLowerCase() === 'light', e, src: line, ...(land ? { code: glsl(e, LAND, on.made) } : { code: glsl(e, SKY) }) }); found += 1; continue;
      }
      m = HEAD.exec(line);
      // `land = 3` inside a block of its own is a name being set; `sea` alone is a sea
      if (m && !/^[a-z]+\s*[-+*]?=\s/i.test(line)) {
        const kind = m[1].toLowerCase(), rest = m[2].trim(), b = bits(rest, colorOf); on = null;
        if (kind === 'place') { p.title = words(rest, 60); continue; }
        found += 1;
        if (kind === 'sky') { if (!b.c.length) throw new Odd('a sky needs a colour'); const [t, d = t, l = d, u = null] = b.c; p.sky = [t, d, l, u || l]; }
        else if (kind === 'sun' || kind === 'moon') p[kind] = /^(none|off|gone|down)$/i.test(rest) ? null : { a: clampN(fin(b.n[0], 0), -180, 180), h: clampN(fin(b.n[1], 20), -30, 90), size: clampN(fin(b.n[2], 1), 0.2, 12), c: b.c[0] || (kind === 'sun' ? '#fff0d0' : '#dfe6f5') };
        else if (kind === 'stars') p.stars = clampN(fin(b.n[0], 0.6), 0, 1);
        else if (kind === 'clouds') p.clouds = { n: clampN(fin(b.n[0], 0.5), 0, 1), c: b.c[0] || '#c8ccd8', v: clampN(fin(b.n[1], 0.3), 0, 4) };
        else if (kind === 'aurora') p.aurora = { n: clampN(fin(b.n[0], 0.6), 0, 1), c: b.c[0] || '#6dffb8', c2: b.c[1] || b.c[0] || '#8a6dff' };
        else if (kind === 'mist') p.mist = /^(none|off|gone)$/i.test(rest) ? null : { n: clampN(fin(b.n[0], 0.5), 0, 1), y: clampN(fin(b.n[1], -1.5), -30, 40), c: b.c[0] || null };
        else if (kind === 'fog') p.fog = { n: clampN(fin(b.n[0], 0.3), 0, 1), c: b.c[0] || null };
        else if (kind === 'sea') p.sea = /^(none|off|gone)$/i.test(rest) ? null : { c: b.c[0] || '#12384a', y: clampN(fin(b.n[0], -2), -30, 20), swell: clampN(fin(b.n[1], 0.3), 0, 3) };
        else if (kind === 'land') {
          if (/^(none|off|gone)$/i.test(rest)) { p.land = null; continue; }
          on = p.land = { kind, c: b.c[0] || '#4a4640', c2: b.c[1] || null, made: new Map(), vars: [], steps: [], h: null, paints: [], cost: { nodes: 0, noise: 0 }, src: [line] };
        } else if (kind === 'go') p.go = [clampN(fin(b.n[0], 0), -12, 12), clampN(fin(b.n[1], b.n.length === 1 ? 0 : -1), -12, 12)];
        else if (kind === 'eye') on = p.eye = { kind, turn: null, tilt: null, rise: null, x: null, z: null, src: [] };
        else if (kind === 'lamp') { if (b.n.length < 3) throw new Odd('a lamp needs a place'); if (p.lamps.length >= PLACE_MAX_LAMPS) throw new Odd(`more than ${PLACE_MAX_LAMPS} lamps`); p.lamps.push({ at: b.n.slice(0, 3).map((v) => clampN(v, -90, 90)), reach: clampN(fin(b.n[3], 8), 1, 60), c: b.c[0] || '#ffd9a0' }); }
        else if (kind === 'sound') {
          p.sounds ||= []; if (/^(none|off|gone)$/i.test(rest)) { p.sounds = []; continue; }
          const s = readSound(rest); if (s.odd) throw new Odd(s.odd); if (p.sounds.length >= PLACE_MAX_SOUNDS) throw new Odd(`more than ${PLACE_MAX_SOUNDS} sounds`);
          p.sounds.push(settled(s));
        } else if (kind === 'lightning') p.lightning = clampN(fin(b.n[0], 0.4), 0, 1);
        else if (kind === 'thing' || kind === 'many') {
          if (p.things.length >= PLACE_MAX_THINGS) throw new Odd(`more than ${PLACE_MAX_THINGS} kinds of thing`);
          const name = words((/^[a-z][\w-]*/i.exec(rest) || ['thing'])[0], 24).toLowerCase(), w = bits(rest.slice(name.length), colorOf).w;
          const nums = []; for (const v of w) { if (typeof v !== 'number') { if (nums.length) break; if (/^(size|turn|from|on)$/.test(v)) break; continue; } nums.push(v); }
          const size = after(w, 'size', 2) || [1], where = w.includes('on') ? w[w.indexOf('on') + 1] : null;
          on = { kind, name, parts: [], glow: [], moves: [], src: [line], cost: { nodes: 0, noise: 0 }, size: [clampN(size[0], 0.05, 40), clampN(size[1] ?? size[0], 0.05, 40)], turn: fin(after(w, 'turn')?.[0], null), on: /^(land|ground)$/.test(where) ? 1 : /^(sea|water)$/.test(where) ? 2 : 0 };
          if (kind === 'many') {
            const r = after(w, 'from', 1), to = after(w, 'to', 1);
            on.n = Math.round(clampN(fin(nums[0], 40), 2, PLACE_MAX_MANY)); many += on.n;
            if (many > PLACE_MAX_MANY * 3) throw (on = null, new Odd('too many things in one place'));
            on.from = clampN(fin(r?.[0], 8), 2, 80); on.to = clampN(fin(to?.[0], 60), on.from + 1, 88);
            const up = after(w, 'high', 2) || after(w, 'up', 2) || after(w, 'y', 2); on.up = up ? [up[0], up[1] ?? up[0]].map((v) => clampN(v, -30, 60)) : null;
          } else { if (nums.length < 3) nums.splice(0, nums.length, fin(nums[0], 0), on.on ? 0 : -2, fin(nums[1], -14)); on.at = nums.slice(0, 3).map((v) => clampN(v, -88, 88)); }
          p.things.push(on);
        } else if (WEATHERS.includes(kind)) { const n = /^(none|off|gone|stops?)$/i.test(rest) ? 0 : clampN(fin(b.n[0], 0.5), 0, 1); if (n) p.weather[kind] = { n, c: b.c[0] || WEATHER_COLOR[kind] }; else delete p.weather[kind]; }
        continue;
      }
      if (!on) throw new Odd('it belongs to nothing');
      // ---- the lines under a land, an eye or a thing
      if (on.kind === 'land') {
        m = /^([a-z]\w{0,15})\s*([-+*]?)=\s*(.+)$/i.exec(line); if (!m) throw new Odd('that line says nothing I know');
        const v = m[1].toLowerCase(), e = expr(m[3], LAND_AT, on.made, on.cost);
        if (Object.hasOwn(LAND, v) && v !== 'y') throw new Odd(`${v} cannot be set`);
        const name = v === 'y' ? 'height' : v, had = on.made.get(name);
        if (m[2] && !had) throw new Odd(`${name} is not set yet`);
        const code = glsl(e, LAND_AT, on.made), to = 'lv' + on.vars.length;
        if (on.vars.length >= 20) throw new Odd('too many names');
        on.vars.push(`float ${to}=${m[2] ? `(${had}${m[2]}${code})` : code};`); on.steps.push([name, m[2] || '', e]); on.made.set(name, to); if (name === 'height') on.h = to; on.src.push(line);
      } else if (on.kind === 'eye') {
        m = /^(turn|tilt|rise|x|z)\s*=\s*(.+)$/i.exec(line); if (!m) throw new Odd('that line says nothing I know');
        on[m[1].toLowerCase()] = expr(m[2], EYE); on.src.push(line);
      } else {
        m = /^turn\s+([xyz])\s*[:=]?\s+(.+?)(?:\s+about\s+(-?[\d.]+)[\s,]+(-?[\d.]+)[\s,]+(-?[\d.]+))?$/i.exec(line);
        if (m) { const e = expr(m[2], THING, new Map(), on.cost); on.moves.push({ turn: m[1].toLowerCase(), code: glsl(e, THING), at: [3, 4, 5].map((k) => clampN(fin(m[k], 0), -30, 30)) }); on.src.push(line); continue; }
        m = /^([xyz])\s*([-+*]?)=\s*(.+)$/i.exec(line);
        if (m) { const v = m[1].toLowerCase(), e = expr(m[3], THING, new Map(), on.cost); on.moves.push({ set: `P.${v}`, code: m[2] ? `(P.${v}${m[2]}${glsl(e, THING)})` : glsl(e, THING) }); on.src.push(line); continue; }
        let some = 0;
        // a colour, or `mirror`, on a line of its own, as small models write it: for the parts above that have none
        const lone = bits(line, colorOf), all = /^mirror(ed)?$/i.test(line);
        if (on.parts.length && (all || (lone.c.length === 1 && !lone.n.length && !lone.w.length))) { for (const q of on.parts) if (all) q.m = true; else q.c ||= lone.c[0]; on.src.push(line); continue; }
        for (const said of line.replace(/^make\s+/i, '').split('|')) {
          // a tube whose last point is short of a number: that number is 0
          const piece = said.replace(/^(\s*(?:tube|line|curve|rope|path)((?:[\s,]+[-+]?[\d.]+)+))/i, (m0, run, ns) => { const k = ns.trim().split(/[\s,]+/).length; return k > 4 && k % 3 !== 1 ? run + ' 0'.repeat(k % 3 === 0 ? 1 : 2) : run; });
          const glow = /\bglow(ing|s)?\b/i.test(piece), got = readMade(piece.replace(/\bglow(ing|s)?\b/gi, ' ').replace(/^\s*[a-z]\w*\s*:/i, ' '), colorOf);
          for (const q of got || []) { if (on.parts.length >= PLACE_MAX_PARTS) break; if (['word', 'math'].includes(q.k)) continue; on.parts.push({ ...q, glow }); some += 1; }
        }
        if (!some) throw new Odd('that line says nothing I know');
        on.src.push(line);
      }
    } catch (e) { p.odd.push(`${line.slice(0, 60)}: ${e.message}`); }
  }
  p.things = p.things.filter((t) => t.parts.length || (p.odd.push(`${t.name}: nothing is built of it`), false));
  if (!found) return null;
  p.sky ||= ['#0a0d18', '#141a2c', '#2a3044', '#0a0d18'];
  return p;
}

// Light over the whole sky that comes and goes: no more than three times a second (the same rule a hologram keeps).
function tooQuick(e) {
  const dt = 1 / 30;
  for (const [a, h] of [[0, 10], [-25, 30], [30, 55], [0, 80]]) {
    const light = []; for (let k = 0; k < 180; k++) light.push(clampN(fin(exprValue(e, { a, h, t: k * dt, voice: 0.5, tap: 0 }), 0), 0, 1));
    if (flashes(light, dt) > 3) return true;
  }
  return false;
}

/** Where the eye is at a moment: degrees it has turned and tilted, how far it has risen and gone. */
export function eyeAt(eye, t, voice = 0, tap = 0) {
  const v = (e, lim) => (e ? clampN(fin(exprValue(e, { t, voice, tap }), 0), -lim, lim) : 0);
  return { turn: v(eye?.turn, 720), tilt: v(eye?.tilt, 40), rise: v(eye?.rise, 30), x: v(eye?.x, 40), z: v(eye?.z, 40) };
}

/** How high the land is there, worked out here as the card does it (place-stage.js landH): so that the eye is never in it. */
export function landUp(land, x, z, t = 0) {
  if (!land?.h) return -2; const at = { x, z, t, voice: 0, tap: 0 }; let h = -2;
  for (const [name, op, e] of land.steps) { const v = exprValue(e, at), was = at[name]; at[name] = op === '+' ? was + v : op === '-' ? was - v : op === '*' ? was * v : v; if (name === 'height') h = at[name]; }
  return Math.abs(h) < 200 ? clampN(h, -40, 60) : -2;
}

/**
 * What is heard there. What it wrote, when it wrote any; or what the place itself would sound like, from what is in it:
 * a place that was made before there was sound has some too. `sound none` is silence.
 */
export function placeSounds(p) {
  if (!p) return []; if (p.sounds) return p.sounds;
  const out = [], add = (line) => { if (out.length < 3) out.push(settled(readSound(line))); }, w = p.weather, day = p.sun && p.sun.h > 2;
  if (w.rain) add(w.rain.n > 0.5 ? 'rain' : 'rain soft');
  if (p.sea && p.sea.swell > 0.08) add(p.sea.swell > 0.9 ? 'sea' : p.sea.swell > 0.3 ? 'sea soft' : 'sea quiet');
  if (w.embers) add('fire soft');
  if ((p.go && Math.hypot(...p.go) > 1) || w.snow || w.ash) add(w.snow?.n > 0.6 || Math.hypot(...(p.go || [0])) > 5 ? 'wind soft' : 'wind quiet');
  if (w.fireflies) add('crickets quiet');
  if (day && !w.rain && !w.snow && (w.petals || w.leaves)) add('birds quiet');
  return out;
}

/** The lines of a place as blocks, each with what it is: `sky`, `snow`, `land`, `thing lighthouse`, `paint`… */
function blocks(text) {
  const out = []; let last = null;
  for (const raw of String(text || '').split(/\n|;/)) {
    const line = raw.trimEnd(); if (!line.trim() || /^\s*```/.test(line)) continue;
    const m = HEAD.exec(line.trim()), paint = /^\s*(paint|light)\s/i.test(line);
    if (m && !/^[a-z]+\s*[-+*]?=\s/i.test(line.trim())) {
      const k = m[1].toLowerCase(), key = k === 'thing' || k === 'many' ? 'thing ' + (/^[a-z][\w-]*/i.exec(m[2]) || [''])[0].toLowerCase() : k;
      out.push(last = { key, lines: [line.trim()], rest: m[2] });
    } else if (paint && last?.key !== 'land') out.push(last = { key: 'paint', lines: [line.trim()], rest: line });
    else if (last) last.lines.push('  ' + line.trim());
  }
  return out;
}
/** A place with a few of its lines written again: `fog .7; snow .4; lighthouse gone`. What is not named stays as it was. */
export function placeWith(text, change) {
  let all = blocks(text); const now = blocks(change), fresh = new Set();
  for (const b of now) {
    // a thing set down somewhere else, with nothing said of what it is built of: the one that is there, moved
    if (b.key.startsWith('thing ') && b.lines.length === 1) { const o = all.find((v) => v.key === b.key); if (o && !/\b(none|off|gone)\s*$/i.test(b.lines[0])) { o.lines = [b.lines[0], ...o.lines.slice(1)]; continue; } }
    const many = b.key === 'lamp' || b.key === 'paint' || b.key === 'sound', gone = b.key !== 'sound' && /\b(none|off|gone)\s*$/i.test(b.lines[0]) && b.lines.length === 1;   // silence is written down: with no such line it has the sounds of what is in it
    if (gone || !many || !fresh.has(b.key)) { const i = all.findIndex((o) => o.key === b.key); all = all.filter((o) => o.key !== b.key); fresh.add(b.key); if (!gone) all.splice(i < 0 ? all.length : i, 0, b); }
    else all.push(b);
  }
  return all.map((b) => b.lines.join('\n')).join('\n').slice(0, PLACE_MAX_TEXT);
}
// ---- a performance that changes the place it plays in (holo.mjs `around`), and only while it plays ----
const ROUND = new Set(['sky', 'sun', 'moon', 'stars', 'clouds', 'aurora', 'fog', 'mist', 'sea', 'go', 'lamp', ...WEATHERS]);
/** One such line in the plainest words there are for it, or null: a header, its numbers and its colours, and nothing else that
 *  was said on it (one that is shared goes to people nobody chose the words for). */
export function roundLine(said, { colorOf } = {}) {
  const line = words(said, 240), p = readPlace(line, { colorOf }); if (!p || p.odd.length) return null;
  if (p.paints.length) { const m = /^(paint|light)\s+.+?\s+(?:by|where)\s+(.+)$/i.exec(line); return `${m[1].toLowerCase()} ${p.paints[0].c} by ${m[2]}`; }
  const m = HEAD.exec(line), k = m?.[1].toLowerCase(); if (!ROUND.has(k)) return null;
  if (/\b(none|off|gone|stops?)$/i.test(m[2])) return `${k} none`;
  const b = bits(m[2], colorOf); return [k, ...b.n.slice(0, 6), ...b.c.slice(0, 4)].join(' ');
}
/** The place that is there, with those lines laid over it. The place itself is not touched. */
export function placeRound(made, lines, { colorOf } = {}) {
  const over = readPlace(lines.join('\n'), { colorOf }); if (!over) return made;
  const out = { ...made, weather: { ...made.weather } };
  for (const l of lines) {
    const k = (HEAD.exec(l)?.[1] || 'paints').toLowerCase(), none = /\bnone$/.test(l);
    if (WEATHERS.includes(k)) { if (none) delete out.weather[k]; else if (over.weather[k]) out.weather[k] = over.weather[k]; }
    else if (k === 'lamp') out.lamps = over.lamps; else if (k === 'sky' && none) continue;
    else if (none) out[k] = k === 'stars' ? 0 : null; else out[k] = k === 'paints' ? [...made.paints, ...over.paints].slice(-PLACE_MAX_PAINTS) : over[k];
  }
  return out;
}
/** Is this a change to a place, in its own words, or a wish for one? */
export function isChange(said) {
  const lines = String(said || '').split(/\n|;/).map((s) => s.trim()).filter(Boolean);
  return lines.length > 0 && lines.every((l) => /^(paint|light)\s.+\s(by|where)\s/i.test(l) || (/^sound\s/i.test(l) && !/\s(none|off|gone)$/i.test(l) && !readSound(l.slice(6)).odd) || (HEAD.test(l) && !/^place\b/i.test(l) && /[\d#=]|\b(none|off|gone)$/i.test(l)));
}
/** How much of it is whole, while it is still being written: up to the start of the block that is being written now. */
export function placeWhole(text) {
  const lines = String(text || '').split('\n'); let cut = 0, at = 0;
  for (const [i, l] of lines.entries()) { if (i < lines.length - 1 && i > 0 && (HEAD.test(l.trim()) && !/^\s*[a-z]+\s*[-+*]?=\s/i.test(l) || /^(paint|light)\s/i.test(l))) cut = at; at += l.length + 1; }
  return cut;
}
