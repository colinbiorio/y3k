// holo-video.test.mjs — a hologram saved as a video (24 Dec 2026; src/holo-video.mjs).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kindOf, sizeOf, linesOf, fileName, createFilming } from '../src/holo-video.mjs';
let n = 0; const ok = async (what, f) => { await f(); n += 1; console.log('  ✓ ' + what); };
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

await ok('mp4 where the browser can, webm where it cannot, nothing where it can do neither', () => {
  const R = (re) => { function Rec() {} Rec.isTypeSupported = (k) => re.test(k); return Rec; };
  assert.match(kindOf(R(/./)), /^video\/mp4/); assert.match(kindOf(R(/webm/)), /webm/); assert.equal(kindOf(R(/ogg/)), null); assert.equal(kindOf(undefined), null);
});
await ok('the shape of the stage, sharp, even, and never past 1920', () => {
  assert.deepEqual(sizeOf(585, 1266), { w: 888, h: 1920 }); assert.deepEqual(sizeOf(2400, 1600), { w: 1620, h: 1080 }); assert.equal(sizeOf(0, 10), null);
  for (const [w, h] of [[333, 777], [4000, 1001], [1, 9]]) { const s = sizeOf(w, h); assert.ok(s.w % 2 === 0 && s.h % 2 === 0 && Math.max(s.w, s.h) <= 1920); }
});
await ok('words go onto lines that fit, and none is lost', () => {
  const L = linesOf('one two three four five six', 9, (t) => t.length); assert.equal(L.join(' '), 'one two three four five six'); assert.ok(L.every((l) => l.length <= 9)); assert.deepEqual(linesOf('', 9, () => 0), []); assert.deepEqual(linesOf('unbreakable', 3, (t) => t.length), ['unbreakable']);
});
await ok('a file name is only a name', () => { assert.equal(fileName('The Light / that: waited up?', 'video/mp4'), 'the-light-that-waited-up.mp4'); assert.equal(fileName('../..', 'video/webm'), 'hologram.webm'); assert.equal(fileName('雪', 'video/mp4'), 'hologram.mp4'); });
function stand() {
  const did = [], g = new Proxy({ measureText: (t) => ({ width: t.length * 20 }) }, { get: (o, k) => (k in o ? o[k] : (...a) => did.push([k, ...a])), set: (o, k, v) => { o[k] = v; return true; } });
  const track = () => ({ stopped: false, stop() { this.stopped = true; } }), v = track(), stream = { tracks: [v], addTrack(t) { this.tracks.push(t); }, getVideoTracks: () => [v] };
  class Rec { static isTypeSupported() { return true; } constructor(s) { this.s = s; this.state = 'inactive'; Rec.last = this; } start() { this.state = 'recording'; } pause() { this.state = 'paused'; } resume() { this.state = 'recording'; } stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob(['abc']) }); this.onstop?.(); } }
  return { did, v, stream, Rec, doc: { createElement: () => ({ getContext: () => g, captureStream: () => stream }) }, canvas: { width: 900, height: 600 } };
}
await ok('it writes down what is drawn, with the words and the music, and gives back a file', async () => {
  const s = stand(), music = { stop() { throw new Error('the music is the player\'s'); } }, f = createFilming({ ...s, sound: { getAudioTracks: () => [music] } });
  assert.ok(s.stream.tracks.includes(music)); assert.equal(s.Rec.last.state, 'inactive', 'not before there is a picture');
  f.drawn('Hello there.', 500); assert.equal(s.Rec.last.state, 'recording'); assert.ok(s.did.some((d) => d[0] === 'fillText' && d[1] === 'Hello there.')); assert.ok(s.did.some((d) => d[1] === 'yearthreethousand.com'));
  f.pause(true); assert.equal(s.Rec.last.state, 'paused'); f.pause(false); const got = await f.done(); assert.equal(got.blob.size, 3); assert.match(got.kind, /mp4/); assert.ok(s.v.stopped);
});
await ok('stopped part way there is no file', async () => { const s = stand(), f = createFilming(s); f.drawn('', 0); f.cancel(); assert.ok(s.v.stopped); assert.equal(await f.done(), null); });
await ok('it is made here and sent nowhere, of one\'s own films only, and copied while the picture is there', () => {
  assert.ok(!/fetch|XMLHttp|https?:/.test(read('src/holo-video.mjs')));
  const p = read('src/holo-player.js'), filming = p.slice(p.indexOf('// ---- a video of it'), p.indexOf('function leave()')); assert.ok(!/fetch\(|post\(/.test(filming));
  assert.match(p, /ui\.save\.hidden = ui\.share\.hidden \|\|/); assert.match(p, /if \(!s\.say \|\| show\.quiet \|\| show\.saving\)/, 'no voice is paid for');
  assert.match(read('src/body.js'), /brandLayer\.after\(\);\n    onDrawn\?\.\(\);/);
});
console.log(`\n${n} checks passed.`);
