/**
 * The shipped skills the site serves at `/.well-known/skills/` (#5168), in one place for the site build
 * (`build-site.mjs`), which writes them into `public/`, and the deploy trigger's check (`vercel-ignore-check.mjs`), which
 * holds each source file to a trigger path. No side effects.
 *
 * THE FORMAT IS NOT OURS. It is v0.1.0 of Agent Skills Discovery, the version that owns this address
 * (github.com/cloudflare/agent-skills-discovery-rfc, README at commit d9532a1), and it is what the `skills` installer
 * reads (npm `skills` 1.12.1, `dist/_chunks/wellknown.mjs`):
 *   - `/.well-known/skills/index.json` is `{ "skills": [{ "name", "description", "files" }] }`, with no `$schema`: an index
 *     without one is read as v0.1.0, and `files` is a list of paths relative to the skill's folder, `SKILL.md` included;
 *   - each file is fetched from `/.well-known/skills/<name>/<path>`.
 * The installer drops the WHOLE index when one entry is malformed, so `test-skills-served.ts` holds every entry's shape.
 *
 * v0.2.0 of that draft moved to `/.well-known/agent-skills/` and takes a skill with more than one file only as an archive.
 * The installer asks both addresses and reads both versions. This serves the plain files, so what is served is `skills/`
 * itself, byte for byte, and an agent with no installer can read one file by its URL.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SKILLS_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../../skills');
/** Where the skills are served, relative to the site root (and to `public/`, which `vercel.json` publishes). */
export const SKILLS_PATH = '.well-known/skills';

/** Every file under `skills/`, as `<skill>/<path>` with `/` separators, sorted. */
export const skillFiles = () => readdirSync(SKILLS_DIR, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile())
  .map((e) => relative(SKILLS_DIR, join(e.parentPath, e.name)).split(sep).join('/'))
  .sort();

/** A skill's `description`: a quoted or bare one-line value, or a folded block (`>-`), whose lines join with a space. */
const description = (skillMd) => {
  const lines = (skillMd.split(/^---\s*$/m)[1] ?? '').split('\n');
  const at = lines.findIndex((l) => l.startsWith('description:'));
  if (at < 0) return '';
  const head = lines[at].slice('description:'.length).trim();
  if (!/^>[-+]?$/.test(head)) return head.replace(/^(["'])(.*)\1$/, '$2');
  const rest = lines.slice(at + 1);
  const end = rest.findIndex((l) => !/^\s+\S/.test(l));
  return rest.slice(0, end < 0 ? undefined : end).map((l) => l.trim()).join(' ');
};

/** `index.json`: one entry per folder that holds a `SKILL.md`, its `SKILL.md` listed first. */
export const skillsIndex = () => {
  const files = skillFiles();
  return {
    skills: files.filter((f) => /^[^/]+\/SKILL\.md$/.test(f)).map((entry) => {
      const name = entry.split('/')[0];
      const own = files.filter((f) => f.startsWith(`${name}/`)).map((f) => f.slice(name.length + 1));
      return {
        name,
        description: description(readFileSync(join(SKILLS_DIR, entry), 'utf8')),
        files: ['SKILL.md', ...own.filter((f) => f !== 'SKILL.md')],
      };
    }),
  };
};
