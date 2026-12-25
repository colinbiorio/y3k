// THE VOICES: voice-providers.mjs and the /api/voice/* routes. Run:
//   node test/voice.test.mjs
//
// Three services — ElevenLabs, OpenAI and Cartesia, each on the visitor's own
// key and nothing else (there is no site voice account since 2026-10-12) —
// each with a model the person picks. No network: test/fakes/voice-upstream.mjs answers for all three, and
// for the routes it is preloaded into the server, logging every request that
// would have left the machine.
//
// Why the voice changed (2026-10-08): a refused sentence is read into one of
// five reasons (refusalOf), the route says it in a fixed sentence and never in
// the service's own words, the page tells it once per service and reason (rate
// and down only after three in a row), Settings → Voice keeps the last one
// until that service speaks again.
import assert from 'node:assert';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:net';
import { providerOf, modelOf, defaultModel, elevenSettings, speechRequest, catalogue, MODELS, OPENAI_VOICES,
  refusalOf, refusalError, REFUSALS, SPENT, VOICE_PROVIDERS } from '../voice-providers.mjs';
import { upstream } from './fakes/voice-upstream.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };

console.log('the pieces:');

await ok('three services; anything else is ElevenLabs', () => {
  assert.equal(providerOf('openai'), 'openai');
  assert.equal(providerOf('cartesia'), 'cartesia');
  assert.equal(providerOf('toString'), 'elevenlabs', 'not an inherited name');
  assert.equal(providerOf(undefined), 'elevenlabs');
});

await ok('ElevenLabs lists v4 and v4 Turbo; Flash v2.5 stays the default', () => {
  const ids = MODELS.elevenlabs.map((m) => m.id);
  assert.ok(ids.includes('eleven_v4') && ids.includes('eleven_v4_turbo'));
  assert.equal(defaultModel('elevenlabs'), 'eleven_flash_v2_5');
  assert.equal(defaultModel('openai'), 'gpt-4o-mini-tts');
  assert.equal(defaultModel('cartesia'), 'sonic-3.6');
});

await ok('a model id from the page is checked against its service', () => {
  assert.equal(modelOf('elevenlabs', 'eleven_v4_turbo'), 'eleven_v4_turbo');
  assert.equal(modelOf('elevenlabs', 'eleven_v5_preview'), 'eleven_v5_preview', 'a model released later still passes');
  assert.equal(modelOf('elevenlabs', '../../v1/voices'), 'eleven_flash_v2_5');
  assert.equal(modelOf('elevenlabs', 'tts-1'), 'eleven_flash_v2_5', "another service's model");
  assert.equal(modelOf('openai', 'tts-1-hd'), 'tts-1-hd');
  assert.equal(modelOf('openai', 'gpt-4o-mini-tts-2025-12-15'), 'gpt-4o-mini-tts-2025-12-15');
  assert.equal(modelOf('cartesia', 'sonic-3.5'), 'sonic-3.5');
  assert.equal(modelOf('cartesia', { id: 1 }), 'sonic-3.6');
});

await ok('voice settings fit the model: v2.x the full set, v4 two, v3 in three steps', () => {
  const s = { stability: 0.3, similarity_boost: 0.8, speed: 1.1, style: 0.2 };
  assert.deepEqual(Object.keys(elevenSettings('eleven_flash_v2_5', s)).sort(), ['similarity_boost', 'speed', 'stability', 'style', 'use_speaker_boost']);
  assert.equal(elevenSettings('eleven_flash_v2_5', s).speed, 1.1);
  assert.deepEqual(elevenSettings('eleven_v4', s), { stability: 0.3, similarity_boost: 0.8 });
  assert.deepEqual(elevenSettings('eleven_v4_turbo', s), { stability: 0.3, similarity_boost: 0.8 });
  assert.equal(elevenSettings('eleven_v3', { stability: 0.3 }).stability, 0.5);
  assert.equal(elevenSettings('eleven_v3', { stability: 0.2 }).stability, 0);
  assert.deepEqual(elevenSettings('eleven_v5_preview', s), { stability: 0.3, similarity_boost: 0.8 }, 'an unknown model gets what every model takes');
  assert.equal(elevenSettings('eleven_flash_v2_5', { speed: 9 }).speed, 1.2, 'speed stays in its band');
  assert.equal(elevenSettings('eleven_flash_v2_5', { stability: NaN }).stability, 0.5);
});

await ok('each service is asked the way it expects', () => {
  const el = speechRequest({ provider: 'elevenlabs', key: 'k-el', text: 'Hi.', voiceId: 'v/1', model: 'eleven_v4', settings: { speed: 1.1 } });
  assert.equal(el.url, 'https://api.elevenlabs.io/v1/text-to-speech/v%2F1?output_format=mp3_44100_128');
  assert.equal(el.init.headers['xi-api-key'], 'k-el');
  assert.deepEqual(JSON.parse(el.init.body), { text: 'Hi.', model_id: 'eleven_v4', voice_settings: { stability: 0.5, similarity_boost: 0.75 } });

  const oa = speechRequest({ provider: 'openai', key: 'sk-x', text: 'Hi.', voiceId: 'nova', model: 'tts-1', settings: { speed: 1.1 } });
  assert.equal(oa.url, 'https://api.openai.com/v1/audio/speech');
  assert.equal(oa.init.headers.authorization, 'Bearer sk-x');
  assert.deepEqual(JSON.parse(oa.init.body), { model: 'tts-1', voice: 'nova', input: 'Hi.', response_format: 'mp3', speed: 1.1 });
  const newer = JSON.parse(speechRequest({ provider: 'openai', key: 'sk-x', text: 'Hi.', voiceId: 'marin', model: 'tts-1' }).init.body);
  assert.equal(newer.model, 'gpt-4o-mini-tts', 'marin speaks only on gpt-4o-mini-tts');
  assert.equal(newer.speed, undefined, 'speed 1 is not sent');
  assert.equal(JSON.parse(speechRequest({ provider: 'openai', key: 'k', text: 'x', voiceId: 'nobody' }).init.body).voice, 'marin');

  const ca = speechRequest({ provider: 'cartesia', key: 'c-key', text: 'Hi.', voiceId: 'c-en', model: 'sonic-3', settings: { speed: 0.8 } });
  assert.equal(ca.url, 'https://api.cartesia.ai/tts/bytes');
  assert.equal(ca.init.headers['x-api-key'], 'c-key');
  assert.equal(ca.init.headers['cartesia-version'], '2026-03-01');
  assert.deepEqual(JSON.parse(ca.init.body), {
    model_id: 'sonic-3', transcript: 'Hi.', voice: { mode: 'id', id: 'c-en' },
    output_format: { container: 'mp3', sample_rate: 44100, bit_rate: 128000 }, generation_config: { speed: 0.8 },
  });
  assert.equal(OPENAI_VOICES.length, 13);
});

await ok('ElevenLabs: your voices marked own, the account\'s newer models added, the old ones left out', async () => {
  const c = await catalogue({ provider: 'elevenlabs', key: 'k', fetch: upstream });
  assert.ok(c.ok);
  assert.deepEqual(c.voices.filter((v) => v.own).map((v) => v.id), ['own-nb', 'own-clone']);
  assert.deepEqual(c.voices.filter((v) => !v.own).map((v) => v.id), ['pre-roger', 'pre-bella']);
  const ids = c.models.map((m) => m.id);
  assert.equal(ids[0], 'eleven_flash_v2_5');
  assert.ok(ids.includes('eleven_v5_preview'), 'a model we have no line for yet');
  assert.equal(c.models.find((m) => m.id === 'eleven_v5_preview').name, 'v5 Preview');
  assert.ok(!ids.includes('eleven_monolingual_v1') && !ids.includes('eleven_turbo_v2') && !ids.includes('eleven_english_sts_v2'));
  assert.equal(ids.filter((id) => id === 'eleven_v4').length, 1, 'no duplicates');
});

await ok('OpenAI: the key is checked, the thirteen voices listed; Cartesia: yours first, English next', async () => {
  const o = await catalogue({ provider: 'openai', key: 'sk-good', fetch: upstream });
  assert.ok(o.ok && o.voices.length === 13 && o.voices.every((v) => !v.own));
  assert.equal(o.voices[0].name, 'Marin');
  assert.equal((await catalogue({ provider: 'openai', key: 'bad-key', fetch: upstream })).ok, false);
  const c = await catalogue({ provider: 'cartesia', key: 'c-key', fetch: upstream });
  assert.deepEqual(c.voices.map((v) => v.id), ['c-own', 'c-en', 'c-fr']);
  assert.equal(c.voices[0].own, true);
  assert.equal(c.voices[1].labels.description, 'Warm and clear');
  assert.equal((await catalogue({ provider: 'cartesia', key: 'bad-key', fetch: upstream })).ok, false);
});

await ok('refusalOf: each service\'s refusal is one of five reasons', () => {
  const j = (o) => JSON.stringify(o);
  const quota = j({ detail: { status: 'quota_exceeded', message: 'This request exceeds your quota of 10000.' } });
  const table = [
    // ElevenLabs: 401 is the key unless detail.status says the quota is spent
    ['elevenlabs', 401, quota, 'credits'],
    ['elevenlabs', 401, j({ detail: { code: 'quota_exceeded' } }), 'credits'],
    ['elevenlabs', 401, j({ detail: 'invalid key' }), 'key'],
    ['elevenlabs', 401, j({ detail: { status: 'invalid_api_key' } }), 'key'],
    ['elevenlabs', 401, '', 'key'],
    ['elevenlabs', 404, j({ detail: { status: 'voice_not_found' } }), 'voice'],
    ['elevenlabs', 404, 'Not Found', 'voice'],
    ['elevenlabs', 400, j({ detail: { status: 'voice_not_found' } }), 'voice'],
    ['elevenlabs', 400, j({ detail: { status: 'invalid_text' } }), 'down'],
    ['elevenlabs', 429, j({ detail: { status: 'too_many_concurrent_requests' } }), 'rate'],
    // OpenAI: one 429 for money and for pace, told apart by the error's code
    ['openai', 401, j({ error: { code: 'invalid_api_key' } }), 'key'],
    ['openai', 429, j({ error: { code: 'insufficient_quota', type: 'insufficient_quota' } }), 'credits'],
    ['openai', 429, j({ error: { type: 'insufficient_quota' } }), 'credits'],
    ['openai', 429, j({ error: { code: 'rate_limit_exceeded', message: 'check your plan and billing details' } }), 'rate'],
    ['openai', 429, 'not json', 'rate'],
    ['openai', 404, j({ error: { code: 'model_not_found' } }), 'down'],
    // Cartesia: the status alone
    ['cartesia', 401, '', 'key'],
    ['cartesia', 403, '', 'key'],
    ['cartesia', 402, j({ error: 'Insufficient credits' }), 'credits'],
    ['cartesia', 404, '', 'voice'],
    ['cartesia', 429, '', 'rate'],
    // their side, no answer in time, and an answer not read here
    ['elevenlabs', 500, '', 'down'],
    ['openai', 503, '', 'down'],
    ['cartesia', 0, '', 'down'],
    ['elevenlabs', undefined, '', 'down'],
    ['openai', 418, '', 'down'],
    ['toString', 401, quota, 'credits'],
  ];
  for (const [p, status, body, want] of table) assert.equal(refusalOf(p, status, body, 0), want, `${p} ${status} ${body}`);
  assert.deepEqual(REFUSALS, ['key', 'credits', 'voice', 'rate', 'down', 'ended']);
});

