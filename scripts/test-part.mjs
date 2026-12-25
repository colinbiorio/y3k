// One part of `npm test`, for a machine that runs several parts beside each other (.github/workflows/tests.yml).
//   node scripts/test-part.mjs <part> <parts>      every step whose turn it is, none skipped because an earlier one failed
// The list of steps is package.json's own, so a new test needs nothing here. A step that fails is run once more, and is said
// to have needed it. Each step's seconds are printed: they are what a fairer split is made from.
import { readFileSync, appendFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

export const stepsOf = (pkg) => pkg.scripts.test.split(' && ').map((s) => s.trim()).filter(Boolean);
export const partOf = (steps, part, parts) => steps.filter((_, i) => i % parts === part - 1);

if (process.argv[1] && import.meta.url.endsWith('/scripts/test-part.mjs') && process.argv[2]) {
  const part = Number(process.argv[2]), parts = Number(process.argv[3] || 1);
  if (!(part >= 1 && part <= parts)) { console.error('which part of how many?'); process.exit(2); }
  const mine = partOf(stepsOf(JSON.parse(readFileSync('package.json', 'utf8'))), part, parts), bad = [], twice = [], took = [];
  const run = (s) => { const t = Date.now(), r = spawnSync(s, { shell: true, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 600_000 }); return { ok: r.status === 0, out: (r.stdout || '') + (r.stderr || ''), sec: (Date.now() - t) / 1000 }; };
  for (const s of mine) {
    let r = run(s); const first = r;
    if (!r.ok) { r = run(s); if (r.ok) twice.push(s); }
    took.push([Math.round(r.sec * 10) / 10, s]);
    console.log(`${r.ok ? (first.ok ? 'ok    ' : 'ok (2)') : 'FAILED'} ${r.sec.toFixed(1).padStart(6)}s  ${s}`);
    if (!r.ok) { bad.push(s); console.log(`::group::${s}\n${r.out.slice(-6000)}\n::endgroup::`); }
    else if (!first.ok) console.log(`::group::${s}, its first try\n${first.out.slice(-3000)}\n::endgroup::`);
  }
  const said = `${mine.length} steps, ${bad.length} failed${bad.length ? ': ' + bad.join(' | ') : ''}${twice.length ? `; needed a second try: ${twice.join(' | ')}` : ''}`;
  console.log('\n' + said + '\nseconds ' + JSON.stringify(took));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, said + '\n');
  process.exit(bad.length ? 1 : 0);
}
