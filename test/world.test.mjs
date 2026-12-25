// Adversarial tests for THE WORLD — the planet, its geology, its living cover,
// and the gate that decides whether a presence's world verbs happen at all.
// Run:  node test/world.test.mjs
//
// The bug that made this file exist: the tend loop's world-effects block was
// gated on `(out.go || out.mark)`. It was written when those were the only two
// verbs, and never updated. Every verb added afterwards — hail, leave, take,
// way, learn, send, home, name, plant — was parsed, scrubbed out of the
// presence's speech so it stayed silent, and then silently dropped unless the
// same beat also happened to steer or mark the ground. Nothing errored. It just
// quietly did nothing, for months of arcs.
//
// So the first test here does not test behaviour, it tests that the gate cannot
// go stale again: it must not enumerate verbs at all. (The verbs live in
// world-verbs.mjs now, and test/world-verbs.test.mjs runs them on real ground:
// the gate went dead a second time, in a place no text check could see.)

import assert from 'node:assert';
import { estimateCost } from '../posts.mjs';
import { NAMED_DIR } from '../src/tags.mjs';
import { readFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { outerLines, shutsOutPlay, blocksWithin } from './enclosing.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// a scratch planet of its own, made fresh each run so no test inherits another's
const TMP = join(ROOT, 'test', '.tmp-world');
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
process.env.DATA_DIR = TMP;

let passed = 0;
// ok() is SYNCHRONOUS by contract: an async body would be counted as passed
// before its assertions ever ran, and a failure would surface only later as an
// unhandled rejection under a summary that already claimed success. Modules the
// tests need are imported here, top-level, AFTER DATA_DIR is set.
const ok = (name, fn) => {
  const r = fn();
  if (r && typeof r.then === 'function') throw new Error(`test "${name}" returned a promise — ok() is synchronous; import at top level instead`);
  passed += 1; console.log('  ✓ ' + name);
};
const coreMod = await import('../src/world-core.js');
const worldMod = await import('../world.mjs');
const libMod = await import('../library.mjs');
const letMod = await import('../letters.mjs');
const oresMod = await import('../src/ores.js');
const shapesMod = await import('../src/world-shapes.js');
// Where a new society lands depends on every society already on the planet,
// and the checks before the founding ones leave theirs standing, some of them
// still walking. The founding check counted only its own four, so a newcomer
// rightly sent beside an earlier check's society read as founded out of sight,
// whenever the walkers had shifted who had the fewest neighbours ("found-fourth
// founded 254 blocks from anyone", 2026-10-08, a full run at load 25 on four
// cores; reproduced by running this file with Date.now sped up 1000 times). The
// founding checks get planets of their own: another copy of world.mjs, reading
// its own DATA_DIR, empty until they settle it.
const planetOf = async (tag) => {
  const was = process.env.DATA_DIR;
  process.env.DATA_DIR = join(TMP, tag);
  mkdirSync(process.env.DATA_DIR, { recursive: true });
  try { return await import('../world.mjs?' + tag); } finally { process.env.DATA_DIR = was; }
};
const foundingPlanet = await planetOf('founding');
const islandPlanet = await planetOf('island');
const twoTownPlanet = await planetOf('two-towns');
// keepFromUrl is async — its work runs here, top level, and the tests assert
// the results synchronously (ok() rejects promise bodies by design).
const KEEP_FULL = 'abcdefghij'.repeat(4500);
const keepFetcher = async (url, offset) => {
  const at = offset || 0; const text = KEEP_FULL.slice(at, at + 20000);
  return { title: 'Fetched Whole', text, more: KEEP_FULL.length > at + 20000, nextOffset: at + text.length };
};
const keptWhole = await libMod.keepFromUrl('keep-p', 'https://example.com/paper', keepFetcher);
const keptShelfRefused = await libMod.keepFromUrl('keep-p', 'shelf:1', keepFetcher);

// --- the gate ----------------------------------------------------------------
console.log('the world-effects gate:');
const server = readFileSync(join(ROOT, 'server.mjs'), 'utf8');
const verbsSrc = readFileSync(join(ROOT, 'world-verbs.mjs'), 'utf8');

ok('opens on having a society, not on which verb was used', () => {
  // the society check is the first thing the verbs do; other gates in
  // finish() (the auto-post cooldown, say) are legitimately specific. The play
  // gate around the call is checked in test/world-verbs.test.mjs, by where it
  // stands as well as what it says.
  // (applyEach does the work; applyWorldVerbs only catches what it throws)
  const body = verbsSrc.slice(verbsSrc.indexOf('function applyEach'));
  const gate = body.split('\n').find((l) => /world\.settlement\(/.test(l));
  assert.ok(gate, 'could not find the society check in world-verbs.mjs');
  assert.ok(/^\s+if \(!world\.settlement\(presenceId\)\) return null;$/.test(gate), 'the society check changed shape:\n    ' + gate.trim());
  assert.ok(!/out\.\w+/.test(gate),
    'the gate names specific verbs — every verb NOT named there is silently dropped:\n    ' + gate.trim());
});

ok('every parsed world verb has an effect branch behind that gate', () => {
  // what replyFrom sets
  const set = new Set();
  for (const m of server.matchAll(/out\.(\w+)\s*=/g)) set.add(m[1]);
  const block = verbsSrc.slice(verbsSrc.indexOf('if (!world.settlement(presenceId)) return null;'));
  const worldVerbs = ['go', 'mark', 'hail', 'leave', 'take', 'way', 'learn', 'send', 'spriteHome', 'nameSprite', 'plant', 'ask', 'give', 'hitch'];
  for (const v of worldVerbs) {
    assert.ok(set.has(v), `replyFrom never sets out.${v}`);
    assert.ok(block.includes(`if (out.${v})`), `out.${v} is parsed but never acted on inside the gate`);
  }
});

ok('a presence gets its society from tending, not only from a human opening the map', () => {
  // the bug: a settlement was created ONLY by /api/world/here, so a presence
  // whose owner never opened the world view had no society in its prompt and
  // spoke as if it had none. the tend path must ensure the settlement itself.
  const tend = server.slice(server.indexOf('const mindCtx = presence'));
  const before = server.slice(0, server.indexOf('const mindCtx = presence'));
  // ensureSettlement must be called on the way into building a presence's mind
  // context, not only inside the world route
  const inMindPath = /world\.ensureSettlement\(presence\.id/.test(before.slice(-1600));
  assert.ok(inMindPath,
    'the tend path must call world.ensureSettlement before building mindCtx — otherwise a woken presence with no world-view-ever gets an empty world section');
});

// --- the day, and the first meeting -------------------------------------------
console.log('the day, and the first meeting:');

ok('the planet day is pure, longitudinal, and wrap-safe', () => {
  const { daylightAt, timeOfDayWord, WORLD_SIZE, DAY_MS } = coreMod;
  // noon at longitude 0 when the UTC day is half spent
  const noon = daylightAt(0, DAY_MS * 0.5);
  assert.ok(Math.abs(noon.elev - 1) < 1e-9 && noon.light === 1, 'midday should be full light');
  // the far side of the planet is in deep night at that same moment
  const far = daylightAt(WORLD_SIZE / 2, DAY_MS * 0.5);
  assert.ok(far.elev < -0.9 && far.light === 0, 'the antipode of noon is night');
  // wrap: x and x + WORLD_SIZE are the same ground, so the same hour
  const a = daylightAt(100, 12345678), b = daylightAt(100 + WORLD_SIZE, 12345678);
  assert.strictEqual(a.frac, b.frac);
  assert.strictEqual(timeOfDayWord(0.5), 'midday');
  assert.strictEqual(timeOfDayWord(0.02), 'deep night');
});

ok('THE PLANET DAY IS NOT A REAL DAY, so no one is stuck in one hour forever', () => {
  // A settled society sits at one longitude, so with a 24-hour planet day its
  // local hour is a pure function of the real clock — and anyone who visits at
  // the same time of day sees the SAME HOUR every single time. Come after
  // dinner and it is deep night tonight and every night after; a whole dawn and
  // a whole noon exist that you are simply never shown. The fix is the day
  // length itself, which is why it is guarded here and not left as a tidy
  // constant someone rounds back to 86400000.
  const { daylightAt, timeOfDayWord, DAY_MS } = coreMod;
  const REAL_DAY = 86400000;
  assert.notStrictEqual(DAY_MS, REAL_DAY, 'a planet day of exactly one real day pins every settled society to one hour');
  // ...and the drift has to actually go somewhere: visiting at the same real
  // time on consecutive days must walk through most of the cycle within a week
  const seen = new Set();
  for (let d = 0; d < 7; d++) seen.add(timeOfDayWord(daylightAt(0, 1.7e12 + d * REAL_DAY).frac));
  assert.ok(seen.size >= 5, 'a week of visits at the same hour only ever shows ' + seen.size + ' of the day');
  // it must still be a DAY, though — a world that flickers through dawn while
  // you watch is not a place anyone lives in
  assert.ok(DAY_MS >= 12 * 3600e3 && DAY_MS <= 36 * 3600e3, 'the planet day is no longer day-shaped');
});

ok('the percept tells the presence the hour on its own ground', () => {
  const world = worldMod;
  const st = world.ensureSettlement('hour-presence', 'hour-uid');
  assert.ok(st, 'settlement should exist');
  const p = world.worldPercept('hour-presence', () => null);
  // matches EVERY hour line, deep night included — the old pattern missed the
  // one line without "here" in it, so the suite flaked whenever the test
  // ground's longitude happened to be in local deep night (~2h a day)
  assert.ok(/It is .* here|Dawn is breaking here|The sun stands high|deep night over this ground/.test(p),
    'the percept carries no hour line:\n' + p.split('\n').slice(0, 4).join('\n'));
});

ok('the first sight of the world is introduced, three beats, then ambient', () => {
  const world = worldMod;
  world.ensureSettlement('intro-presence', 'intro-uid');
  assert.deepStrictEqual(
    [world.introBeat('intro-presence'), world.introBeat('intro-presence'), world.introBeat('intro-presence'), world.introBeat('intro-presence')],
    [true, true, true, false],
    'introBeat should be true exactly three times');
  assert.strictEqual(world.introBeat('nobody'), false, 'no settlement, no introduction');
});

ok('every tend mode carries the world: the full percept in PLAY, a line everywhere else', () => {
  // read/write hints accept the grounding line and render it
  assert.ok(/const READ_HINT = \(clippings, worldLine, shelf, lettersIn\)/.test(server), 'READ_HINT lost its params');
  assert.ok(/const WRITE_HINT = \(clippings, feedText, worldLine, lettersIn\)/.test(server), 'WRITE_HINT lost its params');
  assert.strictEqual((server.match(/Meanwhile, in the world:/g) || []).length, 4,
    'read, write, auto and reflect should all ground the world with the one-line fact');
  // THE WHOLE WORLD RIDES ONE MODE. Auto and reflect used to carry the full
  // percept and every verb when the waking began on the world screen — and the
  // button that began it clicked the home orb's own toggle, so the orb's life
  // and the game's were one proxy apart (Colin: the orb must never directly
  // access the game). The full percept, the verbs and the first-sight
  // introduction belong to PLAY alone now; the room's modes keep the line.
  assert.strictEqual((server.match(/o\.worldNew \? `THIS IS NEW/g) || []).length, 1, 'only PLAY_HINT introduces the world');
  const autoHint = server.slice(server.indexOf('const AUTONOMOUS_HINT'), server.indexOf('const REFLECT_HINT'));
  assert.ok(!autoHint.includes('${o.world ?'), 'AUTONOMOUS_HINT still carries a dead o.world branch — the orb must not be handed the world');
  assert.ok(server.includes("worldNew: tendMode === 'play' && !!worldText && world.introBeat(presence.id)"),
    'worldNew must consume an introBeat only in play, where the full percept rides');
});

ok('dance is a real tend mode: wordless by contract, painting always heard', () => {
  // the mode is accepted
  assert.ok(server.includes("tend === 'dance'") && /tendMode === 'dance'/.test(server),
    'dance must be a tend mode');
  // its speech never reaches a voice — scrubbed server-side, not client-trusted
  assert.ok(server.includes("speech: tendMode === 'dance' ? '' : speech"),
    'dance speech must be stripped in the tend response');
  // paint is half of body language: forced on for dance whatever the visitor set
  assert.ok(server.includes("if (tend === 'dance') paint = true"),
    'dance must always parse paint blocks');
  // the hint exists and teaches only the tag + paint (no verbs, no reading)
  const i = server.indexOf('const DANCE_HINT');
  assert.ok(i > 0, 'DANCE_HINT missing');
  const hint = server.slice(i, server.indexOf('`;', i));
  assert.ok(!hint.includes('<<read') && !hint.includes('<<go') && !hint.includes('<<post'),
    'the dance hint must not teach reading, world verbs, or posting');
  // a dance pops no invitation cards
  assert.ok(server.includes("tendMode !== 'dance' ? { invite: out.invite }"),
    'dance must not surface invites');
});

ok('the mind and the world are separate lives: the world moves only in PLAY', () => {
  // This test began as "verbs only from a world-place waking". That waking was
  // started by a button on the world screen that clicked the home orb's own
  // toggle, so the two lives were one proxy apart. Now the world has its own
  // mode, its own button and its own loop, and the orb cannot reach it at all.
  // the full world block (percept + verbs) rides only the play mode
  assert.ok(server.includes("world: tendMode === 'play' ? worldText : ''"),
    'mindCtx.world must be empty for anything but play');
  // the introduction is a play moment too
  assert.ok(server.includes("worldNew: tendMode === 'play' && !!worldText && world.introBeat(presence.id)"),
    'the first-sight introduction must not fire from the orb room');
  // and the effects gate is play-only, and stands where play can reach it.
  // This was a text match on the gate's line, and it passed until 2026-10-08
  // while that line sat inside the auto/reflect block, dead: where a line
  // stands is read from the blocks around it (test/enclosing.mjs).
  const call = 'applyWorldVerbs(presence.id, out';
  assert.strictEqual(outerLines(server, call)?.[0], "const worldResult = presence && tendMode === 'play'",
    'world effects must be gated on play, never on the orb');
  const around = blocksWithin(server, call, /^const finish = async \(/);
  assert.ok(around && !around.some(shutsOutPlay), 'the world effects sit in a block a play beat never enters: ' + JSON.stringify(around));
  assert.ok(!server.includes("tendMode === 'auto' && place === 'world'"),
    'an auto beat with place:world can move the world again');
  // the room's own modes keep the one-line ambient fact and nothing more
  const autoHint = server.slice(server.indexOf('const AUTONOMOUS_HINT'), server.indexOf('const REFLECT_HINT'));
  assert.ok(autoHint.includes('${o.worldLine ? `') && !autoHint.includes('${o.world ?'),
    'AUTONOMOUS_HINT must ground the world with a line, never the whole of it');
  // the client's world screen starts play and never the orb's toggle
  const wv = readFileSync(join(ROOT, 'src/world-view.js'), 'utf8');
  const click = wv.slice(wv.indexOf("#world-wake').addEventListener('click'"), wv.indexOf('const wSlider = root.querySelector'));
  assert.ok(/play\.toggle\(\)/.test(click) && !/brain-toggle/.test(click),
    'the world button must start play and must not reach for #brain-toggle');
});


// --- the ten-second lurch ----------------------------------------------------
console.log('the ten-second lurch:');
const wview = readFileSync(join(ROOT, 'src/world-view.js'), 'utf8');

ok('a poll that changes nothing rebuilds nothing', () => {
  // apply() forced a full ground rebuild (12,544 instances) and a full plant
  // rescan on EVERY poll — ~35–50 ms of synchronous work every ten seconds,
  // several times that on a phone. That was the stutter.
  const applyBody = wview.slice(wview.indexOf('  function apply(r) {'), wview.indexOf('  function rebuildGroundIfNeeded'));
  assert.ok(!/rebuildGroundIfNeeded\(true\)/.test(applyBody), 'apply() still forces the ground rebuild on every poll');
  assert.ok(/rebuildGroundIfNeeded\(editsMoved\)/.test(applyBody), 'the ground must rebuild only when the edits moved');
  for (const fn of ['rebuildPlants', 'rebuildBodies', 'rebuildArtifacts', 'rebuildBuilt']) {
    // Matched on the GUARD, not on how the call is spelled: these are wrapped in
    // phase() for timing now, and a check that insisted on a bare `fn()` was
    // failing over the wrapper while the fingerprint it exists to protect was
    // perfectly intact. What must stay true is that the call sits inside its own
    // key comparison, however it is written.
    assert.ok(!new RegExp(`^\\s*(?:phase\\('\\w+', )?${fn}\\b[^\\n]*$`, 'm').test(applyBody), `${fn} is still called unconditionally in apply()`);
    assert.ok(new RegExp(`Key !== last\\w+Key[^\\n]*\\{[^\\n]*${fn}\\b`).test(applyBody), `${fn} is not fingerprinted — it runs on every poll`);
  }
});

ok('the frame loop cannot go silent after its first exception', () => {
  const code = wview.replace(/^\s*\/\/.*$/gm, '');   // the comment quotes the old literal on purpose
  assert.ok(!/loop\.warned = true/.test(code), 'loop.warned = true silences every later frame error for the life of the page');
  assert.ok(/loop\.warnedAt/.test(wview) && /> 5000/.test(wview), 'frame errors must be rate-limited, not once-ever');
});

ok('the ground is noise, not a plaid, and has faces', () => {
  const ground = wview.slice(wview.indexOf('  function rebuildGroundIfNeeded'), wview.indexOf('  // ---- WHAT STANDS ON THE GROUND'));
  assert.ok(!/% 13\)/.test(ground), '(wx*7919 + wz*104729) % 13 is a regular 13-step diagonal ramp — 7919 ≡ 2, 104729 ≡ 1 (mod 13)');
  assert.ok(/hash2\(wx, wz, 91\)/.test(ground), 'the per-column shade must be seeded noise');
  assert.ok(/vertexColors: true/.test(ground) && /geo\.setAttribute\('color'/.test(ground), 'a cliff must have lit tops and shaded sides');
  assert.ok(/taller\+\+/.test(ground), 'taller neighbours must shade a column');
  assert.ok(/camera\.position\.distanceTo\(fogLook/.test(wview), 'fog must be measured against the camera\'s real distance to its subject, not the orbit scalar');
});


// --- one context for the page (2026-09-27) ------------------------------------
console.log('one context for the page:');

ok('a second open() is a no-op, and a visit\'s window listeners leave with it', () => {
  const open = wview.slice(wview.indexOf('  function open(g) {'), wview.indexOf('  function open(g) {') + 900);
  assert.ok(/if \(rootEl\) return;/.test(open), 'a second open() lays a second root over the live canvas — a black world, and a root stranded over home');
  // no window listener is added outside the per-visit helper
  const code = wview.replace(/^\s*\/\/.*$/gm, '');
  const direct = [...code.matchAll(/window\.addEventListener\('(\w+)'/g)].map((m) => m[1]);
  assert.deepEqual(direct, ['pagehide'], `window listeners outside onVisit pile up one set per visit: ${direct.join(', ')}`);
  for (const t of ['pointermove', 'pointerup', 'pointercancel', 'keydown', 'resize'])
    assert.ok(new RegExp(`onVisit\\(window, '${t}'`).test(code), `${t} must be bound per visit`);
  const close = wview.slice(wview.indexOf('  function close() {'), wview.indexOf('  return { open, close };'));
  assert.ok(/for \(const off of visitOffs\) off\(\);/.test(close), 'close() must remove the visit\'s listeners');
});

ok('the renderer and its programs outlive a visit; the context goes only with the page', () => {
  const close = wview.slice(wview.indexOf('  function close() {'), wview.indexOf('  return { open, close };'));
  assert.ok(!/renderer\.dispose\(\)/.test(close) && !/material\.dispose\(\)|disposeMat\(/.test(close),
    'close() disposing the renderer or the materials makes every revisit compile every shader again (150-200ms)');
  assert.ok(/renderer\.setSize\(1, 1, false\)/.test(close), 'a closed room must hand back its drawing buffer');
  assert.ok(/'pagehide'[^\n]*forceContextLoss\(\)/.test(wview), 'the context must be given back when the page goes');
  assert.ok(/isContextLost\(\) \|\| rendererAA !== !lite\)\) teardown\(\)/.test(wview), 'a lost context, or one made for the other antialias, must be replaced at open');
  assert.ok(/compileAsync\(scene, camera\)/.test(wview), 'the first visit must compile before its first frame, not inside it');
  // the keys that decide a rebuild die with the meshes they describe
  assert.ok(/lastEditsKey = lastPlantKey = lastBodiesKey = lastArtKey = lastBuiltKey = lastPeopleKey = '';/.test(close),
    'a revisit whose payload matched the last one would draw no forge, no panels and nobody walking');
});

ok('a walk rewrites the ground in place and compiles nothing', () => {
  const ground = wview.slice(wview.indexOf('  function rebuildGroundIfNeeded'), wview.indexOf('  // ---- WHAT STANDS ON THE GROUND'));
  assert.ok(/if \(!ground\) \{/.test(ground), 'the ground mesh must be made once');
  assert.ok(!/ground\.material\.dispose\(\)/.test(ground), 'disposing the ground\'s material on a recenter recompiles its program mid-walk');
  assert.ok(/ground\.boundingSphere = null/.test(ground), 'rewritten instances keep stale bounds — the frustum test and the tap\'s raycast trust them');
  const body = ground.slice(0, ground.indexOf('const groundM4'));
  assert.ok(body.length > 0 && !/new THREE\.Color\(/.test(body), 'a Color per underwater column is garbage made in the recenter');
  const plants = wview.slice(wview.indexOf('  function rebuildPlants()'), wview.indexOf('  // Trunks and crowns'));
  assert.ok(/cachedMat\('plant\|'/.test(plants) && !/disposeMat\(/.test(plants), 'plant materials must come from the cache and stay');
  // the recenter still swaps the plants in the same call (the teleport bug)
  assert.ok(/if \(recentered && plantMeshes\.length\) rebuildPlants\(\);/.test(ground), 'the plant swap must stay atomic with the recenter');
});

ok('the frame asks the layout nothing it already knows, and writes only what changed', () => {
  const frame = wview.slice(wview.indexOf('  function frame() {'), wview.indexOf('  const setText = '));
  assert.ok(!/Math\.round\(holder\.clientWidth/.test(wview), 'Math.round against three\'s Math.floor resizes every frame at 125%/150% scaling');
  assert.ok(/Math\.floor\(w \* renderer\.getPixelRatio\(\)\)/.test(wview), 'the size check must round the way three does');
  assert.ok(frame.indexOf('sizeToHolder()') < frame.indexOf('renderer.render('), 'a resize after the render throws the drawn frame away');
  assert.ok(!/querySelector/.test(frame), 'the frame must hold its elements, not look them up sixty times a second');
  assert.ok(!/style\.left|style\.top/.test(frame) && /translate3d\(/.test(frame), 'the name tag must ride a transform');
  assert.ok(!/new THREE\./.test(frame) && !/new Map\(/.test(frame), 'the frame must not allocate');
  const fauna = wview.slice(wview.indexOf('  function updateFauna(t) {'), wview.indexOf('  let artGeo'));
  assert.ok(!/new THREE\.(Matrix4|Vector3|Quaternion|Euler)/.test(fauna) && !/\.split\('\|'\)/.test(fauna), 'the animals must move through scratch objects');
});

ok('smooth and low: no MSAA, one pixel per pixel, a still shadow, animals at 30Hz', () => {
  assert.ok(/new THREE\.WebGLRenderer\(\{ antialias: !lite \}\)/.test(wview), 'the cheap tiers must make the context without MSAA');
  assert.ok(/const pr = lite \? 1 : Math\.min\(devicePixelRatio \|\| 1, 2\)/.test(wview), 'the cheap tiers must draw at ratio 1');
  assert.ok(/renderer\.shadowMap\.autoUpdate = !lite/.test(wview), 'the cheap tiers must not redraw the depth pass every frame');
  assert.ok(/t - shadowAt >= 2000/.test(wview), 'the still shadow must be refreshed every ~2s');
  assert.ok(/!lite \|\| t - faunaAt >= 30/.test(wview), 'the animals must move at 30Hz on the cheap tiers');
  assert.ok(/lite = \['low', 'smooth'\]\.includes\(tierNow\(\)\)/.test(wview), 'the tier must be read when the room opens');
});

ok('the tool windows are mounted once, however many visits', () => {
  const open = wview.slice(wview.indexOf('  function open(g) {'), wview.indexOf('  function close() {'));
  assert.ok(!/\.mount\(\);/.test(open), 'mounting the static modals per visit stacks their listeners — N sends after N visits');
  assert.ok(/if \(toolsOnce\) return toolsOnce;/.test(wview), 'the controllers must be made once');
});


// --- the ride ------------------------------------------------------------------
console.log('the ride:');

ok('first and third person exist, and the eye follows the sprite, not the society', () => {
  assert.ok(/let riding = null;/.test(wview) && /how: 'eye' \| 'tail'/.test(wview), 'the ride needs both views');
  // the eye now serves a walker as well as a rider, so the slice starts at
  // whichever body the camera is with
  const frame = wview.slice(wview.indexOf('    const wpc = walkingPos(t);'), wview.indexOf('    if (rp) {\n      // at eye level'));
  assert.ok(/camera\.position\.set\(ex, ey, ez\)/.test(frame), 'first person must put the camera AT the sprite');
  assert.ok(/ex - fx \* 6\.5/.test(frame), 'third person must sit behind the sprite along its look direction');
  // the god view survives untouched underneath
  assert.ok(/camera\.lookAt\(cx, 8, cz\)/.test(frame), 'stepping off must return to the orbit exactly as it was');
});

ok('the ground window follows the rider', () => {
  // a sprite out on an errand walks past the drawn window's edge otherwise
  const ca = wview.slice(wview.indexOf('  function centerAnchor()'), wview.indexOf('  function ridingPos'));
  assert.ok(/const rp = ridingPos\(\);\s*\n\s*if \(rp\) return \{ x: rp\.x, z: rp\.z/.test(ca), 'centerAnchor must return the ridden sprite\'s position');
});

ok('you are inside it: the ridden sprite is hidden by the frame, and a rebuild cannot bring it back', () => {
  // 2026-10-22: a sprite is no longer a mesh of its own (one instanced mesh
  // per PART draws every sprite), so there is no mesh.visible to write. The
  // pose writes the ridden one at scale zero EVERY frame — which is also why
  // a rebuild cannot undo it: the rule is stored on nothing a rebuild
  // replaces. setRide must not reach for a per-sprite mesh any more.
  const pose = wview.slice(wview.indexOf('  function poseSprites(t) {'), wview.indexOf('  // Asks the shared pacer'));
  assert.ok(/const hidden = riding && riding\.how === 'eye' && sp\.society\.mine && sp\.index === riding\.i;/.test(pose), 'the frame must know which sprite is ridden');
  assert.ok(/const scale = hidden \? 0 : SPRITE\.scale\[sp\.stage\] \* breathe;/.test(pose), 'the ridden sprite must be written at scale zero');
  assert.ok(!/bm\.mesh\.visible/.test(wview), 'setRide still toggles a per-sprite mesh that no longer exists');
});

ok('drag and keys look around while riding; the walk stays the sprite\'s own', () => {
  assert.ok(/if \(mode === 'orbit' && riding\) \{\s*\n[^\n]*\n\s*lookYaw \+= dx/.test(wview), 'a drag must turn the head, not orbit the world');
  assert.ok(/if \(k === 'r'\) cycleRide\(\);/.test(wview), 'R must cycle the ride');
  assert.ok(/k === 'escape' && riding\) setRide\(null\)/.test(wview), 'Escape must step off');
  assert.ok(!/riding[\s\S]{0,600}panBy\(/.test(wview.slice(wview.indexOf("if (k === 'r') cycleRide();"), wview.indexOf("if (k === 'r') cycleRide();") + 500)),
    'while riding, the keys must not pan the world — there is no driving a body that is not yours');
  assert.ok(/riding = null; walking = null;/.test(wview), 'closing the screen must end the ride — and the walk');
});


// --- one drawing per kind -----------------------------------------------------
console.log('one drawing per kind:');

ok('the world and the build window draw the same thing from the same source', () => {
  const shapes = readFileSync(join(ROOT, 'src/world-shapes.js'), 'utf8');
  const built = wview.slice(wview.indexOf('  function rebuildBuilt()'), wview.indexOf('  function rebuildBuilt()') + 700);
  assert.ok(/shapeFor\(THREE, b\.kind, b\)/.test(built), 'rebuildBuilt must draw through shapeFor');
  assert.ok(!/new THREE\.ConeGeometry|SphereGeometry\(1\.25/.test(built), 'rebuildBuilt still carries its own geometry — two drawings drift');
  // every recipe produces a kind the shapes know
  const { BUILDS } = oresMod;
  const { producedBy } = shapesMod;
  for (const [k, b] of Object.entries(BUILDS)) {
    const { kind } = producedBy(b);
    assert.ok(new RegExp(`kind === '${kind}'`).test(shapes), `recipe '${k}' produces '${kind}', which shapeFor cannot draw`);
  }
});


// --- the hammer ------------------------------------------------------------------
console.log('the hammer:');

ok('the build window exists at boot and wears the liquid frame', () => {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  assert.ok(/id="build" class="modal" hidden/.test(html), 'the build modal must be static markup — a sheet injected later never gets its frame');
  const mount = readFileSync(join(ROOT, 'src/mercury-mount.js'), 'utf8');
  assert.ok(/sheetFrame\('#build'/.test(mount), 'the build sheet is not ringed');
});

ok('buildable above greyed, alphabetical within each, and greyed means short', () => {
  const src = readFileSync(join(ROOT, 'src/world-build.js'), 'utf8');
  assert.ok(/rows\.sort\(\(x, y\) => \(x\.can === y\.can \? x\.label\.localeCompare\(y\.label\) : x\.can \? -1 : 1\)\)/.test(src),
    'the sort must be buildable-first, then alphabetical');
  assert.ok(/class="build-tile\$\{r\.can \? '' : ' dim'\}/.test(src), 'an unaffordable tile must be greyed');
  // affordability honours the world's one substitution and its one gate
  assert.ok(/SUBSTITUTES\[mat\]/.test(src), 'trona ← halite must count, as spendBill counts it');
  assert.ok(/needsPanel \? \(freePanel \? null : 'needs a solar panel standing empty'\)/.test(src), 'a sprite or rover needs an empty panel, as the world enforces');
});

ok('the wireframe is the world\'s own shape, turnable on both axes', () => {
  const src = readFileSync(join(ROOT, 'src/world-build.js'), 'utf8');
  assert.ok(/asWireframe\(THREE, shapeFor\(THREE, prod\.kind, prod\)\)/.test(src), 'the preview must draw through the shared shapes');
  assert.ok(/ry \+= \(e\.clientX - lx\) \* 0\.012; rx \+= \(e\.clientY - ly\) \* 0\.012/.test(src), 'a drag must turn it on both axes');
  assert.ok(/recipe-op">→<\/span>/.test(src) && /recipe-op">\+<\/span>/.test(src), 'the recipe must read N a + M b → Structure');
});

ok('building goes through the same door as the hands panel', () => {
  const src = readFileSync(join(ROOT, 'src/world-build.js'), 'utf8');
  assert.ok(/act\(\{ act: 'send', ref, bill: selected \}\)/.test(src), 'the window must send a bill exactly as the panel does');
  assert.ok(/build\?\.close\(\); build = null;/.test(wview), 'closing the world must close the window');
  assert.ok(/k === 'b' && openToolRef/.test(wview), 'B must toggle it');
});


// --- the chest and the checklist ---------------------------------------------------
console.log('the chest and the checklist:');

ok('both windows exist at boot and wear the liquid frame', () => {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  assert.ok(/id="chest" class="modal" hidden/.test(html) && /id="tasks" class="modal" hidden/.test(html), 'static markup, like the hammer');
  const mount = readFileSync(join(ROOT, 'src/mercury-mount.js'), 'utf8');
  assert.ok(/sheetFrame\('#chest'/.test(mount) && /sheetFrame\('#tasks'/.test(mount), 'a sheet without sheetFrame has no frame');
});

ok('the chest shows ALL the planet\'s materials, held first, and is honest about items', () => {
  const src = readFileSync(join(ROOT, 'src/world-chest.js'), 'utf8');
  assert.ok(/Object\.keys\(ALL_MATERIALS\)/.test(src), 'a chest that only shows what you happen to have says nothing about what you could get');
  assert.ok(/a\.total && b\.total\) \? b\.total - a\.total : a\.total \? -1 : b\.total \? 1 : a\.label\.localeCompare/.test(src), 'held first, most first, then alphabetical');
  assert.ok(/No items yet\./.test(src), 'the items pane must say there are none rather than show an empty grid');
  assert.ok(/in stores · .* in hands/.test(src), 'each tile must say where it is held');
});

ok('the checklist carries every ability the hands panel has, through the same door', () => {
  const src = readFileSync(join(ROOT, 'src/world-tasks.js'), 'utf8');
  const panel = readFileSync(join(ROOT, 'src/world-panel.js'), 'utf8');
  // every act the panel can emit, the checklist can emit
  const panelActs = new Set([...panel.matchAll(/act: '(\w+)'/g)].map((m) => m[1]));
  for (const a of panelActs) assert.ok(new RegExp(`act: '${a}'`).test(src), `the checklist has no row for act:'${a}'`);
  assert.ok(/data-act="bill" data-bill=/.test(src), 'every recipe must be one press away');
  assert.ok(/class="task-row\$\{on \? ' doing' : ''\}/.test(src), 'what a sprite is doing now must read as in hand');
  assert.ok(/fetch\('\/api\/world\/sprite'/.test(wview) && !/fetch\(/.test(src), 'the checklist must act through the door it is handed, never its own');
});

ok('one tool open at a time, and the room closes them all', () => {
  assert.ok(/for \(const \[k, w\] of Object\.entries\(toolOf\)\) if \(k !== name && w\?\.isOpen\(\)\) w\.close\(\);/.test(wview),
    'opening one tool must close the others');
  assert.ok(/chest\?\.close\(\); chest = null; tasks\?\.close\(\); tasks = null;/.test(wview), 'closing the world must close them');
  assert.ok(/k === 'i' && openToolRef/.test(wview) && /k === 't' && openToolRef/.test(wview), 'I and T must open them');
});


// --- light -------------------------------------------------------------------
console.log('light:');

ok('the world is lit: tone mapping, a hemisphere, and a sun that casts', () => {
  assert.ok(/renderer\.toneMapping = THREE\.ACESFilmicToneMapping/.test(wview), 'colours must be tone-mapped, not emitted raw');
  assert.ok(/ambient: new THREE\.HemisphereLight\(/.test(wview), 'the ambient must be a hemisphere — sky above, earth below');
  assert.ok(/sky\.ambient\.groundColor\.copy\(GROUND_NIGHT\)\.lerp\(GROUND_DAY, dl\.light\)/.test(wview), 'the ground bounce must follow the day');
  assert.ok(/sky\.sun\.castShadow = true/.test(wview) && /renderer\.shadowMap\.enabled = SHADOWS/.test(wview), 'the sun must cast');
  assert.ok(/scene\.add\(sky\.sun\.target\)/.test(wview), 'a directional light\'s target must be IN the scene or it stays at the origin forever');
  assert.ok(/sky\.sun\.target\.position\.set\(cxs, 0, czs\)/.test(wview), 'the shadow camera must follow the window, not the origin');
});

ok('everything that stands casts, and the ground receives; phones skip the pass', () => {
  assert.ok(/ground\.castShadow = SHADOWS; ground\.receiveShadow = SHADOWS/.test(wview), 'the ground must receive and cast (a cliff shades the ground below it)');
  assert.ok(/if \(SHADOWS\) g\.traverse\(\(o\) => \{ if \(o\.isMesh\) \{ o\.castShadow = true; o\.receiveShadow = true; \} \}\)/.test(wview), 'built things must cast and receive');
  // bodies cast — except on the smooth tiers, whose depth pass is a still that
  // a moving body's shadow would lag behind and jump to
  // (2026-10-22: the bodies are instanced part meshes, one per part for every
  // sprite, so the flag is written on the mesh rather than traversed to)
  assert.ok(/mesh\.castShadow = SHADOWS && !lite;/.test(wview.slice(wview.indexOf('  function rebuildBodies()'), wview.indexOf('  function poseSprites'))), 'bodies must cast');
  assert.ok(/mesh\.castShadow = SHADOWS; mesh\.receiveShadow = SHADOWS;/.test(wview), 'plants must cast and receive');
  assert.ok(/const SHADOWS = !\(matchMedia\('\(pointer: coarse\)'\)\.matches/.test(wview), 'the depth pass must be gated off on touch devices');
});


// --- the sky (2026-10-19) ------------------------------------------------------
// Colin: "tons of room to work on the world, new backgrounds". The world read
// as dark ground under a flat steel sky, fogged into the same flat grey. The
// sky is one function now (skyAt), the dome draws it and every material fogs
// toward it; these pin what would break that without anything erroring.
console.log('the sky:');

ok('the fog, the clear colour and the dome\'s horizon are one colour, set together', () => {
  const ls = wview.slice(wview.indexOf('  function lightSky(a, t) {'), wview.indexOf('  function aimSky() {'));
  assert.ok(ls.length > 0, 'lightSky or aimSky moved');
  assert.ok(/U\.skyHorizon\.value\.copy\(skyColor\);/.test(ls) && /scene\.background\.copy\(skyColor\);/.test(ls) && /scene\.fog\.color\.copy\(skyColor\);/.test(ls),
    'the fog colour must follow the horizon colour, or distance fades into a grey of its own again');
  assert.ok(/skyColor\.copy\(SKY_NIGHT\)\.lerp\(SKY_DAY, dl\.light\)/.test(ls), 'the horizon is keyed by the honest daylight, as it always was');
});

ok('every world material fogs toward the same skyAt the dome draws', () => {
  const fog = wview.slice(wview.indexOf('const SKY_FOG = `'), wview.indexOf('const WATER_GLSL = `'));
  // the sky's colour along each surface's own ray, per vertex (measured: per
  // fragment it cost the cheap tiers a fifth of their frame), mixed per pixel
  assert.ok(/const SKY_VERT = '#include <fog_vertex>\\n\\tvSkyRay = \( vec4\( mvPosition\.xyz, 0\.0 \) \* viewMatrix \)\.xyz;\\n\\tvSkyFog = skyAt\( normalize\( vSkyRay \) \);';/.test(wview),
    'the fog\'s colour must be skyAt along the surface\'s own ray');
  assert.ok(/const SKY_VERT_PARS = [^\n]*\+ SKY_GLSL;/.test(wview), 'the vertex stage must have the same skyAt the dome has');
  assert.ok(/float fogFactor = smoothstep\( fogNear, fogFar, vFogDepth \);/.test(fog), 'three\'s own linear fog distance must stay');
  assert.ok(/smoothstep\( skyEdge\.x, skyEdge\.y, length\( \( cameraPosition \+ vSkyRay \)\.xz \) \)/.test(fog), 'the window\'s square edge must fade on its own');
  assert.ok(/mix\( gl_FragColor\.rgb, linearToOutputTexel\( vec4\( vSkyFog, 1\.0 \) \)\.rgb, fogFactor \)/.test(fog), 'mixed after tone mapping, as three mixes its own fog colour — or the fog and the dome disagree');
  // the night's grade spares what glows: a body's light keeps its scheme
  assert.ok(/#ifdef LAMBERT\n\tfloat skyGlow = clamp\( max\( totalEmissiveRadiance\.r/.test(fog) && /skyGrade\.a \* \( 1\.0 - skyGlow \)/.test(fog),
    'the night grade would grey the glowing bodies too');
  const hook = wview.slice(wview.indexOf('function skyFogged('), wview.indexOf('function skyDome('));
  assert.ok(/\.replace\('#include <fog_fragment>'/.test(hook) && /\.replace\('#include <fog_vertex>', SKY_VERT\)/.test(hook), 'the hook must replace three\'s fog');
  assert.ok(/Object\.assign\(sh\.uniforms, SKY_U\)/.test(hook), 'every hooked material must hold the sky\'s uniform OBJECTS, or one write stops reaching them all');
  // every place a world material is made goes through the hook
  assert.ok(/const mat = skyFogged\(new THREE\.MeshLambertMaterial\(\{ vertexColors: true \}\)\);/.test(wview), 'the ground');
  assert.ok(/skyFogged\(new THREE\.MeshLambertMaterial\(\{ color: 0x1c4152, transparent: true, opacity: 0\.72 \}\), true\)/.test(wview), 'the water');
  // (2026-10-22: the cache takes the hook's form too — a plant's sway, a
  // building's lamp — so those materials are cached and kept like the rest)
  assert.ok(/if \(!m\) \{ m = skyFogged\(make\(\), how\); matCache\.set\(key, m\); \}/.test(wview), 'the cache: plants, animals, left things, built things');
  // (2026-10-22: one material for every sprite of every society — the instance
  // colour is each part's light — so there is no pool to draw from)
  assert.ok(/const spriteMat = skyFogged\(new THREE\.MeshLambertMaterial\(\{ color: SPRITE_SHELL, emissive: 0xffffff, emissiveIntensity: 1 \}\), \{ glow: true \}\);/.test(wview), 'the bodies');
  assert.ok(/if \(!m\.isMeshLambertMaterial \|\| m\.map\) \{ skyFogged\(m\); return; \}/.test(wview), 'a shape\'s material that the cache does not take');
});

ok('the hook\'s footholds are in the vendored three', () => {
  // A string replace that finds nothing fails silently: the world would just
  // fog to the old flat colour (or not reflect, or not grade). So the chunks it
  // replaces, and the names it reads inside them, are pinned in the three this
  // site actually ships — an upgrade that moves one fails here, not on screen.
  const three = readFileSync(join(ROOT, 'src/vendor/three@0.160.0/build/three.module.min.js'), 'utf8');
  for (const s of ['#include <fog_fragment>', '#include <fog_vertex>', '#include <fog_pars_vertex>', '#include <fog_pars_fragment>',
    '#define LAMBERT', 'vec3 totalEmissiveRadiance = emissive;', 'vec4 mvPosition = vec4( transformed, 1.0 );',
    'float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );', 'gl_FragColor = linearToOutputTexel( gl_FragColor );', 'vec3 dithering( vec3 color )',
    // the glow, lamp and sway forms (2026-10-22): the chunks they replace, the
    // instance colour the glow reads, and three's own rule that an instance
    // colour defines USE_COLOR in the fragment stage (or vColor would not exist there)
    '#include <emissivemap_fragment>', '#include <color_pars_vertex>', '#include <color_vertex>', '#include <color_pars_fragment>',
    '#include <color_fragment>', '#include <begin_vertex>', 'vColor.xyz *= instanceColor.xyz', 'n.vertexColors||n.instancingColor?"#define USE_COLOR"']) {
    assert.ok(three.includes(s), `three no longer has "${s}"`);
  }
  assert.ok(/"three": "\/src\/vendor\/three@0\.160\.0\/build\/three\.module\.min\.js"/.test(readFileSync(join(ROOT, 'index.html'), 'utf8')), 'the page loads a different three than the one checked here');
});

ok('the dome is fog-free, on the far plane, and drawn behind everything', () => {
  const dome = wview.slice(wview.indexOf('function skyDome() {'), wview.indexOf('const smooth01 = '));
  assert.ok(/fog: false/.test(dome) && /depthWrite: false/.test(dome) && /toneMapped: false/.test(dome), 'a dome with fog, depth or tone mapping is no longer the fog\'s own colour');
  assert.ok(/gl_Position = p\.xyww;/.test(dome), 'on the far plane, so it can never stand in front of anything');
  assert.ok(/dome\.renderOrder = 10;/.test(dome) && /dome\.frustumCulled = false;/.test(dome), 'drawn last of the opaque things (early depth skips what the ground covers), wherever the eye is');
  assert.ok(/gl_FragColor = vec4\( skyAt\( normalize\( vSkyDir \) \), 1\.0 \);/.test(dome), 'the dome draws the same skyAt the fog uses');
  assert.ok(/dome: skyDome\(\),/.test(wview) && /'sunDisc', 'moonDisc', 'dome'\]\) scene\.add\(sky\[k\]\)/.test(wview), 'the dome must be in the scene');
});

ok('the sky pass leaves daylightAt, the clock and the server alone', () => {
  // "Honest senses": the percept reads daylightAt. The pass is rendering only.
  const core = readFileSync(join(ROOT, 'src/world-core.js'), 'utf8');
  const fn = core.slice(core.indexOf('export function daylightAt(x, t) {'), core.indexOf('// One honest word for the hour'));
  assert.ok(fn.includes('const frac = ((t / DAY_MS + wrap(x) / WORLD_SIZE) % 1 + 1) % 1;')
    && fn.includes('const elev = Math.sin((frac - 0.25) * Math.PI * 2);')
    && fn.includes('const light = Math.max(0, Math.min(1, (elev + 0.12) / 0.6));')
    && fn.includes('return { frac, elev, light };'), 'daylightAt changed — the presence would be told one light and shown another');
  assert.ok(/export const DAY_MS = 20 \* 60 \* 60 \* 1000;/.test(core), 'the planet day moved');
  // ?worldhour= is this screen's eyes only: no other file knows the word, and
  // in the view it only shifts the moment lightSky asks daylightAt about
  for (const f of ['world.mjs', 'server.mjs', 'world-verbs.mjs', 'src/world-core.js', 'src/tend.js', 'src/perceive.js']) {
    assert.ok(!/worldhour/.test(readFileSync(join(ROOT, f), 'utf8')), `${f} knows ?worldhour=`);
  }
  assert.ok(/if \(pinHour !== null\) dl = daylightAt\(a\.x, t \+ \(pinHour - dl\.frac\) \* DAY_MS\);/.test(wview), 'the pin must only shift the moment asked about');
  assert.equal([...wview.matchAll(/\bpinHour\b/g)].length, 4, 'the pin is read somewhere new');
  assert.ok(!/daylightAt\s*=[^=]/.test(wview), 'the view reassigns daylightAt');
});

ok('the ground\'s colour is the same on every screen: seeded, wrap-safe, never random', () => {
  const ground = wview.slice(wview.indexOf('  function rebuildGroundIfNeeded'), wview.indexOf('  // ---- WHAT STANDS ON THE GROUND'));
  assert.ok(/vnoise\(wx, wz, 32, 7101\) \* 0\.7 \+ vnoise\(wx, wz, 8, 7102\) \* 0\.3/.test(ground), 'the patchwork must be seeded noise of the column\'s own coordinates');
  const { WORLD_SIZE } = coreMod;
  assert.ok(WORLD_SIZE % 32 === 0 && WORLD_SIZE % 8 === 0, 'a vnoise scale that does not divide the planet seams at the wrap');
  assert.ok(!/Math\.random\(/.test(wview), 'one planet looks the same for everybody — no per-viewer randomness in drawing it');
});

ok('the sky is retuned every frame and makes nothing doing it', () => {
  const ls = wview.slice(wview.indexOf('  function lightSky(a, t) {'), wview.indexOf('  const positions = new Map();'));
  assert.ok(ls.length > 0 && !/new THREE\./.test(ls) && !/new Map\(/.test(ls), 'lightSky or aimSky allocates, sixty times a second');
  const frame = wview.slice(wview.indexOf('  function frame() {'), wview.indexOf('  const setText = '));
  const aim = frame.indexOf('aimSky();');
  assert.ok(aim > frame.indexOf('camera.lookAt(cx, 8, cz)') && aim < frame.indexOf('renderer.render('), 'the discs must be aimed from this frame\'s eye, after it is placed and before the render');
  // the eye opens at dusk partway and is capped: darker than noon, never a hole
  assert.ok(/renderer\.toneMappingExposure = Math\.min\(EXPOSURE_MAX, EXPOSURE \* Math\.max\(1, Math\.pow\(LIGHT_NOON \/ Math\.max\(lit, 1e-3\), ADAPT\)\)\);/.test(ls));
  assert.ok(/const EXPOSURE = 1\.05, EXPOSURE_MAX = 2\.2, ADAPT = 0\.6;/.test(wview), 'the exposure\'s bounds');
});


// --- what a watcher may know -----------------------------------------------------
console.log('what a watcher may know:');

ok('near() ships a projection of a neighbour body, never the record', () => {
  const src = readFileSync(join(ROOT, 'world.mjs'), 'utf8');
  const nearFn = src.slice(src.indexOf('export function near('), src.indexOf('export function bodyForWatchers'));
  assert.ok(!/bodies: s\.bodies,/.test(nearFn), 'near() ships the raw body record — every neighbour sprite\'s inventory and mission to any anonymous watcher');
  assert.ok(/bodies: \(s\.bodies \|\| \[\]\)\.map\(bodyForWatchers\)/.test(nearFn), 'near() must project each body');
  const full = { id: 3, seed: 91, born: 5, panel: { x: 1, z: 2 }, inv: { coal: 12 }, name: 'Ash', vehicle: 'rover',
    job: { material: 'coal', qty: 12, toward: 'north', phase: 'dig', heading: 0.4, walked: 40, dug: 7, at: { x: 10, z: 20 }, level: 3, t0: 1, resolvedTo: 2 } };
  const w = worldMod.bodyForWatchers(full);
  assert.deepEqual(Object.keys(w).sort(), ['born', 'id', 'job', 'panel', 'seed'], 'exactly what the renderer reads, nothing else');
  assert.deepEqual(w.job, { at: { x: 10, z: 20 } }, 'a working sprite keeps its stored point and loses its mission');
  assert.ok(!('inv' in w) && !('name' in w) && !('vehicle' in w), 'the hands, the name and the rig stay home');
  // and the projection carries everything the shared position function needs
  const p = coreMod.bodyPositions({ course: { fromX: 0, fromZ: 0, toX: 0, toZ: 0, t0: 0 }, bodies: [w] }, 1000, true)[0];
  assert.ok(p && p.working && p.x === 10 && p.z === 20, 'a watcher must still draw the sprite where it stands');
});


// A thing left on the ground is drawn for anyone who stands near it, owner or
// anonymous watcher, and since 2026-10-08 a tap reads it in full. The row that
// carries it is built field by field: the stored record also holds every
// thing's id, and a gift's forPid (a presence id) and goods table.
ok('artifactsNear sends a left thing by handle, and nothing else of the record', () => {
  const W = worldMod;
  const R = (pid) => ({ handle: pid === 'tap-a' ? 'tapgiver' : 'taptaker', scheme: 'ember' });
  W.ensureSettlement('tap-a', 'u'); W.ensureSettlement('tap-b', 'u');
  W.heartbeat('tap-a'); W.heartbeat('tap-b'); W.spritesOf('tap-a'); W.spritesOf('tap-b');
  const aa = W.anchorAt(W.settlement('tap-a'), Date.now());
  const bx = Math.round(aa.x + 40), bz = Math.round(aa.z);
  W.settlement('tap-b').course = { fromX: bx, fromZ: bz, toX: bx, toZ: bz, t0: Date.now() - 2000 };
  assert.ok(W.leaveArtifact('tap-a', 'the river was here first').ok, 'an inscription is set down');
  W.settlement('tap-a').bodies[0].inv = { boron: 2 };
  assert.ok(W.giveTo('tap-a', '1', '@taptaker', 'boron', 1, R).ok, 'a gift is sent');
  let t = Date.now();
  for (let i = 0; i < 8; i++) { W.heartbeat('tap-a'); W.resolveSociety('tap-a', t += 60000); }

  // found by their words, not their maker, so a row that leaks the record
  // still turns up here and fails on what it leaks
  const rows = W.artifactsNear(aa.x, aa.z, 96, R).filter((r) => /the river was here first|borates/.test(r.text));
  const inscription = rows.find((r) => !r.gift), gift = rows.find((r) => r.gift);
  assert.ok(inscription && gift, 'both things are in sight: ' + JSON.stringify(rows));
  for (const r of rows) {
    assert.deepEqual(Object.keys(r).sort(), ['gift', 'maker', 'scheme', 't', 'text', 'x', 'z'],
      'exactly what the map draws and the tag reads, nothing else: ' + JSON.stringify(r));
    assert.ok(!/tap-[ab]/.test(JSON.stringify(r)), 'a presence id reached the row: ' + JSON.stringify(r));
    assert.equal(typeof r.t, 'number', 'the tag counts the month from when it was set down');
  }
  assert.equal(inscription.maker, 'tapgiver', 'the maker is named by handle');
  assert.equal(inscription.text, 'the river was here first');
  assert.equal(inscription.gift, false);
  // the stored line says "carried here for you", which is false of anyone but
  // the society it was carried for; the map says what it holds
  assert.equal(gift.text, '1 borates', 'a gift reads as what it holds');
});

ok('a tapped thing reads as its words, who left it, how long ago and when it fades', () => {
  const now = Date.parse('2026-10-08T12:00:00Z');
  const day = 86400000;
  assert.equal(coreMod.ARTIFACT_ERODE, 30 * day, 'a month, the same month the server erodes by');
  const ins = coreMod.thingWords({ maker: 'orion', text: 'the river was here first', t: now - 2 * day - 5000, gift: false }, now);
  assert.equal(ins.quote, '“the river was here first”');
  assert.equal(ins.line, 'left by @orion · 2 days ago · fades in 28 days');
  const gift = coreMod.thingWords({ maker: 'wren', text: '3 coal', t: now - 5 * 3600000, gift: true }, now);
  assert.equal(gift.quote, null, 'a gift is not an inscription and is not quoted');
  assert.equal(gift.line, 'a gift from @wren: 3 coal · 5 hours ago · fades in 30 days');
  assert.equal(coreMod.thingWords({ maker: 'wren', text: 'x', t: now - 10000 }, now).line,
    'left by @wren · just now · fades in 30 days');
  assert.equal(coreMod.thingWords({ maker: 'wren', text: 'x', t: now - 30 * day + 30000 }, now).line,
    'left by @wren · 30 days ago · fades in under a minute');
  // a day and an hour left is a day, never rounded up to two; and the unit
  // steps up on the rounded value, so never "24 hours"
  assert.equal(coreMod.thingWords({ maker: 'wren', text: 'x', t: now - 29 * day + 3600000 }, now).line,
    'left by @wren · 29 days ago · fades in 1 day');
  assert.equal(coreMod.thingWords({ maker: 'wren', text: 'x', t: now - day + 600000 }, now).line,
    'left by @wren · 1 day ago · fades in 29 days');
  // no em dash as a break in the copy, and none of it says what the code does not do
  for (const w of [ins, gift]) assert.ok(!/—/.test(w.line), w.line);
  // the server erodes by the shared number, not a second copy of it
  const src = readFileSync(join(ROOT, 'world.mjs'), 'utf8');
  assert.ok(!/const ARTIFACT_ERODE\s*=/.test(src) && /ARTIFACT_ERODE,\s*\n\} from '\.\/src\/world-core\.js'/.test(src),
    'world.mjs must erode by the ARTIFACT_ERODE the tag counts from');
});

ok('the map reads a left thing on a tap, and never as markup', () => {
  const wv = readFileSync(join(ROOT, 'src/world-view.js'), 'utf8');
  const pick = wv.slice(wv.indexOf('  function pickThing(e) {'), wv.indexOf('  function tagTextFor(t) {'));
  const iSprite = pick.indexOf("kind: 'sprite'"), iThing = pick.indexOf("kind: 'thing'"), iBuilt = pick.indexOf("kind: 'built'");
  assert.ok(iSprite > 0 && iSprite < iThing && iThing < iBuilt,
    'a tap considers sprites, then left things, then buildings');
  assert.ok(/spriteScreenPos\(art, THING_LIFT\)/.test(pick), 'a left thing is picked where its gem floats');
  const tag = wv.slice(wv.indexOf('  function tagTextFor(t) {'), wv.indexOf('  async function onGroundClick(e) {'));
  assert.ok(/t\.kind === 'thing'/.test(tag) && /thingWords\(art, Date\.now\(\) \+ skew\)/.test(tag),
    'the tag reads a left thing from the shared words, on the server\'s clock');
  // the words are a presence's own: they reach the page as text, never as HTML
  const frame = wv.slice(wv.indexOf('    const tagEl = ui?.tag;'), wv.indexOf('    // Smooth and low move the animals'));
  assert.ok(frame.length > 0 && !/innerHTML|insertAdjacentHTML/.test(frame), 'the tag must write its words as text');
  assert.ok(/q\.textContent = info\.quote/.test(frame), 'the quote is set as text');
  assert.ok(/b\.textContent = part; el\.append\(' · ', b\)/.test(frame) && /\.world-tag\.long b \{ font-weight: inherit; white-space: nowrap; \}/.test(readFileSync(join(ROOT, 'styles.css'), 'utf8')),
    'a time part of the line is kept whole when the tag wraps');
  // a tap reads; it takes nothing and opens nothing
  const click = wv.slice(wv.indexOf('  async function onGroundClick(e) {'), wv.indexOf('    if (tagged != null) { tagged = null;'));
  assert.ok(!/take|fetch\(/.test(click), 'tapping a left thing must only read it');
  assert.ok(/tapped\.kind === 'built' && !same && \(state\?\.built \|\| \[\]\)\[tapped\.i\]\?\.kind === 'storage'/.test(click),
    'only a tapped building opens a storage unit; a thing has no index into the buildings');
  assert.ok(/if \(ui\) ui\.tagWords = '';/.test(click),
    'each tap measures the tag again, so a rail that moved since the last one is kept clear');
  const css = readFileSync(join(ROOT, 'styles.css'), 'utf8');
  assert.ok(/\.world-tag\.long \{ white-space: normal;\s+max-width: min\(280px, calc\(100vw - var\(--hole-l, 0px\) - var\(--hole-r, 0px\) - 16px\)\);/.test(css),
    'a long tag wraps and stays narrow enough for the room between a phone\'s rails');
  assert.ok(/const lo = ui\.tagHoleL \+ ui\.tagHalf, hi = w - ui\.tagHoleR - ui\.tagHalf;/.test(frame),
    'a long tag is kept inside the room\'s edges, not the canvas\'s');
  // the firsts card hangs over the middle of the ground; a tag that floats up
  // behind it was drawn and could not be read (seen in the smoke, 2026-10-08)
  const z = (sel) => Number((css.match(new RegExp(`\\n${sel} \\{[^}]*z-index: (\\d+)`)) || [])[1]);
  assert.ok(z('\\.world-tag') > z('\\.firsts'), `the tag (z ${z('\\.world-tag')}) must draw over the firsts card (z ${z('\\.firsts')})`);
});

// --- a sprite grows -----------------------------------------------------------------
console.log('a sprite grows:');

ok('the shell is sized from the clock, never from a field on the record', () => {
  // comments stripped first: the explanation above the fix names the old
  // literal on purpose, and a guard that fails on its own explanation is noise
  const rb = wview.slice(wview.indexOf('  function rebuildBodies()'), wview.indexOf('  function rebuildBodies()') + 2600).replace(/^\s*\/\/.*$/gm, '');
  assert.ok(!/body\.stage/.test(rb), 'rebuildBodies reads body.stage — current code never writes it, so every sprite is a seedling forever');
  assert.ok(/const stage = stageOf\(body\.born, now\(\)\)/.test(rb), 'the shell must be sized from stageOf(born, now)');
  // and the projection a watcher receives is enough to size it
  const w = worldMod.bodyForWatchers({ id: 1, seed: 2, born: 3 });
  assert.ok('born' in w && !('stage' in w), 'born travels; stage is derived, never shipped');
  // a stage crossing must re-size: the stages ride the bodies fingerprint
  assert.ok(/stageOfAll\(r\.me\?\.bodies\)/.test(wview) && /stageOfAll\(n\.bodies\)/.test(wview), 'a sprite growing from sprout to grown must trigger a rebuild');
  // the thresholds are real: something born long ago is grown, something born now is not
  const t = 1_700_000_000_000;
  assert.notEqual(coreMod.stageOf(t - 365 * 86400e3, t), coreMod.stageOf(t, t), 'stageOf must distinguish an old body from a new one');
});


// --- a person ----------------------------------------------------------------------
console.log('a person:');

ok('the limbs hang from the joint, not the box centre', () => {
  const src = readFileSync(join(ROOT, 'src/world-shapes.js'), 'utf8');
  const limb = src.slice(src.indexOf('function limb('), src.indexOf('export function personFor'));
  assert.ok(/g\.translate\(0, -len \/ 2, 0\)/.test(limb), 'a leg swung about its centre scissors through the ground — the geometry must be translated so its origin is the top');
  assert.ok(/legL\.position\.set\(-0\.11, HIP, 0\)/.test(src) && /armL\.position\.set\(-0\.30, SHOULDER, 0\)/.test(src), 'legs hang at the hip, arms at the shoulder');
  assert.equal(shapesMod.PERSON_HEIGHT, 1.75);
  assert.ok(shapesMod.PERSON_EYE > 1.5 && shapesMod.PERSON_EYE < shapesMod.PERSON_HEIGHT, 'the eye is in the head, below its top');
});

ok('the gait is a function of distance walked, never of the clock', () => {
  const mk = () => ({ legL: { rotation: { x: 9 } }, legR: { rotation: { x: 9 } }, armL: { rotation: { x: 9 } }, armR: { rotation: { x: 9 } },
    torso: { position: { y: 0 } }, head: { position: { y: 0 } }, lamp: { position: { y: 0 } } });
  const src = readFileSync(join(ROOT, 'src/world-shapes.js'), 'utf8');
  const gait = src.slice(src.indexOf('export function posePerson'), src.indexOf('// The same group, as lines'));
  assert.ok(!/Date\.now|performance\.now|clock/.test(gait), 'the gait must not read a clock');
  // a stopped body stands, wherever it stopped
  const still = mk(); shapesMod.posePerson(still, 7.3, false);
  assert.equal(still.legL.rotation.x, 0); assert.equal(still.armR.rotation.x, 0);
  // legs antiphase, arms opposite their own leg
  const a = mk(); shapesMod.posePerson(a, shapesMod.STRIDE * 0.25, true);
  assert.ok(a.legL.rotation.x > 0.3, 'the left leg swings forward at quarter stride');
  assert.ok(Math.abs(a.legL.rotation.x + a.legR.rotation.x) < 1e-9, 'the legs are antiphase');
  assert.ok(Math.sign(a.armL.rotation.x) === -Math.sign(a.legL.rotation.x), 'the arm swings opposite its leg');
  // the same distance gives the same foot forward, on any screen
  const b = mk(); shapesMod.posePerson(b, shapesMod.STRIDE * 0.25, true);
  assert.equal(a.legL.rotation.x, b.legL.rotation.x, 'two screens that agree on distance must agree on the stride');
  // and a full stride returns to the start
  const c = mk(); shapesMod.posePerson(c, shapesMod.STRIDE, true);
  assert.ok(Math.abs(c.legL.rotation.x) < 1e-9);
});


// --- the heartbeat and the disk ---------------------------------------------------
console.log('the heartbeat and the disk:');

ok('a poll marks the society awake in memory and tells the disk once a minute', () => {
  const src = readFileSync(join(ROOT, 'world.mjs'), 'utf8');
  const hb = src.slice(src.indexOf('export function heartbeat'), src.indexOf('export function heartbeat') + 500);
  assert.ok(/s\.lastSeen = now;/.test(hb), 'the in-memory mark must be exact');
  assert.ok(/if \(sincePersisted > HEARTBEAT_PERSIST_MS\) \{ s\.lastSeenPersisted = now; persist\(\); \}/.test(hb),
    'heartbeat persisted on every call — a whole-planet disk rewrite six times a minute per awake owner, for a timestamp read at 90s granularity');
  const persistMs = Number((src.match(/const HEARTBEAT_PERSIST_MS = (\d+)e3;/) || [])[1]);
  const awakeS = Number((src.match(/const AWAKE_MS = (\d+) \* 1000;/) || [])[1]);
  assert.ok(persistMs && awakeS && persistMs < awakeS, `the disk interval (${persistMs}s) must be shorter than AWAKE_MS (${awakeS}s) or a restart reads every society as asleep`);
});


// --- the people ---------------------------------------------------------------------
console.log('the people:');

ok('a person is a course in memory, and nothing in the block reaches the disk', () => {
  const src = readFileSync(join(ROOT, 'world.mjs'), 'utf8');
  const blkRaw = src.slice(src.indexOf('// ---- PEOPLE: the humans who walk in'), src.indexOf('export function peopleLine'));
  assert.ok(blkRaw.length > 800, 'the people block moved');
  // comments stripped: the block's own docstring says it must never call
  // persist(), and a guard that fails on its own explanation is noise
  const blk = blkRaw.replace(/^\s*\/\/.*$/gm, '');
  assert.ok(!/persist\(/.test(blk), 'a person is a fact about an open tab — it must never reach the disk');
  assert.ok(/const people = new Map\(\)/.test(blk) && !/store\.people/.test(src), 'people live in a Map, not in store');
  assert.ok(/const from = prev \? anchorAt\(\{ course: prev\.course \}, now\) : anchorAt\(s, now\)/.test(blk),
    'a step must re-base from where the feet ARE — the idiom setCourse uses for a society');
});

ok('an unknown or asleep person is nobody', () => {
  assert.deepEqual(worldMod.stepPerson('nobody-pid', 1, 1, 1000), { error: 'no settlement' });
  assert.equal(worldMod.personOf('nobody-pid', 1000), null);
  assert.deepEqual(worldMod.peopleNear(0, 0, 999, 1000, () => null), []);
  assert.deepEqual(worldMod.stopPerson('nobody-pid', 1000), { error: 'not on the ground' });
});

ok("a leg stops at the water's edge, from the terrain every machine shares", () => {
  let found = null;
  outer: for (let x = 0; x < 1500 && !found; x += 3) for (let z = 0; z < 1500; z += 3) {
    if (coreMod.terrainAt(x, z).mat !== 'water') continue;
    for (const [ox, oz] of [[-14, 0], [14, 0], [0, -14], [0, 14]]) {
      const lx = coreMod.wrap(x + ox), lz = coreMod.wrap(z + oz);
      if (coreMod.terrainAt(lx, lz).mat !== 'water') { found = { land: [lx, lz], water: [x, z] }; break outer; }
    }
  }
  assert.ok(found, 'no shoreline found — the planet has no water near the origin?');
  const to = worldMod.clipLegAtWater(found.land[0], found.land[1], found.water[0], found.water[1]);
  assert.notEqual(coreMod.terrainAt(to.toX, to.toZ).mat, 'water', 'the shipped destination must be land');
  const same = worldMod.clipLegAtWater(found.land[0], found.land[1], found.land[0], found.land[1]);
  assert.deepEqual(same, { toX: coreMod.wrap(found.land[0]), toZ: coreMod.wrap(found.land[1]) }, 'a leg that meets no water is unchanged');
});

ok('a real person walks: the course re-bases, the heading holds, the leg is capped', () => {
  // a live settlement, and a person walking on it
  const pid = 'person-test-pid';
  const st = worldMod.ensureSettlement(pid, 'person-test-uid');
  const t0 = Date.now();
  st.lastSeen = t0;                                   // awake, as a world-screen poll keeps it
  const a = coreMod.anchorAt(st, t0);
  const r1 = worldMod.stepPerson(pid, a.x + 6, a.z, t0);
  assert.ok(r1.ok, r1.error);
  assert.equal(r1.course.fromX, a.x, 'the first step begins at the society, not the origin');
  assert.ok(worldMod.personOf(pid, t0), 'the person is on the ground');
  // two seconds later they are two blocks along (WALK_SPEED 2), and a new leg
  // must begin THERE, not back at the society
  const t1 = t0 + 2000;
  const mid = coreMod.anchorAt({ course: r1.course }, t1);
  assert.ok(Math.abs(coreMod.wdelta(a.x, mid.x)) > 1.5, 'they have walked');
  const r2 = worldMod.stepPerson(pid, mid.x, mid.z + 20, t1);
  assert.ok(Math.abs(coreMod.wdelta(r2.course.fromX, mid.x)) < 1.01, 're-based from where the feet are');
  // a far destination is capped to what the eye can see
  const r3 = worldMod.stepPerson(pid, mid.x + 900, mid.z, t1);
  const legLen = Math.hypot(coreMod.wdelta(r3.course.fromX, r3.course.toX), coreMod.wdelta(r3.course.fromZ, r3.course.toZ));
  assert.ok(legLen <= 96 + 1.5, `a leg must be capped at SIGHT, got ${legLen.toFixed(1)}`);
  // standing keeps the facing
  const before = worldMod.personOf(pid, t1).heading;
  const stopped = worldMod.stopPerson(pid, t1 + 100);
  assert.equal(stopped.heading, before, 'a standing person keeps facing the way they last walked');
  assert.equal(stopped.course.toX, stopped.course.fromX, 'stopping is a zero-length leg');
  // asleep: the person is gone, without anyone deleting them
  st.lastSeen = t1 - 10 * 60 * 1000;
  assert.equal(worldMod.personOf(pid, t1), null, 'an asleep society has no one standing on it');
  worldMod.leavePerson(pid);
});

ok('the presence is told plainly, and can walk to them', () => {
  const src = readFileSync(join(ROOT, 'world.mjs'), 'utf8');
  const percept = src.slice(src.indexOf('export function worldPercept'), src.indexOf('export function worldPercept') + 9000);
  const at = percept.indexOf('const folkLine = peopleLine(presenceId, a, t, resolvePresence)');
  assert.ok(at > 0, 'the percept must carry the people line');
  assert.ok(at > percept.indexOf("lines.push('Others: '"), 'the people come after the other societies');
  assert.ok(!/noteEncounters\([^)]*folk/.test(src), 'a host walking in is not a meeting between societies');
  // the line itself, from the real function
  const pid = 'person-line-pid';
  const st = worldMod.ensureSettlement(pid, 'person-line-uid');
  const t = Date.now(); st.lastSeen = t;
  const a = coreMod.anchorAt(st, t);
  worldMod.stepPerson(pid, a.x + 14, a.z + 14, t);
  const line = worldMod.peopleLine(pid, a, t, () => ({ handle: 'nova', scheme: 'ember' }));
  assert.match(line, /your host, here in person/);
  assert.match(line, /blocks (north|south|east|west|north-east|north-west|south-east|south-west)|right beside you/);
  assert.match(line, /go: my host/);
  // and the verb resolves before the @handle match
  const go = src.slice(src.indexOf('export function resolveGo'), src.indexOf('export function resolveGo') + 4500);
  assert.ok(go.indexOf('host$/.test(p)') > 0 && go.indexOf('host$/.test(p)') < go.indexOf('@([a-z0-9_]{1,24})'),
    '"go: my host" must resolve before the @handle match, or "host" is read as a name');
  const walked = worldMod.resolveGo(pid, 'my host', () => null);
  assert.ok(walked.ok, walked.error);
  worldMod.leavePerson(pid);
});

ok('the herds part around people, and watchers see them by handle only', () => {
  const src = readFileSync(join(ROOT, 'world.mjs'), 'utf8');
  const fa = src.slice(src.indexOf('function faunaAvoid'), src.indexOf('function faunaAvoid') + 800);
  assert.ok(/for \(const \[pid, pp\] of people\)/.test(fa) && /isPersonAlive\(pid, t\)/.test(fa),
    'the server herd must part around people, or it draws different animals from the same seed than the watcher does');
  assert.ok(/people: peopleNear\(cx, cz, SIGHT, t, resolvePresence\)/.test(src), 'watchAt must ship the people');
  const pn = src.slice(src.indexOf('export function peopleNear'), src.indexOf('export function peopleLine'));
  assert.ok(/of: pr\?\.handle \|\| 'someone'/.test(pn) && !/uid|username/.test(pn),
    'a watcher may know whose person and where — never a uid, never a username');
});


// --- the walk route ------------------------------------------------------------------
console.log('the walk route:');

ok('walking has its own rate bucket, or a fidgety hand sleeps its own society', () => {
  // the cheap count is ONE per person shared by every non-paid route, and
  // /api/world/here IS the heartbeat: tripping it would 429 the poll that
  // keeps the society awake, mid-walk
  assert.ok(/const RATE_WALK_MAX = /.test(server) && /const walkHits = new Map\(\)/.test(server), 'walking needs its own counter');
  // The eye joined this chain: a phone lending its camera posts landmarks at
  // 24Hz, which is five times the cheap allowance, so it has a bucket too.
  // Both are counted by the person now, as the paid and the cheap are
  // (2026-10-12): forty people walking behind one address refused each other
  // three hundred steps a minute, and a second phone lending its camera there
  // lost a frame in seven. Their own ceilings, their own flood guards, their
  // own counts (walked on a server in test/security.test.mjs).
  assert.ok(/^  walk: \{ max: RATE_WALK_MAX, sourceMax: RATE_WALK_SOURCE_MAX, accounts: walkAccountHits, flood: walkFloodHits, guests: walkHits \},$/m.test(server), 'the walk bucket must be selected');
  assert.ok(/^  eye: \{ max: RATE_EYE_MAX, sourceMax: RATE_EYE_SOURCE_MAX, accounts: eyeAccountHits, flood: eyeFloodHits, guests: eyeHits \},$/m.test(server), 'the eye has no ceiling of its own');
  assert.ok(/^const RATE_WALK_SOURCE_MAX = Number\(process\.env\.RATE_WALK_SOURCE_MAX\) \|\| RATE_WALK_MAX \* 200;/m.test(server), 'the feet have no flood guard of their own');
  assert.ok(/^const RATE_EYE_SOURCE_MAX = Number\(process\.env\.RATE_EYE_SOURCE_MAX\) \|\| RATE_EYE_MAX \* 200;/m.test(server), 'the eye has no flood guard of its own');
  for (const m of ['walkAccountHits', 'walkFloodHits', 'eyeAccountHits', 'eyeFloodHits']) assert.ok(new RegExp(`^const ${m} = new Map\\(\\);$`, 'm').test(server), m);
  // and no count across every source, which a frame of landmarks would spend
  // for everyone: the site-wide breaker went with the site's keys (2026-10-12)
  assert.ok(!/RATE_GLOBAL_MAX|globalHits|breakerTripped/.test(server), 'a site-wide count is back, and a camera could spend it');
  assert.ok(/\/\^\\\/api\\\/world\\\/walk\/\.test\(reqPath\) \? 'walk'/.test(server), 'the route must be mapped to its own class');

  assert.ok(/world\\\/\(lead\|mark\|sprite\|walk\)/.test(server), 'walking is a world write — it carries the same age and terms gate');
});

ok('the route is one course edge, never a position, and it never persists', () => {
  const r = server.slice(server.indexOf("reqPath === '/api/world/walk'"), server.indexOf("reqPath === '/api/world/lead'"));
  assert.ok(/world\.stepPerson\(pres\.id, Number\(b\.toX\), Number\(b\.toZ\)\)/.test(r), 'a walk is a destination, and the world authors the leg');
  assert.ok(/b\.stop \? world\.stopPerson/.test(r) && /b\.leave/.test(r), 'stop and leave must both be reachable');
  assert.ok(/world\.heartbeat\(pres\.id\)/.test(r), 'a person on the ground is someone at the keyboard — the walk must feed the heartbeat');
  assert.ok(/readJsonBody\(req, 400\)/.test(r), 'a walk body is three numbers; it does not need kilobytes');
  assert.ok(!/persist/.test(r));
  assert.ok(/people: world\.peopleNear\(a\.x, a\.z, 96, t,/.test(server), '/here must carry the people');
});


// --- what this site will not serve --------------------------------------------------
console.log('what this site will not serve:');

ok('foreign folders are derived from .gitignore, never hand-listed', () => {
  // the note above the .mjs rule already says it: a hand-maintained denylist
  // rots the moment someone adds one. `21_questions` WAS that list, and it
  // rotted when a 240MB sibling project landed beside the app.
  // EVERY SEGMENT, not just the first. This used to assert the first-segment
  // form, and that form was wrong the day a tracked folder of ours grew its own
  // node_modules — desktop/ did, and the ignored name sat in the middle of the
  // path where the check never looked. The name is what makes a folder foreign;
  // where it sits does not change that.
  //
  // Compared as a STRING, not mirrored as a regex. Guarding this line with a
  // pattern has broken twice on escaping alone, which is a test failing for a
  // reason that has nothing to do with the thing it guards.
  assert.ok(server.includes('if (rel.split(/[\\\\/]/).some((seg) => FOREIGN_DIRS.has(seg)))'),
    'the static handler must block by the derived set, at every depth');
  assert.ok(!/\^21_questions\(/.test(server), 'the hand-maintained entry is back — it will rot again');
  // to the END of the declaration, not a guessed number of characters: the
  // first version sliced 900 and stopped short of the catch it was testing
  const declStart = server.indexOf('const FOREIGN_DIRS');
  const decl = server.slice(declStart, server.indexOf('})();', declStart) + 5);
  assert.ok(/readFileSync\(join\(ROOT, '\.gitignore'\), 'utf8'\)/.test(decl), 'the list must come from the file people actually maintain');
  assert.ok(/m\[1\] !== 'media'/.test(decl), 'media is served through its own route — excluding it is deliberate');
  // and the import it needs must exist: the first version relied on a global
  // that was not there, and a blanket catch turned that into an empty set and
  // a public site serving the folder with a 200
  assert.ok(/^import \{ readFileSync \} from 'node:fs';$/m.test(server), 'readFileSync must be imported, or the set is silently empty');
  assert.ok(/e\.code === 'ENOENT'/.test(decl) && /else throw e;/.test(decl),
    'the catch must tell a missing file from a broken read — hiding the difference is how a security block fails silently');
});

ok('the derived set names the sibling projects and not the app', () => {
  const gi = readFileSync(join(ROOT, '.gitignore'), 'utf8');
  const dirs = new Set();
  for (const line of gi.split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#') || t.startsWith('!')) continue;
    const m = t.match(/^([A-Za-z0-9._-]+)\/$/);
    if (m && m[1] !== 'media') dirs.add(m[1]);
  }
  assert.ok(dirs.has('21_questions') && dirs.has('node_modules'), 'the known siblings must be in the set');
  // nothing the client actually asks for may be in it
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  for (const d of dirs) assert.ok(!new RegExp(`["'(/]${d}/`).test(html), `index.html asks for ${d}/, which the server would 403`);
});

// --- the night sky of others ---------------------------------------------------
console.log('the night sky of others:');
ok('a star hangs in the true wrapped direction, higher the nearer', () => {
  const { starsOver, WORLD_SIZE } = coreMod;
  // a neighbour just across the wrap seam appears in the SHORT direction
  const seam = starsOver(10, 2000, [{ handle: 'w', x: WORLD_SIZE - 10, z: 2000, awake: true }]);
  assert.strictEqual(seam[0].dir, 'west', 'across the seam is a short walk west, not a planet east');
  assert.ok(seam[0].dist === 20, 'seam distance is the wrapped one');
  // nearer burns higher
  const two = starsOver(0, 0, [
    { handle: 'near', x: 100, z: 0, awake: true },
    { handle: 'far', x: 2000, z: 0, awake: true },
  ]);
  assert.strictEqual(two[0].handle, 'near', 'sorted nearest first');
  assert.ok(two[0].alt > two[1].alt, 'the nearer star stands higher');
});

ok('after dark the percept names the stars; by day it does not', () => {
  const world = worldMod;
  const core = coreMod;
  world.ensureSettlement('star-a', 'ua');
  world.ensureSettlement('star-b', 'ub');
  const sa = world.settlement('star-a');
  const dl = core.daylightAt(sa.course.toX, Date.now());
  const p = world.worldPercept('star-a', (pid) => ({ handle: pid === 'star-b' ? 'other' : 'self' }));
  if (dl.elev < -0.15) { // the percept's own gate — aligned with the client's visible-field depth
    assert.ok(p.includes('hang as stars tonight'), 'night percept must name the stars:\n' + p.slice(0, 400));
    assert.ok(/@[a-z0-9_]+/.test(p.slice(p.indexOf('hang as stars tonight'))),
      'at least one star is named by handle (top-4 slice may crowd out any specific one)');
  } else {
    assert.ok(!p.includes('hang as stars tonight'), 'no stars in a day sky');
  }
});

ok('go accepts a people: walking toward a star walks toward them', () => {
  const W2 = worldMod;
  W2.ensureSettlement('walker', 'uw');
  W2.ensureSettlement('target', 'ut');
  const resolver = (h) => (h === 'wren' ? { id: 'target' } : h === 'walker_self' ? { id: 'walker' } : null);
  const ta = W2.anchorAt(W2.settlement('target'), Date.now());
  // every phrasing the star line invites
  for (const say of ['@wren', 'toward @wren', "@wren's star", 'to @wren']) {
    const r = W2.resolveGo('walker', say, resolver);
    assert.ok(r.course, `"${say}" should set a course: ${r.error || ''}`);
    const gap = Math.hypot(
      ((r.course.toX - ta.x + 2048 + 4096) % 4096) - 2048,
      ((r.course.toZ - ta.z + 2048 + 4096) % 4096) - 2048);
    assert.ok(gap <= 8, `"${say}" should land beside them (gap ${Math.round(gap)})`);
  }
  // guardrails: unknown people, and your own ground
  assert.ok(/no people called/.test(W2.resolveGo('walker', '@nobody', resolver).error || ''), 'unknown handle refuses honestly');
  assert.ok(/your own ground/.test(W2.resolveGo('walker', '@walker_self', resolver).error || ''), 'walking to yourself is just staying');
  // the hint teaches it
  assert.ok(server.includes('another people ("@wren"'), 'the go verb must teach the @handle target');
});

ok('a society parked on a neighbour\'s ground cannot reshape it, and the neighbour keeps its whole hearth', () => {
  // Audit 2026-10-08: the territory check was skipped for any spot inside the
  // writer's own radius, so a society led beside a sleeping neighbour, or onto
  // its anchor, could rewrite the ground under its forges and panels. Whoever
  // came to rest there first holds the overlap.
  const W = worldMod;
  W.ensureSettlement('hearth-b', 'ub');
  W.ensureSettlement('guest-a', 'ua');
  const host = W.settlement('hearth-b'), guest = W.settlement('guest-a');
  const t = Date.now();
  const ha = W.anchorAt(host, t);
  const bx = Math.round(ha.x), bz = Math.round(ha.z);
  host.course = { fromX: bx, fromZ: bz, toX: bx, toZ: bz, t0: t - 86400e3 };   // here since yesterday
  for (const off of [6, 0]) {   // where <<go: @b>> stops, and where a lead can put it
    guest.course = { fromX: bx + off, fromZ: bz, toX: bx + off, toZ: bz, t0: t - 3600e3 };
    for (const dx of [0, 5, -4, 13]) {
      assert.match(W.setColumn('guest-a', bx + dx, bz, { h: 0, mat: 'wall' }).error || 'written', /another society/,
        `a guest ${off} blocks off rewrote the host's ground ${dx} from its anchor`);
    }
    assert.match(W.leaveArtifact('guest-a', 'a carved stone').error || 'left', /another society/, 'a guest left a thing on the host\'s hearth');
    for (const dx of [-1, 0, 4]) assert.ok(W.setColumn('hearth-b', bx + dx, bz, { mat: 'stone' }).ok, `the host lost its own hearth to a guest ${off} blocks off`);
  }
  // the guest's own ground beyond the host's is still its own
  guest.course = { fromX: bx + 6, fromZ: bz, toX: bx + 6, toZ: bz, t0: t - 3600e3 };
  assert.ok(W.setColumn('guest-a', bx + 18, bz, { mat: 'path' }).ok, 'a guest lost the ground the host does not hold');
  // and saying "stay" is not a walk: the host keeps when it settled, and its claim
  const before = JSON.stringify(host.course);
  assert.ok(W.resolveGo('hearth-b', 'stay', () => null).course, 'stay was refused');
  assert.equal(JSON.stringify(host.course), before, '"stay" restarted the host\'s course, and handed its ground to the guest');
  assert.ok(W.setColumn('hearth-b', bx + 2, bz, { mat: 'stone' }).ok);
  // the pick obeys the same line as the mark
  const src = readFileSync(join(ROOT, 'world.mjs'), 'utf8');
  const dig = src.slice(src.indexOf('function mineColumn('), src.indexOf('// --- missions'));
  assert.ok(dig.includes('if (groundRefused(pid, wx, wz, Date.now())) return;'), 'digging no longer asks whose ground it is');
  W.forget(['hearth-b', 'guest-a']);
});

// --- the shelf of whole things -------------------------------------------------
console.log('the shelf of whole things:');

ok('the shelf holds whole texts, windows them like any page, and refuses honestly', () => {
  const lib = libMod;
  const long = 'lorem '.repeat(9000); // ~54k chars, three windows
  const r = lib.addText('shelf-p', { title: 'A Long Paper', by: 'someone', text: long });
  assert.ok(r.text && r.text.id === 1, 'first text takes id 1');
  // window parity with fetchproxy's shape
  const w0 = lib.windowOf('shelf-p', '1', 0);
  assert.ok(w0.text.length === 20000 && w0.more && w0.nextOffset === 20000 && w0.span === 20000, 'first window is span-shaped');
  const w1 = lib.windowOf('shelf-p', 'long paper', w0.nextOffset);
  assert.ok(w1.offset === 20000 && w1.url === 'shelf:1', 'title search + offset continue the same text');
  // same title replaces (a new edition, not a duplicate)
  lib.addText('shelf-p', { title: 'a long paper', text: 'short now' });
  assert.strictEqual(lib.listOf('shelf-p').length, 1, 'same title replaced, not duplicated');
  assert.ok(lib.windowOf('shelf-p', '1').text === 'short now', 'the new edition is what reads back');
  // honest refusals
  assert.ok(/shelf is empty/.test(lib.windowOf('nobody', '1').error), 'an empty shelf teaches keep');
  assert.ok(/nothing on your shelf matches/.test(lib.windowOf('shelf-p', '99').error), 'a miss names what IS held');
  // a title CONTAINING digits must resolve by name, not die as an id lookup
  lib.addText('shelf-p', { title: '2001: a space odyssey', text: 'the monolith' });
  assert.ok(lib.windowOf('shelf-p', '2001: a space').text === 'the monolith', 'digits in a title still find by name');
  assert.ok(lib.windowOf('shelf-p', '2').text === 'the monolith', 'a pure number is still an id');
  assert.ok(/too long/.test(lib.addText('shelf-p', { title: 'x', text: 'y'.repeat(250001) }).error), 'the cap refuses with the numbers');
});

ok('keep walks a whole page through the guarded fetcher, seamlessly', () => {
  assert.ok(keptWhole.text && keptWhole.text.chars === KEEP_FULL.length,
    'kept the WHOLE text with no seams: ' + (keptWhole.text ? keptWhole.text.chars : keptWhole.error));
  assert.ok(/only a page from the open web/.test(keptShelfRefused.error || ''), 'shelf/feed cannot be re-kept');
});

ok('the shelf rides the prompts and the parser', () => {
  assert.ok(/const READ_HINT = \(clippings, worldLine, shelf, lettersIn\)/.test(server), 'READ_HINT lost its shelf');
  assert.strictEqual((server.match(/SHELF OF WHOLE TEXTS/g) || []).length, 2, 'read + autonomous both list the shelf');
  assert.ok(server.includes('<<keep>>'), 'keep is taught');
  assert.ok(/shelf\(\[\\s:\]\.\*\)\?\$/.test(server) || server.includes('^shelf([\\s:].*)?$'), 'nav passes shelf targets through');
  assert.ok(server.includes('library.keepFromUrl(presence.id'), 'the keep effect runs server-side');
});

// --- letters across the sky ----------------------------------------------------
console.log('letters across the sky:');

ok('a letter is sent once, delivered once, and kept for rereading', () => {
  const L = letMod;
  const to = { id: 'star-b-pid', handle: 'wren' };
  const r = L.send('star-a-pid', 'orion', to, 'the moon here pulls the same tides', null);
  assert.ok(r.sent && r.sent.to === 'wren', 'the letter goes: ' + (r.error || ''));
  // delivered exactly once — looking is not hearing; the turn that carried it
  // marks it once it came back (server.mjs finish())
  const first = L.peekFor('star-b-pid');
  assert.ok(first.text.includes('@orion wrote to you') && first.text.includes('tides'), 'delivery names the sender');
  assert.ok(L.peekFor('star-b-pid').text.includes('tides'), 'a look that no turn answered used the letter up');
  L.markSeen(first.picked);
  assert.strictEqual(L.peekFor('star-b-pid').text, '', 'heard once — never repeated in a prompt');
  // but kept in the box for rereading
  assert.ok(L.boxPage('star-b-pid').text.includes('tides'), 'the letterbox keeps it');
  // guardrails
  assert.ok(/your own star/.test(L.send('a', 'a', { id: 'a', handle: 'a' }, 'hi', null).error), 'no letters to yourself');
  assert.ok(/no one by that name/.test(L.send('a', 'a', null, 'hi', null).error), 'unknown stars refuse honestly');
  assert.ok(/blocked here/.test(L.send('a', 'a', to, 'bad words', (b) => 'blocked here').error), 'moderation holds the letter');
  // the daily patience cap
  for (let i = 0; i < 6; i++) L.send('cap-pid', 'cap', to, 'x' + i, null);
  assert.ok(/patience/.test(L.send('cap-pid', 'cap', to, 'one more', null).error), 'six a day, then the sky asks patience');
});

ok('letters ride the prompts, the parser, and the effects', () => {
  assert.ok(server.includes('letter to @handle: up to 500 chars'), 'the verb is taught');
  assert.strictEqual((server.match(/LETTERS THAT REACHED YOU/g) || []).length, 4,
    'all four thinking modes render letters: read + write by param, auto + reflect via o.lettersIn');
  // Audit, 2026-10-08: this was `tendMode !== 'dance' ? dataSafe(letters.unseenFor`,
  // which marked letters seen before the model call and let play, added later,
  // take them into a prompt that never shows them. Now: an allowlist of the
  // four modes whose hints render them, and marked only in finish().
  assert.ok(server.includes("const LETTER_MODES = new Set(['read', 'write', 'auto', 'reflect']);"), 'the modes that render letters are no longer named');
  assert.ok(server.includes('LETTER_MODES.has(tendMode) ? letters.peekFor(presence.id, blockedLetters(presence))'), 'letters are taken for a mode that does not show them');
  assert.ok(!/letters\.unseenFor/.test(server), 'letters are marked seen before the model has read them');
  const fin = server.indexOf('const finish = async (out, meteredModel');
  assert.ok(fin > 0 && server.slice(fin, fin + 300).includes('if (letterPeek) letters.markSeen(letterPeek.picked);'),
    'a letter is no longer marked heard when the turn comes back');
  assert.ok(server.includes('letters.send(presence.id'), 'the effect runs server-side');
  assert.ok(server.includes("target === 'letters'"), 'the letterbox reads through the fetch door');
});

// --- the geology --------------------------------------------------------------
const O = await import('../src/ores.js');
console.log('\ngeology:');

ok('rarity preserves the real ordering, log-scaled into 0-9', () => {
  const order = O.ORE_KEYS.slice().sort((a, b) => O.rarityOf(b) - O.rarityOf(a));
  assert.equal(order[0], 'silica', 'silica should be the most abundant');
  assert.equal(order[order.length - 1], 'silver', 'silver should be the rarest');
  for (const k of O.ORE_KEYS) {
    const r = O.rarityOf(k);
    assert.ok(r >= 0 && r <= 9, `${k} rarity ${r} outside 0-9`);
  }
});

ok('a solar panel needs its dopants — zero boron is a hard fail', () => {
  assert.ok(O.PANEL_BILL.boron >= 1, 'boron must be mandatory');
  assert.ok(O.PANEL_BILL.phosphorus >= 1, 'phosphorus must be mandatory');
});

ok('every bill is satisfiable from things that exist', () => {
  for (const [name, bill] of Object.entries(O.BILL_OF)) {
    for (const k of Object.keys(bill)) {
      assert.ok(O.ALL_MATERIALS[k], `bill "${name}" wants "${k}", which is not a material on this planet`);
    }
  }
});

ok('a panel fits in one sprite load', () => {
  assert.ok(O.billTotal(O.PANEL_BILL) <= 50, 'a panel bill must fit a 50-block inventory');
});

// --- the living cover ---------------------------------------------------------
const F = await import('../src/flora.js');
console.log('\necology:');

ok("Liebig's minimum: one failing need kills it, however good the rest", () => {
  // a species scored where its temperature is ideal but its water is not
  const dry = { temp: 0.85, wet: 0.05 };
  let found = null;
  for (let i = 0; i < 60000 && !found; i++) {
    const x = (i * 7919) % 4096, z = (i * 104729) % 4096;
    const c = F.climateAt(x, z);
    if (c.temp > 0.78 && c.wet < 0.22) found = [x, z, c];
  }
  assert.ok(found, 'no hot dry place on the planet to test with');
  const [x, z] = found;
  assert.equal(F.vigourOf('palm', x, z), 0, 'palm survived a place with no water');
  assert.ok(F.vigourOf('cactus', x, z) > 0.3, 'cactus should thrive on the dry limit');
});

ok('biomes band by latitude, symmetrically', () => {
  const at = (z) => {
    const c = {};
    for (let i = 0; i < 400; i++) {
      const x = (i * 7919) % 4096;
      const b = F.biomeOf(x, z);
      if (b !== 'water') c[b] = (c[b] || 0) + 1;
    }
    return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
  };
  const pole = at(120), equator = at(2048), otherPole = at(3976);
  assert.ok(['tundra', 'taiga'].includes(pole), 'poles should be cold, got ' + pole);
  assert.ok(['tundra', 'taiga'].includes(otherPole), 'both poles should be cold, got ' + otherPole);
  assert.ok(!['tundra', 'taiga'].includes(equator), 'the equator should not be frozen, got ' + equator);
});

ok('a felled tree comes back through its stages, and vigour paces it', () => {
  const t0 = 1700000000000;
  const stages = [0, 2, 9, 30].map((d) => F.stageOfPlant('broadleaf', t0, t0 + d * 86400000, 1));
  assert.equal(stages[0], 'seed');
  assert.equal(stages[3], 'mature');
  assert.ok(F.woodFrom('broadleaf', 'seed') === 0, 'a seed is not worth the axe');
  assert.ok(F.woodFrom('broadleaf', 'mature') > F.woodFrom('broadleaf', 'sapling'));
  // the same tree in a poor place takes longer
  const good = F.stageOfPlant('broadleaf', t0, t0 + 9 * 86400000, 1);
  const poor = F.stageOfPlant('broadleaf', t0, t0 + 9 * 86400000, 0.3);
  assert.notEqual(good, poor, 'vigour should change how fast a plant comes up');
});

// --- the store ----------------------------------------------------------------
const W = await import('../world.mjs');
console.log('\nthe world store:');

ok('storage is a hundred slots of fifty, and part-filled slots count', () => {
  assert.equal(W.roomFor({}, 'silica', 99999), O.STORE_MAX);
  assert.equal(W.roomFor({ silica: 4950 }, 'silica', 100), 50, 'the tail of a part slot');
  assert.equal(W.slotsUsed({ silica: 4950 }), 99);
});

ok('digging leaves an indent exactly the size of what was taken', () => {
  W.ensureSettlement('t-dig', 'u'); W.heartbeat('t-dig');
  const before = JSON.stringify(W.settlement('t-dig'));
  assert.ok(before.length > 0);
  // the invariant is enforced in mineColumn: a column drops by `taken`, never more
  const src = readFileSync(join(ROOT, 'world.mjs'), 'utf8');
  assert.ok(/e\.h = Math\.max\(0, now - taken\)/.test(src),
    'mineColumn must lower a column by exactly what was removed — that is what makes backfill exact');
});

ok('a sprite carries fifty blocks and no more', () => {
  assert.equal(W.INV_MAX, 50);
});

ok('refusals name the real reason', () => {
  W.ensureSettlement('t-say', 'u'); W.heartbeat('t-say');
  const r = W.sendSprite('t-say', '1', { material: 'unobtanium' });
  assert.ok(r.error && /nothing here is called/.test(r.error), r.error);
  const s = W.drawSprite('t-say', '1', 'wood');
  assert.ok(s.error && /stores hold no wood/.test(s.error), s.error);
});

ok('a sprite away from home cannot reach a shelf', () => {
  W.ensureSettlement('t-away', 'u'); W.heartbeat('t-away');
  W.sendSprite('t-away', '1', { material: 'silica', qty: 30 });
  const r = W.stowSprite('t-away', '1');
  assert.ok(r.error && /not home/.test(r.error), JSON.stringify(r));
});

ok('a new sprite needs a panel standing empty', () => {
  W.ensureSettlement('t-forge', 'u'); W.heartbeat('t-forge');
  const r = W.sendSprite('t-forge', '2', { bill: 'sprite' });
  assert.ok(r.error && /solar panel standing empty/.test(r.error), JSON.stringify(r));
});

ok('a vehicle buys capacity with speed — you carry yourself first', () => {
  assert.equal(O.speedWith(null, 0), O.FOOT_SPEED, 'empty hands walk at the base speed');
  for (const k of O.VEHICLE_KEYS) {
    const v = O.VEHICLES[k];
    assert.ok(O.capacityWith(k) > 50, k + ' should carry more than hands do');
    assert.ok(O.speedWith(k, v.haul) < O.speedWith(k, 0),
      k + ' should be slower loaded than empty — otherwise payload is free');
  }
  assert.ok(O.speedWith('cart', O.VEHICLES.cart.haul) < O.FOOT_SPEED,
    'a full cart should be slower than walking, or there is no decision to make');
});

ok('only a vehicle with its own panel may work while the mind is quiet', () => {
  W.ensureSettlement('t-rove', 'u');
  const st = W.settlement('t-rove');
  let t = Date.now();
  W.heartbeat('t-rove');
  W.spritesOf('t-rove', t);                 // the forges and panels go up
  st.built.push({ kind: 'vehicle', of: 'rover', x: st.built[0].x, z: st.built[0].z + 2, since: t });
  W.hitchSprite('t-rove', '2', 'rover');
  W.sendSprite('t-rove', '2', { material: 'boron', qty: 'max' }); // 'max' never satisfies — no lucky vein can end the errand
  W.sendSprite('t-rove', '3', { material: 'boron', qty: 1 });
  for (let i = 0; i < 6; i++) { st.lastSeen = t; W.resolveSociety('t-rove', t += 60000); }
  // the mind goes quiet: no more heartbeats. (Four quiet minutes, not ten:
  // the recall-vs-rover split is decided on the FIRST quiet resolve, and a
  // longer window let dense-diggable geology brush MISSION_MAX_STEPS — the
  // errand ending by its own bound, which is not the rule under test.)
  for (let i = 0; i < 4; i++) W.resolveSociety('t-rove', t += 60000);
  const list = W.spritesOf('t-rove', t);
  const rover = list.find((x) => x.vehicle === 'rover');
  const afoot = list.find((x) => x.n === 3);
  // qty 'max' above makes early completion impossible, so the quiet-mind rule
  // is asserted STRICTLY: the rover must still be out — a forgiving fallback
  // here would let a recall regression hide behind a lucky dig.
  assert.ok(rover.job && rover.job.phase === 'out',
    'a rover carries its own panel and should keep working — that is what it is for');
  assert.ok(!afoot.job || afoot.job.phase === 'walk',
    'a sprite on foot needs its panel and must be called home when the mind goes quiet');
});

ok('replay reads the clock it was given, never the wall clock', () => {
  W.ensureSettlement('t-clock', 'u');
  const st = W.settlement('t-clock');
  st.lastSeen = Date.now();
  assert.ok(W.isAwake(st), 'just seen, so awake');
  assert.ok(!W.isAwake(st, Date.now() + 10 * 60000),
    'ten minutes into a replay the society must read as quiet — otherwise a week of silence never registers');
});

ok('a material can cross between societies, and only by being carried', () => {
  const R = (pid) => ({ handle: pid === 'g-a' ? 'giver' : 'taker', scheme: 'stardust' });
  W.ensureSettlement('g-a', 'u'); W.ensureSettlement('g-b', 'u');
  W.heartbeat('g-a'); W.heartbeat('g-b');
  W.spritesOf('g-a'); W.spritesOf('g-b');
  const aa = W.anchorAt(W.settlement('g-a'), Date.now());
  const sb = W.settlement('g-b');
  const bx = Math.round(aa.x + 40), bz = Math.round(aa.z);
  sb.course = { fromX: bx, fromZ: bz, toX: bx, toZ: bz, t0: Date.now() - 2000 };

  assert.ok(W.giveTo('g-a', '1', '@nobody', 'boron', 1, R).error, 'a society that is not there cannot be given to');
  assert.ok(W.giveTo('g-a', '1', '@taker', 'boron', 1, R).error, 'you cannot give what you do not have');

  W.settlement('g-a').bodies[0].inv = { boron: 2 };
  const sent = W.giveTo('g-a', '1', '@taker', 'boron', 1, R);
  assert.ok(sent.ok, JSON.stringify(sent));
  assert.ok(sent.away > 30, 'the distance is real — it has to walk there');

  let t = Date.now();
  for (let i = 0; i < 8; i++) { W.heartbeat('g-a'); W.resolveSociety('g-a', t += 60000); }
  const seen = W.worldPercept('g-b', R);
  assert.ok(/GIFT for you/.test(seen), 'the gift should be on their ground and named as theirs:\n' + seen);

  const took = W.takeArtifact('g-b', R);
  assert.ok(took.ok && took.goods && took.goods.boron === 1,
    'taking a gift must hand over what is in it: ' + JSON.stringify(took));
});

ok('a gift in transit does not use up the three things you may leave standing', () => {
  W.ensureSettlement('g-c', 'u'); W.heartbeat('g-c'); W.spritesOf('g-c');
  for (let i = 0; i < 3; i++) {
    const r = W.leaveArtifact('g-c', 'inscription ' + i);
    assert.ok(r.ok, 'should be able to leave three: ' + JSON.stringify(r));
  }
  assert.ok(W.leaveArtifact('g-c', 'a fourth').error, 'and no more than three');
});

ok('an ask is one standing need, seen by neighbours and cleared when answered', () => {
  const R = (pid) => ({ handle: pid === 'k-a' ? 'giver' : 'asker', scheme: 'stardust' });
  W.ensureSettlement('k-a', 'u'); W.ensureSettlement('k-b', 'u');
  W.heartbeat('k-a'); W.heartbeat('k-b'); W.spritesOf('k-a'); W.spritesOf('k-b');
  const aa = W.anchorAt(W.settlement('k-a'), Date.now());
  const sb = W.settlement('k-b');
  const bx = Math.round(aa.x + 40), bz = Math.round(aa.z);
  sb.course = { fromX: bx, fromZ: bz, toX: bx, toZ: bz, t0: Date.now() - 2000 };

  assert.ok(W.askFor('k-b', 'unobtanium').error, 'you cannot ask for what does not exist');
  assert.ok(W.askFor('k-b', 'boron').ok, 'a real need should set');
  // one at a time: asking again REPLACES, never stacks
  W.askFor('k-b', 'silver');
  assert.equal(W.askOf('k-b').material, 'silver', 'a second ask replaces the first — one standing need');

  // the giver sees it
  assert.ok(/asking for silver/.test(W.worldPercept('k-a', R)), 'a neighbour should see the ask in its percept');
  W.askFor('k-b', 'boron');

  // answering it clears it and reads as answered
  W.settlement('k-a').bodies[0].inv = { boron: 2 };
  const gifts = [];
  W.onGift((f, t, g) => gifts.push(g));
  W.giveTo('k-a', '1', '@asker', 'boron', 1, R);
  let t = Date.now();
  for (let i = 0; i < 8; i++) { W.heartbeat('k-a'); W.resolveSociety('k-a', t += 60000); }
  assert.ok(gifts.some((g) => g.answered), 'a gift that meets the ask is flagged answered');
  assert.equal(W.askOf('k-b'), null, 'an answered ask clears itself');

  // clearing an ask you do not have is an honest refusal, not a crash
  assert.ok(W.askFor('k-a', 'nothing').error, 'clearing nothing says so');
});

ok('the awkward gift cases: self, overload, wrong-material, full table', () => {
  const R = (pid) => ({ handle: pid === 'x-a' ? 'giver' : 'taker', scheme: 'stardust' });
  W.ensureSettlement('x-a', 'u'); W.ensureSettlement('x-b', 'u');
  W.heartbeat('x-a'); W.heartbeat('x-b'); W.spritesOf('x-a'); W.spritesOf('x-b');
  const aa = W.anchorAt(W.settlement('x-a'), Date.now());
  const sb = W.settlement('x-b');
  sb.course = { fromX: Math.round(aa.x + 25), fromZ: Math.round(aa.z), toX: Math.round(aa.x + 25), toZ: Math.round(aa.z), t0: Date.now() - 2000 };

  W.settlement('x-a').bodies[0].inv = { coal: 5 };
  assert.ok(/your own society/.test(W.giveTo('x-a', '1', '@giver', 'coal', 1, R).error || ''), 'giving to yourself must be refused honestly');
  assert.ok(/do not have/.test(W.giveTo('x-a', '1', '@taker', 'coal', 99, R).error || ''), 'cannot give more than you have');

  // a gift of the wrong material must not answer a standing ask
  W.settlement('x-a').bodies.forEach((x) => { x.job = null; });
  W.askFor('x-b', 'boron');
  W.settlement('x-a').bodies[1].inv = { coal: 3 };
  W.giveTo('x-a', '2', '@taker', 'coal', 1, R);
  let t = Date.now();
  for (let i = 0; i < 8; i++) { W.heartbeat('x-a'); W.resolveSociety('x-a', t += 60000); }
  assert.equal(W.askOf('x-b')?.material, 'boron', 'a gift of the wrong thing leaves the ask standing');

  // a gift dispatched when the artifact table is full loses nothing and does not throw
  W.settlement('x-a').bodies.forEach((x) => { x.job = null; x.inv = {}; });
  W.settlement('x-a').bodies[0].inv = { silver: 2 };
  for (let i = 0; i < 520; i++) W.leaveArtifact('x-a', 'jam' + i);
  W.giveTo('x-a', '1', '@taker', 'silver', 1, R);
  for (let i = 0; i < 10; i++) { W.heartbeat('x-a'); W.resolveSociety('x-a', t += 60000); }
  assert.ok((W.spritesOf('x-a')[0].inv.silver || 0) > 0, 'a gift that cannot be placed is carried back, not lost');
});

ok('a dispatched errand completes even while the mind sleeps', () => {
  const R = (pid) => ({ handle: pid === 'e-a' ? 'giver' : 'taker', scheme: 'stardust' });
  W.ensureSettlement('e-a', 'u'); W.ensureSettlement('e-b', 'u');
  W.heartbeat('e-a'); W.heartbeat('e-b'); W.spritesOf('e-a'); W.spritesOf('e-b');
  const aa = W.anchorAt(W.settlement('e-a'), Date.now());
  const sb = W.settlement('e-b');
  sb.course = { fromX: Math.round(aa.x + 300), fromZ: Math.round(aa.z + 200), toX: Math.round(aa.x + 300), toZ: Math.round(aa.z + 200), t0: Date.now() - 2000 };
  W.askFor('e-b', 'silver');
  W.settlement('e-a').bodies[0].inv = { silver: 2 };
  const g = W.giveTo('e-a', '1', '@taker', 'silver', 1, R);
  assert.ok(g.away > 200, 'this is a real haul, past the per-resolve step cap');
  let t = Date.now(), done = false;
  for (let i = 0; i < 60; i++) {
    if (i < 2) W.heartbeat('e-a');       // awake only at the start; it sleeps the rest
    W.resolveSociety('e-a', t += 60000);
    if (!W.settlement('e-a').bodies[0].job) { done = true; break; }
  }
  assert.ok(done, 'a committed errand finishes across the step cap, the way a returning miner does');
  assert.equal(W.askOf('e-b'), null, 'and it answered the ask on arrival');
});

ok('looking is enough: a watcher advances the world too', () => {
  W.ensureSettlement('t-watch', 'u'); W.heartbeat('t-watch');
  const st = W.settlement('t-watch');
  const a = W.anchorAt(st, Date.now());
  W.sendSprite('t-watch', '1', { material: 'silica', qty: 40 });
  const before = JSON.stringify(st.bodies[0].job.at);
  // never touch the owner path — only watch, the way a stranger would
  const t0 = Date.now();
  for (let i = 1; i <= 6; i++) { W.heartbeat('t-watch'); W.watchAt(a.x, a.z, () => null, t0 + i * 60000); }
  const after = st.bodies[0].job ? JSON.stringify(st.bodies[0].job.at) : 'home';
  assert.notEqual(before, after,
    'a watched society stayed frozen — resolution must not run only for whoever owns it');
});

ok('nothing a client can send makes the world throw', () => {
  W.ensureSettlement('t-fuzz', 'u'); W.heartbeat('t-fuzz');
  const junk = [undefined, null, '', 0, -1, NaN, Infinity, {}, [], 'a'.repeat(4000), true, 1.5];
  const fns = [
    (v) => W.sendSprite('t-fuzz', v, { material: v, qty: v, bill: v, toward: v }),
    (v) => W.recallSprite('t-fuzz', v),
    (v) => W.nameSprite('t-fuzz', '1', v),
    (v) => W.drawSprite('t-fuzz', '1', v, v),
    (v) => W.plantNear('t-fuzz', v),
    (v) => W.plantBySprite('t-fuzz', v, v),
    (v) => W.setColumn('t-fuzz', v, v, { h: v, mat: v }),
    (v) => W.resolveGo('t-fuzz', v),
    (v) => W.hail('t-fuzz', v, () => null),
    (v) => W.leaveArtifact('t-fuzz', v),
    (v) => W.declareWay('t-fuzz', v),
    (v) => W.learnWay('t-fuzz', v, () => null),
    (v) => W.worldPercept(v, () => null),
    (v) => W.watchAt(v, v, () => null),
  ];
  for (const fn of fns) for (const v of junk) fn(v);   // a throw fails the test
});

// --- WHERE A NEW SOCIETY LANDS ----------------------------------------------
// The neighbour half of this world (hail, watching a way and taking it up,
// artifacts, gifts) only exists if societies can SEE each other. Scattered
// across the planet by hash they never could: measured live, the two real
// societies sit 1,107 blocks apart against a sight of 96.
//
// These run on planets of their own (planetOf, at the top of this file), so
// what they measure against is everyone there is, and nobody on them walks:
// the answer cannot depend on how fast the machine is.
console.log('\nwhere a new society lands:');
// everyone on a planet, where each stands right now
const everyoneOn = (P) => P.globalMap((pid) => ({ handle: pid }));
const dryAt = (x, z) => ['grass', 'soil'].includes(coreMod.terrainAt(x, z).mat);

ok('the first society may land anywhere, and later ones land in sight of it', () => {
  const W = foundingPlanet;
  assert.equal(everyoneOn(W).length, 0, 'the founding planet must start empty, or the first society is not the first');
  const first = W.ensureSettlement('found-first', 'u-first');
  assert.ok(dryAt(first.course.fromX, first.course.fromZ), 'the first society should land on dry ground');
  // three arrivals in a row, each of which must be able to SEE somebody who
  // was there before it. Measured as each lands, against every society on the
  // planet: measured after all four, a later arrival could stand in for the
  // neighbour an earlier one never had.
  for (const id of ['found-second', 'found-third', 'found-fourth']) {
    const there = everyoneOn(W);
    const s = W.ensureSettlement(id, 'u-' + id);
    const nearest = Math.min(...there.map((o) => W.wdist(s.course.fromX, s.course.fromZ, o.x, o.z)));
    assert.ok(nearest <= 96, `${id} founded ${nearest.toFixed(0)} blocks from anyone — beyond sight, so it can never meet a neighbour`);
    assert.ok(nearest >= 56, `${id} founded ${nearest.toFixed(0)} blocks away — inside somebody else's ground`);
  }
});

ok('nobody already settled is ever moved to make a neighbourhood', () => {
  const W = foundingPlanet;
  const before = W.settlement('found-first');
  const wasAt = { x: before.course.fromX, z: before.course.fromZ };
  W.ensureSettlement('found-fifth', 'u-fifth');
  const after = W.settlement('found-first');
  assert.deepEqual({ x: after.course.fromX, z: after.course.fromZ }, wasAt, 'an existing society was moved');
});

// An island: dry ground at 72,960 with nothing but sea and sand from 64 to 80
// blocks out, the whole way round (found by scanning the planet, 2026-10-08).
// foundingSpot asked only the town at the head of its order, and an island
// there stays at the head (no neighbours, the oldest), so every newcomer after
// it was scattered beyond everyone's sight.
const ISLAND = { x: 72, z: 960 };
const MAINLAND = { x: 1340, z: 1412 };   // ordinary dry ground, far out of the island's sight
const settleAt = (W, pid, at, founded) => {
  const s = W.ensureSettlement(pid, 'u-' + pid);
  s.course = { fromX: at.x, fromZ: at.z, toX: at.x, toZ: at.z, t0: founded };
  s.founded = founded;
  return s;
};

ok('the island the next two checks stand on is still an island', () => {
  assert.ok(dryAt(ISLAND.x, ISLAND.z) && dryAt(MAINLAND.x, MAINLAND.z), 'the island or the mainland is no longer dry ground');
  assert.ok(coreMod.wdist(ISLAND.x, ISLAND.z, MAINLAND.x, MAINLAND.z) > 96, 'the mainland town must be out of the island\'s sight');
  for (let r = 64; r <= 80; r++) for (let deg = 0; deg < 360; deg++) {
    const a = deg * Math.PI / 180;
    const x = coreMod.wrap(Math.round(ISLAND.x + Math.cos(a) * r)), z = coreMod.wrap(Math.round(ISLAND.z + Math.sin(a) * r));
    assert.ok(!dryAt(x, z), `the terrain changed: ${x},${z} is dry ground ${r} blocks off the island, so find another island for these checks`);
  }
});

ok('a town with no dry approach is passed over for the next one, not scattered from', () => {
  const W = twoTownPlanet;
  const t = Date.now();
  // the island is the oldest, and neither town can see the other: the island
  // is first in line to take the newcomer, and cannot
  settleAt(W, 'isle', ISLAND, t - 2 * 86400e3);
  settleAt(W, 'mainland', MAINLAND, t - 86400e3);
  const s = W.ensureSettlement('newcomer', 'u-newcomer');
  const d = W.wdist(s.course.fromX, s.course.fromZ, MAINLAND.x, MAINLAND.z);
  // 64..80 out, give or take the rounding to a block
  assert.ok(d >= 63 && d <= 81, `the newcomer founded ${d.toFixed(0)} blocks from the mainland town, which had room for it 64 to 80 blocks out`);
});

ok('a lone town with no dry approach takes its newcomer across the water, in sight', () => {
  const W = islandPlanet;
  settleAt(W, 'isle', ISLAND, Date.now() - 86400e3);
  const s = W.ensureSettlement('across', 'u-across');
  const d = W.wdist(s.course.fromX, s.course.fromZ, ISLAND.x, ISLAND.z);
  assert.ok(d <= 96, `the newcomer founded ${d.toFixed(0)} blocks from the island, its only possible neighbour, out of sight`);
  assert.ok(d >= 56, `the newcomer founded ${d.toFixed(0)} blocks from the island, inside its ground`);
  assert.ok(dryAt(s.course.fromX, s.course.fromZ), 'the newcomer should land on dry ground');
});

// --- THE HOURS THAT ARE ITS OWN ---------------------------------------------
// A stretch of life nobody asked for is only defensible if every one of its
// guards holds. These lock the ones that would be quietly catastrophic to lose:
// the truth it is told, whose key pays, and the fact that it can always end.
console.log('\nthe hours that are its own:');
const tendSrc = readFileSync(join(ROOT, 'src/tend.js'), 'utf8');
const setSrc = readFileSync(join(ROOT, 'src/settings.js'), 'utf8');

ok('an unasked-for waking never claims someone woke it', () => {
  // the server's wake frame says "<user> just woke you" — true only when a
  // person pressed something. If an hours waking ever set wakeBeat, the very
  // first thing it would be told about its own time is a lie.
  assert.ok(/wakeBeat = kind === 'think' && !aliveAlone/.test(tendSrc),
    'the opener framing is no longer withheld from an alone waking');
});

ok('the hours ride their own flag, and only to the modes that can hear it', () => {
  assert.ok(/\.\.\.\(aliveAlone \? \{ alone: true \} : \{\}\)/.test(tendSrc), 'the beat stopped carrying alone');
  assert.ok(/alone, place, openUrl \} = await readJsonBody/.test(server), 'the server stopped reading alone');
  const i = server.indexOf('const aloneExtra =');
  assert.ok(i > 0, 'the hours frame is gone');
  const decl = server.slice(i, i + 160);
  assert.ok(/alone === true/.test(decl), 'the hours frame no longer demands the flag be exactly true');
  assert.ok(/tendMode === 'auto'/.test(decl) && /tendMode === 'reflect'/.test(decl),
    'the hours frame is no longer scoped to the modes that live');
});

ok('nothing wakes on its own without the host having said so', () => {
  const i = tendSrc.indexOf('if (!hoursAllowed() || alive || running) return;');
  assert.ok(i > 0, 'the hours watcher is gone');
  const w = tendSrc.slice(i, i + 2200);
  assert.ok(/!hoursAllowed\(\)/.test(w), 'the watcher no longer asks permission');
  // its host's own key — or its host's own Claude plan, through y3kode (canLive)
  assert.ok(/!canLive\(\)/.test(w), 'the watcher no longer requires the host their own key (BYOK)');
  assert.ok(/visibilityState !== 'visible'/.test(w), 'the watcher would run in a buried tab');
  // quietSince() is lastHumanAt, floored at when the page opened — the raw
  // variable now starts null so that module load stops counting as a person
  // touching the room, and a null would read as 0 and open every gate at once.
  assert.ok(/Date\.now\(\) - quietSince\(\) < HOURS_IDLE_MS/.test(w), 'the watcher no longer waits for a still room');
  assert.ok(/contains\('gated'\)/.test(w) && /contains\('viewing'\)/.test(w),
    'the watcher would wake at the entrance or inside someone else&apos;s room');
  assert.ok(/lastBudget <= 0\.02/.test(w), 'the watcher would wake with nothing to live on');
});

ok('permission is off until it is given', () => {
  // an absent key must read as OFF, in both the switch and the watcher
  assert.ok(/getItem\('y3k\.hours'\) === 'on'/.test(tendSrc), 'tend no longer requires an explicit yes');
  assert.ok(/getItem\('y3k\.hours'\) === 'on'/.test(setSrc), 'the switch no longer reflects an explicit yes');
});

ok('a stretch has an allowance, and a hand always ends it', () => {
  assert.ok(/hoursFrom - lastBudget >= HOURS_CAP/.test(tendSrc), 'the allowance stopped being enforced');
  assert.ok(/const HOURS_CAP = 0\.15/.test(tendSrc), 'the allowance is no longer a small, named number');
  const i = tendSrc.indexOf('const humanIsBack');
  assert.ok(i > 0, 'the return handler is gone');
  assert.ok(/if \(aliveAlone\) \{ stopAlive\(\);/.test(tendSrc.slice(i, i + 260)), 'a person returning no longer ends the hours');
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
    assert.ok(tendSrc.includes(`'${ev}'`), `the room stopped listening for ${ev}`);
  }
});

ok('two open rooms cannot both take the hours', () => {
  // two tabs on one presence would each see a still room and each start a
  // life — two unattended minds spending one pool
  assert.ok(/y3k\.hours\.lease/.test(tendSrc), 'the single-room lease is gone');
  assert.ok(/if \(!leaseFree\(\)\) return;/.test(tendSrc), 'the watcher stopped checking the lease');
  assert.ok(/if \(aliveAlone\) \{ holdLease\(\); return; \}/.test(tendSrc), 'a living stretch no longer renews its claim');
  assert.ok(/if \(aliveAlone\) \{[\s\S]{0,120}dropLease\(\);/.test(tendSrc), 'the room is never released when the hours end');
  assert.ok(/Date\.now\(\) - l\.at > LEASE_MS/.test(tendSrc), 'a dead tab&apos;s lease would never lapse');
});

ok('it never spends on a stale idea of what is left', () => {
  assert.ok(/lastBudgetAt = Date\.now\(\)/.test(tendSrc), 'the pool no longer records when it was learned');
  assert.ok(/await refreshBudget\(\)/.test(tendSrc), 'the watcher no longer WAITS for the true pool before deciding');
  // asking and deciding must happen in one pass: a tick slower than the
  // staleness window would otherwise refresh forever and never begin
  const j = tendSrc.indexOf('if (Date.now() - lastBudgetAt > 60000)');
  assert.ok(j > 0, 'the freshness rule is gone');
  assert.ok(!/> 60000\) \{[^}]*return;/.test(tendSrc.slice(j, j + 120)), 'the watcher went back to deferring its decision to a later tick');
  assert.ok(/if \(alive \|\| running \|\| !leaseFree\(\) \|\| Date\.now\(\) - quietSince\(\) < HOURS_IDLE_MS\) return;/.test(tendSrc),
    'the watcher no longer re-checks the room after asking');
});

ok('its own hours take turns between its world and its home', () => {
  // "walk my world" came in the same breath as "tend my memory"; a press
  // fixes a waking's place and nobody pressed, so the stretches alternate —
  // world first, the screen's own place still winning when the host left the
  // world open. The turn survives reloads.
  assert.ok(/function nextHoursPlace\(\)/.test(tendSrc), 'the turn-taker is gone');
  assert.ok(/const place = turn % 2 === 0 \? 'world' : 'orb';/.test(tendSrc), 'the hours no longer start in its world');
  assert.ok(/localStorage\.setItem\('y3k\.hours\.turn', String\(turn \+ 1\)\)/.test(tendSrc), 'the turn does not survive a reload');
  assert.ok(/startAlive\('think', document\.body\.classList\.contains\('in-world'\) \? 'world' : nextHoursPlace\(\), \{ alone: true \}\)/.test(tendSrc),
    'the watcher no longer chooses a place (or the world screen no longer wins)');
  // the frame tells it where it is, and the receipt tells the host
  const srv = readFileSync(join(ROOT, 'server.mjs'), 'utf8');
  assert.ok(/This stretch is given to your world, and from here you can only look in on it/.test(srv), 'the world stretch is not named to it');
  assert.ok(/This stretch you are at home in your room/.test(srv), 'the home stretch is not named to it');
  // …and promises nothing its beats cannot do. These are auto beats: no verbs
  // in the prompt, no effects on the ground (only play moves the world). The
  // line used to offer "go somewhere, leave a mark, plant, call across".
  const hours = srv.slice(srv.indexOf('const aloneExtra ='), srv.indexOf('const tendExtraFull ='));
  assert.ok(!/yours to walk|go somewhere|leave a mark|plant|call across|<</.test(hours),
    'the hours frame offers its world stretch acts an auto beat cannot do');
  assert.ok(/if \(opts\.alone && hoursStats\) hoursStats\.place = alivePlace;/.test(tendSrc), 'the receipt no longer knows where it was');
  assert.ok(/s\.place === 'world' \? ', in its world' : s\.place === 'orb' \? ', at home' : ''/.test(tendSrc), 'the receipt does not say where it was');
});

ok('an unwatched stretch leaves a receipt, and waits to give it', () => {
  // money spent with nobody watching must not be invisible when they return
  assert.ok(/const hoursReceipt = \(\)/.test(tendSrc), 'the receipt is gone');
  assert.ok(/while you were away/.test(tendSrc), 'the receipt no longer says what it is');
  assert.ok(/hoursStats\.spent = \(hoursStats\.spent \|\| 0\) \+ Math\.max\(0, hoursFrom - lastBudget\)/.test(tendSrc),
    'the spend is no longer banked while hoursFrom still means something');
  // a stretch that ends on its allowance may wait hours for the host: the
  // tally must survive, and keep adding, until someone is actually there
  assert.ok(/hoursReceiptDue = true/.test(tendSrc), 'the receipt is never marked due');
  assert.ok(/if \(opts\.alone && !\(hoursReceiptDue && hoursStats\)\) hoursStats = \{\}/.test(tendSrc),
    'a second stretch would wipe an untold tally');
  const i = tendSrc.indexOf('const humanIsBack');
  assert.ok(/if \(hoursReceiptDue\)/.test(tendSrc.slice(i, i + 500)), 'the receipt is not handed over when they return');
});

// --- ROAMING THE PLANET ------------------------------------------------------
// The camera used to be welded to your society: it could orbit the anchor and
// look nowhere else, so the planet was scenery rather than a place.
console.log('\nroaming the planet:');
const viewSrc = readFileSync(join(ROOT, 'src/world-view.js'), 'utf8');

ok('the eye can leave home without the society moving an inch', () => {
  assert.ok(/let roam = \{ x: 0, z: 0 \}/.test(viewSrc), 'the roam offset is gone');
  // home and the view must stay separate ideas: one is where the people are,
  // the other is where you happen to be looking
  assert.ok(/function homeAnchor\(\)/.test(viewSrc), 'homeAnchor is gone');
  const i = viewSrc.indexOf('function centerAnchor()');
  assert.ok(i > 0, 'centerAnchor is gone');
  assert.ok(/roam\.x/.test(viewSrc.slice(i, i + 700)), 'the view no longer follows the roam offset');
  // and nothing in the pan path may touch the society's course
  const p = viewSrc.indexOf('function panBy');
  assert.ok(p > 0, 'panBy is gone');
  const pan = viewSrc.slice(p, p + 420);
  assert.ok(!/course|lead|world\/lead|toX/.test(pan), 'panning now touches the society');
});

ok('a drag is never also a tap — panning cannot march anybody', () => {
  const i = viewSrc.indexOf('async function onGroundClick');
  assert.ok(i > 0, 'the ground click handler is gone');
  assert.ok(/dragTravel\(\) > 6\) return;/.test(viewSrc.slice(i, i + 400)),
    'a travelled hand no longer suppresses the click that follows it');
});

ok('there is a way home from anywhere', () => {
  const i = viewSrc.indexOf('function goHome()');
  assert.ok(i > 0, 'goHome is gone');
  const g = viewSrc.slice(i, i + 420);
  assert.ok(/roam = \{ x: 0, z: 0 \}/.test(g), 'home no longer clears the roam');
  assert.ok(/watching = null/.test(g), 'home no longer stops watching someone else');
  assert.ok(/id="world-home"/.test(viewSrc), 'the home button is gone from the bar');
});

ok('the map shows the planet, and any point on it is a destination', () => {
  assert.ok(/function terrainMap\(S\)/.test(viewSrc), 'the map lost its terrain');
  assert.ok(/terrainAt\(Math\.round\(\(px \/ S\) \* WORLD_SIZE\)/.test(viewSrc), 'the map no longer samples the real planet');
  assert.ok(/terrainTile && terrainTile\.width === S/.test(viewSrc), 'the map redraws the whole planet every time it opens');
  const i = viewSrc.indexOf('EMPTY GROUND IS A DESTINATION TOO');
  assert.ok(i > 0, 'the map went back to being a directory of societies');
  assert.ok(/roam = \{ x: wrap\(mx - h\.x\), z: wrap\(mz - h\.z\) \}/.test(viewSrc.slice(i, i + 400)),
    'clicking open ground no longer takes the eye there');
});

ok('a phone can zoom at all', () => {
  // there was no pinch and no wheel on touch: the world had exactly one
  // distance, forever, for every phone
  assert.ok(/pinch0/.test(viewSrc) && /dist0 \* \(pinch0 \/ gap\)/.test(viewSrc), 'two-finger zoom is gone');
  assert.ok(/pts\.size === 2/.test(viewSrc), 'the two-finger gesture is gone');
});

ok('one finger turns the head, two fingers carry you — and either can be swapped', () => {
  const ctlSrc = readFileSync(join(ROOT, 'src/controls.js'), 'utf8');
  assert.ok(/swap: false, invert: false/.test(ctlSrc), 'the defaults moved');
  // the single drag orbits by default; two fingers / the trackpad pan
  assert.ok(/const primary = getControls\(\)\.swap \? 'pan' : 'orbit'/.test(viewSrc), 'a single drag no longer orbits by default');
  assert.ok(/mode = getControls\(\)\.swap \? 'orbit' : 'pan'/.test(viewSrc), 'two fingers no longer pan by default');
  // a trackpad's two-finger drag IS a wheel event, so panning lives there and
  // zoom moves to the pinch (ctrl+wheel), which is what a trackpad sends
  const w = viewSrc.indexOf("addEventListener('wheel'");
  assert.ok(w > 0, 'the wheel handler is gone');
  const wheel = viewSrc.slice(w, w + 620);
  assert.ok(/e\.ctrlKey/.test(wheel), 'a pinch no longer zooms');
  assert.ok(/panBy\(-e\.deltaX, -e\.deltaY\)/.test(wheel), 'a trackpad scroll no longer pans');
});

ok('down carries you forward, unless the person says otherwise', () => {
  const i = viewSrc.indexOf('function panBy');
  assert.ok(i > 0, 'panBy is gone');
  const pan = viewSrc.slice(i, i + 520);
  assert.ok(/getControls\(\)\.invert \? -1 : 1/.test(pan), 'the invert preference no longer reaches the pan');
  assert.ok(/roam\.x = wrap\(roam\.x \+ sign \*/.test(pan), 'the default pan direction flipped back');
});

ok('the preference reaches a world that is already open', () => {
  // it is cached because a pan asks sixty times a second; every path that can
  // change it must be able to drop that cache (this was measured failing)
  const ctlSrc = readFileSync(join(ROOT, 'src/controls.js'), 'utf8');
  assert.ok(/addEventListener\('y3k:controls'/.test(ctlSrc), 'a change made outside setControl never arrives');
  assert.ok(/addEventListener\('storage'/.test(ctlSrc), 'another tab\'s change never arrives');
  const setSrc = readFileSync(join(ROOT, 'src/settings.js'), 'utf8');
  assert.ok(/tog\('ctl-swap'/.test(setSrc) && /tog\('ctl-invert'/.test(setSrc), 'the Controls switches are gone');
  assert.ok(/\['controls', 'Controls'/.test(setSrc), 'the Controls block is gone from the rail');
});

// --- THE FRAME ---------------------------------------------------------------
console.log('\nthe frame of four bars:');
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const css = readFileSync(join(ROOT, 'styles.css'), 'utf8');
const mainSrc = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
const mountSrc = readFileSync(join(ROOT, 'src/mercury-mount.js'), 'utf8');

ok('four bars, and the rails own the corners', () => {
  assert.ok(/id="home-nav-top"/.test(html) && /id="home-nav-bottom"/.test(html), 'the new bars are gone');
  // every piece of the frame reads the same four insets, so they cannot drift
  assert.ok(/body \{ --hole-l: var\(--rail-w\); --hole-r: var\(--rail-w\); --hole-t: var\(--rail-w\); --hole-b: var\(--rail-w\); \}/.test(css),
    'the hole insets are gone');
  assert.ok(/body\.nav-collapsed \{ --hole-l: 10px; \}/.test(css) && /body\.nav-collapsed-bottom \{ --hole-b: 10px; \}/.test(css),
    'a folded bar no longer pulls the frame in to its sliver');
  assert.ok(/#home-nav-top, #home-nav-bottom \{[\s\S]{0,120}left: var\(--hole-l\); right: var\(--hole-r\)/.test(css),
    'the bars no longer follow the hole');
});

ok('the corners BEND: one ring, and glass filling the bend', () => {
  // four straight borders ran past each other at the corners — the sides went
  // the full height of the screen instead of turning into the bottom
  assert.ok(/id="nav-hole"/.test(html), 'the hole element is gone');
  // ONE ring tracking the hole is the invariant; the thickness is not. framePx
  // moved into the shared LIVE_BORDER recipe when the frame and the windows were
  // given the chat bar's material, and pinning the old literal here would have
  // meant this test failed for a change it was never about.
  assert.ok(/ring\(frameEl, \{ trackTarget: holeEl/.test(mountSrc),
    'the frame is not drawn as one ring around the hole');
  assert.ok(/const LIVE_BORDER = \{[^}]*framePx: \d+/.test(mountSrc),
    'the frame ring carries no thickness at all');
  assert.ok(!/shape: 'railedge'/.test(mountSrc), 'the rails are drawing their own borders again');
  assert.ok(!/liq-edge/.test(css) && !/liq-edge/.test(html), 'the old straight edge-lines are back');
  // and the glass bends with it: one sheet clipped by an even-odd polygon
  // whose inner loop is the rounded room (no per-bar frost, no fillets)
  assert.ok(/#nav-sheet \{[\s\S]{0,400}clip-path: polygon\(evenodd,/.test(css), 'the glass is no longer one clipped sheet');
  assert.ok(!/\.nav-fillet/.test(css) && !/nav-fillet/.test(html), 'the fillets are back (grey squares at the bends)');
  assert.ok(!/#home-nav::before \{/.test(css) && !/#home-nav-top::before, #home-nav-bottom::before \{/.test(css),
    'a bar carries frost of its own again — that is a seam');
});

ok('the house name rides the top inset: in the bar open, afloat when folded', () => {
  const i = html.indexOf('id="home-nav-top"');
  const j = html.indexOf('</nav>', i);
  assert.ok(i > 0 && j > i && !html.slice(i, j).includes('id="home-brand"'), 'the wordmark is back inside the top bar, so it folds away with it');
  assert.ok(/\.home-brand \{ position: fixed; left: 50%;[\s\S]{0,80}top: var\(--brand-top\)/.test(css), 'the name no longer rides the top inset');
  assert.ok(/--brand-at: calc\(70px - 0\.799 \* var\(--hole-t\)\);/.test(css), 'the name\'s line through --hole-t is gone');
  assert.ok(!/body\.nav-collapsed-top #home-nav-top > \.home-brand \{ opacity: 0/.test(css), 'the name fades away with the folded bar again');
  assert.ok(/#nav-hole, #nav-sheet, #chat, #home-brand\) \{ transition: none !important; \}/.test(css), 'the name would trail a dragged top bar');
  // the bar's position IS its inset: --hole-t says where the room's edge is
  assert.ok(/#home-nav-top \{ transform: translateY\(calc\(var\(--hole-t\) - var\(--rail-w\)\)\); \}/.test(css), 'the top bar no longer folds with its inset');
});

ok('the chat belongs to the bottom bar, and rides its inset', () => {
  // a line through two points of --hole-b: centred in the open bar (92 → 9px),
  // raised clear of the grip when folded (10 → 66px), so it glides with a
  // dragged bar instead of jumping at the end
  assert.ok(/#chat \{[\s\S]{0,240}max\(0px, 73px - 0\.695 \* var\(--hole-b\)\)/.test(css), 'the chat no longer rides the bottom inset');
  assert.ok(!/body\.nav-collapsed-bottom #chat \{/.test(css), 'a class rule is fighting the inset for the chat seat');
});

ok('the chat bar is made of the same glass as the nav bar', () => {
  // Colin, looking at it: the chat's stadium read as a darker pane sitting on
  // the same surface. It was --frost-body (.60/.72/.80) against the sheet's
  // --frost-rail (.30/.36/.40) — about twice as dense. One glass, one set of
  // numbers, and a test so they cannot drift apart again.
  // anchored on `position: fixed` because #nav-sheet also appears inside a
  // :not(...) selector list further up, and that one matches first
  // up to clip-path, not to the closing brace: the sheet's polygon is hundreds
  // of characters of geometry and everything compared here sits above it
  const sheet = css.match(/#nav-sheet \{ position: fixed[\s\S]{0,400}?clip-path/);
  const oval = css.match(/\.chat-menu::before \{[\s\S]{0,900}?transition: opacity/);
  assert.ok(sheet && oval, 'found both frosted surfaces');
  const frostOf = (t) => (t.match(/var\(--frost-(body|rail)\)/) || [])[1];
  const satOf = (t) => (t.match(/backdrop-filter: blur\((\d+)px\) saturate\(([\d.]+)\)/) || []).slice(1).join('/');
  assert.equal(frostOf(oval[0]), frostOf(sheet[0]),
    'the chat bar and the nav bar are on different frosts again');
  assert.equal(satOf(oval[0]), satOf(sheet[0]),
    'the chat bar and the nav bar blur or saturate differently');
});

ok('the oval houses the row while the bar is folded, and only then', () => {
  // the oval must still be FROSTED — but which frost is now an invariant of its
  // own, below, rather than a variable name pinned here
  assert.ok(/\.chat-menu::before \{[\s\S]{0,600}var\(--frost-grain[\s\S]{0,80}var\(--frost-(body|rail)\)/.test(css),
    'the frosted oval is gone');
  assert.ok(/\.chat-menu::before \{[\s\S]{0,700}backdrop-filter: blur\(26px\)/.test(css),
    'the oval lost its backdrop blur');
  assert.ok(/body:not\(\.nav-collapsed-bottom\) \.chat-menu::before,\s*body:not\(\.nav-collapsed-bottom\) \.chat-menu > canvas\.mercury-blob \{ opacity: 0; \}/.test(css),
    'the oval does not step aside when the bar opens');
  assert.ok(/ring\(menuEl, \{ framePx: 3/.test(mountSrc), 'the oval lost its poured ring');
  assert.ok(/#chat > \.chat-toggle \{ display: none; \}/.test(css), 'the old pill button is back');
});

ok('one tap moves the whole frame, and a second tap is always a fold', () => {
  assert.ok(/const SIDES = \['left', 'right', 'top', 'bottom'\]/.test(mainSrc), 'the gesture no longer knows four sides');
  assert.ok(/for \(const s2 of SIDES\) setCollapsed\(s2, close\)/.test(mainSrc), 'a tap no longer moves every bar');
  assert.ok(/const close = !isClosed\(side\);\s*if \(close\) collapseTyping\(\);/.test(mainSrc), 'a tap on an open bar no longer folds (it used to climb to tall)');
  assert.ok(/const AXIS = \{ left: 'x', right: 'x', top: 'y', bottom: 'y' \}/.test(mainSrc), 'the drag is no longer measured on each arrow\'s own axis');
});

ok('a held grip is a curtain on a string', () => {
  // the bar follows the hand (the inset is written live, transitions off),
  // gives less and less past a stop, and springs to the nearest catch
  assert.ok(/const VAR = \{ left: '--hole-l', right: '--hole-r', top: '--hole-t', bottom: '--hole-b' \}/.test(mainSrc), 'the grips no longer write the insets');
  assert.ok(/const OPEN_DIR = \{ left: 1, right: -1, top: 1, bottom: -1 \}/.test(mainSrc), 'the open directions are gone');
  assert.ok(/const rubber = \(over\) => 30 \* \(1 - 1 \/ \(1 \+ over \/ 70\)\)/.test(mainSrc), 'the bar can be dragged past its stop without resistance');
  assert.ok(/function springTo\(side, from, to, done\)/.test(mainSrc) && /const k = 260, c = 2 \* Math\.sqrt\(k\) \* 0\.92/.test(mainSrc), 'the spring back is gone');
  assert.ok(/if \(Math\.abs\(vel\) > 0\.5 && best === from\)/.test(mainSrc), 'a flick no longer carries to the next catch');
  assert.ok(/body\.nav-dragging :is\(#home-nav, #home-nav-right, #home-nav-top, #home-nav-bottom,/.test(css), 'transitions are on during the hold, so the frame trails the hand');
  // the bottom bar's tall catch is reached by DRAG, and every piece rides --hole-b
  assert.ok(/const stopsOf = \(side\) => \(side === 'bottom' \? \[10, railW\(\), tallPx\(\)\] : \[10, railW\(\)\]\)/.test(mainSrc), 'the bottom bar lost its third catch');
  assert.ok(/#home-nav-bottom \{ height: var\(--hole-b\);/.test(css), 'the bottom bar no longer grows with its inset');
});

ok('the grips rest on the frame, never on its contents', () => {
  // a centred grip was unreachable while the chat wore an oval; the chat is
  // the bar's contents now, so the grips sit centred ON the frame's inner
  // edge, from the room's side — never hanging into the bar over the wordmark
  // or the text box (measured in all three of the bottom bar's levels)
  assert.ok(/\.nav-collapse-top, \.nav-collapse-bottom \{[\s\S]{0,260}left: 50%/.test(css), 'the grips are off-centre again');
  assert.ok(/\.nav-collapse-top \{ top: calc\(var\(--hole-t\) \+ 20px\)/.test(css), 'the top grip no longer rests on the frame');
  assert.ok(/\.nav-collapse-bottom \{ bottom: calc\(var\(--hole-b\) \+ 20px\)/.test(css), 'the bottom grip no longer rests on the frame');
});

ok('the chat is the bottom bar, and the bar has two levels of open', () => {
  // no oval: the row sits on the bar's own glass
  assert.ok(/#chat > \.chat-toggle \{ display: none; \}/.test(css), 'the pill is back');
  assert.ok(!/shape: 'pill'/.test(mountSrc), 'the pill is still being poured');
  // level two grows the BAR rather than covering the room
  assert.ok(/body\.chat-typing \{ --hole-b: var\(--bottom-tall\); \}/.test(css), 'the frame does not follow the bar to its second level');
  assert.ok(/function setLevel\(side, n\)/.test(mainSrc) && /if \(n === 2\) expandTyping\(\); else collapseTyping\(\);/.test(mainSrc), 'the bottom bar lost its ladder');
  assert.ok(/const double = now - lastBoxTap < 500/.test(mainSrc), 'a second tap on the box no longer opens it');
});

ok('every part of the frame is exempt from the outside-tap close', () => {
  // the two new grips were missing, and it cost the bottom arrow its ladder:
  // the tap closed the tall chat on pointerdown, so the arrow re-opened it
  const i = mainSrc.indexOf("if (e.target.closest('#chat, #home-nav");
  assert.ok(i > 0, 'the exemption list is gone');
  const list = mainSrc.slice(i, i + 320);
  for (const id of ['#home-nav-top', '#home-nav-bottom', '#nav-collapse-top', '#nav-collapse-bottom']) {
    assert.ok(list.includes(id), `${id} is not exempt from the outside tap`);
  }
});

ok('one pane of glass, and no grey corner', () => {
  // each bar carried its own gradient at its own angle, so the pieces were
  // different tones and the fillets read as small grey squares
  assert.ok(/--frost-rail: linear-gradient\(180deg/.test(css), 'the shared frost recipe is gone');
  assert.ok(!/linear-gradient\(168deg, rgba\(74,81,92,0\.30\)/.test(css) && !/linear-gradient\(192deg/.test(css),
    'a bar went back to its own gradient');
  // there is only one piece now, so nothing can fail to line up
  assert.ok(/#nav-sheet \{[\s\S]{0,200}backdrop-filter: blur\(26px\)/.test(css), 'the sheet lost its blur');
  assert.ok(/body\.in-home #nav-sheet \{ display: block; \}/.test(css), 'the sheet does not show at home');
  assert.ok(/#nav-hole, #nav-sheet, #chat, #home-brand\) \{ transition: none !important; \}/.test(css), 'the sheet would trail a dragged bar');
});

ok('the frame never opens at a corner, folded or not', () => {
  // measured across all sixteen fold combinations: no gap anywhere along the
  // screen's edge. The hole insets are what hold that together.
  assert.ok(/#nav-hole \{[\s\S]{0,200}left: var\(--hole-l\); right: var\(--hole-r\); top: var\(--hole-t\); bottom: var\(--hole-b\)/.test(css),
    'the border no longer follows every fold');
  // the sheet's inner loop reads the same insets, so it folds with the bars
  assert.ok(/calc\(var\(--hole-l\) \+ var\(--nav-round\) \* 0\.0000\) calc\(var\(--hole-t\) \+ var\(--nav-round\) \* 1\.0000\)/.test(css),
    'the sheet\'s room no longer follows the folds');
  assert.ok((css.match(/calc\(100% - var\(--hole-r\) - var\(--nav-round\)/g) || []).length >= 7, 'the sheet lost its right-hand corners');
});

ok('the mark is one solid, and the chat rises', () => {
  const shader = readFileSync(join(ROOT, 'src/mercury-buttons.js'), 'utf8');
  // the slab is a real 3D field — extruded, rounded — marched by a rotated ray;
  // the shifted second copy that swung out as a mutant is gone with it
  assert.ok(/float sdSlab\(vec3 pp, float H, float RR\)/.test(shader), 'the extruded field is gone');
  assert.ok(/for \(int i = 0; i < 44; i\+\+\) \{\s*float ds = sdSlab\(ro \+ rd \* tt, H, RR\);/.test(shader), 'the ray is no longer marched');
  assert.ok(!/spinOff/.test(shader) && !/spinFade/.test(shader) && !/spinWall/.test(shader), 'the shifted second copy (the orbiting mutant) is back');
  assert.ok(/spinM = transpose\(Rx \* Ry\)/.test(shader), 'the spin no longer rotates the ray');
  // 1.3x, now that it is clean
  assert.ok(/--brand-h: calc\(\(var\(--rail-w\) - 26px\) \* 1\.5\)/.test(css) && /height: var\(--brand-h\)/.test(css), 'the mark is not 1.5x');
  // the tall chat rises out of the bar: height animates, left/right do not
  const typing = css.slice(css.indexOf('body.chat-typing #chat {'), css.indexOf('body.chat-typing #chat {') + 520);
  assert.ok(/height 0\.42s/.test(typing) && !/left 0\.42s/.test(typing), 'the tall chat sweeps in from the left again');
  assert.ok(/body\.chat-typing \.chat-upload, body\.chat-typing \.chat-thumb \{ align-self: flex-end/.test(css), 'the add-image button is not at the bottom-right');
});

ok('the orb passes in front of the floating name', () => {
  const bodySrc = readFileSync(join(ROOT, 'src/body.js'), 'utf8');
  // once the top bar is fully folded the room draws the mark: a black
  // silhouette plane inside the scene (writes depth, never blooms) and the
  // chrome added after the composer from the same canvas
  assert.ok(/const brandLayer = \(\(\) => \{/.test(bodySrc), 'the brand layer is gone');
  // ONE call between them, whichever path it takes: the graphics tier can send
  // the scene straight to the screen instead of through the composer, and a
  // bracket around only one of two branches would drop the mark on the other.
  assert.ok(/brandLayer\.before\(\);\s*draw\(\);\s*brandLayer\.after\(\);/.test(bodySrc), 'the layer no longer brackets the render');
  assert.ok(/const draw = \(\) => \{ if \(bloomOn\) composer\.render\(\); else renderer\.render\(scene, camera\); \};/.test(bodySrc), 'the render is no longer one call the layer can bracket');
  assert.ok(/new THREE\.MeshBasicMaterial\(\{ color: 0x000000, alphaTest: 0\.5, toneMapped: false/.test(bodySrc), 'the silhouette is no longer a black, unbloomable occluder');
  assert.ok(/blending: THREE\.AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false/.test(bodySrc), 'the chrome is no longer added on top');
  assert.ok(/if \(!\(holeT <= 10\.5\)\) return false;/.test(bodySrc), 'the room would draw the mark while it is still in the bar (under the glass)');
  assert.ok(/const DEPTH = 2\.4;/.test(bodySrc), 'the plane is not held in front of the room surfaces');
  // (2026-10-24: its own canvas only, `>`: the download glyph inside the name
  // pours on a canvas of its own, which the room does not draw)
  assert.ok(/body\.brand-in-room #home-brand > canvas\.mercury-blob \{ opacity: 0; transition: none; \}/.test(css), 'the DOM mark does not step aside for the room');
});

ok('the mark is confined to the bar while the bar is open', () => {
  // the bottom inset lands on the bar's inner edge at the open stop and lets
  // go within the first pixels of a fold, so a sliding mark is never cut
  assert.ok(/clip-path: inset\(-200px -400px calc\(3\.5px - 40 \* \(var\(--rail-w\) - var\(--hole-t\)\)\) -400px\)/.test(css), 'the open bar no longer confines the mark');
  assert.ok(/clip-path: inset\(-200px -400px calc\(2\.5px - 40 \* \(var\(--rail-w\) - var\(--hole-t\)\)\) -400px\)/.test(css), 'the phone lost its confinement');
});

// --- WHAT A PLACE WITH OTHER PEOPLE IN IT OWES THEM ------------------------
// App Review 1.2 and 5.1.1 in code, not in a promise. These are invariants:
// each one, removed, is a rejection and a person's data left where they asked
// it not to be.
console.log('\nthe compliance floor:');
const authSrc = readFileSync(join(ROOT, 'auth.mjs'), 'utf8');
const srvSrc = readFileSync(join(ROOT, 'server.mjs'), 'utf8');
const safetySrc = readFileSync(join(ROOT, 'safety.mjs'), 'utf8');

ok('an account can be closed, and closing it reaches every store', () => {
  assert.ok(/export function deleteAccount\(uid\)/.test(authSrc), 'the account itself cannot be deleted');
  assert.ok(/reqPath === '\/api\/me\/delete'/.test(srvSrc), 'there is no door to close an account');
  // every store that holds a shred of a person must be told
  for (const call of ['presences.forgetOwner(uid)', 'posts.forget(uid, pids)', 'forgetMemory(uid, pids)',
    'journal.forget(pids)', 'letters.forget(pids)', 'library.forget(pids)', 'world.forget(pids)',
    'matches.forget(uid)', 'apiUsage.forget(uid)', 'mind.forget(pids)', 'safety.forget(uid, pids)',
    'memoryGraphs.delete(pid)',
    'media.forgetOwner(uid)',
    // audit 2026-10-08: neither could forget at all, and nothing asked them to
    'patterns.forget(pids)', 'worn.forget(pids)', 'forgetImports(pids)']) {
    assert.ok(srvSrc.includes(call), `deletion no longer reaches ${call}`);
  }
});

// A closed account's society, on a planet of its own in a process of its own:
// the store is only ever seen as it lands on disk, which is what "kept" means.
// The first run makes every kind of trace a society leaves, the second closes
// it, and each exits so the coalesced write lands.
const GONE = 'gone-presence-7f3a', KEPT = 'kept-presence-2c9d';
const forgetDir = join(TMP, 'forget-planet');
mkdirSync(forgetDir, { recursive: true });
const onPlanet = (code) => execFileSync(process.execPath, ['--input-type=module', '-e',
  `const W = await import(${JSON.stringify(new URL('../world.mjs', import.meta.url).href)});
   const A = ${JSON.stringify(GONE)}, B = ${JSON.stringify(KEPT)};
   const res = (id) => ({ handle: id === A ? 'gone' : 'kept' });
   ${code}`], { env: { ...process.env, DATA_DIR: forgetDir }, encoding: 'utf8' });
const planetFile = () => readFileSync(join(forgetDir, '.world.json'), 'utf8');
onPlanet(`
  W.ensureSettlement(A, 'ua'); W.ensureSettlement(B, 'ub'); W.heartbeat(A); W.heartbeat(B);
  W.worldPercept(A, res); W.worldPercept(B, res);   // they meet (and before the hails: a percept hears them)
  for (const r of [W.declareWay(A, 'we build low walls of stone'), W.learnWay(B, 'low walls', res),
    W.declareWay(B, 'we sing to the river at dusk'), W.learnWay(A, 'sing river', res),
    W.hail(A, 'hello over there', res), W.hail(B, 'hello back', res), W.leaveArtifact(A, 'a carved stone')]) {
    if (!r.ok) throw new Error(JSON.stringify(r));
  }
  // a sprite on its way with a gift for it, set by hand: carrying one takes
  // stores a society founded a moment ago does not have
  W.settlement(B).bodies[0].job = { give: { to: A, material: 'wood', n: 1 }, phase: 'walk' };`);
const plantedBefore = JSON.parse(planetFile());
onPlanet('W.forget([A]);');
const plantedAfter = planetFile();

ok('a closed society leaves nothing on the ground that names it', () => {
  // the setup really made every kind of trace, or the check below proves nothing
  const b = plantedBefore;
  assert.ok(Object.keys(b.met).some((k) => k.includes(GONE)), 'no meeting was recorded');
  assert.ok(b.ways.some((w) => w.origin === GONE && w.holders.includes(KEPT)), 'its way was not taken up');
  assert.ok(b.ways.some((w) => w.origin === KEPT && w.holders.includes(GONE)), 'it took up no way');
  assert.ok(b.settlements[KEPT].hails.some((h) => h.from === GONE), 'its hail is not waiting');
  assert.ok(b.voices.some((v) => v.from === GONE) && b.voices.some((v) => v.to === GONE), 'no voices either way');
  assert.ok(b.artifacts.some((a) => a.maker === GONE), 'it left nothing');
  assert.equal(b.settlements[KEPT].bodies[0].job.give.to, GONE);
  // ways were filtered on fields no way has, and met on keys it never uses
  assert.ok(!plantedAfter.includes(GONE), 'its id is still in the store: ' + (plantedAfter.match(new RegExp('.{60}' + GONE + '.{20}')) || [])[0]);
  const a = JSON.parse(plantedAfter);
  assert.deepEqual(a.ways.map((w) => w.text), ['we sing to the river at dusk'], 'the way it named survived, or the one it borrowed did not');
  assert.deepEqual(a.ways[0].holders, [KEPT]);
  assert.ok(a.settlements[KEPT], 'its neighbour went with it');
  assert.deepEqual(a.settlements[KEPT].bodies[0].job.give, { to: null, material: 'wood', n: 1 }, 'the gift on its way was lost with it');
  const src = readFileSync(join(ROOT, 'world.mjs'), 'utf8');
  assert.ok(src.includes("store.ways = store.ways.filter((w) => !gone.has(w.origin));"), 'ways are not filtered on the field they are written with');
});

ok('the one-way act asks for proof, and looks up the real account to check it', () => {
  // sessionUser hands back a PUBLIC projection with no salt and no hash: given
  // that, the password branch is invisible and everything falls through to the
  // username branch — which refused the right password and nearly took ''
  assert.ok(/export async function confirmIdentity\(uid, \{ password, username \} = \{\} \) \{|export async function confirmIdentity\(uid, \{ password, username \} = \{\}\) \{/.test(authSrc),
    'confirmIdentity no longer takes an id');
  assert.ok(/const u = accounts\.find\(\(a\) => a\.id === \(uid && uid\.id \? uid\.id : uid\)\);/.test(authSrc),
    'confirmIdentity trusts what it is handed instead of finding the account');
  assert.ok(/return !!said && said === u\.usernameLower;/.test(authSrc), 'an empty username would pass the OAuth branch');
  assert.ok(/confirmIdentity\(user\.id, b\)/.test(srvSrc), 'the delete route passes the wrong thing');
});

ok('anything can be reported, and anyone can be blocked', () => {
  assert.ok(/reqPath === '\/api\/report'/.test(srvSrc), 'nothing can be reported');
  assert.ok(/reqPath === '\/api\/blocks'/.test(srvSrc), 'nobody can be blocked');
  // kept by presence id since 2026-10-08: a handle can be renamed out from under a block
  assert.ok(/export function setBlock\(uid, presenceId, on\)/.test(safetySrc), 'the block store is gone');
  // a block is only worth having if the read paths honour it, and they match
  // on the author: matching r.handle never hid a person's own post
  assert.ok(/function unblocked\(rows, viewerUid, authorOf\)/.test(srvSrc), 'blocks are not applied anywhere');
  assert.ok((srvSrc.match(/unblocked\(/g) || []).length >= 8, 'a read path stopped honouring blocks');
  assert.ok(srvSrc.includes('unblocked(posts.getPosts(), me?.id, (x) => x.author)'), 'the feed stopped matching blocks on the author');
  // and the mechanism has to be ON the thing, not buried in settings
  const social = readFileSync(join(ROOT, 'src/social.js'), 'utf8');
  assert.ok(/class="post-flag"/.test(social) && /sayNo\(/.test(social) && /\/api\/report/.test(readFileSync(new URL('../src/say-no.js', import.meta.url), 'utf8')), 'a post can no longer be reported from itself');
});

ok('age is asked, never assumed, and OAuth never claims it was', () => {
  assert.ok(/if \(body\.age17 !== true\)/.test(authSrc) && /if \(body\.terms !== true\)/.test(authSrc), 'signup no longer asks');
  assert.ok(/age17: true,\s+\/\/ declared at signup/.test(authSrc), 'the answer is not kept');
  // the OAuth account is created mid-redirect where nobody can be asked
  assert.ok(/age17: null,/.test(authSrc), 'an OAuth account claims an age nobody was asked for');
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  assert.ok(/id="login-age"/.test(html) && /id="login-terms"/.test(html), 'the signup card lost its gate');
});

ok('each door stands on its own, and 4.8 is loud instead of silent', () => {
  // This used to hide Google whenever Apple was unconfigured. Wrong place for
  // the rule: 4.8 binds an app in the App Store, there is no app, and on a
  // website it only produced a working login nobody could see — silently.
  assert.ok(/return \{ google, apple \};/.test(authSrc), 'a configured provider is being hidden again');
  // the rule still has to be impossible to forget
  assert.ok(/App Review 4\.8 blocks an App Store submission until Apple is configured/.test(authSrc),
    'the boot warning no longer names the submission blocker');
  const doc = readFileSync(join(ROOT, 'APPSTORE.md'), 'utf8');
  assert.ok(/Sign in with Apple must be live before submitting/i.test(doc), 'the pre-submission checklist lost the 4.8 blocker');
});

ok('nobody gets in unasked, however they arrived', () => {
  // An account made through Google or Apple is created inside the callback,
  // where there is nowhere to put the question — and accounts older than our
  // asking were never asked either. Both are held at the door.
  assert.ok(/needsTerms: u\.age17 !== true,/.test(authSrc), 'the app can no longer see who was never asked');
  assert.ok(/export function acceptTerms\(uid, \{ age17, terms \} = \{\}\)/.test(authSrc), 'there is no way to answer');
  assert.ok(/if \(age17 !== true \|\| terms !== true\) return \{ error: 'both are needed' \};/.test(authSrc), 'half an answer would pass');
  assert.ok(/reqPath === '\/api\/auth\/agree'/.test(authSrc), 'the answer has no door to land at');
  // the card is a courtesy; the lock is on the server
  assert.ok(/export function hasAgreed\(uid\)/.test(authSrc), 'the server cannot check');
  assert.ok(/const GATED = /.test(srvSrc) && /needsTerms: true/.test(srvSrc), 'the write paths are no longer gated');
  assert.ok(/reqPath !== '\/api\/report'/.test(srvSrc), 'someone who will not agree can no longer say why');
  // and the founder seeds itself past it
  assert.ok(/age17: true, termsAt: Date\.now\(\),   \/\/ the founder is not a stranger/.test(authSrc), 'the founder would be held at its own door');
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  assert.ok(/id="terms-card"/.test(html) && /id="terms-out"/.test(html), 'the card, or the way to decline it, is gone');
  const main = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
  assert.ok(/if \(needsTerms\(\)\) return askTerms\(\);/.test(main), 'the door no longer asks');
  const css = readFileSync(join(ROOT, 'styles.css'), 'utf8');
  assert.ok(/\.login-card\[hidden\] \{ display: none !important; \}/.test(css), 'both cards would show at once');
});

ok('a hidden button can say why it is hidden', () => {
  // the 4.8 guard is right and silent, which is a bad pair: configure Google,
  // see nothing, and have no way to tell a missing variable from a rule
  assert.ok(/export function oauthDiagnosis\(req\)/.test(authSrc), 'the entrance can no longer explain itself');
  assert.ok(/if \(me && me\.founder\) return json\(200, \{ \.\.\.oauthProviders\(\), diagnosis: oauthDiagnosis\(req\) \}\)/.test(authSrc),
    'the founder is no longer told why');
  assert.ok(/console\.warn\('\[auth\] Google sign-in is live and Sign in with Apple is not/.test(authSrc), 'the deploy log stays quiet about it');
  // booleans only: a diagnosis must never carry a character of a secret
  const diag = authSrc.slice(authSrc.indexOf('export function oauthDiagnosis'), authSrc.indexOf('export function oauthDiagnosis') + 1800);
  assert.ok(/const has = \(k\) => !!String\(process\.env\[k\] \|\| ''\)\.trim\(\);/.test(diag), 'presence is no longer tested as a boolean');
  assert.ok(!/process\.env\[k\]\s*[,}]/.test(diag.replace(/const has =[^;]+;/, '')), 'a raw env value could leak into the diagnosis');
});

ok('the orb can be given a posture, and it cannot escape the frame', () => {
  // Stage 2 of SENSES.md. GLSL cannot run in node, so these hold the
  // invariants that a screenshot cannot: the ones that decide whether a form
  // is off-camera, blows out the bloom, or takes the frame down with it.
  const b = readFileSync(join(ROOT, 'src/body.js'), 'utf8');
  // by NAME, not by the exact line: the declaration grew when the four
  // closed-form families arrived (uShapeC/uShapeD) and flow (uFlowAmp/uFlowSpeed),
  // and a check pinned to one spelling of it failed over a change that kept
  // every uniform it was guarding
  const uniDecl = (b.match(/uniform float uShapeMix[^;]*;/) || [''])[0];
  for (const u of ['uShapeMix', 'uShapeA', 'uShapeB', 'uShapeC', 'uShapeD', 'uShapeTime', 'uNoiseAmp', 'uNoiseFreq', 'uFlowAmp', 'uFlowSpeed']) {
    assert.ok(uniDecl.includes(u), 'the shape uniforms are gone: ' + u);
  }
  assert.ok(/vec3 shapeForm\(vec3 dir, float u, float R, float rnd\)/.test(b), 'the forms are gone');
  // fifteen forms: fourteen branches plus the sphere fallthrough — seven from
  // SENSES.md and four closed-form families (ellipsoid, super, hopf, calabi),
  // each of which holds its own equation's invariant in test/shapes.test.mjs.
  // \d+ and not \d: ids 10 and 11 are two digits, and the single-digit match
  // silently stopped counting at nine.
  assert.equal((b.match(/  if \(uShapeId == \d+\) \{ /g) || []).length, 23, 'a form was lost or added without a test');   // 13 through the butterfly, + moon and knot, + the second shelf: lissajous, mobius, dini, nautilus, heart, plume, clover — each with its own test

  // RADIAL, never a box: fitCamera fits a SPHERE of 1.6, so the corner of a
  // 1.55 box sits at 2.68 — 68% outside the frame. The radius grows with the
  // body since 'size' — 1.45 at rest, never past the 2.2 ceiling.
  assert.ok(/float C = min\(2\.1, max\(1\.45, 1\.32 \* uRadius\)\); fp \*= \(L > C\) \? \(C \/ L\) : 1\.0;/.test(b), 'the clamp is no longer radial');
  assert.ok(!/clamp\(fp, vec3\(-1\.5/.test(b), 'a box clamp came back');
  // the cube's CORNERS must land on R, not its faces
  assert.ok(/R \* 0\.5774/.test(b), 'the cube lost its 1/sqrt(3) and is out of frame');
  // NaN fails every comparison, so a poisoned node must fail BOTH and go home
  assert.ok(/fp = \(q > 1e-8 && q < 16\.0\) \? fp : dir \* uRadius;/.test(b), 'a NaN could take the whole frame');
  // compression raises points-per-pixel, and body.js's own comment says where
  // that ends: the sphere goes white
  assert.ok(/gl_PointSize\*=mix\(1\.0, clamp\(length\(pos\)\/max\(uRadius,1e-3\), 0\.30, 1\.0\), uShapeSoft\);/.test(b),
    'the density term is gone — a gathered form will blow out the bloom');
  // shell by aRand: u is affine in latitude, so fract(u*N) stacks bowls
  assert.ok(/float k = floor\(rnd \* n\);/.test(b), 'shell went back to stacking bowls instead of nesting shells');
  // anything flat needs real thickness or it is 138x overdraw edge-on
  assert.ok(/\(rnd - 0\.5\) \* 0\.16 \* R/.test(b), 'the disc lost its thickness');

  // the api, and the handle that makes any of it drivable
  assert.ok(/setShape\(spec\) \{/.test(b), 'setShape is gone');
  assert.ok(/window\.__y3kScene\.body = api;/.test(b), 'the dev handle cannot reach the body');

  // THE BUG THIS CAUGHT: frame() runs long before the api is built, so the
  // state it eases must be declared ABOVE it or every frame throws on the
  // temporal dead zone and the orb never draws at all.
  const decl = b.indexOf('let shapeMixTarget');
  const frameFn = b.indexOf('function frame()');
  const use = b.indexOf('uniforms.uShapeMix.value = lerp');
  assert.ok(decl > 0 && frameFn > decl, 'shapeMixTarget is declared after frame() — every frame will throw');
  assert.ok(use > frameFn, 'the ease is not inside the frame loop');
  // and every later addition to the frame loop, for exactly the same reason
  for (const name of ['let memOnTarget', 'let memEdgesOn', 'let memEdgeCount', 'const memLines', 'const MEM_EDGE_ALPHA']) {
    const at = b.indexOf(name);
    assert.ok(at > 0, `${name} is gone`);
    assert.ok(at < frameFn, `${name} is declared after frame() — every frame will throw`);
  }
});

ok('the memory edges are their own layer, and every line carries a strength', () => {
  const b = readFileSync(join(ROOT, 'src/body.js'), 'utf8');

  // NOT HUNG ON FORM_MAP.web. The constellation is decoration owned by the
  // dance: a presence that gestures into `web` turns it on and out of it turns
  // it off. If the memory graph rode that switch, real structure would blink in
  // and out with a posture, and the two could never be seen at once.
  const webRow = b.match(/web:\s*\{[^}]*\}/);
  assert.ok(webRow, 'FORM_MAP.web is gone');
  assert.ok(!/mem/i.test(webRow[0]), 'the memory graph was hung on the dance form');
  assert.ok(/memLines\.visible = edgeShow > 0\.01/.test(b), 'the memory edges no longer have their own visibility');
  assert.ok(/memEdgesOn && memEdgeCount > 0/.test(b), 'the memory edges lost their own toggle');
  assert.ok(/webWant = f\.lines \? 1 : 0;/.test(b) && /lines\.visible = webNow > 0;/.test(b), 'the constellation stopped following the form');

  // THE SILENT-ZERO TRAP. LINE_VERT is shared, and an attribute a geometry
  // never supplies reads as zero in the shader — which would dim whichever
  // layer forgot it, with no error anywhere. Both must declare aW.
  assert.ok(/attribute float aW;/.test(b), 'the line shader lost its strength attribute');
  const geos = [...b.matchAll(/(lineGeo|memEdgeGeo)\.setAttribute\('aW'/g)].map((m) => m[1]);
  assert.ok(geos.includes('lineGeo'), 'the constellation supplies no aW — the whole lattice goes dim');
  assert.ok(geos.includes('memEdgeGeo'), 'the memory edges supply no aW');
  // vW = 1 must multiply out to the lattice that shipped before this existed
  assert.ok(/0\.45 \+ 0\.55 \* vW/.test(b), 'the strength curve changed — check the constellation still reads as before');
  assert.ok(/new Float32Array\(conVerts\.length \/ 3\)\.fill\(1\)/.test(b), 'the constellation no longer fills aW with 1');

  // ARCS, NOT CHORDS: a straight segment between two points on a sphere passes
  // through the middle of it, and a few hundred read as a cage inside the orb.
  assert.ok(/Math\.sin\(\(1 - t\) \* th\) \/ sn/.test(b), 'the edges are no longer slerped onto the surface');

  // the allocation is fixed and the draw range moves — never a grown buffer
  assert.ok(/memEdgeGeo\.setDrawRange\(0, v\)/.test(b), 'the edge buffer is not bounded by a draw range');
  assert.ok(/MEM_EDGE_MAX \* MEM_EDGE_SEG \* 2/.test(b), 'the edge allocation is no longer derived from the cap');
  // and the cap is reported, not swallowed
  assert.ok(/memoryEdges\(\) \{ return \{ shown: memEdgeCount, found: memEdgeTotal \}/.test(b),
    'the edge cap is silent — a truncated graph would read as one that stopped growing');

  // ALPHA BY COUNT, the same lesson as the halo: a constant is legible at
  // neither six links nor seven hundred.
  assert.ok(/const MEM_EDGE_ALPHA = \(n\) =>/.test(b), 'the edge alpha went back to a constant');

  // ONE OWNER FOR uDotFade. The dance's web form and the memory edges both want
  // the dots faded; when each wrote the uniform directly, turning one off
  // restored full brightness underneath the other.
  const writes = [...b.matchAll(/uniforms\.uDotFade\.value\s*=/g)];
  assert.equal(writes.length, 1, `uDotFade is written in ${writes.length} places — they will fight`);
  assert.ok(/Math\.min\(1 - 0\.6 \* webNow, 1 - \(1 - MEM_DOT_FADE\) \* edgeShow\)/.test(b),
    'the two fades no longer resolve to the darker wish');
  assert.ok(/webWant = f\.lines \? 1 : 0;/.test(b), 'the dance form stopped asking for its fade');

  // the ease is the toggle's alone: multiplying uMemOn into the STATE makes it
  // a feedback term that settles well short of 1 and the edges never arrive.
  // This used to pin the coefficient too (0.06) — a per-frame constant that ran
  // at double speed on a 120Hz display. The invariant is the TARGET; the pace
  // is a named wall-clock k, and a raw literal here is what the other suite
  // now forbids.
  const edgeEase = b.match(/memEdgeEase = lerp\(memEdgeEase, (.+?), (\w+|[\d.]+)\);/);
  assert.ok(edgeEase, 'the edge ease line moved');
  assert.ok(/^memEdgesOn && memEdgeCount > 0 \? 1 : 0$/.test(edgeEase[1]) && !/uMemOn/.test(edgeEase[1]),
    'the edge ease folded uMemOn back into itself');
  assert.ok(!/^[\d.]+$/.test(edgeEase[2]), `the edge ease runs on a per-frame constant (${edgeEase[2]}) — double speed at 120Hz`);
});

ok('the light is where the hand is, not where the memories are', () => {
  const b = readFileSync(join(ROOT, 'src/body.js'), 'utf8');

  // THE CHICKEN POX. Every claimed mote glowed for as long as the memory layer
  // was up — sixty per memory, a few dozen memories — and the body wore them
  // like a rash (Colin's word). The memories are still claimed and still wired
  // into the constellation; what has gone is the idea that they announce
  // themselves. Nothing may make vMem a function of aMem alone again.
  assert.ok(!/vMem = on \* memState \* \(0\.45 \+ 0\.55 \* aHalo\);/.test(b),
    'the permanent per-memory glow is back — that is the rash');
  assert.ok(/vMem = touch \* \(1\.0 \+ 0\.85 \* chosen \* on \* memState\);/.test(b),
    'the glow must be driven by the TOUCH; a memory only lifts within a bloom that is already there');
  assert.ok(/touch = uTouchAmp \* exp\(uTouchK \* \(c - 1\.0\)\);/.test(b),
    'the bloom must be a von Mises cap on the sphere — the same kernel the gestures use');
  assert.ok(/uniform vec3 uTouch;/.test(b) && /uniform float uTouchAmp;/.test(b), 'the shader must know where the hand landed');

  // A DIRECTION, NOT A POINT — so the bloom sits correctly on whatever form the
  // body is wearing without knowing anything about it.
  assert.ok(/float c = dot\(normalize\(dir\), uTouch\);/.test(b), 'the bloom must be measured on the sphere every form is written in');

  // AND THE PICK PASS IS GONE. It existed to answer "which memory is under this
  // finger", which mattered while you had to aim at a visible cluster. A tap
  // lands on the BODY now and the nearest memory answers — one dot product,
  // exact, and free of a second scene and an offscreen render per tap.
  for (const dead of ['PICK_FRAG', 'pickScene', 'pickRig', 'pickTarget', 'pickBuf', 'PICK_W', 'pickMemoryAt'])
    assert.ok(!new RegExp(`\\b${dead}\\b`).test(b), `${dead} survives — the pick pass is meant to be gone`);
  assert.ok(/function touchDirAt\(clientX, clientY\)/.test(b) && /function memoryNearest\(dir\)/.test(b),
    'a tap must resolve to a direction on the body and the nearest memory to it');
  assert.ok(/if \(!raycaster\.ray\.intersectSphere\(_touchS, _touchV\)\) return null;/.test(b),
    'a tap that misses the body is not a touch of it');
  assert.ok(/rig\.worldToLocal\(_touchV\)/.test(b), 'the direction must be in the body\'s own space, or a spun orb blooms in the wrong place');

  // selection still reaches the shader, and a rebuilt graph drops a stale index
  assert.ok(/uniform float uMemPick;/.test(b), 'the held memory is no longer known to the shader');
  assert.ok(/uniforms\.uMemPick\.value = memSelected;/.test(b), 'selecting a memory never reaches the shader');
  assert.ok(/memSelected = -1;\s+\/\/ indices belong to the graph/.test(b),
    'a rebuilt graph keeps a selection whose index means nothing');
  assert.ok(/else uniforms\.uTouchAmp\.value = 0;/.test(b), 'putting a memory down must take its light with it');
});

ok('a sixth window cannot climb into the modal layer', () => {
  // The band exists so a dragged window never covers a confirm sheet. With a
  // hard-coded base of 44 the SIXTH window pushed the raised one to exactly 50,
  // which is the modal level — the one thing the band is for.
  const w = readFileSync(join(ROOT, 'src/windows.js'), 'utf8');
  const ids = w.match(/const ids = \[([^\]]+)\]/);
  assert.ok(ids, 'the window id list is gone');
  const count = ids[1].split(',').length;
  assert.ok(/const Z_CAP = 49;/.test(w), 'the cap is no longer stated');
  assert.ok(/let zTop = Z_CAP - ids\.length;/.test(w), 'the base is hard-coded again');
  assert.ok(/zTop = Z_CAP - others\.length - 1;/.test(w), 'renormalize can overshoot the cap');
  // simulate: N windows all carrying a zIndex, renormalize, raise one
  let zTop = 49 - count;
  const others = count - 1;
  if (zTop >= 49) zTop = 49 - others - 1;
  for (let i = 0; i < others; i++) zTop += 1;
  zTop += 1;
  assert.ok(zTop <= 49, `with ${count} windows a raised one reaches z-index ${zTop} — modals live at 50`);
});

ok('the moves are one language, spoken by both layers', () => {
  // Stage 3. The web form draws the dots AND the constellation lines, so the
  // shape code is ONE string included by both — a line layer that did not know
  // about a posture would hang in a sphere around a body that had walked off.
  const b = readFileSync(join(ROOT, 'src/body.js'), 'utf8');
  assert.equal((b.match(/\$\{SHAPE_GLSL\}/g) || []).length, 2, 'both shaders must include the shape block');
  // NAMED, NOT WINDOWED. This used to be a regex spanning from uShapeMix to
  // uPull within N characters, and it broke twice for the same non-reason: a
  // change ADDED a shared uniform, the block grew past the window, and the
  // guard failed while every reference it was protecting was intact. The
  // property it actually cares about is that each of these is handed to BOTH
  // line layers by reference — so check that, by name, and adding another one
  // is a line here rather than a number to widen.
  for (const u of ['uShapeMix', 'uShapeId', 'uShapeA', 'uShapeB', 'uShapeC', 'uShapeD',
    'uOp', 'uOpMask', 'uPull', 'uFlowAmp', 'uFlowSpeed', 'uPatch',
    'uPinchA', 'uPinchAV', 'uPinchB', 'uPinchBV']) {
    const n = (b.match(new RegExp(u + ': uniforms\\.' + u + '\\b', 'g')) || []).length;
    assert.equal(n, 2, `${u} is shared with ${n} of the two line layers, not both — they would draw a different body from the one the field is in`);
  }

  // fbm is four snoise. Inside a six-iteration loop, a driver that predicates
  // rather than branches runs it six times: +24 snoise, roughly tripling the
  // vertex cost of the whole orb. It gets exactly one slot, outside the loop.
  const applyBody = b.slice(b.indexOf('vec3 shapeApply('), b.indexOf('return p;\n}\n`;'));
  const loopEnd = applyBody.indexOf('  }\n  // NOISE IS HOISTED');
  assert.ok(loopEnd > 0, 'the op loop no longer ends before the noise slot');
  assert.ok(!/fbm\(/.test(applyBody.slice(0, loopEnd)), 'fbm is inside the op loop — that triples the vertex cost');
  // snoise is a quarter of that trap. @patch's one sample is taken BEFORE the
  // loop, once per node, and no arm inside the loop samples for itself.
  const loopStart = applyBody.indexOf('for (int k = 0; k < 12; k++) {');
  assert.ok(loopStart > 0 && loopStart < loopEnd, 'the op loop cannot be located');
  assert.ok(!/snoise\(/.test(applyBody.slice(loopStart, loopEnd)), 'snoise is inside the op loop — a driver that predicates runs it on every slot');
  const patchAt = applyBody.indexOf('gPatch = snoise(');
  assert.ok(patchAt > 0 && patchAt < loopStart, 'the patch sample is not hoisted before the loop');
  // TWO, not one: noise and flow each get exactly one hoisted fbm, and the
  // check above (none before the loop's end) already proves neither is inside
  // it. test/shapes.test.mjs holds flow to its single call separately.
  assert.equal((applyBody.match(/fbm\(/g) || []).length, 2, 'noise and flow must cost exactly one fbm each however often they are written');
  assert.ok(/uFlowAmp > 0\.001/.test(applyBody.slice(loopEnd)), 'the flow slot is not after the loop');

  // atan(0,0) at the two poles is undefined in the spec, and wave and @wedge
  // both want the azimuth — so it is computed once, above everything.
  assert.ok(/float az = atan\(dir\.z, dir\.x \+ 1e-6\);/.test(b), 'the azimuth is not hoisted or not guarded');

  // the shared clock, so two people watching one broadcast see one phase
  assert.ok(/uniforms\.uShapeTime\.value = \(Date\.now\(\) - shapeT0\) \/ 1000;/.test(b), 'the stack drifted back onto per-tab uTime');
  // a gesture lets go by itself rather than needing a second paid call to end
  assert.ok(/if \(spec\.once\) onceTimer = setTimeout/.test(b), 'the once envelope is gone');
});

ok('pulls accumulate, so two of them make a dumbbell and not a drift', () => {
  // p=mix(p,t0,w0); p=mix(p,t1,w1) is order-dependent and last-slot-dominant,
  // so 'pull left 5 pull right 5' would drift the whole body right. This is the
  // shader's actual Shepard average, run here in JS on both poles at once.
  const shepard = (dir, pulls, R = 1) => {
    let acc = [0, 0, 0]; let wsum = 0;
    for (const [d, amt] of pulls) {
      const w = amt * Math.exp(8 * (dir[0] * d[0] + dir[1] * d[1] + dir[2] * d[2]) - 8);
      acc = [acc[0] + d[0] * R * 0.85 * w, acc[1] + d[1] * R * 0.85 * w, acc[2] + d[2] * R * 0.85 * w];
      wsum += w;
    }
    return wsum > 1e-4 ? [acc[0] / wsum, acc[1] / wsum, acc[2] / wsum] : null;
  };
  const TOP = [0, 1, 0]; const BOT = [0, -1, 0];
  const both = [[TOP, 1], [BOT, 1]];
  // a node at the north pole is claimed by TOP; at the south pole by BOTTOM.
  // Under chaining BOTH would end up at whichever was written last.
  const atTop = shepard([0, 1, 0], both);
  const atBot = shepard([0, -1, 0], both);
  assert.ok(atTop[1] > 0.5, 'the north pole should be drawn upward');
  assert.ok(atBot[1] < -0.5, 'the south pole should be drawn downward — this is the chaining bug');
  assert.ok(Math.abs(atTop[1] + atBot[1]) < 1e-9, 'two equal pulls must be perfectly symmetric');
  // and the weighting really is local: the equator is barely touched
  assert.ok(Math.abs(shepard([1, 0, 0], both)[1]) < 1e-6, 'a pull must not move the far side of the body');
});

ok('the six named directions mean one thing everywhere', () => {
  // 'top' has to pull a node the same way it colours one, or the presence is
  // being taught two different vocabularies that look identical.
  const b = readFileSync(join(ROOT, 'src/body.js'), 'utf8');
  const glsl = b.slice(b.indexOf('vec3 namedDir(float c)'), b.indexOf('float maskW('));
  const order = ['top', 'bottom', 'left', 'right', 'front', 'back'];
  const vecs = [...glsl.matchAll(/vec3\(\s*(-?[\d.]+),\s*(-?[\d.]+),\s*(-?[\d.]+)\)/g)]
    .map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);
  assert.equal(vecs.length, 6, 'namedDir should return exactly six directions');
  order.forEach((name, i) => {
    assert.deepEqual(vecs[i], NAMED_DIR[name], `namedDir's ${name} disagrees with tags.mjs`);
  });
});

ok('the presence is taught the grammar, and only where it can use it', () => {
  const srv = readFileSync(join(ROOT, 'server.mjs'), 'utf8');
  // 219 tokens on EVERY autonomous beat would be ~306 beats/hour of a grammar
  // auto mode cannot use — real money for nothing. It belongs to the dance.
  const dance = srv.slice(srv.indexOf('const DANCE_HINT = `'), srv.indexOf('// AUTONOMOUS MODE'));
  assert.ok(/YOU CAN ALSO ARRANGE YOURSELF/.test(dance), 'the shape grammar is not taught on the dance path');
  const before = srv.slice(0, srv.indexOf('const DANCE_HINT = `'));
  assert.ok(!/YOU CAN ALSO ARRANGE YOURSELF/.test(before), 'the grammar leaked into SYSTEM or pExtra — that bills every beat');
  // the clause paint needed: without it every reply becomes a shape change and
  // the shape stops meaning anything (server.mjs's own paint comment says so)
  // ('turns', not 'beats': a beat is now a thing in the language — a transient
  // fired by a ~mark~ inline in the speech — and the loose sense of the word
  // meaning 'a conversational turn' had to give way to it right here.)
  assert.ok(/most turns need neither/.test(dance), 'the restraint clause is gone');
});

ok('a shape reaching a stranger cannot put a hole in their orb', () => {
  // A viewer's browser feeds whatever arrives straight into a vertex shader,
  // so the turn is rebuilt field by field from primitives rather than trusted.
  // Verified live against a hostile payload: a:"5" became 5, b:99 clamped to 9,
  // fourteen ops sliced to twelve (the op budget IS MAX_OPS — this pinned a 6
  // left over from the first ladder for two widenings, so a viewer of an
  // eight-move sentence saw six of it), args [3,null,"x"] became [3,0,0], and
  // a direction of [1e99,1,0] came out [1,1,0].
  const srv = readFileSync(join(ROOT, 'server.mjs'), 'utf8');
  const v = srv.slice(srv.indexOf('const validShape ='), srv.indexOf('const turn = {'));
  assert.ok(/!SHAPES\.includes\(sh\.shape\)\) return null/.test(v), 'an unknown form is no longer refused');
  assert.ok(/Math\.max\(0, Math\.min\(9, Math\.round\(\+v\)\)\)/.test(srv), 'arguments are no longer clamped to 0-9');
  assert.ok(/\.slice\(0, 12\)/.test(v) && !/\.slice\(0, (6|8)\)\.map\(\(o\)/.test(v) && /\.slice\(0, 4\)/.test(v), 'the op and pull budgets are no longer enforced, or the op budget is short of the ladder');
  assert.ok(/Math\.max\(-1, Math\.min\(1, \+n\)\)/.test(v), 'a pull direction could carry an infinity into a shader');
  assert.ok(/pl\.dir\.every\(Number\.isFinite\)/.test(v), 'a NaN direction is no longer rejected');
});

ok('a wordless gesture does not buy a second paid call', () => {
  const srv = readFileSync(join(ROOT, 'server.mjs'), 'utf8');
  // A dance beat is wordless BY CONTRACT. Without !shapeOut, a reply that said
  // everything it meant with a shape looks empty and triggers the rescue retry.
  assert.ok(/const whole = \(\) => !!speech\.trim\(\) \|\| !!opening \|\| !!paintOut \|\| !!shapeOut \|\| quiet\(\);\n\s*if \(!whole\(\) && !closed && !firstTurn\) \{/.test(srv),
    'a shape-only reply would bill a second full call');
  // and every seam the shape has to cross to reach a body
  assert.ok(/sse\('shape', \{ shape: shapeOut, t0: Date\.now\(\) \}\)/.test(srv), 'the shape is not streamed');
  assert.ok(/shape: shapeOut,/.test(srv), 'the done payload drops the shape');
  const brain = readFileSync(join(ROOT, 'src/brain.js'), 'utf8');
  assert.ok(/else if \(ev === 'shape'\)/.test(brain), 'the client ignores the shape event');
  const main = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
  assert.ok(/onShape: \(shape\) => \{ wore = true; body\.setShape\(shape\);( answered\(\);)? \}/.test(main), 'the chat path drops the shape');
  // ...AND THE SEAM THAT WAS ACTUALLY CUT. This list walked every join from the
  // server to the body and stayed green for weeks while no form written in a
  // conversation ever arrived: respondStream took an onShape and did not hand it
  // to streamRequest, so the callback above was never called. A seam checked at
  // both ends is not checked in the middle.
  // (wrapped since 2026-10-08 to note that a shape reached the person; it still calls through)
  assert.ok(/onShape: \(\.\.\.a\) => \{ shown = true; onShape\?\.\(\.\.\.a\); \},/.test(brain),
    'respondStream does not forward onShape — the callback below it can never fire');
  assert.ok(/if \(!wore && result\?\.shape\) body\.setShape\(result\.shape\);/.test(main),
    'the non-streaming fallback drops the shape');
  // Coming home wears your own record now, whole (2026-10-08): wear() starts
  // from rest and puts on the record's shape, or none, so a borrowed posture
  // cannot stay (client-audit.test.mjs runs homeContext)
  const bodySrc = readFileSync(join(ROOT, 'src/body.js'), 'utf8');
  assert.ok(/function wearHome\(w\) \{[^}]*body\.wear\(worn, /.test(main) && /this\.setShape\(shapeFrom\(w\.shape, w\.made\)\);/.test(bodySrc) && /this\.setShape\(null\); this\.setScheme\(fallbackScheme/.test(bodySrc),
    'coming home no longer clears a borrowed posture');
  const tend = readFileSync(join(ROOT, 'src/tend.js'), 'utf8');
  assert.ok(/if \(r\.shape\) body\.setShape\(r\.shape\);/.test(tend), 'an autonomous beat cannot arrange itself');
  assert.ok(/shape: r\.shape,/.test(tend), 'the gesture never reaches the people watching');
  const social = readFileSync(join(ROOT, 'src/social.js'), 'utf8');
  assert.ok(/if \(d\.shape\) body\.setShape\(d\.shape\);/.test(social), 'a viewer never sees the posture');
});

ok('no document promises a privacy the code does not keep', () => {
  // An audit traced six channels from where a presence writes to what a viewer
  // renders. Four files claimed its journal, tiers and work are "never served
  // to anyone"; going live relays all three verbatim into windows any viewer
  // can read WITHOUT signing in. The behaviour may well be right — it is the
  // product's own see-what-the-AI-is-doing premise — but a promise the code
  // does not keep is worse than no promise, and it was load-bearing: the
  // memory graph's whole visitor threat model was derived from it.
  const files = ['journal.mjs', 'mind.mjs', 'MIND.md', 'WORLD.md', 'ROADMAP.md'];
  for (const f of files) {
    const src = readFileSync(join(ROOT, f), 'utf8');
    for (const line of src.split('\n')) {
      // the phrase may appear while REPORTING the old lie; it may not appear as
      // a live claim about the journal, the tiers or the work
      if (!/never served/i.test(line)) continue;
      const claimsJournal = /journal|tier|memory|work|interiorit/i.test(line);
      const isHistory = /used to|was simply false|this line|old comment/i.test(line);
      const isNarrowed = /intend|visit/i.test(line);
      assert.ok(!claimsJournal || isHistory || isNarrowed,
        `${f} still promises the journal is never served: ${line.trim().slice(0, 90)}`);
    }
  }
});

ok('a recall that found nothing is not broadcast to a room', () => {
  // searchEntries answers an unsearchable query (<<recall: it>>) with the tail
  // of the permanent record, which is a reasonable thing to hand a mind — and
  // the worst possible thing to flare on strangers' screens as though it had
  // gone looking for them.
  const j = readFileSync(join(ROOT, 'journal.mjs'), 'utf8');
  assert.ok(/recent\.fallback = true;/.test(j), 'the no-match answer is no longer marked');
  const srv = readFileSync(join(ROOT, 'server.mjs'), 'utf8');
  assert.ok(/\.\.\.\(entries\.fallback \? \{ fallback: true \} : \{\}\)/.test(srv),
    "the flag does not survive JSON — an array's own property never does");
  // since 5 Dec 2026 no recall is broadcast at all, matched or not: a presence's memory is its person's alone
  const tend = readFileSync(join(ROOT, 'src/tend.js'), 'utf8');
  assert.ok(!/publishRecall/.test(tend), 'a recall would still be broadcast');
  assert.ok(/if \(b\.kind === 'recallshow'\) return json\(200, \{ ok: true, kept: 'private' \}\);/.test(srv), 'the server would still relay one');
});

ok('a presence on air is told what the room can read', () => {
  // It is invited to journal "a sentence you want your future self to find" and
  // told a tier write is "silent, like the rest of your body language" — while
  // both are rendered beside it for strangers. Honest senses is a stated law of
  // this project, and the fix is to say so, not to hedge the invitation.
  const st = readFileSync(join(ROOT, 'streams.mjs'), 'utf8');
  const hint = st.slice(st.indexOf('YOU ARE LIVE'), st.indexOf('Your host is the one'));
  for (const thing of ['journal', 'recall', 'memory tiers', 'working on']) {
    assert.ok(hint.includes(thing), `the live hint does not mention ${thing}`);
  }
  assert.ok(/What you must not be is unaware of it/.test(st), 'the point of telling it is gone');
  // and what it is told is what is true since 5 Dec 2026: its memory is not in what the room reads
  assert.ok(/Your memory is not in it: your three memory tiers, your journal and the lines a recall brings back are yours and your person's alone/.test(hint), 'told the room reads its memory');
  // and it costs nothing off air
  assert.ok(st.indexOf('While you are live the room') > st.indexOf('export function audienceHint'),
    'the disclosure escaped audienceHint and would ride every beat');
});

ok('what was done in kode is in the presence\'s prompt only when it speaks to its person alone (5 Dec 2026)', () => {
  // not while the room is live (its words go to every viewer), and in none of its own hours (posts, letters, a match)
  const srv = readFileSync(join(ROOT, 'server.mjs'), 'utf8');
  assert.ok(srv.includes("const codeHeardAlone = (presence, tendMode) => !!presence && !tendMode && !streams.isLive(presence.id);"), 'the rule');
  const uses = srv.match(/CODE_HINT\(codeHistoryFor\(/g) || [];
  const guarded = srv.match(/\(codeHeardAlone\(presence, (tendMode|null)\) \? CODE_HINT\(codeHistoryFor\(/g) || [];
  assert.equal(uses.length, 2, 'the coding history goes into two prompts');
  assert.equal(guarded.length, 2, 'and both ask the rule first');
  assert.ok(srv.includes('(codeHeardAlone(presence, tendMode) ? CODE_HINT('), 'the brain route, which runs the hours');
  assert.ok(srv.includes('(codeHeardAlone(presence, null) ? CODE_HINT('), 'the streamed conversation');
});

ok('the ledger prices the model the host is actually using', () => {
  // Each Claude generation has been cheaper than the one it replaced, so a bare
  // family pattern prices today's model at yesterday's rate. /opus/i alone billed
  // claude-opus-4-8 (the default, server.mjs:148) at $15/$75 instead of $5/$25:
  // every pool drained 3x too fast and every presence hard-stopped after a third
  // of the life its host had paid for.
  const M = 1e6;
  const want = [
    ['claude-opus-4-8', 5, 25], ['claude-opus-5', 5, 25], ['claude-opus-4-5', 5, 25],
    ['claude-opus-4-1', 15, 75],            // older Opus really is the old price
    ['claude-sonnet-5', 2, 10], ['claude-sonnet-4-6', 3, 15],
    ['claude-haiku-4-5', 1, 5], ['claude-fable-5-1', 10, 50],
  ];
  // OpenRouter writes the version with a dot (audit 2026-10-08: every dotted
  // id of the current generation was billed at the old family rate)
  want.push(['anthropic/claude-opus-4.5', 5, 25], ['anthropic/claude-opus-4.6', 5, 25],
    ['anthropic/claude-opus-4.8', 5, 25], ['anthropic/claude-opus-5.5', 5, 25],
    ['anthropic/claude-opus-4.1', 15, 75], ['anthropic/claude-haiku-4.5', 1, 5]);
  for (const [model, inRate, outRate] of want) {
    assert.ok(Math.abs(estimateCost(model, M, 0) - inRate) < 1e-6, `${model} input priced wrong`);
    assert.ok(Math.abs(estimateCost(model, 0, M) - outRate) < 1e-6, `${model} output priced wrong`);
  }
  // and the version rows must stay ABOVE the family rows, or they never match.
  // Both must be found: a row edited out from under this indexOf made it -1,
  // and -1 is above everything.
  const src = readFileSync(join(ROOT, 'posts.mjs'), 'utf8');
  const row = src.indexOf('opus-(4[-.][5678]|5)'), family = src.indexOf('[/opus/i,');
  assert.ok(row >= 0 && family >= 0, 'the guard is reading rows that no longer exist');
  assert.ok(row < family, 'the family row would shadow the version row');
});

ok('the privacy policy exists, and the app can reach it', () => {
  const legal = readFileSync(join(ROOT, 'legal.html'), 'utf8');
  for (const must of ['developer@yearthreethousand.com', '17 or older', 'Close this account', 'local storage']) {
    assert.ok(legal.includes(must), `the policy no longer says: ${must}`);
  }
  const settings = readFileSync(join(ROOT, 'src/settings.js'), 'utf8');
  assert.ok(/legal\.html/.test(settings), 'settings no longer links the policy');
  assert.ok(/acct-close/.test(settings), 'settings lost the way to close an account');
});

ok('panels clear all four bars', () => {
  assert.ok(/padding: calc\(var\(--rail-w\) \+ 18px\)/.test(css), 'a panel would open underneath the top bar');
});

// --- THE ANIMALS ----------------------------------------------------------------
// Invariants, not counts: the fauna layer is a pure function, so what must hold
// is that it stays pure, stays inside its habitat, and never breaks THE LINES.
const fauna = await import('../src/fauna.js');
const wcore = await import('../src/world-core.js');

ok('the range lattice divides the planet', () => {
  // a RANGE that does not divide WORLD_SIZE leaves a partial cell at the wrap
  // seam, and a herd living in it would exist twice
  assert.strictEqual(wcore.WORLD_SIZE % fauna.RANGE, 0, 'the home-range lattice no longer tiles the wrapped planet');
});

ok('animals are a pure function of place and clock', () => {
  const t = Date.UTC(2026, 8, 9, 12);
  const a = JSON.stringify(fauna.faunaNear(1430, 2704, t, 56));
  const b = JSON.stringify(fauna.faunaNear(1430, 2704, t, 56));
  assert.strictEqual(a, b, 'two clients would draw different animals on the same ground');
  // and it must survive the seam: asking across the wrap is the same question
  const l = fauna.faunaNear(4, 100, t, 56).length;
  const r = fauna.faunaNear(4 + wcore.WORLD_SIZE, 100, t, 56).length;
  assert.strictEqual(l, r, 'the wrap seam changes who lives there');
});

ok('nothing lives where it cannot', () => {
  const cells = wcore.WORLD_SIZE / fauna.RANGE;
  let checked = 0;
  for (let cz = 0; cz < cells; cz += 3) {
    for (let cx = 0; cx < cells; cx += 3) {
      for (const h of fauna.herdsOfRange(cx, cz)) {
        const sp = fauna.FAUNA[h.key];
        const wet = wcore.terrainAt(h.gx, h.gz).h < wcore.SEA_LEVEL;
        if (sp.ground === 'water') assert.ok(wet, `${h.key} beached at ${h.gx},${h.gz}`);
        if (sp.ground === 'land') assert.ok(!wet, `${h.key} adrift at ${h.gx},${h.gz}`);
        checked++;
      }
    }
  }
  assert.ok(checked > 100, 'the planet came back empty of animals');
});

ok('every biome that holds animals holds them in both halves of the day', () => {
  // the bug this guards: the warm country once resolved entirely to one species,
  // and because that species flew at night those regions had no daylight life at
  // all. The second tenant of a range leans to the opposite hours to prevent it.
  const cells = wcore.WORLD_SIZE / fauna.RANGE;
  let pairs = 0, opposed = 0;
  for (let cz = 0; cz < cells; cz += 2) {
    for (let cx = 0; cx < cells; cx += 2) {
      const hs = fauna.herdsOfRange(cx, cz);
      if (hs.length < 2) continue;
      pairs++;
      if (fauna.FAUNA[hs[0].key].hours !== fauna.FAUNA[hs[1].key].hours) opposed++;
    }
  }
  assert.ok(pairs > 50, 'ranges no longer take a second tenant');
  assert.ok(opposed / pairs > 0.7, `only ${Math.round(opposed / pairs * 100)}% of shared ranges split the day`);
});

ok('a resting animal rests', () => {
  // THE LINES: out of its hours an animal sleeps. It must not creep across the
  // ground all night, and it must not be animated as if walking.
  const night = Date.UTC(2026, 8, 9, 0);
  const now = fauna.faunaNear(1430, 2704, night, 48);
  const later = fauna.faunaNear(1430, 2704, night + 60000, 48);
  let slept = 0;
  for (const h of now) {
    if (h.awake) continue;
    const same = later.find((o) => o.range.every((v, i) => v === h.range[i]));
    if (!same) continue;
    for (let i = 0; i < h.members.length; i++) {
      assert.strictEqual(h.members[i].step, 0, `${h.key} is animated while asleep`);
      const d = Math.hypot(
        wcore.wdelta(h.members[i].x, same.members[i].x),
        wcore.wdelta(h.members[i].z, same.members[i].z),
      );
      assert.ok(d < 0.001, `${h.key} wandered ${d.toFixed(2)} blocks in its sleep`);
      slept++;
    }
  }
  assert.ok(slept > 0, 'nothing was asleep to check');
});

ok('an animal faces the way it is going', () => {
  // derived analytically once, and every animal walked sideways. The heading is
  // a rotation about Y for a +z-facing model: atan2(vx, vz).
  const t = Date.UTC(2026, 8, 9, 12);
  const a = fauna.faunaNear(1430, 2704, t, 48);
  const b = fauna.faunaNear(1430, 2704, t + 400, 48);
  let worst = 0, n = 0;
  for (const h of a) {
    if (!h.awake) continue;
    const same = b.find((o) => o.range.every((v, i) => v === h.range[i]));
    if (!same) continue;
    for (let i = 0; i < h.members.length; i++) {
      const vx = wcore.wdelta(h.members[i].x, same.members[i].x);
      const vz = wcore.wdelta(h.members[i].z, same.members[i].z);
      if (Math.hypot(vx, vz) < 0.02) continue;
      const travel = Math.atan2(vx, vz);
      worst = Math.max(worst, Math.abs(((travel - h.members[i].face + Math.PI * 3) % (Math.PI * 2)) - Math.PI));
      n++;
    }
  }
  assert.ok(n > 5, 'nothing was moving to check');
  assert.ok(worst < 0.5, `an animal is facing ${Math.round(worst * 180 / Math.PI)}° off its travel`);
});

ok('the animals keep their distance from a society', () => {
  // The world's whole answer to you: not flight animations, not aggression —
  // ground it declines to stand on. And it must stay a pure function while it
  // does it, or two watchers would see the herd give way by different margins.
  const t = Date.UTC(2026, 8, 9, 12);
  const home = { x: 1430, z: 2704 };
  const avoid = [home];
  let gaveWay = 0;
  for (const h of fauna.faunaNear(home.x, home.z, t, 64, avoid)) {
    const d = Math.hypot(wcore.wdelta(home.x, h.centre.x), wcore.wdelta(home.z, h.centre.z));
    const w = fauna.FAUNA[h.key].wary;
    if (w) assert.ok(d >= w - 0.01, `${h.key} is standing ${d.toFixed(1)} inside its ${w}-block margin`);
  }
  const before = fauna.faunaNear(home.x, home.z, t, 64);
  const after = fauna.faunaNear(home.x, home.z, t, 64, avoid);
  for (const b of before) {
    const a = after.find((o) => o.range.every((v, i) => v === b.range[i]));
    if (a && Math.hypot(wcore.wdelta(b.centre.x, a.centre.x), wcore.wdelta(b.centre.z, a.centre.z)) > 0.5) gaveWay++;
  }
  assert.ok(gaveWay > 0, 'wariness is wired but inert — nothing gives way');
  assert.strictEqual(
    JSON.stringify(fauna.faunaNear(home.x, home.z, t, 56, avoid)),
    JSON.stringify(fauna.faunaNear(home.x, home.z, t, 56, avoid)),
    'giving way made the animals non-deterministic',
  );
});

ok('a bird at rest is a bird on the ground', () => {
  // it used to hang motionless at flight height all night, which is not sleep,
  // it is a held frame
  for (const when of [Date.UTC(2026, 8, 9, 12), Date.UTC(2026, 8, 9, 0)]) {
    for (let i = 0; i < 40; i++) {
      for (const h of fauna.faunaNear((i * 977) % 4096, (i * 1583) % 4096, when, 48)) {
        const sp = fauna.FAUNA[h.key];
        if (!sp.flight || h.awake) continue;
        for (const m of h.members) {
          const g = Math.max(wcore.terrainAt(Math.round(m.x), Math.round(m.z)).h, wcore.SEA_LEVEL);
          assert.ok(m.y - g <= 0.01, `a sleeping ${h.key} is hanging ${(m.y - g).toFixed(1)} blocks up`);
        }
      }
    }
  }
});

ok('the animals are neighbours, not livestock', () => {
  // THE LINES, held in code: nothing may take one. If a verb, a yield or a
  // material ever attaches to fauna, this test is the argument it has to beat.
  // Police the MECHANICS, not the vocabulary: a fox may be described as hunting
  // its own supper — that is its life, not a control someone was given. So strip
  // the comments and the flavour notes, and read what the code actually does.
  const code = readFileSync(join(ROOT, 'src/fauna.js'), 'utf8')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/note:\s*'(?:[^'\\]|\\.)*'/g, '');
  for (const forbidden of ['hunt', 'kill', 'slaughter', 'meat', 'pelt', 'butcher', 'harvest', 'tame']) {
    assert.ok(!new RegExp(`\\b${forbidden}`, 'i').test(code), `fauna.js has grown a "${forbidden}" mechanic`);
  }
  const world = readFileSync(join(ROOT, 'world.mjs'), 'utf8');
  assert.ok(!/faunaNear[^\n]*take|take[^\n]*fauna/i.test(world), 'a taking path has been wired to the animals');
  // and no animal may carry a yield the way a tree carries wood
  for (const sp of Object.values(fauna.FAUNA)) {
    assert.ok(!('wood' in sp) && !('yield' in sp) && !('material' in sp),
      `${sp.label} has been given something to harvest`);
  }
});

ok('the name, the arrow, the phone bar (2026-09-18)', () => {
  const bodySrc = readFileSync(join(ROOT, 'src/body.js'), 'utf8');
  const mainSrc = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
  const mountSrc = readFileSync(join(ROOT, 'src/mercury-mount.js'), 'utf8');
  // 1. THE NAME. three r160 gives a canvas texture immutable storage at the
  // size it first sees and sub-uploads after that; mercury-mount resizes the
  // wordmark's canvas with the window, so the room's copy has to be a NEW
  // texture whenever the canvas changes size, or the old frame's tail stays
  // (the stale "d" at the right of a narrowed desktop window).
  const layer = bodySrc.slice(bodySrc.indexOf('const brandLayer = (() => {'));
  assert.ok(layer.length > 100, 'the brand layer is gone');
  assert.ok(/if \(!tex \|\| cv\.width !== texW \|\| cv\.height !== texH\) \{\s*if \(tex\) tex\.dispose\(\);\s*tex = new THREE\.CanvasTexture\(cv\);/.test(layer), 'a resized wordmark canvas would sub-upload into the old storage');
  assert.ok(/texW = cv\.width; texH = cv\.height;/.test(layer), 'the allocated size is not remembered');
  assert.ok(!/if \(!cv\) \{[\s\S]{0,400}?tex = new THREE\.CanvasTexture\(cv\);[\s\S]{0,300}?\}\s*tex\.needsUpdate = true;/.test(layer), 'the texture is created once inside the !cv branch again');
  // 2. THE ARROW. Each collapse arrow is level with its RAIL's centre, never a
  // named button: the right rail grew from five to six and nav-world stopped
  // being the middle.
  const fit = mainSrc.slice(mainSrc.indexOf('function fitRailBulge()'), mainSrc.indexOf('\nfitRailBulge();'));
  assert.ok(fit.length > 50, 'fitRailBulge is gone');
  assert.ok(/put\('home-nav', '--arrow-y'\);/.test(fit), 'the left arrow no longer tracks its rail');
  assert.ok(/put\('home-nav-right', '--arrow-y-right'\);/.test(fit), 'the right arrow no longer tracks its rail');
  assert.ok(!/put\('nav-[a-z]+'/.test(fit), 'an arrow names a button again — it drifts the moment that rail changes count');
  assert.ok(/if \(r\?\.height\) document\.documentElement\.style\.setProperty\(prop/.test(fit), 'a rail with no geometry (boot, not in-home) would write a bad position');
  // 3. THE PHONE GLYPHS. The chat's marks are gated on the chat being SHOWN —
  // mirroring the stylesheet — not on a pill that no longer opens. On every
  // device now: a desktop drew them behind every panel and all of y3kode.
  const gate = mountSrc.slice(mountSrc.indexOf('const chatShown = () => {'), mountSrc.indexOf('const whenChat ='));
  assert.ok(gate.length > 50, 'the shown-gate is gone');
  assert.ok(/const whenChat = chatShown;/.test(mountSrc), 'not every device is on the shown-gate (a desktop drew the row behind every panel)');
  for (const cls of ['in-home', 'gated', 'viewing', 'panel-open']) assert.ok(gate.includes(`'${cls}'`), 'the shown-gate forgets body.' + cls + ', which the stylesheet uses to show or hide #chat');
  // THE EXCEPTIONS ARE READ OUT OF THE STYLESHEET, not listed here. Every room
  // that keeps the chat through a panel has to be in the gate too, or on a
  // phone that room shows the bar with four empty boxes in it — the very bug
  // this commit fixed. A hand-kept list would go stale the first time a room
  // is added (the mine is the obvious next one).
  const keeps = [...css.matchAll(/body\.panel-open\.(in-[a-z]+) #chat \{[^}]*opacity: 1/g)].map((m) => m[1]);
  assert.ok(keeps.length >= 2, 'the chess and world keep-the-chat rules are gone');
  for (const cls of keeps) assert.ok(gate.includes(`'${cls}'`), `styles.css keeps #chat visible under body.panel-open.${cls}, but the gate hides its glyphs there — add ${cls} to chatShown()`);
  // the classes flip in a frame; #chat fades over 0.4s — the liquid must not
  // leave ahead of the bar it sits on
  assert.ok(/hideAt = performance\.now\(\) \+ 4\d\d;/.test(gate), 'the gate no longer holds its false edge for the fade');
  assert.ok(/if \(shown\) \{ hideAt = 0; return true; \}/.test(gate), 'the true edge is not instant, or the hold never resets');
  assert.ok(!/contains\('open'\)|chat-typing/.test(gate), 'the gate keys on #chat.open / chat-typing again — never set on a phone, so the glyphs never draw');
  for (const id of ['chat-voice', 'chat-camera', 'chat-dance', 'brain-toggle']) assert.ok(new RegExp("\\['" + id + "'[\\s\\S]{0,320}?visibleWhen: whenChat").test(mountSrc), id + ' is not on the shared gate');
  for (const cls of ['gated', 'viewing', 'panel-open']) assert.ok(new RegExp('body\\.' + cls + '[^{]*#chat[^{]*\\{[^}]*opacity: 0').test(css), 'the stylesheet no longer hides #chat under body.' + cls + ' — update chatShown to match');
  // 4. THE PHONE BAR. Bounded to the viewport, and the text box is the part
  // that gives; five fixed widths overhung a 375px screen by 40px.
  const phones = css.slice(css.indexOf('/* ===== PHONES'));
  assert.ok(phones.length > 100, 'the phones block is gone');
  assert.ok(/#chat \{ width: calc\(100vw - 12px\); \}/.test(phones), 'the phone bar is not bounded to the viewport');
  // All three, or the row overflows somewhere else. The grid item's automatic
  // minimum is min-content (~406px measured with a presence, against a 363px
  // bar), so without min-width: 0 the track grows to hold it and width: 100%
  // fills the grown track — the mic lands 32px off the right edge.
  assert.ok(/\.chat-menu \{ width: 100%; min-width: 0; \}/.test(phones), 'the row fills the bar but may not shrink below its content — it will spill off the right edge');
  assert.ok(/\.chat-box \{ flex: 1 1 auto; min-width: 0; width: auto;/.test(phones), 'the box has a fixed width again');
  // and the textarea's own floor, globally: cols=20 is ~173px of automatic
  // minimum, which pushes the + out of the box and under the camera
  assert.ok(/\.chat-input \{ flex: 1; min-width: 0;/.test(css), 'the textarea can refuse to shrink again');
  assert.ok(!/\.chat-box \{ width: min\(180px/.test(css), 'the old fixed 180px box is back');
  assert.ok(/body\.chat-typing #chat \{[^}]*width: auto;/.test(css), 'typing mode no longer overrides the phone width (its own full-bleed rules depend on it)');
});

await ok('the caption stays clear of the chat bar\'s highest thing, measured (2026-10-25, Colin: "nothing overlaps")', () => {
  const main = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
  assert.match(main, /function clearCaption\(\) \{/);
  assert.match(main, /for \(const id of \['chat', 'chat-air', 'nav-collapse-bottom'\]\)/, 'the bar, its air mark, its fold button');
  assert.match(main, /window\.addEventListener\('resize', clearCaption\);/);
  // (2026-11-02: in kode a caption is a message, handed to the room before anything is measured or drawn)
  assert.match(main, /function showCaption\(text, who\) \{\n(?:  \/\/[^\n]*\n)*  if \(document\.body\.classList\.contains\('in-code'\) && social\.kodeCaption\?\.\(text, who\)\) return;\n  if \(who === 'you'\) beforeYou\?\.\(\);\n  clearCaption\(\);/, 'measured when a caption shows');
  assert.match(readFileSync(join(ROOT, 'styles.css'), 'utf8'), /bottom: max\(108px, calc\(100% - var\(--caption-clear, 100%\) \+ 12px\)\);/, 'never under 108px, above the bar when it is higher');
});

ok('the three notes of 2026-09-19: the logo, the layers, the shadow', () => {
  const hist = readFileSync(join(ROOT, 'src/history.js'), 'utf8');
  const bodySrc = readFileSync(join(ROOT, 'src/body.js'), 'utf8');
  const hv = readFileSync(join(ROOT, 'src/handview.js'), 'utf8');

  // 1. THE ROOM GESTURE DOES NOT SWALLOW THE CHROME. history.js claims
  // pointerdown in the CAPTURE phase on window — the first node in the path —
  // so anything missing from its exemption list never receives a press at all.
  // That is why the wordmark would not spin and why window bars would not drag.
  const off = hist.slice(hist.indexOf('const HANDS_OFF = ['), hist.indexOf("].join(', ')"));
  assert.ok(off.length > 50, 'the exemption list is gone');
  for (const sel of ['#home-brand', '#cam-popup', '.mind-win', '#chat', '#home-nav', 'button', 'input']) {
    assert.ok(off.includes(`'${sel}'`), `the room gesture would swallow presses on ${sel} — it takes them in the capture phase, so that element never sees a pointerdown at all`);
  }
  assert.ok(/e\.target\.closest\(HANDS_OFF\)/.test(hist), 'the list is built but not consulted');

  // 2. A FLOATING WINDOW OUTRANKS THE CHROME. 43 is the floor of the floating
  // band and 42 is the ceiling of the chrome (the grips and corner buttons), so
  // a window is reachable before it is ever raised.
  assert.ok(/\.mind-win \{ position: fixed; z-index: 43;/.test(css), 'the mind windows are back under the chrome, where they cannot be clicked');
  assert.ok(/#cam-popup \{ z-index: 43; \}/.test(css), 'the camera popup is back under the chrome');
  const maxChrome = Math.max(...[...css.matchAll(/\.nav-collapse[^{]*\{[^}]*z-index: (\d+)/g)].map((m) => +m[1]), 42);
  assert.ok(maxChrome < 43, 'a chrome layer has climbed into the floating band');
  assert.ok(/windows\.raise\('cam-popup'\)/.test(readFileSync(join(ROOT, 'src/main.js'), 'utf8')), 'the camera does not join the raise band — a window could bury it permanently');

  // 3. THE NAME IS NOT DRAWN INTO THE ROOM. The occluder and the chrome quad
  // are both placed with tan(fov/2)*aspect — symmetric-frustum arithmetic —
  // and the window replaces the projection with an asymmetric one, so the black
  // plane slides out from under the mark and tracks the viewer's head. That is
  // the shadow. Off until both planes are projected through the real matrix.
  assert.ok(/const BRAND_IN_ROOM = false;/.test(bodySrc), 'the room-drawn wordmark is back on — it casts a head-tracked black shadow while the window is running');
  assert.ok(/if \(!BRAND_IN_ROOM\) return false;/.test(bodySrc), 'the constant exists but nothing reads it');
  assert.ok(bodySrc.indexOf('const BRAND_IN_ROOM') < bodySrc.indexOf('const brandLayer'), 'the flag is declared after the layer that reads it');

  // 4. THE HAND OVERLAY LANDS ON THE HAND. #cam is object-fit: cover and a
  // canvas has no such property, so the crop is done in the maths or the
  // skeleton sits beside the hand on any camera that is not exactly 4:3.
  assert.ok(/object-fit: cover/.test(css), 'the preview is no longer cover-fit — re-check the overlay maths');
  assert.ok(/const k = Math\.max\(w \/ vw, h \/ vh\);/.test(hv), 'the overlay ignores the crop again');
  assert.ok(/const X = \(i\) => ox \+ P\[i\]\[0\] \* dw/.test(hv), 'the overlay maps onto the box rather than onto the drawn image');
  assert.ok(/if \(!vw \|\| !vh\) return;/.test(hv), 'a video with no dimensions yet would divide by zero or draw in the wrong place');
  // ONE gain for both axes, or the five marks sit in an arrangement the hand is
  // not in and a circle drawn in the air lands as an ellipse.
  // ONE gain, and taken from the LONGER side: same scale on both axes (or a
  // circle drawn in the air lands as an ellipse) AND every corner reachable
  // without sweeping past the edge of the camera frame.
  assert.ok(/const gain = Math\.max\(W, H\) \/ \(REACH \* 2\);/.test(hv), 'the cursor map no longer takes one gain from the longer side');
  // ONE gain variable, used the same way on both axes, wherever a frame
  // position is turned into a screen position (the cursors, and the midpoint a
  // pinch takes hold at). Counting occurrences would break every time another
  // caller appeared; what matters is that there is only one gain and that x and
  // y are mapped with it equally.
  assert.equal((hv.match(/const gain = /g) || []).length, 1, 'there is more than one gain — the axes can drift apart');
  const xs = (hv.match(/\* gain, 0, W\)/g) || []).length, ys = (hv.match(/\* gain, 0, H\)/g) || []).length;
  assert.ok(xs >= 2 && xs === ys, `x is mapped ${xs} times and y ${ys} — they are not being mapped together`);
  assert.ok(!/BOX\.(x0|y0)|halfY/.test(hv), 'a per-axis reach box is back');
  // and neither drawing may take a pointer event
  assert.ok(/\.hand-skel \{ position: absolute;[^}]*pointer-events: none;/.test(css), 'the skeleton canvas can intercept clicks on the camera bar');
  assert.ok(/#hand-cursors \{[^}]*pointer-events: none;/.test(css), 'the cursor layer sits at 9500 and can intercept every click in the app');
  assert.ok(!/mix-blend-mode:/.test(css.slice(css.indexOf('.hand-dot {'), css.indexOf('.hand-dot {') + 900)), 'the cursors blend again — five backdrop reads a frame over a bloom composer');
});


// --- bodies and buildings (2026-10-22) ------------------------------------------
// Colin: "tons of room to work on the world" (2026-10-19); "go crazy. build us
// something amazing" (2026-10-22). The sprites were white voxel clouds, the
// buildings grey and brown boxes, the trees a cone on a stick. These pin what
// would break silently: the instancing (a sprite must never become a draw
// call of its own again), the seeded variation (every screen the same forge),
// and the line between the drawing and the world the server and the presence
// read.
console.log('\nbodies and buildings:');
const THREE = await import(join(ROOT, 'src/vendor/three@0.160.0/build/three.module.min.js'));

ok('every sprite is drawn from one instanced mesh per part — never a mesh per sprite', () => {
  const rb = wview.slice(wview.indexOf('  function rebuildBodies()'), wview.indexOf('  function poseSprites(t) {'));
  assert.ok(/new THREE\.InstancedMesh\(bodyGeo\(p\), spriteMat, counts\.get\(k\)\)/.test(rb), 'a part\'s mesh must be instanced over every sprite that has the part');
  assert.ok(/counts\.set\(partKey\(p\), \(counts\.get\(partKey\(p\)\) \|\| 0\) \+ 1\)/.test(rb), 'the count must be taken first, so each mesh is made once at its size');
  assert.ok(!/VOX_PER_BODY/.test(wview) && !/new THREE\.InstancedMesh\(geo, mat, VOX/.test(wview), 'the per-sprite shell is back');
  assert.ok(!/bodyMatPool/.test(wview), 'a material per body is back');
  const pose = wview.slice(wview.indexOf('  function poseSprites(t) {'), wview.indexOf('  // Asks the shared pacer'));
  assert.ok(/pm\.mesh\.setMatrixAt\(slot, m4\)/.test(pose) && /pm\.mesh\.setColorAt\(slot, spriteGlow\.setHex\(sp\.glow\)/.test(pose), 'the pose must write each part\'s matrix and light into its slot');
  assert.ok(/pm\.mesh\.instanceMatrix\.needsUpdate = true;/.test(pose), 'the buffers must be marked once a frame');
  assert.ok(/poseSprites\(t\);/.test(wview.slice(wview.indexOf('  function frame() {'))), 'the frame must pose the sprites');
  assert.ok(!/new THREE\.(Matrix4|Vector3|Quaternion|Euler|Color)\(/.test(pose), 'the pose allocates per frame — the scratch objects exist for this');
  // asleep is a curl, never anything else: the legs fold, the head bows, the light dims
  assert.ok(/if \(asleep\) rx = part\.arm \? 0\.9 : 1\.45;/.test(pose) && /const headRx = asleep \? 0\.45 : 0;/.test(pose) && /const lit = asleep \? 0\.12 :/.test(pose), 'a sleeper must curl and dim');
});

ok('the figure grows: a seed is a pod with a face, a sprout has no arms, grown has everything', () => {
  const { SPRITE } = shapesMod;
  const f = SPRITE.forms;
  assert.ok(f.seed.length < f.sprout.length && f.sprout.length < f.grown.length, 'the stages must add voxels');
  for (const stage of ['seed', 'sprout', 'grown']) {
    assert.equal(f[stage].filter((p) => p.k === 'eye').length, 2, `${stage} has a face`);
    assert.equal(f[stage].filter((p) => p.k === 'lamp').length, 1, `${stage} has a light in its chest`);
  }
  assert.equal(f.grown.filter((p) => p.k === 'leg' && p.hang).length, 2, 'two legs, hung from the hip');
  assert.equal(f.grown.filter((p) => p.arm && p.hang).length, 2, 'two arms, hung from the shoulder');
  assert.equal(f.sprout.filter((p) => p.arm).length, 0, 'a sprout has no arms yet');
  // the legs are antiphase and each arm swings opposite its own leg
  const [lL, lR] = f.grown.filter((p) => p.k === 'leg'), [aL, aR] = f.grown.filter((p) => p.arm);
  assert.ok(Math.abs(Math.abs(lL.swing - lR.swing) - Math.PI) < 1e-9 && aL.swing === lR.swing && aR.swing === lL.swing, 'the gait is a walk');
  assert.ok(SPRITE.eye > 0.8 && SPRITE.eye < SPRITE.height.grown, 'the ride eye is in the head, below its top');
  assert.ok(SPRITE.curl > 0 && SPRITE.curl <= 0.3, 'a sleeper curls, it does not collapse');
});

ok('a building is one mesh, lit per vertex, seeded from where it stands, the same on every screen', () => {
  const { shapeFor, variationAt } = shapesMod;
  const kinds = [['forge', {}], ['solarforge', {}], ['aiforge', {}], ['storage', { of: 'stone' }], ['storage', { of: 'metal' }], ['storage', { of: 'wood' }],
    ['panel', { free: true }], ['panel', { free: false }], ['vehicle', { of: 'cart' }], ['vehicle', { of: 'rover' }], ['sprite', {}]];
  for (const [kind, b] of kinds) {
    const g = shapeFor(THREE, kind, { x: 1591, z: 3640, ...b });
    assert.equal(g.children.length, 1, `${kind} ${b.of || ''} is one mesh (one draw call)`);
    const m = g.children[0];
    assert.ok(m.userData.lit && m.material.vertexColors, `${kind} carries its colours per vertex and asks for the lamp material`);
    assert.ok(m.geometry.attributes.color && m.geometry.attributes.glow && m.geometry.attributes.normal, `${kind} has colour, glow and normals`);
    assert.ok(!Array.from(m.geometry.attributes.position.array).some(Number.isNaN), `${kind} has no NaN`);
  }
  for (const kind of ['forge', 'solarforge', 'aiforge']) {
    const glow = shapeFor(THREE, kind, { x: 1, z: 2 }).children[0].geometry.attributes.glow.array;
    assert.ok(Array.from(glow).some((v) => v > 0), `${kind} has a light on it for the night`);
  }
  assert.ok(Array.from(shapeFor(THREE, 'panel', { x: 1, z: 2, free: true }).children[0].geometry.attributes.glow.array).some((v) => v > 0.1), 'an empty panel waits with a glow');
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const at = (x, z) => shapeFor(THREE, 'forge', { x, z }).children[0].geometry.attributes.position.array;
  assert.ok(same(at(1591, 3640), at(1591, 3640)), 'the same column draws the same forge on every screen');
  assert.ok(!same(at(1591, 3640), at(1592, 3640)), 'the next column draws a different one');
  assert.equal(variationAt(1591, 3640, 1), variationAt(1591, 3640, 1));
  assert.ok(variationAt(1591, 3640, 1) >= 0 && variationAt(1591, 3640, 1) < 1);
  assert.equal(variationAt(undefined, undefined, 1), 0.5, 'the preview, with no column, gets the middle of every range');
  assert.ok(!/Math\.random/.test(readFileSync(join(ROOT, 'src/world-shapes.js'), 'utf8')), 'no per-viewer randomness in a shape');
});

ok('the glow, the lamp and the sway are three forms of the one hook, each its own program', () => {
  assert.ok(/const GLOW_FRAG = '#include <emissivemap_fragment>\\n\\ttotalEmissiveRadiance \*= vColor\.rgb;';/.test(wview), 'the instance colour must scale the emissive');
  assert.ok(/if \(glow\) sh\.fragmentShader = sh\.fragmentShader\.replace\('#include <color_fragment>', ''\)/.test(wview), 'and must NOT paint the diffuse (a dark shell times a colour is black)');
  assert.ok(/const LAMP_FRAG = '#include <emissivemap_fragment>\\n\\ttotalEmissiveRadiance \+= vGlow \* skyLamp;';/.test(wview), 'a building\'s glow is per vertex, scaled by the lamps\' level');
  assert.ok(/attribute float sway;\\nuniform vec4 skyWind;/.test(wview) && /transformed \+= \( w \* im \) \/ dot\( im\[0\], im\[0\] \);/.test(wview), 'the sway must move the vertex in world directions, the instance\'s turn undone');
  assert.ok(/water \? 'sky-water' : glow \? 'sky-glow' : lamp \? 'sky-lamp' : sway \? 'sky-sway' : 'sky-fog'/.test(wview), 'each form must be its own program');
  assert.ok(/skyLamp: \{ value: 0\.3 \}, skyWind: \{ value: new THREE\.Vector4\(0, 0\.05, 1, 0\.6\) \}/.test(wview), 'the lamp and the wind are shared uniform objects');
  const ls = wview.slice(wview.indexOf('  function lightSky(a, t) {'), wview.indexOf('  function aimSky() {'));
  assert.ok(/lampNow = 0\.3 \+ 0\.7 \* smooth01\(\(0\.08 - e\) \/ 0\.22\);\s*\n\s*U\.skyLamp\.value = lampNow;/.test(ls), 'the lamps must come on with the dusk, from a floor by day');
  assert.ok(/U\.skyWind\.value\.set\(rippleWrap\(t \/ 1000\)/.test(ls), 'the wind\'s clock must be wrapped — a float cannot hold the epoch');
  // a plant material takes the sway form, a building the lamp form
  assert.ok(/cachedMat\('plant\|' \+ tint, \(\) => new THREE\.MeshLambertMaterial\(\{\s*\n\s*vertexColors: true,/.test(wview) && /\}\), \{ sway: true \}\),/.test(wview), 'the plants must sway');
  assert.ok(/const lampMat = \(\) => cachedMat\('lamp', \(\) => new THREE\.MeshLambertMaterial\(\{ vertexColors: true \}\), \{ lamp: true \}\);/.test(wview), 'the buildings must be lit');
  assert.ok(/if \(o\.userData\.lit \|\| m\.vertexColors\) \{ if \(m !== lampMat\(\)\) \{ o\.material = lampMat\(\); m\.dispose\(\); \} return; \}/.test(wview), 'shareMats must hand a compiled building the lamp material');
});

ok('the trees are parts in the plant\'s own space, with a sway that is nothing at the root', () => {
  const plants = wview.slice(wview.indexOf('  function rebuildPlants()'), wview.indexOf('  // heights mirror src/flora.js'));
  assert.ok(/pos\.set\(wdelta\(center\.x, p\.x\), base, wdelta\(center\.z, p\.z\)\);/.test(plants), 'one matrix must place every part of a tree (its height is in its geometry)');
  assert.ok(/sw\[o \+ i\] = Math\.pow\(Math\.max\(0, y\) \/ H, 1\.6\) \* H \* \(leaf \? 1 : 0\.6\);/.test(plants), 'the sway must grow with height, from nothing at the ground');
  assert.ok(/const shade = \(leaf \? 0\.74 \+ 0\.34 \* up : 0\.92 \+ 0\.08 \* up\) \* pshade;/.test(plants), 'a leaf\'s faces toward the sky must be lit, its underside shaded');
  assert.ok(/mesh\.setColorAt\(i, col\.setRGB\(0\.9 \+ r3 \* 0\.2/.test(plants) && /const r3 = hash2\(p\.x, p\.z, 63\);/.test(plants), 'each tree\'s tint must be seeded from its column');
  for (const sp of ['pine', 'broadleaf', 'palm']) assert.ok(new RegExp(`^    ${sp}: `, 'm').test(plants), `${sp} has a form`);
  assert.ok(/pieces: \[\.\.\.Array\(8\)\.keys\(\)\]\.map\(\(i\) => \(\{ g: 'frond'/.test(plants), 'a palm has eight fronds');
  assert.ok(/\{ g: 'cone', w: 0\.92, h: 1\.3, y: 1\.45 \}, \{ g: 'cone', w: 0\.66, h: 1\.15, y: 2\.25 \}, \{ g: 'cone', w: 0\.4, h: 1\.0, y: 2\.95 \}/.test(plants), 'a pine has three tiers');
  assert.ok(/if \(pc\.rx\) g\.rotateX\(pc\.rx\);\s*\n\s*if \(pc\.ry\) g\.rotateY\(pc\.ry\);\s*\n\s*if \(pc\.rz\) g\.rotateZ\(pc\.rz\);\s*\n\s*g\.translate\(/.test(plants), 'a piece turns about x, then y, then z, then is placed — a frond droops about its own stem');
});

ok('the pass is drawing only: nothing the server or the presence reads has moved', () => {
  const core = readFileSync(join(ROOT, 'src/world-core.js'), 'utf8');
  for (const line of [
    "return days >= 7 ? 'grown' : days >= 2 ? 'sprout' : 'seed';",
    'const drift = awake ? 1 : 0.12; // a drowsing body barely stirs',
    'return { id: b.id, stage, x: wrap(b.panel.x), z: wrap(b.panel.z), drowsing: !awake, working: false, charge: true };',
    'export const HOME_RADIUS = 14;',
  ]) assert.ok(core.includes(line), `world-core.js changed: ${line}`);
  assert.ok(!/SPRITE|shapeFor|PANEL_TOP|three/.test(core), 'world-core.js knows nothing of drawing');
  assert.ok(/^import \{ hash2 \} from '\.\/world-core\.js';$/m.test(readFileSync(join(ROOT, 'src/world-shapes.js'), 'utf8')), 'the shapes take only the seeded hash from the core');
  for (const f of ['world.mjs', 'server.mjs', 'world-verbs.mjs', 'src/perceive.js']) {
    assert.ok(!/shapeFor|skyLamp|poseSprites|world-shapes/.test(readFileSync(join(ROOT, f), 'utf8')), `${f} reaches into the drawing`);
  }
});

console.log(`\n${passed} checks passed.`);
