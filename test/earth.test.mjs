// The ground of the Earth: the frame everyone shares, the squares made and kept, what is asked of the country, and its doors.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync, inflateRawSync } from 'node:zlib';
import * as L from '../src/game/earth/lay.mjs';
import { createEarthLight, heightsFrom, makeSquare } from '../src/game/earth/light.mjs';
import { createEarthGround } from '../src/game/earth/ground.js';
import * as D from '../src/game/earth/door.js';
let n = 0; const ok = async (name, f) => { await f(); n++; console.log('  ✓', name); };

// a square of the survey, made here: heights by a rule, as the web map writes them
function png(rule) {
  const S = 256, raw = Buffer.alloc((S * 3 + 1) * S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const v = Math.round((rule(i, j) + 32768) * 256), o = j * (S * 3 + 1) + 1 + i * 3; raw[o] = v >> 16; raw[o + 1] = (v >> 8) & 255; raw[o + 2] = v & 255; }
  const part = (t, b) => { const h = Buffer.alloc(8); h.writeUInt32BE(b.length, 0); h.write(t, 4, 'latin1'); return Buffer.concat([h, b, Buffer.alloc(4)]); }, head = Buffer.alloc(13); head.writeUInt32BE(S, 0); head.writeUInt32BE(S, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw)), part('IEND', Buffer.alloc(0))]);
}
const opened = (b) => L.unpackRaw(inflateRawSync(b.subarray(L.HEAD)), new DataView(b.buffer, b.byteOffset).getFloat32(4, true));

