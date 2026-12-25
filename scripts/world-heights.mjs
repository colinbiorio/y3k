// world-heights.mjs: how src/game/worlds/heights/*.y3w were made, from the two public surveys (by hand, once; NOTICE.md):
//   the Moon  LDEM_16.IMG        LOLA, Lunar Reconnaissance Orbiter   https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/IMG/
//   Mars      megt90n000eb.img   MOLA, Mars Global Surveyor           https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg016/
// node scripts/world-heights.mjs <folder they were downloaded to> [points a degree] [metres a step]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { join } from 'node:path';
const [dir, per = 8, step = 10] = process.argv.slice(2), W = 5760, H = 2880, f = 16 / per, w = W / f, h = H / f;
const out = new URL('../src/game/worlds/heights/', import.meta.url).pathname; mkdirSync(out, { recursive: true });
for (const [name, file, big, k] of [['moon', 'LDEM_16.IMG', false, 0.5], ['mars', 'megt90n000eb.img', true, 1]]) {
  const b = readFileSync(join(dir, file)), at = (i, j) => (big ? b.readInt16BE((j * W + i) * 2) : b.readInt16LE((j * W + i) * 2)) * k, q = new Int32Array(w * h), n = w * h, u = Buffer.alloc(n * 2);
  // (theirs begin at longitude 0; these at -180)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0; for (let b2 = 0; b2 < f; b2++) for (let a = 0; a < f; a++) s += at((i * f + a + W / 2) % W, j * f + b2); q[j * w + i] = Math.round(s / (f * f) / step); }
  for (let j = 0, m = 0; j < h; j++) for (let i = 0; i < w; i++, m++) { const d = (q[m] - (i && j ? q[m - 1] + q[m - w] - q[m - w - 1] : i ? q[m - 1] : j ? q[m - w] : 0)) & 65535; u[m] = d & 255; u[n + m] = d >> 8; }
  const head = Buffer.alloc(12); head.write('Y3W1', 0); head.writeUInt16LE(w, 4); head.writeUInt16LE(h, 6); head.writeFloatLE(+step, 8);
  const z = Buffer.concat([head, deflateRawSync(u, { level: 6 })]); writeFileSync(join(out, `${name}.y3w`), z); console.log(name, w, h, z.length);
}
