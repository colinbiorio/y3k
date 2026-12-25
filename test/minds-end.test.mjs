// A mind that is closing (src/minds-end.mjs): who is told, when their key moves, and what the new default is asked. Run: node test/minds-end.test.mjs
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { MINDS_END, LUNA, mindEnding, effortFor } from '../src/minds-end.mjs'; import { estimateCost } from '../posts.mjs'; import { pickPaidModel } from '../src/openrouter.js';
let n = 0; const ok = (what, f) => { f(); n += 1; console.log('  ✓ ' + what); }, END = MINDS_END.at, DAY = 86400000, read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const key = (model, provider = 'openai') => ({ key: 'sk-lab', provider, model });
ok('told once, once more in the last three days; nothing is changed before the day', () => {
  assert.equal(new Date(END).toISOString().slice(0, 10), '2027-01-14'); const a = mindEnding(key('gpt-4o-mini'), null, 'Wren', END - 20 * DAY); assert.equal(a.seen, 'soon'); assert.equal(a.config, undefined); assert.match(a.say, /closing GPT-4o mini, which Wren thinks with, on January 14/);
  assert.equal(mindEnding(key('gpt-4o-mini'), 'soon', 'Wren', END - 20 * DAY), null); assert.equal(mindEnding(key('gpt-4o-mini'), 'soon', 'Wren', END - DAY).seen, 'last'); assert.equal(mindEnding(key('gpt-4o-mini'), 'last', 'Wren', END - DAY), null);
});
ok('on the day the key moves to Luna and keeps all else, told whatever was said before, and only once', () => {
  for (const m of Object.keys(MINDS_END.models)) { const e = mindEnding({ ...key(m), extra: 1 }, 'last', 'Wren', END); assert.deepEqual(e.config, { ...key(LUNA.id), extra: 1 }); assert.match(e.say, /Wren now thinks with GPT-6 Luna/); assert.equal(mindEnding(e.config, 'last', 'Wren', END), null); }
});
ok('any other model, any other service, and no key at all are left alone', () => { for (const c of [null, {}, key('gpt-5'), key('gpt-4.1-nano'), key('toString'), key(null), key('gpt-4o-mini', 'openrouter'), key('openai/gpt-4o-mini', 'openrouter'), key('claude-opus-5-5', 'anthropic')]) assert.equal(mindEnding(c, null, 'Wren', END), null); });
ok('Luna costs less than each of the four, as the words say', () => { for (const m of ['gpt-4o', 'gpt-4o-mini', 'gpt-4.1', 'gpt-4.1-mini']) assert.ok(estimateCost(LUNA.id, 1e6, 1e6) < estimateCost(m, 1e6, 1e6), m); });
ok('Luna is told how hard to think, and no other model is told anything', () => {
  assert.deepEqual([effortFor('gpt-6-luna'), effortFor('openai/gpt-6-luna', { effort: 'high' }), effortFor('gpt-6-luna', { noThink: true, effort: 'low' })].map((x) => x.reasoning_effort), ['low', 'high', 'none']); for (const m of ['gpt-5', 'openai/gpt-6-luna-pro', 'x/gpt-6-luna']) assert.deepEqual(effortFor(m, { noThink: true }), {});
});
ok('no default anywhere is one that closes; a picture is still judged by a model the server names', () => {
  const s = read('server.mjs'); assert.deepEqual([...s.matchAll(/defaultModel: \(\) => '([^']+)'/g)].map((m) => m[1]), ['openai/gpt-6-luna', 'gpt-6-luna']); assert.equal(pickPaidModel(['openai/gpt-4o-mini', 'openai/gpt-6-luna']), 'openai/gpt-6-luna');
  assert.match(s, /v\.status === 404 && judge\.oldJudge\) v = await moderateImage\(judge, b\.key, judge\.oldJudge, img\)/); assert.match(read('src/brain.js'), /'y3k\.brain\.ending'/);
  const m = read('src/main.js'); assert.ok(m.indexOf('claimBrowser(account);\n  mindClosing();') > 0, 'after the last person\'s keys are gone');
});
console.log(`\n${n} checks passed`);
