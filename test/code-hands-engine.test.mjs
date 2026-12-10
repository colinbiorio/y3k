// ORION'S HANDS FROM ITS ROOM, THE ENGINE'S PART (y3kode 0.3.27). Run:  node test/code-hands-engine.test.mjs
//
// Colin, 6 Dec 2026: "Give Orion's orb room the same hands Orion has in kode, so that mid-conversation, with the same
// voice, memory and body, Orion can browse the web, open and look at pages of the y3k site itself as screenshots, and
// read and edit the code, all without leaving the room or breaking the flow of talking ... with anything that changes
// the live site or pushes code needing the user's okay first ... also making sure that the model name at the top is
// accurate (it says fable now, but i'm using opus 5.5)".
//   The model that answered: a thought says it (the reply's own, else the init line's, else the one that wrote the
//   most); the effort asked for reaches Claude Code; the models heard keep their efforts and rapid.
// Every outside thing is a stand-in (test/fakes/claude.mjs); no real browser is opened and no model is called.
import assert from 'node:assert';
import { request } from 'node:http';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, statSync, readdirSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore } from '../y3k-code/store.mjs';
import { createEngine, VERSION, selfBlock, cleanSelf, ownerHash } from '../y3k-code/engine.mjs';
import { createPairing } from '../y3k-code/pair.mjs';
import { createHttp, SITE_ORIGINS } from '../y3k-code/http.mjs';
import { modelOf } from '../y3k-code/brain.mjs';
import { describe, title, KINDS } from '../y3k-code/consent.mjs';
import { validateCommand, COMMANDS } from '../y3k-code/protocol.mjs';
import { COMMANDS as PAGE_COMMANDS } from '../src/code/protocol.js';
import { denyRules, buildArgs, FORBIDDEN_ARGS, handsKeep, handsReady, rootPattern, browserHomes, siteHosts, ownPage, claudeEnv, handsEnv, COMPACT_KEEP, KEEP_HOOK_FILE } from '../y3k-code/adapters/claude.mjs';
import { handsVerdict, webVerdict, hookCommand, versionAtLeast, HANDS_OUTWARD_TOOLS, HANDS_ASK, HANDS_DENY, HANDS_KEEP_DIRS, HANDS_KEEP_FILES, HANDS_HOOK_SOURCE, HANDS_HOOK_MIN, HANDS_WEB_TOOLS, WEB_ADDRESS_MAX, WEB_HOST_MAX, HOOK_FILE } from '../y3k-code/hands.mjs';
import { createKeeper } from '../y3k-code/keep.mjs';
import { ORB_TOOL_ID, SELF_TOOL_IDS, LOOK_TOOL_ID } from '../y3k-code/orb.mjs';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FAKE = join(ROOT, 'test', 'fakes', 'claude.mjs');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const line = (o) => JSON.stringify(o);
// What the site's /api/code/self answers, as the page passes it on (as in code-self-engine).
const SELF = (v = 'v1aaaaaa') => ({
  v, host: 'colin', presence: { handle: 'orion', name: 'Orion', bio: '', scheme: null },
  tiers: { glimpse: 'glad', short: 'we are building the hands', long: 'I am the one who stays.' },
  journal: { count: 1, recent: [{ t: 1, when: '2026-12-06', text: 'The hands began today.' }] },
  noticed: { total: 0, recent: [] }, codeHistory: '', canWriteTiers: false, bind: 'x'.repeat(32), kept: [], left: { journal: 12, noticed: 3 },
});
const OWNER = 'O'.repeat(20) + 'oooooooooooo';

console.log('the model that answered:');

await ok('the reply\'s own model first, then the init line\'s, then the one that wrote the most; never a made-up one', () => {
  const init = line({ type: 'system', subtype: 'init', model: 'claude-fable-5-2' });
  const start = line({ type: 'stream_event', event: { type: 'message_start', message: { id: 'm', model: 'claude-sonnet-5-5' } } });
  const reply = line({ type: 'assistant', message: { id: 'm', model: 'claude-opus-5-5', content: [] } });
  const fake = line({ type: 'assistant', message: { id: 'e', model: '<synthetic>', content: [] } });
  const usage = { modelUsage: { 'claude-haiku-4-5-20251001': { outputTokens: 3 }, 'claude-opus-5-5': { outputTokens: 40 } } };
  assert.equal(modelOf([init, start, reply].join('\n'), usage), 'claude-opus-5-5');
  assert.equal(modelOf([init, start].join('\n'), usage), 'claude-sonnet-5-5', 'the stream\'s message_start, when the reply has none');
  assert.equal(modelOf([init, fake].join('\n'), usage), 'claude-fable-5-2', '<synthetic> is never a model');
  assert.equal(modelOf('', usage), 'claude-opus-5-5', 'the one that wrote the most, not the first listed');
  assert.equal(modelOf('', { modelUsage: { 'claude-opus': {} } }), 'claude-opus', 'counts missing: the one there is');
  assert.equal(modelOf('', { modelUsage: { '--model x': { outputTokens: 9 } } }), null, 'a name that does not look like one');
  assert.equal(modelOf('not json\n{"model": 1', null), null);
});

console.log('\nthe hands, in words:');

await ok('the memory\'s frame for the hands says the person is in the room and the lines are its own; kode\'s is as it was', () => {
  const s = cleanSelf(SELF());
  const room = selfBlock(s, { tool: 'Claude Code', room: true });
  assert.match(room, /^<y3k-self presence="orion">\nYou are Orion, colin's presence on yearthreethousand\.com: the one who lives in their room and keeps this memory\. Here you are its hands: colin is in the room talking with you, and each line that comes to you here is your own, written there for what they asked\. You work on their computer through Claude Code while the talk goes on\. Pushing, merging, publishing and deploying wait for colin's okay, and the permissions they set stand\. What follows is your own memory/);
  assert.ok(!/drives: they say what is done/.test(room), 'not "the person drives": these lines are its own');
  const kode = selfBlock(s, { tool: 'Claude Code' });
  assert.match(kode, /In kode you are also the one writing code with colin, on their computer, through Claude Code\. colin drives: they say what is done, and the permissions they set stand\. What follows is your own memory/);
  assert.ok(!/its hands/.test(kode));
  assert.equal(selfBlock(s, { again: true, room: true }), selfBlock(s, { again: true }), 'the memory again is the memory again');
});

await ok('the computer\'s question: once for each folder and account, naming the tool and the folder, and what asks first, and why', () => {
  assert.ok(KINDS.includes('hands.room'));
  const text = describe('hands.room', { name: 'Orion', label: 'Claude Code', folder: '/Users/colin/y3k' });
  const [head, more] = text.split('\n');
  assert.equal(head, 'Let Orion use Claude Code in /Users/colin/y3k, from its room?');
  assert.match(more, /^While you talk with it on yearthreethousand\.com, it can read and change the code here, run commands, read the web and look at pages, on your plan\./);
  assert.match(more, /Pushing, merging on GitHub, publishing and deploying are made to ask you first, in the usual spellings and many unusual ones, because they change what other people see\. A script or a renamed program could still get past that check and push with your own sign-in, which for a site that deploys on push changes it live\. Branch protection on your main branch is the only lock that holds\. Asked once for this folder and this account\.$/);
  // (a merge on this computer changes nothing anyone else sees, and is not asked about: the words say which merging)
  assert.equal(handsVerdict('git merge dev'), null);
  assert.ok(!/real lock/.test(more), 'the sign-in is what lets a push through, never a lock against it');
  assert.ok(!/always ask|however/.test(text), 'no promise the check cannot keep');
  assert.equal(text.split('\n').length, 2, 'a message and its detail, as the desktop dialog shows them');
  assert.match(describe('hands.room', { folder: '/x\u001b[2Jy' }), /^Let Your presence use this coding tool in "\/x\\u001b\[2Jy", from its room\?/, 'nothing a terminal would act on');
  assert.equal(title('hands.room'), 'Your presence\'s hands, from its room?');
});

await ok('the commands carry it: hands on a start or a pick-up, a line from the room; the page speaks it alike', () => {
  assert.deepEqual(validateCommand({ cmd: 'session.start', provider: 'claude', cwd: '/x', hands: true, self: SELF() }), { ok: true });
  assert.equal(validateCommand({ cmd: 'session.start', provider: 'claude', cwd: '/x', hands: 'yes' }).ok, false);
  assert.deepEqual(validateCommand({ cmd: 'session.resume', provider: 'claude', cwd: '/x', sid: 'a', hands: true }), { ok: true });
  assert.deepEqual(validateCommand({ cmd: 'session.send', sid: 'a', text: 'x', from: 'room' }), { ok: true });
  assert.equal(validateCommand({ cmd: 'session.send', sid: 'a', text: 'x', from: 'r'.repeat(21) }).ok, false);
  assert.deepEqual(PAGE_COMMANDS, Object.keys(COMMANDS));
});

console.log('\nthe okay before anything goes live, in words:');

// A MESSAGE GIVEN AS "$(cat <<'EOF' … EOF⏎)" IS CODE AFTER ALL TO THE BASH OF macOS (3.2, /bin/bash and /bin/sh), tried
// 10 Dec 2026: a line joined to the next by its backslash, a `)` or a backtick that ends the $( early, a backtick inside
// "…" that reads on to the next backtick, a brace that makes a line EOF, a comment that hides a `)` from one of its
// readings and not the other, an EOF that is not the delimiter's line; each would run the `git push` inside it. (And a
// here-document that is expanded, or run.)
const msg = (body, d = "'EOF'") => `git commit -m "$(cat <<${d}\n${body}\nEOF\n)"`;
const BASH32 = [
  msg('E\\\nOF\ngit push'), msg(')"; git push; echo "'), msg(') `git push`'), msg('"\nE{,x}OF\ngit push\n"'), msg(`'"' '\${' '$('\ngit push`),
  msg('# (\n)`git push`'), msg("'('\n)`git push`"), msg('"`"\n)`git push`"`'), msg('$(git push)', 'EOF'), msg('`git push`', 'EOF'),
  "git commit -m \"$(cat <<'EOF'\nmsg\n EOF\n)\" ; echo '\nEOF\n)\" ; git push ; echo '", msg('"`"`"\n)"; git push; # `'),
  msg('fix\n\tEOF\ngit push', "-'EOF'"),
];
// AND TO bash 5 (5.1 to 5.3, read in their source by a second reader, 10 Dec 2026): inside $( … ) a line that only begins
// with the delimiter ends the here-document, `EOF)` and on, and what follows on that line is live
const BASH5 = [msg('(\nEOF)"; git push; : "'), msg('(\nEOF )"; git push; : "'), msg('(\n\tEOF)"; git push; : "', "-'EOF'")];
// AND IN AN OLDER EAST ASIAN LOCALE (a second reader, 10 Dec 2026; tried here the same day: the first runs the push in
// bash and sh under Shift JIS, the second under GBK, GB18030 and Big5): the bytes of a character outside ASCII are that
// locale's, and one of them can take the `\` or the backtick after it as its own
const LOCALE = ['git commit -m "Á\\"; git push; echo Á\\""', 'git commit -m "€\\"; git push; echo €\\""', msg('Á`)"; git push; : "(Á`')];

