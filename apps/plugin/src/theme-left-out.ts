/**
 * #6017 (owner recommendation B): WHAT A THEME RUN LEFT OUT, so the Theme row doesn't read "Up to date" over it.
 *
 * Two cases, told apart because they end differently:
 *   · A refused value, or a binding with no target. Theme stays due: the run stamps no print (`theme-emission.ts`), as an
 *     interrupted one stamps none.
 *   · A font this Figma doesn't have. Running Theme again changes nothing until the font is there, so Theme is not due.
 *     The faces are kept on the file instead: the row names the missing fonts, and Theme is due once one can be used.
 *
 * The record is tied to the print it was taken with, as the value record is (`theme-record.ts`), so one from an earlier
 * brand or an interrupted run reads as none.
 */
import type { SharedDataPort } from './persist-figma';
import { NS } from './persist-figma';
import { EMISSION_KEY } from './theme-emission';
import { nearestWeightStyle } from './preload-fonts';
import { resolveFontStyle } from './write-text-styles';

export const LEFT_OUT_KEY = 'themeFonts';

/** A face the run asked for and this Figma lacks. `stoodIn`: the family's nearest weight was written instead (#4474),
 *  which is a finished result, so the row doesn't name it; it is still due once the weight itself is there. */
export type MissingFace = { readonly family: string; readonly style: string; readonly stoodIn?: true;
  /** The host listed the face and still could not load it, so finding it in the list again is no sign it can be used now. */
  readonly listed?: true };

/** A refusal Figma gave because a face isn't loaded: `unloaded font "Family Style"` (#680). */
export const FONT_REFUSAL = /unloaded font/i;

/** What a run left out. `unfinished`: something was refused or missed for a reason that isn't a missing font. */
export const leftOutOf = (run: {
  /** How many bindings had no target, over every stage. */
  readonly misses: number;
  readonly refused: readonly { readonly reason: string }[];
  /** The family and style of each text style not written. */
  readonly skipped: readonly { readonly family: string; readonly style: string }[];
  /** The faces the preload could not load, as `family|style`. */
  readonly unavailable: readonly string[];
  readonly fallbacks: readonly { readonly family: string; readonly asked: string }[];
}): { unfinished: boolean; fonts: MissingFace[] } => {
  const byFont = run.refused.filter((x) => FONT_REFUSAL.test(x.reason)).length;
  const fonts = new Map<string, MissingFace>();
  const add = (f: MissingFace): void => { const k = `${f.family}|${f.style}`; if (!fonts.has(k)) fonts.set(k, f); };
  for (const { family, style } of run.skipped) add({ family, style });
  if (byFont) for (const face of run.unavailable) { const i = face.indexOf('|'); add({ family: face.slice(0, i), style: face.slice(i + 1) }); }
  for (const { family, asked } of run.fallbacks) add({ family, style: asked, stoodIn: true });
  // A font refusal with no font known missing is a refusal like any other.
  return { unfinished: run.misses > 0 || run.refused.length > (run.unavailable.length ? byFont : 0), fonts: [...fonts.values()] };
};

/** Whether Theme could write `f` from the host's list: its weight, or, for a style it skipped, one near it. */
const inList = (f: MissingFace, stylesByFamily: ReadonlyMap<string, readonly string[]> | undefined): boolean => {
  const has = stylesByFamily?.get(f.family);
  return !!has && !!(resolveFontStyle(has, f.style) || (!f.stoodIn && nearestWeightStyle(has, f.style)));
};

/** Keep the faces beside the print they were missed under, or clear the record when there are none. */
export const stampLeftOut = (root: SharedDataPort, print: string, fonts: readonly MissingFace[], stylesByFamily: ReadonlyMap<string, readonly string[]> | undefined): void =>
  root.setSharedPluginData(NS, LEFT_OUT_KEY, fonts.length
    ? JSON.stringify({ v: 1, print, fonts: fonts.map((f) => (inList(f, stylesByFamily) ? { ...f, listed: true } : f)) }) : '');

