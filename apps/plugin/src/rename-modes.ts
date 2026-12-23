/**
 * Prism3 Figma plugin — A CUSTOM MODE RENAMED AT LOAD, IN THE FILE (Q-HC2, owner decision A, 2026-12-22, on #4472).
 *
 * The engine moves a stored custom mode off a generated high-contrast name as the file opens (`renameClashingModes`). The
 * file's Figma modes and the mode's own shadow styles keep the old name until a Theme write. A mode is matched by name
 * (`claimModes`), so written as it stands the plan would add a second mode and leave every layer set to the first behind.
 * So Apply Theme renames them in place first, each under its own id, and what reads the file before that write reads the
 * old name as the renamed mode's.
 *
 * `renames` is `pendingModeRenames` (`persist-figma.ts`), empty for every file with no such mode. A name the person gives
 * the mode before the first Theme write is not in it, so that mode is added anew, as any rename by hand is today.
 *
 * Compiled under `tsconfig.main.json`.
 */
import type { ModeRename } from '@prism3/engine';
import type { StyleRule } from '@prism3/engine/figma';
import type { PreflightPlan } from './preflight';
import type { SgContract } from './style-guide';
import type { ThemeRecord } from './theme-record';
import type { VarCollection } from './write-figma';

/** One Figma mode to rename. */
export type ModeMove = { readonly collection: VarCollection; readonly modeId: string; readonly from: string; readonly to: string };

/** The modes to rename: in each collection Theme writes, the mode under the old name. The new name is planned on `brand`
 *  since every added mode is a brand (#5642), so the renamed mode is kept beside it, as any old brand mode is. None where
 *  the collection already holds the new name (a write that stopped part-way) or still plans the old one. */
export const modeMovesOf = (collections: readonly VarCollection[], planned: NonNullable<PreflightPlan['modes']>, renames: readonly ModeRename[]): ModeMove[] =>
  renames.flatMap(({ from, to }) => collections.flatMap((collection) => {
    const names = planned.filter((p) => p.collection === collection.name).flatMap((p) => p.names);
    const mode = collection.modes.find((m) => m.name === from);
    return mode && names.length && planned.some((p) => p.names.includes(to)) && !names.includes(from) && !collection.modes.some((m) => m.name === to)
      ? [{ collection, modeId: mode.modeId, from, to }] : [];
  }));

/** The pre-flight's plan with each mode to be renamed under the name the file holds, so the capacity check counts it once. */
export const beforeMoves = (plan: PreflightPlan, moves: readonly ModeMove[]): PreflightPlan => !moves.length ? plan : {
  ...plan,
  modes: plan.modes?.map((p) => ({ ...p, names: p.names.map((n) => moves.find((m) => m.collection.name === p.collection && m.to === n)?.from ?? n) })),
};

/** The style rename pass's rules for the renamed modes' own shadow styles, `shadow-<mode>/<step>`. */
export const modeStyleRules = (renames: readonly ModeRename[]): StyleRule[] => renames.map(({ from, to }) => ({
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
export const recordAsRenamed = (rec: ThemeRecord, renames: readonly ModeRename[]): ThemeRecord => {
  if (!renames.length) return rec;
  const rules = modeStyleRules(renames);
  return {
    ...rec,
    c: rec.c.map(([name, c]) => [name, { ...c, m: c.m.map((ms) => ms.map((m) => renames.find((r) => r.from === m)?.to ?? m)) }]),
    s: { ...rec.s, effect: Object.fromEntries(Object.entries(rec.s.effect ?? {}).map(([n, v]) => [rules.find((r) => r.domain('shadow-styles', n))?.map('shadow-styles', n) ?? n, v])) },
  };
};
