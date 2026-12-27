/**
 * WHETHER THE FILE'S THEME MOVED UNDER AN OPEN PANEL, READ FROM ITS VARIABLES (#6009).
 *
 * The saved brand (`persist-figma.ts`) was the only thing compared, and in Figma, with two windows on one file, it did not
 * show the other window's change: the old brand went back with no question. Nothing Figma documents says when shared plugin
 * data written in one window reaches another, or that it always does. So the variables' own values are compared as well: what
 * this window held when the panel last read or wrote the file, against what it holds now.
 *
 * WHAT COUNTS, in the collections Prism3 writes: a value that differs, a new mode on a variable already known, a new
 * collection, and a new variable with the description or the code name Theme gives its own. One a person adds has neither, and
 * no write would touch it. A variable that is gone doesn't count: Clean up removes them, and Theme puts back what it needs.
 *
 * At open there is nothing earlier to compare with, so the colors are held against the record the last Theme write left
 * beside the saved brand (`theme-record.ts`). A saved brand older than the variables disagrees with them there.
 */
import type { SharedDataPort } from './persist-figma';
import { canon } from './persist-figma';
import { COLOR_NAMES } from './preflight';
import { readRecord } from './theme-record';
import { ownedModeIds, type VariablesApi } from './write-figma';

type Rgba = { r: number; g: number; b: number; a?: number };
/** Each variable by id with its value in each mode by id; the ones that look like Theme's (`themed`); the collections; and
 *  every color that is a plain value. */
export type FileValues = { readonly themed: ReadonlySet<string>; readonly collections: ReadonlySet<string>; readonly vars: ReadonlyMap<string, Readonly<Record<string, string>>>; readonly colors: readonly { readonly collection: string; readonly name: string; readonly mode: string; readonly value: Rgba }[] };

/** The values the file holds now, or null when the host would not say. A collection is Prism3's by its stamp, or by its name in
 *  a file with a saved brand, as the pre-flight presumes (`preflight.ts`): a stranger's `color` is its collision to report. */
export const readValues = async (api: VariablesApi, branded: boolean): Promise<FileValues | null> => {
  try {
    const ours = new Map((await api.getLocalVariableCollectionsAsync())
      .filter((c) => (branded && (c.name === COLOR_NAMES.core || c.name === COLOR_NAMES.color)) || ownedModeIds(c).length)
      .map((c) => [c.id, { name: c.name, modes: new Map(c.modes.map((m) => [m.modeId, m.name])) }] as const));
    const vars = new Map<string, Record<string, string>>();
    const themed = new Set<string>();
    const colors: { collection: string; name: string; mode: string; value: Rgba }[] = [];
    for (const v of await api.getLocalVariablesAsync()) {
      const c = ours.get(v.variableCollectionId);
      if (!c) continue;
      const byMode = v.valuesByMode as Record<string, unknown>;
      if (v.description || Object.keys((v as { codeSyntax?: object }).codeSyntax ?? {}).length) themed.add(v.id);
      vars.set(v.id, Object.fromEntries(Object.entries(byMode).map(([m, x]) => [m, canon(x)])));
      for (const [m, x] of Object.entries(byMode)) {
        const mode = c.modes.get(m);
        if (mode !== undefined && x && typeof x === 'object' && typeof (x as Rgba).r === 'number') colors.push({ collection: c.name, name: v.name, mode, value: x as Rgba });
      }
    }
    return { vars, themed, collections: new Set([...ours.keys()]), colors };
  } catch { return null; }
};

/** Whether `now` holds a value `was` did not. */
export const valuesMoved = (was: FileValues, now: FileValues): boolean => {
  if ([...now.collections].some((c) => !was.collections.has(c))) return true;
  for (const [id, modes] of now.vars) {
    const old = was.vars.get(id);
    if (!old) { if (now.themed.has(id)) return true; continue; }
    if (Object.keys(modes).some((m) => old[m] !== modes[m])) return true;
  }
  return false;
};

/** Whether the colors are the ones the last Theme write recorded; true with no record, which says nothing either way. A
 *  color is recorded in 8 bits, so one step of rounding is no difference. */
export const recordAgrees = (root: SharedDataPort, now: FileValues): boolean => {
  const rec = readRecord(root);
  if (!rec) return true;
  const by = new Map(rec.c);
  return now.colors.every(({ collection, name, mode, value }) => {
    const c = by.get(collection);
    const row = c?.r[name];
    if (!c || !row || row[0] !== 'c') return true;
    const [, list, ...values] = row;
    const i = (c.m[list] ?? []).indexOf(mode);
    const hex = i < 0 ? undefined : values[i];
    if (hex === undefined || !/^#[0-9a-f]{6,8}$/.test(hex)) return true;
    return [value.r, value.g, value.b].every((x, k) => Math.abs(x * 255 - parseInt(hex.slice(1 + k * 2, 3 + k * 2), 16)) <= 1.01);
  });
};
