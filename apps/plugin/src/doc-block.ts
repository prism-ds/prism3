/**
 * THE `_Doc-block` TEMPLATE (#846 phase 2; wireframe approved 2026-10-19, owner decision Q406 follow-up 10 A) — the
 * building blocks a specs sheet is drawn from (`spec-panel.ts`). The usage sheets have parts of their own (`docs-parts.ts`).
 *
 * ONE MORE PLUGIN-ONLY TEMPLATE beside `_Label` and `_inverse-backdrop` (`furniture-templates.ts`):
 * built by Set up file onto `↳ File Components`, never an engine def, so a client restyles a block in one place and
 * every panel follows.
 *
 * BUILT FROM PRISM3'S OWN COMPONENTS AND SEMANTIC TOKENS, so the panel follows the brand the file is themed with. That
 * is the one way this template differs from the furniture templates, whose literal colors annotate the brand and must
 * not move with it:
 *   - Part-marker is an instance of Badge (count, bold, neutral), which the panel no longer draws: since #3773 (owner
 *     decision B) each anatomy marker is a disc in `_Label`'s literal ink that the panel draws itself (`doc-panel.ts`
 *     `drawMarkers`), so it never reads as the Badge it may mark. The variant stays so a template already in a file
 *     needs no repair; Chips holds Tag instances (select, unselected,
 *     small); each Do / Don't column holds List.Item instances (unordered, at the block's size); Divider is an
 *     instance of Divider (horizontal, none);
 *   - every fill binds a semantic color variable (`color/text/primary`, `color/text/secondary`,
 *     `color/background/secondary`, `color/border/success`, `color/border/danger`), found by its name's tail as
 *     `bindBackdrop` finds its variable, and every text takes a brand text style (`title/…`, `body/…`, `label/…`; the
 *     heading's by weight intent, `headingStyle`, #5205), with
 *     a code span in it drawn in `code/inline/default` (`CODE_STYLE`, #3552 Q-UG2 A).
 * So the template NEEDS those four sets and an applied theme. Without either, Set up file builds nothing and says
 * what is missing (`DocBlockResult.missing`), and the panel's draw reports the missing template once, the furniture's
 * way (`templatesLine`). A text style the file lacks is a miss by name; the text keeps the default face.
 *
 * THE PROPERTIES, as Q406.10 A lists them: `Type` = Heading | Paragraph | Field | Do-Dont | Specimen | Part-marker |
 * Chips | Divider, `Size` = sm | md | lg (the text styles' tier; the panel uses sm), and the `Top padding`,
 * `Bottom padding` and `Caption` booleans. No Breakpoint or image-ratio axis: specimens are live instances. Specimen
 * shows a member of the documented set through the `Specimen` instance-swap property; the panel pins its mode on the
 * instance, as the style guide pins a swatch's (`setExplicitVariableModeForCollection`), so the template carries no
 * Mode axis.
 *
 * THE LAYER NAMES ARE THE CONTRACT with `doc-panel.ts`, which writes into an instance by them: `text`; `label` (in its
 * `label-cell`, #5250) and `text` in a Field's `row`; `heading`, `rule` and `item1`…`item4` in the `do` and `dont` columns; `stage`,
 * `specimen` and `caption`; `marker`; `label`, `chips` (`chip1`…`chip16`) and `note`; `divider`. `test-doc-panel.ts`
 * holds both sides to a list of its own.
 *
 * IDEMPOTENT: found on the page by name in any case (`isTemplateSet`) and built only when absent, the
 * `ensureFurnitureTemplates` rule. A set already there is repaired in place (`repairDocBlock`, #2902), never rebuilt.
 * What a shim cannot verify, as for every template here, is the rendered result.
 */
import { resolveWeightIntent } from '@prism3/engine/components';
import { autoLayout, isTemplateSet, placeClear, stackVariants } from './file-components';
import { formatPx } from './format-px';
import type { FNode } from './file-components';
import type { TemplatesApi, TemplatesPage } from './furniture-templates';

