// WHICH MODELS, AND WHOSE MARK (src/models.js, src/model-mark.js, src/ai-logos.js).
// Run: node test/models.test.mjs
//
// Colin, 2026-10-08: "there should be a dropdown in brain to select model, even
// if not on api … make sure every model from each provider is listed in the
// appropriate dropdown, as well as every appropriate logo".
import assert from 'node:assert';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CLAUDE_MODELS, OPENAI_MODELS, modelsFor, makerOf, modelName, _resetCatalog, claudeFromCatalog, claudeMenu, notOffered, claudeVersion, claudeFamilies, modelVersion, modelFamilies, familiesFor } from '../src/models.js';
import { thinking, ownName, answeredBy } from '../src/model-mark.js';
import { AI_LOGOS } from '../src/ai-logos.js';
import { createEngine } from '../y3k-code/engine.mjs';
import { createStore } from '../y3k-code/store.mjs';

let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const catalogOf = (models) => async (url) => { assert.equal(url, '/api/brain/catalog'); return { ok: true, json: async () => ({ models }) }; };

console.log('the lists:');

await ok('Claude: every model Anthropic serves to everyone, no invitation-only or retired ids', () => {
  const ids = CLAUDE_MODELS.map((m) => m.id);
  for (const id of ['claude-fable-5-1', 'claude-fable-5', 'claude-opus-5-5', 'claude-opus-5', 'claude-opus-4-8', 'claude-opus-4-7', 'claude-opus-4-6', 'claude-opus-4-5',
    'claude-sonnet-5-5', 'claude-sonnet-5', 'claude-sonnet-4-6', 'claude-sonnet-4-5', 'claude-haiku-5-5', 'claude-haiku-4-5']) assert.ok(ids.includes(id), id);
  assert.ok(!ids.some((id) => /mythos|3-|opus-4-1|2\.\d/.test(id)), ids.join());
  assert.equal(new Set(ids).size, ids.length, 'no id twice');
  assert.ok(CLAUDE_MODELS.every((m) => /^Claude (Fable|Opus|Sonnet|Haiku) \d(\.\d)?$/.test(m.label)), 'plain names');
});

const down = async () => { throw new Error('offline'); };

await ok('Claude Code: its own default first, then every Claude model; what it offered this plan first when known, the rest after', async () => {
  _resetCatalog();
  const fixed = await modelsFor('claude', { fetchFn: down });
  assert.equal(fixed[0].id, 'default');
  assert.equal(fixed.length, CLAUDE_MODELS.length + 1);
  const heard = [{ id: 'opus', label: 'Opus' }, { id: 'claude-fable-5-1[1m]', label: 'Fable 5.1 (1M context)' }];
  _resetCatalog();
  const live = await modelsFor('claude', { live: heard, fetchFn: down });
  assert.deepEqual(live.slice(0, 3).map((m) => m.id), ['default', 'opus', 'claude-fable-5-1[1m]'], 'what it offered, first');
  assert.ok(!live.some((m) => m.id === 'claude-fable-5-1'), 'a model it offered (with its window suffix) is not listed twice');
  assert.ok(live.some((m) => m.id === 'claude-fable-5-2') && live.some((m) => m.id === 'claude-haiku-4-5'), 'every other Claude model follows');
  _resetCatalog();
  assert.deepEqual((await modelsFor('claude', { live: [{ id: 'default', label: 'Default' }, ...heard], fetchFn: down })).slice(0, 3).map((m) => m.id), ['default', 'opus', 'claude-fable-5-1[1m]'], 'its own default is not added twice');
  _resetCatalog();
});

await ok('Anthropic without a key: every Claude model, the floor when the catalog is down', async () => {
  _resetCatalog();
  assert.deepEqual(await modelsFor('anthropic', { fetchFn: down }), CLAUDE_MODELS);
  _resetCatalog();
});

