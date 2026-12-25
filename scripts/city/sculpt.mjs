// sculpt.mjs — THE CITY'S STATUES AND ITS GODS' BODIES, MADE AND KEPT: node scripts/city/sculpt.mjs [name …] [--look <folder>]
// Each file in sculpt/ tells one shape as soft lumps (clay.js); this finds its skin and writes it to src/game/city/art/.
import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { dirname, join as join2 } from 'node:path';
import { skin, pack, join } from './sculpt/clay.js';
const HERE = dirname(fileURLToPath(import.meta.url)), ART = join2(HERE, '../../src/game/city/art');
// file: { its shapes, and the plainer ones kept for far away }
const FILES = { ram: [['ram', 1], ['ram-far', 0.2]], king: [['king', 1], ['king-far', 0.2]], nedjem: [['nedjem', 1]], medjat: [['medjat', 1]], ashat: [['ashat', 1]], geru: [['geru', 1]], seshem: [['seshem', 1]], remet: [] };          // (remet's file makes its own shapes, out of the game's people)
// told looking along +x, kept looking along +z
const toZ = (m) => { for (const A of [m.P, m.N]) for (let i = 0; i < A.length; i += 3) { const x = A[i]; A[i] = -A[i + 2]; A[i + 2] = x; } m.bones = m.bones.map((b) => ({ ...b, at: [-b.at[2], b.at[1], b.at[0]] })); };
const args = process.argv.slice(2), quick = args.includes('--quick'), names = args.filter((a) => !a.startsWith('--')), want = names.length ? names : Object.keys(FILES);
for (const name of want) {
  const t0 = Date.now(), mod = await import(`./sculpt/${name}.js`); if (mod.made) { const buf = pack(mod.made((t) => console.log(`  ${name}: ${t}`))); writeFileSync(join2(ART, `${name}.pack`), buf); console.log(name, (buf.length / 1024).toFixed(0) + ' KB', ((Date.now() - t0) / 1000).toFixed(1) + ' s'); continue; }
  const kinds = FILES[name], pieces = [].concat(mod[name]()), all = [];
  for (const s of pieces) all.push(s.mesh ? kinds.map(() => s.mesh) : skin(s.M, { ...s, cell: s.cell * (quick ? 1.6 : 1), tris: Math.round(s.tris * kinds[0][1]), also: kinds.slice(1).map(([, share]) => Math.round(s.tris * share)), log: (t) => console.log(`  ${name}: ${t}`) }));
  const made = Object.fromEntries(kinds.map(([n], i) => [n, join(all.map((a) => a[i]))])); if (pieces[0].turn) for (const m of Object.values(made)) toZ(m);
  const buf = pack(made); writeFileSync(join2(ART, `${name}.pack`), buf); console.log(name, (buf.length / 1024).toFixed(0) + ' KB', ((Date.now() - t0) / 1000).toFixed(1) + ' s');
}
