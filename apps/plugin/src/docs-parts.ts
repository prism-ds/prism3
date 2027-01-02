/**
 * THE DOCS PARTS (#4488, owner decision 2026-12-22): what every Docs sheet is drawn from, so style guides, usage
 * sheets and specs read as one set. The approved drawing is linked on #4488 (comment 7970217852); the sizes here are its.
 *
 *   Header     `_Docs-header`    brand and path, title, one or two sentences, tabs
 *   Section    `_Docs-section`   a section's title and its one line
 *   Stage      `_Docs-stage`     `Surface` = default | inverse: the soft ground examples stand on
 *   Example    `_Docs-example`   `Surface` = default | inverse, as its stage: one example and the caption under it
 *   Row        `_Docs-row`       `Type` = plain | head | fill | text | icon | border: a name and its value, with swatches
 *   Specimen   `_Docs-specimen` `Type` = style | bar | scripts | scripts-head: a name, a sample or a bar, and its value
 *   Strip      `_Docs-strip`    a palette's steps in one line, each a swatch over its name
 *   Modes      `_Docs-modes`    `Type` = row | brands | head: a role's name and a wide swatch for each mode, its value on it
 *   Badge      `_Docs-badge`     `Type` = do | dont
 *   Text       `_Docs-text`      a heading and a short text, for the notes under a header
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
import { styleFor, type TypeStyle } from './brand-type';
import { autoLayout, isTemplateSet, placeClear, solid, stackVariants } from './file-components';
import { LISTED_TRIES, LISTED_WAIT_MS, type DNode, type DocBlockApi } from './doc-block';
import { boundable, fontLoader, tailFinder } from './host-lookups';
import type { TemplatesPage } from './furniture-templates';

export const DOCS_PARTS = { header: '_Docs-header', section: '_Docs-section', stage: '_Docs-stage', example: '_Docs-example', row: '_Docs-row', specimen: '_Docs-specimen', strip: '_Docs-strip', modes: '_Docs-modes', badge: '_Docs-badge', text: '_Docs-text' } as const;
export type DocsPart = keyof typeof DOCS_PARTS;
export const ROW_TYPES = ['plain', 'head', 'fill', 'text', 'icon', 'border'] as const;
export type RowType = (typeof ROW_TYPES)[number];
/** The rows that show a sample in place of swatches: one text style, a bar as wide as a size, and a style in two scripts
 *  under a head of its own. A set apart from `_Docs-row`, so a file that has that one gets these without its being redrawn. */
export const SPECIMEN_TYPES = ['style', 'bar', 'scripts', 'scripts-head'] as const;
export type SpecimenType = (typeof SPECIMEN_TYPES)[number];
/** What a text style is shown on, in Latin and in Arabic. DRAFT; a reader of Arabic should check the second. */
export const SAMPLE = 'Harbor lights';
export const SAMPLE_ARABIC = 'أضواء الميناء';

/** The drawing's widths: the sheet, its side padding, what is left for sections, and each of the two notes over them. */
export const SHEET_W = 1720;
export const SHEET_PAD = 80;
export const SECTION_W = SHEET_W - 2 * SHEET_PAD;
export const NOTE_W = (SECTION_W - SHEET_PAD) / 2;
const NAME_W = 300;
/** A row's two swatch columns share what the name leaves. */
const CELL_W = (SECTION_W - NAME_W) / 2;
/** How many swatches a strip holds; a longer palette takes another. */
export const STRIP_SLOTS = 24;
/** How many modes a Modes row holds (#4488, Q4488.4 A), and what they share: past ten, the rest are rows of their own below. */
export const MODE_SLOTS = 10;
export const MODES_W = 1200;
/** The space before a brand's first swatch. */
const BRAND_GAP = 8;
export const MODES_TYPES = ['row', 'brands', 'head'] as const;
export type ModesType = (typeof MODES_TYPES)[number];
/** How many tabs a header holds: more than the style guides have sheets on one page. */
export const TAB_SLOTS = 10;