await ok("the menu updates itself: a Claude model the site's catalog knows and the floor does not is on the menu, in its family's place, under Anthropic's id; retired and invitation-only ones are not (Colin, 12 Nov 2026)", async () => {
  const cat = [{ id: 'anthropic/claude-fable-5.3', name: 'Anthropic: Claude Fable 5.3' }, { id: 'anthropic/claude-fable-5.2', name: 'Anthropic: Claude Fable 5.2' },
    { id: 'anthropic/claude-opus-4.5', name: 'Anthropic: Claude Opus 4.5' }, { id: 'anthropic/claude-opus-4.5:beta', name: 'beta' }, { id: 'anthropic/claude-3.7-sonnet', name: 'Anthropic: Claude 3.7 Sonnet' },
    { id: 'anthropic/claude-sonnet-6', name: 'Anthropic: Claude Sonnet 6' }, { id: 'anthropic/claude-mythos-5', name: 'Mythos' }, { id: 'openai/gpt-5.1', name: 'OpenAI: GPT-5.1' }];
  assert.deepEqual(claudeFromCatalog(cat).map((m) => m.id), ['claude-fable-5-3', 'claude-fable-5-2', 'claude-opus-4-5', 'claude-sonnet-6']);
  assert.equal(claudeFromCatalog(cat)[1], CLAUDE_MODELS[0], "a model the floor names keeps the floor's entry");
  const menu = claudeMenu(cat);
  assert.deepEqual(menu.slice(0, 3).map((m) => m.id), ['claude-fable-5-3', 'claude-fable-5-2', 'claude-fable-5-1'], 'newest first in its family');
  assert.equal(menu.find((m) => m.id === 'claude-fable-5-3').label, 'Claude Fable 5.3');
  assert.ok(menu.findIndex((m) => m.id === 'claude-sonnet-6') > menu.findIndex((m) => m.id === 'claude-opus-4-0'), 'sonnets after every opus');
  assert.equal(new Set(menu.map((m) => m.id)).size, menu.length, 'no id twice');
  assert.deepEqual(claudeMenu([]), CLAUDE_MODELS, 'an empty catalog is the floor');
  _resetCatalog();
  assert.equal((await modelsFor('anthropic', { fetchFn: catalogOf(cat) }))[0].id, 'claude-fable-5-3');
  _resetCatalog();
  assert.deepEqual((await modelsFor('claude', { fetchFn: catalogOf(cat) })).slice(0, 2).map((m) => m.id), ['default', 'claude-fable-5-3']);
  _resetCatalog();
});

await ok('OpenAI and OpenRouter without a key: the site\'s catalog, OpenAI\'s own names', async () => {
  _resetCatalog();
  const fetchFn = catalogOf([{ id: 'openai/gpt-5.1', name: 'OpenAI: GPT-5.1' }, { id: 'anthropic/claude-opus-5.5', name: 'Anthropic: Claude Opus 5.5' }, { id: 'google/gemini-3-pro', name: 'Google: Gemini 3 Pro' }]);
  assert.deepEqual(await modelsFor('openai', { fetchFn }), [{ id: 'gpt-5.1', label: 'GPT-5.1' }]);
  const or = await modelsFor('openrouter', { fetchFn });
  assert.deepEqual(or.map((m) => m.id), ['openai/gpt-5.1', 'anthropic/claude-opus-5.5', 'google/gemini-3-pro']);
  _resetCatalog();
});

await ok('the site cannot reach the catalog: OpenAI\'s long-standing models, and OpenRouter waits for a key', async () => {
  _resetCatalog();
  assert.deepEqual(await modelsFor('openai', { fetchFn: down }), OPENAI_MODELS);
  _resetCatalog();
  assert.deepEqual(await modelsFor('openrouter', { fetchFn: down }), []);
  _resetCatalog();
});

console.log('\nthe marks:');

await ok('every mark is a real path set in a 24-unit box, and the references are there: Claude and OpenAI', () => {
  for (const [k, m] of Object.entries(AI_LOGOS)) {
    assert.ok(m.label && Array.isArray(m.d) && m.d.length, k);
    assert.ok(m.d.every((d) => typeof d === 'string' && /^M[\d.\s-]/.test(d) && d.length > 10), k);
  }
  assert.ok(AI_LOGOS.claude.d[0].startsWith('M4.709 15.955l4.72-2.647'), 'Claude\'s spark, as published');
  assert.ok(AI_LOGOS.openai.d[0].startsWith('M9.205 8.658v-2.26'), 'OpenAI\'s knot, as published');
});

