/**
 * Prism3 Figma plugin — A CUSTOM MODE RENAMED AT LOAD, IN THE FILE (Q-HC2, owner decision A, 2026-12-22, on #4472).
 *
 * The engine moves a stored custom mode off a generated high-contrast name as the file opens (`renameClashingModes`). The
 * file's Figma modes and the mode's own shadow styles keep the old name until a Theme write. A mode is matched by name
 * (`claimModes`), so written as it stands the plan would add a second mode and leave every layer set to the first behind.
 * So Apply Theme renames them in place first, each under its own id, and what reads the file before that write reads the
 * old name as the renamed mode's.
 *
 * `renames` is `modeNameMoves` for a Theme write, which adds the renames made by hand (#5828), and `pendingModeRenames`
 * (`persist-figma.ts`) for what reads the file's own stored brand. Empty for a file whose modes keep their names.
 *
 * Compiled under `tsconfig.main.json`.
 */
import type { BrandInput, ModeRename } from '@prism3/engine';
import { BRAND_COLLECTION, type StyleRule } from '@prism3/engine/figma';
import { NS, pendingModeRenames, storedInput, type SharedDataPort } from './persist-figma';
import type { PreflightPlan } from './preflight';
import type { SgContract } from './style-guide';
import type { ThemeRecord } from './theme-record';
import type { VarCollection } from './write-figma';

/** A mode's name in the file, and the name it takes. */
export type NameMove = Pick<ModeRename, 'from' | 'to'>;

const MOVED = 'modesMoved';
/** The names an unfinished run has already moved, by the name the stored brand has: the stored brand is written last, so a run
 *  that stopped part-way leaves it on the old names, and the next must not rename twice (a swap would swap back). */
const movedOf = (root: SharedDataPort): Record<string, string> => { try { return JSON.parse(root.getSharedPluginData(NS, MOVED) || '{}') as Record<string, string>; } catch { return {}; } };
export const stampMoved = (root: SharedDataPort, moves: readonly NameMove[]): void => {
  if (!moves.length) return;
  const was = movedOf(root), at = new Map(Object.entries(was).map(([k, v]) => [v, k]));
  root.setSharedPluginData(NS, MOVED, JSON.stringify({ ...was, ...Object.fromEntries(moves.map((m) => [at.get(m.from) ?? m.from, m.to])) }));
};
/** The stored brand has the new names now. */
export const clearMoved = (root: SharedDataPort): void => { if (root.getSharedPluginData(NS, MOVED)) root.setSharedPluginData(NS, MOVED, ''); };

/**
 * EVERY CUSTOM MODE TO RENAME IN THE FILE before `input` is written (#5828, owner decision A, 2026-12-24), as one set that
 * holds at once: a name one mode leaves can be another's in the same set. `names` is what the panel sends (`mode-names.ts`):
 * for a mode renamed or added since, the name the file held, or null for a new one. A mode it doesn't name is found by its own.
 *   - A renamed mode takes its new name.
 *   - A mode added under the name of one that was removed is not that one, so the old one steps aside to the first free
 *     `<name>-2`, as `renameClashingModes` names one: its layers keep it and its values, and Clean up offers it. DRAFT rule.
 *   - The renames made at load (`pendingModeRenames`) are in the set too, and a rename by hand of such a mode replaces its own.
 */
export const modeNameMoves = (root: SharedDataPort, input: BrandInput, names: Readonly<Record<string, string | null>> = {}): NameMove[] => {
  const pending = pendingModeRenames(root);
  let stored: BrandInput | null = null;
  try { stored = storedInput(root); } catch { /* unreadable: nothing is known of its modes */ }
  const now = (input.customModes ?? []).map((m) => m.name), moved = movedOf(root);
  const inFile = (n: string): string => { const raw = pending.find((r) => r.to === n)?.from ?? n; return moved[raw] ?? raw; };
  const held = new Set((stored?.customModes ?? []).map((m) => moved[m.name] ?? m.name));
  const out = now.flatMap((to): NameMove[] => {
    const was = to in names ? names[to]! : to, from = was === null ? null : inFile(was);
    return from !== null && from !== to && held.has(from) ? [{ from, to }] : [];
  });
  const taken = new Set([...held, ...now]);
  for (const n of now) {
    const renamed = out.some((m) => m.to === n);
    if (!held.has(n) || !(names[n] === null || renamed) || out.some((m) => m.from === n)) continue;
    let k = 2;
    while (taken.has(`${n}-${k}`)) k++;
    taken.add(`${n}-${k}`);
    out.push({ from: n, to: `${n}-${k}` });
  }
  return out;
};

/** One Figma mode to rename. */
export type ModeMove = NameMove & { readonly collection: VarCollection; readonly modeId: string };

