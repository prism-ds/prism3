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
 * HOW WIDE. A component that follows its words is measured at 320, the width fields are built at, or at the widest it gets: a Tooltip's text stops
 * it at 240. One with a width of its own is measured at that: a dialog squeezed to 320 isn't how anybody sees one.
 *
 * WHERE A TEXT IS SHOWN: on the variant nearest the default that has it, a field's value on its filled one, and with the part it's in switched
 * on where that is off by default.
 */
import type { PNode } from './doc-panel';
import type { PartNode } from './docs-parts';
import type { UsageCase, UsageTable } from './usage-plan';

/** How wide a component that follows its words is measured. */
export const FIT_WIDTH = 320;
/** DRAFT wording. What is typed in each text. Its Arabic is with the other samples (`rtl-samples.ts`). */
export const FIT_SENTENCE = 'Sample text that shows how many characters fit on one line';

type Layer = PartNode & { layoutPositioning?: string; layoutWrap?: string; minWidth?: number | null; maxWidth?: number | null; strokesIncludedInLayout?: boolean; componentPropertyReferences?: { visible?: string; characters?: string } | null; letterSpacing?: unknown; textCase?: unknown };
const bare = (k: string | undefined): string => (k ?? '').replace(/#[^#]*$/, '');
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export interface FitText { t: PNode; /** The parts to switch on for it to show. */ on: string[] }
/** The text that `prop` fills in `of`, a variant or a copy of one. None where it isn't there, or is hidden and nothing switches it on. */
export const textFor = (of: PNode, prop: string): FitText | undefined => {
  for (const t of ((of as unknown as Layer).findAll?.((n) => n.type === 'TEXT' && bare((n as Layer).componentPropertyReferences?.characters) === prop) ?? []) as unknown as Layer[]) {
    const on: string[] = [];
    let shows = true;
    for (let n: Layer | null | undefined = t; n && String(n.id) !== String(of.id); n = n.parent as Layer | null) {
      // A component inside it has texts of its own, and one can go by the same name.
      if (n.type === 'INSTANCE') shows = false;
      if (n.visible === false) { const by = bare(n.componentPropertyReferences?.visible); if (by) on.push(by); else shows = false; }
    }
    if (shows) return { t: t as unknown as PNode, on };
  }
  return undefined;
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
      const shares = (c: Layer): boolean => c.layoutSizingHorizontal === 'FILL';
      room -= beside.length * num(at.itemSpacing) + beside.reduce((s, c) => s + (!shares(c) ? num(c.width) : shares(next) ? 0 : num(c.minWidth)), 0);
      if (shares(next)) room /= 1 + beside.filter(shares).length;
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
/** How wide `of` is measured for a text. */
export const fitWidth = (of: PNode, prop: string): number => { const x = textFor(of, prop); return x ? roomFor(of, x).wide : FIT_WIDTH; };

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

/** The texts a plan measures, each by the name of its property in Figma, and the property of the sizes they're measured in. */
export interface UsageFit { texts: readonly { prop: string; name: string }[]; size?: string }
type Values = Readonly<Record<string, string>>;
/** The table of a set's texts, a row for each it has and a column for each size. `find`: where a text shows, nearest the default. */
export const fitTable = (base: Values, all: readonly Values[], fit: UsageFit, sizes: (v: readonly string[]) => string[], find: (prop: string) => { at: Values; on: readonly string[] } | undefined): UsageTable | undefined => {
  const size = fit.size !== undefined && fit.size in base ? sizes([...new Set(all.map((v) => v[fit.size!]))]) : [];
  const cases = fit.texts.flatMap(({ prop, name }): UsageCase[] => {
    const x = find(prop);
    return x ? [{ name, where: Object.fromEntries(Object.entries(x.at).filter(([k, v]) => k !== fit.size && v !== base[k])), on: Object.fromEntries(x.on.map((k) => [k, true])), says: prop }] : [];
  });
  return cases.length ? { fit: true, cols: size.length > 1 ? [{ prop: fit.size!, values: size }] : [], rows: [{ prop: 'text', values: cases.map((_, i) => String(i)), cases: Object.fromEntries(cases.map((c, i) => [String(i), c])) }] } : undefined;
};
