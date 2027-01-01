/**
 * THE SETTINGS PRISM3 PUTS BACK ON EVERY LAYER IT UPDATES, AND NO HASH HELD (#7099): blend mode, rotation, dashes, scrolling and truncation, and on a
 * text with no style of its own, paragraph spacing and vertical trim. An update writes each at one value (`claimDefaults` in `write-components.ts`),
 * and the as-built record said nothing of them, so one somebody set was put back unlisted.
 *
 * THE RECORD HOLDS WHAT ISN'T AT FIGMA'S DEFAULT, by layer and by value (`Baseline.settings`), and the check compares it as it compares the rest. Beside
 * the hashes, so none of them moves. A layer it leaves out is at every default, and a record with no `settings` is from before this.
 *
 * SUCH A RECORD IS FILLED IN AS IT IS READ (`withSettings`), from what Prism3 has always drawn:
 *   · every setting but scrolling has had one value in every version, so any other is somebody's;
 *   · a layer scrolls only where the plan says so, which is a dialog's body since `SCROLLS` and a popover's since it was first built. So scrolling as
 *     the plan has it is nobody's edit, and anything else is, but for one built before its body scrolled.
 *     A PLAN THAT STOPS A LAYER SCROLLING, or starts one that is built already, has to be told here: `settings/who scrolls` holds the list.
 *
 * WHAT IT CAN'T SAY: a blend mode of Normal. Figma can give a layer that for its own Pass through, so it reads as the default, as `by-hand.ts` reads it.
 *
 * NOT RECORDED OF AN INSTANCE: an update writes none of these there, so one set on it stays as long as it does. Where the update takes the instance away,
 * its blend mode and rotation are asked for then (`marksOn`). Nor are dashes of a glyph's own shapes, for the same reason.
 */
import type { AnatomyPlan } from '@prism3/engine/components';
import type { Baseline } from './member-baseline';

/** What one layer has away from its default, by field. */
export type Settings = Record<string, unknown>;
type Part = AnatomyPlan['root'];
/** The `EXECUTOR_REVISION` that first made a dialog's body scroll (#3163). */
const SCROLLS = 49;
const TURNED = 0.001;
/** The two a text style sets, so Prism3's own write of one takes them over (`run-edits.ts`). */
export const OF_STYLE = ['paragraphSpacing', 'leadingTrim'] as const;
const BOXES = new Set(['FRAME', 'COMPONENT', 'SLOT']);

/** What a live layer has, or null for one that isn't asked. Each field is read once; one the host won't say is left out. */
export const settingsOf = (n: Record<string, unknown>, type: string): Settings | null => {
  if (type === 'INSTANCE') return null;
  const out: Settings = {};
  const ask = (k: string, same: (v: any) => boolean): void => {   // eslint-disable-line @typescript-eslint/no-explicit-any
    try { const v = n[k]; if (v !== undefined && v !== null && !same(v)) out[k] = typeof v === 'symbol' ? 'MIXED' : typeof v === 'number' ? Math.round(v * 1000) / 1000 : Array.isArray(v) ? [...v] : v; } catch { /* it won't say */ }
  };
  ask('blendMode', (v) => v === 'PASS_THROUGH' || v === 'NORMAL');
  ask('rotation', (v) => Math.abs(v) <= TURNED);
  const text = type === 'TEXT', box = BOXES.has(type);
  if (text || box) ask('dashPattern', (v) => !v.length);
  if (box) ask('overflowDirection', (v) => v === 'NONE');
  if (text) {
    ask('textTruncation', (v) => v === 'DISABLED');
    let styled: unknown = true;
    try { styled = n.textStyleId; } catch { /* as one with a style, whose own these are */ }
    if (!styled) { ask('paragraphSpacing', (v) => v === 0); ask('leadingTrim', (v) => v === 'NONE'); }
  }
  return out;
};

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
/** The fields of `p` that two records have at other values. None where either says nothing of settings. */
export const settingsMoved = (a: Pick<Baseline, 'settings'>, b: Pick<Baseline, 'settings'>, p: string): string[] => {
  if (!a.settings || !b.settings) return [];
  const x = a.settings[p] ?? {}, y = b.settings[p] ?? {};
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => !same(x[k], y[k]));
};

/** What the plan draws at a layer, in the record's form. */
const drawnAt = (part: Part | undefined): Settings => (part?.overflowDirection ? { overflowDirection: part.overflowDirection } : {});
/** Does the layer at `p` hold a setting no version of Prism3 gave it? `part` is the plan's, and `rev` the revision that built it. */
export const settingTheirs = (now: Settings, part: Part | undefined, rev: number): boolean => {
  const { overflowDirection: has = 'NONE', ...rest } = now, want = part?.overflowDirection ?? 'NONE';
  if (Object.keys(rest).length) return true;
  // With no part planned here, a layer an earlier plan made scroll can't be told from one somebody did.
  return has !== want && (has === 'NONE' ? rev >= SCROLLS : !!part || has !== 'VERTICAL');
};

/** A record from before `settings`, with what Prism3 had drawn where a layer holds somebody's own, so it reads as the edit it is, and what the layer
 *  holds everywhere else. An edit accepted then was kept by every update since, so what it shows is what was accepted. */
export const withSettings = <B extends Baseline | null | undefined>(stored: B, now: Baseline, stamp: string, partAt: (p: string) => Part | undefined): B => {
  if (!stored || stored.settings || !now.settings) return stored;
  const rev = Number(stamp.split('|')[2]), settings: Record<string, Settings> = {};
  for (const p of Object.keys(now.nodes)) {
    const has = now.settings[p] ?? {}, part = partAt(p), drew = drawnAt(part);
    const was = stored.nodes[p] !== undefined && !stored.accepted?.includes(p) && settingTheirs(has, part, rev) ? drew : has;
    if (Object.keys(was).length) settings[p] = was;
  }
  return { ...stored, settings };
};
/** The layers that differ from the record by a setting no update could have left there, whatever it was part-way through. */
export const settingsSince = (stored: Baseline, now: Baseline, stamp: string, partAt: (p: string) => Part | undefined): string[] =>
  Object.keys(now.nodes).filter((p) => stored.nodes[p] !== undefined && settingsMoved(stored, now, p).length > 0 && settingTheirs(now.settings![p] ?? {}, partAt(p), Number(stamp.split('|')[2])));