export const DOC_BLOCK_SET = '_Doc-block';
export const DOC_BLOCK_TYPES = ['Heading', 'Paragraph', 'Field', 'Do-Dont', 'Specimen', 'Part-marker', 'Chips', 'Divider'] as const;
export type DocBlockType = (typeof DOC_BLOCK_TYPES)[number];
export const DOC_BLOCK_SIZES = ['sm', 'md', 'lg'] as const;
export type DocBlockSize = (typeof DOC_BLOCK_SIZES)[number];
export const TOP_PADDING = 'Top padding';
export const BOTTOM_PADDING = 'Bottom padding';
export const CAPTION = 'Caption';
export const SPECIMEN = 'Specimen';
/** How many Do and Don't rows a column holds, and how many chips a Chips block: the panel's caps (Q406.2 A). */
export const DO_ROWS = 4;
export const CHIP_SLOTS = 16;
/** The width a block is built at: the panel's 560 less its padding on both sides (`doc-panel.ts` `PANEL_PAD`). */
export const BLOCK_WIDTH = 512;
/** HELD FOR THE OWNER: the padding toggles' height, the Field label column and the Specimen stage's padding. */
const PADDING_HEIGHT = 16;
const LABEL_COLUMN = 120;
export const STAGE_PAD = 24;

/** The variant name a type and size select, as Figma writes it. */
export const docBlockVariant = (type: DocBlockType, size: DocBlockSize = 'sm'): string => `Type=${type}, Size=${size}`;

/** The Prism3 component sets the blocks are built from, by set name, and the member each block takes. */
export const BLOCK_PARTS = {
  marker: { set: 'badge', member: { type: 'count', emphasis: 'bold', tone: 'neutral' } },
  chip: { set: 'tag', member: { type: 'select', selection: 'unselected', size: 'small', state: 'rest' } },
  item: { set: 'list-item', member: { type: 'unordered' } },
  divider: { set: 'divider', member: { orientation: 'horizontal', inset: 'none' } },
} as const;
const ITEM_SIZE: Record<DocBlockSize, string> = { sm: 'small', md: 'medium', lg: 'large' };

/** The semantic variables the blocks bind, by name tail, and the text styles they take per size. */
export const BLOCK_COLORS = {
  primary: 'color/text/primary',
  secondary: 'color/text/secondary',
  stage: 'color/background/secondary',
  doRule: 'color/border/success',
  dontRule: 'color/border/danger',
} as const;
/** CODE IN THE BLOCKS' PROSE (#3552 Q-UG2 A): a backtick span in any text a block shows is drawn in the brand's inline
 *  code style, over the block's own style for that range, so `<button>` and `htmlFor` read as code. The panel applies it
 *  by range (`doc-panel.ts` `codeRuns`); a file without the style draws the span in the tool's own mono (`TOOL_MONO`). */
export const CODE_STYLE = 'code/inline/default';
/** THE TOOL'S OWN MONO (#4806, owner decision 2026-12-02): code styles ship only for a brand that names a code face, so
 *  a brand without one has no `CODE_STYLE`. Its code spans are drawn in a neutral system monospace that belongs to the
 *  plugin, not to the brand: no token, no variable, no text style. The first face the host loads wins: the macOS and
 *  Windows system monos first, then Roboto Mono, which Figma serves on every host. */
export const TOOL_MONO: readonly { family: string; style: string }[] = [
  { family: 'Menlo', style: 'Regular' },
  { family: 'Consolas', style: 'Regular' },
  { family: 'Roboto Mono', style: 'Regular' },
];
/** The text style each text takes, per size. `heading` names the default brand's resolution (`strong`); the build binds
 *  the file's resolution of its weight intent instead (`headingStyle`). */
const STYLE: Record<'heading' | 'body' | 'label' | 'caption', Record<DocBlockSize, string>> = {
  heading: { sm: 'title/xs/strong', md: 'title/sm/strong', lg: 'title/md/strong' },
  body: { sm: 'body/sm/default', md: 'body/md/default', lg: 'body/lg/default' },
  label: { sm: 'label/sm/emphasis', md: 'label/md/emphasis', lg: 'label/lg/emphasis' },
  caption: { sm: 'body/xs/default', md: 'body/sm/default', lg: 'body/md/default' },
};

/** The node surface this file writes beyond `FNode`'s. */
export interface DNode extends FNode {
  readonly id?: string;
  readonly type?: string;
  readonly children?: readonly DNode[];
  layoutWrap?: unknown;
  counterAxisSpacing?: unknown;
  textAutoResize?: unknown;
  setTextStyleIdAsync?(id: string): Promise<void>;
  createInstance?(): DNode;
  insertChild?(index: number, child: unknown): void;
}
/** What the template build reads of the file: every component set, the variables and the text styles. */
export interface DocBlockApi extends TemplatesApi {
  root: { findAllWithCriteria(c: { types: ('COMPONENT_SET' | 'COMPONENT')[] }): readonly unknown[] };
  getLocalTextStylesAsync?(): Promise<readonly { id: string; name: string; fontName?: { family: string; style: string } }[]>;
}
export interface DocBlockResult {
  /** `built` this run, `present` already on the page, `skipped` for what is `missing`. */
  status: 'built' | 'present' | 'skipped';
  /** The sets, or the theme, the template needs and the file lacks. */
  missing: string[];
  /** Text styles or variables the file lacks, by name; the node keeps its default face or no fill. */
  misses: string[];
  /** On a set already there: how many layers `repairDocBlock` brought up to date. */
  repaired?: number;
}
/** The miss a Field names when its label's or description's style has no px line (`AUTO`, or mixed), so no first-line
 *  offset can be worked out (#5250). One wording for the build and the repair (#5270). */
