// HOW THE SITE'S FILES TRAVEL. Server-only (every root .mjs is refused by the
// static server).
//
// Three things the static handler in server.mjs used to leave on the table,
// measured on the boot of the home page (the audit's walk of src/main.js):
//
//  1. NOTHING WAS COMPRESSED. 63 statically imported modules, 2.72MB of raw
//     JavaScript (three.module.js alone is 1.27MB), went over the wire as-is:
//     775KB would have done as gzip, 641KB as brotli. Text is now compressed
//     once per content — brotli where the browser takes it, gzip otherwise —
//     and kept in memory under a byte cap. Media is never recompressed: a PNG
//     or a woff2 is already as small as it gets.
//
//  2. REVALIDATION WAS BY CLOCK ONLY. Every /src file is `no-cache` on purpose
//     (a refresh is the new code, index.html says why), and the only validator
//     was Last-Modified — which a deploy resets on EVERY file, because a fresh
//     checkout stamps them all with the checkout time. So each deploy re-sent
//     all 2.7MB to everyone, changed or not. A strong ETag is a hash of the
//     content: a file the deploy did not touch still answers 304.
//
//  3. THE IMPORT GRAPH WAS DISCOVERED FIVE ROUNDS DEEP. The browser cannot ask
//     for body.js until it has main.js, for three until it has body.js, and so
//     on: 24 modules, then 18, 18, 2 — five serial round trips of conditional
//     requests before main.js can run, on every launch (the desktop app loads
//     the live site, so it pays this too). The server knows the whole graph,
//     so it says so up front: <link rel="modulepreload"> for every module of
//     the static graph, injected into index.html as it is served. One round.
//     Links are not scripts, so the page's inline-script CSP hashes (computed
//     at serve time from the same HTML) do not move.

import { createHash } from 'node:crypto';
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, sep } from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';

const brotli = promisify(zlib.brotliCompress);
const gzip = promisify(zlib.gzip);

// --- which files, which encoding --------------------------------------------

// Text, and what is laid out to be squeezed here (.pack: src/game/city/pack.js). Everything else the site serves (png, jpg,
// webp, gif, ico, woff2) is a compressed format already; squeezing it again costs CPU for nothing.
export const COMPRESSIBLE = new Set(['.js', '.mjs', '.css', '.html', '.json', '.svg', '.txt', '.md', '.webmanifest', '.wasm', '.pack']);
// Below this the encoding's own framing eats the saving (and a 304 is smaller
// still), so tiny files go as they are.
export const MIN_COMPRESS_BYTES = 1024;

// Accept-Encoding → 'br' | 'gzip' | null. Honours q=0 ("not this one") and '*'.
// Chrome only offers br over HTTPS, so http://localhost gets gzip; the live
// site and the desktop app (which loads the live site) get brotli.
export function negotiate(header) {
  const q = new Map();
  for (const part of String(header || '').toLowerCase().split(',')) {
    const [name, ...params] = part.split(';').map((s) => s.trim());
    if (!name) continue;
    let v = 1;
    for (const p of params) { const m = /^q=([0-9.]+)$/.exec(p); if (m) v = Number(m[1]); }
    q.set(name, v);
  }
  const takes = (enc) => (q.has(enc) ? q.get(enc) > 0 : (q.get('*') || 0) > 0);
  return takes('br') ? 'br' : takes('gzip') ? 'gzip' : null;
}

// --- validators ---------------------------------------------------------------

// A strong ETag is the content's hash — hex, so it can never itself end in the
// '-br' / '-gz' marks below. 128 bits is far past any collision worth fearing.
export const etagOf = (buf) => `"${createHash('sha256').update(buf).digest('hex').slice(0, 32)}"`;

// Each encoding is its own representation, so it carries its own tag (a strong
// ETag promises identical bytes, and brotli bytes are not gzip bytes — nor are
// quick brotli bytes the same as best brotli bytes, hence '-br5' below).
export const tagFor = (etag, enc, quick = false) => (enc ? etag.slice(0, -1) + (enc === 'br' ? (quick ? '-br5"' : '-br"') : '-gz"') : etag);

