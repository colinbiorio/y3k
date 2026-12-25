// A PICTURE, SHOWN IN THE CONVERSATION (y3kode 0.3.64). Run:  node test/code-show.test.mjs
//
// The coder in kode could only say a path: its person never saw what it made. With its `show` tool it names a picture
// file; the engine keeps a copy and the conversation's page asks for that copy by a name only the engine made.
//   What is a picture: png, jpeg, gif or webp, told by its first bytes and never by its name; how wide and tall.
//   The copy: in the engine's own folder, for the person alone; what was shown stays when the file is written over.
//   What is refused, with why: no file, a folder, one too big, something that is not a picture.
//   Asking for it: by the engine's name for it alone; its own account's page gets it and another's does not; a
//   conversation of no account's is for any page paired here; nothing else in the folder is ever given.
//   Bounded: the oldest go first, never the one just kept, and only files it named itself are taken away.
//   The tool: listed for the coder, never for the presence's hands; the words it is answered with.
//   Through the engine: shown from the conversation's folder, asked for by two accounts, and no path in the audit.
import assert from 'node:assert';
import { request } from 'node:http';
import { execFileSync } from 'node:child_process';
import { deflateSync } from 'node:zlib';
import { chmodSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createShow, sniff, sizeOf, PIC_BYTES, PIC_TYPES } from '../y3k-code/show.mjs';
import { createOrb, SHOW_TOOL, SHOW_TOOL_ID, SHOW_MAX, showText } from '../y3k-code/orb.mjs';
import { createStore } from '../y3k-code/store.mjs';
import { createEngine, VERSION, ownerHash } from '../y3k-code/engine.mjs';
import { createPairing } from '../y3k-code/pair.mjs';
import { createHttp } from '../y3k-code/http.mjs';
import { fixedConsent } from '../y3k-code/consent.mjs';
import { validateCommand } from '../y3k-code/protocol.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FAKE = join(ROOT, 'test', 'fakes', 'claude.mjs');
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const rpc = (method, params, id = 1) => ({ jsonrpc: '2.0', id, method, ...(params ? { params } : {}) });
const call = (name, args, id = 1) => rpc('tools/call', { name, arguments: args }, id);
const said = (r) => r.result.content[0].text;
const until = async (fn, what) => { for (let i = 0; i < 400; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 25)); } throw new Error('never: ' + what); };

// --- pictures made here: a real png, and the heads of the other three ---------------------------------------------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function png(w, h, rgb = [40, 120, 200]) {
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type, 'latin1'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body)); return Buffer.concat([len, body, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const row = Buffer.alloc(1 + w * 3); for (let i = 0; i < w * 3; i++) row[1 + i] = rgb[i % 3];
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const gif = (w, h) => { const b = Buffer.alloc(32); b.write('GIF89a', 0, 'latin1'); b.writeUInt16LE(w, 6); b.writeUInt16LE(h, 8); return b; };
const jpeg = (w, h) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]), Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0', 'latin1'),
  Buffer.from([0xff, 0xdb, 0x00, 0x04, 0x00, 0x00]), Buffer.from([0xff, 0xc0, 0x00, 0x11, 0x08, h >> 8, h & 255, w >> 8, w & 255, 0x03]), Buffer.alloc(20)]);
const webpX = (w, h) => { const b = Buffer.alloc(40); b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(32, 4); b.write('WEBP', 8, 'latin1'); b.write('VP8X', 12, 'latin1'); b.writeUInt32LE(10, 16); b.writeUIntLE(w - 1, 24, 3); b.writeUIntLE(h - 1, 27, 3); return b; };
const webpLossy = (w, h) => { const b = Buffer.alloc(40); b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(32, 4); b.write('WEBP', 8, 'latin1'); b.write('VP8 ', 12, 'latin1'); b.writeUInt32LE(20, 16); b[23] = 0x9d; b[24] = 0x01; b[25] = 0x2a; b.writeUInt16LE(w, 26); b.writeUInt16LE(h, 28); return b; };
const webpLossless = (w, h) => { const b = Buffer.alloc(40); b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(32, 4); b.write('WEBP', 8, 'latin1'); b.write('VP8L', 12, 'latin1'); b.writeUInt32LE(20, 16); b[20] = 0x2f;
  const bits = ((w - 1) & 0x3fff) | (((h - 1) & 0x3fff) << 14); b[21] = bits & 255; b[22] = (bits >> 8) & 255; b[23] = (bits >> 16) & 255; b[24] = (bits >> 24) & 255; return b; };

