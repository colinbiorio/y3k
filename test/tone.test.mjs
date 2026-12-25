// How it says something (src/tone.mjs): the marks in its words, what each voice is asked, and the sound's level and silences. Run: node test/tone.test.mjs
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { TONES, TONE_NAMES, TONE_HINT, MAX_TONES, gapOf, paceOf } from '../src/tone.mjs';
import { beatSplitter, scrubTags, stripBeats } from '../src/tags.mjs'; import { HEARD_HINT } from '../src/address.mjs'; import { speechRequest } from '../voice-providers.mjs';
let n = 0; const ok = async (what, f) => { await f(); n += 1; console.log('  ✓ ' + what); }, near = (a, b, e = 0.005) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const tell = (chunks) => { const s = beatSplitter(), all = []; for (const c of [...chunks.map((c) => s.push(c)), s.end()]) all.push(...(c.parts || (c.text ? [{ text: c.text }] : []))); return all.reduce((o, p) => { const l = o.at(-1); if (p.text !== undefined && l?.text !== undefined) l.text += p.text; else o.push({ ...p }); return o; }, []); };
console.log('the marks:');
await ok('they come out in their place, however the words arrive, and are never said or shown', () => {
  const s = 'Oh. ~softly~ I am sorry. ~pause 8~ Tell me ~hush~ more. ~plainly~ Or not.', want = [{ text: 'Oh. ' }, { tone: 'softly' }, { text: 'I am sorry. ' }, { gap: gapOf(8) }, { text: 'Tell me more. ' }, { tone: 'plainly' }, { text: 'Or not.' }];
  assert.deepEqual(tell([s]), want); assert.deepEqual(tell([...s]), want); for (let i = 1; i < s.length; i++) assert.deepEqual(tell([s.slice(0, i), s.slice(i)]), want, `cut at ${i}`);
  for (const t of [scrubTags(s), stripBeats(s)]) assert.ok(!/softly|pause|plainly|~/.test(t), t); assert.equal(stripBeats('it went ~badly~ and ~slow~'), 'it went ~badly~ and ~slow~');
});
await ok('the body still gets its own marks, and only those; too many of the voice\'s fall silent', () => {
  assert.deepEqual(beatSplitter().push('a ~hush~ b ~softly~ c ').beats, [{ beat: 'hush', n: 5 }]); assert.equal(tell(['~pause~ a '.repeat(60)]).filter((p) => p.gap).length, MAX_TONES);
});
await ok('a silence is short: 0.15 to 1.5 seconds', () => { near(gapOf(), 0.9); near(gapOf('0'), 0.15); near(gapOf('9'), 1.5); near(gapOf(99), 1.5); });
await ok('its mind is told only with a line that was said aloud, and every word it is taught is one', () => {
  assert.ok(HEARD_HINT('wren', { sign: 'talk', near: 0 }).includes(TONE_HINT)); assert.ok(!HEARD_HINT('wren', { sign: null, near: 2 }).includes(TONE_HINT));
  for (const [, w] of TONE_HINT.matchAll(/~([a-z]+)(?: \d)?~/g)) assert.ok(w === 'pause' || TONE_NAMES.includes(w), w); for (const w of TONE_NAMES) assert.ok(TONE_HINT.includes(`~${w}~`), w);
});
console.log('each voice, the one way it documents:');
const ask = (provider, model, tone, speed, voiceId = 'nova') => JSON.parse(speechRequest({ provider, model, tone, key: 'k', text: 'Hi.', voiceId, settings: speed ? { speed } : {} }).init.body);
await ok('ElevenLabs: a tag for the models that read one, a speed for the others, and never a tag to a model not known', () => {
  for (const m of ['eleven_v3', 'eleven_v4', 'eleven_v4_turbo']) { assert.equal(ask('elevenlabs', m, 'whisper').text, '[whispers] Hi.'); assert.equal(ask('elevenlabs', m, null).text, 'Hi.'); }
  const f = ask('elevenlabs', 'eleven_flash_v2_5', 'slowly', 1.1); assert.equal(f.text, 'Hi.'); near(f.voice_settings.speed, 1.1 * 0.82); near(ask('elevenlabs', 'eleven_flash_v2_5', 'slowly', 0.7).voice_settings.speed, 0.7);
  assert.equal(ask('elevenlabs', 'eleven_v5_preview', 'whisper').text, 'Hi.');
});
await ok('OpenAI: told in words where the model listens to them, by its speed where it does not; Cartesia by its speed', () => {
  const m = ask('openai', 'gpt-4o-mini-tts', 'whisper'); assert.equal(m.instructions, 'Whisper.'); assert.equal(m.speed, undefined);
  const t = ask('openai', 'tts-1', 'slowly'); assert.equal(t.instructions, undefined); near(t.speed, 0.82); near(ask('cartesia', 'sonic-3.6', 'quickly').generation_config.speed, 1.15);
});
await ok('anything that is not a tone changes nothing', () => { for (const bad of ['toString', '__proto__', 'plainly', 'shout', 7, {}, null]) assert.deepEqual(ask('openai', 'gpt-4o-mini-tts', bad), ask('openai', 'gpt-4o-mini-tts', null)); near(paceOf(undefined, null), 1); });
console.log('the sound:');
const sent = [], starts = [], gains = []; let t = 0; const node = (x = {}) => ({ connect() {}, disconnect() {}, ...x });
globalThis.window = globalThis; globalThis.requestAnimationFrame = () => 1; globalThis.cancelAnimationFrame = () => {}; const kept = { 'y3k.voicekey': 'lab' }; globalThis.localStorage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
globalThis.AudioContext = class { state = 'running'; sampleRate = 48000; destination = {}; get currentTime() { return t; } resume() {} createAnalyser() { return node({ frequencyBinCount: 8, getByteTimeDomainData() {}, getByteFrequencyData() {} }); } createGain() { const g = node({ gain: { value: 1 } }); gains.push(g); return g; } createBufferSource() { return node({ start(at) { starts.push(at); setTimeout(() => this.onended?.(), 5); } }); } async decodeAudioData() { return { duration: 1 }; } };
globalThis.fetch = async (u, o) => { sent.push(JSON.parse(o.body)); return { ok: true, arrayBuffer: async () => new ArrayBuffer(4) }; };
const uttered = []; globalThis.SpeechSynthesisUtterance = class { constructor(x) { this.text = x; this.volume = 1; } };
globalThis.speechSynthesis = { getVoices: () => [], cancel() {}, speak(u) { uttered.push([u.text, u.rate, u.volume, Math.round(performance.now())]); setTimeout(() => { u.onstart?.(); setTimeout(() => u.onend?.(), 40); }, 1); } };
const { createVoice } = await import('../src/voice.js'), V = createVoice({ onTranscript() {} });
const run = (o, f) => new Promise((done) => { const sp = V.speaker({ ...o, onEnd: () => done(sp) }); f(sp); sp.end(); });
await ok('a service: the tone goes with the words, the silence is before the piece, and a soft one is quieter', async () => {
  const sp = await run({ voiceId: 'v', provider: 'elevenlabs' }, (s) => { s.push('One.'); s.push('Two.', { tone: 'softly', gap: 0.9 }); s.push('Three.', {}); });
  assert.deepEqual(sent.map((s) => s.tone), [undefined, 'softly', undefined]); near(starts[1] - starts[0], 1.9); near(starts[2] - starts[1], 1); assert.deepEqual(gains.map((g) => g.gain.value), [TONES.softly.gain]); assert.equal(sp.saying(), 'One. Two. Three.');
});
await ok('the browser: the same, in its order, with the silence waited for; stop() leaves nothing behind', async () => {
  await run({ voiceId: 'browser' }, (s) => { s.push('One.'); s.push('Two.', { tone: 'whisper', gap: 0.3 }); s.push('Three.', { tone: 'whisper' }); s.push('Four.', { gap: 0.15 }); });
  assert.deepEqual(uttered.map(([w, r, v]) => [w, r, v]), [['One.', 1, 1], ['Two.', 0.88, 0.45], ['Three.', 0.88, 0.45], ['Four.', 1, 1]]); assert.ok(uttered[1][3] - uttered[0][3] >= 330 && uttered[2][3] - uttered[1][3] < 60 && uttered[3][3] - uttered[1][3] >= 180, JSON.stringify(uttered));
  uttered.length = 0; let ends = 0; const sp = V.speaker({ voiceId: 'browser', onEnd: () => { ends += 1; } }); sp.push('One.'); sp.push('Two.', { gap: 0.15 }); sp.stop(); await new Promise((r) => setTimeout(r, 300)); assert.equal(uttered.length, 1); assert.equal(ends, 1);
});
await ok('held while it waits, it keeps the way of each piece', async () => { uttered.length = 0; await run({ voiceId: 'browser' }, (s) => { s.hold(); s.push('One.', { tone: 'slowly' }); assert.equal(s.left(), 'One.'); s.carry(); }); assert.equal(uttered[0][1], 0.82); });
await ok('a reply hands each piece on with its manner, and a mark never leaves a comma to be said alone', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), got = [], a = main.indexOf('  let tone = null, gap = 0;'), b = main.indexOf('  // WHILE IT THINKS, THE MAKER', a);
  const go = new Function('speaker', 'scrubTags', `let pending = '', spokeYet = false; const feed = (t) => { pending += t; flush(false); };\n${main.slice(a, b)}\nreturn { hear, flush };`)({ push: (s, h) => got.push([s.trim(), h.tone, h.gap]) }, scrubTags);
  const s = beatSplitter(); for (const c of 'I heard. ~softly~ Come in ~whisper~, sit down. ~pause~ ~plainly~ Tea is on.') go.hear(s.push(c)); go.hear(s.end()); go.flush(true);
  assert.deepEqual(got.map(([w, x, g]) => [w, x, Math.round(g * 10) / 10]), [['I heard.', null, 0], ['Come in', 'softly', 0], [', sit down.', 'whisper', 0], ['Tea is on.', null, 0.9]]);
});
console.log(`\n${n} checks passed`); process.exit(0);
