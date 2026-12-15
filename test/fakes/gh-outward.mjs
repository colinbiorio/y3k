#!/usr/bin/env node
// A stand-in for the GitHub CLI, for the outward door (test/outward.test.mjs): what gh would say about a repository,
// its pull requests, and a new one. Nothing reaches GitHub. Each call is logged (FAKE_GH_LOG) with which of git's and
// gh's own variables reached it, so the test can see what the door hands gh.
import { appendFileSync } from 'node:fs';
const a = process.argv.slice(2);
const env = process.env;
if (env.FAKE_GH_LOG) {
  appendFileSync(env.FAKE_GH_LOG, JSON.stringify({ a, host: env.GH_HOST || null, repo: env.GH_REPO || null, git: Object.keys(env).filter((k) => k.startsWith('GIT_') && !['GIT_CONFIG_NOSYSTEM', 'GIT_CONFIG_GLOBAL', 'GIT_TERMINAL_PROMPT', 'GIT_OPTIONAL_LOCKS', 'GIT_CEILING_DIRECTORIES'].includes(k)), prompt: env.GH_PROMPT_DISABLED || null, ceiling: env.GIT_CEILING_DIRECTORIES || null }) + '\n');
}
if (a[0] === 'auth' && a[1] === 'status') process.exit(env.FAKE_GH_SIGNED_OUT ? 1 : 0);
if (a[0] === 'auth' && a[1] === 'git-credential') process.exit(0);
if (a[0] === 'repo' && a[1] === 'view') {
  if (env.FAKE_GH_VIEW_FAIL) { process.stderr.write('GraphQL: Could not resolve to a Repository\n'); process.exit(1); }
  // the repository it was asked about, so a door that asked about another one would be told so
  process.stdout.write(env.FAKE_GH_VIEW || JSON.stringify({ nameWithOwner: a[2] || 'colinbiorio/y3k', visibility: 'PUBLIC', defaultBranchRef: { name: 'main' }, viewerPermission: 'ADMIN', isArchived: false }));
  process.exit(0);
}
if (a[0] === 'pr' && a[1] === 'list') { process.stdout.write(env.FAKE_GH_PRS || '[]'); process.exit(0); }
if (a[0] === 'pr' && a[1] === 'create') {
  if (env.FAKE_GH_PR_FAIL) { process.stderr.write('pull request create failed: <b>no</b>\n'); process.exit(1); }
  process.stdout.write('https://github.com/colinbiorio/y3k/pull/7\n');
  process.exit(0);
}
process.stderr.write(`fake gh: not faked: ${a.join(' ')}\n`);
process.exit(2);
