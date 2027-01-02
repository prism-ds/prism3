/**
 * HOW MUCH TEXT FITS ON ONE LINE (#7135 step 4): what each text of a set is measured on, the room it has, and how many characters of one
 * sample sentence go in it. `usage-plan.ts` says which texts, `usage-sheet.ts` draws them.
 *
 * MEASURED, NOT WORKED OUT FROM A TYPE SIZE. Figma sets the sentence in the text's own font, and says how wide it came out.
 *
 * THE ROOM is the component's width less what stands beside the text all the way in: padding, gaps, borders, and the layers on its row that
 * show. It's read off the layers, so a brand that changes its padding or its font makes the sheet due without anything being drawn first
 * (`fitShows`).
 *
 * ONLY WHERE THE WORDS SET THE WIDTH (owner, 2027-01-02). On a component made to fill its space a count says nothing. So a text is measured only where the
 * nearest box with room on both sides of it hugs it (`contained`): a button, a tag, a tab. Read off the layers, and never a list.
 *
 * HOW WIDE. At 320, a small phone's width, or at the widest the component gets: a Tooltip's text stops it at 240. Where the text is in items that stand in
 * a row, the tabs of a set of them, each has an equal share, as if all were as long.
 *
 * WHERE A TEXT IS SHOWN: on the variant nearest the default that has it, a field's value on its filled one, and with the part it's in switched
 * on where that is off by default.
 */
import type { PNode } from './doc-panel';
import type { PartNode } from './docs-parts';
import type { UsageCase, UsageTable } from './usage-plan';

/** How wide a component that follows its words is measured. */
export const FIT_WIDTH = 320;
/** DRAFT wording. What is typed in each text. No component with a right-to-left set has a text whose words set its width, so there is no Arabic one. */
export const FIT_SENTENCE = 'Sample text that shows how many characters fit on one line';

