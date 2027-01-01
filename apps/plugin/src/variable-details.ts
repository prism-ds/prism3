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
 * WHOSE RECORD IT IS (review of #7152). Words here hold the brand's own values ("8px corner radius"), so after another writer's run, an agent's paste or an earlier version's, what it wrote
 * matches neither print and read as a person's for good. So the index names the emission the prints were taken with (`EMISSION_KEY`, which every writer clears before its first write). Where that
 * isn't the file's, a value that matches neither is `unsure`, as in a file with no record. What was KEPT at the last run is printed too, so a person's own, still as it was, stays through that as well.
 *
 * A RUN CUT OFF, its plugin closed, leaves no emission. So while Theme runs, each print that moves is put down as its variable is written (`ahead`): in the same turn, before Figma can have control back, so
 * the file never holds one of Prism3's words without its print. The index says Theme is writing (`open`), and the next run reads both. A paste says so too, and puts down nothing, so after one
 * that stopped the record isn't trusted. A run that stops by itself closes the record over what it wrote.
 *
 * ONLY WHERE THEME WRITES THE FIELD: it sets no publishing switch on a color role, so a person's there was never touched. An agent's paste writes every
 * field and leaves no print.
 */
import type { SharedDataPort } from './persist-figma';
import { NS } from './persist-figma';
import { EMISSION_KEY, fnv } from './theme-emission';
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

type Index = { v: 1; parts: number; print?: string; /** Who has been writing since: Theme, which puts its prints down as it goes, or a paste. */ open?: 'theme' | 'paste' };
const readIndex = (root: SharedDataPort): Index | null => {
  try {
    const ix = JSON.parse(root.getSharedPluginData(NS, DETAILS_KEY) || 'null') as Partial<Index> | null;
    return ix?.v === 1 && typeof ix.parts === 'number' ? ix as Index : null;
  } catch { return null; }
};
/** Each variable's prints, one a detail, then, where a person's was kept, one a detail of what was kept. */
const readPrints = (root: SharedDataPort, ix: Index | null): Map<string, string> | null => {
  if (!ix) return null;
  try {
    let text = '';
    for (let i = 0; i < ix.parts; i++) text += root.getSharedPluginData(NS, partKey(i));
    return new Map(Object.entries(JSON.parse(text) as Record<string, string>));
  } catch { return null; }
};
/** Say that a write has begun. By Theme, and by each step of an agent's paste. */
export const openDetails = (root: SharedDataPort, by: 'theme' | 'paste' = 'paste'): void => {
  const ix = readIndex(root);
  if (ix && ix.open !== by && ix.open !== 'paste') root.setSharedPluginData(NS, DETAILS_KEY, JSON.stringify({ ...ix, open: by }));
};
/** The prints put down as they were written, in parts of up to this many characters: one part is written again at each turn that moves a print. */
const AHEAD = 4_000;
const aheadKey = (i: number): string => `${DETAILS_KEY}.ahead.${i}`;
const readAhead = (root: SharedDataPort): { parts: number; prints: [string, string][] } => {
  const prints: [string, string][] = [];
  let parts = 0;
  for (let text = root.getSharedPluginData(NS, aheadKey(0)); text; text = root.getSharedPluginData(NS, aheadKey(++parts))) { try { prints.push(...Object.entries(JSON.parse(text) as Record<string, string>)); } catch { /* one part lost */ } }
  return { parts, prints };
};

/** One Theme run's reading of them. `begin` before its first write; `asked` before each write of a field: true where it is a person's, and is to be left. */
export type VariableDetails = { begin(): void; asked(id: string, name: () => string, f: Detail, held: unknown, want: unknown): boolean; made(id: string): void;
  stamp(): void; readonly kept: DetailNote[]; readonly unsure: DetailNote[] };
export const variableDetails = (root: SharedDataPort): VariableDetails => {
  let ix: Index | null = null, last: Map<string, string> | null = null, sure = false;
  const now = new Map<string, string[]>(), mine = new Map<string, string[]>(), fresh = new Set<string>();
  const kept = new Map<string, DetailNote>(), unsure = new Map<string, DetailNote>();
  const note = (to: Map<string, DetailNote>, id: string, name: () => string, f: Detail): void => {
    const had = to.get(id) ?? { name: name(), fields: [] };
    if (!had.fields.includes(f)) to.set(id, { ...had, fields: [...had.fields, f] });
  };
  const at = (s: string | undefined, i: number): string => s?.slice(i * PRINT, (i + 1) * PRINT) || NONE;
  let part = 0, going: Record<string, string> = {}, size = 0, due = false, stamped = false;
  /** Put down the prints that moved in this turn. */
  const putDown = (): void => { if (!due || stamped) return; due = false; try { root.setSharedPluginData(NS, aheadKey(part), JSON.stringify(going)); } catch { /* the record is no reason to fail the theme */ } if (size > AHEAD) { part++; going = {}; size = 0; } };
  const ahead = (id: string): void => {
    if (!ix) return;   // with no record there is nothing to keep true: the next run names what it can't place
    if (!(id in going)) size += id.length + DETAILS.length * PRINT + 6;
    going[id] = DETAILS.map((_, i) => now.get(id)?.[i] || at(last?.get(id), i)).join('');
    // A microtask runs before Figma has control back, where the plugin could be closed.
    if (!due) { due = true; void Promise.resolve().then(putDown); }
  };
  const put = (to: Map<string, string[]>, id: string, i: number, v: string): void => { const l = to.get(id) ?? DETAILS.map(() => ''); l[i] = v; to.set(id, l); };
  return {
    begin: () => {
      try {
        ix = readIndex(root);
        last = readPrints(root, ix);
        const emission = root.getSharedPluginData(NS, EMISSION_KEY), since = readAhead(root);
        // One Theme left open speaks for the file only while nobody has stamped it since: an earlier version's whole run can leave the very emission this was taken with.
        sure = !!ix && ix.open !== 'paste' && (ix.open === 'theme' ? emission === '' : ix.print === emission);
        if (last) for (const [id, prints] of since.prints) last.set(id, prints + (last.get(id) ?? '').slice(DETAILS.length * PRINT));
        part = since.parts;
        openDetails(root, 'theme');
      } catch { /* a root that can't be read holds no record */ }
    },
    asked: (id, name, f, held, want) => {
      const i = DETAILS.indexOf(f), to = print(want), is = print(held);
      put(now, id, i, to);
      if (to !== at(last?.get(id), i)) ahead(id);
      put(mine, id, i, NONE);
      if (is === to || fresh.has(id)) return false;
      const was = at(last?.get(id), i);
      if (was === is) return false;
      if (is !== at(last?.get(id), DETAILS.length + i) && (!sure || was === NONE)) { note(unsure, id, name, f); return false; }
      note(kept, id, name, f);
      put(mine, id, i, is);
      return true;
    },
    made: (id) => { fresh.add(id); },
    stamp: () => {
      // A record of what was written is no reason to fail a theme that was: left open, the next run trusts nothing in it but what was kept.
      try {
        const close = (parts: number): void => {
          root.setSharedPluginData(NS, DETAILS_KEY, JSON.stringify({ v: 1, parts, print: root.getSharedPluginData(NS, EMISSION_KEY) }));
          for (let i = 0; root.getSharedPluginData(NS, aheadKey(i)); i++) root.setSharedPluginData(NS, aheadKey(i), '');
        };
        if (!now.size && (!ix || !sure || part)) return;   // stopped before it wrote one: what it found stands
        if (!now.size) return close(ix!.parts);
        // What another writer may have moved since is no longer known, past what was kept.
        const all = new Map([...last ?? []].flatMap(([id, l]): [string, string][] => (sure ? [[id, l]] : l.length > DETAILS.length * PRINT ? [[id, NONE.repeat(DETAILS.length) + l.slice(DETAILS.length * PRINT)]] : [])));
        for (const id of now.keys()) {
          const was = all.get(id), of = (l: string[] | undefined, from: number): string => DETAILS.map((_, i) => l?.[i] || at(was, from + i)).join(''), own = of(mine.get(id), DETAILS.length);
          all.set(id, of(now.get(id), 0) + (own === NONE.repeat(DETAILS.length) ? '' : own));
        }
        due = false; going = {}; size = 0; stamped = true;
        const text = JSON.stringify(Object.fromEntries(all));
        root.setSharedPluginData(NS, DETAILS_KEY, '');
        let parts = 0;
        for (let i = 0; i < text.length; i += RECORD_PART) root.setSharedPluginData(NS, partKey(parts++), text.slice(i, i + RECORD_PART));
        close(parts);
      } catch { /* as above */ }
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
/** Every one of them, for the run log: the result names three. */
export const detailLines = (kept: readonly DetailNote[], unsure: readonly DetailNote[]): string[] => ([['kept as set by hand', kept], ['replaced, and may have been set by hand', unsure]] as const)
  .flatMap(([what, l]) => l.map((x) => `[prism3 #7102] ${x.name}: ${x.fields.map((f) => WORD[f]).join(', ')} ${what}`));
/** The result's lines. DRAFT copy. */
export const keptDetailsNote = (l: readonly DetailNote[]): string => (l.length ? `Kept the ${fieldsOf(l)} somebody set on ${count(l)}: ${some(l.map((x) => x.name))}` : '');
export const unsureDetailsNote = (l: readonly DetailNote[]): string =>
  (l.length ? `Replaced the ${fieldsOf(l)} on ${count(l)}, and Prism3 can’t tell if somebody set it: ${some(l.map((x) => x.name))}. From now on it can, and keeps yours` : '');