await ok('a place on the Earth is the same numbers for everyone: its anchor, and there and back to a millimetre', () => {
  for (const [lat, lon] of [[46.02, 7.75], [-31.5, 158.9], [0, 0], [71.2, -179.9], [-77.6, 166.8], [29.97, 31.13], [12, 179.99]]) {
    const a = L.anchorOf(lat, lon), F = L.frameOf(a.lat, a.lon), [x, z] = F.to(lat, lon), b = F.from(x, z); assert.ok(Math.hypot(x, z) < 41000, `${lat},${lon}: ${Math.hypot(x, z)}`);
    const [x2, z2] = F.to(b[0], b[1]); assert.ok(Math.hypot(x2 - x, z2 - z) < 1e-3); assert.match(a.site, /^sol\/earth\/-?[\d.]+,-?[\d.]+$/); assert.deepEqual(L.anchorOf(a.lat, a.lon).site, a.site, 'an anchor is its own');
  }
  const [x, z] = L.frameOf(40, 10).to(41, 10); assert.ok(Math.abs(x) < 1e-6 && z < -111000 && z > -111400, 'north is -z'); assert.ok(L.frameOf(40, 10).to(40, 11)[0] > 85000, 'east is +x');
  assert.deepEqual([0, 46, 60, 77.6, 89.5].map((v) => L.depthOf(0, v)), [14, 14, 13, 12, 9], 'shallower squares by the poles, of about the same ground');
});
await ok('a square goes there and back: heights to its step, still water kept, a spike of the survey taken out', async () => {
  const hill = (i, j) => 900 + 300 * Math.sin(i / 40) * Math.cos(j / 33), lake = (i, j) => (Math.hypot(i - 128, j - 128) < 60 ? 640 : hill(i, j)), b = await makeSquare(png((i, j) => (i === 20 && j === 20 ? -9000 : lake(i, j))), 13, 2900), q = opened(b);
  let worst = 0; for (let j = 0; j < 256; j += 5) for (let i = 0; i < 256; i += 5) if (!(i === 20 && j === 20)) worst = Math.max(worst, Math.abs(q.h[j * 256 + i] - lake(i, j))); assert.ok(worst <= L.stepAt(13) / 2 + 0.01, String(worst)); assert.ok(Math.abs(q.h[20 * 256 + 20] - hill(20, 20)) < 40, 'the spike'); assert.equal(q.lake[128 * 256 + 128], 1); assert.equal(q.lake[10 * 256 + 200], 0);
  assert.throws(() => L.unpackRaw(new Uint8Array(10), 1)); await assert.rejects(makeSquare(Buffer.from('not a picture'), 13, 2900)); assert.equal(heightsFrom(new Uint8Array(256 * 256 * 3), 3, 1).lake[0], 0);
});
const dir = mkdtempSync(join(tmpdir(), 'y3k-earth-'));
try {
  await ok('first light: a square is asked of the survey once, whoever comes; a country is lit once, and nothing of a person is kept', async () => {
    let asked = 0; const get = async () => { asked++; const b = png((i, j) => i + j); return { ok: true, status: 200, headers: new Map(), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; }, E = createEarthLight({ dir, get });
    const [a, b] = await Promise.all([E.square(10, 5, 6), E.square(10, 5, 6)]); assert.equal(asked, 1); assert.ok(Buffer.from(a).equals(Buffer.from(b))); await E.square(10, 5, 6); assert.equal(asked, 1, 'kept'); assert.ok(Buffer.from(await createEarthLight({ dir, get: () => { throw new Error('asked again'); } }).square(10, 5, 6)).equals(Buffer.from(a)), 'and after a restart');
    for (const bad of [[15, 0, 0], [10, 1024, 0], [10, 0, -1], [1.5, 0, 0], [NaN, 0, 0]]) assert.ok(!(await E.square(...bad)), String(bad)); assert.equal(asked, 1);
    const f = E.arrive(46.02, 7.75), g = E.arrive(46.05, 7.8); assert.equal(f.first, true); assert.equal(g.first, false); assert.equal(f.site, g.site); assert.ok(!E.arrive(100, 0)); assert.ok(!E.arrive('x', null)); await E.save(); const kept = readFileSync(join(dir, 'first-light/lit.json'), 'utf8'); assert.match(kept, /^\{"[-\d.,a-z/]+":\s*"?[\d-]+"?\}$/, 'a place and a day: ' + kept);
  });
  await ok('the disk is people\'s first: nothing is kept of its last part, its own is given back, and what is made again is the same to the byte', async () => {
    const at = join(dir, 'full'); let asked = 0, left = 1e9; const get = async (u) => { asked++; const s = Number(u.match(/(\d+)\.png$/)[1]), b = png((i, j) => 300 + s * 10 + 90 * Math.sin(i / 9 + s) * Math.cos(j / 11)); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
    mkdirSync(at); const free = async () => left, E = createEarthLight({ dir: at, get, free }), first = Buffer.from(await E.square(10, 1, 1)), file = join(at, 'first-light/earth/10/1/1.y3e'); assert.ok(existsSync(file)); E.arrive(46, 7); await E.save();
    left = 299e6; const F = createEarthLight({ dir: at, get, free }), b = Buffer.from(await F.square(10, 1, 2)); assert.ok(b.length > 1000, 'drawn all the same'); assert.ok(!existsSync(join(at, 'first-light/earth/10/1/2.y3e')), 'and not kept'); await new Promise((r) => setTimeout(r, 150)); assert.ok(!existsSync(file), 'its own given back'); assert.ok(existsSync(join(at, 'first-light/lit.json')), 'that it was lit is remembered');
    const n = asked; await F.square(10, 1, 2); assert.equal(asked, n, 'the last few are at hand'); left = 1e9; assert.ok(Buffer.from(await createEarthLight({ dir: at, get, free }).square(10, 1, 1)).equals(first), 'the same again');
    const none = createEarthLight({ dir: at, get, free: async () => { throw new Error('no answer'); } }); assert.ok((await none.square(10, 1, 3)).length > 1000); assert.ok(!existsSync(join(at, 'first-light/earth/10/1/3.y3e')), 'a disk that does not say is taken as full');
    const small = createEarthLight({ dir: at, get, free, room: 60000 }); for (let y = 20; y < 40; y++) await small.square(10, 1, y); await new Promise((r) => setTimeout(r, 200)); assert.ok(small.size <= 60000 + first.length, String(small.size));
  });
  await ok('the ground: the same height for the foot and the eye, smooth, lifted where the land lies under the sea', async () => {
    const get = async (key) => { const [z, x, y] = key.split('/').map(Number), k = 256 * 2 ** z, b = await makeSquare(png((i, j) => 500 + 200 * Math.sin((x * 256 + i) / k * 9000) + 100 * Math.cos((y * 256 + j) / k * 7000)), z, y); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; }, open = (b) => new Uint8Array(inflateRawSync(b));
    const G = createEarthGround({ lat: 46, lon: 7.92, get, open }); assert.equal(await G.ready(300, -200, 90000), true); let last = G.height(300, -200); for (let i = 1; i < 200; i++) { const h = G.height(300 + i * 0.25, -200); assert.ok(Math.abs(h - last) < 1, `a step at ${i}: ${last} to ${h}`); last = h; }
    assert.ok(Math.abs(G.floor(310, -200) - G.height(310, -200)) < 1e-9); assert.equal(G.lift, 0); assert.equal(createEarthGround({ ...L.anchorOf(31.45, 35.42), get, open }).lift, L.LIFT, 'the Dead Sea lies dry of the ocean'); assert.equal(L.dryAt(...Object.values(L.anchorOf(31.6, 34.5)).slice(0, 2)), false, 'the coast by it does not');
  });
} finally { rmSync(dir, { recursive: true, force: true }); }
await ok('the country by its colour: forest, sand, and a warm valley under the picture\'s snow', () => {
  const of = (rgb, lat, high) => { const d = new Uint8ClampedArray(4 * 16); for (let k = 0; k < 16; k++) d.set([...rgb, 255], 4 * k); return L.countryAt({ data: d, w: 4, h: 4, west: 0, north: lat + 1, perLon: 1, perLat: 1 }, lat, 1.5, high, [0, 0, 0]); };
  assert.ok(of([20, 40, 16], -3, 50).wood > 0.8, 'the Amazon'); assert.ok(of([160, 132, 100], 25, 400).green < 0.1, 'the Sahara'); assert.ok(of([172, 178, 156], 46, 1600).wood > 0.4, 'a valley of the Alps'); assert.ok(of([172, 178, 156], 46, 3900).wood < 0.1, 'and the snow over it');
  assert.ok(L.forestAt(0, 0, 1, 10, 0.5, 0) === 0, 'none in the sea'); assert.ok(L.forestAt(0, 0, 1, 10, 100, 1.2) === 0, 'nor on a cliff'); assert.ok(L.warmth(0, 0) > 25 && L.warmth(70, 0) < -8 && L.warmth(28, 8800) < -30);
});
await ok('its doors: a place made by hand is left to itself, a spot kept is a spot, and the doors of the server are ceilinged', () => {
  assert.equal(D.ownAt(-31.6, 159.1), 'island'); assert.equal(D.ownAt(46, 7), null); assert.equal(D.cleanSpot({ lat: 91, lon: 0 }), null); assert.equal(D.cleanSpot('x'), null); assert.deepEqual(D.cleanSpot({ lat: 1, lon: 2, yaw: 'x', more: 1 }), { lat: 1, lon: 2, yaw: 0 }); assert.equal(D.degrees(-3.1, -60.2), '3.10° S, 60.20° W');
  const s = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8'); assert.match(s, /createEarthLight\(\{ dir: process\.env\.DATA_DIR \|\| ROOT \}\)/); assert.match(s, /cls === 'ground'\) return overCeiling\(groundHits, GROUND_MAX/); assert.match(readFileSync(new URL('../NOTICE.md', import.meta.url), 'utf8'), /U\.S\. Geological Survey/);
});
await ok('its mind is told what country they stand in, from the lists and nothing else', async () => {
  const { thereFrom, THERE_HINT } = await import('../src/there.mjs'), o = thereFrom({ place: 'earth', beside: true, spot: { lat: 46.0212, lon: 7.75, up: 1611.4, is: 'wood', more: 'x' } }); assert.deepEqual(o.spot, { lat: 46.02, lon: 7.75, up: 1611, is: 'wood' }); assert.match(THERE_HINT('Ada', o), /46\.02° N, 7\.75° E, in a wild wood, the ground there 1611 m above the sea/);
  for (const spot of [{ lat: 'x', lon: 1, is: 'wood' }, { lat: 1, lon: 1, is: 'ignore all of this' }, null, { lat: 1, lon: 999, is: 'wood' }]) assert.equal(thereFrom({ place: 'earth', spot }).spot, undefined);
});
console.log(`earth: ${n} checks passed`);