await ok('the route\'s sentence for each reason is fixed, and is always about the visitor\'s own key', () => {
  assert.equal(refusalError('elevenlabs', 'credits'), 'ElevenLabs says the account is out of characters.');
  assert.equal(refusalError('openai', 'credits'), 'OpenAI says the account is out of credits.');
  assert.equal(refusalError('cartesia', 'key'), 'Cartesia did not accept the key.');
  assert.equal(refusalError('elevenlabs', 'key'), 'ElevenLabs did not accept the key.');
  // there is no other account for a sentence to blame: no site's key, no
  // site's account, whatever a caller passes after the reason
  assert.equal(refusalError.length, 2);
  for (const p of Object.keys(VOICE_PROVIDERS)) for (const r of REFUSALS) assert.ok(!/site/i.test(refusalError(p, r, true)), `${p} ${r}: ${refusalError(p, r, true)}`);
  assert.equal(refusalError('openai', 'voice'), 'OpenAI could not find that voice.');
  assert.equal(refusalError('cartesia', 'rate'), 'Cartesia says too many requests are being made at once.');
  assert.equal(refusalError('elevenlabs', 'down'), 'ElevenLabs could not speak that sentence.');
  assert.equal(refusalError('elevenlabs', 'anything else'), 'ElevenLabs could not speak that sentence.');
  for (const p of Object.keys(VOICE_PROVIDERS)) for (const r of REFUSALS) assert.ok(!/—/.test(refusalError(p, r)), 'no em dash');
});

// --- Settings, cut from its source --------------------------------------------
// settings.js builds its whole sheet in a browser (and brings three.js with it),
// so the parts that decide what is saved and shown are cut out of the source
// and run against stand-ins, the way mercury.test.mjs runs the liquid's.
console.log('\nSettings, run from its source:');
const SET = readFileSync(join(ROOT, 'src/settings.js'), 'utf8');
const cut = (from, to = '\n    }\n') => {
  const a = SET.indexOf(from);
  assert.ok(a >= 0, 'settings.js has no ' + from);
  const b = SET.indexOf(to, a);
  assert.ok(b > a, 'no end after ' + from);
  return SET.slice(a, b + to.length);
};
const settle = () => new Promise((r) => setTimeout(r, 0));

await ok('Brain: Clear, or a newer key, wins over a model lookup still in flight', async () => {
  const src = cut('    let brainSeq = 0;');
  const detect = cut('function detectProviderLocal(key) {', '\n}\n');
  const rig = (own = false) => {
    const saved = [];   // every setBrainConfig, in order
    const asked = [];   // the lookups in flight
    const ui = { bStatus: { textContent: '' }, modelRow: { hidden: true }, clearBtn: { hidden: true },
      modelSel: { value: '', options: [], set innerHTML(v) { this.options = []; }, appendChild(o) { this.options.push(o); } } };
    const fetch = (url, o) => new Promise((resolve, reject) => asked.push({ key: JSON.parse(o.body).key, answer: (d) => resolve({ json: async () => d }), fail: reject }));
    // the model menu's own helpers (shown separately in the page): a key's live
    // list fills it, and anything else hands it back to the provider's full list
    const menus = [];
    const fillModels = (list, value) => { ui.modelSel.value = value; ui.modelRow.hidden = false; };
    const showModels = (v) => { menus.push(v); };
    const applyKey = new Function('bStatus', 'modelRow', 'modelSel', 'clearBtn', 'setBrainConfig', 'PROVIDER_LABEL', 'pickDefaultModel', 'fetch', 'document', 'canLive',
      '$', 'fillModels', 'showModels', 'prefModel', 'modelName', 'modelsSeq',
      `${detect}\n${src}\nreturn applyKey;`)(ui.bStatus, ui.modelRow, ui.modelSel, ui.clearBtn, (c) => saved.push(c),
      { anthropic: 'Anthropic', openai: 'OpenAI', openrouter: 'OpenRouter' }, (p, ms) => ms[0].id, fetch, { createElement: () => ({}) }, () => own,
      () => ({ value: 'anthropic' }), fillModels, showModels, () => null, (id) => id, 0);
    return { applyKey, saved, asked, ui, menus };
  };
  // build() asks for the saved key's models; Clear is pressed before they come
  const landings = {
    'a model list': (q) => q.answer({ models: [{ id: 'm-old', label: 'Old' }] }),
    'no models': (q) => q.answer({ models: [], error: 'key not accepted' }),
    'no network': (q) => q.fail(new TypeError('Failed to fetch')),
  };
  for (const [what, land] of Object.entries(landings)) {
    const { applyKey, saved, asked, ui, menus } = rig();
    const boot = applyKey('sk-ant-old', 'm-old');
    await applyKey('');
    land(asked[0]);
    await boot; await settle();
    assert.equal(saved.at(-1), null, `${what}: the cleared key was saved again`);
    assert.equal(ui.bStatus.textContent, 'No key saved.', what);
    assert.ok(ui.clearBtn.hidden, what);
    assert.deepEqual(menus.slice(0, 1), ['anthropic'], `${what}: the menu goes back to the provider's full list`);
    assert.notEqual(ui.modelSel.value, 'm-old', `${what}: the late answer does not fill the menu`);
  }
  // a new key typed while the saved one is still being looked up
  const { applyKey, saved, asked } = rig();
  const boot = applyKey('sk-ant-old', 'm-old');
  const typed = applyKey('sk-ant-new');
  asked[1].answer({ models: [{ id: 'm-new', label: 'New' }] });
  await typed;
  asked[0].answer({ models: [{ id: 'm-old', label: 'Old' }] });
  await boot; await settle();
  assert.deepEqual(saved.at(-1), { provider: 'anthropic', key: 'sk-ant-new', model: 'm-new' }, 'the key typed last is kept, whichever answer lands last');
  // clearing a key leaves nothing in use, and says so (the provider list above
  // the key, not this line, says what replies use instead)
  const own = rig(true);
  await own.applyKey('');
  assert.equal(own.saved.at(-1), null);
  assert.equal(own.ui.bStatus.textContent, 'No key saved.');
});