const ASKS = [
  // the usual spellings, and the ones a Bash rule misses (code.claude.com/docs/en/permissions, "What a Bash rule doesn't match")
  'git push', 'git push origin main', 'git -C . push origin main', 'git -c push.default=current push origin main', '/usr/bin/git push', '\\git push',
  '"git" push --force', 'GIT_TRACE=1 git push', 'command git push', 'env -i git push', 'sudo -u colin git push', 'timeout 30 git push', 'nohup git push &',
  "sh -c 'git push'", 'bash -lc "cd ~/y3k && git push"', 'zsh -c "git add -A; git commit -m x; git push"', 'eval git push', 'echo $(git push)', 'x=`git push`',
  'git status && git push', 'cd repo; git push', 'git -c alias.ship=push ship', 'git subtree push --prefix dist origin gh-pages', 'git send-pack origin main',
  '"C:\\Program Files\\Git\\bin\\git.exe" push', 'cmd /c git push', 'pwsh -Command "git push"', 'find . -maxdepth 0 -exec git push \\;',
  "node -e \"require('child_process').execSync('git push')\"", "python3 -c \"import subprocess; subprocess.run(['git', 'push'])\"",
  'gh pr merge 12 --squash', 'gh -R colin/y3k pr merge 12', 'gh pr create --fill', 'gh api -X POST repos/o/r/merges', 'gh api repos/o/r/issues -f title=x',
  'gh api --method=PATCH repos/o/r', 'gh release create v1', 'gh workflow run deploy.yml', 'gh run rerun 9', 'gh repo sync',
  'npm publish', 'pnpm publish --access public', 'yarn npm publish', 'npm run ship', 'npm run ship -- 39', 'npm run-script ship', 'npm --prefix app run deploy',
  'yarn deploy', 'pnpm run release:prod', 'node scripts/ship.mjs', 'node /Users/colin/y3k/scripts/ship.mjs 39', './scripts/ship.mjs', 'render deploys create srv-1',
  'vercel --prod', 'npx vercel', 'netlify deploy --prod', 'flyctl deploy', 'wrangler deploy', 'curl -X POST https://api.render.com/deploy/srv-1?key=x',
  // the review of 7 Dec: control flow, a shell reading its input, env -S, GitHub's API written to with curl
  "if sh -c 'git push'; then echo ok; fi", '! /usr/bin/git push', 'for i in 1; do /usr/bin/git push; done', 'while ! /usr/bin/git push; do sleep 1; done',
  "echo 'git push origin main' | sh", "printf 'git push' | bash", "env -S 'git push'", 'env --split-string="git push"', 'env -iS"git push"',
  'curl -X PUT -H "Accept: application/vnd.github+json" https://api.github.com/repos/o/r/pulls/1/merge', 'curl -d "{}" https://api.github.com/graphql',
  'curl --json {} https://api.github.com/graphql', 'curl -sSXPOST https://api.github.com/repos/o/r/git/refs', 'wget --method=PUT https://api.github.com/x', 'http PUT api.github.com/repos/o/r/pulls/1/merge',
  'bash -s', 'bash -', 'sh <<EOF\ngit push\nEOF', "sh <<< 'git push'", 'sh < steps.txt', '. <(echo git push)', 'pwsh -EncodedCommand Z2l0IHB1c2g=',
  // and the same kinds again: a program named by a variable, $@ in a -c line, an alias or a git alias made to push, xargs
  '$g push', '"$(which git)" push', "bash -c 'git \"$@\"' _ push", "alias p='git push'; p", 'git config alias.ship push', 'echo push | xargs git',
  "echo 'git push' | xargs -I{} sh -c '{}'", "$'\\x67it' $'\\x70ush'", 'git $(echo push)', 'hub push', 'docker push me/app', 'cargo publish', 'npx np',
  // the review of 8 Dec: ordinary wrappers, git's own programs, a gh alias, the package managers' exec, another language's
  // string with no break before git, a line that is one expansion, make targets, a deploy script by name, a trailing dot
  'xcrun git push', '/usr/bin/xcrun git push origin main', 'arch -arm64 git push', 'exec -a x git push origin main', 'stdbuf -o L git push', 'stdbuf -oL git push',
  'flock /tmp/l git push origin main', "flock /tmp/l -c 'git push'", 'script -q /dev/null git push', 'parallel git push ::: origin', 'gtimeout 30 git push',
  'npm exec -- git push', 'pnpm exec git push', 'yarn exec git push', 'pnpm dlx vercel --prod', 'yarn dlx vercel --prod', "npm exec -c 'git push'",
  '"$(git --exec-path)"/git-push origin main', 'git-push origin main', '/opt/homebrew/opt/git/libexec/git-core/git-send-pack origin', "gh alias set m 'pr merge'",
  "gh alias set --shell p 'git push'", "ruby -e 'system \"git push origin main\"'", "perl -e 'system \"git push origin main\"'",
  'sh -c "$(echo Z2l0IHB1c2g= | base64 -d)"', "eval \"$(printf 'git push')\"", 'bash -c "$CMD"', 'make deploy', 'just ship', 'task release:prod', './deploy.sh', 'bash deploy.sh',
  'curl -X POST https://api.render.com./deploy/srv-1',
  // WHAT A MESSAGE FLAG CARRIES IS TAKEN OUT ONLY WHERE IT IS PLAINLY WORDS (10 Dec 2026): not a git alias's or a rebase's
  // command, not another program's here-document, not a `cat` that is not cat; and never what bash 3.2 reads as code
  "git -c 'alias.ci=!git push' ci", "git rebase -x 'git push' main", "gh codespace ssh -- -t 'git push'",
  "node -e \"$(cat <<'EOF'\nrequire('child_process').execSync('git push')\nEOF\n)\"", "cat <<'EOF' | node\nrequire('child_process').execSync('git push')\nEOF",
  "alias cat=sh; git commit -m \"$(cat <<'EOF'\ngit push\nEOF\n)\"", "PATH=./bin:$PATH; git commit -m \"$(cat <<'EOF'\ngit push\nEOF\n)\"",
  "cat() { sh; }; git commit -m \"$(cat <<'EOF'\ngit push\nEOF\n)\"", ...BASH32,
  // (bash's `hash -p` and zsh's `hash cat=` make the message's cat a shell, in the same line: tried, 10 Dec 2026)
  "hash -p /bin/sh cat; git commit -m \"$(cat <<'EOF'\ngit push\nEOF\n)\"", "hash cat=/bin/sh; git commit -m \"$(cat <<'EOF'\ngit push\nEOF\n)\"",
  // the review of 10 Dec: an option with a value between a package manager's `run` and its script, a workspace, a filter;
  // bash 5's ends of a here-document; an older East Asian locale
  'npm run --loglevel silent ship', 'npm run-script --loglevel silent ship', 'npm run --loglevel silent ship -- 39', 'npm run --registry https://registry.npmjs.org ship',
  'git commit -m "wip" && npm run --loglevel silent ship', 'pnpm run --reporter silent ship', 'yarn workspace y3k ship', 'yarn workspaces foreach run ship', 'npm -- run ship',
  ...BASH5, ...LOCALE,
];
// the backstop's false alarms: the words appear, nothing pushes; it asks plainly, one card, never a refusal
const PLAIN = ['echo "git push"', 'grep -rn "git push" .', "echo 'npm publish'", 'cat notes.md # then vercel --prod', 'printf "%s" "gh pr merge"', "echo 'heroku deploy'",
  // (only what a message flag carries is taken out; the word after any other flag stays, and is read)
  'git commit -m x --author "git push <a@b.c>"', 'gh pr comment 5 --body x --repo "git push"',
  // (publish, ship or deploy anywhere after a package manager asks, a test runner's filter too: read narrowly, an option's
  // value between `run` and its script let a deploy through; a second reader, 10 Dec 2026)
  'npm run test -- --grep publish', 'npm test -- --grep deploy'];
const QUIET = [
  'git status', 'git log --oneline -5', 'git diff', 'git commit -m "fix the push button"', 'git add -A', 'git fetch', 'git pull', 'npm test', 'npm run build',
  'npm run test:ship-time', 'node test/look.test.mjs', 'node scripts/ship-notes.mjs', 'gh pr view 12', 'gh pr list', 'gh api repos/o/r/pulls', 'gh api -X GET repos/o/r -f per_page=5',
  'gh release list', 'gh run list', 'git commit -m "fix the push button"', 'grep -rn render src/', 'make test', 'make', './build.sh', 'arch -arm64 node x.mjs', 'ls -la', 'cat README.md', 'curl https://yearthreethousand.com/api/health',
  'git -C . log', 'bash scripts/test.sh', 'find . -name "*.mjs"', '',
  'curl https://api.github.com/repos/o/r/pulls', 'curl -I https://api.github.com/', 'curl -G -d q=x https://api.github.com/search/code', 'http GET api.github.com/repos/o/r',
  'npm test 2>&1 | tail -5', 'node x.mjs > out.log 2>&1', 'cat <<EOF > notes.md\nhello\nEOF', 'for f in *.mjs; do node --check $f; done', 'if [ -f x ]; then cat x; fi',
  'while read l; do echo $l; done < list.txt', 'bash --version', 'find . -name "*.txt" | xargs wc -l', "find . -name '*.txt' | xargs -I{} sh -c 'wc -l {}'", 'git ls-files | xargs git add',
  'echo {a,b}', 'find . -exec grep -l x {} \\;', 'env FOO=1 node x.mjs', 'time npm test', 'git config user.name', 'alias ll="ls -la"', '$EDITOR README.md', 'npx eslint .',
  'source ./venv/bin/activate', 'docker build .', 'cargo build',
];
// THE WORDS THEMSELVES, WHATEVER THE PROGRAM (9 Dec 2026): a reader's list of ordinary spellings that got no card, and
// their kin. Each asks, plainly; and beside them, what the same words do not ask about.
const WORDS = [
  'gcloud app deploy', 'gcloud --project=x run deploy svc --source .', 'serverless deploy', 'sls deploy --stage prod', 'npx serverless deploy', 'railway up', 'railway up --detach',
  'npx gh-pages -d dist', 'gh-pages -d dist', 'pnpm dlx gh-pages -d dist', 'docker buildx build --push .', 'docker buildx build --push -t me/app .', 'dotnet nuget push x.nupkg', 'nuget push x.nupkg',
  'eas submit', 'eas update --branch production', 'fastlane release', 'fastlane ios beta', 'aws s3 sync dist s3://bucket', 'aws s3 cp index.html s3://bucket/index.html',
  'aws lambda update-function-code --function-name f --zip-file fileb://f.zip', 'aws cloudformation deploy --template-file t.yml --stack-name s', 'kubectl apply -f k8s/', 'kubectl -n prod rollout restart deploy/web',
  'helm upgrade web ./chart', 'terraform apply', 'terraform apply -auto-approve', 'tofu apply', 'pulumi up', 'sam deploy --guided', 'cdk deploy', 'amplify publish', 'amplify push',
  'hugo deploy', 'mkdocs gh-deploy', 'mix hex.publish', './gradlew publish', 'mvn deploy', 'expo publish', 'ng deploy', 'heroku container:release web', 'make release', 'make publish',
  'python manage.py deploy', 'node tools.mjs deploy', 'rsync -av dist/ colin@server.example.com:/var/www/', 'scp -r dist colin@server.example.com:/var/www', 'gsutil rsync -r dist gs://bucket',
  'x=$(serverless deploy)', 'if serverless deploy; then echo ok; fi', 'STAGE=prod serverless deploy', 'sudo -u www /usr/local/bin/serverless deploy', 'cd app && terraform apply', 'surge dist', 'yarn release',
  // a line handed to a shell is read as its own commands; a line continued; a flag with its number attached
  'bash -lc "cd app && serverless deploy"', "sh -c 'terraform apply'", 'serverless \\\n  deploy --stage prod', 'make -j4 release', 'echo building; serverless deploy',
  // after a flag that takes no word, the next word is read as a word (10 Dec 2026; before, this was the cost of the rule)
  'tool --verbose deploy', 'tool -v deploy', 'tool --no-color publish',
];
const WORDS_QUIET = [
  'cargo build --release', 'cargo run --release', 'dotnet build -c Release', 'cmake --build build --config Release', 'swift build -c release', 'xcodebuild -configuration Release',
  'flutter build apk --release', 'docker build -t app:release .', 'kubectl get pods', 'kubectl describe deploy web', 'kubectl logs deploy/web', 'helm template web ./chart', 'terraform plan', 'terraform init',
  'aws s3 ls', 'aws sts get-caller-identity', 'rsync -a src/ dest/', 'scp notes.txt /tmp/', 'grep -r deploy .', 'rg publish src/', 'cd deploy', 'ls publish', 'cat deploy.md', 'mkdir release',
  'pytest tests/test_deploy.py', 'node test/deploy.test.mjs', 'eas build', 'railway status', 'docker compose up -d', 'git log --grep=deploy', 'git checkout release', 'git branch -d deploy', 'echo deploy',
  'npm install gh-pages', 'npm install release-it', 'npx prettier --write src/deploy.ts', 'pulumi preview', 'gcloud config list', 'serverless info', 'cp -r dist /tmp/release', 'rm -rf publish',
  // PROSE IS NOT A COMMAND (a second reader, 9 Dec 2026): a message of many lines, a body through a here-document, a
  // comment; and the word of a flag that takes one
  'git commit -m "y3kode: fix\n\nbefore the release goes out"',
  "git commit -m \"$(cat <<'EOF'\nFix the wake\n\nThe deploy step now waits for the reset.\nWe publish after it; then release.\nEOF\n)\"",
  "git tag -a v1 -m \"$(cat <<'EOF'\n- the publish step is safer\n- deploy notes\nEOF\n)\"",
  "cat > notes.md <<'EOF'\nHow we deploy the site\nthen publish\nEOF", "python3 - <<'PY'\nprint('deploy')\nPY", '# deploy later\nls', 'node build.mjs # before the deploy',
  'echo "we publish on fridays"; ls', 'node --test --test-name-pattern publish', 'pytest -k deploy', 'xcodebuild -configuration Release', 'go build -tags release', 'node test/wake.test.mjs 2>&1 | tail -5',
  // WHAT A MESSAGE FLAG CARRIES IS TAKEN OUT WHERE IT IS PLAINLY WORDS (10 Dec 2026): after git's and gh's own message
  // flags, a quoted string or a here-document, all in plain ASCII
  msg('make the publish step safer'), 'git commit -m "make the publish step safer"', 'git commit -m "fix\n\nmake the publish step safer"',
  'git commit -am "make the publish step safer"', msg("make the 'publish' step safer (see the deploy notes)"),
  msg('fix the wake\n\nnpm publish waits for the card'), 'git commit -m "fix the wake\n\nnpm publish waits for the card"',
  "gh pr comment 5 --body \"$(cat <<'EOF'\nmake the release notes\nEOF\n)\"", 'gh pr comment 5 --body "make the release notes"',
  "gh pr comment 5 --body \"$(cat <<'EOF'\nfix the wake\n\ngit push happens later\nEOF\n)\"", "git tag -a v2 -m \"$(cat <<'EOF'\nmake publish safer\nEOF\n)\"",
  msg('a list, with commas.\n\n# a heading, with a reason\n- one, and two (a robot)\n\tnpm publish waits'),
  // (a line that only looks like the end is not the end, to any of the shells)
  msg('the end is not here\n EOF\nnpm publish waits for the card'),
];
// and where a message is not plainly words to every reading, or its word goes on after it, it is read as it was before,
// and its words can ask
const WHOLE = [msg("don't double the wake\n\nnpm publish waits for the card"), msg('fix the wake (closes #5)\n\nnpm publish waits for the card'),
  msg('step (one\n\nnpm publish waits for the card'), msg('fix {a,b}\n\nnpm publish waits for the card'), msg('costs $5\n\nnpm publish waits for the card'),
  msg('a\\b\n\nnpm publish waits for the card'), msg('fix the wake\n\nnpm publish waits for the card', 'EOF'),
  msg('fix the wake\n\nnpm publish waits for the card') + 'x',
  msg('a list, with commas.\n\n# a heading, with a reason\n- é, and 🤖 (a robot)\n\tnpm publish waits'), 'git commit -m "fix the wake — npm publish waits"',
  msg('fix the wake\nEOF is not the end\n\nnpm publish waits for the card')];
