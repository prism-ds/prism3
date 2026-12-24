/**
 * THE SEVEN DOCS PARTS (#4488, owner decision 2026-12-22): what every Docs sheet is drawn from, so style guides, usage
 * sheets and specs read as one set. The approved drawing is linked on #4488 (comment 7970217852); the sizes here are its.
 *
 *   Header     `_Docs-header`    brand and path, title, one or two sentences, tabs
 *   Section    `_Docs-section`   a section's title and its one line
 *   Stage      `_Docs-stage`     `Surface` = default | inverse: the soft ground examples stand on
 *   Example    `_Docs-example`   `Surface` = default | inverse, as its stage: one example and the caption under it
 *   Row        `_Docs-row`       `Type` = plain | head | fill | text | icon | border: a name and its value, with swatches
 *   Badge      `_Docs-badge`     `Type` = do | dont
 *   Text       `_Docs-text`      a heading and a short text, for the narrow column
 *
 * BUILT ONLY WHEN A DOCS OUTPUT NEEDS THEM (#5826): a run hands `ensureDocsParts` the parts it draws with (`headerPart`,
 * `rowPart`, …), and those the page lacks are built. A part no output imports is not in the plugin's bundle either. Set up
 * file never calls it. A part already there is kept as it is, restyled or not (the `_Doc-block` rule).
 *
 * BOUND TO THE BRAND: every fill and line is a semantic color variable and every text a text style of the file, so a new
 * brand repaints the parts and every sheet made from them. A file without one draws that layer plain, and the miss is
 * named.
 *
 * A ROW IS ONE INSTANCE AT FIXED WIDTHS. Its words are component properties, so one `setProperties` call writes all seven,
 * and its Light and Dark swatches are pinned to their modes HERE, in the component (`pinRows`), so a row writes no mode.
 * What is left per row is its swatches' paints. Nothing in a sheet is a grid that resizes itself.
 *
 * STAGE AND EXAMPLE HOLD OTHER LAYERS, and a layer can't be added to an instance: a sheet detaches its copy of these two.
 *
 * What a shim can't verify, as for every template here, is the rendered result.
 */
import { resolveWeightIntent } from '@prism3/engine/components';
import { autoLayout, isTemplateSet, placeClear, solid, stackVariants } from './file-components';
import type { DNode, DocBlockApi } from './doc-block';
import { fontLoader, tailFinder } from './host-lookups';
import type { TemplatesPage } from './furniture-templates';

export const DOCS_PARTS = { header: '_Docs-header', section: '_Docs-section', stage: '_Docs-stage', example: '_Docs-example', row: '_Docs-row', badge: '_Docs-badge', text: '_Docs-text' } as const;
export type DocsPart = keyof typeof DOCS_PARTS;
export const ROW_TYPES = ['plain', 'head', 'fill', 'text', 'icon', 'border'] as const;
export type RowType = (typeof ROW_TYPES)[number];

/** The drawing's widths: the sheet, its side padding, the narrow column's text, and what is left for sections. */
export const SHEET_W = 2200;
export const SHEET_PAD = 80;
export const COLUMN_W = 400;
export const SECTION_W = SHEET_W - 2 * SHEET_PAD - COLUMN_W - SHEET_PAD;
const NAME_W = 300;
/** A row's two swatch columns share what the name leaves. */
const CELL_W = (SECTION_W - NAME_W) / 2;
/** How many tabs a header holds: the style guides' eight sheets. */
export const TAB_SLOTS = 8;

/** A part's node: `DNode`, and what a component, its layers and an instance of it add. */
export interface PartNode extends DNode {
  readonly children?: readonly PartNode[];
  readonly explicitVariableModes?: Record<string, string>;
  rotation?: unknown;
  x?: unknown;
  y?: unknown;
  minHeight?: unknown;
  primaryAxisAlignItems?: unknown;
  createInstance?(): PartNode;
  findAll?(predicate: (n: PartNode) => boolean): PartNode[];
  addComponentProperty?(name: string, type: string, value: string | boolean): string;
  setExplicitVariableModeForCollection?(collection: unknown, modeId: string): void;
  setBoundVariable?(field: string, variable: unknown): void;
}
export type DocsPartsApi = DocBlockApi;
export interface DocsPartsPage extends TemplatesPage { findAllWithCriteria?(c: { types: ('COMPONENT' | 'COMPONENT_SET')[] }): readonly unknown[] }