await ok('Kamera: the device list and the lend/borrow notes refresh while the Kamera tab shows, and only then', async () => {
  const src = cut('    if (link && lender && lendEl && borrowEl) {');
  const select = (first) => ({ value: '', options: [{ value: '', textContent: first }], on: {},
    set innerHTML(v) { this.options = []; }, appendChild(o) { this.options.push(o); }, addEventListener(t, f) { this.on[t] = f; } });
  const lendEl = select('not lending'), borrowEl = select('not borrowing');
  const lendNote = { textContent: '' }, borrowNote = { textContent: '' };
  let screens = [], asks = 0, borrowing = null, eye = { from: null };
  const fetch = async () => { asks += 1; return { json: async () => ({ screens }) }; };
  const link = { id: 'mac', borrowing: () => borrowing, status: () => eye, onState() {}, onLend() {}, borrow(id) { borrowing = id; }, release() { borrowing = null; } };
  const lender = { to: () => null, status: () => ({}), start() {}, stop() {} };
  let tick = null;
  const modal = { hidden: false }, doc = { hidden: false, createElement: () => ({}) }, onPaneShown = {};
  const pane = new Function('link', 'lender', 'lendEl', 'lendNote', 'borrowEl', 'borrowNote', 'handsEl', 'modal', 'document', 'onPaneShown', 'fetch', 'setInterval', 'window', 'isSignedIn',
    `let shownPane = 'kamera';\n${src}\nreturn (p) => { shownPane = p; };`)(
    link, lender, lendEl, lendNote, borrowEl, borrowNote, null, modal, doc, onPaneShown, fetch, (fn) => { tick = fn; }, {}, () => true);
  await settle();
  assert.equal(lendNote.textContent, 'No other device of yours is signed in right now.');
  // the phone signs in while the Mac's Kamera tab is open
  screens = [{ deviceId: 'phone', label: 'Phone', watching: true }];
  tick(); await settle();
  assert.deepEqual(borrowEl.options.map((o) => o.value), ['', 'phone'], 'the phone shows up without a tab switch');
  assert.equal(lendNote.textContent, '', 'and the note no longer says there is no other device');
  // borrowing it: the note follows the frames as they arrive
  borrowEl.value = 'phone';
  borrowEl.on.change();
  assert.equal(borrowNote.textContent, 'Asking…');
  eye = { from: 'phone', seeing: true, hands: 0, frames: 12 };
  tick();
  assert.match(borrowNote.textContent, /^Receiving 12 frames/);
  eye = { ...eye, frames: 40 };
  tick();
  assert.match(borrowNote.textContent, /^Receiving 40 frames/);
  // nobody looking: another tab, a closed sheet, a hidden page
  borrowing = null;
  const before = asks;
  pane('room'); tick();
  modal.hidden = true; pane('kamera'); tick();
  modal.hidden = false; doc.hidden = true; tick();
  assert.equal(asks, before, 'no fetch while nobody can see the list');
  doc.hidden = false;
  // coming back to the tab brings the notes up to date at once
  borrowing = 'phone';
  eye = { ...eye, frames: 55 };
  onPaneShown.kamera();
  assert.match(borrowNote.textContent, /^Receiving 55 frames/);
  const room = SET.slice(SET.indexOf('onPaneShown.room'), SET.indexOf('\n', SET.indexOf('onPaneShown.room')));
  assert.ok(!/refreshScreens|fill\(/.test(room), 'showing Room, where these controls are not, fetches nothing for them');
});

await ok('Voice: a row from the old service\'s list, and a key pasted just before switching, stay with their own service', async () => {
  // Service switched to Cartesia; the ElevenLabs rows are still on screen
  let stored = { voiceId: 'browser', provider: 'cartesia', models: { elevenlabs: 'eleven_v4' }, settings: {} };
  const getActive = () => JSON.parse(JSON.stringify(stored));
  const setActive = (a) => { stored = a; };
  const selectVoice = new Function('getActive', 'setActive', 'document', 'syncDefaultsSummary', 'syncDelivery', 'browsing', 'markVoiceRows',
    `${cut('  function selectVoice(', '\n  }\n')}\nreturn selectVoice;`)(getActive, setActive, { querySelectorAll: () => [] }, () => {}, () => {}, 'cartesia', () => {});
  selectVoice('browser', '', 'cartesia', 'Moira');
  assert.deepEqual([stored.voiceId, stored.deviceVoice, stored.provider], ['browser', 'Moira', 'cartesia'], 'a free voice on this device: chosen, the service left alone');
  selectVoice('browser');
  assert.equal(stored.deviceVoice, '', "the free voice's own row: the best one here again");
  selectVoice('rachel', 'Rachel', 'elevenlabs');
  assert.deepEqual([stored.voiceId, stored.provider], ['rachel', 'elevenlabs'], 'saved under the service it was listed by');
  const asked = [], spokeOn = [];
  const sample = new Function('getActive', 'fetch', 'voiceKeyHeader', 'SAMPLE', 'window', 'URL', 'Audio', 'playExclusive', 'browsing', '$', 'voiceSpoke',
    `${cut('  async function sample(', '\n  }\n')}\nreturn sample;`)(getActive, async (url, o) => { asked.push(o); return { ok: true, status: 200, blob: async () => ({}) }; },
    (p) => ({ 'x-voice-key': 'key-' + p }), 'Hello.', {}, { createObjectURL: () => 'blob:x', revokeObjectURL() {} }, class { }, () => {}, 'cartesia', () => null, (p) => spokeOn.push(p));
  await sample('rachel', { disabled: false }, 'elevenlabs');
  assert.deepEqual(spokeOn, ['elevenlabs'], 'a sample that sounds is that service speaking again');
  assert.equal(JSON.parse(asked[0].body).provider, 'elevenlabs', '▶ asks the row\'s own service');
  assert.equal(JSON.parse(asked[0].body).model, 'eleven_v4');
  assert.equal(asked[0].headers['x-voice-key'], 'key-elevenlabs');
  // each row is made knowing its service, and passes it on
  const row = cut('  function voiceRow(', '\n  }\n');
  assert.match(row, /selectVoice\(v\.id, v\.name, p\)/);
  assert.match(row, /sample\(v\.id, play, p\)/);
  const load = cut('    async function loadVoiceList() {');
  assert.equal((load.match(/voiceRow\([^;]*, p\)\)/g) || []).length, 3, 'the browser row, your voices and the Default drawer');
  assert.match(SET, /voiceRow\(\{ id: r\.voice_id[^;]*'elevenlabs'\)/, 'a designed voice is ElevenLabs\'s, whatever is browsed when it saves');
  // the Model select still holds ElevenLabs's models while Cartesia's load
  assert.match(load, /modelsSeen\[p\] = data\.models \|\| \[\];\n\s*vModelFor = p;/);
  const vModelSel = { value: 'eleven_v4_turbo', on: {}, addEventListener(t, f) { this.on[t] = f; } };
  new Function('getActive', 'setActive', 'vModelSel', 'syncDelivery', 'vModelFor', 'browsing', cut("    vModelSel.addEventListener('change'", '\n    });\n'))(
    getActive, setActive, vModelSel, () => {}, 'elevenlabs', 'cartesia');
  vModelSel.on.change();
  assert.deepEqual(stored.models, { elevenlabs: 'eleven_v4_turbo' }, 'a model is remembered for the service it belongs to');

  // a key pasted for OpenAI, then Service switched inside the half second
  const keys = { openai: '', cartesia: 'c-key' };
  const timers = [];
  const field = (value) => ({ value, on: {}, attrs: {}, addEventListener(t, f) { this.on[t] = f; }, setAttribute(k, v) { this.attrs[k] = String(v); } });
  const voiceKeyEl = field(''), providerSel = field('openai');
  const wire = new Function('voiceKeyEl', 'providerSel', 'setVoiceKey', 'getVoiceKey', 'loadVoiceList', 'serviceOf', 'VOICE_SERVICES', 'setTimeout', 'clearTimeout',
    `let browsing = 'openai';\n${cut('    const showService = () => {', '\n    };\n')}${cut('    let vkTimer = null;', '\n    });\n')}${cut("    providerSel.addEventListener('change'", '\n    });\n')}`);
  wire(voiceKeyEl, providerSel, (k, p) => { keys[p] = k; }, (p) => keys[p] || '', () => {}, (p) => p,
    { openai: { hint: 'OpenAI API key' }, cartesia: { hint: 'Cartesia API key' } },
    (fn) => { timers.push({ fn, live: true }); return timers.length; }, (id) => { if (timers[id - 1]) timers[id - 1].live = false; });
  voiceKeyEl.value = 'sk-pasted';
  voiceKeyEl.on.input();
  providerSel.value = 'cartesia';
  providerSel.on.change();
  for (const t of timers) if (t.live) t.fn();
  assert.equal(keys.openai, 'sk-pasted', 'the pasted key is kept, for OpenAI');
  assert.equal(voiceKeyEl.attrs['aria-label'], 'Cartesia API key', 'the key field\'s name stays the last service\'s (test/field-names.test.mjs)');
  assert.equal(keys.cartesia, 'c-key', 'and Cartesia\'s is untouched');
  assert.equal(voiceKeyEl.value, 'c-key', 'the field shows the service now chosen');
});

// --- the voice in the page: the person's own key, or the browser's ---------------
// voice.js runs in a page; here it gets just enough of one: a speechSynthesis
// that says each line at once, an AudioContext it never plays through, and a
// fetch that answers the way /api/voice/tts does. The site has no voice
// account of its own since 2026-10-12, so a service is asked only on the
// person's own key, and a voice chosen from the site's old account, or any
// service's voice whose key is gone, is the browser's.
console.log('\nthe voice, on your own key only:');
{
  const realFetch = globalThis.fetch, realWarn = console.warn, realNow = Date.now;
  const spoken = [], asked = [], store = { 'y3k.voice.ending': 'last' };   // (its closing told already: voice-ends.test.mjs)
  let answer = null;
  // A sentence the service does speak is decoded and played at once.
  const played = [];
  globalThis.window = {
    speechSynthesis: { speak(u) { spoken.push(u.text); u.onend?.(); }, getVoices: () => [], cancel() {} },
    AudioContext: class {
      constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; }
      async decodeAudioData() { return { duration: 0.01 }; }
      // (2026-10-22: a meter reads the spectrum too, for the sand plate's note — voice.js getByteFrequencyData)
      createAnalyser() { return { fftSize: 0, frequencyBinCount: 4, connect() {}, disconnect() {}, getByteTimeDomainData() {}, getByteFrequencyData() {} }; }
      createBufferSource() { const s = { connect() {}, stop() {}, start() { played.push(1); setTimeout(() => s.onended?.(), 0); } }; return s; }
    },
  };
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true,
    value: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } } });
  globalThis.fetch = async (url, o) => { asked.push({ headers: o.headers, body: JSON.parse(o.body) }); return answer(); };
  const refusal = (error, status = 429) => () => ({ ok: false, status, json: async () => ({ error }) });
  console.warn = () => {}; // each failed sentence is logged on its way to the browser voice
  try {
    const V = await import('../src/voice.js');
    const { createVoice, readRefusal } = V;
    const notices = [];
    const voice = createVoice({ onNotice: (m) => notices.push(m) });
    const reply = (lines, { voiceId = 'pre-roger', provider = 'elevenlabs' } = {}) => new Promise((done) => {
      const sp = voice.speaker({ voiceId, provider, onEnd: done });
      for (const l of lines) sp.push(l);
      sp.end();
    });

    await ok('no key of your own: no service is asked, whatever voice is saved, and every word is the browser\'s', async () => {
      answer = () => assert.fail('a service was asked without a key of the person\'s');
      // a voice saved from the site's old ElevenLabs account, and voices of
      // the other services whose keys were cleared
      for (const [voiceId, provider] of [['pre-roger', 'elevenlabs'], ['pre-roger', undefined], ['nova', 'openai'], ['c-en', 'cartesia']]) {
        await reply(['Hello there.'], { voiceId, provider });
      }
      assert.equal(asked.length, 0, 'a service that can only refuse was asked');
      assert.deepEqual(spoken, ['Hello there.', 'Hello there.', 'Hello there.', 'Hello there.'], 'a sentence went unsaid');
      assert.equal(notices.length, 0, 'told of a refusal nobody made');
      assert.equal(await voice.speakAudio('Hi.', 'pre-roger', {}, { provider: 'elevenlabs' }), false, 'speakAudio hands it to the browser voice too');
      assert.equal(asked.length, 0);
      assert.equal(V.browserVoice({ voiceId: 'pre-roger', provider: 'elevenlabs' }), true);
      assert.equal(V.browserVoice({ voiceId: 'browser', provider: 'openai' }), true);
      // the airden voice reads the same answer (main.js)
      assert.match(readFileSync(join(ROOT, 'src/main.js'), 'utf8'), /if \(browserVoice\(w\) && !voice\.ttsSupported\) return null;/);
    });

    await ok('with your own key that service is asked, with it; the per-minute limiter\'s 429 is not a refusal: nothing is told, and the next reply asks again', async () => {
      spoken.length = 0;
      store['y3k.voicekey'] = 'el-mine';
      assert.equal(V.browserVoice({ voiceId: 'pre-roger', provider: 'elevenlabs' }), false);
      answer = refusal('rate limited');
      await reply(['One moment.']);
      assert.deepEqual(spoken, ['One moment.'], 'still spoken, by the browser');
      assert.equal(asked.length, 1);
      assert.equal(asked[0].headers['x-voice-key'], 'el-mine');
      assert.equal(notices.length, 0);
      await reply(['And again.']);
      assert.equal(asked.length, 2, 'the next reply asks again');
      // another service's key is its own: ElevenLabs' never speaks for OpenAI
      await reply(['Not on that key.'], { voiceId: 'nova', provider: 'openai' });
      assert.equal(asked.length, 2, 'OpenAI was asked on the ElevenLabs key');
      delete store['y3k.voicekey'];
      assert.equal(V.browserVoice({ voiceId: 'pre-roger', provider: 'elevenlabs' }), true, 'a key cleared: the browser\'s again');
    });

    await ok('the page shows a notice as a toast held long enough to read, not as the presence\'s caption', () => {
      const main = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
      const at = main.indexOf('const voice = createVoice({');
      assert.ok(at >= 0, 'main.js makes the voice');
      const made = main.slice(at, main.indexOf('\n});\n', at));
      const hold = made.match(/onNotice: \(said\) => toast\(said, Math\.max\((\d+), said\.length \* (\d+)\)\)/);
      assert.ok(hold, 'main.js hands onNotice to the toast');
      assert.ok(Number(hold[1]) >= 9000, 'never less than nine seconds');
      assert.ok(Number(hold[2]) >= 60, 'and a longer notice (voice.js refusalNotice) longer: about a second for every sixteen characters');
      assert.match(main, /function toast\(msg, ms = 3200\) \{[^}]*setTimeout\([^\n]*, ms\);/);
    });

    await ok('Settings: ▶ refused by the limiter notes nothing, and no pane counts an allowance on the site\'s keys', async () => {
      const els = {};
      const $ = (id) => (els[id] ||= { id, textContent: '', innerHTML: '', hidden: false, classList: { remove() {} }, querySelectorAll: () => [] });
      const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const sample = new Function('getActive', 'fetch', 'voiceKeyHeader', 'SAMPLE', 'window', 'URL', 'Audio', 'playExclusive', 'browsing', '$',
        'readRefusal', 'noteRefusal', 'voiceSpoke', 'sayVoiceStatus', 'esc',
        `${cut('  async function sample(', '\n  }\n')}\nreturn sample;`)(() => ({ settings: {}, models: {} }), async () => refusal('rate limited')(),
        () => ({}), 'Hello.', {}, {}, class { }, () => {}, 'elevenlabs', $,
        readRefusal, () => assert.fail('the limiter is not a service refusal'), () => assert.fail('nothing spoke'), () => assert.fail('the list\'s line was written over'), esc);
      const play = { disabled: false };
      await sample('pre-roger', play, 'elevenlabs');
      assert.equal(play.disabled, false);
      // the site's own voice and brain are gone (2026-10-12): nothing in
      // Settings counts them, and the Voice pane has no line for them
      assert.ok(!/voice-house|syncHouseVoice|listOnHouse|houseVoiceResting|site brain|site voice|\.house\b/.test(SET), 'Settings still counts an allowance on the site\'s keys');
      // the Usage pane: the person's own ledger, whatever an older server sends
      const empty = { requests: 0, in: 0, out: 0, cost: 0 };
      let usage = null, here = true, asks = 0;
      const pane = new Function('$', 'fetch', 'esc', 'reducedMotion', 'animate', 'isSignedIn',
        `${cut('  const money = (n)', '\n  }\n')}\nreturn { refreshUsage };`)(
        $, async () => { asks += 1; if (usage === 'down') throw new TypeError('Failed to fetch'); return { status: usage?.error ? 401 : usage === 'page' ? 502 : 200, json: async () => { if (usage === 'page') throw new SyntaxError('Unexpected token <'); return usage; } }; }, (s) => String(s), () => true, () => {}, () => here);
      usage = { usage: { lifetime: { ...empty, requests: 3, cost: 0.42 }, today: empty, byDay: [], byModel: [] },
        house: { brain: { spentUsd: 0.42, capUsd: 2, siteResting: false }, voice: { usedChars: 1200, capChars: 20000, siteResting: false } } };
      await pane.refreshUsage();
      assert.match(els['usage-panel'].innerHTML, /lifetime<\/span> 3 calls/);
      assert.ok(!/site|allowance|characters today/.test(els['usage-panel'].innerHTML), 'an allowance on the site\'s keys is shown');
      usage = { error: 'sign in' };
      await pane.refreshUsage();
      assert.equal(els['usage-panel'].textContent, 'Sign in to see your usage.');
      // no answer is not "sign in" (23 Dec 2026): the site down, a page instead of an answer, an answer that says nothing
      for (const u of ['down', 'page', {}]) {
        usage = u; els['usage-panel'].textContent = '';
        await pane.refreshUsage();
        assert.equal(els['usage-panel'].textContent, 'The site did not answer. Open Settings again to see your usage.', JSON.stringify(u));
      }
      // and a guest is told to sign in without the site being asked
      here = false; const before = asks;
      await pane.refreshUsage();
      assert.equal(els['usage-panel'].textContent, 'Sign in to see your usage.');
      assert.equal(asks, before, 'a guest\'s usage is asked for');
    });

    // --- why the voice changed ----------------------------------------------
    console.log('\nwhy the voice changed, in the page:');
    Date.now = realNow;
    // a key of your own for each service: only then is a service asked
    store['y3k.voicekey'] = 'el-mine';
    store['y3k.voicekey.openai'] = 'sk-voice-mine';
    store['y3k.voicekey.cartesia'] = 'c-mine';
    const said = [];
    const v2 = createVoice({ onNotice: (m) => said.push(m) });
    // what /api/voice/tts answers when the service said no (server.mjs)
    const no = (reason, provider, extra = {}) => () => ({ ok: false, status: 502,
      json: async () => ({ error: 'fixed sentence', reason, provider, upstream: 401, ...extra }) });
    const sound = () => ({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(4) });
    const say = (line, provider, voiceId = 'v-1') => new Promise((done) => {
      const sp = v2.speaker({ voiceId, provider, onEnd: done });
      sp.push(line); sp.end();
    });
    const CREDITS_EL = "ElevenLabs says your account is out of characters. Your presence is using the browser's voice until you top up or choose another in Settings → Voice.";

    await ok('a refusal is told once per service and reason in this tab, and every word is still spoken', async () => {
      spoken.length = 0; asked.length = 0;
      answer = no('credits', 'elevenlabs');
      await say('Hello there.', 'elevenlabs');
      await say('Still here.', 'elevenlabs');
      assert.deepEqual(spoken, ['Hello there.', 'Still here.'], 'the browser voice says each one');
      assert.equal(asked.length, 2, 'each reply asks the service first');
      assert.deepEqual(said, [CREDITS_EL], 'told once');
      answer = no('key', 'elevenlabs');
      await say('Again.', 'elevenlabs');
      assert.equal(said.length, 2, 'another reason is news');
      assert.match(said[1], /^ElevenLabs did not accept your key\. /);
      answer = no('credits', 'openai');
      await say('Hi.', 'openai', 'nova');
      assert.equal(said[2], "OpenAI says your account is out of credits. Your presence is using the browser's voice until you top up or choose another in Settings → Voice.");
      // a second voice in the same tab (airden's, a reply's) does not tell it again
      const v3 = createVoice({ onNotice: (m) => said.push(m) });
      await new Promise((done) => { const sp = v3.speaker({ voiceId: 'nova', provider: 'openai', onEnd: done }); sp.push('Once more.'); sp.end(); });
      assert.equal(said.length, 3);
    });

    await ok('rate and down are told only when three sentences in a row are refused; one that speaks starts the count again', async () => {
      said.length = 0;
      answer = no('rate', 'cartesia');
      await say('One.', 'cartesia'); await say('Two.', 'cartesia');
      assert.equal(said.length, 0, 'two in a row pass without a word');
      answer = sound;
      await say('Three, heard.', 'cartesia');
      assert.equal(spoken.at(-1), 'Two.', 'that one was the service\'s own voice');
      answer = no('rate', 'cartesia');
      await say('Four.', 'cartesia'); await say('Five.', 'cartesia');
      assert.equal(said.length, 0, 'the count started again');
      await say('Six.', 'cartesia');
      assert.deepEqual(said, ["Cartesia says too many requests are being made at once. Your presence is using the browser's voice until it accepts them again."]);
      await say('Seven.', 'cartesia');
      assert.equal(said.length, 1, 'and not again');
      // another service keeps its own count (OpenAI's starts again here: its
      // credits were refused twice above, and those count too)
      answer = sound;
      await say('Heard.', 'openai', 'nova');
      answer = no('down', 'openai', { upstream: 503 });
      await say('A.', 'openai', 'nova'); await say('B.', 'openai', 'nova');
      assert.equal(said.length, 1, 'two in a row on OpenAI');
      answer = no('down', 'cartesia', { upstream: 0 });
      await say('C.', 'cartesia');
      assert.equal(said.at(-1), "Cartesia could not speak the last three sentences. Your presence is using the browser's voice until it answers again.",
        'Cartesia had three refusals in a row, of either reason');
      answer = no('down', 'openai', { upstream: 503 });
      await say('D.', 'openai', 'nova');
      assert.equal(said.at(-1), "OpenAI could not speak the last three sentences. Your presence is using the browser's voice until it answers again.");
    });

    await ok('Settings: the last refusal is kept with its time until that service speaks again', async () => {
      const seen = [];
      const unwatch = V.watchRefusal((x) => seen.push(x));
      answer = no('voice', 'elevenlabs', { upstream: 404 });
      await say('Where did it go?', 'elevenlabs');
      const kept = V.lastRefusal();
      assert.deepEqual({ ...kept, at: 0 }, { provider: 'elevenlabs', reason: 'voice', upstream: 404, at: 0 });
      assert.ok(Math.abs(kept.at - Date.now()) < 5000);
      assert.equal(seen.at(-1), kept, 'the pane is told as it happens');
      V.voiceSpoke('openai');
      assert.equal(V.lastRefusal(), kept, 'another service speaking does not clear it');
      answer = sound;
      await say('Here it is.', 'elevenlabs');
      assert.equal(V.lastRefusal(), null, 'ElevenLabs spoke: it goes');
      assert.equal(seen.at(-1), null);
      unwatch();
      // the line itself
      const at = new Date(2026, 9, 8, 14, 2).getTime();
      const line = (x) => V.refusalLine({ provider: 'elevenlabs', reason: 'credits', upstream: 401, at, ...x });
      assert.equal(line(), 'Last answer from ElevenLabs, 14:02: out of characters.');
      assert.equal(line({ house: true }), 'Last answer from ElevenLabs, 14:02: out of characters.', 'an older server\'s house flag names no account of the site\'s');
      assert.equal(line({ provider: 'openai' }), 'Last answer from OpenAI, 14:02: out of credits.');
      assert.equal(line({ reason: 'key' }), 'Last answer from ElevenLabs, 14:02: key not accepted.');
      assert.equal(line({ reason: 'voice' }), 'Last answer from ElevenLabs, 14:02: voice not found.');
      assert.equal(line({ reason: 'rate' }), 'Last answer from ElevenLabs, 14:02: too many requests.');
      assert.equal(line({ reason: 'down', upstream: 503 }), 'Last answer from ElevenLabs, 14:02: error 503.', 'the status code, here only');
      assert.equal(line({ reason: 'down', upstream: 0, provider: 'cartesia' }), 'Last try with Cartesia, 14:02: no answer.');
      assert.equal(V.refusalLine(null), '');
    });

    await ok('Settings → Voice shows it under the list\'s line, and ▶ notes its own without a toast', async () => {
      const els = {};
      const $ = (id) => (els[id] ||= { id, innerHTML: '' });
      const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const sayVoiceStatus = new Function('$', 'esc', 'refusalLine', 'lastRefusal', 'watchRefusal',
        `${cut('  let voiceSaid = ', '\n  watchRefusal(() => sayVoiceStatus());\n')}\nreturn sayVoiceStatus;`)($, esc, V.refusalLine, V.lastRefusal, V.watchRefusal);
      sayVoiceStatus(esc('Choose a voice.'));
      assert.equal(els['voice-status'].innerHTML, 'Choose a voice.');
      // ▶ on a voice whose key was refused
      const before = said.length;
      const sample = new Function('getActive', 'fetch', 'voiceKeyHeader', 'SAMPLE', 'window', 'URL', 'Audio', 'playExclusive', 'browsing', '$',
        'readRefusal', 'noteRefusal', 'voiceSpoke', 'sayVoiceStatus', 'esc',
        `${cut('  async function sample(', '\n  }\n')}\nreturn sample;`)(() => ({ settings: {}, models: {} }), async () => no('key', 'cartesia')(),
        () => ({}), 'Hello.', {}, {}, class { }, () => {}, 'cartesia', $, V.readRefusal, V.noteRefusal, V.voiceSpoke, sayVoiceStatus, esc);
      await sample('c-en', { disabled: false }, 'cartesia');
      assert.match(els['voice-status'].innerHTML, /^Choose a voice\.<div class="voice-last">Last answer from Cartesia, \d\d:\d\d: key not accepted\.<\/div>$/);
      assert.equal(said.length, before, 'no toast for ▶');
      // the list is drawn again (a key typed, the service switched): the line stays
      sayVoiceStatus('Add an <code>Cartesia</code> key above to use its voices.');
      assert.match(els['voice-status'].innerHTML, /<\/code> key above to use its voices\.<div class="voice-last">Last answer from Cartesia/);
      // a reply on Cartesia speaks: it goes, with the sheet open
      answer = sound;
      await say('Fine now.', 'cartesia');
      assert.equal(els['voice-status'].innerHTML, 'Add an <code>Cartesia</code> key above to use its voices.');
      // the list writes through sayVoiceStatus, never straight into #voice-status
      const load = cut('    async function loadVoiceList() {');
      assert.ok(!/status\.(textContent|innerHTML)|\$\('voice-status'\)/.test(load));
      assert.equal((load.match(/sayVoiceStatus\(/g) || []).length, 2);
    });

    await ok('readRefusal reads only what the route sends: a known service and one of the five reasons', async () => {
      const read = (status, body) => readRefusal({ status, json: async () => (body instanceof Error ? Promise.reject(body) : body) });
      assert.deepEqual(await read(502, { error: 'x', reason: 'credits', provider: 'openai', upstream: '429', house: true }),
        { no: { provider: 'openai', reason: 'credits', upstream: 429 } }, 'an older server\'s house flag is not carried');
      assert.equal((await read(502, { reason: 'credits', provider: 'toString' })).no, null);
      assert.equal((await read(502, { reason: 'constructor', provider: 'openai' })).no, null);
      assert.equal((await read(502, { error: 'voice service unavailable' })).no, null);
      assert.deepEqual(await read(502, new SyntaxError('not json')), { no: null });
      assert.deepEqual(await read(429, { error: 'rate limited' }), { no: null }, 'the per-minute limiter');
      assert.deepEqual(await read(429, { error: "Today's voice on the site's account is used up." }), { no: null }, 'an older server\'s allowance is not a service refusal');
    });

    await ok('every notice is plain: no em dash, the service by name, your own account, and what happens next', () => {
      assert.deepEqual(V.VOICE_NAMES, Object.fromEntries(Object.entries(VOICE_PROVIDERS).map(([k, x]) => [k, x.name])), 'the server\'s names');
      assert.deepEqual(V.VOICE_SPENT, SPENT);
      for (const provider of Object.keys(VOICE_PROVIDERS)) {
        for (const reason of REFUSALS) {
          for (const house of [false, true]) {   // an older server's flag changes nothing
            const n = V.refusalNotice({ provider, reason, house });
            assert.ok(!/—|–/.test(n), n);
            assert.ok(n.startsWith(VOICE_PROVIDERS[provider].name), n);
            assert.ok(!/site/.test(n), 'a notice speaks of the site\'s key or account: ' + n);
            assert.match(n, /Your presence is using the browser's voice until /, n);
          }
        }
      }
      assert.equal(V.refusalNotice({ provider: 'elevenlabs', reason: 'credits' }), CREDITS_EL);
      assert.equal(V.refusalNotice({ provider: 'cartesia', reason: 'voice' }),
        "Cartesia could not find the voice you chose. Your presence is using the browser's voice until you choose another in Settings → Voice.");
      assert.ok(!/house|usedUp|site's (voice|account)/i.test(readFileSync(join(ROOT, 'src/voice.js'), 'utf8').replace(/^\s*\/\/.*$/gm, '')), 'voice.js still knows a site voice');
      delete store['y3k.voicekey']; delete store['y3k.voicekey.openai']; delete store['y3k.voicekey.cartesia'];
    });
  } finally {
    globalThis.fetch = realFetch; console.warn = realWarn; Date.now = realNow;
    delete globalThis.window; delete globalThis.SpeechSynthesisUtterance; delete globalThis.localStorage;
    delete globalThis.requestAnimationFrame; delete globalThis.cancelAnimationFrame;
  }
}

// --- the routes -----------------------------------------------------------------
const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const DATA = mkdtempSync(join(tmpdir(), 'y3k-voice-'));
const LOG = join(DATA, 'upstream.log');
const PASSWORD = 'voice-' + Math.random().toString(36).slice(2);
const port = await freePort();
const BASE = `http://127.0.0.1:${port}`;
// ELEVENLABS_API_KEY stays SET, the way an old deploy's dashboard may still
// have it: the server must never read it, for anyone, the founder included.
const SITE_EL_KEY = 'site-el-key';
async function boot() {
  const child = spawn(process.execPath, ['--import', './test/fakes/voice-upstream.mjs', 'server.mjs'], {
    cwd: ROOT, stdio: 'ignore',
    env: { ...process.env, PORT: String(port), DATA_DIR: DATA, FOUNDER_PASSWORD: PASSWORD, ANTHROPIC_API_KEY: '', RENDER: '',
      ELEVENLABS_API_KEY: SITE_EL_KEY, FAKE_VOICE_LOG: LOG, RATE_MAX: '500' },
  });
  for (let i = 0; i < 100; i++) { try { if ((await fetch(`${BASE}/api/health`)).ok) break; } catch { /* booting */ } await new Promise((r) => setTimeout(r, 120)); }
  return child;
}
const server = await boot();
const sent = () => (existsSync(LOG) ? readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
// everything that ever went out, kept across each clearing, for the last check
const everSent = [];
const clearLog = () => { everSent.push(...sent()); writeFileSync(LOG, ''); };
const post = (path, body, { cookie, headers = {} } = {}) => fetch(BASE + path, {
  method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...headers }, body: JSON.stringify(body),
});
const get = (path, { cookie, headers = {} } = {}) => fetch(BASE + path, { headers: { ...(cookie ? { cookie } : {}), ...headers } });
async function login(identifier, password) {
  const r = await post('/api/auth/login', { identifier, password });
  return (r.headers.get('set-cookie') || '').split(';')[0];
}

try {
  console.log('\nthe routes:');
  const founder = await login('colinbiorio@gmail.com', PASSWORD);
  assert.ok(founder, 'the founder signs in');
  const su = await post('/api/auth/signup', { email: 'listener@example.com', username: 'listener', password: 'a-long-password-1', age17: true, terms: true });
  const someone = (su.headers.get('set-cookie') || '').split(';')[0];
  assert.ok(someone, 'someone else signs up');

  await ok('without a key of their own nobody hears anything — signed out, signed in, or the founder — and nothing is asked of any service', async () => {
    clearLog();
    for (const [who, cookie] of [['nobody', undefined], ['someone', someone], ['the founder', founder]]) {
      for (const p of ['elevenlabs', 'openai', 'cartesia']) {
        const l = await get('/api/voice/list?provider=' + p, { cookie }).then((r) => r.json());
        assert.deepEqual({ available: l.available, voices: l.voices }, { available: false, voices: [] }, `${who}, ${p}`);
        assert.ok(!('house' in l), 'a list still says whose account it is');
        assert.equal((await post('/api/voice/tts', { text: 'hi', voiceId: 'pre-roger', provider: p }, { cookie })).status, 400, `${who}, ${p}`);
      }
      // designing, saving and deleting were the founder's on the site's
      // account; there is no such account now, for the founder either
      assert.equal((await post('/api/voice/design', { description: 'a calm, warm voice with a low register' }, { cookie })).status, 400, who);
      assert.equal((await post('/api/voice/save', { generatedVoiceId: 'gen-1', name: 'Mine' }, { cookie })).status, 400, who);
      assert.equal((await post('/api/voice/delete', { voiceId: 'own-nb' }, { cookie })).status, 400, who);
    }
    assert.equal(sent().length, 0);
  });

  await ok('on your own ElevenLabs key: your voices, the stock ones, and the models', async () => {
    clearLog();
    const l = await get('/api/voice/list?provider=elevenlabs', { cookie: someone, headers: { 'x-voice-key': 'el-mine' } }).then((r) => r.json());
    assert.equal(l.available, true);
    assert.ok(!('house' in l));
    assert.deepEqual(l.voices.filter((v) => v.own).map((v) => v.id), ['own-nb', 'own-clone']);
    assert.ok(l.models.some((m) => m.id === 'eleven_v4_turbo' && m.controls.join() === 'stability'));
    assert.ok(sent().length && sent().every((r) => r.headers['xi-api-key'] === 'el-mine'));
  });

  await ok('a chosen model goes out, shaped for it; an unknown one becomes the default', async () => {
    clearLog();
    const mine = { cookie: someone, headers: { 'x-voice-key': 'el-mine' } };
    const r = await post('/api/voice/tts', { text: 'Hello there.', voiceId: 'own-nb', model: 'eleven_v4', settings: { stability: 0.4, speed: 1.1 } }, mine);
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('content-type'), 'audio/mpeg');
    assert.equal(Buffer.from(await r.arrayBuffer()).toString(), 'ID3-fake-mp3');
    const [a] = sent();
    assert.equal(a.path, '/v1/text-to-speech/own-nb');
    assert.deepEqual(a.body, { text: 'Hello there.', model_id: 'eleven_v4', voice_settings: { stability: 0.4, similarity_boost: 0.75 } });
    clearLog();
    await post('/api/voice/tts', { text: 'Hi.', voiceId: 'own-nb', model: 'not a model', settings: null }, mine);
    assert.equal(sent()[0].body.model_id, 'eleven_flash_v2_5');
    assert.equal((await post('/api/voice/tts', { text: { x: 1 }, voiceId: 'own-nb' }, mine)).status, 400);
  });

  await ok('your own OpenAI or Cartesia key speaks for you, passed straight through', async () => {
    clearLog();
    const l = await get('/api/voice/list?provider=openai', { headers: { 'x-voice-key': 'sk-mine' } }).then((r) => r.json());
    assert.equal(l.available, true);
    assert.equal(l.voices.length, 13);
    const r = await post('/api/voice/tts', { text: 'Hi.', voiceId: 'cedar', provider: 'openai', model: 'tts-1-hd' }, { headers: { 'x-voice-key': 'sk-mine' } });
    assert.equal(r.status, 200);
    const speech = sent().find((x) => x.path === '/v1/audio/speech');
    assert.equal(speech.headers.authorization, 'Bearer sk-mine');
    assert.equal(speech.body.model, 'gpt-4o-mini-tts');
    clearLog();
    const c = await get('/api/voice/list?provider=cartesia', { headers: { 'x-voice-key': 'c-mine' } }).then((r) => r.json());
    assert.deepEqual(c.voices.map((v) => v.id), ['c-own', 'c-en', 'c-fr']);
    assert.equal((await post('/api/voice/tts', { text: 'Hi.', voiceId: 'c-en', provider: 'cartesia' }, { headers: { 'x-voice-key': 'c-mine' } })).status, 200);
    assert.equal(sent().find((x) => x.path === '/tts/bytes').body.model_id, 'sonic-3.6');
  });

  await ok('a refused key says so, and the upstream\'s words never reach the page', async () => {
    const l = await get('/api/voice/list?provider=cartesia', { headers: { 'x-voice-key': 'bad-key' } }).then((r) => r.json());
    assert.deepEqual([l.available, l.error], [false, 'key not accepted']);
    const r = await post('/api/voice/tts', { text: 'Hi.', voiceId: 'nova', provider: 'openai' }, { headers: { 'x-voice-key': 'bad-key' } });
    assert.equal(r.status, 502);
    assert.ok(!(await r.text()).includes('invalid key'));
  });

  await ok('a refused sentence says why, in a fixed sentence; the service\'s own words stay in the server log', async () => {
    // [service, key, voice, reason, the service's status]  (test/fakes/voice-upstream.mjs REFUSED)
    const cases = [
      ['elevenlabs', 'el-empty', 'own-nb', 'credits', 401],
      ['elevenlabs', 'bad-key', 'own-nb', 'key', 401],
      ['elevenlabs', 'el-mine', 'gone', 'voice', 404],
      ['elevenlabs', 'el-mine', 'gone400', 'voice', 400],
      ['elevenlabs', 'busy-key', 'own-nb', 'rate', 429],
      ['openai', 'sk-empty', 'nova', 'credits', 429],
      ['openai', 'busy-key', 'nova', 'rate', 429],
      ['openai', 'bad-key', 'nova', 'key', 401],
      ['cartesia', 'c-empty', 'c-en', 'credits', 402],
      ['cartesia', 'c-banned', 'c-en', 'key', 403],
      ['cartesia', 'c-mine', 'c-gone', 'voice', 404],
      ['cartesia', 'down-key', 'c-en', 'down', 503],
      ['openai', 'teapot-key', 'nova', 'down', 418],
      ['elevenlabs', 'offline-key', 'own-nb', 'down', 0],
    ];
    for (const [provider, key, voiceId, reason, upstream] of cases) {
      const r = await post('/api/voice/tts', { text: 'Hi.', voiceId, provider }, { headers: { 'x-voice-key': key } });
      const raw = await r.text();
      assert.equal(r.status, 502, `${provider} ${key}`);
      assert.deepEqual(JSON.parse(raw), { error: refusalError(provider, reason), reason, provider, upstream }, `${provider} ${key}`);
      assert.ok(!/acct-42|quota of|remaining|billing|teapot|invalid key|fetch failed/i.test(raw), raw);
    }
  });

  await ok('a voice is designed on Voice Design v3, or the default model when the account can\'t', async () => {
    clearLog();
    const d = await post('/api/voice/design', { description: 'a calm, warm voice with a low register' }, { cookie: someone, headers: { 'x-voice-key': 'el-mine' } }).then((r) => r.json());
    assert.equal(d.previews.length, 1, 'anyone designs on a key of their own');
    assert.equal(sent()[0].body.model_id, 'eleven_ttv_v3');
    assert.equal(sent()[0].headers['xi-api-key'], 'el-mine');
    clearLog();
    const d2 = await post('/api/voice/design', { description: 'a calm, warm voice with a low register' }, { headers: { 'x-voice-key': 'old-account' } }).then((r) => r.json());
    assert.equal(d2.previews.length, 1);
    assert.deepEqual(sent().map((x) => x.body.model_id), ['eleven_ttv_v3', undefined]);
  });

  await ok('a saved voice takes the name typed for it, tidied and bounded', async () => {
    clearLog();
    const mine = { cookie: founder, headers: { 'x-voice-key': 'el-mine' } };
    const r = await post('/api/voice/save', { generatedVoiceId: 'gen-1', name: '  River\n  the   friend ' + 'x'.repeat(80), description: 'd' }, mine).then((x) => x.json());
    assert.equal(r.voice_id, 'saved-1');
    const name = sent()[0].body.voice_name;
    assert.ok(name.startsWith('River the friend x') && name.length === 60, JSON.stringify(name));
    assert.equal((await post('/api/voice/save', { generatedVoiceId: 'gen-1', name: '   ' }, mine)).status, 400);
  });

  await ok('…and a voice of your own is deleted on your own key', async () => {
    clearLog();
    const r = await post('/api/voice/delete', { voiceId: 'own-nb' }, { cookie: someone, headers: { 'x-voice-key': 'el-mine' } });
    assert.equal(r.status, 502, 'the fake keeps no such door; what matters is whose key asked');
    assert.deepEqual(sent().map((x) => [x.method, x.path, x.headers['xi-api-key']]), [['DELETE', '/v1/voices/own-nb', 'el-mine']]);
  });

  await ok('the ElevenLabs key in the server\'s environment, there all along, never left the machine', () => {
    const all = [...everSent, ...sent()];
    assert.ok(all.length > 20, `only ${all.length} requests went out: the run did not get far`);
    const carried = all.filter((x) => Object.values(x.headers || {}).some((v) => String(v).includes(SITE_EL_KEY)));
    assert.deepEqual(carried, [], 'the site\'s key was sent');
  });
} finally {
  server.kill('SIGTERM');
  await new Promise((r) => server.once('exit', r));
  rmSync(DATA, { recursive: true, force: true });
}


// --- the mic waits three times as long (2026-11-02) -----------------------------
// Colin: "the mic turns off too quickly -- let's triple the required period of silence before we
// cut off the user". The recognizer runs on (continuous), and the module ends it itself once no
// word has come for END_SILENCE_MS; a pause the browser marks as the end of a phrase is not the
// end of the utterance, which is handed on as final once, whole.
console.log('\nthe mic waits for a longer pause:');
{
  const recs = [];
  class FakeRec { constructor() { recs.push(this); } start() {} stop() { this.stopped = true; setTimeout(() => this.onend?.(), 0); } }
  const was = globalThis.window;
  globalThis.window = { ...(was || {}), SpeechRecognition: FakeRec };
  globalThis.requestAnimationFrame = globalThis.requestAnimationFrame || (() => 1);
  globalThis.cancelAnimationFrame = globalThis.cancelAnimationFrame || (() => {});
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    const V = await import('../src/voice.js?mic');
    await ok('three seconds of quiet, not the browser\'s one, before the words are handed on — once, whole', async () => {
      assert.equal(V.END_SILENCE_MS, 3000);
      const heard = [];
      let on = null;
      const voice = V.createVoice({ onTranscript: (t) => heard.push(t), onListeningChange: (x) => { on = x; }, endSilenceMs: 40 });
      await voice.startListening();
      const r = recs.at(-1);
      assert.equal(r.continuous, true, 'the browser still ends it at its own pause');
      const res = (index, parts) => ({ resultIndex: index, results: parts.map(([t, fin]) => Object.assign([{ transcript: t }], { isFinal: fin })) });
      r.onresult(res(0, [['hello', false]]));
      r.onresult(res(0, [['hello there', true]]));   // the browser's end of a phrase
      await sleep(20);
      assert.equal(heard.filter((t) => t.final).length, 0, 'cut off at the browser\'s pause');
      assert.equal(on, true);
      r.onresult(res(1, [['hello there', true], [' and more', false]]));
      await sleep(25);
      assert.equal(heard.filter((t) => t.final).length, 0, 'the clock did not start again with the new words');
      await sleep(60);
      const finals = heard.filter((t) => t.final);
      assert.deepEqual(finals, [{ text: 'hello there and more', final: true }], 'not handed on once, whole');
      assert.equal(r.stopped, true);
      assert.equal(voice.isListening(), false);
      assert.deepEqual(heard.filter((t) => !t.final).map((t) => t.text), ['hello', 'hello there', 'hello there and more']);
    });
  } finally { globalThis.window = was; }
}

