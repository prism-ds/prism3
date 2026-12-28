/**
 * Prism3 Figma plugin — A CUSTOM MODE RENAMED AT LOAD, IN THE FILE (Q-HC2, owner decision A, 2026-12-22, on #4472).
 *
 * The engine moves a stored custom mode off a generated high-contrast name as the file opens (`renameClashingModes`). The
 * file's Figma modes and the mode's own shadow styles keep the old name until a Theme write. A mode is matched by name
 * (`claimModes`), so written as it stands the plan would add a second mode and leave every layer set to the first behind.
 * So Apply Theme renames them in place first, each under its own id, and what reads the file before that write reads the
 * old name as the renamed mode's.
 *
 * AND ONE A PERSON RENAMED (#5828, owner decision A, 2026-12-24). The panel follows each custom mode from the name the file
 * last held, and sends the names its Figma mode can have, newest first: none for a mode added since. `resolveModes` holds
 * them against the modes a collection has. A removed mode whose name another now has steps aside as `promo-2` under its own id,
 * its layers with it, so it is never taken over; Clean up offers it.
 *
 * Compiled under `tsconfig.main.json`.
 */
import { fileBrandSlug, modesAsBrands, type BrandInput } from '@prism3/engine';
import type { StyleRule } from '@prism3/engine/figma';
import { pendingModeRenames, type SharedDataPort } from './persist-figma';
import type { PreflightPlan } from './preflight';
import type { SgContract } from './style-guide';
import type { ThemeRecord } from './theme-record';
import { modesAsideOf, type ModeAside, type VarCollection } from './write-figma';

/** The names each added brand's Figma mode can have, newest first, as the panel sends them (`modesWere`, `messages.ts`), with
 *  a mode moved at load found under its old name too. A mode with no entry is matched by its own name. */
export type ModeNames = ReadonlyMap<string, readonly string[]>;
/** The names an added mode goes by in Figma: its brand's, which is its mode in `brand` (#4472), and its own, in a collection
 *  from before added modes were brands (#5642). */
export const modeKeysOf = (input: BrandInput): string[] => {
  const customs = Array.isArray(input.customModes) ? input.customModes : [];
  return [...new Set([...modesAsBrands(customs, fileBrandSlug(input.id, input.root ?? 'prism')).map((c) => c.brand), ...customs.map((c) => c.name)])];
};
export const modeNamesOf = (root: SharedDataPort, input: BrandInput, were?: unknown): ModeNames => {
  const said = were && typeof were === 'object' ? were as Record<string, unknown> : {}, load = pendingModeRenames(root);
  return new Map(modeKeysOf(input).flatMap((name): [string, string[]][] => {
    const own = Object.prototype.hasOwnProperty.call(said, name) && Array.isArray(said[name]) ? (said[name] as unknown[]).filter((n): n is string => typeof n === 'string') : null;
    if (!own && !load.some((l) => l.to === name)) return [];
    return [[name, (own ?? [name]).flatMap((n) => [n, ...load.filter((l) => l.to === n).map((l) => l.from)])]];
  }));
};

/** A mode to rename. `aside`: one nobody has now, out of the way of a mode that took its name. */
export type ModeRename = { readonly from: string; readonly to: string; readonly aside?: true };

/**
 * WHICH OF THE MODES `held` BECOMES WHICH OF `now` (#5828). A mode with no entry in `names` keeps the one under its own
 * name; then each with one takes the first of its names that is there and nobody has. A held mode left over steps aside, under
 * the first free `-2`, where its name is in `planned`, so the mode that has the name now is made anew, or where another takes
 * it (a collection from before #5642 plans no custom mode, and still holds them).
 */
export const resolveModes = (held: readonly string[], now: readonly string[], names: ModeNames, planned: readonly string[] = now): ModeRename[] => {
  const has = new Map<string, string>();
  for (const to of now) if (!names.has(to) && held.includes(to)) has.set(to, to);
  for (const to of now) { const from = names.get(to)?.find((n) => held.includes(n) && !has.has(n)); if (from !== undefined) has.set(from, to); }
  const used = new Set([...held, ...now, ...planned]);
  const free = (name: string): string => { let n = 2; while (used.has(`${name}-${n}`)) n++; used.add(`${name}-${n}`); return `${name}-${n}`; };
  const taken = new Set([...planned, ...has.values()]);
  return [
    ...held.filter((h) => !has.has(h) && taken.has(h)).map((h) => ({ from: h, to: free(h), aside: true as const })),
    ...[...has].filter(([from, to]) => from !== to).map(([from, to]) => ({ from, to })),
  ];
};

/** One Figma mode to rename, `from` the name it has before any of them. */
export type ModeMove = ModeRename & { readonly collection: VarCollection; readonly modeId: string };

/** The modes to rename in each collection Theme writes. The new name is planned on `brand` since every added mode is a brand
 *  (#5642), so elsewhere a renamed mode is kept beside it, as any old brand mode is, and none steps aside. */
export const modeMovesOf = (collections: readonly VarCollection[], planned: NonNullable<PreflightPlan['modes']>, names: ModeNames): ModeMove[] =>
  !names.size ? [] : collections.flatMap((collection) => {
    const here = planned.filter((p) => p.collection === collection.name).flatMap((p) => p.names);
    if (!here.length) return [];
    const now = [...new Set([...here, ...[...names.keys()].filter((n) => planned.some((p) => p.names.includes(n)))])];
    return resolveModes(collection.modes.map((m) => m.name), now, names, here)
      .map((r) => ({ ...r, collection, modeId: collection.modes.find((m) => m.name === r.from)!.modeId }));
  });

