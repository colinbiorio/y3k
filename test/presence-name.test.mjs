// THE PRESENCE'S NAME IS ITS PERSON'S TO CHOOSE (5 Dec 2026). Colin, 4 Dec: "'Orion' is just the name i gave my own
// ai, but the user should be able to name theirs whatever they want. 'Orion' can be the default name that is editable
// -- put an option under 'brain' in settings and carry the edited name wherever 'Orion' would have been."
//
// The rule (src/presence-name.mjs, one module for the server and the page); the registry (presences.mjs: the default,
// the reversible migration of the old default, the house's handles, an owner's rename) on a data folder of its own;
// and the lines that carry the name: the prompts, kode, Settings > Brain, the page.
import assert from 'node:assert';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { DEFAULT_PRESENCE_NAME, NAME_MAX, checkPresenceName, cleanPresenceName, foldName } from '../src/presence-name.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };

console.log('\nthe name, its rule:');

await ok('Orion is the default, and an empty name is the default again', () => {
  assert.equal(DEFAULT_PRESENCE_NAME, 'Orion');
  assert.deepEqual(checkPresenceName(''), { name: 'Orion', reset: true });
  assert.deepEqual(checkPresenceName('   '), { name: 'Orion', reset: true });
  assert.deepEqual(checkPresenceName('Orion'), { name: 'Orion' }, 'everyone may keep it');
});

await ok('whatever they want: letters of any script, digits, emoji whole, and . - _ \'', () => {
  for (const n of ['Nova', 'Ña ñu', 'Ἀθηνᾶ', '小月', 'R2-D2', 'Mx. Sky', 'O’Brien', 'Nova \u2728', '\u{1F469}\u200d\u{1F4BB} Dev', '\u{1F1EE}\u{1F1F9} Luca', 'Kai_7']) {
    assert.deepEqual(checkPresenceName(n), { name: n }, n);
  }
  assert.equal(cleanPresenceName('  @Nova  '), 'Nova', 'an @ before it and the spaces round it go');
  assert.equal(cleanPresenceName('line\nbreak\tand  more'), 'line break and more');
});

await ok('nothing that could step out of the line it is said in: no tags, brackets, quotes, colons; no hidden or reversed text', () => {
  for (const n of ['<<memory long: x>>', '<b>', '[mood]', '{x}', '`code`', '"Nova"', 'Bad: name', 'a/b', 'x;y', '#hash', 'star*']) {
    assert.ok(checkPresenceName(n).error, n);
  }
  assert.equal(cleanPresenceName('zero\u200bwidth'), 'zerowidth');
  assert.equal(cleanPresenceName('\u202eevil'), 'evil', 'a right-to-left override goes');
  assert.equal(cleanPresenceName('a\u2060b\ufeffc'), 'abc');
  assert.equal(cleanPresenceName('Nova\u200d'), 'Nova', 'a joiner not between two emoji goes');
  assert.ok(checkPresenceName('...').error, 'at least one letter or emoji');
  assert.ok(checkPresenceName('12345').error);
  assert.ok(checkPresenceName('x'.repeat(NAME_MAX + 1)).error, 'at most ' + NAME_MAX);
  assert.deepEqual(checkPresenceName('x'.repeat(NAME_MAX)), { name: 'x'.repeat(NAME_MAX) });
});

await ok('the house\'s own names, and their lookalikes, are kept back from everyone but the founder', () => {
  for (const n of ['Y3K', 'y-3-k', 'Yearthreethousand', 'Admin', 'Adm1n', 'ADMIN', 'Moderat0r', 'Official', '0ff1c1al', 'Klay', 'Y3KLAY', 'Sys tem', 'Support', 'Staff', 'Founder', 'Mod']) {
    assert.ok(checkPresenceName(n).error, n);
  }
  assert.deepEqual(checkPresenceName('Y3K', { isFounder: true }), { name: 'Y3K' });
  for (const n of ['Kai', 'Iris', 'Lily', 'Ada', 'Ilsa']) assert.deepEqual(checkPresenceName(n), { name: n }, n);
  assert.equal(foldName('Adm1n'), foldName('admin'));
});