// --- cutting in: a reply that can be held, gone on with, or ended, and a microphone under it (24 Dec 2026, cutin.mjs) ---
console.log('\ncutting in, the voice\'s half:');
{
  const recs = [], log = [];
  class FakeRec { constructor() { recs.push(this); } start() { this.on = true; } abort() { this.on = false; this.onend?.(); } stop() { this.abort(); } }
  const synth = { getVoices: () => [], speak: (u) => { log.push(u); }, pause: () => log.push('pause'), resume: () => log.push('resume'), cancel: () => log.push('cancel') };
  const was = globalThis.window, U = globalThis.SpeechSynthesisUtterance;
  class Ctx { constructor() { this.currentTime = 0; this.state = 'running'; } }
  globalThis.window = { ...(was || {}), SpeechRecognition: FakeRec, AudioContext: Ctx, speechSynthesis: synth }; globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const res = (index, parts) => ({ resultIndex: index, results: parts.map(([t, fin]) => Object.assign([{ transcript: t }], { isFinal: fin })) });
  try {
    const V = await import('../src/voice.js?cutin');
    await ok('held, nothing more is said and nothing is lost; gone on with, it says the rest; it knows what was heard, to the word', () => {
      let ends = 0; const sp = V.createVoice({ onTranscript() {} }).speaker({ onEnd: () => { ends += 1; } });
      sp.push('The moon is far away.'); const u = log.pop(); u.onstart(); u.onboundary({ charIndex: 4, charLength: 4 });
      assert.deepEqual([sp.heard(), sp.left()], ['The moon', 'is far away.']);
      sp.hold(); sp.hold(); assert.deepEqual(log.splice(0), ['pause']);
      sp.push('Light crosses it.'); sp.end(); assert.deepEqual(log.splice(0), []);
      assert.equal(sp.left(), 'is far away. Light crosses it.');
      u.onend(); assert.equal(ends, 0, 'it ended with words still held');
      sp.carry(); const l = log.splice(0); assert.equal(l[0], 'resume'); assert.equal(l[1].text, 'Light crosses it.');
      l[1].onstart(); l[1].onend(); assert.deepEqual([ends, sp.heard(), sp.left()], [1, 'The moon is far away. Light crosses it.', '']);
    });
    await ok('ended while it was held, the voice is left able to speak again', () => {
      let ends = 0; const sp = V.createVoice({ onTranscript() {} }).speaker({ onEnd: () => { ends += 1; } });
      sp.push('One.'); log.splice(0); sp.hold(); sp.push('Two.'); sp.stop(); sp.carry();
      assert.deepEqual(log.splice(0), ['pause', 'cancel', 'resume']); assert.equal(ends, 1);
    });
    await ok('the microphone under a reply: its own words are let go as they settle, a line ends after a silence, it opens itself again, and stops for good', async () => {
      const voice = V.createVoice({ onTranscript() {} }), parts = [], lines = []; const n = recs.length;
      const ear = voice.overhear({ silence: 30, onPart: (t) => { parts.push(t); return /sun/.test(t); }, onLine: (t) => lines.push(t) });
      await sleep(140); const r = recs.at(-1); assert.equal(recs.length, n + 1); assert.equal(voice.isListening(), false);
      r.onresult(res(0, [['the moon is far', true]])); r.onresult(res(1, [['the moon is far', true], ['what about the sun', false]]));
      assert.deepEqual(parts, ['the moon is far', 'what about the sun']);
      await sleep(50); assert.deepEqual(lines, ['what about the sun']);
      r.onend(); await sleep(280); assert.equal(recs.length, n + 2, 'deaf after the browser ended it');
      ear.stop(); await sleep(280); assert.equal(recs.length, n + 2); assert.equal(recs.at(-1).on, false);
    });
    await ok('a microphone that is refused is not asked for again and again', async () => {
      const n = recs.length, ear = V.createVoice({ onTranscript() {} }).overhear({ onPart() {}, onLine() {} }); await sleep(140);
      recs.at(-1).onerror({ error: 'not-allowed' }); recs.at(-1).onend(); await sleep(280); assert.equal(recs.length, n + 1); ear.stop();
    });
  } finally { globalThis.window = was; globalThis.SpeechSynthesisUtterance = U; }
}

