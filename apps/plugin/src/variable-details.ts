/**
 * WHAT A PERSON WROTE ON ONE OF PRISM3'S VARIABLES (#7102): its description, the places it is offered (scopes), its web code name, or whether it is
 * hidden from publishing. Theme writes all four on every run, so one set by hand was put back and named nowhere.
 *
 * THE RECORD: a short print of each as Theme last wrote it, by variable, beside the saved brand (`themeDetails`). Before a write that would change one, what
 * the file holds is compared with that print. Another value is a person's: it is left, and the result names it. Prism3's own, from this version or an
 * earlier one, is written as before. WHAT IS PRINTED IS WHAT PRISM3 WOULD HAVE THERE, kept or not, so a kept one is still told from it at every later run.
 *
 * A FILE WITH NO RECORD, last written before this, can't say whose a difference is: a new version reworded some of these too. So its first run writes them,
 * as it always did, and names the variables (`unsure`), by the rule the owner chose for a layer setting of that kind (#7022).
 *
 * A RUN THAT STOPS PRINTS WHAT IT WROTE, over the print before it. One whose plugin was closed prints nothing, so where the brand had changed what it wrote reads
 * as a person's until the next whole run: kept and named, never lost.
 *
 * ONLY WHERE THEME WRITES THE FIELD: it sets no publishing switch on a color role, so a person's there was never touched. An agent's paste writes every
 * field and keeps no print.
 */
import type { SharedDataPort } from './persist-figma';
import { NS } from './persist-figma';
import { fnv } from './theme-emission';
import { RECORD_PART } from './theme-record';

export const DETAILS_KEY = 'themeDetails';
const partKey = (i: number): string => `${DETAILS_KEY}.${i}`;
export const DETAILS = ['description', 'scopes', 'code', 'hidden'] as const;
export type Detail = (typeof DETAILS)[number];
/** A variable whose own detail was left (`kept`), or written with no way to tell whose it was (`unsure`), by name. */
export type DetailNote = { name: string; fields: Detail[] };

const PRINT = 5, NONE = '-'.repeat(PRINT);
/** A list of scopes has no order. */
const print = (v: unknown): string => fnv(JSON.stringify(Array.isArray(v) ? [...v].sort() : v ?? '')).slice(0, PRINT);

const readPrints = (root: SharedDataPort): Map<string, string> | null => {
  try {
    const ix = JSON.parse(root.getSharedPluginData(NS, DETAILS_KEY) || 'null') as { v?: unknown; parts?: unknown } | null;
    if (ix?.v !== 1 || typeof ix.parts !== 'number') return null;
    let text = '';
    for (let i = 0; i < ix.parts; i++) text += root.getSharedPluginData(NS, partKey(i));
    return new Map(Object.entries(JSON.parse(text) as Record<string, string>));
  } catch { return null; }
};

/** One Theme run's reading of them. `asked` before each write of a field: true where it is a person's, and is to be left. */
export type VariableDetails = { asked(id: string, name: () => string, f: Detail, held: unknown, want: unknown): boolean; made(id: string): void;
  stamp(): void; readonly kept: DetailNote[]; readonly unsure: DetailNote[] };
export const variableDetails = (root: SharedDataPort): VariableDetails => {
  const last = readPrints(root), now = new Map<string, string[]>(), fresh = new Set<string>();
  const kept = new Map<string, DetailNote>(), unsure = new Map<string, DetailNote>();
  const note = (to: Map<string, DetailNote>, id: string, name: () => string, f: Detail): void => {
    const had = to.get(id) ?? { name: name(), fields: [] };
    if (!had.fields.includes(f)) to.set(id, { ...had, fields: [...had.fields, f] });
  };
  return {
    asked: (id, name, f, held, want) => {
      const at = DETAILS.indexOf(f), to = print(want), is = print(held), prints = now.get(id) ?? DETAILS.map(() => NONE);
      prints[at] = to;
      now.set(id, prints);
      if (is === to || fresh.has(id)) return false;
      const was = last?.get(id)?.slice(at * PRINT, (at + 1) * PRINT);
      if (!was || was === NONE) { note(unsure, id, name, f); return false; }
      if (was === is) return false;
      note(kept, id, name, f);
      return true;
    },
    made: (id) => { fresh.add(id); },
    stamp: () => {
      if (!now.size) return;
      const all = new Map(last);
      for (const [id, prints] of now) { const was = all.get(id) ?? NONE.repeat(DETAILS.length); all.set(id, prints.map((p, i) => (p === NONE ? was.slice(i * PRINT, (i + 1) * PRINT) : p)).join('')); }
      const text = JSON.stringify(Object.fromEntries(all));
      root.setSharedPluginData(NS, DETAILS_KEY, '');
      let parts = 0;
      for (let i = 0; i < text.length; i += RECORD_PART) root.setSharedPluginData(NS, partKey(parts++), text.slice(i, i + RECORD_PART));
      root.setSharedPluginData(NS, DETAILS_KEY, JSON.stringify({ v: 1, parts }));
    },
    get kept() { return [...kept.values()]; },
    get unsure() { return [...unsure.values()]; },
  };
};

const WORD: Record<Detail, string> = { description: 'description', scopes: 'scopes', code: 'code name', hidden: 'publishing setting' };
/** Three names at most, and how many more. */
const some = (l: readonly string[]): string => `${l.slice(0, 3).join(', ')}${l.length > 3 ? ` and ${l.length - 3} more` : ''}`;
const fieldsOf = (l: readonly DetailNote[]): string => {
  const w = DETAILS.filter((f) => l.some((x) => x.fields.includes(f))).map((f) => WORD[f]);
  return w.length > 1 ? `${w.slice(0, -1).join(', ')} or ${w[w.length - 1]}` : w[0] ?? '';
};
const count = (l: readonly DetailNote[]): string => `${l.length} ${l.length === 1 ? 'variable' : 'variables'}`;
/** The result's lines. DRAFT copy. */
export const keptDetailsNote = (l: readonly DetailNote[]): string => (l.length ? `Kept the ${fieldsOf(l)} somebody set on ${count(l)}: ${some(l.map((x) => x.name))}` : '');
export const unsureDetailsNote = (l: readonly DetailNote[]): string =>
  (l.length ? `Replaced the ${fieldsOf(l)} on ${count(l)}, and Prism3 can’t tell if somebody set it: ${some(l.map((x) => x.name))}. From now on it can, and keeps yours` : '');