/** The roles the parts bind, by name tail. */
const INKS = {
  page: 'color/background/primary', ink: 'color/text/primary', quiet: 'color/text/secondary', line: 'color/border/primary', stage: 'color/foreground/primary',
  inversePage: 'color/inverse/background/primary', inverseQuiet: 'color/inverse/text/secondary', ok: 'color/foreground/success-subtle', okInk: 'color/text/success', bad: 'color/foreground/danger-subtle', badInk: 'color/text/danger',
} as const;
export type DocsInk = keyof typeof INKS;

type Style = { id: string; name: string; fontName?: { family: string; style: string }; fontSize?: number };
/** Each text's style: a group of the file's text styles, the size (a tier name, or the px it sits nearest) and its weight;
 *  then the px a file without the style draws it at, in Inter. */
const FACES = {
  title: ['display', 72, 'bold', 72], brand: ['title', 24, 'bold', 24], heading: ['title', 'md', 'bold', 20], section: ['body', 'md', 'bold', 16],
  lede: ['body', 'lg', 'regular', 18], body: ['body', 'md', 'regular', 16], small: ['body', 'sm', 'regular', 14], note: ['body', 'xs', 'regular', 12], badge: ['label', 'sm', 'bold', 12],
} as const;
type Face = keyof typeof FACES;

/** The file's text style for `face`: in its group, the tier asked for or the size nearest the px, at the heaviest (or the
 *  regular) weight that size has (`resolveWeightIntent`, the rule a panel's heading takes, #5205). */
export const faceStyle = (styles: readonly Style[], face: Face): Style | undefined => {
  const [group, size, weight] = FACES[face];
  const at = styles.flatMap((s) => { const seg = s.name.split('/'), i = seg.length - 3; return i >= 0 && seg[i] === group ? [{ s, tier: seg[i + 1], role: seg[i + 2] }] : []; });
  const off = (x: (typeof at)[number]): number => Math.abs(Number(x.s.fontSize ?? 0) - Number(size));
  const tier = typeof size === 'string' ? size : [...at].sort((a, b) => off(a) - off(b))[0]?.tier;
  const here = at.filter((x) => x.tier === tier);
  try {
    const role = resolveWeightIntent(weight, here.map((x) => x.role) as Parameters<typeof resolveWeightIntent>[1]);
    return here.find((x) => x.role === role)?.s;
  } catch { return here[0]?.s; }
};

export interface DocsPartsResult {
  /** The parts asked for that the page now holds. */
  parts: Partial<Record<DocsPart, PartNode>>;
  /** The ones built this run, by layer name. */
  built: string[];
  /** Text styles, variables and fonts the file lacks, by name. */
  misses: string[];
}