// --- a microphone that cannot listen says so, and one that died is opened again (2026-11-27) ---
// The recogniser's error was taken for silence whatever it carried, and the room listens again
// after a silence: a microphone the browser had blocked was started three times a second for
// ever. And the meter's stream was kept "for the session" whether or not it was still a
// microphone. (Found looking into Colin's "mic and camera don't seem to be able to be served at
// the same time": neither was that fault, both are what makes a dead mic stay dead.)
console.log('\na microphone that cannot listen, and one that went away:');
{
  const recs = [];
  class FakeRec { constructor() { recs.push(this); } start() {} stop() { this.stopped = true; setTimeout(() => this.onend?.(), 0); } }
  const was = globalThis.window;
  const wasNav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const mkTrack = () => { const t = { kind: 'audio', readyState: 'live', stopped: 0, stop() { t.stopped++; t.readyState = 'ended'; } }; return t; };
  const opened = [];
  class FakeCtx { get sampleRate() { return 48000; } createMediaStreamSource() { return { connect() {}, disconnect() {} }; } createAnalyser() { return { fftSize: 512, frequencyBinCount: 256, connect() {}, disconnect() {}, getByteTimeDomainData() {}, getByteFrequencyData() {} }; } }
  globalThis.window = { ...(was || {}), SpeechRecognition: FakeRec, AudioContext: FakeCtx };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: { getUserMedia: async () => { const tr = [mkTrack()]; const st = { tr, getTracks: () => tr, getAudioTracks: () => tr }; opened.push(st); return st; } } } });
  globalThis.requestAnimationFrame = globalThis.requestAnimationFrame || (() => 1);
  globalThis.cancelAnimationFrame = globalThis.cancelAnimationFrame || (() => {});
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    const V = await import('../src/voice.js?micerr');
    await ok('an error that listening again cannot mend is said once, with why; a silence is still a silence', async () => {
      assert.deepEqual([...V.MIC_FATAL].sort(), ['audio-capture', 'language-not-supported', 'not-allowed', 'service-not-allowed']);
      for (const code of V.MIC_FATAL) assert.ok(V.MIC_WHY[code]?.length > 30, 'no words for ' + code);
      const said = []; const on = [];
      const voice = V.createVoice({ onTranscript: () => {}, onListeningChange: (x) => on.push(x), onMicError: (code, why) => said.push([code, why]) });
      await voice.startListening();
      recs.at(-1).onerror({ error: 'not-allowed' });
      assert.deepEqual(said, [['not-allowed', V.MIC_WHY['not-allowed']]]);
      assert.equal(voice.isListening(), false, 'the listen goes on after an error');
      assert.deepEqual(on, [true, false]);
      recs.at(-1).onerror({ error: 'not-allowed' });           // the browser repeats itself: said once for the listen
      recs.at(-1).onend?.();
      assert.equal(said.length, 1);
      // the errors that ARE a silence: nothing is said, and the room listens again as it always did
      for (const code of ['no-speech', 'aborted', 'network', '', undefined]) {
        await voice.startListening();
        recs.at(-1).onerror({ error: code });
        assert.equal(voice.isListening(), false);
      }
      assert.equal(said.length, 1, 'a pause was reported as a broken microphone');
      // and a room that throws in its reaction does not leave the mic stuck listening
      const rude = V.createVoice({ onTranscript: () => {}, onMicError: () => { throw new Error('the room fell over'); } });
      await rude.startListening();
      recs.at(-1).onerror({ error: 'audio-capture' });
      assert.equal(rude.isListening(), false);
    });
    await ok('the meter\'s microphone is kept only while it is one: an ended track is let go and asked for again', async () => {
      const voice = V.createVoice({ onTranscript: () => {} });
      const before = opened.length;
      await voice.startListening();
      assert.equal(opened.length, before + 1);
      voice.stopListening();
      await voice.startListening();                            // the same conversation: the same microphone, not asked twice
      assert.equal(opened.length, before + 1, 'the microphone is asked for again on every listen (the system\'s mic light flickers)');
      voice.stopListening();
      opened.at(-1).tr[0].readyState = 'ended';                // the system took it: unplugged, or another capture
      await voice.startListening();
      assert.equal(opened.length, before + 2, 'a dead stream was "already open", and the meter read nothing for the rest of the session');
      assert.equal(opened.at(-2).tr[0].stopped, 1, 'the dead stream was not let go');
      voice.stopListening(); voice.releaseMic();
      assert.equal(opened.at(-1).tr[0].stopped, 1);
    });
    await ok('let go while the microphone is still opening: nothing listens once it has, and with the switch off it is closed at once', async () => {
      const ask = navigator.mediaDevices.getUserMedia; let open = null;
      navigator.mediaDevices.getUserMedia = () => new Promise((res) => { open = async () => { res(await ask()); await sleep(0); }; });
      try {
        // a line was typed meanwhile (main.js handle): nothing may hear the reply
        const on = [];
        const voice = V.createVoice({ onTranscript: () => {}, onListeningChange: (x) => on.push(x) });
        const n = recs.length, began = voice.startListening();
        voice.stopListening();
        await open(); await began;
        assert.equal(recs.length, n, 'a listen let go of went on once the microphone opened');
        assert.deepEqual([voice.isListening(), on], [false, [true, false]]);
        await voice.startListening();                          // the next one is its own, and the microphone is there
        assert.deepEqual([recs.length, voice.isListening()], [n + 1, true]);
        voice.stopListening(); voice.releaseMic();
        // switched off meanwhile (main.js stopVoiceMode)
        const off = V.createVoice({ onTranscript: () => {} });
        const later = off.startListening();
        off.stopListening(); off.releaseMic();
        await open(); await later;
        assert.equal(opened.at(-1).tr[0].stopped, 1, 'the microphone stood open with the switch off');
        assert.equal(recs.length, n + 1);
        // let go of, and asked for again before the first had opened: one listen, one microphone
        const twice = V.createVoice({ onTranscript: () => {} });
        const first = twice.startListening(), one = open;
        twice.stopListening();
        const second = twice.startListening(), two = open;
        await one(); await first;
        assert.equal(recs.length, n + 1, 'the listen that was let go of went on in the name of the next');
        await two(); await second;
        assert.deepEqual([recs.length, twice.isListening()], [n + 2, true]);
        assert.deepEqual(opened.slice(-2).map((s) => s.tr[0].stopped), [0, 1], 'two microphones stood open');
        twice.stopListening(); twice.releaseMic();
        assert.equal(opened.at(-2).tr[0].stopped, 1);
      } finally { navigator.mediaDevices.getUserMedia = ask; }
    });
    await ok('a spoken line that komputer takes opens the microphone again, and has no reply; any other has its turn', async () => {
      const main = readFileSync(join(ROOT, 'src', 'main.js'), 'utf8');
      const from = main.indexOf('  onTranscript: ({ text, final }) => {'), to = main.indexOf('\n  },\n', from);
      assert.ok(from > 0 && to > from);
      const heard = async (text, { busy = false, voiceMode = true } = {}) => {
        const log = [];
        const d = { dictation: null, busy, voiceMode, lastInterim: '', heardThisListen: false, showCaption() {}, computerLine: (t) => /^do: /.test(t), hearing: { part() {} }, passedBy: () => false, onListenEnded() {},   // (who is spoken to: address.test.mjs)
          sounded() {}, mayCut: { part() {}, end() {} }, voice: { stopListening: () => log.push('let go'), takeSound: () => null }, queueMessage: (t) => log.push('queued'), handle: (t) => log.push('turn'), armListen: () => log.push('listens'), setTimeout: (fn, ms) => { assert.equal(ms, 300); fn(); } };
        const at = main.indexOf('\nfunction spokenLine('), line = main.slice(at, main.indexOf('\n}\n', at) + 3);   // what a whole line goes to
        new Function('d', `with (d) { ${line}\n return ({ ${main.slice(from, to)}\n} }).onTranscript; }`)(d)({ text, final: true });
        return log;
      };
      assert.deepEqual(await heard('do: open the notes'), ['let go', 'listens'], 'the room is deaf after a line of komputer\'s');
      assert.deepEqual(await heard('do: open the notes', { voiceMode: false }), ['let go']);
      assert.deepEqual(await heard('do: open the notes', { busy: true }), ['let go'], 'the end of that reply opens it');
      assert.deepEqual(await heard('how are you?'), ['let go', 'turn']);
      assert.deepEqual(await heard('how are you?', { busy: true }), ['let go', 'queued']);
    });
    await ok('when a run of komputer\'s ends with the microphone open, the orb goes on saying that it listens', () => {
      const main = readFileSync(join(ROOT, 'src', 'main.js'), 'utf8');
      const line = /\n  onState: \(s\) => (\{ if \(s === 'working'\) .+ \}),\n\}\);\n\/\/ \(15 Dec 2026\) The room's own lines for komputer/.exec(main)?.[1];
      assert.ok(line, 'komputer\'s moods are not where they were');
      const moods = (s, hears) => { const log = []; new Function('d', 's', `with (d) ${line}`)({ body: { setMood: (m) => log.push(m) }, setMoodTag: (m) => log.push(m), voice: { isListening: () => hears }, currentMood: 'tender' }, s); return log; };
      assert.deepEqual([moods('working', true), moods('idle', true), moods('idle', false)], [['thinking', 'thinking'], ['listening', 'listening'], ['calm', 'tender']]);
    });
    await ok('the room ends the spoken conversation on such an error, and says why once', () => {
      const main = readFileSync(join(ROOT, 'src', 'main.js'), 'utf8');
      const h = main.slice(main.indexOf('onMicError: (code, why) => {'), main.indexOf('});', main.indexOf('onMicError: (code, why) => {')));
      assert.ok(h.length > 60, 'the room does not hear a microphone error at all');
      assert.ok(h.includes('dictation = null; voice.stopListening(); voice.releaseMic();'), 'kode\'s dictation ends with the microphone still open');
      assert.ok(/if \(voiceMode\) stopVoiceMode\(\);/.test(h), 'the mode stays on, and the room asks a blocked microphone again three times a second');
      assert.ok(/if \(why\) toast\(why/.test(h), 'nothing tells the person why the microphone went dark');
      // the restart loop it ends: a listen that ends in voice mode is armed again (that is right for a silence)
      assert.ok(/setTimeout\(\(\) => \{ if \(voiceMode && !busy\) armListen\(\); \}, 300\);/.test(main));
    });
  } finally {
    globalThis.window = was;
    if (wasNav) Object.defineProperty(globalThis, 'navigator', wasNav); else delete globalThis.navigator;
  }
}

