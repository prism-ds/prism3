/**
 * #4206 (owner decision A, 2026-11-19): a brand stored in a Figma file before a validation tightened still loads.
 *
 * WHY. Two validations refuse inputs the engine used to accept: an empty `typography.links` (#3707, written by the
 * Studio itself when every link box was unticked) and an interactive anchor the engine never read (#3873: a `modeAnchors`
 * column that is no interactive column, which was ignored, and an anchor step off its ramp, which fell back to 500). A
 * file holding one opened with its brand refused and its writes off, with no way out in the UI. So the restore migrates
 * the stored brand to the shape the engine takes now, and says what it changed. New edits stay strictly validated:
 * this runs on a stored brand only, at load, in `main.ts`'s `handleHostMessage`, before `reduce` checks it.
 *
 * WHAT IT CHANGES, and only that:
 *   - `typography.links: []` is dropped, so the default link list applies.
 *   - a `modeAnchors` column the brand has no interactive column for is dropped (the engine ignored it before #3873).
 *   - an anchor step off its column's ramp moves to the nearest step on it, the step the engine's own refusal names.
 *   - #5068: a `typography.links` that leaves out `body` or `caption`, or narrows either to a size (`body.lg`), gets both
 *     back as bare entries, first, with every other entry kept in its stored order. The Studio let those cells be
 *     unticked until #5069 locked them, and the engine refuses that list since #4040 (option 1, 2026-12-06).
 *   - #4538 (owner decision 2026-12-22): a minimum viewport of 0 or below moves to 1. Studio's own field saved a 0, and an
 *     imported design.md could bring a negative one. Type scales as it did: a 0 and a 1 give the same sizes to the half
 *     pixel. Under a maximum of 1 or below, which the field also took, 1 is no minimum, so it moves to half the maximum.
 *   - #5729 (owner decision A, 2026-12-22): an `icons` block that uses an icon name #5131 removed takes the name that
 *     replaced it (`migrateIconNames`, in the engine beside the table it reads). What the brand set for the new name stands.
 *   - Q-HC2 (owner decision A, 2026-12-22): a custom mode holding the name of an added brand's generated high contrast
 *     (#5779) takes the next free name, and its settings go with it (`renameClashingModes`, in the engine).
 *   - #6028: a wash text can't be read on moves to the step the engine's refusal names, so a brand saved with a pressed
 *     wash of 40 opens at 30.
 * Anything else the engine refuses is left exactly as stored, so it is still refused, by the engine's own words.
 *
 * Pure, no DOM: `test-legacy-input.ts` runs it in Node against the real engine.
 */
import { brandTheme, migrateIconNames, renameClashingModes, raiseMinViewport, resolveAllModes, TYPE_LINK_REQUIRED, type BrandInput, type ModeRename } from '@prism3/engine';

/** `icons`: an icon name moved (#5729). The web leaves such a brand unsaved until the next edit (`entry.ts`). */
export type Migrated = { readonly input: unknown; readonly notes: readonly string[]; readonly icons?: true };

type Loose = Record<string, unknown>;
const isObj = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v);

/** The interactive columns the engine builds for `b`, by name: the built-in two, then `interactivePalettes` (an entry
 *  is named after its palette unless it names itself), or else the legacy `accentPalette`'s one column, `accent`. */
const columnsOf = (b: Loose): Set<string> => {
  const own = Array.isArray(b.interactivePalettes)
    ? b.interactivePalettes.filter(isObj).map((e) => String(e.name ?? e.palette))
    : b.accentPalette !== undefined ? ['accent'] : [];
  return new Set(['primary', 'destructive', ...own]);
};

/** An off-ramp anchor, as the engine refuses it (`theme-brand.ts`, #3873): where it is, and the nearest step it names. */
const OFF_RAMP = /^(modeAnchors\.([^.\s:]+)\.([^.\s:]+)|actionAnchorStep|destructiveAnchorStep|interactivePalettes\[(\d+)\]\.anchorStep): .* is not on the \S+ ramp; the nearest step is (\d+)\./;

/** A wash text can't be read on, as the engine refuses it (`modes.ts`, #6028): the setting it opens with, the step to use,
 *  and the hover that has to come down with a pressed step. */
const UNREADABLE_WASH = /^outlineWash\.(pressed|hover): .* Use (?:a hover of )?(\d+) or less(?:, with a hover of (\d+) or less)?\.$/;

/** #5068's note, approved by the owner on 2026-12-07 (#5087). It follows the #4040 sentence the owner approved. */
export const LINKS_NOTE = 'Body and caption link styles now cover every size, because inline links use them.';

/** #5729's notes, DRAFT wording for the owner: one line for every name that moved, then one for each setting left out. */
const iconNotes = ({ renamed, dropped }: ReturnType<typeof migrateIconNames>): string[] => !renamed.length ? [] : [
  `Icons use their new names: ${renamed.map(({ from, to }) => `'${from}' is now '${to}'`).join(', ')}.`,
  ...dropped.map(({ from, to, kept }) => kept === to
    ? `'${to}' keeps its own setting, so the one saved for '${from}' is gone.`
    : `'${to}' takes the setting saved for '${kept}', so the one saved for '${from}' is gone.`),
];

/** Q-HC2's note: one line per custom mode renamed. */
const modeNote = ({ from, to, brand }: ModeRename): string =>
  `The custom mode '${from}' is now named '${to}', because '${from}' is the name of ${brand}'s generated high contrast mode.`;

/** The stored brand `raw` in the shape the engine takes now, and one line per change (none for a current brand).
 *  #4206's anchor and empty-list notes and #4538's are still DRAFT; #5068's links note is approved. */