export const pxLineMiss = (size: DocBlockSize): string => `a px line height on ${STYLE.label[size]} or ${STYLE.body[size]}`;

/**
 * THE FIRST-LINE OFFSET (#5250, owner decision C, 2026-12-10). A Field's label and its description start at one top
 * edge, but their first lines are not one height: the label's style (`label/sm/emphasis`, 12px at 115%) gives a 13.8px
 * line, the description's (`body/sm/default`, 14px at 150%) a 21px one, so the label sat 3.6px above the description's
 * first line. So the label sits in `label-cell`, a frame that pads it down by half the difference, (description line −
 * label line) / 2, and the two first lines share a center however far either wraps. The label keeps its text style: the
 * number is worked out from the two styles, never written over them. The usage panel's part disc takes the same rule
 * against the description (`doc-panel.ts`, `entryPads`).
 *
 * Read off the text nodes the styles are applied to, as the executor reads a first line (#3360, `write-components.ts`):
 * `PIXELS` as is, `PERCENT` of the font size. `AUTO` or a mixed value has no number, so it is undefined and the caller
 * names it rather than guessing.
 */
export const LABEL_CELL = 'label-cell';
export const lineBox = (t: { lineHeight?: unknown; fontSize?: unknown } | undefined): number | undefined => {
  const lh = t?.lineHeight as { unit?: unknown; value?: unknown } | undefined, fs = t?.fontSize;
  if (!lh || typeof lh !== 'object' || typeof lh.value !== 'number') return undefined;
  const px = lh.unit === 'PIXELS' ? lh.value : lh.unit === 'PERCENT' && typeof fs === 'number' ? (lh.value / 100) * fs : NaN;
  return px > 0 ? px : undefined;
};
/** How far the shorter of two first lines pads down to center on the taller: half the difference, never under 0. */
export const firstLinePad = (line: number, shorter: number): number => Math.max(0, (line - shorter) / 2);
/** A Field `row`'s label cell and its two texts, whichever way the row was built: the label in its cell, or (a template
 *  from before #5250) straight in the row. */
const fieldParts = (row: DNode): { cell?: DNode; label?: DNode; value?: DNode } => {
  const kids = row.children ?? [];
  const cell = kids.find((c) => c.name === LABEL_CELL && c.type !== 'TEXT');
  const label = (cell?.children ?? kids).find((c) => c.name === 'label' && c.type === 'TEXT');
  return { cell, label, value: kids.find((c) => c.name === 'text' && c.type === 'TEXT') };
};
/**
 * What a Field `row` can't line up, in the words the build and the repair both name it by, or undefined when its two
 * first lines center. Either text with no px line (`pxLineMiss`, #5270), or, since #5269, a label line TALLER than the
 * description's: `firstLinePad` clamps at 0, so the description's first line sits high against the label, and the block
 * has no cell to pad the description down (owner decision A on #5269, 2026-12-11: named only). The wording is the
 * owner's (2026-12-11 on #5277). Lengths print through `formatPx`, the plugin's one px formatter (#3697 L3).
 */
export const labelLineMiss = (row: DNode, size: DocBlockSize): string | undefined => {
  const { label, value } = fieldParts(row);
  const L = lineBox(label), D = lineBox(value);
  if (L === undefined || D === undefined) return pxLineMiss(size);
  return L - D > 0.01 ? `a label line no taller than the description's (${STYLE.label[size]} is ${formatPx(L)}, ${STYLE.body[size]} ${formatPx(D)})` : undefined;
};
/** The label cell's top padding for a Field `row`, from its own two styled texts; undefined when either has no px line. */
export const labelPad = (row: DNode): number | undefined => {
  const { label, value } = fieldParts(row);
  const L = lineBox(label), D = lineBox(value);
  return L === undefined || D === undefined ? undefined : firstLinePad(D, L);
};

/**
 * THE BLOCK'S STRETCHED LAYERS (#2902), by the layer names `doc-panel.ts` writes into: each fills the block's width. They
 * are set to FILL only once appended, because a node is FILL only inside an auto-layout parent, and `layoutAlign` set
 * before the append did not take in a real file (the horizontal frames kept their own HUG width: Do-Dont's columns at
 * 100px, Chips at ~986px that never wrapped). Field's `label` is the one text here: fixed at the label column, it grows
 * to its text (`HEIGHT`), where a resize alone leaves it NONE at 1px, clipped.
 */
