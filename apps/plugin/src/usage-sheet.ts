/**
 * A COMPONENT'S USAGE SHEETS, DRAWN (#4488, Q4488.2 A; #7135): Overview, Variants and Guidance (`usage-plan.ts`), 2200 wide, side by side
 * in one frame, from the shared Docs parts (`docs-parts.ts`), on the brand's own page color (Q4488.5 A).
 *
 *   usage ─┬ Overview ── header, body ─┬ notes       the narrow column, a Text part for each, three in a place for a brand's words
 *          │                           └ sections    heading, stages of examples, rows
 *          ├ Variants ── the same, only where it has something to show
 *          └ Guidance ── the same
 *
 * ONE FRAME HOLDS THEM, and it has no fill of its own. It is what carries the set's tag, so everything that finds a set's
 * usage, moves it, prints it or cleans it up has one layer to ask, as it had with one panel.
 *
 * WHAT A PIECE COSTS. A note, a heading, a row and a badge are one instance each, its words written in one `setProperties`.
 * An example is a real instance of the set's own variant, placed and not swapped in, so it can't show another component
 * (#4900), at the width the variant has. The Variants sheet's examples are in a table of fixed columns (`variant-table.ts`).
 *
 * RIGHT TO LEFT (#7135): its examples come from the component's `rtl/` set, in that set's script mode, which a copy outside it doesn't
 * inherit, and say the sample Arabic (`rtl-samples.ts`). Those words are Prism3's, so they are no edit (`shown-words.ts`).
 *
 * PINNED BEFORE IT IS FILLED: a stage takes its mode before the examples go on it, as a sheet's marks do (#6685).
 *
 * WHERE A PART CAN'T BE USED (a font this computer lacks), its words are drawn as plain texts in the same place, and the
 * font is named. No word is left out for a font.
 *
 * It places nothing: the caller puts the frame on the page (`drawUsage` returns it), then asks for the numbered markers
 * (`mark`), which need the host's layout.
 */
import { SECTION_W, SHEET_PAD, badgePart, ensureDocsParts, followWidth, headerPart, kitOf, rowPart, sectionPart, stagePart, textPart, type DocsPart, type DocsPartsApi, type DocsPartsPage, type Kit, type PartNode } from './docs-parts';
import { watchDraw, type DrawWatch } from './draw-watch';
import { WORDS_PRINT, markPlace, type PlaceId } from './brand-words';
import { CODE_STYLE, TOOL_MONO, variantValues } from './doc-block';
import { NON_TEXT_FLOOR, codeRuns, fixedInk, groundExample, groundCaption, groundIn, panelPrint, type PNode, type PanelApi, type PanelVariable } from './doc-panel';
import { anatomyMembers, find, partMarkers, reveal, type MarkedSpecimen, type AnatomyMark } from './part-markers';
import { byTail } from './brand-type';
import { boundable, tailFinder } from './host-lookups';
import { USAGE_WORDS, words, type UsageExample, type UsagePlan, type UsageRow, type UsageSection, type UsageSheet, type UsageStage, type UsageTable } from './usage-plan';
import { drawTable, scaleOf, tableMembers, tableOn, tableShows, fitsOn, type TableOn } from './variant-table';
import { RTL_SAMPLES } from './rtl-samples';
import { partsOf, propertyOf } from './other-variants';
import { checksSvg, seeThrough, valuesOf } from './see-through';
import { partWith, recordExample, recordSwitches, setPart, setSays } from './shown-words';
import { FIT_SENTENCE, fitTable, fitter, textFor } from './text-fit';
import { withFaces } from './stand-in-faces';
import { contrast, formatRatio, type RGB } from '@prism3/engine';

/** The narrow column, and a sheet with it: the approved drawing's 2200. */
export const NOTES_W = 400;
export const USAGE_SHEET_W = SECTION_W + NOTES_W + 3 * SHEET_PAD;
/** Between two sheets, as between two style guide sheets. */
export const USAGE_GAP = 200;
/** As wide as a component's sheets can be, two or, with Variants, three: where a specs sheet whose tag doesn't name its layer may stand once
 *  they are gone (`spec-panel.ts`). */
export const USAGE_WIDTHS = [2, 3].map((n) => n * USAGE_SHEET_W + (n - 1) * USAGE_GAP);
/** Between the Do list and the Don't list. */
const TWO_GAP = 24;
/** The specs sheet's name in the header of a component's sheets (Q4488.17 A). */
export const SPECS_TAB = 'Specs';
const STAGE_GAP = 16;

/** A mode of the file's colors, for a stage to be pinned to. */
export interface UsageMode { collection: unknown; modeId: string }
/** The component's right-to-left set in this file, and the mode it is shown in. */
export interface UsageTurned { set: PNode; pin?: UsageMode }
export interface UsageContext {
  modes: ReadonlyMap<string, UsageMode>;
  /** The sets the rows link to, by def id. */
  links: Readonly<Record<string, string>>;
  /** The brand's name, or null in a file with none. */
  brand: string | null;
  /** The component has a specs sheet, so the headers name it. */
  specs?: boolean;
  turned?: UsageTurned;
  /** Hands the thread back, between sections. */
  pause?: () => Promise<void>;
}
export interface UsageDrawing {
  /** The frame that holds the sheets, where the host put it. */
  frame: PNode;
  /** What could not be drawn or written, each once. */
  misses: string[];
  /** A mode whose example stays the default though it reads under the floor there (#5242). */
  grounds: string[];
  built: string[];
  /** Draw the numbers on the anatomy, once the frame is where it stays. Returns how many parts have one. */
  mark(): Promise<number>;
}

/** The set's variant for an example: the one with these values that is otherwise nearest the default, the set's first; none
 *  where the set has no such value. */
