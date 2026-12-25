// A voice service that is closing (src/voice-ends.mjs): who is told, when, and what speaks after. Run: node test/voice-ends.test.mjs
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { VOICE_ENDS, tellingOf, hasEnded, endsLine } from '../src/voice-ends.mjs'; import { refusalOf, refusalError } from '../voice-providers.mjs';
let n = 0; const ok = async (what, f) => { await f(); n += 1; console.log('  ✓ ' + what); }, END = VOICE_ENDS.openai.at, DAY = 86400000;
await ok('OpenAI\'s closes on 6 January 2027, and no other does', () => { assert.equal(new Date(END).toISOString().slice(0, 10), '2027-01-06'); assert.deepEqual(Object.keys(VOICE_ENDS), ['openai']); assert.equal(hasEnded('elevenlabs', END * 2), false); assert.equal(hasEnded('toString', END * 2), false); });
await ok('told once, once more in the last three days, and not after', () => {
  assert.deepEqual([[null, 12], ['soon', 12], ['soon', 2], [null, 2], ['last', 2], [null, -1]].map(([seen, d]) => tellingOf('openai', seen, END - d * DAY)), ['soon', null, 'last', 'last', null, null]); assert.equal(tellingOf('cartesia', null, END - DAY), null);
});
await ok('a refusal is "ended" only from OpenAI, only after the day, and never in place of a bad key or no credit', () => {
  assert.equal(refusalOf('openai', 404, '', END), 'ended'); assert.equal(refusalOf('openai', 404, '', END - 1), 'down'); assert.equal(refusalOf('openai', 401, '', END), 'key'); assert.equal(refusalOf('openai', 503, '', END), 'down'); assert.equal(refusalOf('cartesia', 400, '', END), 'down');
  assert.equal(refusalOf('openai', 429, '{"error":{"code":"insufficient_quota"}}', END), 'credits'); assert.equal(refusalError('openai', 'ended'), 'OpenAI closed its voices on January 6.');
});
await ok('Settings says which side of the day it is', () => { assert.match(endsLine('openai', 'OpenAI', END - DAY), /is closing.*2027.*as usual until then/); assert.match(endsLine('openai', 'OpenAI', END), /closed its voices/); assert.equal(endsLine('cartesia', 'Cartesia', END), ''); });
const node = (x = {}) => ({ connect() {}, disconnect() {}, ...x }), real = Date.now; let now = END - 12 * DAY, answer = null, asked = 0; const store = { 'y3k.voicekey.openai': 'lab', 'y3k.voicekey': 'lab' }, spoken = [], said = [];
globalThis.window = globalThis; globalThis.requestAnimationFrame = () => 1; globalThis.cancelAnimationFrame = () => {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
globalThis.AudioContext = class { state = 'running'; currentTime = 0; sampleRate = 48000; destination = {}; createAnalyser() { return node({ frequencyBinCount: 8, getByteTimeDomainData() {}, getByteFrequencyData() {} }); } createBufferSource() { return node({ start() { setTimeout(() => this.onended?.(), 2); } }); } async decodeAudioData() { return { duration: 1 }; } };
globalThis.fetch = async () => { asked += 1; return answer ? { ok: false, status: 502, json: async () => answer } : { ok: true, arrayBuffer: async () => new ArrayBuffer(4) }; };
globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } }; globalThis.speechSynthesis = { getVoices: () => [], cancel() {}, speak(u) { spoken.push(u.text); setTimeout(() => u.onend?.(), 1); } };
Date.now = () => now; console.warn = () => {};
const { createVoice, browserVoice } = await import('../src/voice.js'), V = createVoice({ onTranscript() {}, onNotice: (t) => said.push(t) });
const say = (t, provider = 'openai') => new Promise((done) => { const s = V.speaker({ voiceId: 'nova', provider, onEnd: done }); s.push(t); s.end(); });
await ok('the page: told while it speaks, once; other services say nothing', async () => {
  await say('a', 'elevenlabs'); assert.equal(said.length, 0); await say('b'); await say('c'); assert.equal(said.length, 1); assert.match(said[0], /^OpenAI is closing its voices on January 6.*Settings → Voice.*Kokoro is free/); assert.equal(spoken.length, 0);
  now = END - DAY; await say('d'); await say('e'); assert.equal(said.length, 2);
});
await ok('after the day no word is lost: the browser says it, the person is told at the first reply, and OpenAI is not asked again', async () => {
  now = END + DAY; answer = { reason: 'ended', provider: 'openai', upstream: 404 }; asked = 0; await say('one'); await say('two'); await say('three');
  assert.deepEqual(spoken, ['one', 'two', 'three']); assert.equal(asked, 1); assert.equal(said.length, 3); assert.match(said[2], /closed its voices.*browser's voice until you choose another/);
  assert.equal(browserVoice({ voiceId: 'kokoro:af_heart', provider: 'openai' }), false); answer = null; assert.equal(browserVoice({ voiceId: 'v', provider: 'elevenlabs' }), false);
});
await ok('the account\'s telling leaves with the account, and Settings offers it only to who has it', () => {
  assert.match(readFileSync(new URL('../src/brain.js', import.meta.url), 'utf8'), /'y3k\.voice\.ending'/); assert.match(readFileSync(new URL('../src/settings.js', import.meta.url), 'utf8'), /!endsOf\(id\) \|\| browsing === id \|\| getVoiceKey\(id\)/);
});
Date.now = real; console.log(`\n${n} checks passed`); process.exit(0);