// Is the copy the browser holds still good? If-None-Match wins over
// If-Modified-Since whenever both are sent (RFC 9110 §13.1.3), and it matches
// weakly: the W/ a proxy may add, and ANY encoding of the same content, count
// (the base is hex, so whatever follows a '-' is the encoding's mark).
// Returns the tag to answer the 304 with (the one the browser holds), or null.
export function notModified(req, etag, lastModMs) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return null;
  const inm = req.headers['if-none-match'];
  if (inm) {
    if (inm.trim() === '*') return etag;
    for (const raw of inm.split(',')) {
      const t = raw.trim().replace(/^W\//, '');
      if (t.replace(/-[a-z0-9]+"$/, '"') === etag) return t;
    }
    return null;
  }
  const ims = req.headers['if-modified-since'];
  if (ims && new Date(ims).getTime() >= Math.floor(lastModMs / 1000) * 1000) return etag;
  return null;
}

// ONE BYTE RANGE OF A FILE, as a media player asks for it (the /media route in
// server.mjs). Safari and every iOS browser open a video or a sound by asking
// for its first two bytes (`Range: bytes=0-1`) and will not play what cannot
// answer with a 206 (audit, 2026-10-08). Returns null (send the whole file),
// { start, end } (inclusive), or 'unsatisfiable' (a 416).
// Only one range, in its three forms: `a-b`, `a-` (to the end) and `-n` (the
// last n bytes); an end past the file is cut to it. Several ranges, another
// unit, or anything unreadable is answered with the whole file, which a server
// may always do (RFC 9110 §14.2). A range that starts past the end, ends
// before it starts, or asks for the last zero bytes is a 416.
export function byteRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header || '').trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  let start, end;
  if (m[1] === '') {
    const n = Number(m[2]);
    if (n === 0) return 'unsatisfiable';
    start = Math.max(0, size - n);
    end = size - 1;
  } else {
    start = Number(m[1]);
    if (m[2] !== '' && Number(m[2]) < start) return 'unsatisfiable';
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start >= size || start > end) return 'unsatisfiable';
  return { start, end };
}

// What is known about a file on disk: its tag, remembered per (path, mtime,
// size) so a warm file costs one stat and no read. On a miss the bytes just
// read come back too, so the caller does not read them twice.
const known = new Map();
const KNOWN_MAX = 4096;
export async function describe(filePath, st) {
  const k = known.get(filePath);
  if (k && k.mtimeMs === st.mtimeMs && k.size === st.size) return { etag: k.etag, data: null };
  const data = await readFile(filePath);
  const etag = etagOf(data);
  known.delete(filePath);
  known.set(filePath, { mtimeMs: st.mtimeMs, size: st.size, etag });
  if (known.size > KNOWN_MAX) known.delete(known.keys().next().value);
  return { etag, data };
}

// --- compressed copies, in memory -------------------------------------------

// Keyed by content hash + encoding, least-recently-used out first. Each entry
// is { buf, tag }: the bytes and the ETag that names exactly those bytes. The
// whole site compresses to a few MB per encoding, so the cap is a guard against
// a pathological tree, not a working limit.
const CACHE_BYTES = Number(process.env.STATIC_CACHE_BYTES) || 32 * 1024 * 1024;
const variants = new Map();
let variantBytes = 0;
const inflight = new Map();