const FILLED = ['top-padding', 'bottom-padding', 'row', 'columns', 'chips'] as const;
const fill = (n: DNode): void => { n.layoutSizingHorizontal = 'FILL'; };

/**
 * Bring a `_Doc-block` built before #2902 up to date in place: each member's `FILLED` layers to FILL and Field's label to
 * grow to its text. Since #5250 also each Field's first-line offset: a label still straight in its `row` is moved into a
 * `label-cell` (with `api`, which makes the frame), and the cell's top padding is worked out again from the two texts'
 * styles, so a brand whose type changed since the template was built lines up again. Never deletes or rebuilds the set:
 * instances in usage panels point at it, the `stretchSwatches` repair's rule (#2268). Only the block's own layers by name,
 * never inside a nested instance. Idempotent: returns how many layers it changed, 0 on a set already right.
 */
export const repairDocBlock = (set: DNode, api?: Pick<DocBlockApi, 'createFrame'>, misses?: string[]): number => {
  let changed = 0;
  const set1 = (n: DNode, key: 'layoutSizingHorizontal' | 'textAutoResize', v: string): void => {
    if (n[key] === v) return;
    try { n[key] = v; changed++; } catch { /* a host that refuses it leaves the layer as drawn */ }
  };
  for (const member of set.children ?? []) for (const n of member.children ?? []) {
    if (!(FILLED as readonly unknown[]).includes(n.name)) continue;
    set1(n, 'layoutSizingHorizontal', 'FILL');
    if (n.name !== 'row') continue;
    let { cell, label } = fieldParts(n);
    if (label && !cell && api) {
      try {
        cell = labelCell(api);
        n.insertChild?.((n.children ?? []).indexOf(label), cell);
        cell.appendChild?.(label);
        label.layoutAlign = 'INHERIT';
        changed++;
      } catch { /* a host that refuses it leaves the label where it was */ }
    }
    if (label) set1(label, 'textAutoResize', 'HEIGHT');
    const pad = labelPad(n);
    // #5270: a style switched to an `AUTO` line height since the build gives no number, so the cell keeps its old padding
    // and the repair names it, in the build's words. No number is guessed for `AUTO` (#3360 reads PIXELS and PERCENT).
    // #5269: and a label line now taller than the description's, the same way (`labelLineMiss`).
    const size = variantValues(member.name).Size as DocBlockSize;
    const miss = cell && label && (DOC_BLOCK_SIZES as readonly string[]).includes(size) ? labelLineMiss(n, size) : undefined;
    if (miss) misses?.push(miss);
    if (cell && pad !== undefined && !(Math.abs(Number(cell.paddingTop ?? 0) - pad) <= 0.01)) {
      try { cell.paddingTop = pad; changed++; } catch { /* as above */ }
    }
  }
  return changed;
};
/** The frame a Field's label sits in (#5250): no fill, hugging the label both ways, its top padding the first-line offset. */
const labelCell = (api: Pick<DocBlockApi, 'createFrame'>): DNode => {
  const f = api.createFrame() as DNode;
  f.name = LABEL_CELL;
  f.fills = [];
  autoLayout(f, { dir: 'VERTICAL' });
  return f;
};

/** A member's coordinate values off its variant name (`type=count, tone=neutral` → {type: count, tone: neutral}). */
export const variantValues = (name: unknown): Record<string, string> =>
  Object.fromEntries(String(name ?? '').split(',').map((kv) => kv.split('=').map((x) => x.trim())).filter((kv) => kv.length === 2) as [string, string][]);
/** The first member of `set` whose coordinate carries every value `want` names. */
export const memberOf = (set: DNode | undefined, want: Readonly<Record<string, string>>): DNode | undefined =>
  (set?.children ?? []).find((m) => { const v = variantValues(m.name); return Object.entries(want).every(([k, x]) => v[k] === x); });

const byTail = <T extends { name: string }>(all: readonly T[], tail: string): T | undefined =>
  all.find((v) => v.name === tail || v.name.endsWith(`/${tail}`));

