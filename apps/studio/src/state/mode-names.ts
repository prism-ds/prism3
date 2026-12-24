/**
 * THE NAME THE FILE LAST HELD FOR EACH CUSTOM MODE (#5828, owner decision A, 2026-12-24), so Update file renames a mode's
 * Figma mode when the mode is renamed here, and layers set to it stay on it (`apps/plugin/src/rename-modes.ts`).
 *
 * WHAT IT HOLDS: only what differs. A renamed mode, by its name now: the name the file held. A mode added here: null, so it
 * is never taken for one that was renamed or removed, even under its name. Any other mode is not in it, and is found in the
 * file by its name, as every mode of a brand just loaded is.
 *
 * WHOSE IT IS: the load's the brand came from (`Provenance`), as `keptGradients` is, so Reset, Undo and a load each find
 * their own. It is kept with unsaved work (`kept-work.ts`).
 *
 * AN APPLY takes a while, and a mode can be renamed meanwhile. `posted` starts a second ledger, against the names being
 * written; once the file holds them it takes the first one's place, and after a refused or failed apply the first stands.
 */
import type { Provenance } from '../provenance';

export type ModeNames = Readonly<Record<string, string | null>>;
type Ledger = { held: Record<string, string | null>; since: Record<string, string | null> | null };
const ledgers = new WeakMap<Provenance, Ledger>();
const of = (p: Provenance): Ledger => { let l = ledgers.get(p); if (!l) ledgers.set(p, l = { held: {}, since: null }); return l; };
const each = (p: Provenance, f: (names: Record<string, string | null>) => void): void => { const l = of(p); f(l.held); if (l.since) f(l.since); };

export const modeAdded = (p: Provenance, name: string): void => each(p, (n) => { n[name] = null; });
export const modeRemoved = (p: Provenance, name: string): void => each(p, (n) => { delete n[name]; });
export const modeRenamed = (p: Provenance, was: string, now: string): void => each(p, (n) => {
  const file = was in n ? n[was]! : was;
  delete n[was];
  if (file !== now) n[now] = file;
});

/** The ledger, or undefined when nothing differs from the file. */
export const modeNamesOf = (p: Provenance): ModeNames | undefined => {
  const held = ledgers.get(p)?.held;
  return held && Object.keys(held).length ? { ...held } : undefined;
};
/** Take back a ledger kept with unsaved work. Read defensively: it comes from storage. */
export const keepModeNames = (p: Provenance, names: unknown): void => {
  if (!names || typeof names !== 'object') return;
  of(p).held = Object.fromEntries(Object.entries(names).filter((e): e is [string, string | null] => e[1] === null || typeof e[1] === 'string'));
};
/** The brand is on its way to the file: call the result with whether the file took it. */
export const modesPosted = (p: Provenance): ((took: boolean) => void) => {
  const l = of(p);
  l.since = {};
  return (took) => { if (took && l.since) l.held = l.since; l.since = null; };
};