// Brotli at its best (quality 11) is slow: 2.2s for three.module.js on this
// machine, where quality 5 takes 36ms for a file 16% larger (233KB vs 201KB).
// So the first request after a deploy gets quality 5 at once, and quality 11
// is worked out behind it, one file at a time (one thread of the pool, never
// all four: logins hash passwords on the same pool), and swapped in when done.
// gzip at level 9 costs 54ms on the same file and is within 0.4% of level 6.
// Over the whole boot graph (65 files, 2.4MB) quality 11 is 640KB against
// quality 5's 722KB, and costs about 7s of one core after every restart. On a
// small instance one busy core IS the machine, so the polisher rests as long
// as it worked after each file: at most half a core, and the requests that
// arrive meanwhile keep the other half.
const rest = (ms) => new Promise((r) => setTimeout(r, ms));
const hints = (n) => ({ [zlib.constants.BROTLI_PARAM_SIZE_HINT]: n, [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT });
const BR_QUICK = (n) => ({ params: { ...hints(n), [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } });
const BR_BEST = (n) => ({ params: { ...hints(n), [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } });
const GZIP = { level: 9 };
let polishing = Promise.resolve();
// The vision engine (src/vendor/tasks-vision@1.0.1, 2026-11-05) is 11.76 MB of
// wasm: quality 5 makes it 2.86 MB in about 0.2 s (jsDelivr sent 3.05 MB), and
// quality 11 2.40 MB in about 19 s of a core, which on this server would come
// after every restart, for each engine. A file this large keeps its quick copy.
export const POLISH_MAX = 4 * 1024 * 1024;

function keep(key, entry) {
  const old = variants.get(key);
  if (old) { variantBytes -= old.buf.length; variants.delete(key); }
  variants.set(key, entry);
  variantBytes += entry.buf.length;
  for (const [k, v] of variants) {
    if (variantBytes <= CACHE_BYTES || k === key) break;
    variants.delete(k);
    variantBytes -= v.buf.length;
  }
}

// The compressed copy already in memory, if there is one (and mark it used).
export function cached(etag, enc) {
  const key = etag + enc;
  const entry = variants.get(key);
  if (entry) { variants.delete(key); variants.set(key, entry); }
  return entry || null;
}

// A RUSH (25 Dec 2026). Two hundred people at the door in five seconds waited some twenty, and hardly for this server's
// own work: every file asked the disk whether it had changed, those questions share four threads with the hashing of
// passwords, and so the door stood behind everybody who was signing up. What is sent again and again is now sent from
// memory and asks the disk nothing.
//   - A file asked for by the name of what is in it (byName below) cannot have changed: once it has gone out by that name
//     it goes out again at once, before anything else about the request is looked at. Only what the whole handler has
//     answered is ever remembered here, so nothing it refuses can be had this way.
//   - What the disk said of any other file holds for a minute on the live server, where a deploy is a new server; anywhere
//     else it is asked every time, as before.
//   - A small picture or a typeface is kept as it is, beside the squeezed copies and under the same cap.
export const RECHECK_FILES_MS = Number(process.env.STATIC_RECHECK_MS) || (process.env.RENDER ? 60000 : 0);
export const RAW_MAX = 512 * 1024;
const NAMED = /^\/[\w./-]+\?v=[0-9a-f]{8}$/, SENT_MAX = 4096, sent = new Map(), told = new Map();
const room = (map) => { if (map.size > SENT_MAX) map.delete(map.keys().next().value); };
/** What went out for this address the last time, if it is one that cannot change: { buf, headers }, or null. */
export function again(req) {
  if (req.method !== 'GET' || !NAMED.test(req.url || '') || req.headers['if-none-match'] || req.headers['if-modified-since']) return null;
  const enc = negotiate(req.headers['accept-encoding']), s = sent.get(`${req.url} ${enc}`), out = s && cached(s.etag, enc || 'raw');
  return out ? { buf: out.buf, headers: { ...s.headers, ETag: out.tag, 'Content-Length': out.buf.length } } : null;
}
/** The handler has just answered `req` with this, for good. enc: what its bytes are kept under (null: as they are). */
export function sentAs(req, enc, etag, headers) {
  if (req.method !== 'GET' || !NAMED.test(req.url || '') || (enc || null) !== negotiate(req.headers['accept-encoding'])) return;
  sent.set(`${req.url} ${enc || null}`, { etag, headers }); room(sent);
}
/** What the disk says of a file: asked again only when RECHECK_FILES_MS have gone by. */
export async function statOf(path) {
  const t = told.get(path); if (t && Date.now() - t.at < RECHECK_FILES_MS) return t.st;
  const st = await stat(path); if (RECHECK_FILES_MS > 0) { told.delete(path); told.set(path, { st, at: Date.now() }); room(told); } return st;
}
/** A small file as it is, kept: { buf, tag }. */
export function asItIs(data, etag) { const entry = { buf: data, tag: etag }; if (data.length <= RAW_MAX) keep(etag + 'raw', entry); return entry; }

// `data` compressed as `enc` → { buf, tag }, made once per content and shared
// by every request that arrives while it is being made.
export function encoded(data, etag, enc) {
  const hit = cached(etag, enc);
  if (hit) return Promise.resolve(hit);
  const key = etag + enc;
  if (inflight.has(key)) return inflight.get(key);
  const quick = enc === 'br';
  const p = (quick ? brotli(data, BR_QUICK(data.length)) : gzip(data, GZIP))
    .then((buf) => {
      const entry = { buf, tag: tagFor(etag, enc, quick) };
      keep(key, entry);
      if (quick && data.length <= POLISH_MAX) {
        polishing = polishing
          .then(async () => {
            if (variants.get(key) !== entry) return; // evicted or replaced meanwhile: nothing to polish
            const t0 = performance.now();
            const best = await brotli(data, BR_BEST(data.length));
            if (variants.get(key) === entry && best.length < buf.length) keep(key, { buf: best, tag: tagFor(etag, enc) });
            await rest(performance.now() - t0);
          })
          .catch(() => { /* the quick copy stands */ });
      }
      return entry;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

// For tests and the smoke: wait until every best-quality copy has been made.
export const settled = () => polishing;

// --- the module graph ----------------------------------------------------------

// A copy of `src` in which every comment and the inside of every string,
// template and regex literal is blanked to spaces, keeping every offset. What
// is left is only code, so an `import x from 'y'` written in a comment or a
// prompt string cannot pass for a real one, and the offsets still point into
// `src` to read the specifier itself.
//
// Regex literals are told from division by the token before them, the usual
// way: after an operator, an opening bracket or a keyword like `return` a
// slash starts a regex; after a name, a number or a closing bracket it
// divides. Strings stop at a line end, so a misjudged slash costs one line at
// most — and a missed import only costs a preload (the browser still finds it).
const KEYWORDS_BEFORE_EXPR = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);
// Character classes by code, not by regex: this runs over 2.7MB on the first
// page load after a boot (three alone is 1.27MB), and a regex test per
// character made that walk 220ms; a table makes it a few tens.
const IDENT = new Uint8Array(128);
for (let c = 0; c < 128; c++) IDENT[c] = /[\w$]/.test(String.fromCharCode(c)) ? 1 : 0;
// Non-ASCII letters may name things too; the non-ASCII spaces may not.
const isIdent = (code) => (code < 128 ? IDENT[code] === 1 : code > 0xa0 && code !== 0xfeff && code !== 0x2028 && code !== 0x2029);
const isSpace = (code) => code === 32 || (code >= 9 && code <= 13) || code === 0xa0 || code === 0xfeff || code === 0x2028 || code === 0x2029;
const DIVIDES_AFTER = new Set([')', ']', '}', '`', '"', "'"].map((c) => c.charCodeAt(0)));
const [SLASH, STAR, BACKSLASH, BACKTICK, DOLLAR, LBRACE, RBRACE, LBRACKET, RBRACKET, DQUOTE, SQUOTE, NL] =
  ['/', '*', '\\', '`', '$', '{', '}', '[', ']', '"', "'", '\n'].map((c) => c.charCodeAt(0));

export function maskSource(src, comments = null) {   // comments: an array to be given where each one is, [from, to]
  const n = src.length;
  const out = [];
  let last = 0;
  const blank = (a, b) => { if (b > a) { out.push(src.slice(last, a), ' '.repeat(b - a)); last = b; } };
  const braces = []; // one depth counter per open `${`, innermost last
  let prev = 0;      // code of the last significant character of code (0: none yet)
  let word = '';     // last name or keyword, if the last token was one
  let i = 0;
  const template = () => { // i is just inside a template's literal text
    const start = i;
    while (i < n) {
      const c = src.charCodeAt(i);
      if (c === BACKSLASH) { i += 2; continue; }
      if (c === BACKTICK) { blank(start, i); i += 1; return; }
      if (c === DOLLAR && src.charCodeAt(i + 1) === LBRACE) { blank(start, i); braces.push(0); i += 2; return; }
      i += 1;
    }
    blank(start, n);
  };
  while (i < n) {
    const c = src.charCodeAt(i);
    if (c === SLASH) {
      const d = src.charCodeAt(i + 1);
      if (d === SLASH) { let e = src.indexOf('\n', i); if (e < 0) e = n; comments?.push([i, e]); blank(i, e); i = e; continue; }
      if (d === STAR) { let e = src.indexOf('*/', i + 2); e = e < 0 ? n : e + 2; comments?.push([i, e]); blank(i, e); i = e; continue; }
      if (prev === 0 || (isIdent(prev) ? KEYWORDS_BEFORE_EXPR.has(word) : !DIVIDES_AFTER.has(prev))) {
        let j = i + 1;
        let cls = false;
        while (j < n) {
          const ch = src.charCodeAt(j);
          if (ch === NL) break;
          if (ch === BACKSLASH) { j += 2; continue; }
          if (cls) { if (ch === RBRACKET) cls = false; } else if (ch === LBRACKET) cls = true; else if (ch === SLASH) break;
          j += 1;
        }
        blank(i + 1, Math.min(j, n)); i = j + 1; prev = SLASH; word = '';
        continue;
      }
    } else if (c === DQUOTE || c === SQUOTE) {
      let j = i + 1;
      while (j < n) {
        const ch = src.charCodeAt(j);
        if (ch === c || ch === NL) break;
        j += ch === BACKSLASH ? 2 : 1;
      }
      blank(i + 1, Math.min(j, n)); i = j + 1; prev = c; word = '';
      continue;
    } else if (c === BACKTICK) {
      i += 1; template(); prev = BACKTICK; word = '';
      continue;
    } else if (isIdent(c)) {
      let j = i + 1;
      while (j < n && isIdent(src.charCodeAt(j))) j += 1;
      word = src.slice(i, j); prev = src.charCodeAt(j - 1); i = j;
      continue;
    } else if (braces.length && c === LBRACE) {
      braces[braces.length - 1] += 1;
    } else if (braces.length && c === RBRACE) {
      if (braces[braces.length - 1] === 0) { braces.pop(); i += 1; template(); prev = BACKTICK; word = ''; continue; }
      braces[braces.length - 1] -= 1;
    }
    if (!isSpace(c)) { prev = c; word = ''; }
    i += 1;
  }
  out.push(src.slice(last));
  return out.join('');
}

// WHAT TRAVELS WITHOUT ITS COMMENTS (24 Dec 2026). This source is written to be read, and its notes were a third of the
// code's weight and half the stylesheet's, sent to every phone: 11 seconds of black on a slow one. They stay in the
// files and on GitHub, and in what is sent to anything that asks for the file uncompressed; only the compressed copies
// go without. Lines keep their numbers, so an error still says where it was. A licence (/*! … or @license) always goes.
export function light(data, ext) {
  const src = data.toString('utf8');
  if (ext === '.css') {
    return Buffer.from(src.replace(/"(?:[^"\\\n]|\\[\s\S])*"|'(?:[^'\\\n]|\\[\s\S])*'|url\([^)"']*\)|\/\*(?!!)[\s\S]*?\*\//g, (m, at) =>
      (!m.startsWith('/*') || /@license|@preserve/.test(m) ? m : /\s/.test(src[at - 1] || ' ') || /\s/.test(src[at + m.length] || ' ') ? '\n'.repeat(m.split('\n').length - 1) : '/**/')));
  }
  const spans = []; maskSource(src, spans);
  let out = '', last = 0;
  for (const [a, b] of spans) {
    const c = src.slice(a, b);
    if (/^\/\*!|@license|@preserve|[#@] source(?:Mapping)?URL/.test(c)) continue;
    out += src.slice(last, a).replace(/[ \t]+$/, '') + (c.startsWith('/*') ? '\n'.repeat(c.split('\n').length - 1) || ' ' : '');
    last = b;
  }
  return Buffer.from(out + src.slice(last));
}

// The specifiers of a module's STATIC imports and re-exports, in order:
//   import x from 'a'   import { y } from 'b'   import * as z from 'c'
//   import 'd'          export * from 'e'       export { w } from 'f'
// Never import('…') (dynamic: loaded on use, and preloading it would undo the
// point of making it lazy) and never import.meta.
const STATIC_IMPORT = /(?<![\w$.])(?:import(?![\w$])\s*(?:[\w$*{}\s,]+?\s*from\s*)?|export(?![\w$])\s*(?:\*\s*(?:as\s+[\w$]+\s*)?|\{[^}]*\}\s*)from\s*)(["'])/g;
export function staticImports(src) {
  const code = maskSource(src);
  const out = [];
  STATIC_IMPORT.lastIndex = 0;
  let m;
  while ((m = STATIC_IMPORT.exec(code))) {
    const open = m.index + m[0].length - 1;
    const close = code.indexOf(m[1], open + 1);
    if (close < 0) break;
    out.push(src.slice(open + 1, close));
    STATIC_IMPORT.lastIndex = close + 1;
  }
  return out;
}

// The page's importmap ({} when there is none, or it does not parse).
export function importMapOf(html) {
  const m = /<script\s+type=["']importmap["'][^>]*>([\s\S]*?)<\/script>/i.exec(html);
  if (!m) return {};
  try { const j = JSON.parse(m[1]); return j && typeof j.imports === 'object' && j.imports ? j.imports : {}; } catch { return {}; }
}

// The page's module entry points: <script type="module" src="…">, as paths.
export function moduleEntries(html) {
  const out = [];
  for (const m of String(html).matchAll(/<script\b([^>]*)>/gi)) {
    const attrs = m[1];
    const src = /\bsrc=["']([^"']+)["']/i.exec(attrs);
    if (src && /\btype=["']?module["']?/i.test(attrs)) out.push(new URL(src[1], 'http://self/').pathname);
  }
  // …and the one the doorstep imports itself, once the card has its files
  for (const m of String(html).matchAll(/<link rel="y3k-house" href="([^"]+)"/g)) out.push(new URL(m[1], 'http://self/').pathname);
  return out;
}

// A specifier, as the browser would resolve it from the module at `parent` —
// relative, absolute, or bare through the importmap (an exact key first, else
// the longest key ending in '/' that prefixes it). Another origin → null.
export function resolveSpecifier(spec, parent, imports = {}) {
  let target = spec;
  if (!/^(\.{1,2}\/|\/)/.test(spec)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(spec)) return null; // a URL: another origin, or data:
    let key = Object.hasOwn(imports, spec) ? spec : null;
    if (!key) for (const k of Object.keys(imports)) if (k.endsWith('/') && spec.startsWith(k) && (!key || k.length > key.length)) key = k;
    if (!key || typeof imports[key] !== 'string') return null;
    target = imports[key] + spec.slice(key.length);
    parent = '/';
  }
  const u = new URL(target, 'http://self' + parent);
  return u.host === 'self' ? u.pathname : null;
}

// Imports per module file, remembered per (mtime, size).
const importsMemo = new Map();
async function importsOf(abs) {
  const st = await stat(abs);
  const m = importsMemo.get(abs);
  if (m && m.mtimeMs === st.mtimeMs && m.size === st.size) return m;
  const e = { mtimeMs: st.mtimeMs, size: st.size, specs: staticImports(await readFile(abs, 'utf8')) };
  importsMemo.set(abs, e);
  return e;
}

// Every module the page loads before it can run, breadth first from its entry
// scripts. Only files the site serves as client code count: under src/, .js or
// .mjs, present on disk. Returns the URL paths and each file's (mtime, size),
// which is how a later request knows whether the walk still holds.
export async function moduleGraph(root, html) {
  const imports = importMapOf(html);
  const srcDir = join(root, 'src') + sep;
  const seen = new Set();
  const paths = [];
  const deps = [];
  // Entry by entry: the first one's modules are listed before any of the next's (index.html: the doorstep, then the house),
  // and `first` says how many they are.
  let first = 0;
  for (const entry of moduleEntries(html)) {
  let queue = [entry];
  while (queue.length) {
    // One level at a time, read in parallel, kept in discovery order.
    const level = [];
    for (const p of queue) {
      if (seen.has(p)) continue;
      seen.add(p);
      if (!/\.m?js$/.test(p)) continue;
      let abs;
      try { abs = join(root, decodeURIComponent(p)); } catch { continue; }
      if (abs.startsWith(srcDir)) level.push([p, abs]);
    }
    // a missing file is skipped: the browser will 404 it on its own
    const infos = await Promise.all(level.map(([, abs]) => importsOf(abs).catch(() => null)));
    const next = [];
    level.forEach(([p, abs], k) => {
      const info = infos[k];
      if (!info) return;
      paths.push(p);
      deps.push([abs, info.mtimeMs, info.size]);
      for (const s of info.specs) { const r = resolveSpecifier(s, p, imports); if (r && !seen.has(r)) next.push(r); }
    });
    queue = next;
  }
  first ||= paths.length;
  }
  return { paths, deps, first };
}

const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export function injectPreloads(html, paths, first = paths.length) {
  const head = /<\/head>/i.exec(html);
  if (!paths.length || !head) return html;
  // The first `first` are asked for at once. The rest are only named: over HTTP/2 a browser takes every file it asks for
  // side by side, and what it said was less urgent took its share all the same (measured on the live site, 24 Dec 2026:
  // the card's 100 KB came in at 5.2 s among 129 files). src/doorstep.js makes them preloads when the card has its own.
  const links = paths.map((p, i) => `  <link rel="${i < first ? 'modulepreload' : 'y3k-later'}" href="${attr(p)}" />\n`).join('');
  const note = '  <!-- The static import graph of this page, listed by the server (delivery.mjs) so every module is asked for at once. -->\n';
  // NEVER AHEAD OF THE IMPORTMAP. Once any module fetch has started, a map
  // parsed after it is refused (Chrome before 133, and browsers that follow
  // the older single-map rule), and then every bare 'three' import fails and
  // the page is dead. The map sits above </head> today; if an edit ever moves
  // it below, the links follow it rather than precede it.
  const map = /<script\s+type=["']importmap["'][^>]*>[\s\S]*?<\/script>/i.exec(html);
  if (map && map.index > head.index) {
    const at = map.index + map[0].length;
    return `${html.slice(0, at)}\n${note}${links}${html.slice(at)}`;
  }
  return `${html.slice(0, head.index)}${note}${links}${html.slice(head.index)}`;
}

// --- a second visit --------------------------------------------------------------
//
// EACH FILE BY WHAT IS IN IT (25 Dec 2026). A second visit asked this server about every file it already had, some 165
// questions each answered "unchanged", before the house could open; and on a small server two hundred people at one door
// waited on those questions most of all. Now the page names each of its files with the first letters of its content's hash
// (`/src/main.js?v=1a2b3c4d`), and a file asked for by its right name may be kept for good: a second visit asks for the
// page and for what has changed since. The names reach every import, early or late, through the page's importmap, so the
// source is written as it was. A browser without importmaps, a worker, or a name from before a deploy gets the file as
// always, asked about each time.
const NAME = 8;
export const nameOf = (etag) => String(etag).replace(/^W\//, '').replace(/"/g, '').slice(0, NAME);
/** May this file be kept for good? Only when it was asked for by the name of what it is now. */
export const byName = (search, etag) => { const v = /[?&]v=([\w-]+)/.exec(search || ''); return !!v && v[1] === nameOf(etag); };

// every file of the site's own code under src/: [its path, where it is]
async function ownCode(root) {
  const out = [], walk = async (dir, at) => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      if (e.name[0] === '.' || e.name === 'vendor' || e.name === 'node_modules') continue;
      if (e.isDirectory()) await walk(join(dir, e.name), `${at}${e.name}/`); else if (/\.m?js$/.test(e.name)) out.push([at + e.name, join(dir, e.name)]);
    }
  };
  await walk(join(root, 'src'), '/src/'); return out.sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

/** `html` with every file of `names` ({ path: name }) asked for by its name: in its tags, and for every import. */
export function namedPage(html, names) {
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), to = (p) => (own(names, p) ? `${p}?v=${names[p]}` : null);
  const map = /<script\s+type=["']importmap["'][^>]*>([\s\S]*?)<\/script>/i.exec(html); if (!map) return html;
  const imports = { ...importMapOf(html) }; for (const p of Object.keys(names)) if (/\.m?js$/.test(p)) imports[p] = to(p);
  const tags = (part) => part.replace(/<(?:script|link)\b[^>]*>/gi, (tag) => (/rel=["']y3k-house/.test(tag) ? tag : tag.replace(/\b(src|href)=(["'])([^"'?#]+)\2/i, (all, k, q, v) => { const n = to(v[0] === '/' ? v : '/' + v); return n && !/^[a-z]+:|^\/\//i.test(v) ? `${k}=${q}${n}${q}` : all; })));
  const at = map.index, end = at + map[0].length;
  return `${tags(html.slice(0, at))}<script type="importmap">${JSON.stringify({ imports })}</script>${tags(html.slice(end))}`;
}

// --- the app shell ----------------------------------------------------------------

// index.html as served: the file plus its preload list. Walked once, then
// trusted until index.html or any module in the graph changes (re-checked by
// stat at most once a second — a burst of page loads costs one check). Its
// ETag is the served bytes' hash, so an edit that leaves the graph alone still
// answers 304; its Last-Modified is the newest of all those files.
// (on the live server a file never changes under it: a deploy is a new server)
const RECHECK_MS = process.env.RENDER ? 60000 : 1000;
let shell = null;
let building = null;
export async function appShell(root, filePath, st) {
  const s = shell;
  if (s && s.file === filePath && s.mtimeMs === st.mtimeMs && s.size === st.size) {
    if (Date.now() - s.checked < RECHECK_MS) return s;
    const same = await Promise.all(s.deps.map(([abs, m, z]) => stat(abs).then((x) => x.mtimeMs === m && x.size === z, () => false)));
    if (same.every(Boolean)) { s.checked = Date.now(); return s; }
  }
  if (building) return building;
  building = (async () => {
    const raw = await readFile(filePath, 'utf8');
    let graph = { paths: [], deps: [] };
    try { graph = await moduleGraph(root, raw); } catch (e) {
      // A preload list is an optimisation; the page must never fail for it.
      console.error('[static] module graph walk failed; serving index.html without preloads:', e.message);
    }
    let page = injectPreloads(raw, graph.paths, graph.first), deps = graph.deps;
    try {
      const names = {}, seen = [];
      for (const [p, abs] of [...await ownCode(root), ['/styles.css', join(root, 'styles.css')]]) { const st = await stat(abs); names[p] = nameOf((await describe(abs, st)).etag); seen.push([abs, st.mtimeMs, st.size]); }
      page = namedPage(page, names); deps = [...deps.filter(([a]) => !seen.some(([b]) => a === b)), ...seen];
    } catch (e) { console.error('[static] the files could not be named; the page goes out as it is written:', e.message); }
    const html = Buffer.from(page);
    shell = {
      file: filePath, mtimeMs: st.mtimeMs, size: st.size, checked: Date.now(),
      deps, preloads: graph.paths, html, etag: etagOf(html),
      lastModMs: Math.max(st.mtimeMs, ...deps.map((d) => d[1])),
    };
    return shell;
  })().finally(() => { building = null; });
  return building;
}
