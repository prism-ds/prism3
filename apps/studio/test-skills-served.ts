/**
 * The site serves the shipped skills at `/.well-known/skills/` (#5168), so `npx skills add https://<site>` installs them.
 *
 *   npx tsx apps/studio/test-skills-served.ts
 *
 * WHAT THIS RUNS. The real `build-site.mjs`, as a child process, the file `vercel.json`'s `buildCommand` runs, then reads
 * the `public/` it wrote.
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The subject is the site build's copy and its index. The oracle is
 * (1) the files git tracks under `skills/` (`git ls-files`), read here with `readFileSync`, never the build's own list;
 * (2) the index's shape, typed here from v0.1.0 of Agent Skills Discovery (github.com/cloudflare/agent-skills-discovery-rfc,
 * README at commit d9532a1) and from what the `skills` installer accepts (npm `skills` 1.12.1, `isValidSkillEntryV1`),
 * never read from `skills-hosted.mjs`; and (3) each `SKILL.md`'s front matter, compared with whitespace folded.
 *
 * Mutations this fails by name: one byte added to a copied file, or a copy dropped → `.well-known/skills/<file> is
 * skills/<file>, byte for byte`; a file left out of an entry → `index.json lists every file of <skill>, SKILL.md first`; a
 * `$schema` added to the index → `index.json has no $schema`; a description cut at its first line → `index.json gives
 * <skill>'s own description`; the README's command pointed at another address → `README.md gives the install command`.
 *
 * WHAT IT CANNOT SEE: whether production serves a folder whose name starts with a dot, and whether a later installer
 * still reads v0.1.0. The first run after a deploy settles the first; the PR records a run of the installer.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '../..');

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};

// THE ORACLE: every tracked file under skills/, as `<skill>/<path>`.
const tracked = execFileSync('git', ['ls-files', '-z', 'skills'], { cwd: REPO, encoding: 'utf8' }).split('\0').filter(Boolean).map((f) => f.slice('skills/'.length)).sort();
const skills = tracked.filter((f) => /^[^/]+\/SKILL\.md$/.test(f)).map((f) => f.split('/')[0]);
ok(skills.length >= 7, `#5168: skills/ holds the shipped skills (${skills.length}, floor 7)`);
ok(tracked.some((f) => !f.endsWith('/SKILL.md')), '#5168: at least one skill has a file beside its SKILL.md, so the copy of one is exercised');

// THE SUBJECT: the real site build.
const vercel = JSON.parse(readFileSync(join(REPO, 'vercel.json'), 'utf8')) as { outputDirectory?: string };
ok(vercel.outputDirectory === 'apps/studio/public', '#5168: vercel.json publishes apps/studio/public', `outputDirectory: ${vercel.outputDirectory}`);
const build = spawnSync(process.execPath, [join(HERE, 'build-site.mjs')], { cwd: HERE, encoding: 'utf8', env: { ...process.env, VERCEL_GIT_COMMIT_SHA: '' } });
ok(build.status === 0, '#5168: build-site.mjs exits 0', `exit ${build.status}\n${(build.stderr || build.stdout || '').slice(-800)}`);

const PUB = join(HERE, 'public/.well-known/skills');
for (const f of tracked) {
  const want = readFileSync(join(REPO, 'skills', f));
  const got = existsSync(join(PUB, f)) ? readFileSync(join(PUB, f)) : undefined;
  ok(!!got && got.equals(want), `#5168: .well-known/skills/${f} is skills/${f}, byte for byte`, got ? `${got.length} bytes built, ${want.length} in skills/` : 'not built');
}
const built = existsSync(PUB)
  ? readdirSync(PUB, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => relative(PUB, join(e.parentPath, e.name)).split(sep).join('/')).sort()
  : [];
const extra = built.filter((f) => f !== 'index.json' && !tracked.includes(f));
ok(built.includes('index.json') && extra.length === 0, '#5168: .well-known/skills/ holds index.json and the skills, and nothing else', `extra: ${extra.join(', ') || 'none'}`);

// THE INDEX, as the installers read it. One malformed entry makes `skills` drop the whole index, so every entry is held.
let index: { $schema?: unknown; skills?: { name?: unknown; description?: unknown; files?: unknown }[] } = {};
try { index = JSON.parse(readFileSync(join(PUB, 'index.json'), 'utf8')); } catch { /* reported below */ }
ok(!('$schema' in index), '#5168: index.json has no $schema, which is how a reader knows it is v0.1.0');
const entries = Array.isArray(index.skills) ? index.skills : [];
ok(JSON.stringify(entries.map((e) => e.name).sort()) === JSON.stringify(skills), '#5168: index.json lists every shipped skill once, and no other', `listed ${entries.map((e) => e.name).join(', ')}`);
const fold = (s: string): string => s.replace(/\s+/g, ' ').trim();
for (const skill of skills) {
  const e = entries.find((x) => x.name === skill) ?? {};
  ok(/^(?!.*--)[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(skill), `#5168: ${skill} is a name the installers accept`);
  const files = Array.isArray(e.files) ? (e.files as string[]) : [];
  const own = tracked.filter((f) => f.startsWith(`${skill}/`)).map((f) => f.slice(skill.length + 1));
  ok(files[0] === 'SKILL.md' && JSON.stringify([...files].sort()) === JSON.stringify([...own].sort()), `#5168: index.json lists every file of ${skill}, SKILL.md first`, `listed ${files.join(', ')}; on disk ${own.join(', ')}`);
  ok(files.every((f) => /^[\x20-\x7E]+$/.test(f) && !/^\/|\.\.|[\\?#[\]]/.test(f)), `#5168: every path listed for ${skill} is relative, with no .. and no reserved character`);
  // The front matter from `description:` to the next unindented line, whitespace folded, is the marker or quotes around the text.
  const front = readFileSync(join(REPO, 'skills', skill, 'SKILL.md'), 'utf8').split(/^---\s*$/m)[1] ?? '';
  const raw = fold(/^description:([\s\S]*?)(?=^\S|$(?![\s\S]))/m.exec(front)?.[1] ?? '').replace(/^>-? /, '').replace(/^"(.*)"$/, '$1');
  ok(raw.length > 40 && raw.length <= 1024 && e.description === raw, `#5168: index.json gives ${skill}'s own description, 1024 characters or fewer`, `got ${JSON.stringify(e.description)}, front matter ${JSON.stringify(raw)}`);
}

// THE DOCUMENTED INSTALL PATH, where a person and an agent each look for it.
const COMMAND = 'npx skills@1.12.1 add https://prism3-ds.vercel.app';
for (const doc of ['README.md', 'docs/public/llms.txt', 'apps/studio/README.md', 'docs/public/guides/working-with-ai.md']) {
  ok(new RegExp(`${COMMAND.replace(/[.]/g, '\\.')}(?![\\w./-])`).test(readFileSync(join(REPO, doc), 'utf8')), `#5168: ${doc} gives the install command, ${COMMAND}`);
}

// #5172: the page a person reads names each skill the site serves, and no other. The oracle is `skills/` on disk.
const named = [...readFileSync(join(REPO, 'docs/public/guides/working-with-ai.md'), 'utf8').matchAll(/^\| `([\w-]+)` \|/gm)].map((m) => m[1]).sort();
const onDisk = readdirSync(join(REPO, 'skills'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
ok(onDisk.length >= 7 && JSON.stringify(named) === JSON.stringify(onDisk), `#5172: working-with-ai.md lists each of the ${onDisk.length} skills (floor 7)`, `lists ${named.join(', ')}; skills/ holds ${onDisk.join(', ')}`);

console.log(failed ? `\n${failed} of ${executed} failed` : `\nskills served: ${executed}/${executed} pass`);
process.exit(failed ? 1 : 0);