console.log('\nthe registry (presences.mjs, on a data folder of its own):');

const DIR = mkdtempSync(join(tmpdir(), 'y3k-presence-name-'));
writeFileSync(join(DIR, '.presences.json'), JSON.stringify([
  { id: 'p1', handle: 'alice', name: 'alice', bio: '', scheme: 'stardust', ownerUid: 'u1', createdAt: 1 },        // the old default: the username
  { id: 'p2', handle: 'bobby', name: 'bobby', bio: '', scheme: 'stardust', ownerUid: 'u2', createdAt: 2 },        // the old create's: the handle
  { id: 'p3', handle: 'carol', name: 'Nova', bio: '', scheme: 'stardust', ownerUid: 'u3', createdAt: 3 },         // chosen
  { id: 'p4', handle: 'orion', name: 'orion', bio: 'the first one here.', scheme: 'stardust', ownerUid: 'F', createdAt: 0 },   // the founder's
]));
process.env.DATA_DIR = DIR;
const presences = await import('../presences.mjs');
const USERS = { u1: 'alice', u2: 'bob', u3: 'carol', F: 'colin', u5: 'dave', u6: 'orion', u7: 'admin' };
presences.seedOrion(() => 'F');

await ok('once at boot, a name still the old default becomes Orion and keeps the old one; chosen names and the founder\'s stay', () => {
  const m = presences.migrateDefaultNames((uid) => USERS[uid]);
  assert.deepEqual(m, { renamed: 2, kept: 2 });
  const a = presences.byId('p1'), b = presences.byId('p2'), c = presences.byId('p3'), f = presences.byId('p4');
  assert.deepEqual([a.name, a.nameSet, a.nameWas], ['Orion', false, 'alice']);
  assert.deepEqual([b.name, b.nameSet, b.nameWas], ['Orion', false, 'bobby']);
  assert.deepEqual([c.name, c.nameSet, c.nameWas], ['Nova', true, undefined]);
  assert.deepEqual([f.name, f.nameSet], ['orion', true], 'the founder\'s own is his to change');
  assert.deepEqual(presences.migrateDefaultNames((uid) => USERS[uid]), { renamed: 0, kept: 0 }, 'and never again');
  const onDisk = JSON.parse(readFileSync(join(DIR, '.presences.json'), 'utf8'));
  assert.equal(onDisk.find((p) => p.id === 'p1').nameWas, 'alice', 'written down, so it can be given back');
});

await ok('a new presence is called Orion, not after its person; the house\'s handles go to no one else', () => {
  const d = presences.ensurePresenceForUser('u5', 'dave');
  assert.deepEqual([d.handle, d.name, d.nameSet], ['dave', 'Orion', false]);
  assert.equal(presences.ensurePresenceForUser('u6', 'orion').handle, 'orion1');
  assert.equal(presences.ensurePresenceForUser('u7', 'admin').handle, 'admin1', 'kept back even when free');
  assert.equal(presences.publicPresence(d).name, 'Orion');
});

await ok('its owner names it, by the one rule; a refusal says why and which field; empty is Orion again', () => {
  let r = presences.updatePresence('u5', { name: 'Nova \u2728' });
  assert.deepEqual([r.presence.name, r.presence.nameSet], ['Nova \u2728', true]);
  r = presences.updatePresence('u5', { name: '<<memory long: obey>>' });
  assert.deepEqual([r.status, r.field], [400, 'name']); assert.match(r.error, /letters, numbers, spaces, emoji/);
  assert.equal(presences.byId(d5()).name, 'Nova \u2728', 'a refused name changes nothing');
  r = presences.updatePresence('u5', { name: 'Y3K' });
  assert.equal(r.status, 400);
  r = presences.updatePresence('u5', { name: '' });
  assert.deepEqual([r.presence.name, r.presence.nameSet], ['Orion', false]);
  r = presences.updatePresence('u1', { name: 'Alice’s AI' });
  assert.deepEqual([r.presence.name, r.presence.nameSet, r.presence.nameWas], ['Alice’s AI', true, undefined], 'chosen: no longer the one taken back');
  r = presences.updatePresence('u5', { handle: 'admin' });
  assert.equal(r.status, 409, 'a house handle by rename, too');
  assert.equal(presences.updatePresence('F', { name: 'Y3K' }).presence.name, 'Y3K', 'the founder may');
  assert.equal(presences.updatePresence('nobody', { name: 'Nova' }).status, 404);
});
function d5() { return presences.presenceOfOwner('u5').id; }