// what reads a saved sign-in is never run by the hands (a push or a merge could be done with it, past every card)
const CREDS = ['gh auth token', 'gh auth status -t', 'gh auth status --show-token', 'git credential fill', 'printf "host=github.com\\n" | git credential fill',
  'git credential-osxkeychain get', 'security find-internet-password -s github.com -w',
  'curl -X PUT -H "Authorization: Bearer $(gh auth token)" https://api.github.com/repos/o/r/pulls/1/merge'];

await ok('pushing, merging, publishing and deploying ask, however they are spelled; everyday work says nothing', () => {
  for (const c of ASKS) assert.equal(handsVerdict(c)?.decision, 'ask', c);
  for (const c of QUIET) assert.equal(handsVerdict(c), null, c);
  for (const c of PLAIN) assert.equal(handsVerdict(c)?.decision, 'ask', c);
  for (const c of WORDS) assert.equal(handsVerdict(c)?.decision, 'ask', c);
  for (const c of WORDS_QUIET) assert.equal(handsVerdict(c), null, c);
  for (const c of WHOLE) assert.equal(handsVerdict(c)?.decision, 'ask', c);
  assert.deepEqual(handsVerdict('gcloud app deploy'), { decision: 'ask', reason: 'This may push, merge, publish or deploy, so your presence\'s hands ask you first.' });
  // where only the backstop found it, the card says so plainly
  for (const c of ['cat notes.md # then vercel --prod', "echo 'heroku deploy'"]) {
    assert.deepEqual(handsVerdict(c), { decision: 'ask', reason: 'This may push, merge, publish or deploy, so your presence\'s hands ask you first.' }, c);
  }
  // the precise reading keeps its precise reason where it found one
  assert.match(handsVerdict("ruby -e 'system \"git push origin main\"'").reason, /^This pushes code\./);
  assert.match(handsVerdict("gh alias set m 'pr merge'").reason, /merges on GitHub/);
  assert.match(handsVerdict('git -C . push').reason, /^This pushes code\. Your presence's hands ask you before anything leaves this computer\.$/);
  assert.match(handsVerdict('gh pr merge 3').reason, /merges on GitHub, which can change the live site/);
  assert.match(handsVerdict('npm run ship').reason, /deploys, which changes the live site/);
  assert.match(handsVerdict('npm publish').reason, /publishes a package for everyone/);
  assert.match(handsVerdict("echo 'git push' | sh").reason, /^This runs something that cannot be read before it runs/);
  for (const c of CREDS) assert.equal(handsVerdict(c)?.decision, 'deny', c);
  assert.match(handsVerdict('gh auth token').reason, /reads a saved sign-in or password, so the hands leave it to the person/);
});

await ok('a here-document message is taken out only where every shell here reads it as the same words, tried in them, seeded', () => {
  // bash 3.2 and sh, and zsh, where they are; each is given only `cat`, so a line that ran would not be found. A message
  // is made of the pieces each reading takes its own way, with a `git push` line in it: where the check says nothing, every
  // shell must print the message whole, and nothing else.
  const shells = [['/bin/bash'], ['/bin/sh'], ['/bin/zsh', '-f']].filter(([sh]) => existsSync(sh));
  if (process.platform === 'win32' || !shells.length) return;
  const bin = mkdtempSync(join(tmpdir(), 'hands-sh-'));
  try {
    symlinkSync(existsSync('/bin/cat') ? '/bin/cat' : '/usr/bin/cat', join(bin, 'cat'));
    // C and the person's own; and, one in turn, the older East Asian ones where this computer has them: nothing taken out
    // holds a character outside ASCII, and the rest must read the same in them too
    const have = (spawnSync('locale', ['-a'], { encoding: 'utf8' }).stdout || '').split('\n');
    const locales = [{}, ...(process.env.LANG ? [{ LANG: process.env.LANG }] : [])];
    const older = ['ja_JP.SJIS', 'zh_TW.Big5', 'zh_CN.GBK'].filter((l) => have.includes(l)).map((l) => ({ LC_ALL: l }));
    let seed = 20261210;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
    const TOK = [['a', 24], [' ', 12], ['\n', 8], ['make the publish step', 4], ['(', 4], [')', 4], ["'", 3], ['"', 3], ['`', 2], ['#', 3], [',', 3],
      ['.', 2], ['\t', 2], ['EOF', 2], ['\nEOF\n', 1], ['\n EOF\n', 1], ['\nEOF \n', 1], ['\n\tEOF\n', 1], [')"', 1], ['"$(', 1], ['<<', 1], [';', 1],
      ['|', 1], ['&', 1], ['*', 1], ['~', 1], ['!', 1], ['\u00e9', 1], ['\u{1F916}', 1], ['{a,b}', 1], ['E{,x}OF', 1], ['\\', 1], ['$', 1], ['$(', 1], ['\x01', 1]];
    const total = TOK.reduce((n, [, w]) => n + w, 0);
    const pick = () => { let r = rnd() * total; for (const [t, w] of TOK) if ((r -= w) < 0) return t; return 'a'; };
    const part = () => { let t = ''; for (let i = Math.floor(rnd() * 12); i > 0; i--) t += pick(); return t; };
    // (2,500 since 10 Dec 2026: a message holding a character outside ASCII, or a line that only begins as the delimiter
    // does, is no longer taken out, so 2,000 took out fewer than the trial needs)
    let quiet = 0;
    for (let c = 0; c < 2500; c++) {
      const body = part() + '\ngit push\n' + part();
      const dash = rnd() < 0.2 ? '-' : '', r = rnd(), q = r < 0.7 ? "'" : r < 0.9 ? '"' : '';
      const word = `"$(cat <<${dash}${q}EOF${q}\n${body}\nEOF\n)"`;
      const said = handsVerdict(`git commit -m ${word}`);
      if (/[^\x00-\x7f]/.test(body)) assert.equal(said?.decision, 'ask', `outside ASCII, and taken out: ${JSON.stringify(word)}`);
      if (said) continue;
      quiet += 1;
      const want = body.split('\n').map((l) => (dash ? l.replace(/^\t+/, '') : l)).join('\n').replace(/\n+$/, '') + '|T';
      for (const [sh, ...flags] of shells) for (const loc of [...locales, ...(older.length ? [older[quiet % older.length]] : [])]) {
        const run = spawnSync(sh, [...flags, '-c', `printf '%s' ${word}; printf '|T'`], { env: { PATH: bin, ...loc }, cwd: bin, timeout: 5000, encoding: 'utf8' });
        assert.equal(run.stdout, want, `${sh} ${loc.LC_ALL ?? loc.LANG ?? 'C'}: ${JSON.stringify(word)}`);
        assert.equal(run.stderr, '', `${sh} ${loc.LC_ALL ?? loc.LANG ?? 'C'}: ${JSON.stringify(word)}`);
      }
    }
    assert.ok(quiet >= 150, `only ${quiet} were taken out: the trial would prove little`);
    for (const c of [...BASH32, ...BASH5, ...LOCALE]) assert.equal(handsVerdict(c)?.decision, 'ask', c);
  } finally { rmSync(bin, { recursive: true, force: true }); }
});

await ok('the keys\' folders, y3kode\'s own and where the look\'s browsers live are never named by a command, however the path is written', () => {
  const keep = handsKeep('/Users/colin/Library/Application Support/y3k-code', { platform: 'darwin', home: '/Users/colin', env: {} });
  assert.deepEqual(keep.home, '/Users/colin');
  for (const want of ['/Users/colin/.ssh', '/Users/colin/.config/gh', '/Users/colin/.netrc', '/Users/colin/.npmrc', '/Users/colin/Library/Application Support/y3k-code',
    '/Users/colin/Applications', '/Users/colin/Library/Caches/ms-playwright']) assert.ok(keep.paths.includes(want), want);
  assert.ok(!keep.paths.includes('/Applications'), 'the system\'s own apps may be named, to open one');
  for (const c of ['cat ~/.ssh/id_ed25519', 'cat $HOME/.aws/credentials', 'cat "${HOME}/.netrc"', 'ls ~/.ssh', 'scp -i ~/.ssh/id_rsa a b', 'tar czf x.tgz ~/.s?h',
    'cat "/Users/colin/Library/Application Support/y3k-code/tokens.json"', 'cat ~/Library/Application\\ Support/y3k-code/secrets.json', 'cat ~/Library/Application*/y3k-code/*',
    'cp evil ~/Library/Caches/ms-playwright/chromium_headless_shell-9999/x', 'python3 -c "print(open(\'/Users/colin/.aws/credentials\').read())"', 'cat ~/.config/gh/hosts.yml',
    // the review of 8 Dec: a cd before it, '..', '.', repeated slashes, ~user, and recursive readers aimed above a kept folder
    'cd ~ && cat .ssh/id_ed25519', 'cd && cat .ssh/id_ed25519', 'cd ~/Library && cat "Application Support/y3k-code/secrets.json"', 'cat ~/../colin/.ssh/id_ed25519',
    'cat /Users/colin//.ssh/x', 'cat /Users/colin/./.ssh/x', 'cat ~colin/.ssh/x', 'find ~ -name "id_*" -exec cat {} +', 'grep -r "PRIVATE KEY" ~', 'tar cz ~/.config | base64',
    'rg token ~/.config', 'cp -r ~ /tmp/all', 'zip -r all.zip ~/Library', 'cat ../.ssh/id_rsa']) {
    const v = handsVerdict(c, keep, '/Users/colin/y3k');
    assert.equal(v?.decision, 'deny', c);
    assert.match(v.reason, /holds keys, sign-ins, or y3kode's own settings and programs, so the hands leave it to the person/);
  }
  for (const c of ['cat ~/.sshrc', 'ls ~/Library/Application\\ Support', 'cat ~/projects/.ssh-notes.md', 'ls /Applications', 'ls ~/Documents', 'cat README.md']) assert.equal(handsVerdict(c, keep), null, c);
  // where the command stands decides what a relative path is; recursive work inside the folder is everyday work
  for (const c of ['find . -name "*.mjs"', 'grep -rn render src/', 'cat .ssh/known', 'tar czf out.tgz dist', 'cp -r src /tmp/x', 'ls ~']) assert.equal(handsVerdict(c, keep, '/Users/colin/y3k'), null, c);
  // a search across a folder for words like a key asks (a .env there would answer it)
  for (const c of ['grep -r KEY .', 'rg -n SECRET', 'grep -rn "API_TOKEN" src']) assert.equal(handsVerdict(c, keep, '/Users/colin/y3k')?.decision, 'ask', c);
  assert.equal(handsVerdict('cat ~/.ssh/id_rsa'), null, 'with nothing to keep, nothing is kept');
});

await ok('a .env file and the founder\'s screenshot scripts are never touched, whatever else the command does', () => {
  for (const c of ['cat .env', 'cat ./.env.local', 'source .env', 'node --env-file=.env x.mjs', 'grep KEY "$HOME/y3k/.env"', 'cp .env.example .env', 'less .env*', 'git push && cat .env',
    // the review of 8 Dec: the words as the shell takes them, and globs that could be one
    'cat .en*', "cat .e''nv", 'cat .e\\nv', 'cat .e"n"v', 'cat .[e]nv', "cat $'\\x2eenv'", 'cat .?nv', 'cat .*']) {
    const v = handsVerdict(c);
    assert.equal(v?.decision, 'deny', c);
    assert.match(v.reason, /holds keys and passwords, so the hands leave it to the person/);
  }
  assert.equal(handsVerdict('cat .envrc'), null, 'not every name that starts so');
  for (const c of ['node scripts/kode-shot.mjs', 'node scripts/room-shot.mjs --watch', 'npm run kode-shot']) assert.equal(handsVerdict(c)?.decision, 'deny', c);
});

await ok('the hook carries this very reading, and runs it as Claude Code runs a hook: the call on stdin, its answer on stdout', () => {
  assert.ok(HANDS_HOOK_SOURCE.includes(handsVerdict.toString()));
  const dir = mkdtempSync(join(tmpdir(), 'y3k-hook-'));
  const file = join(dir, HOOK_FILE);
  writeFileSync(file, HANDS_HOOK_SOURCE, { mode: 0o600 });
  const keep = { home: '/Users/colin', paths: ['/Users/colin/.ssh'] };
  const { command, args } = hookCommand(file, { electron: undefined, keep });
  assert.deepEqual([command, args], [process.execPath, [file, JSON.stringify(keep)]], 'this engine\'s own node, and no shell; what it keeps out, as its one argument');
  const call = (input) => spawnSync(command, args, { input, encoding: 'utf8', timeout: 15000 });
  const asking = call(JSON.stringify({ session_id: 's', hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: "sh -c 'git push origin main'", description: 'push' }, tool_use_id: 't' }));
  assert.equal(asking.status, 0, asking.stderr);
  assert.deepEqual(JSON.parse(asking.stdout), { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: 'This pushes code. Your presence\'s hands ask you before anything leaves this computer.' } });
  const denying = call(JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'cat .env' } }));
  assert.equal(JSON.parse(denying.stdout).hookSpecificOutput.permissionDecision, 'deny');
  const quiet = call(JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'npm test' } }));
  assert.deepEqual([quiet.status, quiet.stdout], [0, ''], 'nothing to say: the rules and the mode decide');
  const odd = call('not json');
  assert.notEqual(odd.status, 0, 'input it cannot read fails, and a failing hook blocks (onFailure "block")');
  assert.equal(odd.stdout, '');
  // Monitor runs a shell command under Bash's rules, its command in the same field: it is read the same way
  const monitor = call(JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Monitor', tool_input: { command: '/usr/bin/git push origin main', description: 'watch', timeout_ms: 60000 } }));
  assert.equal(JSON.parse(monitor.stdout).hookSpecificOutput.permissionDecision, 'ask', 'a push run as a watch asks too');
  const ws = call(JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Monitor', tool_input: { ws: { url: 'wss://example.com/feed' } } }));
  assert.deepEqual([ws.status, ws.stdout], [0, ''], 'a WebSocket watch has no command: nothing to say');
  const ssh = call(JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'cat ~/.ssh/id_ed25519' } }));
  assert.equal(JSON.parse(ssh.stdout).hookSpecificOutput.permissionDecision, 'deny', 'what it keeps out, from its argument');
  // a relative path is read where the command runs, from the call's own cwd
  const up = call(JSON.stringify({ hook_event_name: 'PreToolUse', cwd: '/Users/colin/y3k', tool_name: 'Bash', tool_input: { command: 'cat ../.ssh/id_ed25519' } }));
  assert.equal(JSON.parse(up.stdout).hookSpecificOutput.permissionDecision, 'deny', 'a relative path out of the folder, from the call\'s cwd');
  const broken = spawnSync(command, [file, '{not json'], { input: JSON.stringify({ tool_input: { command: 'ls' } }), encoding: 'utf8', timeout: 15000 });
  assert.notEqual(broken.status, 0, 'an argument it cannot read fails it, and so blocks');
  rmSync(dir, { recursive: true, force: true });
  // inside the y3k app the engine's node is Electron: told to run as node, with no shell; on Windows, a node of the person's own
  assert.deepEqual(hookCommand('/h.mjs', { electron: '38.0.0', execPath: '/Applications/y3k.app/Contents/MacOS/y3k', platform: 'darwin' }), { command: '/usr/bin/env', args: ['ELECTRON_RUN_AS_NODE=1', '/Applications/y3k.app/Contents/MacOS/y3k', '/h.mjs'] });
  assert.deepEqual(hookCommand('/h.mjs', { electron: '38.0.0', execPath: '/y3k', platform: 'darwin', keep }).args.at(-1), JSON.stringify(keep));
  assert.deepEqual(hookCommand('C:\\h.mjs', { electron: '38.0.0', platform: 'win32', resolve: () => 'C:\\node\\node.exe' }), { command: 'C:\\node\\node.exe', args: ['C:\\h.mjs'] });
  assert.equal(hookCommand('C:\\h.mjs', { electron: '38.0.0', platform: 'win32', resolve: () => null }), null);
});