await ok('a model shows its maker\'s mark, whichever door it came through', () => {
  assert.equal(makerOf('claude', 'default'), 'claude');
  assert.equal(makerOf('anthropic', 'claude-opus-5-5'), 'claude');
  assert.equal(makerOf('openai', 'gpt-5'), 'openai');
  const via = { 'anthropic/claude-opus-5.5': 'claude', 'openai/gpt-5.1': 'openai', 'google/gemini-3-pro': 'gemini', 'x-ai/grok-4': 'xai',
    'deepseek/deepseek-r1': 'deepseek', 'mistralai/mistral-large': 'mistral', 'meta-llama/llama-4-maverick': 'meta', 'qwen/qwen3-coder': 'qwen',
    'cohere/command-a': 'cohere', 'moonshotai/kimi-k2': 'kimi', 'z-ai/glm-4.6': 'zhipu', 'minimax/minimax-m2': 'minimax',
    'perplexity/sonar-pro': 'perplexity', 'nvidia/nemotron-70b': 'nvidia', 'microsoft/phi-4': 'microsoft', 'amazon/nova-pro-v1': 'aws', 'someone/new-model': 'openrouter' };
  for (const [id, want] of Object.entries(via)) assert.equal(makerOf('openrouter', id), want, id);
  for (const want of new Set(Object.values(via))) assert.ok(AI_LOGOS[want], `a mark for ${want}`);
});

await ok('names for people: the list\'s own, else made from the id', () => {
  assert.equal(modelName('claude-opus-5-5'), 'Claude Opus 5.5');
  assert.equal(modelName('claude-opus-4-0'), 'Claude Opus 4');
  assert.equal(modelName('claude-fable-5-1[1m]'), 'Claude Fable 5.1 1M');
  assert.equal(modelName('claude-sonnet-6'), 'Claude Sonnet 6', 'a newer Claude than the list still reads right');
  assert.equal(modelName('gpt-5', [{ id: 'gpt-5', label: 'GPT-5' }]), 'GPT-5');
  assert.equal(modelName('anthropic/claude-haiku-5-5'), 'Claude Haiku 5.5');
});

await ok('what is thinking: your own Claude Code first, then a key in use, else nothing (the site has no key of its own)', () => {
  assert.deepEqual(thinking({ own: { model: null }, key: { provider: 'openai', model: 'gpt-5' } }), { maker: 'claude', name: 'Claude Code' });
  assert.deepEqual(thinking({ own: { model: 'claude-opus-5-5' } }), { maker: 'claude', name: 'Claude Opus 5.5' });
  assert.deepEqual(thinking({ key: { provider: 'openrouter', model: 'google/gemini-3-pro' } }), { maker: 'gemini', name: 'gemini-3-pro' });
  assert.equal(thinking({}), null);
  // a site model handed in by an older caller is not something thinking for you
  assert.equal(thinking({ site: 'claude-opus-4-8' }), null, 'the site\'s own model is shown as thinking');
  const src = readFileSync(new URL('../src/model-mark.js', import.meta.url), 'utf8');
  assert.ok(!/site/.test(src.slice(src.indexOf('export function thinking'), src.indexOf('export function createModelMark'))), 'model-mark.js still takes a site model');
});