/**
 * THE HEADING BINDS BY WEIGHT INTENT, NOT BY NAME (#5205, owner decision A, 2026-12-09). A heading is `bold`: the
 * heaviest weight the file's title size ships at or above `default`, resolved by `resolveWeightIntent`, the rule
 * `code-input`'s `typeWeight` uses. A brand with `strong` binds `title/xs/strong` as before; Prism3, whose Instrument
 * Serif title ships 400 only (decision 3), binds `title/xs/default`. The roles are read off the file's own text styles
 * (`title/<size>/<role>`), so the block follows the brand the file is themed with. A file with no title style at that
 * size keeps the authored name, so the miss is still reported by it.
 */
export const headingStyle = (styles: readonly { name: string }[], size: DocBlockSize): string => {
  const authored = STYLE.heading[size];
  const stem = authored.slice(0, authored.lastIndexOf('/'));
  const roles = styles.flatMap((s) => {
    const at = s.name.lastIndexOf(`${stem}/`);
    if (at < 0 || (at > 0 && s.name[at - 1] !== '/')) return [];
    const role = s.name.slice(at + stem.length + 1);
    return role.includes('/') ? [] : [role];
  });
  let role: string;
  try { role = resolveWeightIntent('bold', roles as Parameters<typeof resolveWeightIntent>[1]); } catch { return authored; }
  return `${stem}/${role}`;
};

/** #3308 (Q3308.3 A): the def ids `_Doc-block` is built from, in the order a build makes them first. */
export const DOC_BLOCK_DEFS: readonly string[] = [...new Set(Object.values(BLOCK_PARTS).map((p) => p.set))];
/** THE FILE AS AN UPDATE THAT DRAWS USAGE PANELS WILL LEAVE IT (#5826), for what plans them: `api`, or, while it has no
 *  `_Doc-block` but every set that is made from, a root that answers with one more set of that name. The update builds the
 *  template before its first panel (`furnish`, `main.ts`), so a panel is due and has its room kept before the template is
 *  there, and the run saves its version first. `draws`: the update has a panel to draw; without one nothing is kept. */
export const withDocBlock = <T extends { root: { findAllWithCriteria(c: never): readonly unknown[] } }>(api: T, draws: boolean): T => {
  const search = (c: unknown): readonly unknown[] => api.root.findAllWithCriteria(c as never);
  const names = draws ? (search({ types: ['COMPONENT_SET'] }) as readonly DNode[]).filter((n) => n.type === 'COMPONENT_SET' && !(n as { removed?: unknown }).removed).map((n) => n.name) : [];
  if (!DOC_BLOCK_DEFS.every((id) => names.includes(id)) || names.some((n) => isTemplateSet(n, DOC_BLOCK_SET))) return api;
  const due = { type: 'COMPONENT_SET', name: DOC_BLOCK_SET, children: [] };
  return { root: { findAllWithCriteria: (c: { types?: readonly string[] }) => (c.types?.includes('COMPONENT_SET') ? [...search(c), due] : search(c)) } } as unknown as T;
};
/** Whether the file holds the theme `_Doc-block` binds (its primary text color), the one need besides its sets. */
export const docBlockThemed = async (api: Pick<DocBlockApi, 'variables'>): Promise<boolean> =>
  !!byTail(api.variables ? await api.variables.getLocalVariablesAsync() : [], BLOCK_COLORS.primary);

/**
 * Build `_Doc-block` on `page` unless it is there already, from the file's Badge, Tag, List.Item and Divider sets and
 * its semantic variables. Never throws for a missing piece: what the build needs and the file lacks is returned.
 * `build` off (#5826: Docs keeps no usage panel and no spec), one already there is still repaired, and none is built.
 */