/** A part's node: `DNode`, and what a component, its layers and an instance of it add. */
export interface PartNode extends DNode {
  readonly children?: readonly PartNode[];
  readonly parent?: PartNode | null;
  readonly explicitVariableModes?: Record<string, string>;
  readonly width?: number;
  readonly height?: number;
  rotation?: unknown;
  x?: unknown;
  y?: unknown;
  minHeight?: unknown;
  maxWidth?: unknown;
  layoutWrap?: unknown;
  counterAxisSpacing?: unknown;
  textAlignHorizontal?: unknown;
  primaryAxisAlignItems?: unknown;
  createInstance?(): PartNode;
  findAll?(predicate: (n: PartNode) => boolean): PartNode[];
  addComponentProperty?(name: string, type: string, value: string | boolean): string;
  setExplicitVariableModeForCollection?(collection: unknown, modeId: string): void;
  getSharedPluginData?(namespace: string, key: string): string;
  setSharedPluginData?(namespace: string, key: string, value: string): void;
  setBoundVariable?(field: string, variable: unknown): void;
}
export type DocsPartsApi = DocBlockApi;
export interface DocsPartsPage extends TemplatesPage { findAllWithCriteria?(c: { types: ('COMPONENT' | 'COMPONENT_SET')[] }): readonly unknown[] }

/** The roles the parts bind, by name tail. */
const INKS = {
  page: 'color/background/primary', ink: 'color/text/primary', quiet: 'color/text/secondary', line: 'color/border/primary', stage: 'color/foreground/primary', tint: 'color/foreground/brand-subtle', squares: 'color/field/border/rest', brand: 'color/foreground/brand',
  inversePage: 'color/inverse/background/primary', inverseQuiet: 'color/inverse/text/secondary', black: 'palette/black', white: 'palette/white', ok: 'color/foreground/success-subtle', okInk: 'color/text/success', bad: 'color/foreground/danger-subtle', badInk: 'color/text/danger',
} as const;
export type DocsInk = keyof typeof INKS;

/** Each text's style: a group of the file's text styles, the size (a tier name, or the px it sits nearest) and its weight;
 *  then the px a file without the style draws it at, in Inter. */
const FACES = {
  title: ['display', 72, 'bold', 72], brand: ['title', 24, 'bold', 24], heading: ['title', 'md', 'bold', 20], section: ['body', 'md', 'bold', 16],
  lede: ['body', 'lg', 'regular', 18], body: ['body', 'md', 'regular', 16], small: ['body', 'sm', 'regular', 14], note: ['body', 'xs', 'regular', 12], badge: ['label', 'sm', 'bold', 12],
} as const;
type Face = keyof typeof FACES;

