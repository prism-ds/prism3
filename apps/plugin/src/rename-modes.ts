/**
 * Prism3 Figma plugin — A CUSTOM MODE RENAMED AT LOAD, IN THE FILE (Q-HC2, owner decision A, 2026-12-22, on #4472).
 *
 * The engine moves a stored custom mode off a generated high-contrast name as the file opens (`renameClashingModes`). The
 * file's Figma modes and the mode's own shadow styles keep the old name until a Theme write. A mode is matched by name
 * (`claimModes`), so written as it stands the plan would add a second mode and leave every layer set to the first behind.
 * So Apply Theme renames them in place first, each under its own id, and what reads the file before that write reads the
 * old name as the renamed mode's.
 *
 * AND ONE A PERSON RENAMED (#5828, owner decision A, 2026-12-24): the panel sends each renamed mode's earlier names, and the
 * brand the file holds says which of them its Figma modes have (`renamedByHand`). The same renames then run.
 *
 * `renames` is `modeRenamesOf`, empty for every file with no such mode.
 *
 * Compiled under `tsconfig.main.json`.
 */
import type { BrandInput, ModeRename as LoadRename } from '@prism3/engine';
import type { StyleRule } from '@prism3/engine/figma';
import { pendingModeRenames, storedInput, type SharedDataPort } from './persist-figma';
import type { PreflightPlan } from './preflight';
import type { SgContract } from './style-guide';
import type { ThemeRecord } from './theme-record';
import type { VarCollection } from './write-figma';

/** A custom mode's name in the file and its name now. `brand` is set for one moved at load, by the added brand it made way for. */
export type ModeRename = Pick<LoadRename, 'from' | 'to'> & Partial<Pick<LoadRename, 'brand'>>;

/**
 * THE MODES A PERSON RENAMED since the file's last Theme write (#5828). `were` is the panel's record: each mode's earlier
 * names, newest first. The newest one the file's brand holds is the name its Figma mode has, so a mode renamed twice, or
 * renamed again after a write, is found. Not a rename: a mode whose own name the file already holds (one was removed, and
 * this one took its name), or a second mode claiming the same earlier name. Those are written by name, as before.
 */
export const renamedByHand = (held: BrandInput | null, input: BrandInput, were: unknown): ModeRename[] => {
  if (!held || !were || typeof were !== 'object') return [];
  const names = (b: BrandInput): string[] => (Array.isArray(b.customModes) ? b.customModes.map((c) => c.name) : []);
  const had = names(held), taken = new Set<string>();
  return names(input).flatMap((to) => {
    const was = Object.prototype.hasOwnProperty.call(were, to) ? (were as Record<string, unknown>)[to] : null;
    const from = had.includes(to) || !Array.isArray(was) ? undefined : was.find((n): n is string => typeof n === 'string' && had.includes(n));
    if (from === undefined || taken.has(from)) return [];
    taken.add(from);
    return [{ from, to }];
  });
};

/** Every mode to rename in the file: the ones moved at load, then the ones the person renamed. */
export const modeRenamesOf = (root: SharedDataPort, input: BrandInput, were?: unknown): ModeRename[] => {
  let held: BrandInput | null = null;
  try { held = storedInput(root); } catch { /* a brand this build can't read names no mode */ }
  const load = pendingModeRenames(root);
  return [...load, ...renamedByHand(held, input, were).filter((r) => !load.some((l) => l.from === r.from))];
};

/** One Figma mode to rename. */
export type ModeMove = { readonly collection: VarCollection; readonly modeId: string; readonly from: string; readonly to: string };

/** The modes to rename: in each collection Theme writes, the mode under the old name. The new name is planned on `brand`
 *  since every added mode is a brand (#5642), so the renamed mode is kept beside it, as any old brand mode is. None where
 *  the collection already holds the new name (a write that stopped part-way), or, for a mode moved at load, still plans the
 *  old one. For one a person renamed, a mode planned under the old name is another they added since: it is made anew. */
export const modeMovesOf = (collections: readonly VarCollection[], planned: NonNullable<PreflightPlan['modes']>, renames: readonly ModeRename[]): ModeMove[] =>
  renames.flatMap(({ from, to, brand }) => collections.flatMap((collection) => {
    const names = planned.filter((p) => p.collection === collection.name).flatMap((p) => p.names);
    const mode = collection.modes.find((m) => m.name === from);
    return mode && names.length && planned.some((p) => p.names.includes(to)) && (brand === undefined || !names.includes(from)) && !collection.modes.some((m) => m.name === to)
      ? [{ collection, modeId: mode.modeId, from, to }] : [];
  }));

/** The pre-flight's plan with each mode to be renamed under the name the file holds, so the capacity check counts it once.
 *  Where the old name is planned too, for a mode added under it, the plan already counts one held and one new. */
export const beforeMoves = (plan: PreflightPlan, moves: readonly ModeMove[]): PreflightPlan => !moves.length ? plan : {
  ...plan,
  modes: plan.modes?.map((p) => ({ ...p, names: p.names.map((n) => moves.find((m) => m.collection.name === p.collection && m.to === n && !p.names.includes(m.from))?.from ?? n) })),
};

/** The style rename pass's rules for the renamed modes' own shadow styles, `shadow-<mode>/<step>`. */
export const modeStyleRules = (renames: readonly ModeRename[]): StyleRule[] => renames.map(({ from, to }) => ({
  id: `mode-${from}`, since: '', why: 'Q-HC2, #5828: the custom mode was renamed',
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
export const recordAsRenamed = (rec: ThemeRecord, renames: readonly ModeRename[]): ThemeRecord => {
  if (!renames.length) return rec;
  const rules = modeStyleRules(renames);
  return {
    ...rec,
    c: rec.c.map(([name, c]) => [name, { ...c, m: c.m.map((ms) => ms.map((m) => renames.find((r) => r.from === m)?.to ?? m)) }]),
    s: { ...rec.s, effect: Object.fromEntries(Object.entries(rec.s.effect ?? {}).map(([n, v]) => [rules.find((r) => r.domain('shadow-styles', n))?.map('shadow-styles', n) ?? n, v])) },
  };
};