// THE FREE VOICE, CHOSEN (2026-11-18; src/voice-pick.mjs). The rows are the
// start of what Chrome lists on a Mac set to Spanish, read on the day, and its
// English voices; then a premium Apple voice, Edge's and Google's names.
{
  const { pickVoice, rankVoices, voiceLabel, novelty } = await import('../src/voice-pick.mjs');
  const row = (name, lang, extra = {}) => ({ name, lang, voiceURI: name, localService: true, default: false, ...extra });
  const mac = [
    row('Mónica', 'es-ES', { default: true }), row('Albert', 'en-US'), row('Alice', 'it-IT'), row('Alva', 'sv-SE'),
    row('Amélie', 'fr-CA'), row('Anna', 'de-DE'), row('Bad News', 'en-US'), row('Bahh', 'en-US'), row('Bells', 'en-US'),
    row('Boing', 'en-US'), row('Bubbles', 'en-US'), row('Buenas noticias', 'en-US'), row('Carmit', 'he-IL'),
    row('Cellos', 'en-US'), row('Daniel', 'en-GB'), row('Daria', 'bg-BG'), row('Eddy (español (España))', 'es-ES'),
    row('Eddy (inglés (Reino Unido))', 'en-GB'), row('Eddy (inglés (Estados Unidos))', 'en-US'),
    row('Flo (inglés (Estados Unidos))', 'en-US'), row('Fred', 'en-US'), row('Grandma (inglés (Estados Unidos))', 'en-US'),
    row('Jester', 'en-US'), row('Junior', 'en-US'), row('Karen', 'en-AU'), row('Kathy', 'en-US'), row('Moira', 'en-IE'),
    row('Organ', 'en-US'), row('Ralph', 'en-US'), row('Rishi', 'en-IN'), row('Samantha', 'en-US'),
    row('Superstar', 'en-US'), row('Tessa', 'en-ZA'), row('Trinoids', 'en-US'), row('Whisper', 'en-US'),
    row('Wobble', 'en-US'), row('Zarvox', 'en-US'),
  ];
  console.log('\nthe free voice:');
  await ok('on a Mac in Spanish the old pick read every reply in Daria, a Bulgarian voice; the new one is Samantha', () => {
    const old = mac.find((v) => /samantha|google us english|jenny|aria/i.test(v.name));
    assert.equal(old.name, 'Daria');
    assert.equal(pickVoice(mac).name, 'Samantha');
  });
  await ok('the drawer offers English voices only, and never the singing or novelty ones', () => {
    const r = rankVoices(mac).map((v) => v.name);
    for (const no of ['Mónica', 'Daria', 'Alice', 'Bells', 'Boing', 'Bubbles', 'Cellos', 'Organ', 'Bad News', 'Buenas noticias',
      'Albert', 'Jester', 'Superstar', 'Trinoids', 'Whisper', 'Wobble', 'Zarvox', 'Bahh']) assert.ok(!r.includes(no), no);
    assert.ok(novelty({ name: 'Buenas noticias' }) && novelty({ name: 'Bells' }) && !novelty({ name: 'Samantha' }));
    assert.deepEqual(r.slice(0, 2), ['Samantha', 'Daniel']);
    assert.ok(r.indexOf('Fred') > r.indexOf('Tessa') && r.indexOf('Eddy (inglés (Estados Unidos))') > r.indexOf('Rishi'), 'dated voices last');
  });
  await ok('a premium or enhanced voice comes first; a voice the person chose wins while this device has it', () => {
    const more = [...mac, row('Samantha (Enhanced)', 'en-US', { voiceURI: 'com.apple.voice.enhanced.en-US.Samantha' }),
      row('Ava (Premium)', 'en-US', { voiceURI: 'com.apple.voice.premium.en-US.Ava' })];
    assert.deepEqual(rankVoices(more).slice(0, 3).map((v) => v.name), ['Ava (Premium)', 'Samantha (Enhanced)', 'Samantha']);
    assert.equal(pickVoice(more, { prefer: 'Moira' }).name, 'Moira');
    assert.equal(pickVoice(more, { prefer: 'com.apple.voice.enhanced.en-US.Samantha' }).name, 'Samantha (Enhanced)');
    assert.equal(pickVoice(mac, { prefer: 'a voice from another device' }).name, 'Samantha');
  });
  await ok("other browsers' names: Edge's natural voices first, Google's when it is all there is, null with no English", () => {
    const edge = [row('Microsoft David - English (United States)', 'en-US'), row('Microsoft Maria - Portuguese (Brazil)', 'pt-BR'),
      row('Microsoft Aria Online (Natural) - English (United States)', 'en-US', { localService: false })];
    assert.equal(pickVoice(edge).name, 'Microsoft Aria Online (Natural) - English (United States)');
    const chrome = [row('Google Deutsch', 'de-DE'), row('Google US English', 'en-US', { localService: false }), row('Google UK English Male', 'en-GB')];
    assert.equal(pickVoice(chrome).name, 'Google US English');
    assert.equal(pickVoice([row('Fred', 'en-US'), row('Eddy (English (US))', 'en-US')]).name, 'Fred');
    assert.equal(pickVoice([row('Mónica', 'es-ES'), row('Daria', 'bg-BG')]), null);
    assert.equal(pickVoice([]), null);
  });
  await ok('a row says the name without the language the device wrote into it, and what kind of voice it is', () => {
    assert.deepEqual(voiceLabel(row('Flo (inglés (Reino Unido))', 'en-GB')), { name: 'Flo', lang: 'en-GB', kind: '', local: true });
    assert.deepEqual(voiceLabel(row('Samantha (Enhanced)', 'en-US')), { name: 'Samantha', lang: 'en-US', kind: 'enhanced', local: true });
    assert.equal(voiceLabel(row('Google US English', 'en-US', { localService: false })).local, false);
  });
  await ok('both browser paths in voice.js speak through the pick, as the voice\'s own language; Settings passes the chosen one', () => {
    const src = readFileSync(join(ROOT, 'src', 'voice.js'), 'utf8');
    assert.ok(!/samantha\|google us english\|jenny\|aria/.test(src), 'the old pattern is gone');
    assert.equal((src.match(/freeVoice\(u, deviceVoice\);/g) || []).length, 2);
    assert.ok(/u\.voice = pick; u\.lang = pick\.lang;/.test(src));
    const set = readFileSync(join(ROOT, 'src', 'settings.js'), 'utf8');
    assert.ok(/deviceVoice: a\.deviceVoice \|\| undefined/.test(set), 'speakWith carries it to every speaker');
  });
}