export const ensureDocBlock = async (api: DocBlockApi, page: TemplatesPage, build = true): Promise<DocBlockResult> => {
  const out: DocBlockResult = { status: 'skipped', missing: [], misses: [] };
  const has = page.findOne?.((node) => {
    const n = node as { type?: unknown; name?: unknown };
    return n.type === 'COMPONENT_SET' && isTemplateSet(n.name, DOC_BLOCK_SET);
  }) as DNode | null | undefined;
  if (has) {
    const misses: string[] = [];
    const repaired = repairDocBlock(has, api, misses);
    return { ...out, status: 'present', repaired, misses: [...new Set(misses)] };
  }
  if (!build) return out;
  const sets = api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly DNode[];
  const setOf = (name: string) => sets.find((s) => s.type === 'COMPONENT_SET' && s.name === name);
  const parts = Object.fromEntries(Object.entries(BLOCK_PARTS).map(([k, p]) => [k, setOf(p.set)])) as Record<keyof typeof BLOCK_PARTS, DNode | undefined>;
  for (const [k, p] of Object.entries(BLOCK_PARTS)) if (!parts[k as keyof typeof BLOCK_PARTS]) out.missing.push(p.set);
  const vars = api.variables ? await api.variables.getLocalVariablesAsync() : [];
  if (!byTail(vars, BLOCK_COLORS.primary)) out.missing.push('theme');
  if (out.missing.length) return out;

  const styles = (await api.getLocalTextStylesAsync?.()) ?? [];
  const paint = (tail: string): unknown[] => {
    const v = byTail(vars, tail);
    if (!v || !api.variables) { out.misses.push(tail); return []; }
    const base = { type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 0, g: 0, b: 0 } };
    return [api.variables.setBoundVariableForPaint(base as never, 'color', v as never)];
  };
  const text = async (name: string, chars: string, style: string, color: string): Promise<DNode> => {
    const t = api.createText() as DNode;
    t.name = name;
    const s = byTail(styles, style);
    if (s?.fontName) {
      try { await api.loadFontAsync(s.fontName); } catch { out.misses.push(`${s.fontName.family} ${s.fontName.style}`); }
    }
    if (s && t.setTextStyleIdAsync) {
      try { await t.setTextStyleIdAsync(s.id); } catch { out.misses.push(style); }
    } else if (!s) out.misses.push(style);
    try { t.characters = chars; } catch { /* the default face did not load: the layer stays empty, the miss is named */ }
    t.fills = paint(color);
    t.layoutAlign = 'STRETCH';
    return t;
  };
  const frame = (name: string, dir: 'HORIZONTAL' | 'VERTICAL', gap = 0): DNode => {
    const f = api.createFrame() as DNode;
    f.name = name;
    f.fills = [];
    autoLayout(f, { dir, itemSpacing: gap });
    return f;
  };
  const instance = (k: keyof typeof BLOCK_PARTS, name: string, size?: DocBlockSize): DNode | undefined => {
    const want = k === 'item' && size ? { ...BLOCK_PARTS.item.member, size: ITEM_SIZE[size] } : BLOCK_PARTS[k].member;
    const m = memberOf(parts[k], want) ?? memberOf(parts[k], BLOCK_PARTS[k].member) ?? parts[k]?.children?.[0];
    const i = m?.createInstance?.();
    if (!i) { out.misses.push(`${BLOCK_PARTS[k].set} member`); return undefined; }
    i.name = name;
    return i;
  };

  const roots: { root: DNode; top: DNode; bottom: DNode; caption?: DNode; specimen?: DNode }[] = [];
  for (const type of DOC_BLOCK_TYPES) for (const size of DOC_BLOCK_SIZES) {
    const root = api.createComponent() as DNode;
    root.name = docBlockVariant(type, size);
    autoLayout(root, { dir: 'VERTICAL', itemSpacing: 8 });
    root.fills = [];
    root.layoutSizingHorizontal = 'FIXED';
    root.resize?.(BLOCK_WIDTH, 1);
    root.layoutSizingVertical = 'HUG';
    const spacer = (name: string): DNode => { const s = api.createFrame() as DNode; s.name = name; s.fills = []; s.resize?.(BLOCK_WIDTH, PADDING_HEIGHT); return s; };
    const top = spacer('top-padding');
    const bottom = spacer('bottom-padding');
    const add = (n: DNode | undefined) => { if (n) root.appendChild?.(n); };
    add(top);
    fill(top);
    const entry: (typeof roots)[number] = { root, top, bottom };
    if (type === 'Heading') add(await text('text', 'Heading', headingStyle(styles, size), BLOCK_COLORS.primary));
    if (type === 'Paragraph') add(await text('text', 'Paragraph', STYLE.body[size], BLOCK_COLORS.secondary));
    if (type === 'Field') {
      const row = frame('row', 'HORIZONTAL', 16);
      // #5250: the label in its cell, padded down to the description's first line (`labelPad`).
      const cell = labelCell(api);
      const label = await text('label', 'Label', STYLE.label[size], BLOCK_COLORS.primary);
      label.layoutAlign = 'INHERIT';
      label.layoutSizingHorizontal = 'FIXED';
      label.resize?.(LABEL_COLUMN, 1);
      const value = await text('text', 'Value', STYLE.body[size], BLOCK_COLORS.secondary);
      value.layoutAlign = 'INHERIT';
      value.layoutGrow = 1;
      cell.appendChild?.(label);
      row.appendChild?.(cell);
      row.appendChild?.(value);
      add(row);
      fill(row);
      label.textAutoResize = 'HEIGHT';
      const pad = labelPad(row);
      const miss = labelLineMiss(row, size);   // #5269: no px line, or a label line taller than the description's
      if (miss) out.misses.push(miss);
      if (pad !== undefined) cell.paddingTop = pad;
    }
    if (type === 'Do-Dont') {
      const cols = frame('columns', 'HORIZONTAL', 16);
      for (const [name, heading, color] of [['do', 'Do', BLOCK_COLORS.doRule], ['dont', "Don't", BLOCK_COLORS.dontRule]] as const) {
        const col = frame(name, 'VERTICAL', 8);
        col.layoutGrow = 1;
        const rule = api.createFrame() as DNode;
        rule.name = 'rule';
        rule.resize?.(BLOCK_WIDTH / 2, 3);
        rule.layoutAlign = 'STRETCH';
        rule.fills = paint(color);
        col.appendChild?.(rule);
        col.appendChild?.(await text('heading', heading, STYLE.label[size], BLOCK_COLORS.primary));
        for (let i = 1; i <= DO_ROWS; i++) {
          const item = instance('item', `item${i}`, size);
          if (item) { item.layoutAlign = 'STRETCH'; col.appendChild?.(item); }
        }
        cols.appendChild?.(col);
      }
      add(cols);
      fill(cols);
    }
    if (type === 'Specimen') {
      const stage = frame('stage', 'VERTICAL');
      autoLayout(stage, { dir: 'VERTICAL', padding: STAGE_PAD, counterAlign: 'CENTER' });
      stage.layoutAlign = 'STRETCH';
      stage.fills = paint(BLOCK_COLORS.stage);
      // The swap's default is a Badge member: any component will do until the panel swaps in the documented set's.
      const specimen = parts.marker?.children?.[0]?.createInstance?.();
      if (specimen) { specimen.name = 'specimen'; stage.appendChild?.(specimen); entry.specimen = specimen; }
      add(stage);
      entry.caption = await text('caption', 'Caption', STYLE.caption[size], BLOCK_COLORS.secondary);
      add(entry.caption);
    }
    if (type === 'Part-marker') add(instance('marker', 'marker'));
    if (type === 'Chips') {
      add(await text('label', 'Label', STYLE.label[size], BLOCK_COLORS.primary));
      const chips = frame('chips', 'HORIZONTAL', 6);
      chips.layoutWrap = 'WRAP';
      chips.counterAxisSpacing = 6;
      for (let i = 1; i <= CHIP_SLOTS; i++) { const c = instance('chip', `chip${i}`); if (c) chips.appendChild?.(c); }
      add(chips);
      fill(chips);
      entry.caption = await text('note', 'Note', STYLE.caption[size], BLOCK_COLORS.secondary);
      add(entry.caption);
    }
    if (type === 'Divider') { const d = instance('divider', 'divider'); if (d) { d.layoutAlign = 'STRETCH'; add(d); } }
    add(bottom);
    fill(bottom);
    page.appendChild(root);
    roots.push(entry);
  }
  const set = api.combineAsVariants(roots.map((r) => r.root), page) as DNode & { addComponentProperty?(name: string, type: string, value: string | boolean): string };
  set.name = DOC_BLOCK_SET;
  const topId = set.addComponentProperty?.(TOP_PADDING, 'BOOLEAN', false);
  const bottomId = set.addComponentProperty?.(BOTTOM_PADDING, 'BOOLEAN', false);
  const captionId = set.addComponentProperty?.(CAPTION, 'BOOLEAN', true);
  const swapDefault = parts.marker?.children?.[0]?.id;
  const swapId = swapDefault ? set.addComponentProperty?.(SPECIMEN, 'INSTANCE_SWAP', swapDefault) : undefined;
  for (const r of roots) {
    if (topId) r.top.componentPropertyReferences = { visible: topId };
    if (bottomId) r.bottom.componentPropertyReferences = { visible: bottomId };
    if (captionId && r.caption) r.caption.componentPropertyReferences = { visible: captionId };
    if (swapId && r.specimen) r.specimen.componentPropertyReferences = { mainComponent: swapId };
  }
  stackVariants(set, roots.map((r) => r.root));
  placeClear(page, [set]);
  out.misses = [...new Set(out.misses)];
  return { ...out, status: 'built' };
};