export const migrateStoredInput = (raw: unknown): Migrated => {
  if (!isObj(raw)) return { input: raw, notes: [] };
  // Q-HC2: first, so every note below names the mode by the name it now has.
  const free = renameClashingModes(raw as unknown as BrandInput);
  const b = structuredClone(free.input) as unknown as Loose;
  const notes: string[] = free.renamed.map(modeNote);

  // #5729: before the anchor loop below, which reads the engine's refusals: an old icon name is refused ahead of them.
  const ic = migrateIconNames(b.icons as BrandInput['icons']);
  const moved = iconNotes(ic);
  if (moved.length) {
    if (ic.icons) b.icons = ic.icons; else delete b.icons;
    notes.push(...moved);
  }

  const t = b.typography;
  if (isObj(t) && Array.isArray(t.links) && t.links.length === 0) {
    delete t.links;
    notes.push('Link styles use the default text types again.');
  }
  // #5068: body and caption bare, first; a sized body or caption entry goes, since the bare one covers its size.
  if (isObj(t) && Array.isArray(t.links) && t.links.length > 0) {
    const req: readonly string[] = TYPE_LINK_REQUIRED;
    const sizedReq = (e: unknown): boolean => typeof e === 'string' && req.some((g) => e.startsWith(`${g}.`));
    const ok = req.every((g) => (t.links as unknown[]).includes(g)) && !t.links.some(sizedReq);
    if (!ok) {
      t.links = [...req, ...t.links.filter((e) => !req.includes(e as string) && !sizedReq(e))];
      notes.push(LINKS_NOTE);
    }
  }

  const vp = raiseMinViewport(b);
  if (vp) notes.push(`The minimum viewport moved from ${vp.from}px to ${vp.to}px, because it must be above 0px.`);

  if (isObj(b.modeAnchors)) {
    const cols = columnsOf(b);
    for (const [mode, anchors] of Object.entries(b.modeAnchors)) {
      if (!isObj(anchors)) continue;
      for (const col of Object.keys(anchors)) {
        if (cols.has(col)) continue;
        delete anchors[col];
        notes.push(`The ${mode} anchor for '${col}' is gone: no button set has that name.`);
      }
      if (!Object.keys(anchors).length) delete (b.modeAnchors as Loose)[mode];
    }
    if (!Object.keys(b.modeAnchors).length) delete b.modeAnchors;
  }

  // Each refusal names one anchor, so this asks the engine again after each move; a brand has a handful of anchors.
  for (let i = 0; i < 32; i++) {
    let m: RegExpExecArray | null = null;
    try { brandTheme(b as unknown as BrandInput); break; } catch (e) { m = OFF_RAMP.exec((e as Error).message); }
    if (!m) break;
    const [, where, mode, col, idx, near] = m;
    const step = Number(near);
    let from: unknown;
    if (mode !== undefined) { const a = (b.modeAnchors as Loose)[mode] as Loose; from = a[col]; a[col] = step; }
    else if (idx !== undefined) { const e = (b.interactivePalettes as Loose[])[Number(idx)]; from = e.anchorStep; e.anchorStep = step; }
    else { from = b[where]; b[where] = step; }
    if (from === step) break;   // the engine named the step it already holds: nothing more to move
    const label = mode !== undefined ? `The ${mode} anchor for '${col}'`
      : idx !== undefined ? `The anchor for '${String(((b.interactivePalettes as Loose[])[Number(idx)]).name ?? ((b.interactivePalettes as Loose[])[Number(idx)]).palette)}'`
      : where === 'actionAnchorStep' ? 'The primary anchor' : 'The destructive anchor';
    notes.push(`${label} moved from ${String(from)} to ${step}, the nearest step on its ramp.`);
  }

  // #6028: only a brand that set a wash can be refused for one, so no other brand's modes are resolved here.
  if (isObj(b.outlineWash)) {
    let m: RegExpExecArray | null = null;
    try { resolveAllModes(brandTheme(b as unknown as BrandInput)); } catch (e) { m = UNREADABLE_WASH.exec((e as Error).message); }
    const w = b.outlineWash;
    const put = (k: string, to: string | undefined): void => {
      if (to === undefined) return;
      // DRAFT wording for the owner (#6028).
      notes.push(`The ${k} wash moved from ${String(w[k])}% to ${to}%, because text was too faint on it.`);
      w[k] = Number(to);
    };
    if (m) { put(m[1], m[2]); put('hover', m[3]); }
  }

  return { input: notes.length ? b : raw, notes, ...(moved.length ? { icons: true as const } : {}) };
};

/** The strip's line for a migrated restore (#4206). Approved by the owner on 2026-12-07 (#5087). */
export const migratedLine = (notes: readonly string[]): string =>
  `This file's saved brand was updated to load in this version: ${notes.join(' ')} Update file saves the change to the file.`;

/** #5729: added to the web's line when the migrated brand is not saved back at boot. DRAFT wording for the owner. */
const WEB_UNSAVED = ' Your next edit saves the change in this browser.';

/** #5068: the web's line for a brand migrated from the browser's storage. The web saves the migrated brand back at once
 *  (`entry.ts`), so it names no save step, and the next reload loads it with no note. Approved by the owner on 2026-12-07 (#5087).
 *  `saved` false (#5729, an icon name moved): nothing was written, so the line says what saves it. */
export const migratedWebLine = (notes: readonly string[], saved = true): string =>
  `The saved brand was updated to load in this version: ${notes.join(' ')}${saved ? '' : WEB_UNSAVED}`;
