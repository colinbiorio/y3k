// A PICTURE, SHOWN IN THE CONVERSATION (0.3.64). Colin, 23 Dec 2026, of the work done here: "it'd be nice to know how
// things look". Until now the coder could only say a path: the page draws a picture written in a reply as a link, and
// a picture a tool looked at was the coder's alone. With its `show` tool (orb.mjs) the coder names a picture file; the
// engine checks that it is one, keeps a copy of it in its own folder, and the conversation's page asks for that copy
// by a name only the engine made (`picture.get`, engine.mjs).
//   - Only a picture: png, jpeg, gif or webp, told by its first bytes and never by its name, PIC_BYTES at most.
//     Nothing else on a disk can be read this way: a page never names a path, and the coder is handed nothing of a
//     file back. Of a picture it is told its size and measure. Of anything else it is given one answer, the same for
//     a file that is not there, a folder, a file it may not read and one that is no picture: the tool is not a way
//     to ask what is on a disk, which its coder asks with its own tools and the person's leave.
//   - A copy, so that what was shown stays what was shown: a screenshot is written over by the next one.
//   - Kept for the account its conversation belongs to: another account's page is refused it, by the rule the engine
//     has for a conversation (engine.mjs handle); a conversation of no account's is for any page paired here.
//   - Bounded: PICS_MOST of them and PICS_BYTES in all, each for PICS_MS. The oldest go first, when a new one is
//     kept, and only files this module named itself are ever taken away.
//   - Nothing leaves the computer: the page draws it and sends it nowhere.
// THE PERSON'S OWN PICTURES, TOO (0.3.65). One they put in a message was a count in the conversation ("2 images"),
// and gone from it once the page was opened again. The engine keeps those the same way (keepBytes: the first few of a
// message, engine.mjs), so the conversation draws them in the person's own words, by the same names and the same rule.
import { closeSync, constants, fstatSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { isAbsolute, join, resolve } from 'node:path';

export const PIC_BYTES = 8 * 1024 * 1024;
export const PICS_MOST = 200, PICS_BYTES = 100 * 1024 * 1024, PICS_MS = 30 * 24 * 3600 * 1000;   // (a disk may be nearly full)
export const PIC_TYPES = { png: 'image/png', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
// a file of this module's own: <its name>.<whose, or 0>.<its kind>
const OWN = /^([a-f0-9]{16})\.([a-f0-9]{24}|0)\.(png|jpeg|gif|webp)$/;
const ID = /^[a-f0-9]{16}$/;

const at = (b, i, bytes) => b.length >= i + bytes.length && bytes.every((x, k) => b[i + k] === x);
const str = (s) => [...s].map((c) => c.charCodeAt(0));

// Which kind of picture these bytes begin, or null. (An SVG is words, and can carry a script: never one of these.)
export function sniff(b) {
  if (!b || b.length < 12) return null;
  if (at(b, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (at(b, 0, [0xff, 0xd8, 0xff])) return 'jpeg';
  if (at(b, 0, str('GIF87a')) || at(b, 0, str('GIF89a'))) return 'gif';
  if (at(b, 0, str('RIFF')) && at(b, 8, str('WEBP'))) return 'webp';
  return null;
}

// How wide and how tall, read from its head: { w, h }, or null where it does not say (never a reason to refuse one).
export function sizeOf(b, kind = sniff(b)) {
  try {
    let w = 0, h = 0;
    if (kind === 'png' && b.length >= 24 && at(b, 12, str('IHDR'))) { w = b.readUInt32BE(16); h = b.readUInt32BE(20); }
    else if (kind === 'gif' && b.length >= 10) { w = b.readUInt16LE(6); h = b.readUInt16LE(8); }
    else if (kind === 'webp' && b.length >= 30) {
      if (at(b, 12, str('VP8 '))) { w = b.readUInt16LE(26) & 0x3fff; h = b.readUInt16LE(28) & 0x3fff; }
      else if (at(b, 12, str('VP8L'))) { w = 1 + (((b[22] & 0x3f) << 8) | b[21]); h = 1 + (((b[24] & 0x0f) << 10) | (b[23] << 2) | ((b[22] & 0xc0) >> 6)); }
      else if (at(b, 12, str('VP8X'))) { w = 1 + b.readUIntLE(24, 3); h = 1 + b.readUIntLE(27, 3); }
    } else if (kind === 'jpeg') {
      // its parts, one after another, until the one that says the frame (SOF0-SOF15, but for the three that are tables)
      for (let i = 2; i + 9 < b.length;) {
        if (b[i] !== 0xff) break;
        const m = b[i + 1];
        if (m === 0xff) { i += 1; continue; }                                  // (padding)
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) { h = b.readUInt16BE(i + 5); w = b.readUInt16BE(i + 7); break; }
        if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) { i += 2; continue; }   // (parts with no length)
        if (m === 0xda || m === 0xd9) break;                                    // (the picture itself begins: no frame was said)
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
    return w > 0 && h > 0 && w <= 100000 && h <= 100000 ? { w, h } : null;
  } catch { return null; }
}

// (the one answer for what is not a picture this can show: see the head of this file)
const NONE = 'there is no png, jpg, gif or webp picture at that path that can be read (a picture is told by its first bytes, not by its name)';
const tooBig = (size, most) => `it is ${mb(size)}, and a picture shown here is ${mb(most)} at most: make a smaller copy of it and show that`;
const readInto = (fd, buf) => { let n = 0; while (n < buf.length) { const r = readSync(fd, buf, n, buf.length - n, n); if (!r) break; n += r; } return buf.subarray(0, n); };

const mb = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const sizeSaid = mb;

// keep({ path, cwd, ownerH }) → { ok, id, kind, bytes, w?, h? } | { ok: false, why }
// keepBytes(buf, ownerH)      → the same, for a picture already in hand
// get(id, ownerH)             → { ok, type, data (base64), bytes } | { ok: false, code, error }
export function createShow({ dir, home = '', now = () => Date.now(), picBytes = PIC_BYTES, most = PICS_MOST, mostBytes = PICS_BYTES, keepMs = PICS_MS } = {}) {
  const mine = () => {
    let names = [];
    try { names = readdirSync(dir); } catch { return []; }
    const out = [];
    for (const name of names) {
      const m = OWN.exec(name);
      if (!m) continue;
      try { const st = statSync(join(dir, name)); if (st.isFile()) out.push({ name, id: m[1], owner: m[2], kind: m[3], bytes: st.size, at: st.mtimeMs }); } catch { /* gone meanwhile */ }
    }
    return out.sort((a, b) => a.at - b.at);
  };
  // the oldest go first: past their time, then past the most there may be, never the one just kept
  function tidy(keepId) {
    const all = mine();
    let n = all.length, sum = all.reduce((s, x) => s + x.bytes, 0);
    const t = now();
    for (const x of all) {
      if (x.id === keepId) continue;
      if (!(t - x.at > keepMs || n > most || sum > mostBytes)) continue;
      try { unlinkSync(join(dir, x.name)); n -= 1; sum -= x.bytes; } catch { /* another time */ }
    }
  }
  function keep({ path, cwd = '', ownerH = null } = {}) {
    let p = String(path || '').trim();
    if (!p || p.includes('\u0000')) return { ok: false, why: 'give the path of the picture file' };
    if (home && (p === '~' || p.startsWith('~/'))) p = join(home, p.slice(1));
    if (!isAbsolute(p)) { if (!cwd) return { ok: false, why: 'give the whole path of the picture file' }; p = resolve(cwd, p); }
    let buf = null, fd = null;
    try {
      // (only ever a file: a pipe or a device is never opened to see, and the opening itself never waits on one)
      if (!statSync(p).isFile()) return { ok: false, why: NONE };
      fd = openSync(p, constants.O_RDONLY | (constants.O_NONBLOCK || 0));
      const st = fstatSync(fd);
      if (!st.isFile()) return { ok: false, why: NONE };
      // its head first: how large a file is is said of a picture only
      if (!sniff(readInto(fd, Buffer.alloc(Math.min(st.size, 32))))) return { ok: false, why: NONE };
      if (st.size > picBytes) return { ok: false, why: tooBig(st.size, picBytes) };
      buf = readInto(fd, Buffer.alloc(st.size));
    } catch { return { ok: false, why: NONE }; } finally { if (fd != null) try { closeSync(fd); } catch { /* closed */ } }
    return keepBytes(buf, ownerH);                                // (what was read whole decides)
  }
  // A picture already in hand (one the person put in a message): the same check, the same copy, the same answer.
  function keepBytes(buf, ownerH = null) {
    if (!Buffer.isBuffer(buf) || buf.length > picBytes) return { ok: false, why: NONE };
    const kind = sniff(buf);
    if (!kind) return { ok: false, why: NONE };
    const id = randomBytes(8).toString('hex');
    const owner = typeof ownerH === 'string' && /^[a-f0-9]{24}$/.test(ownerH) ? ownerH : '0';
    try {
      mkdirSync(dir, { recursive: true, mode: 0o700 });
      const tmp = join(dir, `.${id}.part`);
      writeFileSync(tmp, buf, { mode: 0o600 });
      renameSync(tmp, join(dir, `${id}.${owner}.${kind}`));
    } catch { return { ok: false, why: 'a copy of it could not be kept on this computer' }; }
    tidy(id);
    const size = sizeOf(buf, kind);
    return { ok: true, id, kind, bytes: buf.length, ...(size || {}) };
  }
  function get(id, ownerH = null) {
    if (typeof id !== 'string' || !ID.test(id)) return { ok: false, code: 'invalid', error: 'That is not a picture kept here.' };
    const x = mine().find((f) => f.id === id);
    if (!x) return { ok: false, code: 'gone', error: 'That picture is no longer kept on this computer.' };
    if (x.owner !== '0' && x.owner !== ownerH) return { ok: false, code: 'other-account', error: 'That picture belongs to another account on this site.' };
    let buf;
    try { buf = readFileSync(join(dir, x.name)); } catch { return { ok: false, code: 'gone', error: 'That picture is no longer kept on this computer.' }; }
    // (what it is is told again from what is there now, never from the file's name)
    const kind = buf.length <= picBytes ? sniff(buf) : null;
    if (!kind) return { ok: false, code: 'gone', error: 'That picture is no longer kept on this computer.' };
    return { ok: true, type: PIC_TYPES[kind], data: buf.toString('base64'), bytes: buf.length };
  }
  return { keep, keepBytes, get, list: mine };
}
