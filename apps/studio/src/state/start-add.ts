/**
 * Start's add mode ends here (#5345 step 3), with no DOM: a source's brand goes into the file's own brand as modes, and
 * the fields a brand mode cannot hold are named. The engine does the work (`addBrand`, docs/47 §3 step 2); this
 * file asks it, compiles the result the way the store will, and hands back words, never a half-added file.
 *
 * A REFUSAL IS THE ENGINE'S OWN WORDS. `addBrand` throws when the brand is the file's own, and `brandTheme` throws
 * when the result does not compile; either message is returned as it came, behind one line of context (`START_COPY.addRefused`).
 */
import { addBrand, droppedSet, type BrandInput, type BrandModes, type ModeSetting } from '@prism3/engine';
import { assertEngineTakes, engineRefusal } from './engine-takes';
import { customModeLabel, modeLabel } from './mode-label';
import { modeRemovalEffects } from './name-refs';
import { brandNameOf } from './file-brands';
import { START_COPY } from './start-review';

/** What an add did, for the screen that says it. `input` is the file's brand with the new modes in. */
export type Added = {
  readonly input: BrandInput;
  /** The brand's name as the screen shows it. */
  readonly name: string;
  /** Each color mode it has in the file, as the brand menu counts them: the high contrast made for it too. */
  readonly modes: readonly string[];
  /** Modes of this brand the file already held, updated in place (a second add of the same brand). */
  readonly updated: readonly string[];
  /** The colors already in the file that this add gave another value, by palette name, in the file's order (#6781): only a
   *  brand added again changes any. */
  readonly recolored: readonly string[];
  /** On a second add: what was changed on the brand's modes in the file and stayed (#6876), its name included, and what couldn't stay. */
  readonly kept: readonly string[];
  readonly notKept: readonly string[];
  /** And, on a brand with no record of its last add, what its design.md set where the file had nothing. */
  readonly brought: readonly string[];
  /** Each field its design.md sets that a brand mode cannot hold, with what the file kept. Not its name, which its modes do keep (`withTypedName`). */
  readonly dropped: BrandModes['dropped'];
};

/** The name to keep for a brand its design.md calls `typed` (Q-AM2 A): only where that says more than the brand's slug does, neither the
 *  slug itself nor the words read off it. */
const typedFor = (typed: string, slug: string): string | undefined => (typed !== slug && typed !== customModeLabel(slug) ? typed : undefined);
/** `input` with the added brand's name on its `modes`: its design.md's, or the one typed in the file since it was last added (#6876). */
const withTypedName = (input: BrandInput, modes: readonly string[], typed: string, file: BrandInput): { input: BrandInput; keptName?: string } => {
  const slug = input.customModes?.find((c) => c.name === modes[0])?.brand;
  if (slug === undefined) return { input };
  const was = file.customModes?.find((c) => c.brand === slug), theirs = typedFor(typed, slug), last = was?.imported?.name;
  const byHand = was && (last === undefined ? was.brandName !== undefined : was.brandName !== typedFor(last, slug)) && was.brandName !== theirs;
  const name = byHand ? was.brandName : theirs;
  return { input: { ...input, customModes: input.customModes!.map((c) => (modes.includes(c.name) && name !== undefined ? { ...c, brandName: name } : c)) },
    ...(byHand ? { keptName: name ?? customModeLabel(slug) } : {}) };
};
/** One setting, in the words a brand's removal uses (`modeRemovalEffects`), or `off` where the file has none. A color setting says its mode. */
export const settingLine = (s: ModeSetting, off: string = START_COPY.settingOff): string => {
  const at = s.path.reduceRight<unknown>((v, k) => ({ [k]: v }), s.value ?? '');
  const line = modeRemovalEffects({ [s.map]: { x: at } } as unknown as BrandInput, 'x')[0]!;
  return `${s.appearance ? `${modeLabel(s.appearance)} · ` : ''}${s.value === undefined ? `${line.split(/ = | at (?=$)| → /)[0]}, ${off}` : line}`;
};
/** Add `incoming` to `file` as modes, or the engine's refusal. `engine` is a seam for a test. */
export const addToFile = (
  file: BrandInput, incoming: BrandInput, engine: (f: BrandInput, i: BrandInput) => BrandModes = (f, i) => addBrand(f, i, (x) => engineRefusal(x) === null),
): { readonly added: Added } | { readonly refused: string } => {
  let r: BrandModes, keptName: string | undefined;
  try {
    r = engine(file, incoming);
    const named = withTypedName(r.input, r.modes.map((m) => m.name), incoming.name?.trim() || incoming.id.trim(), file);
    r = { ...r, input: named.input };
    keptName = named.keptName;
    assertEngineTakes(r.input);   // as the store asks it: a brand the engine refuses is never put in the file
  } catch (e) { return { refused: (e as Error).message }; }
  // Q-AM3 A: where another brand shows the name, the result names the brand as the panel does.
  const added = r.input.customModes?.find((c) => c.name === r.modes[0]?.name) as { brand?: string; brandName?: string } | undefined;
  const shown = added?.brand ? brandNameOf(added.brand, r.input) : undefined;
  const name = shown !== undefined && (added!.brandName || shown !== customModeLabel(added!.brand!)) ? shown : incoming.name ?? incoming.id;
  return { added: { input: r.input, name, modes: [...r.modes, ...r.generated].map((m) => modeLabel(m.appearance)), updated: r.updated, recolored: r.recoloredPalettes,
    kept: [...(keptName === undefined ? [] : [START_COPY.keptName(keptName)]), ...r.kept.map((s) => settingLine(s))], notKept: r.notKept.map((s) => settingLine(s)), brought: r.brought.map((s) => settingLine(s)), dropped: droppedSet(r.dropped).filter((d) => d.field !== 'name') } };
};

/** The result screen's rows for the fields the brand's modes could not hold, one line each, in the engine's order.
 *  Empty when nothing was dropped (the screen then shows no section). */
export const droppedLines = (a: Added): string[] => a.dropped.map((d) => START_COPY.droppedRow(d.field, d.kept));