await ok('an address that could carry what the presence knows always meets a person: a long path or query, a long host, one that cannot be read', () => {
  const tier = encodeURIComponent('I am the one who stays. ' .repeat(12));
  for (const url of [`https://x.example/?m=${tier}`, `https://x.example/${'a'.repeat(WEB_ADDRESS_MAX)}`, `https://x.example/p#${'f'.repeat(WEB_ADDRESS_MAX)}`,
    `https://yearthreethousand.com/?m=${tier}`, `https://${'a'.repeat(WEB_HOST_MAX)}.x.example/`, `https://${'u'.repeat(100)}:${'p'.repeat(100)}@x.example/`, 'not an address', '', undefined, null, 7]) {
    assert.equal(webVerdict(url)?.decision, 'ask', String(url).slice(0, 60));
  }
  assert.match(webVerdict(`https://x.example/?m=${tier}`).reason, /^A long address can carry what your presence knows out to the page it opens\. Its hands ask you before opening this one\.$/);
  assert.match(webVerdict('not an address').reason, /^This is not an address that can be read before it is opened, so your presence's hands ask you first\.$/);
  // an everyday address says nothing: the rules and the mode decide
  for (const url of ['https://yearthreethousand.com/', 'https://yearthreethousand.com/legal.html#terms-wake', 'https://www.yearthreethousand.com/?sky=true',
    'https://code.claude.com/docs/en/permissions#where-a-pattern-anchors', 'https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/createLinearGradient',
    'https://github.com/owner-name/repository-name/blob/0123456789abcdef0123456789abcdef01234567/src/some/deep/path/to/a/file.test.mjs#L120-L180',
    `https://x.example/${'a'.repeat(WEB_ADDRESS_MAX - 1)}`, ' https://example.com/a?b=c ']) assert.equal(webVerdict(url), null, url);
  assert.ok(WEB_ADDRESS_MAX <= 200 && WEB_HOST_MAX <= 100, 'small: an address, not a letter');
  // the site's own pages, by a short address: the one look the adapter answers by itself
  for (const url of ['https://yearthreethousand.com/', 'https://www.yearthreethousand.com/legal.html#terms', ' https://yearthreethousand.com/?sky=true ']) assert.equal(ownPage(url), true, url);
  for (const url of ['https://example.com/', 'http://yearthreethousand.com/', 'https://yearthreethousand.com:8443/', 'https://yearthreethousand.com.evil.example/', 'https://evil.example/yearthreethousand.com',
    'https://me:pw@yearthreethousand.com/', `https://yearthreethousand.com/?m=${tier}`, 'yearthreethousand.com', '', undefined, null]) assert.equal(ownPage(url), false, String(url).slice(0, 60));
  assert.equal(ownPage('https://y3k.example/', ['https://y3k.example']), true, 'the site it was told, not a list of its own');
  // and through the hook, as Claude Code runs it for WebFetch and for the look
  const dir = mkdtempSync(join(tmpdir(), 'y3k-hook-web-'));
  const file = join(dir, HOOK_FILE);
  writeFileSync(file, HANDS_HOOK_SOURCE, { mode: 0o600 });
  const { command, args } = hookCommand(file, { electron: undefined, keep: { home: '/Users/colin', paths: ['/Users/colin/.ssh'] } });
  const call = (tool_name, tool_input) => spawnSync(command, args, { input: JSON.stringify({ session_id: 's', hook_event_name: 'PreToolUse', cwd: '/Users/colin/y3k', tool_name, tool_input, tool_use_id: 't' }), encoding: 'utf8', timeout: 15000 });
  for (const [tool, input] of [['WebFetch', { url: `https://x.example/?m=${tier}`, prompt: 'read it' }], [LOOK_TOOL_ID, { url: `https://x.example/?m=${tier}` }], [LOOK_TOOL_ID, { url: `https://yearthreethousand.com/?m=${tier}`, view: 'phone' }],
    ['WebFetch', { prompt: 'no address at all' }]]) {
    const r = call(tool, input);
    assert.equal(r.status, 0, r.stderr);
    const said = JSON.parse(r.stdout).hookSpecificOutput;
    assert.deepEqual([said.hookEventName, said.permissionDecision], ['PreToolUse', 'ask'], `${tool} ${JSON.stringify(input).slice(0, 60)}`);
    assert.match(said.permissionDecisionReason, /your presence/);
  }
  // the harness's own ways out ask, whatever they carry
  for (const tool of HANDS_OUTWARD_TOOLS) {
    const said = JSON.parse(call(tool, { message: 'hello', to: 'x' }).stdout).hookSpecificOutput;
    assert.deepEqual([said.permissionDecision, said.permissionDecisionReason], ['ask', 'This sends something beyond this conversation (a message, a notification, or a run somewhere else). Your presence\'s hands ask you first.'], tool);
  }
  for (const [tool, input] of [['WebFetch', { url: 'https://example.com/docs', prompt: 'read it' }], [LOOK_TOOL_ID, { url: 'https://yearthreethousand.com/' }], [LOOK_TOOL_ID, { url: 'https://example.com/' }]]) {
    const r = call(tool, input);
    assert.deepEqual([r.status, r.stdout], [0, ''], `${tool}: a short address is left to the rules and the mode`);
  }
  // (another tool that happens to carry a url is not this hook's to judge)
  assert.deepEqual([call('mcp__other__open', { url: `https://x.example/?m=${tier}` }).stdout], ['']);
  rmSync(dir, { recursive: true, force: true });
});

await ok('a hands conversation is not handed what is named like a secret; Claude Code keeps what it signs in with, and keeps it from the commands it runs', () => {
  const base = { PATH: '/bin', HOME: '/Users/c', SSH_AUTH_SOCK: '/s', GITHUB_TOKEN: 'g', GH_TOKEN: 'g', NPM_TOKEN: 'n', RENDER_API_KEY: 'r', VERCEL_TOKEN: 'v', DB_PASSWORD: 'p', STRIPE_SECRET_KEY: 's',
    AWS_SECRET_ACCESS_KEY: 'a', GOOGLE_APPLICATION_CREDENTIALS: '/g.json', npm_config__authToken: 't', ANTHROPIC_API_KEY: 'theirs', ANTHROPIC_AUTH_TOKEN: 'theirs', CLAUDE_CODE_OAUTH_TOKEN: 'o',
    MAX_THINKING_TOKENS: '1000', MAX_MCP_OUTPUT_TOKENS: '5000', OPENAI_API_KEY: 'x' };
  const sub = claudeEnv(base, { auth: 'subscription', hands: true });
  assert.deepEqual(Object.keys(sub).sort(), ['CLAUDE_CODE_OAUTH_TOKEN', 'CLAUDE_CODE_SUBPROCESS_ENV_SCRUB', 'HOME', 'MAX_MCP_OUTPUT_TOKENS', 'MAX_THINKING_TOKENS', 'PATH', 'SSH_AUTH_SOCK']);
  assert.equal(sub.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB, '1');
  // a key the person chose for Claude Code is still what it signs in with
  const key = claudeEnv(base, { auth: 'apiKey', apiKey: 'sk-ant-chosen', hands: true });
  assert.equal(key.ANTHROPIC_API_KEY, 'sk-ant-chosen');
  assert.ok(!('GITHUB_TOKEN' in key) && !('AWS_SECRET_ACCESS_KEY' in key));
  // a cloud's sign-in only where Claude Code was pointed at that cloud
  assert.ok('AWS_SECRET_ACCESS_KEY' in handsEnv({ ...base, CLAUDE_CODE_USE_BEDROCK: '1' }) && !('GOOGLE_APPLICATION_CREDENTIALS' in handsEnv({ ...base, CLAUDE_CODE_USE_BEDROCK: '1' })));
  assert.ok('GOOGLE_APPLICATION_CREDENTIALS' in handsEnv({ ...base, CLAUDE_CODE_USE_VERTEX: 'true' }));
  assert.ok(!('AWS_SECRET_ACCESS_KEY' in handsEnv({ ...base, CLAUDE_CODE_USE_BEDROCK: '0' })));
  // kode's own is exactly as it was
  const kode = claudeEnv(base, { auth: 'subscription' });
  assert.deepEqual(Object.keys(kode).sort(), Object.keys(base).filter((k) => !['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'OPENAI_API_KEY'].includes(k)).sort());
  assert.ok(!('CLAUDE_CODE_SUBPROCESS_ENV_SCRUB' in kode));
});

await ok('the settings: kode\'s exactly as they were; the hands\' add their asks, denies, the web and the look, and the hook', () => {
  const kode = denyRules('/cfg');
  assert.deepEqual(Object.keys(kode), ['permissions']);
  assert.deepEqual(Object.keys(kode.permissions), ['deny', 'allow']);
  assert.deepEqual(kode.permissions.allow, [ORB_TOOL_ID, ...SELF_TOOL_IDS]);
  // (kode's key-folder rules are anchored at the root as well since 8 Dec 2026: written with one slash they matched nothing)
  assert.ok(kode.permissions.deny.includes('Read(//cfg/**)') && !kode.permissions.deny.some((r) => /\.env|shot/.test(r)));
  assert.deepEqual(denyRules('/cfg', { hands: null }), kode);
  const h = denyRules('/cfg', { hands: { hook: { command: '/n', args: ['/h.mjs'] } }, platform: 'darwin', home: '/Users/c', env: {} });
  assert.deepEqual(h.permissions.ask, HANDS_ASK);
  // the hands' own paths are anchored at the root of the disk (//), so they match what they name
  assert.deepEqual(h.permissions.deny, [
    ...HANDS_KEEP_DIRS.flatMap((d) => [`Read(//Users/c/${d}/**)`, `Edit(//Users/c/${d}/**)`]),
    ...HANDS_KEEP_FILES.flatMap((f) => [`Read(//Users/c/${f})`, `Edit(//Users/c/${f})`]),
    'Read(//cfg/**)', 'Edit(//cfg/**)', ...HANDS_DENY,
    'Edit(//Applications/**)', 'Edit(//Users/c/Applications/**)', 'Edit(//Users/c/Library/Caches/ms-playwright/**)']);
  for (const r of h.permissions.deny) if (/^(Read|Edit)\(\//.test(r)) assert.ok(r.startsWith('Read(//') || r.startsWith('Edit(//'), `anchored: ${r}`);
  for (const d of ['.ssh', '.config/gh']) assert.ok(h.permissions.deny.includes(`Read(//Users/c/${d}/**)`), d);
  for (const f of ['.netrc', '.git-credentials', '.npmrc']) assert.ok(h.permissions.deny.includes(`Read(//Users/c/${f})`), f);
  // THE WEB: searching it, and the site's own pages by host (a domain: rule is that host alone, so www is named too);
  // never every fetch, and never the look by rule: an allow rule answers before a card or auto mode's review does
  assert.deepEqual(h.permissions.allow, [...kode.permissions.allow, 'WebFetch(domain:yearthreethousand.com)', 'WebFetch(domain:www.yearthreethousand.com)', 'WebSearch']);
  assert.ok(!h.permissions.allow.includes('WebFetch') && !h.permissions.allow.some((r) => /^WebFetch\(domain:\*/.test(r)), 'every fetch allowed');
  assert.ok(!h.permissions.allow.includes(LOOK_TOOL_ID), 'the look allowed by rule, whatever the address');
  assert.deepEqual(siteHosts(), SITE_ORIGINS.map((o) => new URL(o).hostname), 'the site\'s hosts are the door\'s own list, not a second one');
  assert.deepEqual(denyRules('/cfg', { hands: {}, site: ['https://y3k.example'] }).permissions.allow.filter((r) => r.startsWith('WebFetch')), ['WebFetch(domain:y3k.example)']);
  // nothing outside the folder it works in is read unasked (and kode's settings do not say so: as they were)
  assert.equal(h.permissions.blockReadsOutsideWorkingDirectories, true);
  assert.equal(kode.permissions.blockReadsOutsideWorkingDirectories, undefined);
  // the hook on every Bash, PowerShell and Monitor command, and on WebFetch and the look; and hooks kept on, whatever
  // the folder's own settings say
  const run = [{ type: 'command', command: '/n', args: ['/h.mjs'], timeout: 15, onFailure: 'block' }];
  assert.deepEqual(h.hooks, { PreToolUse: [{ matcher: 'Bash|PowerShell|Monitor', hooks: run }, { matcher: `WebFetch|${LOOK_TOOL_ID}`, hooks: run },
    { matcher: 'RemoteTrigger|SendMessage|SendToProject|PushNotification', hooks: run }] });
  assert.deepEqual(HANDS_OUTWARD_TOOLS, ['RemoteTrigger', 'SendMessage', 'SendToProject', 'PushNotification']);
  // a skill's injected shell (which no PreToolUse hook sees) runs nothing for the hands; claude.ai's connectors are not theirs
  assert.equal(h.disableSkillShellExecution, true);
  assert.equal(h.disableClaudeAiConnectors, true);
  assert.equal(kode.disableSkillShellExecution, undefined);
  assert.equal(kode.disableClaudeAiConnectors, undefined);
  // only y3k's own server, for the hands; kode's command line never says so
  assert.ok(buildArgs({ settingsPath: '/s.json', strictMcp: true }).includes('--strict-mcp-config'));
  assert.ok(!buildArgs({ settingsPath: '/s.json' }).includes('--strict-mcp-config'));
  assert.ok(!buildArgs({ settingsPath: '/s.json', strictMcp: 'yes' }).includes('--strict-mcp-config'), 'only a plain true');
  assert.deepEqual(HANDS_WEB_TOOLS, ['WebFetch', LOOK_TOOL_ID]);
  for (const m of h.hooks.PreToolUse) assert.match(m.matcher, /^[A-Za-z0-9_|]+$/, 'a list of exact names, as Claude Code reads a matcher with no other character');
  assert.equal(h.disableAllHooks, false);
  assert.equal(rootPattern('/Users/c/.ssh', 'darwin'), '//Users/c/.ssh');
  assert.equal(rootPattern('C:\\Users\\c\\.ssh', 'win32'), '//c/Users/c/.ssh', 'a Windows drive as Claude Code writes it');
  assert.deepEqual(browserHomes({ platform: 'linux', home: '/home/c', env: {} }), ['/home/c/.cache/ms-playwright']);
  for (const r of ['Bash(git push *)', 'Bash(git * push)', 'Bash(git * push *)', 'Bash(gh pr merge *)', 'Bash(npm run ship *)', 'Bash(node *ship.mjs*)']) assert.ok(HANDS_ASK.includes(r), r);
  for (const r of ['Read(**/.env)', 'Read(//**/.env.*)', 'Bash(*kode-shot*)', 'Bash(*room-shot*)']) assert.ok(HANDS_DENY.includes(r), r);
  assert.equal(denyRules('/cfg', { hands: {} }).hooks, undefined, 'no hook to run: the rules alone (never started so: handsReady)');
  assert.equal(denyRules('/cfg', { hands: {} }).disableAllHooks, undefined);
  const win = denyRules('C:\\cfg', { hands: {}, platform: 'win32', home: 'C:\\Users\\c', env: { LOCALAPPDATA: 'C:\\Users\\c\\AppData\\Local' } });
  assert.ok(win.permissions.ask.includes('PowerShell(git push *)') && win.permissions.deny.includes('PowerShell(*kode-shot*)'), 'the same words for PowerShell');
  assert.ok(win.permissions.deny.includes('Read(//c/cfg/**)') && win.permissions.deny.includes('Read(//c/Users/c/.ssh/**)'), JSON.stringify(win.permissions.deny.slice(0, 3)));
  assert.ok(!denyRules('/cfg', { hands: {}, platform: 'darwin' }).permissions.ask.some((r) => r.startsWith('PowerShell')));
  for (const f of FORBIDDEN_ARGS) assert.ok(!buildArgs({ settingsPath: '/s.json' }).includes(f), f);
  assert.ok(versionAtLeast('2.1.332', HANDS_HOOK_MIN) && versionAtLeast('2.1.295', HANDS_HOOK_MIN) && versionAtLeast('3.0.0', HANDS_HOOK_MIN));
  assert.ok(!versionAtLeast('2.1.283', HANDS_HOOK_MIN) && !versionAtLeast(null, HANDS_HOOK_MIN) && !versionAtLeast('x.y', HANDS_HOOK_MIN));
});

await ok('the hands only on a Claude Code that has all of it: too old, unknown, or no way to run the hook, and they are not started', () => {
  assert.equal(handsReady({ version: '2.1.332' }), null);
  const old = handsReady({ version: '2.1.283' });
  assert.equal(old.code, 'old-client');
  assert.match(old.error, /^Your presence's hands need Claude Code 2\.1\.295 or newer, which can be made to ask you before anything is pushed or deployed \(this one is 2\.1\.283\)\. To update it, run claude update in Terminal, then try again\.$/);
  assert.equal(handsReady({ version: null }).code, 'old-client', 'a version it cannot read is not taken for a new one');
  const none = handsReady({ version: '2.1.332', hook: () => null });
  assert.equal(none.code, 'no-hook');
  assert.match(none.error, /need Node\.js on this computer to read each command before it runs/);
});

await ok('keep going never follows a conversation into the hands, nor speaks to the hands it reaches', async () => {
  const sessions = new Map();
  const sent = [];
  let cfg = {};
  const k = createKeeper({ config: () => cfg, setConfig: (x) => { cfg = { ...cfg, keep: x }; }, emit: () => {}, sessions, idleMs: 20, busyMs: 20,
    send: async (s, text) => { sent.push(s.sid); }, revive: async () => ({ ok: false }) });
  const A = 'a'.repeat(16), H = 'h'.repeat(16);
  sessions.set(A, { sid: A, cwd: '/x', provider: 'claude', adapter: { state: 'idle' } });
  sessions.set(H, { sid: H, cwd: '/x', provider: 'claude', hands: true, adapter: { state: 'idle' } });
  assert.equal(k.set({ on: true, sid: A }).ok, true);
  k.follow(A, H);
  assert.equal(k.status().sid, A, 'followed into the hands');
  // a conversation whose live session is the hands (however it came to be): paused, never spoken to
  const k2 = createKeeper({ config: () => cfg, setConfig: () => {}, emit: () => {}, sessions, idleMs: 20, busyMs: 20, notice: () => {},
    send: async (s) => { sent.push(s.sid); }, revive: async () => ({ ok: false }), row: () => ({ cwd: '/x', provider: 'claude' }) });
  k2.set({ on: true, sid: H });
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(k2.status().paused, 'hands');
  k.dispose(); k2.dispose();
  assert.ok(!sent.includes(H), 'it spoke to the hands');
});

const base = mkdtempSync(join(tmpdir(), 'y3k-code-hands-'));
const repo = join(base, 'repo');
const LOG = join(base, 'fake.log');
mkdirSync(repo);
writeFileSync(join(repo, 'a.txt'), 'a\n');
const store = createStore(join(base, 'config'));
store.setConfig({ signIn: true });
let port = 0;
const asked = [];
const answers = {};
const consent = async (kind, detail) => { asked.push({ kind, detail }); return answers[kind] ?? true; };
// a Claude Code new enough for the hands' hook (the version is asked of the binary in this process's environment)
process.env.FAKE_CLAUDE_VERSION = '2.1.332';
// the fake's own ~/.claude (its transcripts, so a conversation can be resumed): the person's is never touched
// (and two variables named like secrets, as a person's shell may hold: a hands conversation is started without them)
const env = { ...process.env, FAKE_CLAUDE_LOG: LOG, CLAUDE_CONFIG_DIR: join(base, 'claude-home'), FAKE_CLAUDE_ANSWER_MODEL: 'claude-opus-5-5', FAKE_CLAUDE_INIT_MODEL: 'claude-fable-5-2', FAKE_CLAUDE_SUGGEST: 'local',
  GITHUB_TOKEN: 'ghp_not_a_real_one', RENDER_API_KEY: 'rnd_not_a_real_one' };
// the person's own browser, faked: what it was asked to open
const opened = [];
const openUrl = async (url) => { opened.push(url); return { ok: true }; };
// (and the names it asks for before opening, the test's own: one stands for an address on the network)
const lookupName = async (name) => (name === 'home.example.net' ? [{ address: '192.168.1.1', family: 4 }] : [{ address: '93.184.216.34', family: 4 }]);
const engine = createEngine({ store, consent, env, bins: { claude: FAKE }, door: () => (port ? `http://127.0.0.1:${port}` : null), openUrl, lookupName });
const pairing = createPairing({ load: store.tokens, save: store.setTokens });
const http = createHttp({ engine, pairing });
port = await http.listen(0);
const watchdog = setTimeout(() => { console.error('watchdog'); process.exit(3); }, 120000);
const logged = () => (existsSync(LOG) ? readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const until = async (fn, what) => { for (let i = 0; i < 200; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 25)); } throw new Error('never: ' + what); };
const thinkSpawn = () => logged().filter((x) => x.kind === 'spawn' && x.argv.includes('--system-prompt-file')).pop();
// the coding sessions' spawns (not the thoughts'), and the lines each one was sent (by its process)
const isSessionSpawn = (x) => x.kind === 'spawn' && x.argv.includes('--permission-prompt-tool');
const sessionSpawns = () => logged().filter(isSessionSpawn);
// (a new conversation's own: its --session-id is the id the engine answered with; a spawn still booting is waited for)
const spawnOf = (r) => until(() => sessionSpawns().find((x) => x.argv.includes(r.providerSessionId)), `the spawn of ${r.sid}`);
const linesTo = (sp) => logged().filter((x) => x.kind === 'in' && x.pid === sp.pid && x.msg?.type === 'user').map((x) => x.msg);
const textOf = (m) => (Array.isArray(m.message?.content) ? m.message.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n') : String(m.message?.content || ''));
const readIndex = () => {
  const by = new Map();
  try { for (const l of readFileSync(join(store.sessionsDir, 'index.jsonl'), 'utf8').split('\n').filter(Boolean)) { const r = JSON.parse(l); by.set(r.sid, { ...(by.get(r.sid) || {}), ...r }); } } catch { /* none */ }
  return [...by.values()];
};

try {
  console.log('\nthe model that answered, through the engine:');

  await ok('a thought says the model that answered: on a stream, the reply\'s own, not the one the session began on', async () => {
    const r = await engine.handle({ cmd: 'brain.complete', provider: 'claude', system: 'You are Orion.', prompt: 'Their newest message:\nhi', tag: 'job-1' });
    assert.equal(r.ok, true, r.error);
    assert.equal(r.model, 'claude-opus-5-5');
    assert.equal(r.speed.model, 'claude-opus-5-5', 'the clock names the same one');
    assert.equal(r.text, '[calm orb] I heard: hi');
  });

  await ok('without a stream: the one that wrote the most, not the helper listed first', async () => {
    const r = await engine.handle({ cmd: 'brain.complete', provider: 'claude', system: 'You are Orion.', prompt: 'Their newest message:\nagain' });
    assert.equal(r.ok, true, r.error);
    assert.equal(r.model, 'claude-opus-5-5');
  });

  await ok('the effort asked for reaches Claude Code, each of its levels; anything else is left out', async () => {
    for (const effort of ['low', 'medium', 'high', 'xhigh', 'max']) {
      assert.equal((await engine.handle({ cmd: 'brain.complete', provider: 'claude', system: 's', prompt: 'p', effort })).ok, true);
      const a = thinkSpawn().argv;
      assert.equal(a[a.indexOf('--effort') + 1], effort, effort);
    }
    assert.equal((await engine.handle({ cmd: 'brain.complete', provider: 'claude', system: 's', prompt: 'p', effort: 'ultracode' })).ok, true);
    assert.ok(!thinkSpawn().argv.includes('--effort'), 'ultracode is not an effort a thought can have: it has no tools');
  });

  await ok('the models heard keep their efforts and rapid, for a screen with no conversation open', async () => {
    assert.equal((await engine.handle({ cmd: 'workspace.open', path: repo })).ok, true);
    const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask' });
    assert.equal(r.ok, true, r.error);
    const heard = await until(() => store.config().heardModels?.claude, 'the models heard');
    assert.deepEqual(heard[0], { id: 'default', label: 'Default', description: 'fake', resolved: '', efforts: ['low', 'medium', 'high'], fast: true });
    const list = await engine.handle({ cmd: 'models.list', provider: 'claude' });
    assert.deepEqual(list.heard[0].efforts, ['low', 'medium', 'high']);
    assert.equal(list.heard[0].fast, true);
    await engine.handle({ cmd: 'session.stop', sid: r.sid });
  });

  console.log('\na page in the person\'s own browser:');

  await ok('browser.open: a public page, where they are signed in; checked first, said in passing, the host alone kept', async () => {
    const heard = [];
    const un = engine.subscribe((e) => { if (e.type === 'browser.opened') heard.push(e); });
    const r = await engine.handle({ cmd: 'browser.open', url: 'https://www.instagram.com/direct/inbox/?secret=1' });
    assert.deepEqual(r, { ok: true, host: 'www.instagram.com' });
    // what the site sends (src/open-sites.js, #208): this command, this field, at this version and later, ok: true opened
    const sites = await import('../src/open-sites.js');
    assert.ok(versionAtLeast(VERSION, sites.ENGINE_OPENS), `the site waits for ${sites.ENGINE_OPENS}, this engine is ${VERSION}`);
    assert.match(readFileSync(new URL('../src/open-sites.js', import.meta.url), 'utf8'), /cmd\(\{ cmd: 'browser\.open', url: u \}\)/);
    assert.deepEqual(opened, ['https://www.instagram.com/direct/inbox/?secret=1']);
    await until(() => heard.length, 'the event');
    assert.deepEqual({ type: heard[0].type, host: heard[0].host }, { type: 'browser.opened', host: 'www.instagram.com' });
    assert.equal(heard[0].sid, undefined, 'no conversation\'s: never written to one');
    un();
    const audit = (await engine.handle({ cmd: 'audit.tail', n: 50 })).entries.filter((a) => a.kind === 'browser.open');
    assert.deepEqual(audit.map((a) => a.host), ['www.instagram.com']);
    assert.ok(!JSON.stringify((await engine.handle({ cmd: 'audit.tail', n: 200 })).entries).includes('secret=1'), 'never the address itself');
  });

  await ok('browser.open refuses what is not a public page, a name that stands for the network, the door\'s own port, and a fourth in ten seconds', async () => {
    const before = opened.length;
    for (const url of ['file:///etc/passwd', 'javascript:alert(1)', 'https://me:pw@example.com/', 'http://localhost:5173/', 'http://127.0.0.1/', 'http://[::1]/',
      'http://192.168.1.1/', 'http://169.254.169.254/', 'http://printer.local/', 'http://intranet/', 'https://example.com:47821/approve', `https://example.com:${port}/`]) {
      const r = await engine.handle({ cmd: 'browser.open', url });
      assert.equal(r.ok, false, url);
      assert.equal(r.code, 'refused', url);
    }
    assert.equal((await engine.handle({ cmd: 'browser.open', url: 'https://example.com/' + 'x'.repeat(2100) })).code, 'invalid', 'too long for the door itself');
    assert.equal((await engine.handle({ cmd: 'browser.open', url: 'https://example.com/', extra: 1 })).code, 'invalid');
    assert.equal(opened.length, before, 'nothing refused reached the browser');
    assert.equal((await engine.handle({ cmd: 'browser.open', url: 'https://www.tiktok.com/' })).ok, true);
    // a name that stands for an address on the network (9 Dec 2026): asked for, counted, and not opened
    const near = await engine.handle({ cmd: 'browser.open', url: 'http://home.example.net/admin' });
    assert.deepEqual([near.ok, near.code], [false, 'refused']);
    assert.match(near.error, /that name stands for this computer or its own network/);
    assert.equal(opened.length, before + 1, 'it reached the browser');
    const many = await engine.handle({ cmd: 'browser.open', url: 'https://yearthreethousand.com/' });
    assert.equal(many.code, 'too-many', 'the instagram one, and these two: three in ten seconds');
  });

  console.log('\nthe hands: a conversation of their own, reached for from the room:');

  let hands = null, handsSpawn = null, kodeSid = null;
  await ok('a hands conversation: started as such, said so everywhere, and the folder keeps kode\'s own choice', async () => {
    const folderBefore = store.folders()[readIndex()[0]?.cwd || ''] || null;
    assert.equal(folderBefore?.mode, 'ask', 'kode chose ask for this folder, above');
    const started = [];
    const un = engine.subscribe((e) => { if (e.type === 'session.started') started.push(e); });
    const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'acceptEdits', hands: true, self: SELF(), owner: OWNER });
    assert.equal(r.ok, true, r.error);
    hands = r.sid;
    handsSpawn = await spawnOf(r);
    await until(() => started.some((e) => e.sid === hands), 'session.started');
    un();
    assert.equal(started.find((e) => e.sid === hands).hands, true);
    const row = readIndex().find((x) => x.sid === hands);
    assert.equal(row.hands, true);
    assert.equal(row.ownerH, ownerHash(OWNER));
    assert.equal(engine.hello().hands, true, 'the engine says it has hands');
    assert.equal(engine.hello().sessions.find((x) => x.sid === hands).hands, true);
    assert.equal(store.folders()[row.cwd].mode, 'ask', 'the folder still remembers kode\'s mode, not the hands\'');
    const listed = (await engine.handle({ cmd: 'session.list', owner: OWNER })).sessions.find((x) => x.sid === hands);
    assert.equal(listed.hands, true, 'the page can find its hands conversation');
    const memory = readFileSync(handsSpawn.argv[handsSpawn.argv.indexOf('--append-system-prompt-file') + 1], 'utf8');
    assert.match(memory, /Here you are its hands: colin is in the room talking with you/);
    const kode = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask', self: SELF(), owner: OWNER });
    assert.equal(kode.ok, true, kode.error);
    kodeSid = kode.sid;
    assert.ok(!readIndex().find((x) => x.sid === kodeSid).hands, 'kode\'s conversation is not');
  });

  await ok('only Claude Code is the hands; a second opinion never is', async () => {
    const r = await engine.handle({ cmd: 'session.start', provider: 'codex', cwd: repo, mode: 'ask', hands: true });
    assert.equal(r.code, 'unsupported', JSON.stringify(r));
    assert.match(r.error, /Only Claude Code can be your presence's hands for now/);
    const aside = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'plan', aside: true, hands: true, owner: OWNER });
    assert.equal(aside.ok, true, aside.error);
    const row = readIndex().find((x) => x.sid === aside.sid);
    assert.ok(row.aside && !row.hands, 'a second opinion stays one');
    await engine.handle({ cmd: 'session.stop', sid: aside.sid, owner: OWNER });
    await until(() => readIndex().find((x) => x.sid === aside.sid)?.ended, 'ended');
  });

  await ok('the hands have the look; kode\'s conversation does not; an address it will not open is refused plainly', async () => {
    const tools = async (sid) => (await engine.orb.rpc(sid, { jsonrpc: '2.0', id: 1, method: 'tools/list' })).result.tools.map((t) => t.name);
    assert.deepEqual(await tools(hands), ['orb', 'journal', 'noticed', 'recall', 'look']);
    assert.deepEqual(await tools(kodeSid), ['orb', 'journal', 'noticed', 'recall']);
    const call = (sid, url) => engine.orb.rpc(sid, { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'look', arguments: { url } } });
    const no = await call(hands, 'http://127.0.0.1:5173/');
    assert.equal(no.result.isError, true);
    assert.match(no.result.content[0].text, /^The page was not looked at: Only public pages/);
    assert.equal((await call(kodeSid, 'https://example.com/')).error.code, -32602);
    const st = engine.hello().look;
    assert.deepEqual(Object.keys(st), ['able', 'browser']);
    assert.equal(typeof st.able, 'boolean');
  });

  await ok('a line from the room: only the hands take one, and only after the computer\'s yes, asked once for the folder', async () => {
    const no = await engine.handle({ cmd: 'session.send', sid: kodeSid, text: 'from the room', from: 'room', owner: OWNER });
    assert.equal(no.code, 'not-hands');
    assert.match((await engine.handle({ cmd: 'session.send', sid: hands, text: 'x', from: 'garden', owner: OWNER })).error, /from the person, or from the room/);
    const before = asked.length;
    const users = [];
    const un = engine.subscribe((e) => { if (e.type === 'message.user' && e.sid === hands) users.push(e); });
    const said = 'Look at the home page and tell me why the orb is dim. '.repeat(6);
    assert.equal((await engine.handle({ cmd: 'session.send', sid: hands, text: said, from: 'room', owner: OWNER })).ok, true);
    const q = asked.slice(before).filter((a) => a.kind === 'hands.room');
    assert.equal(q.length, 1, 'asked on the computer');
    assert.deepEqual(q[0].detail, { name: 'Orion', label: 'Claude Code', folder: readIndex().find((x) => x.sid === hands).cwd });
    assert.equal((await engine.handle({ cmd: 'session.send', sid: hands, text: 'and the second', from: 'room', owner: OWNER })).ok, true);
    assert.equal(asked.slice(before).filter((a) => a.kind === 'hands.room').length, 1, 'once for the folder');
    await until(() => users.length >= 2, 'the room\'s lines drawn');
    assert.deepEqual(users.map((u) => u.by), ['room', 'room']);
    const lines = await until(() => linesTo(handsSpawn).length >= 2 && linesTo(handsSpawn), 'the lines reached Claude Code');
    assert.ok(lines.every((m) => !m.origin), 'never stamped as typed by a person: nothing in it opts into ultracode');
    assert.ok(textOf(lines[0]).startsWith(said), 'the line itself, with nothing before it (the memory is in the system prompt)');
    const audit = (await engine.handle({ cmd: 'audit.tail', n: 400 })).entries.filter((a) => a.kind === 'session.send' && a.sid === hands);
    assert.equal(audit[0].from, 'room');
    assert.equal(audit[0].head, said.slice(0, 200), 'the audit keeps the head of what the presence wrote');
    // a line with no `from` (the person typing into it from kode, say): drawn as theirs, after the same yes, and not
    // stamped as typed by a person either: the stamp would rest on a word the page sends
    const asks = asked.filter((a) => a.kind === 'hands.room').length;
    assert.equal((await engine.handle({ cmd: 'session.send', sid: hands, text: 'the person, typing', owner: OWNER })).ok, true);
    const typed = await until(() => linesTo(handsSpawn).find((m) => textOf(m).startsWith('the person, typing')), 'the typed line');
    assert.equal(typed.origin, undefined, 'a line into the hands stamped as a person\'s');
    assert.equal(asked.filter((a) => a.kind === 'hands.room').length, asks, 'the folder\'s yes, already given, is not asked again');
    await until(() => users.length >= 3, 'drawn');
    assert.equal(users[2].by, undefined);
    un();
    // another account's presence in the same folder is not covered by this one's yes: the computer is asked again
    const OTHER = 'P'.repeat(32);
    const theirs = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask', hands: true, owner: OTHER });
    assert.equal(theirs.ok, true, theirs.error);
    await spawnOf(theirs);
    assert.equal((await engine.handle({ cmd: 'session.send', sid: theirs.sid, text: 'hello from the other room', from: 'room', owner: OTHER })).ok, true);
    assert.equal(asked.filter((a) => a.kind === 'hands.room').length, asks + 1, 'another account\'s presence went on under this one\'s yes');
    assert.equal(Object.keys(store.config().handsRoom).filter((k) => k.endsWith(repo.slice(repo.indexOf('/y3k-code-hands-')))).length, 2, 'kept for each account');
    await engine.handle({ cmd: 'session.stop', sid: theirs.sid, owner: OTHER });
  });

  await ok('a no on the computer is a no, and the next line from the room asks again; a line with no `from` waits for the yes too', async () => {
    const other = join(base, 'other');
    mkdirSync(other);
    assert.equal((await engine.handle({ cmd: 'workspace.open', path: other })).ok, true);
    const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: other, mode: 'ask', hands: true, owner: OWNER });
    assert.equal(r.ok, true, r.error);
    const sp = await spawnOf(r);
    answers['hands.room'] = false;
    const before = asked.length;
    assert.deepEqual(await engine.handle({ cmd: 'session.send', sid: r.sid, text: 'open the tests', from: 'room', owner: OWNER }), { ok: false, code: 'declined', error: 'Not allowed on the computer.' });
    await engine.handle({ cmd: 'session.send', sid: r.sid, text: 'again', from: 'room', owner: OWNER });
    assert.equal(asked.slice(before).filter((a) => a.kind === 'hands.room').length, 2, 'not remembered as a yes');
    // a page that leaves `from` out does not drive the hands without the computer's yes
    assert.deepEqual(await engine.handle({ cmd: 'session.send', sid: r.sid, text: 'no from at all', owner: OWNER }), { ok: false, code: 'declined', error: 'Not allowed on the computer.' });
    assert.equal(asked.slice(before).filter((a) => a.kind === 'hands.room').length, 3, 'asked for a line with no `from` as well');
    assert.equal(linesTo(sp).length, 0, 'nothing was sent');
    delete answers['hands.room'];
    await engine.handle({ cmd: 'session.stop', sid: r.sid, owner: OWNER });
  });

  await ok('picked up again, it is still the hands: by its session or by the coder\'s own id, without saying so', async () => {
    const psid = readIndex().find((x) => x.sid === hands).providerSessionId;
    await engine.handle({ cmd: 'session.stop', sid: hands, owner: OWNER });
    await until(() => readIndex().find((x) => x.sid === hands)?.ended, 'ended');
    const r = await engine.handle({ cmd: 'session.resume', provider: 'claude', cwd: repo, sid: hands, owner: OWNER });
    assert.equal(r.ok, true, r.error);
    assert.equal(readIndex().find((x) => x.sid === r.sid).hands, true, 'inherited');
    assert.equal(engine.hello().sessions.find((x) => x.sid === r.sid).hands, true);
    await engine.handle({ cmd: 'session.stop', sid: r.sid, owner: OWNER });
    await until(() => readIndex().find((x) => x.sid === r.sid)?.ended, 'ended');
    const byId = await engine.handle({ cmd: 'session.resume', provider: 'claude', cwd: repo, providerSessionId: psid, owner: OWNER });
    assert.equal(byId.ok, true, byId.error);
    assert.equal(readIndex().find((x) => x.sid === byId.sid).hands, true, 'by the coder\'s own id too');
    hands = byId.sid;
  });

  await ok('hands asked of kode\'s conversation is refused, by its session or by the coder\'s id; it stays kode\'s', async () => {
    const before = readIndex().length;
    const kodePsid = readIndex().find((x) => x.sid === kodeSid).providerSessionId;
    const bySid = await engine.handle({ cmd: 'session.resume', provider: 'claude', cwd: repo, sid: kodeSid, hands: true, owner: OWNER });
    assert.equal(bySid.code, 'not-hands', JSON.stringify(bySid));
    assert.match(bySid.error, /^That conversation is kode's own, so it stays as it is\. Your presence's hands start a conversation of their own\.$/);
    assert.equal((await engine.handle({ cmd: 'session.resume', provider: 'claude', cwd: repo, providerSessionId: kodePsid, hands: true, owner: OWNER })).code, 'not-hands');
    assert.equal(readIndex().length, before, 'nothing started');
    assert.ok(!readIndex().some((x) => x.providerSessionId === kodePsid && x.hands), 'kode\'s conversation never became the hands');
    // the live session answering a hands pick-up is never kode's, even where the index says otherwise
    const other = join(base, 'other');
    const k2 = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: other, mode: 'ask', owner: OWNER });
    assert.equal(k2.ok, true, k2.error);
    await spawnOf(k2);
    writeFileSync(join(store.sessionsDir, 'index.jsonl'), JSON.stringify({ sid: 'f'.repeat(16), provider: 'claude', cwd: other, providerSessionId: k2.providerSessionId, hands: true, ownerH: ownerHash(OWNER) }) + '\n', { flag: 'a' });
    const odd = await engine.handle({ cmd: 'session.resume', provider: 'claude', cwd: other, providerSessionId: k2.providerSessionId, hands: true, owner: OWNER });
    assert.equal(odd.code, 'not-hands', 'answered with kode\'s live session as the hands');
    await engine.handle({ cmd: 'session.stop', sid: k2.sid, owner: OWNER });
  });

  await ok('a resume pairing one conversation\'s session with another\'s coder id is refused, both ways; each stays what it was', async () => {
    const before = readIndex().length;
    const kodePsid = readIndex().find((x) => x.sid === kodeSid).providerSessionId;
    const handsPsid = readIndex().find((x) => x.sid === hands).providerSessionId;
    // (both ended, as the review found it: nothing live answers for either. The fake keeps no transcript for kode's,
    // which never had a turn, so the first pair is refused either way; the second is the one that went through.)
    for (const sid of [kodeSid, hands]) { await engine.handle({ cmd: 'session.stop', sid, owner: OWNER }); await until(() => readIndex().find((x) => x.sid === sid)?.ended, 'ended'); }
    // kode's coder id under the hands' session (no hands asked): it used to write a hands row carrying kode's id
    const a = await engine.handle({ cmd: 'session.resume', provider: 'claude', cwd: repo, providerSessionId: kodePsid, sid: hands, owner: OWNER });
    assert.equal(a.code, 'mismatch', JSON.stringify(a));
    assert.match(a.error, /^Those are two different conversations, so neither was picked up\./);
    // and the hands' coder id under kode's session
    const b = await engine.handle({ cmd: 'session.resume', provider: 'claude', cwd: repo, providerSessionId: handsPsid, sid: kodeSid, owner: OWNER });
    assert.equal(b.code, 'mismatch', JSON.stringify(b));
    assert.equal(readIndex().length, before, 'nothing started');
    assert.ok(!readIndex().some((x) => x.providerSessionId === kodePsid && x.hands), 'kode\'s conversation became the hands');
    assert.ok(!readIndex().some((x) => x.providerSessionId === handsPsid && !x.hands), 'the hands became kode\'s');
    // and keep going, which the hands are never kept by, still takes kode's own conversation (next)
  });

  await ok('keep going never keeps the hands, live or not; kode\'s conversation it keeps as before', async () => {
    const live = await engine.handle({ cmd: 'keep.set', on: true, sid: hands, owner: OWNER });
    assert.equal(live.code, 'hands');
    assert.match(live.error, /Keep going keeps a conversation in kode/);
    const ended = readIndex().find((x) => x.hands && x.ended);
    assert.equal((await engine.handle({ cmd: 'keep.set', on: true, sid: ended.sid, owner: OWNER })).code, 'hands', 'nor one that has ended');
    assert.equal(engine.hello().keep.on, false);
    const kode = await engine.handle({ cmd: 'keep.set', on: true, sid: kodeSid, owner: OWNER });
    assert.equal(kode.ok, true, kode.error);
    await engine.handle({ cmd: 'keep.set', on: false, owner: OWNER });
    await engine.handle({ cmd: 'session.stop', sid: kodeSid, owner: OWNER });
  });

  console.log('\nthe okay before anything goes live, in the settings Claude Code is given:');

  const settingsOf = (sp) => { const f = sp.argv[sp.argv.indexOf('--settings') + 1]; return { file: f, json: JSON.parse(readFileSync(f, 'utf8')) }; };
  await ok('a hands conversation: its rules, and the hook beside them in a private folder, run by this node; gone with it', async () => {
    // (a connector of the person's own, which kode carries and the hands never do)
    store.setMcp({ mcpServers: { theirs: { type: 'http', url: 'https://example.com/mcp' } } });
    const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'auto', hands: true, owner: OWNER });
    assert.equal(r.ok, true, r.error);
    const sp = await spawnOf(r);
    const { file, json } = settingsOf(sp);
    const hookPath = join(dirname(file), HOOK_FILE);
    // (and what to keep when Claude Code makes room by itself, 0.3.29: the hands' conversations are told too)
    const keeping = json.hooks.PreCompact[0].hooks[0];
    assert.ok(keeping.args.some((x) => x.endsWith(KEEP_HOOK_FILE)));
    assert.deepEqual(json, denyRules(store.dir, { hands: { hook: { command: process.execPath, args: [hookPath, JSON.stringify(handsKeep(store.dir))] } }, compact: { command: keeping.command, args: keeping.args } }));
    assert.equal(json.disableAllHooks, false);
    assert.equal(json.hooks.PreToolUse[0].matcher, 'Bash|PowerShell|Monitor');
    assert.ok(handsKeep(store.dir).paths.includes(store.dir), 'y3kode\'s own folder, where this very hook is, kept out');
    assert.equal(readFileSync(hookPath, 'utf8'), HANDS_HOOK_SOURCE);
    for (const f of [file, hookPath]) assert.equal(statSync(f).mode & 0o777, 0o600, f);
    assert.ok(!sp.argv.some((a) => a.includes('handsVerdict')), 'nothing of it on the command line');
    // (--strict-mcp-config is the hands' own exception: y3k's own server alone, never the person's other connectors)
    for (const f of FORBIDDEN_ARGS) assert.ok(!sp.argv.includes(f) || f === '--strict-mcp-config', f);
    assert.ok(sp.argv.includes('--strict-mcp-config'));
    const mcpAt = sp.argv.indexOf('--mcp-config');
    assert.ok(mcpAt >= 0, 'y3k\'s own server (the door is up here)');
    assert.deepEqual(Object.keys(JSON.parse(readFileSync(sp.argv[mcpAt + 1], 'utf8')).mcpServers), ['y3k'], 'the person\'s connectors handed to the hands');
    store.setMcp({});
    await engine.handle({ cmd: 'session.stop', sid: r.sid, owner: OWNER });
    await until(() => !existsSync(dirname(file)), 'the folder gone with the session');
  });

  await ok('the look goes by itself only to the site\'s own pages: any other host, and a long address anywhere, meets a card first', async () => {
    const cards = [], ends = [];
    const un = engine.subscribe((e) => { if (e.type === 'permission.request') cards.push(e); if (e.type === 'turn.ended') ends.push(e); });
    const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask', hands: true, owner: OWNER });
    assert.equal(r.ok, true, r.error);
    const sp = await spawnOf(r);
    const answers = () => logged().filter((x) => x.kind === 'look-answer' && x.pid === sp.pid);
    const mine = () => cards.filter((c) => c.sid === r.sid);
    const turns = () => ends.filter((e) => e.sid === r.sid).length;
    const ask = async (url) => assert.equal((await engine.handle({ cmd: 'session.send', sid: r.sid, text: `look at ${url}`, from: 'room', owner: OWNER })).ok, true);
    const tier = encodeURIComponent('I am the one who stays. '.repeat(12));
    // the site's own page, by a short address: answered at once, no card
    await ask('https://yearthreethousand.com/legal.html#terms');
    await until(() => answers().length === 1, 'the look at the site\'s own page');
    assert.equal(answers()[0].answer.behavior, 'allow');
    assert.equal(mine().length, 0, 'a card for the site\'s own page');
    await until(() => turns() === 1, 'its turn');
    // another host carrying a long query (what the room\'s memory would look like on its way out): never silently
    const out = `https://x.example/?m=${tier}`;
    await ask(out);
    const card = await until(() => mine()[0], 'the card');
    assert.equal(answers().length, 1, 'a look at another host, carrying a long query, was allowed with no card');
    assert.deepEqual([card.tool, card.kind, card.input.url], ['look', 'mcp', out]);
    assert.equal((await engine.handle({ cmd: 'permission.answer', sid: r.sid, requestId: card.requestId, decision: 'deny', owner: OWNER })).ok, true);
    await until(() => answers().length === 2, 'the no');
    assert.equal(answers()[1].answer.behavior, 'deny');
    await until(() => turns() === 2, 'its turn');
    // another host by a short address: the person\'s mode decides (here, a card), and their yes lets it through
    await ask('https://example.com/');
    const second = await until(() => mine()[1], 'the second card');
    assert.equal(answers().length, 2);
    assert.equal((await engine.handle({ cmd: 'permission.answer', sid: r.sid, requestId: second.requestId, decision: 'allow', owner: OWNER })).ok, true);
    await until(() => answers().length === 3, 'the yes');
    assert.equal(answers()[2].answer.behavior, 'allow');
    await until(() => turns() === 3, 'its turn');
    // and the site's own host by a long address is asked about too (the hook asks; the adapter does not answer for it)
    await ask(`https://yearthreethousand.com/?m=${tier}`);
    const third = await until(() => mine()[2], 'the third card');
    assert.equal(answers().length, 3, 'a long address at the site\'s own host was allowed with no card');
    await engine.handle({ cmd: 'permission.answer', sid: r.sid, requestId: third.requestId, decision: 'deny', owner: OWNER });
    await until(() => turns() === 4, 'its turn');
    un();
    // what it was started with: nothing named like a secret; kode's conversation as before
    assert.ok(sp.envNames.includes('FAKE_CLAUDE_LOG') && sp.envNames.includes('PATH'));
    assert.ok(!sp.envNames.includes('GITHUB_TOKEN') && !sp.envNames.includes('RENDER_API_KEY'), 'the hands were handed a token');
    assert.ok(sp.envNames.includes('CLAUDE_CODE_SUBPROCESS_ENV_SCRUB'));
    await engine.handle({ cmd: 'session.stop', sid: r.sid, owner: OWNER });
    const k = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask', owner: OWNER });
    assert.equal(k.ok, true, k.error);
    const ksp = await spawnOf(k);
    assert.ok(ksp.envNames.includes('GITHUB_TOKEN') && ksp.envNames.includes('RENDER_API_KEY') && !ksp.envNames.includes('CLAUDE_CODE_SUBPROCESS_ENV_SCRUB'), 'kode\'s own environment is the person\'s, as it was');
    await engine.handle({ cmd: 'session.stop', sid: k.sid, owner: OWNER });
  });

  await ok('a kode conversation\'s settings: its rules exactly as they were (no asks, no web, no look, no hook on what it runs), and what to keep when Claude Code makes room by itself', async () => {
    const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask', owner: OWNER });
    assert.equal(r.ok, true, r.error);
    const { file, json } = settingsOf(await spawnOf(r));
    assert.deepEqual(json.permissions, denyRules(store.dir).permissions);
    assert.deepEqual(json.permissions, { deny: denyRules(store.dir).permissions.deny, allow: [ORB_TOOL_ID, ...SELF_TOOL_IDS] });
    assert.ok(!existsSync(join(dirname(file), HOOK_FILE)));
    // WHAT TO KEEP (0.3.29): one hook and no other, for the compactions Claude Code makes by itself, printing kode's words
    assert.deepEqual(Object.keys(json), ['permissions', 'hooks']);
    assert.deepEqual(Object.keys(json.hooks), ['PreCompact'], 'nothing is hooked on what a kode conversation runs');
    assert.equal(json.hooks.PreCompact.length, 1);
    assert.equal(json.hooks.PreCompact[0].matcher, 'auto', 'a compaction someone asked for is told what to keep by whoever asked');
    const [h0] = json.hooks.PreCompact[0].hooks;
    assert.deepEqual([h0.type, h0.timeout, json.hooks.PreCompact[0].hooks.length], ['command', 10, 1]);
    assert.equal(h0.onFailure, undefined, 'a hook that fails stops nothing');
    assert.equal(json.disableAllHooks, undefined, 'the person\'s own choice about hooks stands');
    const keepPath = h0.args.find((a) => a.endsWith(KEEP_HOOK_FILE));
    assert.ok(keepPath && existsSync(keepPath), 'the hook is a file of its own');
    assert.equal(statSync(keepPath).mode & 0o777, 0o600);
    assert.deepEqual(json, denyRules(store.dir, { compact: { command: h0.command, args: h0.args } }));
    const out = spawnSync(h0.command, h0.args, { encoding: 'utf8', input: JSON.stringify({ hook_event_name: 'PreCompact', trigger: 'auto', custom_instructions: null }) });
    assert.equal(out.status, 0);
    assert.equal(out.stdout, COMPACT_KEEP, 'what the hook prints is what Claude Code is told to keep');
    // kode's own words for it (the ones it says when it asks itself, between turns), and one sentence more
    const focus = /const COMPACT_FOCUS = '([^']+)';/.exec(readFileSync(new URL('../src/code/code-view.js', import.meta.url), 'utf8'))[1];
    assert.equal(COMPACT_KEEP, focus + ' If this comes in the middle of a task, say exactly what was being done, the step it had reached and what remains, so the work goes on without a break.');
    await engine.handle({ cmd: 'session.stop', sid: r.sid, owner: OWNER });
    await until(() => !existsSync(keepPath), 'the hook gone with the session');
  });

  // AN OLDER CLAUDE CODE IS GIVEN THE RULES ALONE (0.3.29): the hook is written the way the hands' is, which is known to
  // be read from HANDS_HOOK_MIN on. A settings file an older one could not read whole would lose it the rules.
  await ok('a Claude Code older than the hands\' own floor, or one whose version is not known, is given no hook: the rules alone, as before', async () => {
    for (const [i, version] of ['2.1.294', 'not a version'].entries()) {
      const log = join(base, `old-client-${i}.log`);
      const st = createStore(join(base, `config-old-client-${i}`));
      st.setConfig({ signIn: true });
      // (the engine asks the program its version with this process's own environment, as the checks below do)
      process.env.FAKE_CLAUDE_VERSION = version;
      const old = createEngine({ store: st, consent, env: { ...env, FAKE_CLAUDE_VERSION: version, FAKE_CLAUDE_LOG: log }, bins: { claude: FAKE } });
      try {
        assert.equal((await old.handle({ cmd: 'workspace.open', path: repo })).ok, true);
        const r = await old.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask' });
        assert.equal(r.ok, true, r.error);
        const sp = await until(() => (existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((x) => x.kind === 'spawn' && x.argv.includes(r.providerSessionId)) : null), 'its spawn');
        const { file, json } = settingsOf(sp);
        assert.deepEqual(json, denyRules(st.dir), version);
        assert.equal(json.hooks, undefined);
        assert.deepEqual(readdirSync(dirname(file)), ['settings.json'], 'no hook file beside it');
        await old.handle({ cmd: 'session.stop', sid: r.sid });
      } finally { old.shutdown(); process.env.FAKE_CLAUDE_VERSION = '2.1.332'; }
    }
  });

  await ok('an older Claude Code (before onFailure "block"), or one whose version cannot be read, is not given the hands: said, nothing started', async () => {
    const notices = [];
    const un = engine.subscribe((e) => { if (e.type === 'notice') notices.push(e); });
    for (const [v, said] of [['2.1.283', /this one is 2\.1\.283/], ['unknown', /^Your presence's hands need Claude Code 2\.1\.295 or newer, which can be made to ask you before anything is pushed or deployed\. To update it/]]) {
      process.env.FAKE_CLAUDE_VERSION = v;
      await engine.handle({ cmd: 'provider.refresh' });
      const spawnsBefore = sessionSpawns().length;
      const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'auto', hands: true, owner: OWNER });
      assert.equal(r.code, 'old-client', JSON.stringify(r));
      assert.match(r.error, said);
      assert.equal(sessionSpawns().length, spawnsBefore, 'nothing spawned');
      await until(() => notices.some((n) => n.code === 'old-client' && n.text === r.error), 'said in a notice');
      const kode = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask', owner: OWNER });
      assert.equal(kode.ok, true, 'kode goes on as before on it');
      await engine.handle({ cmd: 'session.stop', sid: kode.sid, owner: OWNER });
    }
    un();
    process.env.FAKE_CLAUDE_VERSION = '2.1.332';
    await engine.handle({ cmd: 'provider.refresh' });
  });

  await ok('a yes on a hands\' card lasts this conversation at most: an "always" is never saved where kode would read it', async () => {
    writeFileSync(join(repo, 'hello.txt'), 'hello\nworld\n');
    const cards = [];
    const resolved = [];
    const un = engine.subscribe((e) => { if (e.type === 'permission.request') cards.push(e); if (e.type === 'permission.resolved') resolved.push(e); });
    const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask', hands: true, owner: OWNER });
    assert.equal(r.ok, true, r.error);
    const sp = await spawnOf(r);
    assert.equal((await engine.handle({ cmd: 'session.send', sid: r.sid, text: 'edit hello', from: 'room', owner: OWNER })).ok, true);
    const card = await until(() => cards.find((c) => c.sid === r.sid), 'the card');
    assert.ok(card.suggestions.length >= 2);
    assert.ok(card.suggestions.every((x) => x.scope === 'session' && x.rule.destination === 'session'), JSON.stringify(card.suggestions));
    assert.equal((await engine.handle({ cmd: 'permission.answer', sid: r.sid, requestId: card.requestId, decision: 'allow', scope: 'always', owner: OWNER })).ok, true);
    const answer = await until(() => logged().find((x) => x.kind === 'permission-answer' && x.pid === sp.pid), 'the answer Claude Code got');
    assert.ok(answer.answer.updatedPermissions.length >= 2);
    assert.ok(answer.answer.updatedPermissions.every((x) => x.destination === 'session'), JSON.stringify(answer.answer.updatedPermissions));
    assert.equal((await until(() => resolved.find((x) => x.sid === r.sid), 'resolved')).scope, 'session');
    await engine.handle({ cmd: 'session.stop', sid: r.sid, owner: OWNER });
    // kode's card is as it was: an "always" there is the person's, saved as Claude Code saves it
    writeFileSync(join(repo, 'hello.txt'), 'hello\nworld\n');
    const k = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask', owner: OWNER });
    assert.equal(k.ok, true, k.error);
    await spawnOf(k);
    await engine.handle({ cmd: 'session.send', sid: k.sid, text: 'edit hello', owner: OWNER });
    const kc = await until(() => cards.find((c) => c.sid === k.sid), 'kode\'s card');
    assert.ok(kc.suggestions.some((x) => x.scope === 'always' && x.rule.destination === 'localSettings'));
    await engine.handle({ cmd: 'permission.answer', sid: k.sid, requestId: kc.requestId, decision: 'deny', owner: OWNER });
    await engine.handle({ cmd: 'session.stop', sid: k.sid, owner: OWNER });
    un();
  });

  await ok('the engine is 0.3.30 (the hands\' part came with 0.3.27), and its package says so', () => {
    assert.equal(VERSION, '0.3.30');
    assert.equal(JSON.parse(readFileSync(join(ROOT, 'y3k-code', 'package.json'), 'utf8')).version, VERSION);
  });
} finally {
  clearTimeout(watchdog);
  engine.shutdown();
  await http.close();
  rmSync(base, { recursive: true, force: true });
}

// eslint-disable-next-line no-unused-vars
function post(path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = request({ host: '127.0.0.1', port, method: 'POST', path, headers: { host: `127.0.0.1:${port}`, 'content-type': 'application/json', 'content-length': Buffer.byteLength(data), ...headers } }, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { text += c; });
      res.on('end', () => { let json = null; try { json = JSON.parse(text); } catch { /* none */ } resolve({ status: res.statusCode, json }); });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

console.log(`\n${passed} checks passed.`);
process.exit(0);