/** The file's text style for `face`. */
export const faceStyle = (styles: readonly TypeStyle[], face: Face): TypeStyle | undefined => {
  const [group, size, weight] = FACES[face];
  return styleFor(styles, group, size, weight);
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
export const kitOf = async (api: DocsPartsApi, page: DocsPartsPage, miss: (m: string) => void) => {
  const vars = api.variables ? await api.variables.getLocalVariablesAsync() : [];
  const variableAt = tailFinder(boundable(vars));
  const loadFont = fontLoader(api);
  const styles = ((await api.getLocalTextStylesAsync?.()) ?? []) as readonly TypeStyle[];
  const load = async (f: { family: string; style: string }): Promise<boolean> => { try { await loadFont(f); return true; } catch { miss(`${f.family} ${f.style}`); return false; } };
  /** `n`'s fill (or line) bound to a role. A file without it keeps the plain one the layer was made with. */
  const paint = (n: PartNode, ink: DocsInk, as: 'fills' | 'strokes' = 'fills'): PartNode => {
    const v = variableAt(INKS[ink]);
    if (v && api.variables) n[as] = [api.variables.setBoundVariableForPaint(solid('#000000')[0] as never, 'color', v as never)]; else miss(INKS[ink]);
    return n;
  };
  /** A number of `n`'s held to the file's variable. A file without it keeps the plain one. */
  const bind = (n: PartNode, field: string, tail: string): void => { const v = variableAt(tail); if (v) try { n.setBoundVariable?.(field, v); } catch { /* the plain one stays */ } };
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
  /** Each property the parts gained, with a component whose instances should list it. */
  const owned: [PartNode, string][] = [];
  const words = (root: PartNode, variants: readonly PartNode[], names: readonly string[], toggles: readonly string[] = []): void => {
    for (const [type, list] of [['TEXT', names], ['BOOLEAN', toggles]] as const) for (const name of list) {
      const layers = variants.flatMap((v) => v.findAll?.((n) => n.name === name) ?? []);
      const id = layers.length ? root.addComponentProperty?.(name, type, type === 'TEXT' ? String(layers[0].characters ?? '') : true) : undefined;
      if (id) owned.push([variants[0], id]);
      if (id) for (const n of layers) n.componentPropertyReferences = type === 'TEXT' ? { characters: id } : { visible: id };
    }
  };
  const set = (part: DocsPart, variants: readonly PartNode[]): PartNode => {
    const s = api.combineAsVariants(variants, page) as PartNode;
    s.name = DOCS_PARTS[part];
    stackVariants(s, variants);
    return s;
  };
  return { paint, bind, text, frame, component, wide, ruled, rounded, words, set, owned };
};
export type Kit = Awaited<ReturnType<typeof kitOf>>;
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
  c.layoutWrap = 'WRAP';
  c.counterAxisSpacing = 48;
  c.clipsContent = false;
  return rounded(c);
})) };
export const examplePart: PartDef = { part: 'example', build: async ({ text, component, words, set }) => {
  const variants: PartNode[] = [];
  for (const [surface, ink] of [['default', 'quiet'], ['inverse', 'inverseQuiet']] as const) variants.push(component(`Surface=${surface}`, 'VERTICAL', { itemSpacing: 12 }, null, [await text('Caption', 'Caption', 'note', ink)]));
  for (const v of variants) v.clipsContent = false;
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
/** A sample is named `Mark`, as a swatch's mark is: the sheet puts the style, or the size, on it. */
export const specimenPart: PartDef = { part: 'specimen', build: async ({ paint, text, frame, component, wide, ruled, words, set }) => {
  const sample = (chars: string): Promise<PartNode> => text('Mark', chars, 'lede', 'ink');
  /** A bar's half: a frame that hugs its own padding, the one width a plugin can set inside an instance (`sizeByPadding`). */
  const half = (): PartNode => {
    const f = frame('Mark');
    f.resize?.(0.01, 20);
    autoLayout(f, { dir: 'HORIZONTAL', padding: 0 });
    f.counterAxisSizingMode = 'FIXED';
    return paint(f, 'brand');
  };
  const column = (name: string, w: number, kids: readonly PartNode[]): PartNode => wide(frame(name, 'VERTICAL', { itemSpacing: 4, padding: { t: 8, r: 0, b: 8, l: 0 } }, kids), w);
  const variants: PartNode[] = [];
  for (const type of SPECIMEN_TYPES) {
    const two = type === 'scripts' || type === 'scripts-head', head = type === 'scripts-head', nameW = two ? 160 : NAME_W;
    const kids: PartNode[] = [wide(await text('Name', head ? '' : 'name', head ? 'note' : 'body', head ? 'quiet' : 'ink'), nameW - 20)];
    if (type === 'style') kids.push(column('Shown', 1010, [await sample(SAMPLE)]), column('Words', 250, [await text('Value 1', '16px / 150%', 'small', 'ink'), await text('From 1', 'Font Style', 'note', 'quiet')]));
    else if (type === 'bar') kids.push(wide(frame('Shown', 'HORIZONTAL', {}, [half(), half()]), 1060), wide(frame('Line', 'HORIZONTAL', { itemSpacing: 12 }, [await text('Value 1', '16px', 'small', 'ink'), await text('From 1', '1rem', 'small', 'quiet')]), 200));
    else {
      const right = column('Arabic', 640, [...(head ? [] : [await sample(SAMPLE_ARABIC)]), await text('Value 2', head ? 'Arabic' : '16px / 24px', 'note', 'quiet')]);
      right.counterAxisAlignItems = 'MAX';
      kids.push(column('Latin', 760, [...(head ? [] : [await sample(SAMPLE)]), await text('Value 1', head ? 'Latin' : '16px / 24px', 'note', 'quiet')]), right);
    }
    const c = component(`Type=${type}`, 'HORIZONTAL', { counterAlign: 'CENTER', padding: { t: 4, r: 0, b: 4, l: 0 } }, SECTION_W, kids);
    const gap = frame('Gap');
    gap.resize?.(20, 1);
    c.insertChild?.(1, gap);
    c.minHeight = head ? 40 : 58;
    variants.push(ruled(c));
  }
  const s = set('specimen', variants);
  words(s, variants, ['Name', 'Value 1', 'From 1', 'Value 2']);
  return s;
} };
/** A palette's line: `Mark` and `Step 1` in each cell, and `Show 1` to leave the cells past the last step out. */
export const stripPart: PartDef = { part: 'strip', build: async ({ paint, text, frame, component, words }) => {
  const cells: PartNode[] = [];
  for (let i = 1; i <= STRIP_SLOTS; i++) {
    const mark = frame('Mark', 'HORIZONTAL');
    mark.resize?.(60, 56);
    mark.cornerRadius = 4;
    paint(mark, 'ink');
    paint(mark, 'line', 'strokes');
    mark.strokeWeight = 1;
    mark.strokeAlign = 'INSIDE';
    cells.push(frame(`Show ${i}`, 'VERTICAL', { itemSpacing: 4 }, [mark, await text(`Step ${i}`, '100', 'note', 'quiet')]));
  }
  const c = component(DOCS_PARTS.strip, 'HORIZONTAL', { itemSpacing: 4, padding: { t: 0, r: 0, b: 16, l: 0 } }, SECTION_W, cells);
  // The cells share the line, up to a width a palette of three doesn't pass, and each swatch fills its own.
  for (const cell of cells) {
    cell.layoutSizingHorizontal = 'FILL';
    cell.maxWidth = 120;
    const mark = cell.children![0];
    mark.layoutSizingHorizontal = 'FILL';
    mark.layoutSizingVertical = 'FIXED';
  }
  words(c, [c], cells.map((_, i) => `Step ${i + 1}`), cells.map((n) => String(n.name)));
  return c;
} };
/**
 * A role in every mode: its name, and a swatch as wide as the modes leave room for, with the value on it. Each value is there
 * twice, in black and in white, and a row shows the one that reads on its swatch. `pinModes` says what each place stands for.
 */
export const modesPart: PartDef = { part: 'modes', build: async ({ paint, text, frame, component, wide, ruled, words, set, owned }) => {
  const variants: PartNode[] = [], width = MODES_W / MODE_SLOTS;
  for (const type of MODES_TYPES) {
    const row = type === 'row', kids = [wide(await text('Name', row ? 'name' : '', row ? 'body' : 'note', row ? 'ink' : 'quiet'), SECTION_W - MODES_W - 20)];
    const gap = frame('Gap');
    gap.resize?.(20, 1);
    kids.push(gap);
    for (let i = 1; i <= MODE_SLOTS; i++) {
      if (!row) { kids.push(wide(frame(`Column ${i}`, 'HORIZONTAL', {}, [await text(`Value ${i}`, type === 'brands' ? '' : 'Mode', type === 'brands' ? 'section' : 'note', type === 'brands' ? 'ink' : 'quiet')]), width)); continue; }
      const [black, white] = [await text(`Value ${i}`, '#000000', 'note', 'black'), await text(`Value ${i}`, '#000000', 'note', 'white')];
      const mark = paint(frame('Mark', 'VERTICAL', { padding: { t: 0, r: 4, b: 6, l: 10 } }, [black, white]), 'page');
      mark.primaryAxisAlignItems = 'MAX';
      const cell = wide(frame(`Column ${i}`, 'HORIZONTAL', {}, [mark]), width);
      mark.layoutSizingHorizontal = 'FILL';
      mark.resize?.(width, 57);
      mark.layoutSizingHorizontal = 'FILL';
      mark.layoutSizingVertical = 'FIXED';
      kids.push(cell);
    }
    variants.push(ruled(component(`Type=${type}`, 'HORIZONTAL', { counterAlign: row ? 'CENTER' : 'MAX', padding: row ? 0 : { t: 8, r: 0, b: 8, l: 0 } }, SECTION_W, kids)));
  }
  const s = set('modes', variants), slots = Array.from({ length: MODE_SLOTS }, (_, i) => i + 1);
  words(s, variants, ['Name', ...slots.map((i) => `Value ${i}`)], slots.map((i) => `Column ${i}`));
  for (const i of slots) {
    const both = variants[0].findAll?.((n) => n.name === `Value ${i}`) ?? [];
    for (const [at, ink] of (['Black', 'White'] as const).entries()) {
      const id = s.addComponentProperty?.(`${ink} ${i}`, 'BOOLEAN', at === 0);
      if (!id) continue;
      owned.push([variants[0], id]);
      both[at].componentPropertyReferences = { ...(both[at].componentPropertyReferences as object | undefined), visible: id };
      both[at].visible = at === 0;
    }
  }
  return s;
} };
export const sectionPart = titled('section', ['section', 'body'], 4, SECTION_W, 24);
export const textPart = titled('text', ['heading', 'body'], 14, NOTE_W, 0);

/** Whether a new instance of each part just built lists every property the part gained. Each probe is removed at once. */
const listed = (owned: Kit['owned']): boolean => [...new Set(owned.map(([c]) => c))].every((c) => {
  const probe = c.createInstance?.() as (PartNode & { componentProperties?: object; remove?(): void }) | undefined;
  if (!probe) return true;
  try { const has = Object.keys(probe.componentProperties ?? {}); return owned.every(([of, id]) => of !== c || has.includes(id)); } finally { probe.remove?.(); }
});

const SETTINGS_KEY = 'partSettings';
/**
 * WHAT PRISM3 SETS ON A PART A FILE ALREADY HAS, AND NOTHING A PERSON SET (#7109). The pins, widths and spacing below are asked for at every draw, since they follow the file's modes, and somebody can
 * restyle a part. So the part keeps what Prism3 last set, by layer and setting, and one that holds anything else since is theirs and stays.
 *
 * ONCE THEIRS, IT STAYS THEIRS: a setting that was kept is recorded as a person's, so the file's own value passing through it, or Prism3's last one going, doesn't take it back. Until they set it back to
 * what Prism3 would. `gone`: whether a value is no more, as a mode that was deleted. A setting whose value is gone is nobody's, theirs or Prism3's, and is set again.
 *
 * A part with no record of a setting, from before this, takes Prism3's once, as it did at every draw.
 */
type Settings = { put(n: PartNode, field: string, now: unknown, to: unknown, write: () => void, gone?: (was: string) => boolean): void; done(): void };
const settingsOn = (part: PartNode): Settings => {
  /** By layer and setting: what Prism3 last set, or `[value]`, a person's. */
  let was: Record<string, string | [string]> = {}, moved = false;
  try { was = JSON.parse(part.getSharedPluginData?.('prism3', SETTINGS_KEY) || '{}') as typeof was; } catch { /* read as none */ }
  return {
    put: (n, field, now, to, write, gone = () => false) => {
      const k = `${String(n.id)} ${field}`, had = was[k], is = String(now), theirs = Array.isArray(had), last = theirs ? had[0] : had as string | undefined;
      if (last !== undefined && !gone(last) && (is !== last ? !theirs || is !== String(to) : theirs)) {
        if (!theirs || is !== last) { was[k] = [is]; moved = true; }
        return;
      }
      if (is !== String(to)) write();
      if (had !== String(to)) { was[k] = String(to); moved = true; }
    },
    done: () => { if (moved) try { part.setSharedPluginData?.('prism3', SETTINGS_KEY, JSON.stringify(was)); } catch { /* asked again at the next draw */ } },
  };
};
/** `draw` over a part's settings, and the record left whatever stops it: what was written is Prism3's (#7109). */
const withSettings = (part: PartNode, draw: (kept: Settings) => void): void => { const kept = settingsOn(part); try { draw(kept); } finally { kept.done(); } };
/** Whether a collection no longer has a mode. One that can't say has it. */
const modeGone = (collection: unknown) => (id: string): boolean => { const m = (collection as { modes?: readonly { modeId: string }[] } | undefined)?.modes; return !!m && !m.some((x) => x.modeId === id); };

/**
 * LET A PART FOLLOW THE WIDTH IT IS PUT AT (#3928), in the component, as `pinRows` pins swatches: a layer in an instance
 * takes no width of its own. Each layer as wide as the room it has fills it from then on, so a part a file already has, made
 * for a wider sheet and maybe restyled, fits this one, and an instance at the part's own width looks the same. Tabs past the
 * edge go on a second line. Its fonts are loaded first.
 */
export const followWidth = (part: PartNode): void => withSettings(part, (kept) => follow(part, kept));
const follow = (part: PartNode, kept: Settings): void => {
  if (part.layoutMode !== 'VERTICAL') return;
  const room = Number(part.width) - Number(part.paddingLeft ?? 0) - Number(part.paddingRight ?? 0);
  for (const k of part.children ?? []) {
    if (k.name === 'Tabs' && k.layoutMode === 'HORIZONTAL') {
      const wraps = k.layoutWrap === 'WRAP';
      kept.put(k, 'wrap', k.layoutWrap, 'WRAP', () => { k.layoutWrap = 'WRAP'; k.counterAxisSpacing = 16; k.layoutSizingHorizontal = 'FILL'; });
      if (!wraps) continue;
    }
    follow(k, kept);
    if (k.layoutSizingHorizontal === 'FILL' || Math.abs(Number(k.width) - room) < 0.5) kept.put(k, 'fill', k.layoutSizingHorizontal, 'FILL', () => { k.layoutSizingHorizontal = 'FILL'; });
  }
};

/** Find the parts `want` names on `page`, and build the ones it lacks. Never throws for a missing style, variable or font.
 *  A new part is ready only once its instances list its properties, which Figma does from its next turn (#4900, JOB 128):
 *  until then a row drawn from it keeps the part's own words. So the thread is handed back (`wait`) between probes, at most
 *  `LISTED_TRIES` times; past that the sheets are drawn regardless, and each row names what it lacks. */
export const ensureDocsParts = async (api: DocsPartsApi, page: DocsPartsPage, want: readonly PartDef[], wait: (ms: number) => Promise<unknown> = (ms) => new Promise((r) => setTimeout(r, ms))): Promise<DocsPartsResult> => {
  const out: DocsPartsResult = { parts: {}, built: [], misses: [] };
  const there = (page.findAllWithCriteria?.({ types: ['COMPONENT', 'COMPONENT_SET'] }) ?? page.children ?? []) as readonly PartNode[];
  for (const { part } of want) { const hit = there.find((n) => isTemplateSet(n.name, DOCS_PARTS[part])); if (hit) out.parts[part] = hit; }
  const missing = want.filter((d) => !out.parts[d.part]);
  if (!missing.length) return out;
  const kit = await kitOf(api, page, (m) => { if (!out.misses.includes(m)) out.misses.push(m); });
  const fresh: PartNode[] = [];
  for (const d of missing) { const n = await d.build(kit); out.parts[d.part] = n; fresh.push(n); out.built.push(DOCS_PARTS[d.part]); }
  placeClear(page, fresh);
  for (let k = 0; k < LISTED_TRIES && !listed(kit.owned); k++) await wait(LISTED_WAIT_MS);
  return out;
};

/**
 * PIN THE ROW'S SWATCHES TO THEIR MODES, in the component: the first column's to `pins[0]`, the second's to `pins[1]`, for
 * each collection a sheet draws. An instance takes them for its ground; a row pins its marks itself (#6685). Read first, so a file whose modes are the
 * same is left as it is, and one whose modes were made again is corrected.
 */
export const pinRows = (rows: PartNode, pins: readonly { readonly collection: { readonly id: string }; readonly modes: readonly string[] }[]): void => {
  withSettings(rows, (kept) => {
    for (const [i, name] of ['First', 'Second'].entries()) for (const cell of rows.findAll?.((n) => n.name === name) ?? [])
      for (const sw of (cell.children ?? []).filter((n) => n.name === 'Swatch')) for (const p of pins) {
        const mode = p.modes[i];
        if (mode) kept.put(sw, `mode ${p.collection.id}`, sw.explicitVariableModes?.[p.collection.id], mode, () => sw.setExplicitVariableModeForCollection?.(p.collection, mode), modeGone(p.collection));
      }
  });
};
/** Pin the Arabic sample to its script's mode, in the component, as `pinRows` pins the swatches; the words under it stay as they are. */
export const pinScript = (specimens: PartNode, collection: { readonly id: string }, mode: string): void => {
  withSettings(specimens, (kept) => {
    for (const n of specimens.findAll?.((x) => x.name === 'Mark' && x.parent?.name === 'Arabic') ?? []) kept.put(n, `mode ${collection.id}`, n.explicitVariableModes?.[collection.id], mode, () => n.setExplicitVariableModeForCollection?.(collection, mode), modeGone(collection));
  });
};
/** What one place in a Modes row stands for: a mode in each collection its color is read through, and whether a brand starts there. */
export interface ModeColumn { readonly name: string; readonly brand?: string; readonly starts: boolean; readonly pins: readonly { readonly collectionId: string; readonly modeId: string }[] }
/** Give the part's places their modes, their share of the width, and the space before each brand, in the component, as
 *  `pinRows` pins swatches. `sets`: the columns of each section a file has, the most of which set the widths. */
export const pinModes = (part: PartNode, sets: readonly (readonly ModeColumn[])[], collectionOf: (id: string) => unknown): void => {
  const most = [...sets].sort((a, b) => b.length - a.length)[0] ?? [], width = Math.floor(MODES_W / Math.max(1, most.length));
  withSettings(part, (kept) => {
    for (const v of part.children ?? []) for (const [i, c] of most.entries()) for (const cell of (v.children ?? []).filter((n) => n.name === `Column ${i + 1}`)) {
      if (v.name === 'Type=row') for (const p of sets.flatMap((s) => s[i]?.pins ?? []))
        kept.put(cell, `mode ${p.collectionId}`, cell.explicitVariableModes?.[p.collectionId], p.modeId, () => cell.setExplicitVariableModeForCollection?.(collectionOf(p.collectionId), p.modeId), modeGone(collectionOf(p.collectionId)));
      const gap = c.starts && i > 0 ? BRAND_GAP : 0;
      kept.put(cell, 'space', cell.paddingLeft, gap, () => { cell.paddingLeft = gap; });
      kept.put(cell, 'width', cell.width, width, () => { cell.resize?.(width, cell.height ?? 1); cell.layoutSizingVertical = 'HUG'; });
    }
  });
};