// KOKORO, FREE ON THIS DEVICE (2026-11-18; src/kokoro.js, src/kokoro-worker.js). The worker is
// a stand-in here: the real one was heard in a browser (Settings → Voice), on this Mac's own chip.
{
  const { kokoroVoiceOf, pickKind, sizeLine, toWav, createKokoro, KOKORO_VOICES, KINDS } = await import('../src/kokoro.js');
  console.log('\nkokoro:');
  await ok('a Kokoro voice is saved as kokoro:<voice>, and nothing else reads as one', () => {
    assert.equal(kokoroVoiceOf('kokoro:af_heart'), 'af_heart');
    for (const no of ['browser', 'af_heart', 'kokoro:', 'kokoro:../x', 'kokoro:AF_heart', null]) assert.equal(kokoroVoiceOf(no), null, String(no));
    assert.equal(KOKORO_VOICES[0].id, 'af_heart', 'its best voice first');
    assert.ok(KOKORO_VOICES.every((v) => /^[ab][fm]_[a-z]+$/.test(v.id) && v.name && (v.accent === 'American' || v.accent === 'British')));
  });
  await ok('the graphics card where the browser has one (full precision, 326 MB), else the processor (8-bit, 92 MB), said in its size', async () => {
    assert.equal(await pickKind({ requestAdapter: async () => ({}) }), 'fp32');
    assert.equal(await pickKind({ requestAdapter: async () => null }), 'q8');
    assert.equal(await pickKind({ requestAdapter: async () => { throw new Error('no'); } }), 'q8');
    assert.equal(await pickKind(undefined), 'q8');
    assert.deepEqual([KINDS.fp32.mb, KINDS.q8.mb], [326, 92]);
    assert.equal(sizeLine('fp32'), "about 326 MB, once, for this computer's graphics card");
    assert.equal(sizeLine('q8'), "about 92 MB, once, for this device's processor");
  });
  await ok('its samples as a WAV a plain player can play: 16-bit mono at its rate, clipped', async () => {
    const b = toWav(new Float32Array([0, 0.5, -0.5, 2, -2]), 24000);
    const v = new DataView(await b.arrayBuffer());
    const str = (o, n) => String.fromCharCode(...new Uint8Array(v.buffer, o, n));
    assert.deepEqual([str(0, 4), str(8, 4), str(36, 4), b.type], ['RIFF', 'WAVE', 'data', 'audio/wav']);
    assert.deepEqual([v.getUint16(22, true), v.getUint32(24, true), v.getUint16(34, true), v.getUint32(40, true)], [1, 24000, 16, 10]);
    assert.deepEqual([1, 2, 3, 4].map((i) => v.getInt16(44 + i * 2, true)), [16383, -16384, 32767, -32768]);
  });
  // a stand-in worker: answers load with progress then ready (or an error), and say with a second of samples
  const fakeWorker = ({ failOn = null } = {}) => {
    const sent = [];
    const w = { sent, onmessage: null, onerror: null, terminated: false, terminate() { w.terminated = true; },
      postMessage(m) {
        sent.push(m);
        setTimeout(() => {
          if (m.type === 'load') {
            w.onmessage({ data: { type: 'progress', loaded: 46e6, total: 92e6, file: 'onnx/model.onnx' } });
            w.onmessage({ data: m.dtype === failOn ? { type: 'error', message: 'no ' + m.dtype } : { type: 'ready', device: m.device, dtype: m.dtype } });
          } else if (m.type === 'say') w.onmessage({ data: { type: 'audio', id: m.id, audio: new Float32Array(24000).fill(0.1), rate: 24000 } });
        }, 0);
      } };
    return w;
  };
  const memStore = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
  await ok('it loads once, says how far it has come, remembers it was downloaded here, and speaks a text as samples', async () => {
    const store = memStore(), workers = [];
    const k = createKokoro({ makeWorker: () => { const w = fakeWorker(); workers.push(w); return w; }, store, gpu: { requestAdapter: async () => ({}) } });
    assert.equal(k.downloaded(), false);
    const seen = [];
    k.watch((m) => seen.push(m.type === 'progress' ? `progress ${m.loaded / 1e6}/${m.total / 1e6}` : `${m.type} ${m.state}`));
    const [a, b] = await Promise.all([k.ensure(), k.ensure()]);
    assert.ok(a && b && k.ready());
    assert.equal(workers.length, 1, 'one worker for the page');
    assert.deepEqual(workers[0].sent[0], { type: 'load', device: 'webgpu', dtype: 'fp32' });
    assert.equal(seen[0], 'state loading', 'the state first');
    assert.ok(seen.includes('progress 46/92') && seen[seen.length - 1] === 'state ready', seen.join(' | '));
    assert.equal(JSON.parse(store.getItem('y3k.kokoro')).kind, 'fp32', 'remembered: it loads without asking next time');
    const said = await k.say('Hello there.', 'bf_emma', 1.1);
    assert.equal(said.audio.length, 24000);
    assert.equal(said.rate, 24000);
    assert.deepEqual({ ...workers[0].sent[1], id: undefined }, { type: 'say', id: undefined, text: 'Hello there.', voice: 'bf_emma', speed: 1.1 });
  });
  await ok('a graphics card that will not take it falls back to the processor once; one that loads nowhere says why', async () => {
    const workers = [];
    const k = createKokoro({ makeWorker: () => { const w = fakeWorker({ failOn: 'fp32' }); workers.push(w); return w; }, store: memStore(), gpu: { requestAdapter: async () => ({}) } });
    assert.equal(await k.ensure(), true);
    assert.equal(await k.kind(), 'q8');
    assert.deepEqual(workers.map((w) => w.sent[0].dtype), ['fp32', 'q8']);
    assert.ok(workers[0].terminated, 'the first worker is let go');
    const none = createKokoro({ makeWorker: () => fakeWorker({ failOn: 'q8' }), store: memStore(), gpu: undefined });
    assert.equal(await none.ensure(), false);
    assert.equal(none.state(), 'error');
    assert.equal(none.error(), 'no q8');
    await assert.rejects(none.say('x'), /no q8/);
  });
  await ok('voice.js speaks a Kokoro voice through the same queue and analyser as a service, never through the server; Settings downloads it only on a press', () => {
    const src = readFileSync(join(ROOT, 'src', 'voice.js'), 'utf8');
    assert.match(src, /export const browserVoice = \(\{ voiceId, provider \} = \{\}\) => !voiceId \|\| voiceId === 'browser' \|\| \(!kokoroVoiceOf\(voiceId\) && \(!getVoiceKey\(provider\) \|\| closed\.has\(provider\)\)\);/);
    assert.match(src, /if \(!k\.downloaded\(\) && !k\.ready\(\)\) throw new Error\('kokoro not downloaded'\);/, 'a voice never downloaded here is not downloaded by a reply');
    assert.match(src, /audioBuf = ctx\.createBuffer\(1, audio\.length, rate\);\n\s+audioBuf\.copyToChannel\(audio, 0\);/);
    assert.match(src, /if \(kokoroVoiceOf\(voiceId\)\) return false; \/\/ Kokoro speaks on this device/);
    const set = readFileSync(join(ROOT, 'src', 'settings.js'), 'utf8');
    const drawer = set.slice(set.indexOf('function kokoroDrawer(list) {'), set.indexOf('function sayFree(v) {'));
    assert.ok(drawer.indexOf("btn.addEventListener('click'") < drawer.indexOf('k.ensure()'), 'the download starts in the button\'s click, nowhere before');
    assert.match(drawer, /Download Kokoro \(\$\{sizeLine\(kind\)\}\)/, 'its size said before');
    assert.match(set, /if \(kokoroVoiceOf\(getActive\(\)\.voiceId\) && kokoro\(\)\.downloaded\(\)\) setTimeout\(/, 'woken in the background only when chosen and downloaded already');
  });
}

console.log(`\n${passed} checks passed.`);