/** The modes to rename: in each collection Theme writes, the mode under the old name. The new name is planned on `brand`
 *  since every added mode is a brand (#5642), so the renamed mode is kept beside it, as any old brand mode is. None where
 *  the collection already holds the new name (a write that stopped part-way) and isn't moving it too, or, off `brand`, still
 *  plans the old one (on `brand` a new mode has it by then). */
export const modeMovesOf = (collections: readonly VarCollection[], planned: NonNullable<PreflightPlan['modes']>, renames: readonly NameMove[]): ModeMove[] =>
  collections.flatMap((collection) => {
    const names = planned.filter((p) => p.collection === collection.name).flatMap((p) => p.names);
    if (!names.length) return [];
    const has = (n: string) => collection.modes.find((m) => m.name === n);
    let live = renames.filter((r) => has(r.from) && (!names.includes(r.from) || collection.name === BRAND_COLLECTION));
    // A name somebody else's mode holds stays theirs, so what would take it stays put, and so does what would follow that one.
    for (let n = -1; n !== live.length;) { n = live.length; live = live.filter((r) => !has(r.to) || live.some((x) => x.from === r.to)); }
    return live.map(({ from, to }) => ({ collection, modeId: has(from)!.modeId, from, to }));
  });

/** Rename `items` at once: one whose new name another still holds waits for it, and a ring of them goes through a spare name. */
export const renameAtOnce = (items: readonly ModeMove[], held: Iterable<string>, rename: (item: ModeMove, name: string) => void): void => {
  const names = new Set(held);
  const queue = items.map((item) => ({ item, from: item.from }));
  while (queue.length) {
    const free = queue.findIndex((q) => !names.has(q.item.to)), q = queue[Math.max(free, 0)]!;
    let name = q.item.to;
    if (free < 0) while (names.has(name)) name += '~'; else queue.splice(free, 1);
    rename(q.item, name);
    names.delete(q.from);
    names.add(q.from = name);
  }
};

/** The pre-flight's plan with each mode under the name the file holds for it, so the capacity check counts it once, and a new
 *  mode that takes a moving one's name counts as new. */
export const beforeMoves = (plan: PreflightPlan, moves: readonly ModeMove[]): PreflightPlan => !moves.length ? plan : {
  ...plan,
  modes: plan.modes?.map((p) => { const mine = moves.filter((m) => m.collection.name === p.collection);
    return { ...p, names: p.names.map((n) => mine.find((m) => m.to === n)?.from ?? (mine.some((m) => m.from === n) ? `${n} (new)` : n)) }; }),
};

/** The style rename pass's rules for the renamed modes' own shadow styles, `shadow-<mode>/<step>`. Only a file from before every
 *  added mode was a brand (#5642) has them, and the pass moves one only onto a name the plan still writes. */
export const modeStyleRules = (renames: readonly NameMove[]): StyleRule[] => renames.map(({ from, to }) => ({
  id: `mode-${from}`, since: '', why: 'Q-HC2: the custom mode was renamed at load',
  domain: (collection, name) => collection === 'shadow-styles' && name.startsWith(`shadow-${from}/`),
  map: (_, name) => `shadow-${to}/${name.slice(`shadow-${from}/`.length)}`,
}));

/** Clean up's plan before the rename: a mode or a shadow style the file still holds under the old name is planned too. */
export const withOldNames = (names: readonly string[], renames: readonly ModeRename[]): string[] => names.flatMap((n) => {
  const r = renames.find((x) => n === x.to || n.startsWith(`shadow-${x.to}/`));
  return r ? [n, n.replace(r.to, r.from)] : [n];
});

/** The style guide's contract before the rename: the file's mode under the old name reads the custom mode's, never the
 *  generated high contrast that has the name now (which is no Figma mode). */
export const contractAsHeld = (contract: SgContract, renames: readonly ModeRename[]): SgContract => !renames.length ? contract
  : contract.filter((m) => !renames.some((r) => r.from === m.mode)).map((m) => ({ ...m, mode: renames.find((r) => r.to === m.mode)?.from ?? m.mode }));

/** The record of what Theme last wrote, its modes and shadow styles under their new names, so a rename lists nothing as
 *  added. A style's print covers its name, so the renamed shadow styles list as changed. */
export const recordAsRenamed = (rec: ThemeRecord, renames: readonly NameMove[]): ThemeRecord => {
  if (!renames.length) return rec;
  const rules = modeStyleRules(renames);
  return {
    ...rec,
    c: rec.c.map(([name, c]) => [name, { ...c, m: c.m.map((ms) => ms.map((m) => renames.find((r) => r.from === m)?.to ?? m)) }]),
    s: { ...rec.s, effect: Object.fromEntries(Object.entries(rec.s.effect ?? {}).map(([n, v]) => [rules.find((r) => r.domain('shadow-styles', n))?.map('shadow-styles', n) ?? n, v])) },
  };
};