// Colin, 6 Dec 2026: "making sure that the model name at the top is accurate (it says fable now, but i'm using opus
// 5.5)". The name says the model that answered the last turn asked of the room's choice; before that, the model
// about to be asked, an alias read as the model Claude Code said it stands for.
await ok('your own Claude Code\'s name: the model that answered, else the one about to be asked as Claude Code resolves it, else Claude Code', () => {
  const heard = [{ id: 'default', resolved: 'claude-fable-5-2' }, { id: 'opus', resolved: 'claude-opus-5-5' }, { id: 'fable[1m]', resolved: 'claude-fable-5-1' }];
  // Colin's case: a stale Fable asked for, Opus 5.5 answered (kode's model, or a limit's fallback)
  assert.equal(thinking({ own: { model: 'claude-fable-5-2', answered: 'claude-opus-5-5', heard } }).name, 'Claude Opus 5.5', 'the name says what was asked, not what answered');
  assert.equal(ownName({ model: 'opus', heard }), 'Claude Opus 5.5', 'an alias is not named as the model it stands for');
  assert.equal(ownName({ model: 'default', heard }), 'Claude Fable 5.2', 'the plan\'s default is not named as what it is');
  assert.equal(ownName({ model: null, heard }), 'Claude Fable 5.2', 'nothing chosen is the plan\'s default');
  assert.equal(ownName({ model: 'fable[1m]', heard }), 'Claude Fable 5.1 1M', 'the long window is dropped from an alias');
  assert.equal(ownName({ model: 'opus' }), 'opus', 'nothing heard yet: the alias as it is');
  assert.equal(ownName({ model: 'default' }), 'Claude Code', 'nothing heard yet: the default is Claude Code\'s own');
  assert.equal(ownName({ model: 'claude-sonnet-5-5', heard }), 'Claude Sonnet 5.5');
  assert.equal(ownName({ answered: 'claude-opus-5-5-20261101' }), 'Claude Opus 5.5', 'a dated id is named by its model');
  // what answered a turn: y3kode's own word (0.3.27), else its speed line's; never the ledger's
  assert.equal(answeredBy({ model: 'claude-opus-5-5', speed: { model: 'claude-fable-5-2' } }), 'claude-opus-5-5');
  assert.equal(answeredBy({ speed: { model: 'claude-opus-5-5' } }), 'claude-opus-5-5', 'an engine before 0.3.27 names it in its speed line');
  assert.equal(answeredBy({ speed: { model: 'own:claude-code' } }), null, 'the ledger\'s own word shown as a model');
  assert.equal(answeredBy({ model: 'own:claude-code', speed: { model: 'claude-haiku-5-5' } }), 'claude-haiku-5-5');
  assert.equal(answeredBy({ speed: null }), null);
  assert.equal(answeredBy(null), null);
});

