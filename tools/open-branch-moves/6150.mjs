// Carries an open branch over to #6150: the agent command list is one command a line, sorted, and
// `docs/public/reference/commands.json` is generated from it in that order. How to run it: README.md here.

import { spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28 });
const git = (...args) => { const r = run('git', args); return r.status === 0 ? r.stdout : null; };
const stop = (message) => { console.error(`✗ ${message}`); process.exit(1); };
process.chdir(git('rev-parse', '--show-toplevel').trim());

if (git('rev-parse', '--verify', '-q', 'MERGE_HEAD') === null) stop('No merge is in progress. Run `git merge --no-commit --no-ff origin/main` first.');
const base = git('merge-base', 'HEAD', 'MERGE_HEAD').trim();
const PROTOCOL = 'apps/plugin/src/agent-protocol.ts', COMMANDS = 'docs/public/reference/commands.json';
const at = (ref, path) => git('show', `${ref}:${path}`);
// The list, and the hand-typed copies the tests hold it to. `run-code` and `scan-facts` are not in it and stay last.
const LISTS = /^( *)((?:export )?const (?:AGENT_COMMANDS|STABLE_COMMANDS|release) = |(?:read|write): )\[([^\]]*)\]/gm;
const LAST = ["'run-code'", "'scan-facts'"];
const oneALine = (text) => text.replace(LISTS, (whole, pad, name, items) => {
  const all = items.match(/'[^']+'/g) ?? [];
  if (!all.includes("'apply-theme'") && !all.includes("'readback'")) return whole; // some other list
  const sorted = [...all.filter((c) => !LAST.includes(c)).sort(), ...LAST.filter((c) => all.includes(c))];
  return `${pad}${name}[\n${sorted.map((c) => `${pad}  ${c},\n`).join('')}${pad}]`;
});
if (oneALine(at('MERGE_HEAD', PROTOCOL)) !== at('MERGE_HEAD', PROTOCOL)) stop('What you are merging still has the command list on one line, so #6150 is not in it yet.');
if (oneALine(at(base, PROTOCOL)) === at(base, PROTOCOL)) { console.log('Nothing to do: this branch already has #6150.'); process.exit(0); }

// Each guide that cites the list carries a fingerprint of its first line, which no longer changes with the list.
const CITED = /(AGENT_COMMANDS"#)[0-9a-f]{8}/g;
const now = /AGENT_COMMANDS"#([0-9a-f]{8})/.exec(at('MERGE_HEAD', 'docs/public/guides/features.md'))[1];
const moved = (text) => oneALine(text).replace(CITED, `$1${now}`).replaceAll('AGENT_COMMANDS" -->', 'AGENT_COMMANDS".."] as const" -->');

const did = [], left = [];
const tmp = mkdtempSync(join(realpathSync(tmpdir()), 'move-6150-'));
for (const path of git('diff', '--name-only', '--diff-filter=M', base, 'HEAD').trim().split('\n')) {
  const [mine, was, main] = ['HEAD', base, 'MERGE_HEAD'].map((ref) => at(ref, path));
  if (path === COMMANDS || main === null || (moved(mine) === mine && moved(was) === was)) continue;
  const files = [moved(mine), moved(was), main].map((text, i) => { writeFileSync(join(tmp, String(i)), text); return join(tmp, String(i)); });
  const r = run('git', ['merge-file', '-p', '-L', 'this branch', '-L', 'base', '-L', 'main', ...files]);
  writeFileSync(path, r.stdout);
  if (r.status === 0) { git('add', '--', path); did.push(path); } else left.push(`${path}: both sides changed the same lines. Settle the conflict markers in it.`);
}
rmSync(tmp, { recursive: true, force: true });

if (at(base, COMMANDS) !== at('HEAD', COMMANDS)) {
  writeFileSync(COMMANDS, at('MERGE_HEAD', COMMANDS));
  const blocked = [...new Set([...git('diff', '--name-only', '--diff-filter=U').trim().split('\n').filter((p) => p && p !== COMMANDS)])];
  if (blocked.length) left.push(`${COMMANDS}: generated from files still in conflict. Settle those, then run \`npx tsx packages/engine/emit-agent-reference.ts\` and \`git add\` it.`);
  else {
    const r = run('npx', ['tsx', 'packages/engine/emit-agent-reference.ts']);
    if (r.status !== 0) left.push(`${COMMANDS}: emit-agent-reference.ts failed:\n${r.stderr}`);
    else { git('add', '--', COMMANDS); did.push(`${COMMANDS}: generated again`); }
  }
}

console.log(did.length ? `Carried over and staged:\n${did.map((d) => `    ${d}`).join('\n')}` : 'This branch changed none of these files, so there was nothing to carry over.');
const open = git('diff', '--name-only', '--diff-filter=U').trim();
if (open) console.log(`\nStill in conflict:\n${open.split('\n').map((p) => `    ${p}`).join('\n')}`);
if (left.length) stop(`Left for you:\n${left.map((l) => `    ${l}`).join('\n')}`);
