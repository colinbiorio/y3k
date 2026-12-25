// The way back, by hand (RESTORE.md). Run where the data is: on the site's own machine, in its Shell.
//
//   node scripts/bring-back.mjs                              what copies there are
//   node scripts/bring-back.mjs --at 2026-12-24T18:00Z --to /tmp/then      every store as it was then, into a new folder
//   node scripts/bring-back.mjs --at 2026-12-24T18:00Z --ask [--only .posts.json,.comments.json]
//                                                            and go back to it, the next time the site starts
//
// --ask changes nothing by itself: a running site holds its stores in memory and would write over anything put under it.
// It leaves a note, which is read once at the next start, before any store is; what stood there is set aside, not deleted.
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createSafekeep } from '../safekeep.mjs';

const arg = (n) => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : process.argv[i + 1] ?? ''; };
const stop = (m) => { console.error(m); process.exit(1); };
const dir = arg('dir') || process.env.DATA_DIR || stop('Which data? Set DATA_DIR, or say --dir <folder>.');
const keep = createSafekeep({ dir }), said = (t) => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
const when = arg('at') === null ? null : Date.parse(arg('at'));
if (when !== null && !Number.isFinite(when)) stop('That is not a time. Write it like 2026-12-24T18:00Z.');
const only = arg('only')?.split(',').map((s) => s.trim()).filter(Boolean) || null;
for (const n of only || []) if (!keep.named().includes(n)) stop(`There are no copies of ${n}.`);

if (arg('to') !== null) {
  const to = resolve(arg('to') || stop('Into which folder?'));
  if (existsSync(to) && readdirSync(to).length) stop('That folder has something in it. Name a new one.');
  const out = keep.writeOut(to, when ?? Infinity); for (const o of out) console.log(`${o.name.padEnd(24)} as it was at ${said(o.t)}`);
  console.log(out.length ? `\n${out.length} stores written into ${to}. Nothing of the site's was changed.` : 'There is no copy from then or before.');
} else if (process.argv.includes('--ask')) {
  if (when === null) stop('As it was when? Add --at 2026-12-24T18:00Z');
  const names = (only || keep.named()).filter((n) => keep.asOf(n, when)); if (!names.length) stop('There is no copy from then or before.');
  writeFileSync(join(dir, '.bring-back.json'), JSON.stringify({ at: when, ...(only ? { stores: only } : {}) }), { mode: 0o600 });
  for (const n of names) console.log(`${n.padEnd(24)} will be as it was at ${said(keep.asOf(n, when).t)}`);
  console.log('\nRestart the site for it to happen. To change your mind before then, delete .bring-back.json beside the data.');
} else {
  const s = keep.state(); for (const c of s.stores) console.log(`${c.name.padEnd(24)} ${String(c.copies).padStart(3)} copies, ${said(c.oldest)} to ${said(c.newest)}`);
  console.log(s.stores.length ? `\n${(s.bytes / 1e6).toFixed(1)} MB in all.` : 'There are no copies yet. The first is taken two minutes after the site starts.');
}