const base = mkdtempSync(join(tmpdir(), 'y3k-code-show-'));
const work = join(base, 'work'), home = join(base, 'home'), kept = join(base, 'kept');
mkdirSync(join(work, 'shots'), { recursive: true }); mkdirSync(home);
const HA = ownerHash('A'.repeat(20) + 'aaaaaaaaaaaa'), HB = ownerHash('B'.repeat(20) + 'bbbbbbbbbbbb');
const DOOR = png(64, 40), WALL = png(30, 20, [200, 60, 60]);
const posix = process.platform !== 'win32';

console.log('what a picture is:');

await ok('told by its first bytes: png, jpeg, gif and webp, each with how wide and tall it is', () => {
  assert.equal(sniff(DOOR), 'png'); assert.deepEqual(sizeOf(DOOR), { w: 64, h: 40 });
  assert.equal(sniff(jpeg(1280, 800)), 'jpeg'); assert.deepEqual(sizeOf(jpeg(1280, 800)), { w: 1280, h: 800 });
  assert.equal(sniff(gif(320, 200)), 'gif'); assert.deepEqual(sizeOf(gif(320, 200)), { w: 320, h: 200 });
  for (const make of [webpX, webpLossy, webpLossless]) { assert.equal(sniff(make(900, 600)), 'webp'); assert.deepEqual(sizeOf(make(900, 600)), { w: 900, h: 600 }, make.name); }
  assert.deepEqual(Object.keys(PIC_TYPES).sort(), ['gif', 'jpeg', 'png', 'webp']);
});

await ok('nothing else is one: words, a page, a drawing in words, a file too short to say; and a head that says no size is still one', () => {
  for (const b of ['just some words, long enough to be read', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', '<!doctype html><html><body>hello</body></html>', '%PDF-1.7 a document, not a picture', '\x89PNG'])
    assert.equal(sniff(Buffer.from(b, 'latin1')), null, b.slice(0, 12));
  assert.equal(sniff(null), null); assert.equal(sniff(Buffer.alloc(0)), null);
  const bare = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xd9]), Buffer.alloc(12)]);
  assert.equal(sniff(bare), 'jpeg'); assert.equal(sizeOf(bare), null);
  assert.equal(sizeOf(Buffer.from('not one at all, by any reading')), null);
});

console.log('\nthe copy:');
const show = createShow({ dir: kept, home });
let doorId = '';

await ok('kept in its own folder, for the person alone, by a name the engine made; found from the folder the coder works in', () => {
  writeFileSync(join(work, 'shots', 'door.png'), DOOR);
  const r = show.keep({ path: 'shots/door.png', cwd: work, ownerH: HA });
  assert.equal(r.ok, true, r.why);
  assert.match(r.id, /^[a-f0-9]{16}$/);
  assert.deepEqual([r.kind, r.bytes, r.w, r.h], ['png', DOOR.length, 64, 40]);
  doorId = r.id;
  assert.deepEqual(readdirSync(kept), [`${r.id}.${HA}.png`], 'nothing of its path or its own name is in the copy\'s');
  assert.ok(readFileSync(join(kept, `${r.id}.${HA}.png`)).equals(DOOR));
  if (posix) { assert.equal(statSync(join(kept, `${r.id}.${HA}.png`)).mode & 0o777, 0o600); assert.equal(statSync(kept).mode & 0o777, 0o700); }
  assert.notEqual(show.keep({ path: 'shots/door.png', cwd: work, ownerH: HA }).id, r.id, 'shown twice, it is two');
});

await ok('what was shown stays what was shown when the file is written over, or gone', () => {
  writeFileSync(join(work, 'shots', 'door.png'), WALL);
  const g = show.get(doorId, HA);
  assert.equal(g.ok, true); assert.equal(g.type, 'image/png'); assert.equal(g.bytes, DOOR.length);
  assert.ok(Buffer.from(g.data, 'base64').equals(DOOR));
  rmSync(join(work, 'shots', 'door.png'));
  assert.ok(Buffer.from(show.get(doorId, HA).data, 'base64').equals(DOOR));
});

await ok('a whole path, and one from the person\'s own folder; a name that lies either way does not decide', () => {
  writeFileSync(join(home, 'photo.jpg'), jpeg(800, 600));
  const h1 = show.keep({ path: '~/photo.jpg', cwd: work, ownerH: HA });
  assert.deepEqual([h1.ok, h1.kind, h1.w, h1.h], [true, 'jpeg', 800, 600]);
  assert.equal(show.keep({ path: join(home, 'photo.jpg'), ownerH: HA }).ok, true, 'a whole path needs no folder');
  writeFileSync(join(work, 'chart.txt'), DOOR);
  assert.equal(show.keep({ path: 'chart.txt', cwd: work, ownerH: HA }).kind, 'png', 'a picture under another name is a picture');
  writeFileSync(join(work, 'words.png'), 'these are words, whatever the name says, and long enough');
  const no = show.keep({ path: 'words.png', cwd: work, ownerH: HA });
  assert.equal(no.ok, false); assert.match(no.why, /^there is no png, jpg, gif or webp picture at that path/);
});