/** #4900: how many times `docBlockListed` hands the thread back before the waiting panels are drawn regardless, and how
 *  long each hand-back is. 30 × 16 ms bounds the wait at about half a second; the owner's Mac listed the property one
 *  host turn after the build (JOB 128). A host that never lists it gets each panel's own "No specimen" line, as before. */
export const LISTED_TRIES = 30;
export const LISTED_WAIT_MS = 16;
type Specimen = DNode & { componentProperties?: Record<string, { value?: unknown }>; setProperties?(p: Record<string, unknown>): void; getMainComponentAsync?(): Promise<{ id?: string } | null>; remove?(): void };
/** #4900: whether a Specimen block shows the component `id`, read off its `specimen` layer. Its property can't say: it
 *  holds the new value whether or not the layer followed. True where the layer can't be read. */
export const specimenShows = async (block: unknown, id: string): Promise<boolean> => {
  const at = (n: DNode): DNode | undefined => (n.children ?? []).reduce<DNode | undefined>((f, c) => f ?? (c.name === 'specimen' ? c : at(c)), undefined);
  const main = await (at(block as DNode) as Specimen | undefined)?.getMainComponentAsync?.();
  return !main || main.id === id;
};
/** Whether a fresh Specimen block lists the `Specimen` property and shows the component it is set to: what each usage
 *  panel's specimen needs (`showSpecimen`, `doc-panel.ts`). It is set to a component of the file that isn't the property's
 *  default. The probe is removed at once. No template, or no Specimen block, is true: there is nothing to wait for, and the
 *  panel names what it lacks. */