type Layer = PartNode & { layoutPositioning?: string; layoutWrap?: string; minWidth?: number | null; maxWidth?: number | null; strokesIncludedInLayout?: boolean; componentPropertyReferences?: { visible?: string; characters?: string } | null; letterSpacing?: unknown; textCase?: unknown };
const bare = (k: string | undefined): string => (k ?? '').replace(/#[^#]*$/, '');
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

const same = (a: { id?: unknown }, b: { id?: unknown }): boolean => String(a.id) === String(b.id);
/** Whether two layers are items of one kind in a row: `tab1` and `tab2`. */
const alike = (a: Layer, b: Layer): boolean => a.type === 'INSTANCE' && b.type === 'INSTANCE' && /\d$/.test(String(a.name)) && String(a.name).replace(/\d+$/, '') === String(b.name).replace(/\d+$/, '');
/** The items like `n` beside it, itself among them, and the ones that show. */
const itemsLike = (n: Layer): Layer[] => ((n.parent?.children ?? []) as Layer[]).filter((c) => same(c, n) || alike(c, n));
const shown = (items: readonly unknown[]): number => (items as Layer[]).filter((c) => c.visible !== false).length;

export interface FitText { t: PNode; /** The parts to switch on for it to show. */ on: string[]; /** The items it is in, where they stand in a row. */ items?: PNode[] }
/** The text that `prop` fills in `of`, a variant or a copy of one: its own, or the one of the items it holds in a row. None where it isn't there, or is
 *  hidden and nothing switches it on. */
export const textFor = (of: PNode, prop: string): FitText | undefined => {
  let inItems: FitText | undefined;
  for (const t of ((of as unknown as Layer).findAll?.((n) => n.type === 'TEXT' && bare((n as Layer).componentPropertyReferences?.characters) === prop) ?? []) as unknown as Layer[]) {
    const on: string[] = [], inside: Layer[] = [];
    let shows = true;
    for (let n: Layer | null | undefined = t; n && !same(n, of); n = n.parent as Layer | null) {
      if (n.type === 'INSTANCE') inside.push(n);
      if (n.visible === false) { const by = bare(n.componentPropertyReferences?.visible); if (by) on.push(by); else shows = false; }
    }
    if (!shows) continue;
    if (!inside.length) return { t: t as unknown as PNode, on };
    // Another component inside it has texts of its own, and one can go by the same name.
    const items = inside.length === 1 && !on.length ? itemsLike(inside[0]) : [];
    if (shown(items) > 1) inItems ??= { t: t as unknown as PNode, on, items: items as unknown as PNode[] };
  }
  return inItems;
};
/** Whether the words set the width where this text stands: the nearest box with room on both sides of it hugs it. */
export const contained = (of: PNode, { t }: FitText): boolean => {
  for (let n = t.parent as Layer | null | undefined; n; n = n.parent as Layer | null) {
    if (num(n.paddingLeft) > 0 && num(n.paddingRight) > 0) return n.layoutSizingHorizontal === 'HUG';
    if (same(n, of)) return false;
  }
  return false;
};

/** The room a text has on one line in `of`, and how wide `of` is with that line full. */
export const roomFor = (of: PNode, { t, on }: FitText): { room: number; wide: number } => {
  const path: Layer[] = [];
  for (let n = t as unknown as Layer | null | undefined; n && String(n.id) !== String(of.id); n = n.parent as Layer | null) path.unshift(n);
  const own = (of as unknown as Layer).layoutSizingHorizontal === 'FIXED' && num(of.width) > 0;
  let room = own ? num(of.width) : FIT_WIDTH, wide = room, at = of as unknown as Layer;
  // What a maximum width takes off the line, a component that follows its words doesn't get.
  const capped = (n: Layer): void => { const over = num(n.maxWidth) > 0 ? Math.max(0, room - num(n.maxWidth)) : 0; room -= over; if (!own) wide -= over; };
  for (const next of path) {
    const edges = at as unknown as { strokeLeftWeight?: number; strokeRightWeight?: number };
    capped(at);
    room -= num(at.paddingLeft) + num(at.paddingRight) + (at.strokesIncludedInLayout ? num(edges.strokeLeftWeight) + num(edges.strokeRightWeight) : 0);
    if (at.layoutMode === 'HORIZONTAL' && at.layoutWrap !== 'WRAP') {
      const beside = ((at.children ?? []) as Layer[]).filter((c) => String(c.id) !== String(next.id) && c.layoutPositioning !== 'ABSOLUTE' && (c.visible !== false || on.includes(bare(c.componentPropertyReferences?.visible))));
      const fills = (c: Layer): boolean => c.layoutSizingHorizontal === 'FILL', shares = (c: Layer): boolean => alike(c, next) || (fills(c) && fills(next));
      room -= beside.length * num(at.itemSpacing) + beside.reduce((s, c) => s + (shares(c) ? 0 : fills(c) ? num(c.minWidth) : num(c.width)), 0);
      room /= 1 + beside.filter(shares).length;
    }
    at = next;
  }
  capped(at);
  return { room: Math.max(0, room), wide: Math.round(wide) };
};

/** How a text is set, as Figma is told it: none where it's in two fonts. */
const faceOf = (t: PNode): { fontName: { family: string; style: string }; fontSize: number; letterSpacing?: unknown; textCase?: unknown } | undefined => {
  const { fontName, fontSize, letterSpacing, textCase } = t as unknown as Layer & { fontSize?: unknown };
  const plain = (v: unknown): boolean => v !== undefined && typeof v !== 'symbol';
  return fontName && typeof fontName === 'object' && typeof fontSize === 'number' ? { fontName: fontName as { family: string; style: string }, fontSize, ...(plain(letterSpacing) ? { letterSpacing } : {}), ...(plain(textCase) ? { textCase } : {}) } : undefined;
};
/** What a text's number comes from, for `of`'s place on the sheet: when this moves, the sheet is due. */
export const fitShows = (of: PNode, prop: string): string => { const x = textFor(of, prop); if (!x) return ''; const { room, wide } = roomFor(of, x); return JSON.stringify([wide, Math.round(room), faceOf(x.t) ?? null]); };
/** How wide `of` is measured for a text, and how many items share that. */
export const fitSize = (of: PNode, prop: string): { wide: number; items: number } => { const x = textFor(of, prop); return { wide: x ? roomFor(of, x).wide : FIT_WIDTH, items: x?.items ? shown(x.items) : 1 }; };

export interface Fits { /** About how many characters go on a line. */ chars: number; /** As much of the sentence as does, in whole words. */ words: string }
/** Measures a text with a layer of its own, made, read and taken away with nothing between, so closing the plugin can't leave it on the page. `loads`: whether a font is on this computer. */
export const fitter = (make: () => PartNode, loads: (f: { family: string; style: string }) => Promise<boolean>): { fit(of: PNode, x: FitText, sentence: string): Promise<Fits | undefined> } => {
  const widths = new Map<string, number>();
  return {
    async fit(of, x, sentence) {
      const face = faceOf(x.t), { room } = roomFor(of, x);
      if (!face || !await loads(face.fontName)) return undefined;
      // Nothing from here on waits.
      let probe: PartNode | undefined;
      const wide = (words: string): number => {
        const key = JSON.stringify([face, words]);
        if (!widths.has(key)) { probe ??= make(); Object.assign(probe, face, { textAutoResize: 'WIDTH_AND_HEIGHT', characters: words }); widths.set(key, num(probe.width)); }
        return widths.get(key)!;
      };
      try {
        const whole = wide(sentence), chars = whole > 0 ? Math.floor((room * sentence.length) / whole) : 0;
        if (chars < 1) return undefined;
        let words = sentence;
        while (wide(words) > room && words.includes(' ')) words = words.slice(0, words.lastIndexOf(' '));
        return { chars, words: wide(words) > room ? sentence.slice(0, chars) : words };
      } finally { (probe as unknown as PNode | undefined)?.remove?.(); }
    },
  };
};

/** The text a plan measures, by the name of its property in Figma, and the property of the sizes it's measured in. */
export interface UsageFit { prop: string; name: string; size?: string; /** What the definition says of it, where it is its items' text: said only where it's measured. */ row?: { name: string; text?: string } }
type Values = Readonly<Record<string, string>>;
/** The table of a set's text, a column for each size. None where the set has no such text, or its words don't set the width. `find`: where a text shows, nearest the default. */
export const fitTable = (base: Values, all: readonly Values[], fit: UsageFit, sizes: (v: readonly string[]) => string[], find: (prop: string) => { at: Values; on: readonly string[] } | undefined): UsageTable | undefined => {
  const size = fit.size !== undefined && fit.size in base ? sizes([...new Set(all.map((v) => v[fit.size!]))]) : [];
  const x = find(fit.prop);
  if (!x) return undefined;
  const one: UsageCase = { name: fit.name, where: Object.fromEntries(Object.entries(x.at).filter(([k, v]) => k !== fit.size && v !== base[k])), on: Object.fromEntries(x.on.map((k) => [k, true])), says: fit.prop };
  return { fit: true, cols: size.length > 1 ? [{ prop: fit.size!, values: size }] : [], rows: [{ prop: 'text', values: ['0'], cases: { 0: one } }] };
};