/** Rename them. Figma refuses a name another mode in the collection has, so one waits for its name to come free, and two
 *  that swap go through a spare name, one each at most: past that no name is coming free, and it stops with an error. */
export const renameModes = (moves: readonly ModeMove[]): void => {
  let left = [...moves];
  const spared = new Set<ModeMove>();
  while (left.length) {
    const next = left.find((m) => !m.collection.modes.some((x) => x.name === m.to && x.modeId !== m.modeId));
    if (next) { next.collection.renameMode(next.modeId, next.to); left = left.filter((m) => m !== next); continue; }
    const stuck = left.find((m) => !spared.has(m));
    if (!stuck) throw new Error(`no free name for the mode "${left[0]!.from}" in "${left[0]!.collection.name}"`);
    spared.add(stuck);
    const { collection, modeId, from } = stuck;
    let n = 1;
    while (collection.modes.some((x) => x.name === `${from}-moving-${n}`)) n++;
    collection.renameMode(modeId, `${from}-moving-${n}`);
  }
};

/** The pre-flight's plan as the file reads before the renames, so the capacity check counts each renamed mode once: under the
 *  name it has now, and a mode made anew under a name the file has for another, as one the file lacks. */
export const beforeMoves = (plan: PreflightPlan, moves: readonly ModeMove[]): PreflightPlan => !moves.length ? plan : {
  ...plan,
  modes: plan.modes?.map((p) => {
    const here = moves.filter((m) => m.collection.name === p.collection);
    return { ...p, names: p.names.map((n) => here.find((m) => m.to === n)?.from ?? (here.some((m) => m.from === n) ? `${n} (new)` : n)) };
  }),
};

/** The run log's line for the modes that stepped aside. DRAFT copy. */
export const modesAsideNote = (moves: readonly ModeMove[]): string => {
  const names = [...new Map(moves.filter((m) => m.aside).map((m) => [m.from, m.to]))];
  return names.length ? `${names.length} removed ${names.length === 1 ? 'mode' : 'modes'} renamed, since a new one has the name (${names.map(([from, to]) => `${from}→${to}`).join(', ')}). Layers set to ${names.length === 1 ? 'it stay on it' : 'them stay on them'}` : '';
};

/** The modes a person made under a name Theme writes (#5279), in each collection it writes: `reconcileModes` renames each. */
export type HandMode = ModeAside & { collection: string; of: VarCollection };
export const handModesOf = (collections: readonly VarCollection[], planned: NonNullable<PreflightPlan['modes']>): HandMode[] =>
  collections.flatMap((c) => {
    const names = [...new Set(planned.filter((p) => p.collection === c.name).flatMap((p) => p.names))];
    return names.length ? modesAsideOf(c, names).map((m) => ({ ...m, collection: c.name, of: c })) : [];
  });
/** The run log's line for them, one mode to a clause. DRAFT copy. */
export const handModesNote = (modes: readonly HandMode[]): string => {
  const by = new Map<string, string[]>();
  for (const m of modes) by.set(`${m.from}→${m.to}`, [...(by.get(`${m.from}→${m.to}`) ?? []), m.collection]);
  if (!by.size) return '';
  const one = by.size === 1 && modes.length === 1;
  return `Kept ${one ? 'a mode' : 'modes'} you made, under ${one ? 'a new name' : 'new names'}, since Prism3 writes one with that name (${[...by].map(([move, cols]) => `${move} on ${cols.join(' and ')}`).join(', ')}). Layers set to ${one ? 'it stay on it' : 'them stay on them'}`;
};

/** The same, for the ones Prism3 only presumes are its own (#6782): nothing says who made them, so the line doesn't. DRAFT copy. */
export const presumedModesNote = (modes: readonly HandMode[]): string => {
  const line = movesOf(modes.filter((m) => m.presumed)), one = modes.filter((m) => m.presumed).length === 1;
  return line && `Renamed ${one ? 'a mode' : 'modes'} Prism3 writes again (${line}). ${one ? 'It is' : 'They are'} from before it kept track of its modes, so it can't tell who made ${one ? 'it' : 'them'}. Layers set to ${one ? 'it stay on it, with the values it' : 'them stay on them, with the values they'} had`;
};
/** Each move once, with the collections it was made in: `dark→dark-2 on size and control`. */
const movesOf = (modes: readonly HandMode[]): string => {
  const by = new Map<string, string[]>();
  for (const { from, to, collection } of modes) by.set(`${from}→${to}`, [...(by.get(`${from}→${to}`) ?? []), collection]);
  return [...by].map(([move, cols]) => `${move} on ${cols.join(' and ')}`).join(', ');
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
 *  added. A style's print covers its name, so the renamed shadow styles list as changed. `now` is `modeKeysOf` the brand. */
export const recordAsRenamed = (rec: ThemeRecord, names: ModeNames, now: readonly string[]): ThemeRecord => {
  const renames = names.size ? resolveModes([...new Set(rec.c.flatMap(([, c]) => c.m.flat()))], now, names) : [];
  if (!renames.length) return rec;
  const rules = modeStyleRules(renames);
  return {
    ...rec,
    c: rec.c.map(([name, c]) => [name, { ...c, m: c.m.map((ms) => ms.map((m) => renames.find((r) => r.from === m)?.to ?? m)) }]),
    s: { ...rec.s, effect: Object.fromEntries(Object.entries(rec.s.effect ?? {}).map(([n, v]) => [rules.find((r) => r.domain('shadow-styles', n))?.map('shadow-styles', n) ?? n, v])) },
  };
};