const specimenReady = async (api: Pick<DocBlockApi, 'root'>): Promise<boolean> => {
  const sets = api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly DNode[];
  const i = (sets.find((n) => n.type === 'COMPONENT_SET' && n.name === DOC_BLOCK_SET)?.children ?? []).find((m) => m.name === docBlockVariant('Specimen'))?.createInstance?.() as Specimen | undefined;
  if (!i) return true;
  try {
    const [key, held] = Object.entries(i.componentProperties ?? {}).find(([k]) => k === SPECIMEN || k.startsWith(`${SPECIMEN}#`)) ?? [];
    if (!key) return false;
    const other = sets.filter((n) => (DOC_BLOCK_DEFS as readonly string[]).includes(String(n.name))).flatMap((n) => n.children ?? []).find((m) => m.id && m.id !== held?.value);
    if (!other) return true;
    i.setProperties?.({ [key]: other.id });
    return await specimenShows(i, other.id!);
  } finally { i.remove?.(); }
};
/**
 * #4900: WAIT UNTIL A NEW SPECIMEN BLOCK SHOWS WHAT IT IS SET TO before a usage panel is drawn from a template built in the
 * same run. The owner's Mac was behind in two ways: a new instance listed the `Specimen` property only from the host's next
 * turn (JOB 128), and once it was listed and set, the example still showed the template's Badge (JOB 133). So the waiting
 * panels (`main.ts`, `docBlockNow`) are drawn once a probe shows another component, handing the thread back (`wait`)
 * between probes, at most `LISTED_TRIES` times. False when it never did: the panels are drawn regardless, and each names
 * an example that didn't change.
 */
export const docBlockListed = async (api: Pick<DocBlockApi, 'root'>, wait: () => Promise<void>): Promise<boolean> => {
  for (let k = 0; ; k++) {
    if (await specimenReady(api)) return true;
    if (k >= LISTED_TRIES) return false;
    await wait();
  }
};

/** #3308 (Q3308.3 A): a build's clause when it built the template first, for the usage panels. Empty otherwise. The
 *  wording is the owner's (2026-11-02, A): it names the set it built, as the other set lines do. */
export const builtDocBlockItem = (r: DocBlockResult | null): string =>
  r?.status === 'built' ? `Built ${DOC_BLOCK_SET}${r.misses.length ? ` (⚠ not found: ${r.misses.slice(0, 3).join('; ')})` : ''}` : '';

/** Set up file's clause for the template: what it built, what it needs first, or, on a template already there, what its
 *  repair could not line up (#5270). Empty when it was already there and nothing was missed. The built and needs-first
 *  wordings are approved; the kept wording is the owner's (2026-12-11 on #5273), one word order with the run's clause. */
export const docBlockNote = (r: DocBlockResult): string => {
  if (r.status === 'present') return r.misses.length ? `, ${DOC_BLOCK_SET} kept (⚠ not found: ${r.misses.slice(0, 3).join('; ')})` : '';
  if (r.status === 'built') return `, built ${DOC_BLOCK_SET}${r.misses.length ? ` (⚠ not found: ${r.misses.slice(0, 3).join('; ')})` : ''}`;
  if (!r.missing.length) return '';   // #5826: nothing in Docs needs it
  const sets = r.missing.filter((m) => m !== 'theme');
  const needs = [...(r.missing.includes('theme') ? ['run Update file with Theme ticked'] : []), ...(sets.length ? [`build ${sets.join(', ')}`] : [])];
  return `, ${DOC_BLOCK_SET} not built: usage sheets need it. ${needs.join(' and ').replace(/^./, (c) => c.toUpperCase())}, then run Set up file again`;
};