/** What a part is built with: the file's variables and styles, bound, and the few shapes the parts share. */
const kitOf = async (api: DocsPartsApi, page: DocsPartsPage, miss: (m: string) => void) => {
  const vars = api.variables ? await api.variables.getLocalVariablesAsync() : [];
  const variableAt = tailFinder(vars);
  const loadFont = fontLoader(api);
  const styles = ((await api.getLocalTextStylesAsync?.()) ?? []) as readonly Style[];
  const load = async (f: { family: string; style: string }): Promise<boolean> => { try { await loadFont(f); return true; } catch { miss(`${f.family} ${f.style}`); return false; } };
  /** `n`'s fill (or line) bound to a role. A file without it keeps the plain one the layer was made with. */
  const paint = (n: PartNode, ink: DocsInk, as: 'fills' | 'strokes' = 'fills'): PartNode => {
    const v = variableAt(INKS[ink]);
    if (v && api.variables) n[as] = [api.variables.setBoundVariableForPaint(solid('#000000')[0] as never, 'color', v as never)]; else miss(INKS[ink]);
    return n;
  };
  const text = async (name: string, chars: string, face: Face, ink: DocsInk): Promise<PartNode> => {
    const t = api.createText() as PartNode, s = faceStyle(styles, face);
    t.name = name;
    if (s?.fontName && t.setTextStyleIdAsync && await load(s.fontName)) await t.setTextStyleIdAsync(s.id);
    else {
      if (!s) miss(`a ${FACES[face][0]} text style`);
      const font = { family: 'Inter', style: FACES[face][2] === 'bold' ? 'Bold' : 'Regular' };
      if (await load(font)) { t.fontName = font; t.fontSize = FACES[face][3]; }
    }
    try { t.characters = chars; } catch { /* no face loaded: the layer stays empty and the miss is named */ }
    return paint(t, ink);
  };
  /** A layer with no fill of its own, laid out along `dir` where one is given. */
  const frame = (name: string, dir?: 'HORIZONTAL' | 'VERTICAL', o: Omit<Parameters<typeof autoLayout>[1], 'dir'> = {}, kids: readonly PartNode[] = []): PartNode => {
    const f = api.createFrame() as PartNode;
    f.name = name;
    f.fills = [];
    if (dir) autoLayout(f, { dir, ...o });
    for (const k of kids) f.appendChild?.(k);
    return f;
  };
  const component = (name: string, dir: 'HORIZONTAL' | 'VERTICAL', o: Omit<Parameters<typeof autoLayout>[1], 'dir'>, width: number | null, kids: readonly PartNode[]): PartNode => {
    const c = api.createComponent() as PartNode;
    c.name = name;
    c.fills = [];
    autoLayout(c, { dir, ...o });
    if (width !== null) wide(c, width);
    for (const k of kids) c.appendChild?.(k);
    page.appendChild(c);
    return c;
  };
  /** A fixed width, the height hugging: the only sizing a sheet's layers take. A text wraps to it: `resize` fixes a
   *  text's height too, so following its words is turned on after. */
  const wide = (n: PartNode, w: number): PartNode => {
    if (n.type === 'TEXT') { n.resize?.(w, 1); n.textAutoResize = 'HEIGHT'; return n; }
    n.layoutSizingHorizontal = 'FIXED';
    n.resize?.(w, 1);
    n.layoutSizingVertical = 'HUG';
    return n;
  };
  const ruled = (n: PartNode): PartNode => {
    paint(n, 'line', 'strokes');
    n.strokeAlign = 'INSIDE';
    n.strokeTopWeight = 0; n.strokeRightWeight = 0; n.strokeLeftWeight = 0; n.strokeBottomWeight = 1;
    return n;
  };
  const rounded = (n: PartNode): PartNode => {
    const v = variableAt('radius/md');
    n.cornerRadius = 8;
    if (v) for (const k of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) try { n.setBoundVariable?.(k, v); } catch { /* the plain 8 stays */ }
    return n;
  };
  /** The words of `root`'s layers as its properties: one property per layer name, on every variant that has the layer. */
  const words = (root: PartNode, variants: readonly PartNode[], names: readonly string[], toggles: readonly string[] = []): void => {
    for (const [type, list] of [['TEXT', names], ['BOOLEAN', toggles]] as const) for (const name of list) {
      const layers = variants.flatMap((v) => v.findAll?.((n) => n.name === name) ?? []);
      const id = layers.length ? root.addComponentProperty?.(name, type, type === 'TEXT' ? String(layers[0].characters ?? '') : true) : undefined;
      if (id) for (const n of layers) n.componentPropertyReferences = type === 'TEXT' ? { characters: id } : { visible: id };
    }
  };
  const set = (part: DocsPart, variants: readonly PartNode[]): PartNode => {
    const s = api.combineAsVariants(variants, page) as PartNode;
    s.name = DOCS_PARTS[part];
    stackVariants(s, variants);
    return s;
  };
  return { paint, text, frame, component, wide, ruled, rounded, words, set };
};
type Kit = Awaited<ReturnType<typeof kitOf>>;
/** One of the seven: its name, and how it is built where the page lacks it. */
export interface PartDef { readonly part: DocsPart; build(k: Kit): Promise<PartNode> }