export const memberFor = (set: PNode, where: Readonly<Record<string, string>>): PNode | undefined => lookIn(set).member(where);
/** A set read once: the default's values, each variant's, and `memberFor` over them. Asked for every example, and Button has 576 variants. */
interface Look { base: Record<string, string>; all: readonly Record<string, string>[]; /** The parts it switches beside its variants, by name, whether each is on by default, and for one the default doesn't have, the nearest variant that does. */ switches: readonly { name: string; on: boolean; at?: Record<string, string> }[]; member(where: Readonly<Record<string, string>>): PNode | undefined; /** Where the text a property fills shows: on the variant nearest the default, and the parts to switch on there. */ text(prop: string): { at: Record<string, string>; on: readonly string[] } | undefined }
const lookIn = (set: PNode): Look => {
  const kids = set.children ?? [], all = kids.map((m) => variantValues(m.name)), base = all[0] ?? {};
  const defs = ((set as unknown as { componentPropertyDefinitions?: Record<string, { type?: string; defaultValue?: unknown }> }).componentPropertyDefinitions ?? {});
  /** The variant that has a layer this switches, nearest the default: none where the default has one, or nothing says which does. */
  const holds = (m: PNode, k: string): boolean => !!(m as unknown as PartNode).findAll?.((x) => (x as unknown as { componentPropertyReferences?: { visible?: string } }).componentPropertyReferences?.visible === k).length;
  const nearest = (k: string): Record<string, string> | undefined => (!kids[0] || holds(kids[0], k) ? undefined : all.filter((_, i) => holds(kids[i], k)).sort((a, b) => apart(a) - apart(b))[0]);
  const apart = (v: Record<string, string>): number => Object.keys(base).filter((x) => v[x] !== base[x]).length;
  const texts = new Map<string, ReturnType<Look['text']>>();
  /** The fewest properties away from the default first, then the fewest parts to switch on. */
  const textAt = (prop: string): ReturnType<Look['text']> => {
    let best: ReturnType<Look['text']>, far = Infinity;
    for (const [i, v] of [...all.entries()].sort(([, a], [, b]) => apart(a) - apart(b))) {
      if (best && (apart(v) > far || !best.on.length)) break;
      const x = textFor(kids[i], prop);
      if (x && (!best || x.on.length < best.on.length)) { best = { at: v, on: x.on }; far = apart(v); }
    }
    return best;
  };
  return { base, all, text: (prop) => { if (!texts.has(prop)) texts.set(prop, textAt(prop)); return texts.get(prop); }, switches: Object.entries(defs).filter(([, d]) => d.type === 'BOOLEAN').map(([k, d]) => { const at = nearest(k); return { name: k.replace(/#[^#]*$/, ''), on: d.defaultValue !== false, ...(at ? { at } : {}) }; }), member: (where) => {
    let best: PNode | undefined, most = -1;
    for (const [i, v] of all.entries()) {
      if (!Object.entries(where).every(([k, x]) => v[k] === x)) continue;
      const same = Object.keys(base).filter((k) => v[k] === base[k]).length;
      if (same > most) { best = kids[i]; most = same; }
    }
    return best;
  } };
};
/** What a stage shows from `set`, and what the set has no variant for. A property
 *  or a value that isn't there under its name, renamed by hand say, is named, and a stage left with nothing shows `otherwise`. */
const shownOn = (set: Look, g: UsageStage): { found: { e: UsageExample; m: PNode }[]; lost: string[] } => {
  const has = set.base, lost = new Set<string>(), found: { e: UsageExample; m: PNode }[] = [];
  for (const e of g.examples) {
    const m = set.member(e.where), gone = Object.keys(e.where).filter((k) => !(k in has));
    if (m) found.push({ e, m });
    else if (gone.length) for (const k of gone) lost.add(`the set has no ${k} property`);
    else lost.add(`the set has no variant with ${Object.entries(e.where).map(([k, v]) => `${k} ${words(v)}`).join(', ')}`);
  }
  const m = !found.length && g.otherwise ? set.member(g.otherwise.where) : undefined;
  return { found: m ? [{ e: g.otherwise!, m }] : found, lost: [...lost] };
};
/** A table as `set` has it. */
const tableOf = (set: Look, t: UsageTable, called?: string): TableOn => {
  const inside = [...t.cols, ...t.rows].filter((a) => a.inside).map((a) => a.prop), part = inside.length ? partWith(set.member({}), inside) : undefined;
  return tableOn(set.base, t, set.member, called, Object.fromEntries(Object.entries(part?.componentProperties ?? {}).map(([k, p]) => [k, String(p.value)])));
};
/** A section's tables and its line, as `from` has them. The right-to-left one holds a value where it can, and only the parts to switch on. */
const sectionOn = (x: UsageSection, from: Look): { tables: UsageTable[]; line: string } => {
  const filled = x.rtl && Object.entries(from.base).find(([k]) => from.all.some((v) => v[k] === 'filled'))?.[0];
  const spread = !x.spread ? null : 'prop' in x.spread ? propertyOf(from, x.spread.prop) : partsOf(from, x.spread.size, filled ? { [filled]: 'filled' } : {}, !!x.rtl);
  const table = x.fit && fitTable(from.base, from.all, x.fit, USAGE_WORDS.inOrder, from.text), on = table ? fitsOn(tableOf(from, table)) : [], fit = on.length ? table : undefined;
  const tables = [...(x.table ? [x.table] : []), ...(spread?.tables ?? []), ...(fit ? [fit] : [])], scale = Math.min(1, ...tables.map((t) => scaleOf(tableOf(from, t))));
  return { tables, line: [x.rtl ? x.line : x.id === 'fits' ? USAGE_WORDS.fitsLine(on) : spread?.line ?? x.line, ...(x.rtl && spread ? [USAGE_WORDS.tinted] : []), ...(scale < 1 ? [USAGE_WORDS.smaller(Math.round(scale * 100))] : [])].filter(Boolean).join(' ') };
};
/** `status` → `statuses`; one that is plural already (`columns`) stays. */
const plural = (s: string): string => (/[^aeious]s$/.test(s) ? s : /is$/.test(s) ? s.replace(/is$/, 'es') : /(s|x|ch|sh)$/.test(s) ? `${s}es` : /[^aeiou]y$/.test(s) ? s.replace(/y$/, 'ies') : `${s}s`);
/** What a set has that the examples on `sheet` don't show (#7135, Q7185.1 A): its variant properties with a value in none of them, then the
 *  parts that are off until somebody switches them on. Read off the set and the examples, so a property leaves the line once a table shows it. */
const notShown = (here: Look, sheet: UsageSheet, turned?: PNode): string[] => {
  const { all, base, switches } = here, there = turned && lookIn(turned);
  const shown = sheet.sections.flatMap((x) => { const from = x.rtl ? there : here; return from ? sectionOn(x, from).tables.map((t) => ({ t, on: tableOf(from, t) })) : []; });
  const on = shown.flatMap((x) => tableMembers(x.on)).map((m) => variantValues(m.name)), flipped = new Set(shown.flatMap(({ t }) => [...t.cols, ...t.rows].flatMap((a) => Object.values(a.cases ?? {}).flatMap((c) => Object.keys(c.on ?? {})))));
  const left = [...Object.keys(base).filter((k) => all.some((v) => !on.some((o) => o[k] === v[k]))).map(words), ...switches.filter((x) => !x.on && !flipped.has(x.name)).map((x) => words(x.name.replace(/^↳\s*/, '')))];
  return left.length ? [USAGE_WORDS.notShown([...new Set(left)])] : [];
};
/** How many variants a set has, by property: how many values each has, or only its name for one that is on or off. */
const inSet = (here: Look, sheet: UsageSheet, turned?: PNode): string[] => {
  const { all, base } = here;
  const of = Object.keys(base).flatMap((k) => {
    const v = [...new Set(all.map((x) => x[k]))];
    return v.length < 2 ? [] : [v.every((x) => /^(true|false|on|off)$/i.test(x)) ? words(k) : `${v.length} ${plural(words(k))}`];
  });
  return [USAGE_WORDS.variants(all.length, of), ...(turned ? [USAGE_WORDS.more((turned.children ?? []).length, String(turned.name))] : []), ...notShown(here, sheet, turned)];
};
/** The sheets a file gets: a Variants sheet with nothing to show from the sets the file has is left out. */
const sheetsOf = (plan: UsagePlan, here: Look, there?: Look): UsagePlan['sheets'] => plan.sheets.filter((s) => s.id !== 'variants' || s.sections.some((x) => { const from = x.rtl ? there : here; return !!from && sectionOn(x, from).tables.some((t) => !t.fit && tableMembers(tableOf(from, t)).length); }));
/** Every example a plan draws from `set` and its right-to-left set, by its place, and what is counted from them: the variant and its
 *  caption. What moves when the set's sizes do. */
export const usageExamples = (set: PNode, plan: UsagePlan, turned?: PNode, here = lookIn(set), there = turned && lookIn(turned)): string[] =>
  sheetsOf(plan, here, there).flatMap((sheet) => [...(sheet.notes.some((n) => n.inSet) ? inSet(here, sheet, turned) : []), ...sheet.sections.flatMap((s) => {
    const from = s.rtl ? there : here;
    return from ? [...(s.stages ?? []).flatMap((g) => shownOn(from, g).found.map(({ e, m }) => `${m.id} ${e.caption}`)), ...sectionOn(s, from).tables.flatMap((t) => tableShows(tableOf(from, t), SECTION_W))] : [];
  })]);

/** Show the specs' tab in the headers of a component's usage sheets, or take it off. Whether anything changed. */
export const usageTabs = (frame: Pick<PNode, 'children'>, on: boolean, sheets = (frame.children ?? []).length): boolean => {
  let moved = false;
  for (const sheet of frame.children ?? []) {
    const header = sheet.children?.[0] as unknown as Placed | undefined, tab = `Tab ${sheets + 1}`, t = find(header as unknown as PNode, tab), key = Object.keys(header?.componentProperties ?? {}).find((x) => x.replace(/#[^#]*$/, '') === `${tab} name`);
    if (!t || !key || (t.visible !== false) === on) continue;
    if (on) header!.setProperties?.({ [key]: SPECS_TAB });
    t.visible = on;
    moved = true;
  }
  return moved;
};

type Placed = PartNode & { componentProperties?: Record<string, unknown>; setProperties?(p: Record<string, string>): void };
type Face = Parameters<Kit['text']>[2];
/** How a part's words look where the part itself can't be used. */
const PLAIN: Record<string, readonly [Face, 'ink' | 'quiet']> = { Title: ['heading', 'ink'], Name: ['body', 'ink'], Label: ['badge', 'ink'] };

type Link = { at: number; to: number; id: string };
/** A row's words as they're written, with the places of its code and its links. */
const rowWords = (r: UsageRow, linkTo: (def: string | undefined) => string | undefined): { name: ReturnType<typeof codeRuns>; text: string; runs: [number, number][]; links: Link[] } => {
  const links: Link[] = [], runs: [number, number][] = [];
  let text = '';
  for (const [i, part] of (r.links ? r.links.map((l) => ({ ...codeRuns(l.name), id: linkTo(l.def) })) : [{ ...codeRuns(r.text ?? ''), id: undefined }]).entries()) {
    if (i) text += ' · ';
    runs.push(...part.runs.map(([a, b]): [number, number] => [a + text.length, b + text.length]));
    if (part.id) links.push({ at: text.length, to: text.length + part.text.length, id: part.id });
    text += part.text;
  }
  return { name: codeRuns(r.name), text, runs, links };
};
/** The texts on drawn sheets that `links` gives a link to, each with its links: what a set built after its parts adds to theirs. */
export const linkedTexts = (frame: PNode, plan: UsagePlan, links: Readonly<Record<string, string>>): { t: PNode; links: Link[] }[] => {
  const linkTo = (def: string | undefined): string | undefined => (def ? links[def] : undefined), out: { t: PNode; links: Link[] }[] = [];
  for (const [i, s] of plan.sheets.entries()) for (const x of s.sections) for (const r of x.rows) {
    const w = rowWords(r, linkTo), own = linkTo(r.def);
    if (!w.links.length && !own) continue;
    const sections = frame.children?.[i]?.children?.find((n) => n.name === 'Body')?.children?.find((n) => n.name === 'Sections'), rows = sections?.children?.find((n) => n.name === x.title)?.children ?? [];
    const at = rows.find((n) => find(n, 'Name')?.characters === w.name.text && find(n, 'Value 1')?.characters === (w.text || ' '));
    if (at && w.links.length) out.push({ t: find(at, 'Value 1')!, links: w.links });
    if (at && own) out.push({ t: find(at, 'Name')!, links: [{ at: 0, to: w.name.text.length, id: own }] });
  }
  return out;
};
/** Make `links` links in `t`, whose fonts are loaded. */
export const setLinks = (t: PNode, links: readonly Link[]): void => { for (const l of links) { t.setRangeHyperlink?.(l.at, l.to, { type: 'NODE', value: l.id }); t.setRangeTextDecoration?.(l.at, l.to, 'UNDERLINE'); } };

/** Draw the plan's sheets. `made` lists every layer made here that isn't in the frame yet, for the caller to take back
 *  if the host refuses partway (`wholeDraw`). */
export const drawUsage = async (api: PanelApi & DocsPartsApi, partsPage: DocsPartsPage, set: PNode, plan: UsagePlan, ctx: UsageContext, made: PNode[] = [], w: DrawWatch = watchDraw()): Promise<UsageDrawing> => {
  const misses: string[] = [], grounds: string[] = [], W = USAGE_WORDS, here = lookIn(set), there = ctx.turned && lookIn(ctx.turned.set);
  const miss = (m: string): void => { if (!misses.includes(m)) misses.push(m); };
  const got = await ensureDocsParts(api, partsPage, [headerPart, sectionPart, stagePart, rowPart, badgePart, textPart]);
  got.misses.forEach(miss);
  made.length = 0;   // the shared parts are the file's from here on
  const kit = await kitOf(api, partsPage, miss);
  /** What each text says is noted as it's written, for a word somebody types on it before the sheet is finished (`draw-watch.ts`). */
  const k: Kit = { ...kit, text: async (...a) => { const t = await kit.text(...a); w.said(t); return t; } };
  const vars = (api.variables ? await api.variables.getLocalVariablesAsync() : []) as readonly PanelVariable[];

  // THE PARTS, each ready only where every font in it loads: a word can't be written into one otherwise.
  const plainRow = got.parts.row?.children?.find((v) => v.name === 'Type=plain');
  const ready = new Set<PartNode>();
  const badge = (type: 'do' | 'dont'): PartNode | undefined => got.parts.badge?.children?.find((v) => v.name === `Type=${type}`);
  const fonts = new Map<string, Promise<boolean>>();
  const loads = (f: { family: string; style: string }): Promise<boolean> => { const key = `${f.family} ${f.style}`; if (!fonts.has(key)) fonts.set(key, api.loadFontAsync(f).then(() => true, () => { miss(key); return false; })); return fonts.get(key)!; };
  for (const part of [got.parts.header, got.parts.section, got.parts.text, plainRow, badge('do'), badge('dont')]) {
    if (!part?.createInstance) continue;
    let all = true;
    for (const t of part.findAll?.((n) => n.type === 'TEXT') ?? []) all = (typeof t.fontName === 'object' && await loads(t.fontName as { family: string; style: string })) && all;
    if (all) ready.add(part);
  }
  for (const part of [got.parts.header, got.parts.text]) if (part && ready.has(part)) followWidth(part);

  const drop = (n: PartNode | undefined): void => { if (n) w.dropped(n); (n as unknown as PNode | undefined)?.remove?.(); };
  const add = (into: PartNode, n: PartNode): PartNode => { into.appendChild?.(n); return n; };
  const saysIn = (n: PartNode, name: string): string => String(find(n as unknown as PNode, name)?.characters ?? '');
  /** What a copy that isn't watched said the moment it was written, by its id. A part somebody took a text out of can't say all it's given. */
  const wrote = new Map<string, readonly [string, string]>();
  /** An instance of a part in `into`, `width` wide, its words set by name; or the same words as plain texts. */
  const place = async (part: PartNode | undefined, into: PartNode, say: Record<string, string>, width: number, name: DocsPart, watched = true): Promise<PartNode> => {
    const i = part && ready.has(part) ? part.createInstance!() as Placed : undefined;
    if (i) {
      made.push(i as unknown as PNode);
      w.copy(i, part);
      add(into, i);
      if (Math.abs(Number(i.width ?? width) - width) > 0.5) i.layoutSizingHorizontal = 'FILL';
      const own = Object.keys(i.componentProperties ?? {}), props: Record<string, string> = {};
      for (const [word, text] of Object.entries(say)) { const key = own.find((x) => x.replace(/#[^#]*$/, '') === word); if (key) props[key] = text; else miss(`${part!.name} has no ${word}`); }
      i.setProperties?.(props);
      if (watched) w.said(i); else wrote.set(String(i.id), [saysIn(i, 'Title'), saysIn(i, 'Description')]);
      return i;
    }
    const f = k.frame(name === 'row' ? 'Row' : 'Words', 'VERTICAL', { itemSpacing: 4, padding: { t: 12, r: 0, b: 12, l: 0 } });
    add(into, f);
    k.wide(f, width);
    for (const [word, text] of Object.entries(say)) if (text.trim() && !/^(Path|Here|Brand|Tab \d+ name)$/.test(word)) k.wide(add(f, await k.text(word, text, ...(name === 'header' && word === 'Title' ? ['title', 'ink'] as const : PLAIN[word] ?? ['body', 'quiet'] as const))), width);
    return f;
  };
  const textIn = (n: PartNode, name: string): PNode | undefined => find(n as unknown as PNode, name);

  /** How a code span is drawn, asked for once, at the first one: the file's code style, else the tool's own mono (#3552 Q-UG2 A, #4806). */
  type Code = { style: string } | { font: { family: string; style: string } };
  let code: Promise<Code | null> | undefined;
  const codeOf = async (): Promise<Code | null> => {
    const s = byTail(((await api.getLocalTextStylesAsync?.()) ?? []) as readonly { id: string; name: string; fontName?: { family: string; style: string } }[], CODE_STYLE);
    if (s) return !s.fontName || await loads(s.fontName) ? { style: s.id } : null;
    for (const font of TOOL_MONO) try { await api.loadFontAsync(font); return { font }; } catch { /* the next face */ }
    miss(`no monospace face (${TOOL_MONO.map((f) => f.family).join(', ')}), so code is drawn as plain text`);
    return null;
  };
  /** The spans of a text just written: code in its style, and names as links. `runs` and `links` are places in the written words. */
  const dress = async (t: PNode | undefined, runs: readonly [number, number][], links: readonly Link[] = [], bullets = false): Promise<void> => {
    if (!t) return;
    if (runs.length) {
      const c = await (code ??= codeOf());
      if (c) for (const [a, b] of runs) try { if ('style' in c) await t.setRangeTextStyleIdAsync?.(a, b, c.style); else t.setRangeFontName?.(a, b, c.font); } catch { miss('code is drawn as plain text'); }
    }
    try {
      setLinks(t, links);
      if (bullets) t.setRangeListOptions?.(0, String(t.characters).length, { type: 'UNORDERED' });
    } catch { miss('some links or bullets are not set'); }
  };
  const linkTo = (def: string | undefined): string | undefined => (def ? ctx.links[def] : undefined);

  const row = async (into: PartNode, r: UsageRow): Promise<void> => {
    const { name, text, runs, links } = rowWords(r, linkTo);
    // A part with no caption keeps its row, and its value is then a space: the part's own sample word never shows.
    const n = await place(plainRow, into, { Name: name.text, 'Value 1': text || ' ' }, SECTION_W, 'row'), own = linkTo(r.def);
    if (runs.length || links.length) await dress(textIn(n, 'Value 1'), runs, links);
    if (own || name.runs.length) await dress(textIn(n, 'Name'), name.runs, own ? [{ at: 0, to: name.text.length, id: own }] : []);
    await w.seal(n);
  };

  // A brand added to the file holds each role again, hidden, and none of those follows the mode (#6523).
  const roleAt = tailFinder(boundable(vars));
  const ground = (mode: string): RGB | null => { const m = ctx.modes.get(mode); return m ? groundIn(vars, 'color/foreground/primary', m.modeId, roleAt) : null; };
  const stage = (into: PartNode, inverse: boolean): PartNode => {
    const v = got.parts.stage?.children?.find((c) => c.name === `Surface=${inverse ? 'inverse' : 'default'}`)?.createInstance?.() as PartNode & { detachInstance?(): PartNode } | undefined;
    if (v) made.push(v as unknown as PNode);
    // A layer can't go in an instance, so the stage is the part's copy, detached.
    const s = v?.detachInstance?.() ?? k.wide(k.rounded(k.frame('Stage', 'HORIZONTAL', { itemSpacing: 48, padding: { t: 56, r: 40, b: 56, l: 40 } })), SECTION_W);
    if (v) made.push(s as unknown as PNode);
    w.came(s);
    s.name = 'Stage';
    return add(into, s);
  };
  /** A checkerboard as big as `m` is drawn, for a piece that is nothing but a see-through fill (`see-through.ts`). Undefined for any other, and, with a miss, where Figma makes none: the example is then on the plain ground. */
  const sheer = new Map<PNode, boolean>();
  const board = (into: PartNode, m: PNode, scale: number): PartNode | undefined => {
    if (!sheer.has(m)) sheer.set(m, seeThrough(m, vars));
    const draws = api as unknown as { createNodeFromSvg?(svg: string): PartNode };
    if (!sheer.get(m) || !draws.createNodeFromSvg) return undefined;
    const step = roleAt('space/200'), square = Number(step && valuesOf(vars, step.id)[0]) || 16;
    let b: PartNode | undefined;
    try {
      b = draws.createNodeFromSvg(checksSvg(Math.round(Number(m.width) * scale), Math.round(Number(m.height) * scale), square));
      made.push(b as unknown as PNode);
      b.name = 'See-through';
      k.paint(b, 'stage');
      // Every layer, however deep Figma puts the shape: one that isn't noted as made here would read as somebody's.
      for (const c of b.findAll?.(() => true) ?? []) { made.push(c as unknown as PNode); if (!['GROUP', 'FRAME'].includes(String(c.type))) { c.name = 'Squares'; k.paint(c, 'squares'); } }
      return add(into, b);
    } catch { miss(`the checkerboard under ${plan.def}`); drop(b); return undefined; }
  };
  /** A copy of a variant in `into`, or nothing where Figma makes none. `scale`: how much smaller it will be drawn, for what is under it. */
  const specimen = (at: PartNode, m: PNode, scale = 1): PNode | undefined => {
    const i = m.createInstance?.();
    if (!i) { miss(`an example of ${plan.def}`); return undefined; }
    made.push(i);
    w.copy(i, m);
    // The name a hand-edit check knows an example by: what is in it is the set's, and no edit of the sheet but for words typed on it (`examplesRead`).
    i.name = 'specimen';
    w.example(i);
    const under = board(at, m, scale);
    add(under ?? at, i as unknown as PartNode);
    if (under) { i.x = 0; i.y = 0; }
    return i;
  };
  /** One of the right-to-left set's variants, as it is on that set, saying the sample Arabic. */
  const turnedSpecimen = async (into: PartNode, m: PNode, scale = 1): Promise<PNode | undefined> => {
    // Each font comes first, so its words change the moment it's made.
    const says = (n: PNode): PNode[] => ((n as unknown as PartNode).findAll?.((t) => t.type === 'TEXT' && Object.prototype.hasOwnProperty.call(RTL_SAMPLES, String(t.characters))) ?? []) as unknown as PNode[];
    for (const t of says(m)) { const f = (t as unknown as PartNode).fontName; if (typeof f === 'object') await loads(f as { family: string; style: string }); }
    const i = specimen(into, m, scale), pin = ctx.turned?.pin;
    if (!i) return undefined;
    try { if (pin) await withFaces((f) => api.loadFontAsync(f), () => i.setExplicitVariableModeForCollection?.(pin.collection, pin.modeId)); } catch { miss('the right-to-left examples are not in their script’s type'); }
    for (const t of says(i)) try { t.characters = RTL_SAMPLES[String(t.characters)]; } catch { miss('the right-to-left examples keep the words their set has'); }
    recordExample(outer, i);
    return i;
  };
  /** One example and its caption. `room`: in a frame of its own, whose padding the numbers' gutters grow (`drawMarkers`). */
  const example = async (into: PartNode, m: PNode, caption: string, ink: 'quiet' | 'inverseQuiet', room = false): Promise<{ spec: PNode; frame: PartNode; stage: PartNode } | undefined> => {
    const f = k.frame('Example', 'VERTICAL', { itemSpacing: 12 }), stage = room ? k.frame('Numbered', 'VERTICAL') : f;
    f.clipsContent = false;
    stage.clipsContent = false;
    add(into, f);
    if (room) add(f, stage);
    const i = specimen(stage, m);
    if (!i) { drop(f); return undefined; }
    if (caption) add(f, await k.text('Caption', caption, 'note', ink));
    return { spec: i, frame: f, stage };
  };
  const drawStage = async (into: PartNode, g: UsageStage): Promise<void> => {
    const { found, lost } = shownOn(here, g);
    lost.forEach(miss);
    if (!found.length) return;
    const s = stage(into, !!g.inverse), pin = g.mode ? ctx.modes.get(g.mode) : undefined, on = g.mode ? ground(g.mode) : null;
    if (pin) s.setExplicitVariableModeForCollection?.(pin.collection, pin.modeId);
    for (const { e, m } of found) {
      // A provider's own colors don't follow the mode, so its example is the variant that reads on this ground (#5242).
      const shown = on ? groundExample(set, m, on) : m, ink = shown ? null : fixedInk(m);
      if (ink && on) grounds.push(`The ${g.mode} example of ${plan.def} is drawn at ${formatRatio(contrast(ink, on))} on its ground, under the ${NON_TEXT_FLOOR}:1 floor for a non-text mark; no variant of its set clears it, so it shows the default`);
      await example(s, shown ?? m, groundCaption(e.caption, m, shown ?? m), g.inverse ? 'inverseQuiet' : 'quiet');
    }
  };
  /** Take an example out again, with the board under it: it would show something its name denies. */
  const without = (i: PNode): undefined => { const under = i.parent as PNode | null | undefined; drop((under?.name === 'See-through' ? under : i) as unknown as PartNode); return undefined; };
  /** Set the part in an example. One that Figma won't set is taken out, as it would show another state than its name says. */
  const setInside = (i: PNode | undefined, id: string, inside: Readonly<Record<string, string>>): PNode | undefined => {
    if (!i || !Object.keys(inside).length) return i;
    try { setPart(i, id, inside); return i; } catch { miss(`the part inside ${plan.def} has no ${Object.entries(inside).map(([p, v]) => `${words(p)} ${words(v)}`).join(', ')}`); return without(i); }
  };
  /** What is switched on a copy, and how much smaller it is drawn. One whose switch Figma refuses is taken out too. */
  const dressed = (i: PNode | undefined, on: Record<string, boolean>, scale: number): PNode | undefined => {
    if (!i) return undefined;
    const c = i as unknown as Placed & { rescale?(f: number): void; setProperties?(p: Record<string, boolean>): void }, own = Object.keys(c.componentProperties ?? {});
    try {
      const props = Object.entries(on).map(([name, v]) => { const key = own.find((x) => x.replace(/#[^#]*$/, '') === name); if (!key) throw new Error(name); return [key, v] as const; });
      if (props.length) c.setProperties!(Object.fromEntries(props));
    } catch { miss(`${plan.def} could not be shown with ${Object.entries(on).map(([n, v]) => `${words(n.replace(/^↳\s*/, ''))} ${v ? 'on' : 'off'}`).join(', ')}`); return without(i); }
    if (scale < 1) try { c.rescale?.(scale); } catch { miss(`some examples of ${plan.def} are at their full size`); }
    return i;
  };
  const fits = fitter(() => { const t = api.createText() as unknown as PartNode; made.push(t as unknown as PNode); return t; }, loads);
  /** An example with as much of the sample sentence as goes on a line of one of its texts, and how many characters that is. */
  const fitted = async (into: PartNode, copy: (at: PartNode) => Promise<PNode | undefined>, prop: string): Promise<PNode | undefined> => {
    const f = k.frame('Measured', 'VERTICAL', { itemSpacing: 12 });
    f.clipsContent = false;
    add(into, f);
    const i = await copy(f), x = i && textFor(i, prop);
    // The items of a row can be in two weights, the selected one's and the others'.
    for (const t of (x?.items as PartNode[] | undefined)?.flatMap((o) => o.findAll?.((c) => c.type === 'TEXT') ?? []) ?? []) if (typeof t.fontName === 'object') await loads(t.fontName as { family: string; style: string });
    const n = x && await fits.fit(i, x, FIT_SENTENCE);
    if (!i || !n) { if (i) miss(`how much text fits in ${plan.def}`); drop(f); return undefined; }
    try { setSays(i, x.items ?? [i], prop, n.words); } catch { miss(`how much text fits in ${plan.def}`); drop(f); return undefined; }
    recordExample(outer, i);
    w.example(i);
    add(f, await k.text('Caption', W.fitsIn(n.chars), 'note', 'quiet'));
    return f as unknown as PNode;
  };
  /** What evens each table's rows, once Figma has laid them out. */
  const evens: (() => void)[] = [];
  /** Tables of variants, from the set or its right-to-left set, one under another. Whether there are any. */
  const drawVariants = async (into: PartNode, tables: readonly UsageTable[], rtl: boolean, switched: boolean): Promise<boolean> => {
    const ons = tables.map((t) => (rtl ? tableOf(there!, t, String(ctx.turned!.set.name)) : tableOf(here, t)));
    ons.flatMap((on) => on.lost).forEach(miss);
    const some = ons.filter((on) => on.cols.length || on.rows.length);
    if (!some.length) return false;
    const at = some.length > 1 ? add(into, k.frame('Tables', 'VERTICAL', { itemSpacing: 40 })) : into;
    if (at !== into) { k.wide(at, SECTION_W); k.bind(at, 'itemSpacing', 'space/500'); }
    for (const on of some) evens.push(await drawTable(k, at, on, SECTION_W, { example: async (cell, m, { on: flip, inside, says }, scale) => {
      const copy = async (into: PartNode): Promise<PNode | undefined> => dressed(setInside(rtl ? await turnedSpecimen(into, m, scale) : specimen(into, m, scale), [...on.cols, ...on.rows].find((a) => a.inside)?.inside ?? '', inside), flip, scale);
      const made = says ? await fitted(cell, copy, says) : await copy(cell);
      if (made && switched) recordSwitches(made, plan.def, String(m.name), flip);
      return made;
    }, made: (n) => { made.push(n as unknown as PNode); }, drop }));
    return true;
  };
  /** The numbered examples: the default, then one more for each variant that shows a part the ones before it don't. */
  const marked: MarkedSpecimen[] = [];
  const drawAnatomy = async (into: PartNode, s: UsageSection): Promise<void> => {
    const first = set.children?.[0], was = variantValues(first?.name);
    const on = stage(into, false);
    const refused = new Set<AnatomyMark>();
    let left = [...s.marks ?? []];
    for (const { member } of anatomyMembers(set, left)) {
      const now = variantValues(member.name);
      const x = await example(on, member, member === first ? '' : W.shown(Object.keys(now).filter((a) => now[a] !== was[a]).map((a) => `${a} ${words(now[a])}`).join(', ') || String(member.name)), 'quiet', true);
      const here = x ? left.filter((m) => reveal(x.spec, m.path, () => refused.add(m))) : [];
      // One that held the parts and could not show them says nothing the first doesn't.
      if (!here.length && member !== first) { drop(x?.frame); continue; }
      left = left.filter((m) => !here.includes(m));
      if (x && here.length) marked.push({ spec: x.spec, stage: x.stage as unknown as PNode, marks: here });
    }
    for (const m of left) miss(refused.has(m) ? `part ${m.n} (${m.part}) stayed hidden, because Figma refused to show it` : `part ${m.n} (${m.part}) is shown by no variant of ${plan.def}’s set`);
  };
  const doDont = async (into: PartNode, d: { do: string[]; dont: string[] }): Promise<void> => {
    const two = add(into, k.frame('Do and Don’t', 'HORIZONTAL', { itemSpacing: TWO_GAP })), width = (SECTION_W - TWO_GAP) / 2, inner = width - 80;
    k.wide(two, SECTION_W);
    for (const [type, items] of [['do', d.do], ['dont', d.dont]] as const) {
      if (!items.length) continue;
      const col = k.paint(k.rounded(k.frame(type === 'do' ? 'Do' : 'Don’t', 'VERTICAL', { padding: { t: 32, r: 40, b: 32, l: 40 } })), 'stage');
      add(two, col);
      k.wide(col, width);
      const b = badge(type), mark = b?.createInstance?.();
      if (mark) { made.push(mark as unknown as PNode); w.copy(mark, b); add(col, mark); await w.seal(mark); } else add(col, await k.text('Label', type === 'do' ? 'Do' : 'Don’t', 'badge', 'ink'));
      for (const [i, item] of items.entries()) {
        const { text, runs } = codeRuns(item), t = await k.text('Item', text, 'body', 'ink'), line = k.frame(`Item ${i + 1}`, 'VERTICAL', { padding: { t: 14, r: 0, b: 14, l: 0 } });
        add(line, t); add(col, line);
        k.wide(line, inner); k.wide(t, inner);
        if (i < items.length - 1) k.ruled(line);
        await dress(t as unknown as PNode, runs);
        await w.seal(line);
      }
      // As tall as the other one.
      try { col.layoutSizingVertical = 'FILL'; } catch { /* each hugs its own */ }
    }
  };

  const outer = k.frame(`${plan.title} usage`, 'HORIZONTAL', { itemSpacing: USAGE_GAP });
  outer.clipsContent = false;
  w.root = outer as unknown as PNode;
  const sheets = sheetsOf(plan, here, there), tabs = sheets.map((s) => W.sheets[s.id]);
  for (const s of sheets) {
    const sheet = add(outer, k.frame(W.sheets[s.id], 'VERTICAL'));
    k.wide(sheet, USAGE_SHEET_W);
    k.paint(sheet, 'page');
    const header = await place(got.parts.header, sheet, { Path: `${ctx.brand ? `${ctx.brand} / ` : ''}Components /`, Here: plan.title, Brand: ctx.brand || ' ', Title: plan.title, Description: codeRuns(plan.lede).text, ...Object.fromEntries(tabs.map((t, i) => [`Tab ${i + 1} name`, t])) }, USAGE_SHEET_W, 'header');
    // The tabs name the sheets there are, and this one has the dot.
    for (const t of header.findAll?.((n) => /^Tab \d+$/.test(String(n.name))) ?? []) {
      const i = Number(String(t.name).slice(4)) - 1, here = sheets[i] === s;
      if (i >= tabs.length) { t.visible = false; continue; }
      if (here) for (const n of t.children ?? []) if (n.type === 'TEXT') k.paint(n, 'ink'); else n.visible = true;
    }
    if (ctx.specs) { usageTabs({ children: [sheet as unknown as PNode] }, true, sheets.length); w.said(header); }
    await w.seal(header);
    const body = add(sheet, k.frame('Body', 'HORIZONTAL', { itemSpacing: SHEET_PAD, padding: { t: SHEET_PAD, r: SHEET_PAD, b: SHEET_PAD, l: SHEET_PAD } }));
    k.wide(body, USAGE_SHEET_W);
    const notes = add(body, k.frame('Notes', 'VERTICAL', { itemSpacing: 40 })), main = add(body, k.frame('Sections', 'VERTICAL', { itemSpacing: SHEET_PAD }));
    k.wide(notes, NOTES_W); k.wide(main, SECTION_W);
    for (const h of [sheet, body, notes, main]) await w.seal(h, true);
    /** A frame for a brand's words, in `into`. Writing in it is no change to the sheet, even while the sheet is drawn, so its words aren't
     *  watched: how it was drawn is kept on it, and only where it still says what was written (`sealed`). */
    const words = (into: PartNode, id: PlaceId, name: string, ours: string, width: number): { at: PartNode; sealed(): Promise<void> } => {
      const at = add(into, k.frame(`Brand words: ${name}`, 'VERTICAL', { itemSpacing: 24 }));
      k.wide(at, width);
      markPlace(at as unknown as PNode, id, ours, ours && name);
      return { at, sealed: async () => {
        const n = at as unknown as PNode, print = await panelPrint(n, false, w.mains), [title, text] = wrote.get(String(at.children?.[0]?.id)) ?? [ours && name, ours];
        if ((n.children ?? []).length === (ours ? 1 : 0) && saysIn(at, 'Description') === text && saysIn(at, 'Title') === title) n.setSharedPluginData?.('prism3', WORDS_PRINT, print);
        await w.seal(at, true);
      } };
    };
    for (const n of s.notes) {
      const lines = (n.inSet ? inSet(here, s, ctx.turned?.set) : n.text).map(codeRuns), runs: [number, number][] = [];
      let at = 0;
      for (const l of lines) { runs.push(...l.runs.map(([a, b]): [number, number] => [a + at, b + at])); at += l.text.length + 1; }
      const text = lines.map((l) => l.text).join('\n'), own = n.place ? words(notes, n.place, n.title, text, NOTES_W) : undefined;
      const i = await place(got.parts.text, own?.at ?? notes, { Title: n.title, Description: text }, NOTES_W, 'text', !own);
      if (runs.length || n.list) await dress(textIn(i, 'Description'), runs, [], n.list);
      await (own ? own.sealed() : w.seal(i));
    }
    if (s.place) { const own = words(main, s.place, W.examples, '', SECTION_W); own.at.visible = false; await own.sealed(); }
    for (const x of s.sections) {
      if (x.rtl && !ctx.turned) continue;
      const from = x.rtl ? there! : here, laid = x.table || x.spread || x.fit || x.id === 'fits' ? sectionOn(x, from) : null;
      if (laid && !laid.tables.length && !x.rows.length) continue;
      const sec = add(main, k.frame(x.title, 'VERTICAL')), line = codeRuns(laid?.line ?? x.line);
      k.wide(sec, SECTION_W);
      await w.seal(sec, true);
      const h = await place(got.parts.section, sec, { Title: x.title, Description: line.text }, SECTION_W, 'section');
      if (line.runs.length) await dress(textIn(h, 'Description'), line.runs);
      await w.seal(h);
      if (laid?.tables.length && !await drawVariants(sec, laid.tables, !!x.rtl, !!x.rtl || x.id === 'parts') && !x.rows.length) { drop(sec); continue; }
      if (x.stages?.length || x.marks?.length) {
        const stages = add(sec, k.frame('Stages', 'VERTICAL', { itemSpacing: STAGE_GAP }));
        k.wide(stages, SECTION_W);
        if (x.marks?.length) await drawAnatomy(stages, x);
        for (const g of x.stages ?? []) await drawStage(stages, g);
        // Every size or state its set lacks: no empty section, unless it has rows.
        if (!stages.children?.length) { drop(stages); if (!x.rows.length) { drop(sec); continue; } }
      }
      if (x.doDont) await doDont(sec, x.doDont);
      for (const r of [...x.rows, ...(laid?.tables.some((t) => t.fit) && x.fit?.row ? [x.fit.row] : [])]) await row(sec, r);
      await ctx.pause?.();
    }
  }
  const markers = partMarkers(api, misses);
  return { frame: outer as unknown as PNode, misses, grounds, built: got.built, mark: () => { for (const even of evens) even(); return markers.drawMarkers(marked); } };
};