await ok("the models Claude Code did not name: the site's less what it offered, by bare id and by what an alias resolves to (Colin, 12 Nov 2026)", () => {
  const every = [{ id: 'claude-fable-5-2', label: 'Claude Fable 5.2' }, { id: 'claude-fable-5-1', label: 'Claude Fable 5.1' }, { id: 'claude-opus-5-5', label: 'Claude Opus 5.5' }, { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5' }];
  const offered = [{ id: 'default', label: 'Default' }, { id: 'opus', label: 'Opus', resolved: 'claude-opus-5-5' }, { id: 'claude-fable-5-1[1m]', label: 'Fable 5.1 (1M)' }];
  assert.deepEqual(notOffered(offered, every).map((m) => m.id), ['claude-fable-5-2', 'claude-haiku-5-5']);
  assert.deepEqual(notOffered([], every), every, 'nothing offered: all of them');
  assert.deepEqual(notOffered(offered, []), [], 'nothing known: none');
  // the control: a naive join by id alone would offer Opus twice
  assert.ok(every.filter((m) => !offered.some((o) => o.id === m.id)).some((m) => m.id === 'claude-opus-5-5'), 'the control is a control');
});

// THE PICKER BY FAMILY (kode, Colin 29 Nov 2026: "the first click on the model dropdown should only list the top
// model tiers -- a second click or 'more models' option lists a longer, scrollable list of all offered models").
// What Claude Code 2.1.312 answered `initialize` with on Colin's Mac (Claude Max) on 12 Nov 2026, as kode keeps
// it (the parked picker's fixture, claude/families-and-slider 9fb0110); and the site's models it did not name.
const HEARD = [
  { id: 'default', label: 'Default (recommended)', description: 'Fable 5.1', resolved: 'claude-fable-5-1', efforts: ['low', 'medium', 'high', 'xhigh', 'max'] },
  { id: 'opus', label: 'Opus 5.5', description: 'For complex work and everyday tasks', resolved: 'claude-opus-5-5', efforts: ['low', 'medium', 'high', 'xhigh', 'max'] },
  { id: 'claude-fable-5-2', label: 'Fable 5.2', description: 'For your toughest challenges', resolved: 'claude-fable-5-2', efforts: ['low', 'medium', 'high', 'xhigh', 'max'] },
  { id: 'sonnet', label: 'Sonnet 5.5', description: 'Most efficient for simpler tasks', resolved: 'claude-sonnet-5-5', efforts: ['low', 'medium', 'high', 'xhigh', 'max'] },
  { id: 'haiku', label: 'Haiku 5.5', description: 'Fastest for quick answers', resolved: 'claude-haiku-5-5', efforts: ['low', 'medium', 'high', 'xhigh', 'max'] },
  { id: 'fable[1m]', label: 'Fable 5.1', description: 'Most capable for your hardest and longest-running tasks', resolved: 'claude-fable-5-1', efforts: ['low', 'medium', 'high', 'xhigh', 'max'] },
  { id: 'claude-haiku-4-5-20251001', label: 'Haiku 4.5', description: 'Fastest for quick answers', resolved: 'claude-haiku-4-5-20251001', efforts: [] },
  { id: 'claude-sonnet-5', label: 'Sonnet 5', description: 'Efficient for routine tasks', resolved: 'claude-sonnet-5', efforts: ['low', 'medium', 'high', 'xhigh', 'max'] },
  { id: 'claude-opus-5', label: 'Opus 5', description: 'Best for everyday, complex tasks', resolved: 'claude-opus-5', efforts: ['low', 'medium', 'high', 'xhigh', 'max'] },
  { id: 'claude-fable-5', label: 'Fable 5', description: 'Most capable for your hardest and longest-running tasks', resolved: 'claude-fable-5', efforts: ['low', 'medium', 'high', 'xhigh', 'max'] },
  { id: 'claude-opus-4-8', label: 'Opus 4.8', description: 'Best for everyday, complex tasks', resolved: 'claude-opus-4-8', efforts: ['low', 'medium', 'high', 'xhigh', 'max'] },
  { id: 'claude-opus-4-7', label: 'Opus 4.7', description: 'Best for everyday, complex tasks', resolved: 'claude-opus-4-7', efforts: ['low', 'medium', 'high', 'xhigh', 'max'] },
  { id: 'claude-opus-4-6', label: 'Opus 4.6', description: 'Best for everyday, complex tasks', resolved: 'claude-opus-4-6', efforts: ['low', 'medium', 'high', 'max'] },
  { id: 'claude-sonnet-4-6', label: 'Sonnet 4.6', description: 'Efficient for routine tasks', resolved: 'claude-sonnet-4-6', efforts: ['low', 'medium', 'high', 'max'] },
];

await ok("a Claude model's family and version, from its id; nothing guessed for an alias or another maker's name", () => {
  assert.deepEqual(claudeVersion('claude-fable-5-2'), { family: 'fable', major: 5, minor: 2 });
  assert.deepEqual(claudeVersion('claude-opus-5'), { family: 'opus', major: 5, minor: 0 }, 'no minor is .0');
  assert.deepEqual(claudeVersion('claude-haiku-4-5-20251001'), { family: 'haiku', major: 4, minor: 5 }, 'a dated id');
  assert.deepEqual(claudeVersion('claude-opus-4-20250514'), { family: 'opus', major: 4, minor: 0 }, 'a date is not a minor');
  assert.deepEqual(claudeVersion('claude-fable-5-1[1m]'), { family: 'fable', major: 5, minor: 1 }, 'the context suffix aside');
  assert.deepEqual(claudeVersion('Claude-Sonnet-4-6'), { family: 'sonnet', major: 4, minor: 6 });
  for (const id of ['opus', 'default', 'fable[1m]', 'opusplan', 'claude-mythos-5', 'claude-3-7-sonnet-20250219', 'gpt-5', '', null]) assert.equal(claudeVersion(id), null, String(id));
});

await ok("Claude by family: four names, each its newest first; every option placed once and none dropped (Colin, 12 Nov: \"just 'fable', 'opus' 'sonnet' and 'haiku' defaulting to the latest model\")", () => {
  const more = notOffered(HEARD, claudeMenu([])).map((m) => ({ id: m.id, label: m.label, description: 'not named', efforts: [], resolved: '' }));
  const all = [...HEARD, ...more];
  const { families, rest } = claudeFamilies(all);
  assert.deepEqual(families.map((f) => f.label), ['Fable', 'Opus', 'Sonnet', 'Haiku']);
  const line = (f) => f.stops.map((s) => `${s.text}=${s.ids.join('+')}`).join(' ');
  assert.equal(line(families[0]), '5.2=claude-fable-5-2 5.1=fable[1m]+default 5=claude-fable-5');
  assert.equal(line(families[1]), '5.5=opus 5=claude-opus-5 4.8=claude-opus-4-8 4.7=claude-opus-4-7 4.6=claude-opus-4-6 4.5=claude-opus-4-5 4=claude-opus-4-0');
  assert.equal(line(families[2]), '5.5=sonnet 5=claude-sonnet-5 4.6=claude-sonnet-4-6 4.5=claude-sonnet-4-5 4=claude-sonnet-4-0');
  assert.equal(line(families[3]), '5.5=haiku 4.5=claude-haiku-4-5-20251001+claude-haiku-4-5');
  assert.deepEqual(rest, []);
  // the first click: each family's newest, by its full name — Fable 5.2, though this Claude Code's default is still 5.1
  assert.deepEqual(families.map((f) => [f.stops[0].id, f.stops[0].label]), [['claude-fable-5-2', 'Fable 5.2'], ['opus', 'Opus 5.5'], ['sonnet', 'Sonnet 5.5'], ['haiku', 'Haiku 5.5']]);
  // a stop is set by the name Claude Code gave it, and carries its line and its efforts
  const f51 = families[0].stops[1];
  assert.equal(f51.id, 'fable[1m]', '"default" never names a stop another option has');
  assert.equal(f51.label, 'Fable 5.1');
  assert.equal(f51.description, 'Most capable for your hardest and longest-running tasks');
  assert.deepEqual(families[1].stops[4].efforts, ['low', 'medium', 'high', 'max'], 'Opus 4.6 has no xhigh');
  assert.equal(families[3].stops[1].id, 'claude-haiku-4-5-20251001', "Claude Code's own name for Haiku 4.5 before the site's");
  // nothing dropped, nothing twice
  const placed = [...families.flatMap((f) => f.stops.flatMap((s) => s.ids)), ...rest.map((o) => o.id)];
  assert.deepEqual([...placed].sort(), all.map((o) => o.id).sort());
  // newest first within every family
  for (const f of families) for (let i = 1; i < f.stops.length; i++) assert.ok(f.stops[i - 1].major > f.stops[i].major || (f.stops[i - 1].major === f.stops[i].major && f.stops[i - 1].minor >= f.stops[i].minor), f.label);
  // the control: the list as Claude Code gave it puts Fable 5.2 third, after Default and Opus
  assert.equal(HEARD.findIndex((m) => m.id === 'claude-fable-5-2'), 2, 'the control is a control');
  // familiesFor reads Claude Code's options the Claude way
  assert.deepEqual(familiesFor('claude', all).families.map((f) => f.label), ['Fable', 'Opus', 'Sonnet', 'Haiku']);
});

await ok('Claude by family: a version offered plain and with the long window keeps both; an alias that does not say its version is "latest"; what fits no family is kept beside them', () => {
  const { families, rest } = claudeFamilies([
    { id: 'default', label: 'Default' },                                           // does not say what it is
    { id: 'opus', label: 'Opus' },                                                 // an alias with no version said
    { id: 'opus[1m]', label: 'Opus (1M)' },
    { id: 'claude-opus-4-6', label: 'Opus 4.6' }, { id: 'claude-opus-4-6[1m]', label: 'Opus 4.6 (1M)', description: 'the long window' },
    { id: 'sonnet[1m]', label: 'Sonnet (1M)', resolved: 'claude-sonnet-5-5' },     // only the long window offered: one stop, plainly named
    { id: 'opusplan', label: 'Opus Plan Mode' },
    { id: 'haiku', label: 'Haiku', resolved: 'claude-sonnet-5-5' },                // an alias that says it is another family: not guessed
    { id: 'my-gateway/claude', label: 'Gateway' }, { id: 'claude-mythos-5', label: 'Mythos' }, { id: '', label: 'nameless' },
  ]);
  assert.deepEqual(families.map((f) => f.family), ['opus', 'sonnet']);
  assert.deepEqual(families[0].stops.map((s) => [s.text, s.id, s.wide]), [['latest', 'opus', false], ['latest 1M', 'opus[1m]', true], ['4.6', 'claude-opus-4-6', false], ['4.6 1M', 'claude-opus-4-6[1m]', true]]);
  assert.deepEqual(families[0].stops.map((s) => s.label), ['Opus (latest)', 'Opus 1M (latest)', 'Opus 4.6', 'Opus 4.6 1M']);
  assert.equal(families[0].stops[3].description, 'the long window');
  assert.deepEqual(families[1].stops.map((s) => [s.text, s.id, s.label, s.wide]), [['5.5', 'sonnet[1m]', 'Sonnet 5.5', true]]);
  assert.deepEqual(rest.map((o) => o.id), ['default', 'opusplan', 'haiku', 'my-gateway/claude', 'claude-mythos-5']);
  // "default" that says what it is and stands alone at that version is that version's stop
  const alone = claudeFamilies([{ id: 'default', label: 'Default', resolved: 'claude-opus-5-5' }, { id: 'claude-opus-5', label: 'Opus 5' }]);
  assert.deepEqual(alone.families[0].stops.map((s) => [s.text, s.id]), [['5.5', 'default'], ['5', 'claude-opus-5']]);
  assert.deepEqual(alone.rest, []);
  assert.deepEqual(claudeFamilies([]), { families: [], rest: [] });
  assert.deepEqual(claudeFamilies(null), { families: [], rest: [] });
});

await ok('any other maker by family (29 Nov): the first number is the version, the name without it the family; dates, -preview and -latest name no family; a route is part of it; nothing dropped', () => {
  assert.deepEqual(modelVersion('gpt-5.5-codex'), { key: 'gpt-#-codex', version: [5, 5], wide: false });
  assert.deepEqual(modelVersion('o4-mini'), { key: 'o#-mini', version: [4], wide: false });
  assert.deepEqual(modelVersion('gemini-3-pro-preview'), { key: 'gemini-#-pro', version: [3], wide: false }, '-preview names no family');
  assert.deepEqual(modelVersion('gemini-2.5-flash-preview-09-2025'), { key: 'gemini-#-flash', version: [2, 5], wide: false }, 'nor a date');
  assert.deepEqual(modelVersion('gpt-4.1-2025-04-14'), { key: 'gpt-#', version: [4, 1], wide: false });
  assert.deepEqual(modelVersion('anthropic/claude-opus-5-5'), { key: 'anthropic/claude-opus-#', version: [5, 5], wide: false }, "a Claude name keeps Claude's reading, under its route");
  assert.deepEqual(modelVersion('openrouter/moonshotai/kimi-k2.5'), { key: 'openrouter/moonshotai/kimi-k#', version: [2, 5], wide: false });
  for (const id of ['default', 'codex-mini-latest', 'gpt', '', null]) assert.equal(modelVersion(id), null, String(id));
  // Codex as its model/list says: GPT-5.5-Codex heads its family, GPT-5.5 its own, and the rest stand beside
  const codex = [
    { id: 'gpt-5.4-codex', label: 'GPT-5.4-Codex', description: 'the one before' }, { id: 'gpt-5.5-codex', label: 'GPT-5.5-Codex', description: 'for coding' },
    { id: 'gpt-5.5', label: 'GPT-5.5' }, { id: 'gpt-5.5-codex-mini', label: 'GPT-5.5-Codex-Mini' }, { id: 'o4-mini', label: 'o4-mini' }, { id: 'codex-mini-latest', label: 'codex-mini-latest' },
  ];
  const c = familiesFor('codex', codex);
  assert.deepEqual(c.families.map((f) => [f.label, f.stops.map((s) => s.id)]), [
    ['GPT Codex', ['gpt-5.5-codex', 'gpt-5.4-codex']], ['GPT', ['gpt-5.5']], ['GPT Codex Mini', ['gpt-5.5-codex-mini']], ['o mini', ['o4-mini']]]);
  assert.deepEqual(c.rest.map((o) => o.id), ['codex-mini-latest']);
  assert.equal(c.families[0].stops[0].description, 'for coding');
  // Gemini: a preview of 3 heads the family 2.5 is in, under the family's plain name
  const g = modelFamilies([{ id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' }, { id: 'gemini-3-pro-preview', label: 'Gemini 3 Pro Preview' }, { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' }, { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite' }]);
  assert.deepEqual(g.families.map((f) => [f.label, f.stops.map((s) => s.id)]), [['Gemini Pro', ['gemini-3-pro-preview', 'gemini-2.5-pro']], ['Gemini Flash', ['gemini-2.5-flash']], ['Gemini Flash Lite', ['gemini-2.5-flash-lite']]]);
  // OpenCode: each route's own families, in the order it listed them
  const o = modelFamilies([{ id: 'anthropic/claude-opus-4-8', label: 'Anthropic · Claude Opus 4.8' }, { id: 'anthropic/claude-opus-5-5', label: 'Anthropic · Claude Opus 5.5' },
    { id: 'openrouter/anthropic/claude-opus-5-5', label: 'OpenRouter · Claude Opus 5.5' }, { id: 'openrouter/deepseek/deepseek-chat-v3.1', label: 'OpenRouter · DeepSeek V3.1' }]);
  assert.deepEqual(o.families.map((f) => [f.label, f.stops[0].id]), [['Anthropic · Claude Opus', 'anthropic/claude-opus-5-5'], ['OpenRouter · Claude Opus', 'openrouter/anthropic/claude-opus-5-5'], ['OpenRouter · DeepSeek', 'openrouter/deepseek/deepseek-chat-v3.1']]);
  // nothing dropped, nothing twice; the long window after the plain one
  const w = modelFamilies([{ id: 'x-2[1m]', label: 'X 2 1M' }, { id: 'x-2', label: 'X 2' }, { id: 'x-1', label: 'X 1' }]);
  assert.deepEqual(w.families[0].stops.map((s) => s.text), ['2', '2 1M', '1']);
  for (const list of [codex]) {
    const r = modelFamilies(list);
    assert.deepEqual([...r.families.flatMap((f) => f.stops.map((s) => s.id)), ...r.rest.map((x) => x.id)].sort(), list.map((x) => x.id).sort());
  }
  assert.deepEqual(modelFamilies(null), { families: [], rest: [] });
});

console.log('\ny3kode:');

await ok('models.list gives the models Claude Code last offered, once a session has heard them', async () => {
  const store = createStore(mkdtempSync(join(tmpdir(), 'y3k-models-')));
  const engine = createEngine({ store, consent: async () => false });
  const before = await engine.handle({ cmd: 'models.list', provider: 'claude' });
  assert.equal(before.heard, null);
  assert.ok(before.models.some((m) => m.id === 'default'));
  store.setConfig({ heardModels: { claude: [{ id: 'opus', label: 'Opus', description: 'Most capable', resolved: 'claude-opus-5-5' }] } });
  const after = await engine.handle({ cmd: 'models.list', provider: 'claude' });
  assert.deepEqual(after.heard, [{ id: 'opus', label: 'Opus', description: 'Most capable', resolved: 'claude-opus-5-5' }]);
  engine.shutdown();
});

console.log(`\n${passed} checks passed.`);
process.exit(0);