export const headerPart: PartDef = { part: 'header', build: async ({ paint, text, frame, component, wide, ruled, words }) => {
  const path = frame('Path bar', 'HORIZONTAL', { counterAlign: 'CENTER', padding: { t: 30, r: SHEET_PAD, b: 30, l: SHEET_PAD } }, [
    frame('Path row', 'HORIZONTAL', { itemSpacing: 4 }, [await text('Path', 'Brand / Style guides /', 'small', 'quiet'), await text('Here', 'Title', 'small', 'ink')]),
    await text('Brand', 'Brand', 'brand', 'ink'),
  ]);
  path.primaryAxisAlignItems = 'SPACE_BETWEEN';
  const tabs: PartNode[] = [];
  for (let i = 1; i <= TAB_SLOTS; i++) {
    const dot = frame('Dot');
    dot.resize?.(8, 8);
    dot.cornerRadius = 4;
    paint(dot, 'ink');
    dot.visible = false;
    tabs.push(frame(`Tab ${i}`, 'HORIZONTAL', { itemSpacing: 10, counterAlign: 'CENTER' }, [dot, await text(`Tab ${i} name`, 'Tab', 'lede', 'quiet')]));
  }
  const head = frame('Head', 'VERTICAL', { itemSpacing: 40, padding: { t: SHEET_PAD, r: SHEET_PAD, b: 28, l: SHEET_PAD } }, [
    wide(await text('Title', 'Title', 'title', 'ink'), SHEET_W - 2 * SHEET_PAD),
    wide(await text('Description', 'One or two sentences on what this sheet shows.', 'lede', 'quiet'), 880),
    frame('Tabs', 'HORIZONTAL', { itemSpacing: 72 }, tabs),
  ]);
  const c = component(DOCS_PARTS.header, 'VERTICAL', {}, SHEET_W, [ruled(path), ruled(head)]);
  for (const k of [path, head]) wide(k, SHEET_W);
  words(c, [c], ['Path', 'Here', 'Brand', 'Title', 'Description', ...tabs.map((_, i) => `Tab ${i + 1} name`)]);
  return c;
} };
const titled = (part: 'section' | 'text', faces: readonly [Face, Face], gap: number, width: number, bottom: number): PartDef => ({ part, build: async ({ text, component, wide, words }) => {
  const kids = [await text('Title', part === 'section' ? 'Section title' : 'Heading', faces[0], 'ink'), await text('Description', part === 'section' ? 'One line on what this section shows.' : 'A short text.', faces[1], 'quiet')];
  const c = component(DOCS_PARTS[part], 'VERTICAL', { itemSpacing: gap, padding: { t: 0, r: 0, b: bottom, l: 0 } }, width, kids.map((k) => wide(k, width)));
  words(c, [c], ['Title', 'Description']);
  return c;
} });
export const stagePart: PartDef = { part: 'stage', build: async ({ paint, component, rounded, set }) => set('stage', (['default', 'inverse'] as const).map((surface) => {
  const c = component(`Surface=${surface}`, 'HORIZONTAL', { itemSpacing: 48, counterAlign: 'MAX', padding: { t: 56, r: 40, b: 56, l: 40 } }, SECTION_W, []);
  c.primaryAxisAlignItems = 'CENTER';
  paint(c, surface === 'default' ? 'stage' : 'inversePage');
  c.minHeight = 160;
  return rounded(c);
})) };
export const examplePart: PartDef = { part: 'example', build: async ({ text, component, words, set }) => {
  const variants: PartNode[] = [];
  for (const [surface, ink] of [['default', 'quiet'], ['inverse', 'inverseQuiet']] as const) variants.push(component(`Surface=${surface}`, 'VERTICAL', { itemSpacing: 12 }, null, [await text('Caption', 'Caption', 'note', ink)]));
  const s = set('example', variants);
  words(s, variants, ['Caption']);
  return s;
} };
export const badgePart: PartDef = { part: 'badge', build: async ({ paint, text, component, set }) => {
  const variants: PartNode[] = [];
  for (const [type, label, fill, ink] of [['do', 'Do', 'ok', 'okInk'], ['dont', 'Don’t', 'bad', 'badInk']] as const) {
    const c = component(`Type=${type}`, 'HORIZONTAL', { padding: { t: 5, r: 10, b: 5, l: 10 } }, null, [await text('Label', label, 'badge', ink)]);
    paint(c, fill);
    c.cornerRadius = 20;
    variants.push(c);
  }
  return set('badge', variants);
} };
/** A swatch: a page-colored ground, outlined, with the mark the row's color paints. */
const swatch = async ({ paint, text, frame }: Kit, type: RowType): Promise<PartNode> => {
  const ground = frame('Swatch');
  ground.resize?.(48, 40);
  ground.cornerRadius = 4;
  ground.clipsContent = true;
  paint(ground, 'page');
  paint(ground, 'line', 'strokes');
  ground.strokeWeight = 1;
  ground.strokeAlign = 'INSIDE';
  if (type === 'text') {
    autoLayout(ground, { dir: 'HORIZONTAL', counterAlign: 'CENTER' });
    ground.primaryAxisAlignItems = 'CENTER';
    ground.appendChild?.(await text('Mark', 'Aa', 'section', 'ink'));
    ground.layoutSizingHorizontal = 'FIXED';
    ground.layoutSizingVertical = 'FIXED';
    ground.resize?.(48, 40);
    return ground;
  }
  const mark = frame('Mark');
  const [w, h] = type === 'fill' ? [48, 40] : type === 'icon' ? [14, 14] : [26, 22];
  mark.resize?.(w, h);
  if (type === 'border') { paint(mark, 'ink', 'strokes'); mark.strokeWeight = 2; mark.strokeAlign = 'INSIDE'; mark.cornerRadius = 4; } else paint(mark, 'ink');
  ground.appendChild?.(mark);
  // A turned square is placed by its left point, as the style guide's diamond is (`style-guide-cells.ts`).
  if (type === 'icon') { mark.rotation = 45; mark.x = 24 - (14 * Math.SQRT2) / 2; mark.y = 20; } else { mark.x = (48 - w) / 2; mark.y = (40 - h) / 2; }
  return ground;
};
export const rowPart: PartDef = { part: 'row', build: async (k) => {
  const { text, frame, component, wide, ruled, words, set } = k;
  const variants: PartNode[] = [];
  for (const type of ROW_TYPES) {
    const head = type === 'head', kids = [wide(await text('Name', head ? '' : 'name', head ? 'note' : 'body', head ? 'quiet' : 'ink'), NAME_W - 20)];
    if (type === 'plain') kids.push(wide(await text('Value 1', 'Value', 'small', 'quiet'), SECTION_W - NAME_W));
    else for (const i of [1, 2]) {
      const words = head ? [await text(`Value ${i}`, 'Mode', 'note', 'quiet')] : [
        await swatch(k, type),
        frame('Words', 'VERTICAL', {}, [
          frame('Line', 'HORIZONTAL', { itemSpacing: 4 }, [await text(`Value ${i}`, '#000000', 'small', 'ink'), await text(`From ${i}`, 'step', 'small', 'quiet')]),
          await text(`Note ${i}`, 'Contrast', 'note', 'quiet'),
        ]),
      ];
      kids.push(wide(frame(i === 1 ? 'First' : 'Second', 'HORIZONTAL', { itemSpacing: 14, counterAlign: 'CENTER' }, words), CELL_W));
    }
    const c = component(`Type=${type}`, 'HORIZONTAL', { counterAlign: 'CENTER', padding: head ? { t: 11, r: 0, b: 11, l: 0 } : { t: 12, r: 0, b: 12, l: 0 } }, SECTION_W, kids);
    // The name's column is 300: its text is 20 short of it, and the gap after it is the row's one gap that is not 0.
    const gap = frame('Gap');
    gap.resize?.(20, 1);
    c.insertChild?.(1, gap);
    c.minHeight = head ? 40 : 58;
    variants.push(ruled(c));
  }
  const s = set('row', variants);
  words(s, variants, ['Name', 'Value 1', 'From 1', 'Note 1', 'Value 2', 'From 2', 'Note 2'], ['Second']);
  return s;
} };
export const sectionPart = titled('section', ['section', 'body'], 4, SECTION_W, 24);
export const textPart = titled('text', ['heading', 'body'], 14, COLUMN_W, 0);

