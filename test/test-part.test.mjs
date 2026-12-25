// The tests in parts (scripts/test-part.mjs, .github/workflows/tests.yml): every step is somebody's, once, and the machines
// that run them are given nothing to lose. Run: node test/test-part.test.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { stepsOf, partOf } from '../scripts/test-part.mjs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

const steps = stepsOf(JSON.parse(read('package.json')));
assert.equal(steps.join(' && '), JSON.parse(read('package.json')).scripts.test, 'the steps are npm test\'s own');
assert.equal(new Set(steps).size, steps.length, 'a step is in the list twice');
// two tests of the ancient cities passed by themselves and were in no run (25 Dec 2026): a test that is written is a test that is run
assert.deepEqual(readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('.test.mjs') && !steps.some((s) => s.includes(`test/${f}`))), [], 'a test file is in no step of npm test');
for (const n of [1, 3, 4, 7]) {
  const parts = Array.from({ length: n }, (_, i) => partOf(steps, i + 1, n));
  assert.deepEqual(parts.flat().sort(), [...steps].sort(), `${n} parts hold every step once`);
  assert.ok(Math.max(...parts.map((p) => p.length)) - Math.min(...parts.map((p) => p.length)) <= 1, 'and share them evenly');
}
const yml = read('.github/workflows/tests.yml'), said = yml.replace(/^\s*#.*$/gm, '');
const of = Number(said.match(/test-part\.mjs \$\{\{ matrix\.part \}\} (\d+)/)[1]);
assert.deepEqual(said.match(/part: \[([\d, ]+)\]/)[1].split(',').map(Number), Array.from({ length: of }, (_, i) => i + 1), 'every part is asked for');
assert.ok(!/secrets\.|github\.token|GITHUB_TOKEN|pull_request_target/.test(said), 'no secret is given to it');
assert.match(said, /permissions:\n  contents: read\n/, 'it can only read');
assert.equal((said.match(/permissions:/g) || []).length, 1);
console.log('test-part: every step is run once, by machines that hold nothing');