/** The faces the file's last whole Theme run missed; none for a record that is not this print's, or does not read. */
export const readLeftOut = (root: SharedDataPort): MissingFace[] => {
  try {
    const rec = JSON.parse(root.getSharedPluginData(NS, LEFT_OUT_KEY) || 'null') as { v?: unknown; print?: unknown; fonts?: unknown } | null;
    if (!rec || rec.v !== 1 || !rec.print || rec.print !== root.getSharedPluginData(NS, EMISSION_KEY) || !Array.isArray(rec.fonts)) return [];
    return (rec.fonts as MissingFace[]).filter((f) => typeof f?.family === 'string' && typeof f.style === 'string');
  } catch { return []; }
};

/** The face of `f` the host would be asked to load, for one it lists and could not load (#6315); undefined for any other. */
export const listedFace = (f: MissingFace, stylesByFamily: ReadonlyMap<string, readonly string[]> | undefined): { family: string; style: string } | undefined => {
  const has = f.listed ? stylesByFamily?.get(f.family) : undefined, style = has && (resolveFontStyle(has, f.style) ?? nearestWeightStyle(has, f.style));
  return style ? { family: f.family, style } : undefined;
};

/** Which missing fonts Theme could write now (`back`, a weight on its own by its full name), and which families it still
 *  can't (`missing`), against the host's own list. A skipped style is writable once its family has the weight or one near it, as Theme writes it.
 *  `loads`: whether a listed face that would not load does now (#6315). */
export const fontsNow = (faces: readonly MissingFace[], stylesByFamily: ReadonlyMap<string, readonly string[]> | undefined, loads: (f: MissingFace) => boolean = () => false): { back: string[]; missing: string[] } => {
  const back = new Set<string>(), missing = new Set<string>();
  for (const f of faces) {
    if ((!f.listed || loads(f)) && inList(f, stylesByFamily)) back.add(f.stoodIn ? `${f.family} ${f.style}` : f.family);
    else if (!f.stoodIn) missing.add(f.family);
  }
  return { back: [...back], missing: [...missing] };
};

/* ── AN AGENT'S PASTE (#6077): the same, over scripts that each run alone ── */

/** Where step `n` of a paste says what it left out, for the last one (`pasteLeft`). A key a step, and counts, not reasons:
 *  every script carries the code that writes this, and the font and motion scripts have little room. */
export const PASTE_LEFT_KEY = 'themePasteLeft';
/** The paste a step belongs to (what it writes, into how many scripts), its label, whether it threw, how many bindings had no
 *  target, how many values were refused, how many of those over a font, then the text styles, faces and weights as reported. */
export type PasteStepLeft = [run: unknown, of: number, label: string, threw: unknown, misses: number | null | undefined, refused: number, byFont: number,
  skipped: { family: string; style: string }[], unavailable: { face: string }[] | undefined, fallbacks: { family: string; asked: string }[] | undefined];
/** What the whole paste left out, read as one run (`leftOutOf`), and the steps that did, for the script at `last`. A step run
 *  again writes over its own, so one run again after its cause is fixed leaves nothing. They stay while there is any, so that
 *  step, then the last one, is enough. Another paste's are dropped. */
export const pasteLeft = (root: SharedDataPort, run: unknown, of: number, last: number): ReturnType<typeof leftOutOf> & { steps: string[] } => {
  const all: PasteStepLeft[] = [];
  for (let n = 1; n < last; n++) {
    const key = `${PASTE_LEFT_KEY}:${n}`, raw = root.getSharedPluginData(NS, key);
    if (!raw) continue;
    let at: PasteStepLeft | null = null;
    try { at = JSON.parse(raw) as PasteStepLeft; } catch { /* read as another's */ }
    if (at && at[0] === run && at[1] === of && (at[3] || at[4] || at[5] || at[7].length || at[9]?.length)) all.push(at);
    else root.setSharedPluginData(NS, key, '');
  }
  const left = leftOutOf({
    misses: all.reduce((n, x) => n + (x[4] ?? 0), 0), skipped: all.flatMap((x) => x[7]), unavailable: all.flatMap((x) => (x[8] ?? []).map((f) => f.face)), fallbacks: all.flatMap((x) => x[9] ?? []),
    refused: all.flatMap((x) => Array.from({ length: x[5] }, (_, i) => ({ reason: i < x[6] ? 'unloaded font' : '' }))),
  });
  return { unfinished: left.unfinished || all.some((x) => x[3]), fonts: left.fonts, steps: all.map((x) => x[2]) };
};
