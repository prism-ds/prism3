/**
 * What a download holds, for the suites that read one: a plain file as itself, a `.zip` as the files inside it (#4303).
 *
 * UNPACKED BY INFO-ZIP'S `unzip`, never by code from this repo (docs/34): it checks each file's CRC and size as it
 * writes them, so a writer that is wrong fails here instead of agreeing with its own reader. It must be on the PATH;
 * Ubuntu's runners and macOS carry it.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';

/** `path`'s files as { name → text }, for a download the browser suggested saving as `name`. Throws what `unzip` said. */
export const filesIn = (path, name) => {
  if (!name.endsWith('.zip')) return new Map([[name, readFileSync(path, 'utf8')]]);
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'p3-unpack-'));
  try {
    const r = spawnSync('unzip', ['-q', path, '-d', dir], { encoding: 'utf8', env: { ...process.env, LC_ALL: 'C.UTF-8' } });
    if (r.status !== 0) throw new Error(`unzip could not unpack ${name}: ${r.error?.message ?? `exit ${r.status}: ${(r.stderr || r.stdout).trim().slice(0, 300)}`}`);
    return new Map(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
      .map((e) => join(e.parentPath, e.name)).sort()
      .map((p) => [relative(dir, p).split(sep).join('/'), readFileSync(p, 'utf8')]));
  } finally { rmSync(dir, { recursive: true, force: true }); }
};