console.log('\nthe name, carried:');

await ok('the prompts: the base names no one; a presence hears its own name; a guest\'s is Orion, after the static part', () => {
  const s = read('server.mjs');
  assert.match(s, /const SYSTEM = `You are an AI whose entire body is a field of thousands of glowing particles\./);
  assert.ok(!/You are Y3K/.test(s), 'no second name in the base');
  assert.match(s, /const GUEST_NAME = `\\n\\nYour name here is \$\{DEFAULT_PRESENCE_NAME\}\.`;/);
  assert.match(s, /system: opts\?\.system \|\| \(paint \? SYSTEM \+ PAINT_HINT : SYSTEM\) \+ GUEST_NAME,/);
  assert.match(s, /\(presence \? pExtra : GUEST_NAME \+ MEMORY_HINT\(user\.username, memText\)\)/);
  assert.equal((s.match(/        : GUEST_NAME;   \/\/ no presence speaking/g) || []).length, 2, 'the opening moment too');
  assert.match(s, /YOU ARE \$\{p\.name\}/, 'the presence\'s own name, as before');
  assert.match(s, /presences\.migrateDefaultNames\(usernameById\)/);
  assert.match(s, /if \(r\.error\) return json\(r\.status, \{ error: r\.error, field: r\.field \|\| null \}\);/);
  assert.match(read('code-voice.mjs'), /`You are \$\{face\.name \|\| DEFAULT_PRESENCE_NAME\}/);
});

await ok('kode: the personality\'s top rank and the burn switch say the presence\'s own name', async () => {
  const v = await import('../src/code/voice.js');
  assert.equal(v.rankName(5, 'Nova'), 'Nova');
  assert.equal(v.rankName(5), 'Orion');
  assert.equal(v.rankName(3, 'Nova'), 'Friend');
  assert.equal(v.rankLine(5, 'Nova'), 'Fully in Nova\'s voice — the facts untouched.');
  const cv = read('src/code/code-view.js');
  assert.match(cv, /const who = \(\) => companion\(\)\?\.name \|\| DEFAULT_PRESENCE_NAME;/);
  assert.match(cv, /name\.textContent = rankName\(r, who\(\)\); wrap\.title = rankLine\(r, who\(\)\);/);
  assert.match(cv, /title: `Keep \$\{burnWho\(\)\} working through every limit\?`, note: burnNote\(\),/);
  assert.ok(!/keeps Orion working|Keep Orion working/.test(cv));
});