await ok('refused, with why: one too big, a path with nothing to stand on, none at all; and ONE answer for whatever is not a picture, so the tool is no way to ask what is on a disk', () => {
  const n = readdirSync(kept).length;
  // a file that is not there, a folder, a file that is no picture, one too large that is no picture, one that may not
  // be read: the coder cannot tell them apart by what it is told
  const none = show.keep({ path: 'shots/none.png', cwd: work }).why;
  assert.match(none, /^there is no png, jpg, gif or webp picture at that path that can be read/);
  assert.equal(show.keep({ path: 'shots', cwd: work }).why, none, 'a folder');
  assert.equal(show.keep({ path: 'words.png', cwd: work }).why, none, 'a file that is no picture');
  writeFileSync(join(work, 'tiny.png'), Buffer.from([0x89, 0x50]));
  assert.equal(show.keep({ path: 'tiny.png', cwd: work }).why, none, 'one too short to be anything');
  writeFileSync(join(work, 'long.txt'), 'w'.repeat(5000));
  assert.equal(createShow({ dir: kept, home, picBytes: 100 }).keep({ path: 'long.txt', cwd: work }).why, none, 'how large a file is is said of a picture only');
  // (a pipe is never opened to see what it is: the engine would wait on it for ever)
  let piped = false;
  try { execFileSync('mkfifo', [join(work, 'pipe.png')]); piped = true; } catch { /* no mkfifo here */ }
  if (piped) assert.equal(show.keep({ path: 'pipe.png', cwd: work }).why, none, 'a pipe');
  writeFileSync(join(work, 'shut.png'), DOOR);
  chmodSync(join(work, 'shut.png'), 0o000);
  if (process.getuid?.() !== 0) assert.equal(show.keep({ path: 'shut.png', cwd: work }).why, none, 'one that may not be read');
  chmodSync(join(work, 'shut.png'), 0o600);
  const shut = show.keep({ path: 'shut.png', cwd: work });
  assert.equal(shut.ok, true, '(and it is shown once it may be)');
  rmSync(join(kept, readdirSync(kept).find((f) => f.startsWith(shut.id))));
  assert.match(show.keep({ path: 'shots/door.png' }).why, /^give the whole path/);
  assert.match(show.keep({ path: '   ' }).why, /^give the path/);
  assert.match(show.keep({ path: 'a\u0000b.png', cwd: work }).why, /^give the path/);
  const small = createShow({ dir: kept, home, picBytes: 100 });
  writeFileSync(join(work, 'big.png'), png(200, 200, [1, 99, 180]));
  const big = small.keep({ path: 'big.png', cwd: work });
  assert.equal(big.ok, false); assert.match(big.why, /^it is \d+ KB, and a picture shown here is 1 KB at most: make a smaller copy/);
  assert.equal(readdirSync(kept).length, n, 'and nothing was kept of any of them');
  assert.equal(PIC_BYTES, 8 * 1024 * 1024);
});

console.log('\nasking for it:');