/** Find the parts `want` names on `page`, and build the ones it lacks. Never throws for a missing style, variable or font. */
export const ensureDocsParts = async (api: DocsPartsApi, page: DocsPartsPage, want: readonly PartDef[]): Promise<DocsPartsResult> => {
  const out: DocsPartsResult = { parts: {}, built: [], misses: [] };
  const there = (page.findAllWithCriteria?.({ types: ['COMPONENT', 'COMPONENT_SET'] }) ?? page.children ?? []) as readonly PartNode[];
  for (const { part } of want) { const hit = there.find((n) => isTemplateSet(n.name, DOCS_PARTS[part])); if (hit) out.parts[part] = hit; }
  const missing = want.filter((d) => !out.parts[d.part]);
  if (!missing.length) return out;
  const kit = await kitOf(api, page, (m) => { if (!out.misses.includes(m)) out.misses.push(m); });
  const fresh: PartNode[] = [];
  for (const d of missing) { const n = await d.build(kit); out.parts[d.part] = n; fresh.push(n); out.built.push(DOCS_PARTS[d.part]); }
  placeClear(page, fresh);
  return out;
};

/**
 * PIN THE ROW'S SWATCHES TO THEIR MODES, in the component: the first column's to `pins[0]`, the second's to `pins[1]`, for
 * each collection a sheet draws. An instance takes them, so no row writes a mode. Read first, so a file whose modes are the
 * same is left as it is, and one whose modes were made again is corrected.
 */
export const pinRows = (rows: PartNode, pins: readonly { readonly collection: { readonly id: string }; readonly modes: readonly string[] }[]): void => {
  for (const [i, name] of ['First', 'Second'].entries()) for (const cell of rows.findAll?.((n) => n.name === name) ?? [])
    for (const sw of (cell.children ?? []).filter((n) => n.name === 'Swatch')) for (const p of pins) {
      const mode = p.modes[i];
      if (mode && sw.explicitVariableModes?.[p.collection.id] !== mode) sw.setExplicitVariableModeForCollection?.(p.collection, mode);
    }
};