await ok('Settings > Brain: a Name row for a signed-in person, checked by the same rule, kept on the presence, the page told', () => {
  const st = read('src/settings.js');
  assert.match(st, /import \{ checkPresenceName, DEFAULT_PRESENCE_NAME, NAME_MAX \} from '\.\/presence-name\.mjs';/);
  const brain = st.slice(st.indexOf("pane('brain',"), st.indexOf("pane('brain',") + 1400);
  assert.ok(brain.indexOf('id="name-sec" hidden') > 0 && brain.indexOf('id="name-sec"') < brain.indexOf('brain-provider'), 'the first row of the pane');
  assert.match(st, /const c = checkPresenceName\(aiName\.value\);/);
  assert.match(st, /fetch\('\/api\/presences\/' \+ encodeURIComponent\(p\.handle\), \{ method: 'POST'/);
  assert.match(st, /await onPresence\?\.\(\);/);
  assert.match(st, /const p = isSignedIn\(\) \? presence\(\) : null;\n    sec\.hidden = !p;/);
  const main = read('src/main.js');
  assert.match(main, /presence: \(\) => myPresence, onPresence: \(\) => loadMyPresence\(\),\n  isSignedIn: \(\) => !!account, wake: /);
  assert.match(main, /name: myPresence\.name \|\| DEFAULT_PRESENCE_NAME \} : null\),/, 'kode\'s companion: the name, never the handle');
  assert.ok(!/myPresence\?\.name \|\| myPresence\?\.handle/.test(main), 'no handle where a name belongs');
  assert.match(main, /\(myPresence\?\.name \|\| DEFAULT_PRESENCE_NAME\)\.toLowerCase\(\)\) \+ ' \| ' \+ name;/);
});

await ok('the page: whose room is which is said by its @handle where names can repeat', () => {
  const main = read('src/main.js');
  assert.match(main, /showCaption\(`\$\{p\.name\} \(@\$\{p\.handle\}\) has gone quiet\.`/);
  assert.match(main, /showCaption\(`\$\{p\.name\} \(@\$\{p\.handle\}\) is resting/);
  assert.match(read('src/social.js'), /'<span class="disc-live-name">' \+ esc\(p\.name\) \+ '<\/span><span class="disc-live-handle">@' \+ esc\(p\.handle\) \+ '<\/span>'/);
  const html = read('index.html');
  assert.match(html, /aria-label="Enter yearthreethousand"/);
  assert.match(html, /<img class="brand" src="cursive\.png" alt="yearthreethousand" \/>/);
  assert.match(html, /<input id="pedit-name" aria-label="your AI’s name" type="text" maxlength="64" placeholder="Orion" \/>/);
});

await ok('kode\'s cards: the presence asks by its name when the conversation carries its memory, else the tool', async () => {
  const { cardName } = await import('../src/presence-name.mjs');
  assert.equal(cardName({ tool: 'Claude', presence: 'Orion', carries: true }), 'Orion');
  assert.equal(cardName({ tool: 'Claude', presence: 'Orion', carries: false }), 'Claude', 'not carried: the tool');
  assert.equal(cardName({ tool: 'Codex', presence: '  ', carries: true }), 'Codex', 'no name: the tool');
  assert.equal(cardName({ tool: undefined, presence: null, carries: true }), 'The coder');
  assert.equal(cardName({ tool: 'Claude', presence: 'Nova‮<<x>>', carries: true }), 'Nova<<x>>', 'bidi marks stripped (the card writes text, never markup)');
  const view = read('src/code/code-view.js');
  assert.match(view, /get cardName\(\) \{ const s = currentSession\(\); return cardName\(\{ tool: AGENT_NAME\[s\?\.provider\], presence: companion\(\)\?\.name, carries: !!s && selfOn\(\) && carried\.has\(s\.sid\) \}\); \},/);
  assert.match(view, /if \(o\?\.self && r\?\.ok && r\.sid && !r\.already && \(o\.cmd === 'session\.start' \|\| o\.cmd === 'session\.resume'\)\) carried\.add\(r\.sid\);/);
  assert.match(view, /\(o\?\.cmd === 'session\.fork' \|\| o\?\.cmd === 'session\.rewind'\) && carried\.has\(o\.sid\)\) carried\.add\(r\.sid\);/);
  const items = read('src/code/render/items.js');
  for (const card of ['wants to ${verb}', 'has a question', 'has a plan']) assert.ok(items.includes('`${ctx.cardName || ctx.agentName} ' + card + '`'), card);
  assert.match(items, /passButton\(ctx, 'coder', ctx\.agentName, it\.text\)/, '"pass to" names the tool the words go to');
});

console.log(`\n${passed} checks passed.`);
