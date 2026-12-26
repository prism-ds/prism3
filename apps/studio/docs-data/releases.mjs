/**
 * The releases page's data (#5983): every released engine version, newest first, and how many merged changes no version
 * holds yet. Read from the committed records, `docs/public/releases/index.json` (which each fold writes) and the pending
 * change notes in `packages/engine/changes/`, never typed here. `docs-unreleased.mjs` draws the changes.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const CHANGES = join(REPO, 'packages/engine/changes');

/** The releases, newest first: `{ version, from, date, counts, path }`, `path` relative to `/docs/`. */
export const releases = () => JSON.parse(readFileSync(join(REPO, 'docs/public/releases/index.json'), 'utf8')).releases
  .map(({ version, from, date, counts, md }) => ({ version, from, date, counts, path: `releases/${md.replace(/\.md$/, '.html')}` }));

/** The changes merged since the newest release: `{ since, count, byClass, notes }`. A pending change is one note file, and
 *  its class is the one its header declares. A note is `{ engine, breaking, text }`: `breaking` when it declares a breaking
 *  change to the token or the component contract, `text` its prose. */
export const unreleased = () => {
  const byClass = {}, texts = [];
  const notes = readdirSync(CHANGES).filter((f) => f.endsWith('.md') && f !== 'README.md');
  for (const f of notes) {
    const [, header, text] = /^---\n([\s\S]*?)^---$([\s\S]*)/m.exec(readFileSync(join(CHANGES, f), 'utf8')) ?? [];
    const engine = /^engine: *(\w+)/m.exec(header ?? '')?.[1];
    if (!engine) throw new Error(`docs-data/releases: packages/engine/changes/${f} declares no engine class`);
    byClass[engine] = (byClass[engine] ?? 0) + 1;
    texts.push({ engine, breaking: /^(token|component)-contract: *breaking/m.test(header), text: text.trim() });
  }
  return { since: releases()[0].version, count: notes.length, byClass, notes: texts };
};
