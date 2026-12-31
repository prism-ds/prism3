/**
 * Start's add mode ends here (#5345 step 3), with no DOM: a source's brand goes into the file's own brand as modes, and
 * the fields a brand mode cannot hold are named. The engine does the work (`addBrandAsModes`, docs/47 §3 step 2); this
 * file asks it, compiles the result the way the store will, and hands back words, never a half-added file.
 *
 * A REFUSAL IS THE ENGINE'S OWN WORDS. `addBrandAsModes` throws when the brand is the file's own, and `brandTheme` throws
 * when the result does not compile; either message is returned as it came, behind one line of context (`START_COPY.addRefused`).
 */
import { addBrandAsModes, type BrandInput, type BrandModes } from '@prism3/engine';
import { assertEngineTakes } from './engine-takes';
import { customModeLabel } from './mode-label';
import { brandNameOf } from './file-brands';
import { START_COPY } from './start-review';

/** What an add did, for the screen that says it. `input` is the file's brand with the new modes in. */
export type Added = {
  readonly input: BrandInput;
  /** The brand's name as the screen shows it. */
  readonly name: string;
  readonly modes: readonly string[];
  /** Modes of this brand the file already held, updated in place (a second add of the same brand). */
  readonly updated: readonly string[];
  /** The colors already in the file that this add gave another value, by palette name, in the file's order (#6781): only a
   *  brand added again changes any. */
  readonly recolored: readonly string[];
  /** Each design.md field a brand mode cannot hold, by field, with what the file kept. */
  readonly dropped: BrandModes['dropped'];
};

/** `input` with the added brand's name as its design.md wrote it kept on its `modes` (Q-AM2 A), where that says more than
 *  the brand's slug does: neither the slug itself nor the words read off it. */
const withTypedName = (input: BrandInput, modes: readonly string[], typed: string): BrandInput => ({
  ...input,
  customModes: input.customModes?.map((c) => (modes.includes(c.name) && c.brand !== undefined && typed !== c.brand && typed !== customModeLabel(c.brand)
    ? { ...c, brandName: typed } : c)),
});
/** Add `incoming` to `file` as modes, or the engine's refusal. `engine` is a seam for a test. */
export const addToFile = (
  file: BrandInput, incoming: BrandInput, engine: (f: BrandInput, i: BrandInput) => BrandModes = addBrandAsModes,
): { readonly added: Added } | { readonly refused: string } => {
  let r: BrandModes;
  try {
    r = engine(file, incoming);
    r = { ...r, input: withTypedName(r.input, r.modes.map((m) => m.name), incoming.name?.trim() || incoming.id.trim()) };
    assertEngineTakes(r.input);   // as the store asks it: a brand the engine refuses is never put in the file
  } catch (e) { return { refused: (e as Error).message }; }
  // Q-AM3 A: where another brand shows the name, the result names the brand as the panel does.
  const added = r.input.customModes?.find((c) => c.name === r.modes[0]?.name) as { brand?: string; brandName?: string } | undefined;
  const shown = added?.brand ? brandNameOf(added.brand, r.input) : undefined;
  const name = shown !== undefined && (added!.brandName || shown !== customModeLabel(added!.brand!)) ? shown : incoming.name ?? incoming.id;
  return { added: { input: r.input, name, modes: r.modes.map((m) => m.name), updated: r.updated, recolored: r.recoloredPalettes, dropped: r.dropped } };
};

/** The result screen's rows for the fields the brand's modes could not hold, one line each, in the engine's order.
 *  Empty when nothing was dropped (the screen then shows no section). */
export const droppedLines = (a: Added): string[] => a.dropped.map((d) => START_COPY.droppedRow(d.field, d.kept));
