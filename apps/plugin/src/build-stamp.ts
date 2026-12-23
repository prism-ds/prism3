/**
 * WHICH BUILD WROTE A RECORD (#6013), and whether it is newer than this one: the first piece of "refuse a newer format"
 * (#5976, Review 1, problem 3).
 *
 * Two people can have different Prism3 builds. An older one used to read a file a newer one wrote as out of date, offer to
 * update it and put its own older values back. Builds already out can't be stopped. From this one on, each record names
 * the release that wrote it, and a build that finds a newer name in the file doesn't write to it (`main.ts` `guarded`).
 *
 * ONLY A PUBLISHED RELEASE STAMPS (owner decision 2026-12-23). A build from a folder writes, but leaves every stamp as it found it:
 * its name would lock out everyone on the published plugin, who have no newer version to update to. So a release can
 * write over what a newer folder build wrote. Every build, a folder's too, is held off by a newer release's stamp.
 * `PRISM3_RELEASE` says which this is (`git-stamp.mjs` `publishMark`).
 *
 * ONE KEY, a stamp per record, by name: `theme`, `docs` and `set:<def id>` today. Another record joins by calling
 * `stampBuild` with a name of its own where it is written; nothing here changes.
 *
 * WHAT IS COMPARED is `at` alone: when the last commit that could change what Prism3 writes landed, in seconds
 * (`git-stamp.mjs` `sourceTime`). It rises along `main`. The engine version can't decide: two builds a day apart share
 * one. The build's own clock can't either: an old checkout rebuilt today is still old. The version and the executor
 * revision are kept for the words and for whoever reads the record.
 *
 * NOTHING HERE STOPS A WRITE BY ACCIDENT. A file with no stamp, a stamp that doesn't read, and a build that can't say when
 * its source is from (a test, a build with no git) all answer "not newer", as before stamps. A stamp the host refuses is
 * dropped: it is a note about the write, never a reason to fail it.
 *
 * Pure: the root is passed in.
 */
import { ENGINE_VERSION } from '@prism3/engine';
import { EXECUTOR_REVISION } from './executor-revision';
import { readRecord, writeRecord, type RecordNode } from './file-record';

/** When the last commit that could change what Prism3 writes landed, in seconds (`git-stamp.mjs` `sourceTime`), or null when
 *  git can't say. A define on the plugin's main entry, declared here because the Studio's typecheck reads this file too. */
declare const PRISM3_BUILD_AT: number | null;
/** Whether this build is the one being published (`git-stamp.mjs` `publishMark`). Absent reads as no. */
declare const PRISM3_RELEASE: boolean;

export const BUILT_BY_KEY = 'prism3:builtBy';
export type BuildStamp = { readonly engine: string; readonly rev: number; readonly at: number };

/** This build, or null when it can't say when its source is from. Read at each call: a define in a bundle, a global in a test. */
export const thisBuild = (): BuildStamp | null =>
  typeof PRISM3_BUILD_AT === 'number' ? { engine: ENGINE_VERSION, rev: EXECUTOR_REVISION, at: PRISM3_BUILD_AT } : null;

const isStamp = (v: unknown): v is BuildStamp => {
  const s = v as BuildStamp | null;
  return !!s && typeof s === 'object' && typeof s.engine === 'string' && typeof s.rev === 'number' && Number.isFinite(s.at)
    // Dated past tomorrow, from a clock that was wrong: no build is, and it would hold the file for good.
    && s.at * 1000 < Date.now() + 86_400_000;
};

/** Every record's stamp, by name. Empty when there is none, or none that reads. */
export const readStamps = (root: RecordNode): Record<string, BuildStamp> => {
  try {
    const v = JSON.parse(readRecord(root, BUILT_BY_KEY) || '{}') as unknown;
    return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, s]) => isStamp(s))) as Record<string, BuildStamp> : {};
  } catch { return {}; }
};

/** Say that this release wrote each record in `names`; a build that isn't one says nothing. Never in a file that names a newer build: a write already going when
 *  that build wrote would take its name off, and the file would read as this build's to write. */
export const stampBuild = (root: RecordNode, names: readonly string[]): void => {
  const mine = typeof PRISM3_RELEASE === 'boolean' && PRISM3_RELEASE ? thisBuild() : null;
  if (!mine || !names.length || newerBuild(root, mine)) return;
  try { writeRecord(root, BUILT_BY_KEY, JSON.stringify({ ...readStamps(root), ...Object.fromEntries(names.map((n) => [n, mine])) })); } catch { /* a note about the write */ }
};

/** The newest release named in the file, when it is newer than this one; else null. */
export const newerBuild = (root: RecordNode, mine: BuildStamp | null = thisBuild()): BuildStamp | null => {
  if (!mine) return null;
  const newest = Object.values(readStamps(root)).reduce<BuildStamp | null>((a, b) => (a && a.at >= b.at ? a : b), null);
  return newest && newest.at > mine.at ? newest : null;
};

const named = (s: BuildStamp): string => `engine ${s.engine}, ${new Date(s.at * 1000).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
/** DRAFT (#6013): why nothing is written to this file, and the way out; null when this build may write. */
export const newerFileMessage = (root: RecordNode): string | null => {
  const mine = thisBuild(), theirs = newerBuild(root, mine);
  return mine && theirs ? `A newer release of Prism3 (${named(theirs)}) wrote this file, so this one (${named(mine)}) won't change it. Update Prism3: close it and open it again. If you added it from a folder, import a newer version. You can still look through the file here.` : null;
};