await ok('a picture already in hand (one the person put in a message) is kept the same way: told by its first bytes, named by the engine, for its account', () => {
  const n = readdirSync(kept).length;
  const r = show.keepBytes(WALL, HA);
  assert.deepEqual([r.ok, r.kind, r.bytes, r.w, r.h], [true, 'png', WALL.length, 30, 20]);
  assert.match(r.id, /^[a-f0-9]{16}$/);
  assert.equal(readdirSync(kept).length, n + 1);
  assert.ok(Buffer.from(show.get(r.id, HA).data, 'base64').equals(WALL));
  assert.equal(show.get(r.id, HB).code, 'other-account');
  // what is no picture, what is no bytes at all, one too large for a picture here: nothing is kept
  for (const no of [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>'), Buffer.from('words, and nothing else'), Buffer.alloc(0), 'words', null, undefined, { length: 20 }]) {
    assert.equal(show.keepBytes(no, HA).ok, false);
  }
  assert.equal(createShow({ dir: kept, home, picBytes: 40 }).keepBytes(DOOR, HA).ok, false);
  assert.equal(readdirSync(kept).length, n + 1);
  rmSync(join(kept, readdirSync(kept).find((f) => f.startsWith(r.id))));
});

await ok('its own account\'s page gets it; another account\'s, and a page of nobody\'s, do not', () => {
  assert.equal(show.get(doorId, HA).ok, true);
  for (const who of [HB, null, undefined, '', 'x']) {
    const r = show.get(doorId, who);
    assert.deepEqual([r.ok, r.code, r.data], [false, 'other-account', undefined], String(who));
  }
});

await ok('one from a conversation of no account is for any page paired here', () => {
  writeFileSync(join(work, 'free.gif'), gif(10, 10));
  const r = show.keep({ path: 'free.gif', cwd: work, ownerH: null });
  assert.ok(existsSync(join(kept, `${r.id}.0.gif`)));
  for (const who of [HA, HB, null]) assert.equal(show.get(r.id, who).type, 'image/gif');
  assert.ok(existsSync(join(kept, `${show.keep({ path: 'free.gif', cwd: work, ownerH: 'not a hash' }).id}.0.gif`)), 'what is not an account\'s mark is nobody\'s');
});

await ok('only by the engine\'s own name for it: no path, nothing else in the folder, and not a copy that is no longer a picture', () => {
  writeFileSync(join(kept, 'secret.txt'), 'not for a page');
  writeFileSync(join(kept, '0123456789abcdef.txt'), 'nor this');
  writeFileSync(join(kept, `fedcba9876543210.${HA}.svg`), '<svg/>');
  for (const bad of ['../secret', 'secret.txt', '0123456789ABCDEF', '0123456789abcde', '0123456789abcdef0', '', null, 12, `${doorId}.${HA}.png`]) assert.equal(show.get(bad, HA).code, 'invalid', String(bad));
  assert.equal(show.get('0123456789abcdef', HA).code, 'gone');
  assert.equal(show.get('fedcba9876543210', HA).code, 'gone', 'a kind it never keeps is not one of its own');
  const r = show.keep({ path: 'chart.txt', cwd: work, ownerH: HA });
  writeFileSync(join(kept, `${r.id}.${HA}.png`), 'changed under it into words, long enough to be read');
  assert.equal(show.get(r.id, HA).code, 'gone');
});

console.log('\nbounded:');

await ok('the oldest go first, never the one just kept, and only files it named itself are taken away', () => {
  const dir = join(base, 'few');
  const few = createShow({ dir, most: 3 });
  const ids = [];
  for (let i = 0; i < 5; i++) {
    writeFileSync(join(work, `p${i}.png`), png(4 + i, 4));
    if (i === 2) { writeFileSync(join(dir, 'a-note.txt'), 'theirs'); writeFileSync(join(dir, '.0123456789abcdef.part'), 'half'); }
    const r = few.keep({ path: `p${i}.png`, cwd: work, ownerH: HA });
    ids.push(r.id);
    const t = new Date(Date.now() - (10 - i) * 60000);
    utimesSync(join(dir, `${r.id}.${HA}.png`), t, t);
  }
  assert.deepEqual(few.list().map((x) => x.id), ids.slice(2), 'three stay, the newest');
  assert.equal(few.get(ids[0], HA).code, 'gone'); assert.equal(few.get(ids[4], HA).ok, true);
  assert.ok(existsSync(join(dir, 'a-note.txt')) && existsSync(join(dir, '.0123456789abcdef.part')), 'what it did not name is not its to take');
});

await ok('by how much they weigh in all, and by their age', () => {
  const dir = join(base, 'light');
  const one = png(40, 40).length;
  const light = createShow({ dir, mostBytes: one * 2 + 10 });
  const ids = [];
  for (let i = 0; i < 4; i++) {
    writeFileSync(join(work, `q${i}.png`), png(40, 40));
    const r = light.keep({ path: `q${i}.png`, cwd: work });
    ids.push(r.id);
    const t = new Date(Date.now() - (10 - i) * 60000);
    utimesSync(join(dir, `${r.id}.0.png`), t, t);
  }
  assert.deepEqual(light.list().map((x) => x.id), ids.slice(2));
  // one heavier than all that may be kept is still kept, alone: it was just shown
  const heavy = createShow({ dir, mostBytes: 10 });
  const h = heavy.keep({ path: 'q0.png', cwd: work });
  assert.deepEqual(heavy.list().map((x) => x.id), [h.id]);
  // and a month on, the next one kept is the only one
  const later = createShow({ dir, now: () => Date.now() + 40 * 24 * 3600 * 1000 });
  const l = later.keep({ path: 'q1.png', cwd: work });
  assert.deepEqual(later.list().map((x) => x.id), [l.id]);
});

console.log('\nthe tool:');
const K = 'k'.repeat(16), HANDS = 'h'.repeat(16);

await ok('listed for the coder and never for the presence\'s hands; not at all where the engine does not give it', async () => {
  const asked = [];
  const orb = createOrb({ emit() {}, hasPage: () => true, handsOf: (sid) => sid === HANDS, show: async (sid, path) => { asked.push([sid, path]); return { ok: true, id: '0123456789abcdef', kind: 'png', bytes: 245000, w: 1280, h: 800 }; } });
  const names = async (o, sid) => (await o.rpc(sid, rpc('tools/list'))).result.tools.map((t) => t.name);
  assert.ok((await names(orb, K)).includes('show'));
  assert.ok(!(await names(orb, HANDS)).includes('show'));
  assert.match((await orb.rpc(K, rpc('initialize', { protocolVersion: '2025-06-18' }))).result.instructions, /show it \(show\): a picture of it in the conversation/);
  assert.doesNotMatch((await orb.rpc(HANDS, rpc('initialize', { protocolVersion: '2025-06-18' }))).result.instructions, /\(show\)/);
  assert.ok((await orb.rpc(HANDS, call('show', { path: 'a.png' }))).error, 'the hands calling it by name are told there is no such tool');
  assert.deepEqual(asked, []);
  const bare = createOrb({ emit() {}, hasPage: () => true });
  assert.ok(!(await names(bare, K)).includes('show'));
  assert.ok((await bare.rpc(K, call('show', { path: 'a.png' }))).error);
  assert.equal(SHOW_TOOL_ID, 'mcp__y3k__show');
  assert.deepEqual(SHOW_TOOL.inputSchema.required, ['path']);
  assert.equal(SHOW_TOOL._meta['anthropic/alwaysLoad'], true, 'it is there without being searched for');
});

await ok('the words it is answered with: shown, with the engine\'s name for it; that nobody is there to see it yet; not shown, and why', async () => {
  let next = { ok: true, id: '0123456789abcdef', kind: 'png', bytes: 245000, w: 1280, h: 800 }, page = true;
  const asked = [];
  const orb = createOrb({ emit() {}, hasPage: () => page, show: async (sid, path) => { asked.push([sid, path]); if (next === 'throw') throw new Error('disk'); return next; } });
  const a = await orb.rpc(K, call('show', { path: '  shots/door.png ', caption: 'The door, mended' }));
  assert.equal(said(a), 'Shown in the conversation (1280 by 800, 239 KB). [picture 0123456789abcdef 1280x800]');
  assert.equal(a.result.isError, false);
  assert.deepEqual(asked, [[K, 'shots/door.png']], 'the engine is given the path alone: the line about it is the page\'s to draw');
  page = false;
  assert.equal(said(await orb.rpc(K, call('show', { path: 'a.png' }))), 'Shown in the conversation (1280 by 800, 239 KB). No y3k window is open on this computer right now: they will see it there when they next open this conversation. [picture 0123456789abcdef 1280x800]');
  page = true; next = { ok: true, id: 'aaaaaaaaaaaaaaaa', kind: 'jpeg', bytes: 1300000 };
  assert.equal(said(await orb.rpc(K, call('show', { path: 'a.jpg' }))), 'Shown in the conversation (1.2 MB). [picture aaaaaaaaaaaaaaaa]');
  next = { ok: false, why: 'it is not a png, jpg, gif or webp picture (a picture is told by its first bytes, not by its name)' };
  const no = await orb.rpc(K, call('show', { path: 'a.txt' }));
  assert.equal(said(no), 'Not shown: it is not a png, jpg, gif or webp picture (a picture is told by its first bytes, not by its name).');
  assert.equal(no.result.isError, true);
  next = 'throw';
  assert.equal(said(await orb.rpc(K, call('show', { path: 'a.png' }))), 'Not shown: the picture could not be read just now.');
  assert.equal(showText(null), 'Not shown: the picture could not be read just now.');
});

await ok('a call that says no file, or too much about it, never reaches the disk', async () => {
  const asked = [];
  const orb = createOrb({ emit() {}, hasPage: () => true, show: async (...a) => { asked.push(a); return { ok: true, id: '0123456789abcdef', bytes: 1 }; } });
  for (const args of [{}, { path: '' }, { path: '   ' }, { path: 7 }, { path: 'x'.repeat(SHOW_MAX.path + 1) }]) {
    const r = await orb.rpc(K, call('show', args));
    assert.equal(said(r), 'Give the path of the picture file.'); assert.equal(r.result.isError, true);
  }
  for (const caption of ['x'.repeat(SHOW_MAX.caption + 1), 7, {}]) assert.match(said(await orb.rpc(K, call('show', { path: 'a.png', caption }))), /^Keep the line about it under 200 characters\.$/);
  assert.deepEqual(asked, []);
});

console.log('\nthrough the engine:');

const repo = join(base, 'repo');
mkdirSync(join(repo, 'shots'), { recursive: true });
writeFileSync(join(repo, 'a.txt'), 'a\n');
writeFileSync(join(repo, 'shots', 'door.png'), DOOR);
const store = createStore(join(base, 'config'));
store.setConfig({ signIn: true });
let port = 0;
const engine = createEngine({ store, consent: fixedConsent(true), env: { ...process.env, HOME: home, FAKE_CLAUDE_LOG: join(base, 'fake.log'), CLAUDE_CONFIG_DIR: join(base, 'claude-home') }, bins: { claude: FAKE },
  door: () => (port ? `http://127.0.0.1:${port}` : null), openUrl: async () => ({ ok: true }) });
const pairing = createPairing({ load: store.tokens, save: store.setTokens });
const http = createHttp({ engine, pairing });
port = await http.listen(0);
const watchdog = setTimeout(() => { console.error('watchdog'); process.exit(3); }, 60000);
const A = 'A'.repeat(20) + 'aaaaaaaaaaaa', B = 'B'.repeat(20) + 'bbbbbbbbbbbb';

try {
  await ok('the coder shows one from its folder; its own account\'s page is given it, and no other', async () => {
    // (an engine that has the tool: 0.3.64 or a later one; the number itself is pinned where the engine's is, consent.test)
    assert.ok(VERSION.split('.').map(Number).reduce((a, n) => a * 1000 + n, 0) >= 3064, VERSION);
    assert.equal((await engine.handle({ cmd: 'workspace.open', path: repo })).ok, true);
    const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask', owner: A });
    assert.equal(r.ok, true, r.error);
    const sid = r.sid;
    const auth = { authorization: engine.orb.server(sid, `http://127.0.0.1:${port}`).headers.Authorization };
    const tools = await post(`/mcp/${sid}`, rpc('tools/list', null, 2), auth);
    assert.ok(tools.json.result.tools.some((t) => t.name === 'show'), 'the coder has the tool');
    const s = await post(`/mcp/${sid}`, call('show', { path: 'shots/door.png', caption: 'The door, mended' }, 3), auth);
    const text = s.json.result.content[0].text;
    assert.match(text, /^Shown in the conversation \(64 by 40, 1 KB\)\. No y3k window is open on this computer right now: they will see it there when they next open this conversation\. \[picture [a-f0-9]{16} 64x40\]$/);
    const pic = /\[picture ([a-f0-9]{16})/.exec(text)[1];
    const mine = await engine.handle({ cmd: 'picture.get', pic, owner: A });
    assert.deepEqual([mine.ok, mine.type, mine.bytes], [true, 'image/png', DOOR.length]);
    assert.ok(Buffer.from(mine.data, 'base64').equals(DOOR));
    for (const owner of [B, undefined]) {
      const other = await engine.handle({ cmd: 'picture.get', pic, ...(owner ? { owner } : {}) });
      assert.deepEqual([other.ok, other.code, other.data], [false, 'other-account', undefined]);
    }
    assert.equal((await engine.handle({ cmd: 'picture.get', pic: '0123456789abcdef', owner: A })).code, 'gone');
    const no = await post(`/mcp/${sid}`, call('show', { path: 'a.txt' }, 4), auth);
    assert.match(no.json.result.content[0].text, /^Not shown: there is no png, jpg, gif or webp picture at that path/);
    assert.equal(no.json.result.isError, true);
    if (posix) assert.equal(statSync(join(base, 'config', 'pictures')).mode & 0o777, 0o700);
  });

  await ok('the command is the engine\'s name for the picture and nothing else; the audit\'s own line says that one was kept, not where from', () => {
    assert.equal(validateCommand({ cmd: 'picture.get', pic: 'a'.repeat(16), owner: A, id: 'r1' }).ok, true);
    assert.equal(validateCommand({ cmd: 'picture.get' }).ok, false);
    assert.equal(validateCommand({ cmd: 'picture.get', pic: 'a'.repeat(17) }).ok, false);
    assert.equal(validateCommand({ cmd: 'picture.get', pic: 'a'.repeat(16), path: '/etc/passwd' }).ok, false, 'a page cannot name a path');
    const audit = readdirSync(store.auditDir).map((f) => readFileSync(join(store.auditDir, f), 'utf8')).join('\n');
    const keptLines = audit.split('\n').filter((l) => l.includes('picture.kept'));
    assert.equal(keptLines.length, 1);
    assert.match(keptLines[0], /"format":"png"/);
    assert.doesNotMatch(keptLines[0], /door\.png|shots|path/);
    assert.doesNotMatch(audit, /picture\.get/, 'a page fetching one keeps no line');
  });

  await ok('asked in the conversation, Claude Code calls it at the engine, and the record holds the call the page draws from', async () => {
    const seen = [];
    const un = engine.subscribe((e) => { if (e.type === 'tool.call' || e.type === 'tool.result' || e.type === 'permission.request') seen.push(e); });
    try {
      const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask', owner: A });
      assert.equal(r.ok, true, r.error);
      const sent = await engine.handle({ cmd: 'session.send', sid: r.sid, text: 'show shots/door.png :: The door, mended', owner: A });
      assert.equal(sent.ok, true, sent.error);
      const res = await until(() => seen.find((e) => e.type === 'tool.result' && e.sid === r.sid), 'the tool\'s answer');
      const asked = seen.find((e) => e.type === 'tool.call' && e.sid === r.sid);
      assert.equal(asked.name, 'mcp__y3k__show');
      assert.deepEqual(asked.input, { path: 'shots/door.png', caption: 'The door, mended' });
      assert.equal(res.status, 'ok');
      assert.match(res.output.text, /^Shown in the conversation \(64 by 40, 1 KB\)\. \[picture [a-f0-9]{16} 64x40\]$/, 'with a page there, no word about a window');
      const pic = /\[picture ([a-f0-9]{16})/.exec(res.output.text)[1];
      assert.ok(Buffer.from((await engine.handle({ cmd: 'picture.get', pic, owner: A })).data, 'base64').equals(DOOR));
      assert.equal((await engine.handle({ cmd: 'picture.get', pic, owner: B })).code, 'other-account');
      assert.ok(!seen.some((e) => e.type === 'permission.request'), 'and nobody was asked anything');
      // one that is not a picture: the call fails where it was made, in words
      seen.length = 0;
      await until(() => !engine.sessions?.get?.(r.sid)?.busy, 'the turn over');
      await engine.handle({ cmd: 'session.send', sid: r.sid, text: 'show a.txt', owner: A });
      const no = await until(() => seen.find((e) => e.type === 'tool.result' && e.sid === r.sid), 'the refusal');
      assert.equal(no.status, 'error');
      assert.match(no.output.text, /^Not shown: there is no png, jpg, gif or webp picture at that path/);
      await engine.handle({ cmd: 'session.stop', sid: r.sid, owner: A });
    } finally { un(); }
  });

  await ok('the person\'s own pictures (0.3.65): the first eight of a message are kept and named in its own event, for their account alone; one that is no picture is counted and not kept; the record holds the names, the audit only how many', async () => {
    const seen = [];
    const un = engine.subscribe((e) => { if (e.type === 'message.user') seen.push(e); });
    const img = (buf) => ({ type: 'image', data: buf.toString('base64'), mediaType: 'image/png' });
    try {
      const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask', owner: A });
      assert.equal(r.ok, true, r.error);
      const before = readdirSync(join(base, 'config', 'pictures')).length;
      const sent = await engine.handle({ cmd: 'session.send', sid: r.sid, text: 'look at these', attachments: [img(DOOR), img(Buffer.from('words that are no picture at all')), img(WALL)], owner: A });
      assert.equal(sent.ok, true, sent.error);
      const e = await until(() => seen.find((x) => x.sid === r.sid), 'the message');
      assert.equal(e.images, 3, 'every one is counted');
      assert.deepEqual(e.pics.map((p) => [p.w, p.h]), [[64, 40], [30, 20]], 'and the two that are pictures are named, in order, with their measure');
      assert.ok(e.pics.every((p) => /^[a-f0-9]{16}$/.test(p.id) && Object.keys(p).sort().join() === 'h,id,w'), 'by the engine\'s own names and nothing else');
      assert.equal(readdirSync(join(base, 'config', 'pictures')).length, before + 2);
      const mine = await engine.handle({ cmd: 'picture.get', pic: e.pics[0].id, owner: A });
      assert.deepEqual([mine.ok, mine.type], [true, 'image/png']);
      assert.ok(Buffer.from(mine.data, 'base64').equals(DOOR));
      assert.ok(Buffer.from((await engine.handle({ cmd: 'picture.get', pic: e.pics[1].id, owner: A })).data, 'base64').equals(WALL));
      for (const owner of [B, undefined]) {
        const other = await engine.handle({ cmd: 'picture.get', pic: e.pics[0].id, ...(owner ? { owner } : {}) });
        assert.deepEqual([other.ok, other.code, other.data], [false, 'other-account', undefined]);
      }
      // the conversation's own record holds the names, so it is drawn again when it is opened again
      const record = readdirSync(store.dir, { recursive: true }).map(String).filter((f) => f.includes(r.sid));
      const lines = record.flatMap((f) => { try { return readFileSync(join(store.dir, f), 'utf8').split('\n'); } catch { return []; } }).filter((l) => l.includes('"message.user"') && l.includes('look at these'));
      assert.equal(lines.length, 1, 'written down once');
      assert.deepEqual(JSON.parse(lines[0]).pics, e.pics);
      assert.doesNotMatch(lines[0], new RegExp(DOOR.toString('base64').slice(0, 40).replace(/[+/]/g, '.')), 'the names, never the pictures themselves');
      // the audit: how many, never which
      const audit = readdirSync(store.auditDir).map((f) => readFileSync(join(store.auditDir, f), 'utf8')).join('\n');
      const line = audit.split('\n').filter((l) => l.includes('"session.send"') && l.includes(r.sid)).pop();
      assert.match(line, /"images":3,"kept":2/);
      for (const p of e.pics) assert.ok(!audit.includes(p.id), 'no name of one in the audit');
      // more than eight: eight are kept and named, all are counted
      await until(() => !engine.sessions?.get?.(r.sid)?.busy, 'the turn over');
      seen.length = 0;
      const many = await engine.handle({ cmd: 'session.send', sid: r.sid, text: 'and these', attachments: Array.from({ length: 11 }, () => img(WALL)), owner: A });
      assert.equal(many.ok, true, many.error);
      const e2 = await until(() => seen.find((x) => x.sid === r.sid), 'the second message');
      assert.deepEqual([e2.images, e2.pics.length], [11, 8]);
      assert.equal(new Set(e2.pics.map((p) => p.id)).size, 8, 'each its own copy');
      // none in it: the event is as it always was
      await until(() => !engine.sessions?.get?.(r.sid)?.busy, 'the turn over');
      seen.length = 0;
      await engine.handle({ cmd: 'session.send', sid: r.sid, text: 'words alone', owner: A });
      const e3 = await until(() => seen.find((x) => x.sid === r.sid), 'the third message');
      assert.deepEqual([e3.images, 'pics' in e3], [0, false]);
      await engine.handle({ cmd: 'session.stop', sid: r.sid, owner: A });
    } finally { un(); }
    // never for a line the room or the switch sent, nor for the presence's hands (each its own conversation's rule)
    assert.match(read('y3k-code/engine.mjs'), /if \(imgs && !room && !auto && !s\.hands\) \{\n\s+for \(const a of attachments\.slice\(0, PICS_SAID\)\)/);
    assert.match(read('y3k-code/engine.mjs'), /const PICS_SAID = 8;/);
  });

  await ok('Claude Code is not asked about it, for the coder alone; the page as written', () => {
    const claude = read('y3k-code/adapters/claude.mjs');
    assert.match(claude, /const allow = \[ORB_TOOL_ID, \.\.\.SELF_TOOL_IDS, \.\.\.\(hands \? \[\] : \[EARLIER_TOOL_ID, SHOW_TOOL_ID\]\)\];/);
    assert.match(claude, /\(!opts\.hands && \(name === EARLIER_TOOL_ID \|\| name === SHOW_TOOL_ID\)\)/);
    const view = read('src/code/code-view.js');
    assert.match(view, /cmd\(\{ cmd: 'picture\.get', pic: String\(id\) \}\)/, 'asked by the engine\'s name for it alone');
    assert.match(view, /\? \{ url: `data:\$\{r\.type\};base64,\$\{r\.data\}` \}/, 'drawn from what the engine gave, as a data: address');
    assert.match(view, /if \(picBox && e\.key === 'Escape' && !e\.isComposing\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); closePicture\(\); return; \}/, 'Esc puts a large one away and stops nothing');
    assert.doesNotMatch(view.slice(view.indexOf('function pictureOf'), view.indexOf('function openPicture')), /fetch\(|link\./, 'and it is sent nowhere');
    assert.match(view, /\(ui\?\.pane \|\| root\)\.append\(picBox\)/, 'opened large inside the room: the rails and the bar stay');
    const css = read('styles.css');
    assert.match(css, /\.code-root \.it\.picture \{ margin: 0; padding: 0; align-self: flex-start; display: flex;/, 'no width of its own: it keeps to its side of the orb, as every bubble does');
    assert.match(css, /\.code-root \.cv-picbox \{ position: absolute; inset: 0; z-index: 66;/, 'under kode\'s own question (.cv-scrim, 70)');
    assert.match(css, /\.code-root \.it\.tl\.orbcall:not\(\.showcall\) \{ max-width: 100%; \}/, 'and so does the line that says why one was not shown');
  });
} finally {
  clearTimeout(watchdog);
  engine.shutdown();
  await http.close();
  rmSync(base, { recursive: true, force: true });
}

function post(path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = request({ host: '127.0.0.1', port, method: 'POST', path, headers: { host: `127.0.0.1:${port}`, 'content-type': 'application/json', 'content-length': Buffer.byteLength(data), ...headers } }, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { text += c; });
      res.on('end', () => { let json = null; try { json = JSON.parse(text); } catch { /* none */ } resolve({ status: res.statusCode, json }); });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

void chmodSync;
console.log(`\n${passed} passed`);
