/**
 * THE STYLE GUIDE SHEETS (#4488, owner decision 2026-12-22): a 1720px sheet drawn from the shared Docs parts
 * (`docs-parts.ts`), side by side on its page. A sheet is the group its tables sit in (`style-guide-groups.ts`), and each table is one SECTION of it, so choosing tables, stopping
 * a run, and telling a designer's edit from Prism3's own drawing all work as they did.
 *
 *   sheet (Style guide — Color) ── header, notes, body ── sections ── section (Style guide — Text) ── block
 *
 * WHAT A ROW COSTS (#5189, the drawing's own risk): one instance, one append, one name, one `setProperties` for its seven
 * words, and one paint per swatch, two more where a role is measured on another ground. Where its marks are and what its
 * properties are called is read off the part once, not off each row, and the words go in last, so nothing is read back after
 * them. `spent` says where the time went. No grid, and no layer sized by its contents while it fills: a block is hidden and has no layout until its last row is in, so the sheet lays out once per section.
 *
 * THE OVERVIEW (#4488, PR 8) is the one sheet 2200 wide: its note stands in a column beside its sections, as the approved
 * drawing has it, and its sections are the same 1560. What it shows is planned in `style-guide-overview.ts`.
 *
 * WHAT A SECTION HOLDS (`blocksOf`): rows, and where a value is better seen as a shape (a corner, a line, a shadow, a height)
 * a stage of shapes, each bound to its variable or its style. A stage and its examples hold other layers, so each is the
 * part's instance, detached.
 *
 * WORDS PRISM3 WROTE, AND ONLY THOSE, ARE REFRESHED (`write`): each instance keeps what was last written into it, and a
 * word that no longer reads so is a designer's and stays.
 *
 * DRAFT: the "About" note and the scrim note (an executor-revision follow-up rewords them), and the lines for a note or link
 * that couldn't be drawn.
 */
import { formatRatio } from '@prism3/engine';
import { MODE_SLOTS, SECTION_W, SHEET_PAD, SHEET_W, TAB_SLOTS, STRIP_SLOTS, followWidth, type DocsPart, type DocsPartsResult, type ModeColumn, type ModesType, type PartNode, type RowType, type SpecimenType } from './docs-parts';
import { readRecord, writeRecord } from './file-record';
import { formatPx, trimNum } from './format-px';
import { BAR_W as MOTION_W, CARD_COPY, OVERVIEW_GROUP, OVERVIEW_WORDS, RAMP } from './style-guide-overview';
import { SHOWS_KEY, allOf, carries, goneWith, readCarried, readShows, sameRow, showsRecord, writeCarried, type Carried, type Drawn, type NotKept, type Shown } from './style-guide-notes';
import { readSaid, recordSaid, saidIn, typedOn } from './style-guide-typed';
import type { SgCell, SgContrast, SgMode, SgNode, SgRow, SgTable } from './style-guide';

/** On a sheet and on each section: this look, which tells one from a table of the look before it. */
export const LOOK_KEY = 'prism3-style-guide-look';
/** What `LOOK_KEY` holds on a section whose rows this build drew. `sheet`, the first, was drawn before #6683 and #6685. Raise it
 *  when a section's samples change and its rows' values don't, so a file already drawn is drawn again. */
const SECTION_LOOK = '2';
/** The look a section of this table is drawn in. The third says in its own line what the side column said for it (#3928): the
 *  scale its bars or grids are drawn at, or why a pattern has no card. */
export const lookOf = (key: string): string => (/^(dimension|grid|animation)\|/.test(key) ? '3' : SECTION_LOOK);
/** What `LOOK_KEY` holds on a sheet laid out as this build does: two notes under its header and no side column. `sheet`, the
 *  first, is one an earlier build drew, or one whose layout a closed run didn't finish. */
export const SHEET_LOOK = 'notes';
/** The width a sheet had with its side column. */
const FORMER_SHEET_W = 2200;
/** The Overview sheet's width, and its note's column: a sheet's padding, the column, the same again, then the sections. */
export const OVERVIEW_W = 2200;
const OVERVIEW_COLUMN_W = OVERVIEW_W - SECTION_W - 3 * SHEET_PAD;
/** A stage's width inside its padding: what a ramp or a motion bar's line spans. */
const STAGE_W = SECTION_W - 80;
/** The In use card's width. */
const USE_W = 440;
/** The card's width: its texts, and the sheet's padding on each side. */
export const CARD_W = 400 + 2 * SHEET_PAD;
/** On an instance Prism3 writes words into: what it last wrote, by property. */
const WORDS_KEY = 'prism3-style-guide-words';
/** On a section's block: which of its table's groups it draws ('' for a table with one). */
const BLOCK_KEY = 'prism3-style-guide-block';
export const isSheetLook = (n: SgNode): boolean => !!readRecord(n, LOOK_KEY);

/** The gap between two sheets side by side, and between sections. */
export const SHEET_GAP = 200;
const SECTION_GAP = 80;
/** Rows between two yields to the host: about half a second at the rate measured for a table's cells. */
const ROWS_PER_YIELD = 8;

/** Each sheet by its group's id, in the order they sit side by side: what its header says. */
export const SHEETS: Readonly<Record<string, string>> = {
  // Its header says the brand's name (`ledeOf`).
  overview: '',
  'semantic-colors': 'The color roles for pages, surfaces, text, icons and borders.',
  'interactive-colors': 'The colors of anything people click or tap, at rest and in each state.',
  'inverse-colors': 'The color roles for a dark area on a light page, or a light one on a dark page.',
  overlays: 'See-through colors laid over a page or a picture.',
  modes: '',
  'semantic-fonts': '',
  'space-size': 'The steps every gap, padding and control height comes from.',
  palettes: 'The colors every role draws from.',
  dimensions: 'The sizes that spacing, corners and heights draw from.',
  'primitive-fonts': 'The fonts, sizes and weights every text style is made of.',
  'shape-depth': 'The corners, lines and shadows that give a surface its shape.',
  motion: 'How things move, and what plays when someone has asked for less motion.',
  grids: 'The columns a page is laid out on at each width, and how wide its content gets.',
};
export const isSheet = (t: { readonly group?: string | null }): boolean => !!t.group && t.group in SHEETS;
const cased = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const titled = (m: SgMode): string => cased(m.name);
const listed = (xs: readonly string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** The cells of a text style's row: its sizes in Latin, and in Arabic where the file sets it. */
const latinOf = (r: SgRow): SgCell[] => r.cells.filter((c) => !c.script);
const arabicOf = (r: SgRow): SgCell[] => r.cells.filter((c) => c.script);
/** The brands a Modes sheet has columns for; none where the file has one brand. */
const brandsIn = (tables: readonly SgTable[]): string[] => [...new Set(tables.flatMap((t) => t.columns ?? []).flatMap((c) => c.brand ?? []))];
/** What a sheet's header says under its title. */
const ledeOf = (id: string, tables: readonly SgTable[], brand: string): string => {
  if (id === OVERVIEW_GROUP) return `${brand || 'The brand'} at a glance. The other sheets hold the names and values.`;
  if (id === 'modes') return `Every mode${brandsIn(tables).length ? ' and brand' : ''} side by side. Contrast is on the color sheets.`;
  if (id !== 'semantic-fonts') return SHEETS[id];
  const t = tables.find((x) => x.type === 'typography'), at = t && t.modes.length > 1 ? ` at ${t.modes[0].name} size` : '';
  return t?.rows.some((r) => arabicOf(r).length) ? `The text styles in Latin and Arabic, drawn in each script’s own font${at}.` : `The text styles, drawn in the brand’s own fonts${at}.`;
};
/** What each group of text styles is for. A file with another group has it on the sheet, and no word on it here. */
const TYPE_JOBS: readonly (readonly [readonly string[], string])[] = [[['display', 'title'], 'for headings'], [['body'], 'for reading'], [['label'], 'for controls'], [['caption'], 'for small supporting text'], [['eyebrow'], 'the short line above a heading'], [['code'], 'for code']];
/** A sheet's two notes, "How to choose" and "Watch for" (#3928, Q-VB3 B). A sentence that is true of some files only is left
 *  out where `tables`, every one the sheet can hold, doesn't bear it out. */
const notesOf = (id: string, tables: readonly SgTable[]): readonly (readonly [string, string])[] => {
  const rows = tables.flatMap((t) => t.rows), has = (...ends: string[]): boolean => ends.every((e) => rows.some((r) => r.name.endsWith(e)));
  const say = (...parts: (string | false)[]): string => parts.filter(Boolean).join(' ');
  const note = (choose: string, watch: string): readonly (readonly [string, string])[] => ([['How to choose', choose], ['Watch for', watch]] as const).filter(([, words]) => words);
  switch (id) {
    case OVERVIEW_GROUP: return [['About', 'Everything here is bound to the brand’s variables and styles, or read from them, so a new brand repaints it. Where this file has Prism3’s button, badge and divider, those are the real components.']];
    case 'semantic-colors': return note(say('Start from the job, not the color. Background is the page. Foreground is anything placed on it: a card, a panel, a dialog.', has('text/primary', 'text/secondary') && 'For text, start with primary and use secondary for supporting copy.'),
      say('Status colors mean status. Use them for a success, a warning or an error, not to decorate.', has('text/on-success') && 'Text on a solid status fill takes the matching on- color, such as on-success.'));
    case 'interactive-colors': return note(say('Pick the intent first.', has('interactive/primary/fill/rest', 'interactive/neutral/fill/rest', 'interactive/destructive/fill/rest') && 'Primary is for the main action in a view, neutral is for the actions beside it, and destructive is for an action that removes something.'),
      'Take every state from the same set, so hover and pressed step from the rest color you chose. Text links are on the Color sheet, under link.');
    case 'inverse-colors': return note(say('Use the role you would use on the page, with inverse in front.', has('inverse/text/secondary') && 'The names match, so inverse/text/secondary does on an inverse area what text/secondary does on the page.'),
      'These are fitted to the inverse backgrounds, not to a band in the brand color. On a solid brand fill, use text/on-brand.');
    case 'overlays': return note(say(has('scrim/default') && 'Use the scrim behind a dialog, where the page has to wait.', has('veil/dark/medium', 'veil/light/medium') && 'Use a veil between a photo and its text: a dark veil under light text, a light veil under dark text.'),
      say(has('veil/dark/medium', 'veil/dark/subtle') && 'Start with the medium veil for body text and the subtle one for large headings, then check the text on your own photo.', 'Each swatch is over the page’s own background, so a color looks different over a picture.'));
    case 'modes': return note(`There is nothing to choose here. Set the mode${brandsIn(tables).length ? ' or the brand' : ''} on a frame, and every role inside it follows. Use this sheet to see what a color becomes before you switch.`,
      'A design that breaks when the mode changes usually has a palette color in it instead of a role.');
    case 'semantic-fonts': {
      const styles = tables.find((t) => t.type === 'typography')?.rows ?? [], there = new Set(styles.map((r) => r.token.split('/')[0]));
      const jobs = TYPE_JOBS.flatMap(([groups, job]) => { const g = groups.filter((x) => there.has(x)); return g.length ? [`${listed(g)} ${g.length > 1 ? 'are' : 'is'} ${job}`] : []; });
      const arabic = [...new Set(styles.flatMap((r) => arabicOf(r).slice(0, 1).map((c) => c.str).filter((f) => f !== latinOf(r)[0].str)))].filter((f): f is string => !!f);
      return note(say('Pick by job, then by size.', jobs.length > 0 && `${cased(listed(jobs))}.`),
        say('Use a style whole. A size or weight set by hand stops following the brand.', arabic.length > 0 && `Arabic is set in ${listed(arabic)}, with no letter spacing, which would break the joins between letters.`));
    }
    case 'space-size': return note('The closer two things belong, the smaller the gap between them. Use small steps inside a control, middle steps between related items, and large steps between sections.', 'Put buttons and fields in one row at the same control height, so their edges line up.');
    case 'shape-depth': return note(say('Use smaller corners on smaller things.', has('shadow/lg', 'shadow/xl') && 'Save shadows for what floats above the page: lg for a menu or popover, xl for a dialog.'),
      say(has('border-width/hairline') && 'A surface that stays on the page can take a hairline border instead.', 'A shadow is hard to see on a dark page, so give the surface a border there.'));
    case 'motion': return note(say('Find the component first, then the moment, such as enter or exit.', has('Fade/in', 'Fade/out') && 'For something with no pattern of its own, use Fade/in and Fade/out.'),
      'Use enter and exit as a pair. An exit is its own pattern, not the entrance played backward.');
    case 'palettes': return note(say('Use a role from the Color sheet in designs, not a step from here.', tables.every((t) => t.modes.length < 2) && 'A role changes with the mode; a palette step stays the same color.'),
      `Come here to check a brand color or to see where a role’s value comes from. A palette’s steps run from light to dark${has('black-alpha/10') ? '; the alpha ones run from faint to strong' : ''}.`);
    case 'dimensions': return note('Use the roles on Space and size and Shape and depth in designs, not these steps.', 'Come here to see which sizes the system has before you ask for a new one.');
    case 'primitive-fonts': return note('Use a text style from the Type sheet in designs. It sets the font, size, weight and spacing together.', 'Come here to see which weights the brand has. A weight that isn’t listed isn’t one the brand uses.');
    case 'grids': return note('Pick the grid by the width of your frame. Line content up with column edges, and let a wide section span whole columns.',
      rows.some((r) => r.specimen?.kind === 'grid' && r.specimen.cap !== null) ? 'Past the widest content size, the margins grow and the content stops.' : 'The number of columns and the space between them can change from one width to the next.');
    default: return [];
  }
};
/** The card at the start of the semantic page: how to read every sheet. `tables` is the page's whole plan; `shown` is the
 *  modes its color sheets draw where the file has more, else null; `modesSheet`, whether the page has a Modes sheet. */
export const cardOf = (tables: readonly SgTable[], shown: readonly SgMode[] | null, modesSheet: boolean): readonly (readonly [string, string])[] => {
  const colors = tables.filter((t) => t.type === 'color' && t.kind === 'semantic' && !t.columns && t.path), t = colors.find((x) => x.path!.endsWith('/text')) ?? colors[0], row = t?.rows.find((r) => r.token === 'secondary') ?? t?.rows[0];
  return [
    ['How to read these', 'Every swatch and sample is bound to its variable or style, so it changes when the brand does. The words and numbers beside it change on the next Update file.'],
    ['Names', `The gray line under a heading is the start of the name, and each row is the end.${t && row ? ` ${t.path}/… with the row ${row.token} is ${row.name}.` : ''}`],
    ...(t ? [['Swatches', 'Aa is a text color, a diamond is an icon, an outline is a border, and a filled swatch is any other color.'],
      ['Contrast', '4.64:1, needs 4.5 is the contrast measured on the background the sample sits on, then the least it can be.']] as const : []),
    ...(shown ? [['Modes', `The color sheets show ${listed(shown.map(titled))}. ${modesSheet ? 'The Modes sheet shows the rest.' : 'A color’s values in every other mode are on its variable.'}`]] as const : []),
    ['Which sheets to use', 'Design with the Semantic tokens page. The Primitive tokens page holds the raw values those are made from.'],
  ];
};
const wordsIn = (n: SgNode): Record<string, unknown> => Object.fromEntries(Object.entries(n.componentProperties ?? {}).map(([k, p]) => [k.split('#')[0], p.value]));
/** What Prism3 last wrote into an instance; empty where it wrote nothing, or what it kept can't be read. */
const wroteIn = (n: SgNode): Record<string, string> => { try { return JSON.parse(readRecord(n, WORDS_KEY) || '{}') as Record<string, string>; } catch { return {}; } };
/** Whether every word Prism3 wrote into `n` still reads so. */
export const asWritten = (n: SgNode): boolean => { const now = wordsIn(n); return Object.entries(wroteIn(n)).every(([k, v]) => now[k] === v); };
/** What Figma lists as changed on a text Prism3 put on a sheet when nobody touched it: the words, and the sizes and place layout gives it. */
const OURS_ON_TEXT = new Set(['characters', 'componentProperties', 'styledTextSegments', 'width', 'height', 'x', 'y', 'relativeTransform', 'constraints', 'textAutoResize',
  'layoutSizingHorizontal', 'layoutSizingVertical', 'layoutAlign', 'layoutGrow', 'counterAxisSizingMode', 'primaryAxisSizingMode', 'parent', 'pluginData', 'expanded']);
const RUN_FIELDS = ['fontName', 'fontSize', 'fills', 'textStyleId', 'textDecoration', 'textCase', 'letterSpacing', 'lineHeight', 'listOptions', 'indentation'];
const pinned = (n: SgNode): boolean => Object.keys((n as { explicitVariableModes?: object }).explicitVariableModes ?? {}).length > 0;
/** What a person changed on an instance a run keeps, layer by layer: each field Figma lists but the words and sizes, with its value,
 *  a run of its words set apart, and a mode pinned on a layer, which Figma's list leaves out. */
export const changedOn = (n: SgNode): string[] => {
  const of = new Map(((n as { overrides?: readonly { id: string; overriddenFields: readonly string[] }[] }).overrides ?? []).map((o) => [String(o.id), o.overriddenFields]));
  return [n, ...(n.findAll?.(() => true) ?? []) as SgNode[]].flatMap((k, i) => {
    const listed = of.get(String(k.id)) ?? [], at = (f: string): string => `${i}:${f}=${JSON.stringify((k as Record<string, unknown>)[f], (_, v: unknown) => (typeof v === 'symbol' ? 'mixed' : v)) ?? ''}`;
    const runs = listed.includes('styledTextSegments') ? (k as { getStyledTextSegments?(f: readonly string[]): readonly unknown[] }).getStyledTextSegments?.(RUN_FIELDS) ?? [] : [];
    return [...listed.filter((f) => !OURS_ON_TEXT.has(f) && !/^(annotations|hyperlink|reactions)$/.test(f)).sort().map(at), ...(runs.length > 1 ? [`${i}:${JSON.stringify(runs)}`] : []), ...(k !== n && pinned(k) ? [at('explicitVariableModes')] : [])];
  });
};
/** Whether a person changed how a text Prism3 wrote looks, or its name: anything Figma lists but the words and sizes, a run of its
 *  words set apart, or a mode pinned on it, which Figma's list leaves out. */
export const restyled = (n: SgNode): boolean => {
  const list = (n as { overrides?: readonly { id: string; overriddenFields: readonly string[] }[] }).overrides ?? [];
  if (list.some((o) => o.overriddenFields.some((k: string) => !OURS_ON_TEXT.has(k)))) return true;
  const runs = new Set(list.filter((o) => o.overriddenFields.includes('styledTextSegments')).map((o) => String(o.id)));
  return [n, ...(n.findAll?.(() => true) ?? []) as SgNode[]].some((k) => pinned(k)
    || (runs.has(String(k.id)) && ((k as { getStyledTextSegments?(f: readonly string[]): readonly unknown[] }).getStyledTextSegments?.(RUN_FIELDS).length ?? 1) > 1));
};
/** The side column as every earlier build drew it, but for its width; a field left out here is one Figma starts a frame with empty. */
const COLUMN: Readonly<Record<string, unknown>> = { name: 'Text', visible: true, opacity: 1, blendMode: 'PASS_THROUGH', clipsContent: true, layoutMode: 'VERTICAL', layoutWrap: 'NO_WRAP', itemSpacing: 48,
  primaryAxisAlignItems: 'MIN', counterAxisAlignItems: 'MIN', layoutPositioning: 'AUTO', overflowDirection: 'NONE' };
const COLUMN_EMPTY = ['fills', 'strokes', 'effects', 'layoutGrids', 'cornerRadius', 'cornerSmoothing', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight',
  'fillStyleId', 'strokeStyleId', 'effectStyleId', 'gridStyleId', 'boundVariables'];
/** Whether a person changed the side column itself: its name, its look, or the order or number of the texts Prism3 put in it. */
const columnChanged = (n: SgNode): boolean => {
  const f = n as unknown as Record<string, unknown>, none = (v: unknown): boolean => !v || (typeof v === 'object' && Object.keys(v).length === 0);
  const there = ((n.children ?? []) as SgNode[]).map((k) => wroteIn(k).Title).filter(Boolean), had = readRecord(n, WORDS_KEY).split('|').filter((t) => there.includes(t));
  return Object.entries(COLUMN).some(([k, v]) => f[k] !== undefined && f[k] !== v) || COLUMN_EMPTY.some((k) => !none(f[k])) || pinned(n) || had.join('|') !== there.join('|');
};
/** Whether the side column, a sheet's notes or the card hold only texts that are as Prism3 left them; with `column`, whether that frame is too. */
export const textsAsLeft = (n: SgNode, column = false): boolean => ((n.children ?? []) as SgNode[]).every((k) => !!wroteIn(k).Title && asWritten(k) && !restyled(k)) && !(column && columnChanged(n));

/** The two modes a sheet shows (#4488, Q4488.4 A): Light and Dark by name, one alone where the file has one, and a file that
 *  names neither its first two. */
export const sheetModes = (modes: readonly SgMode[]): readonly SgMode[] => {
  const named = ['light', 'dark'].flatMap((n) => modes.filter((m) => m.name.toLowerCase() === n).slice(0, 1));
  return named.length ? named : modes.slice(0, 2);
};
/** The end of a primitive's path: the palette and its step. */
export const stepOf = (name: string): string => { const at = name.lastIndexOf('/palette/'); return at >= 0 ? name.slice(at + 9) : name.split('/').slice(-2).join('/'); };
/** A swatch's contrast line. `ruled` is false where the file has no saved brand, or a mode the brand doesn't contract. */
export const contrastLine = (c: SgContrast | null, ruled: boolean): string => (c ? `${formatRatio(c.ratio)}, ${c.pass ? 'needs' : 'below'} ${c.min}` : ruled ? 'No contrast rule' : '—');

/** The scale a grid specimen is drawn at (Q3171.2 A). */
const GRID_SPECIMEN_SCALE = 1 / 8;
/** The width each column of a column grid takes in a frame `frame` px wide (#3171, Q3171.4 A). */
export const columnWidth = (frame: number, columns: number, gutter: number, margin: number): number =>
  columns > 0 ? (frame - 2 * margin - (columns - 1) * gutter) / columns : 0;
/** A shape on a stage: what it shows of its row's variable or style, and what is written under it. */
type ShapeKind = 'card' | 'ramp' | 'duration' | 'grid' | 'animation' | 'height' | 'square' | 'radius' | 'stroke' | 'opacity' | 'effect' | 'gradient';
interface Shape { kind: ShapeKind; row: SgRow; caption: string; /** How many share the stage: past nine, each is a little smaller. */ of?: number; /** A ramp's steps, or what the In use card is made of. */ rows?: readonly SgRow[]; /** A motion bar's share of the longest. */ share?: number }
/** One row: the part and type it is an instance of, its words, its layer's name, and what goes on its marks. */
interface Line { part: 'row' | 'specimen' | 'strip' | 'modes'; type?: RowType | SpecimenType | ModesType; words: Record<string, string | boolean>; name?: string; /** What a sample or a bar shows, so it is pinned to the mode its value is read in. */ row?: SgRow; /** What it stands for, and each of its places, by id: what a note on it is matched by. */ of: { id: string; slots?: readonly string[] }; draw?(h: SheetHost, marks: (SgNode | undefined)[]): void | Promise<void> }
/** `mode`: the color mode its stage is pinned to, by name, for the shadows drawn for a dark page. */
interface Block { key: string; title: string; line: string; mode?: string; surface?: 'inverse'; /** The stage's own space between its shapes, where many share a line. */ gap?: number; stage: Shape[]; rows: Line[] }

/** A row's token: a pattern with no style has a name alone. */
const idOf = (r: SgRow): string => r.variableId || r.name;
const modesIn = (r: SgRow): string[] => r.cells.map((c) => c.modeId);
/** What each layer drawn for a block stands for. A head, a stage and a block are their section's, by the group they draw. */
const standsFor = (t: SgTable, b: Block, x: Line | Shape | 'stage' | 'block'): Shown => {
  if (typeof x === 'string') return { kind: x, id: `${t.key}:${b.key}`, name: b.title };
  if ('caption' in x) return { kind: 'shape', id: idOf(x.row), name: x.row.name };
  // The Overview's type rows show styles the Type sheet shows too, and a style can leave the Overview alone, so they are a
  // kind of their own: a note on one is never moved to the other sheet (#6524's rows move by kind and token).
  const kind = x.part === 'strip' ? 'strip' : x.name === undefined ? 'head' : t.columns ? 'modes' : t.overview ? 'sample' : 'row';
  return { kind, id: kind === 'head' ? `${t.key}:${b.key}:${x.of.id}` : x.of.id, ...(x.of.slots ? { slots: x.of.slots } : {}), name: x.name ?? b.title };
};

/** A length in every mode it is drawn for: the first, and each other that differs, by its mode. */
const perMode = (cells: readonly SgCell[], text: (c: SgCell) => string = (c) => c.value): string => {
  const first = cells[0] && text(cells[0]);
  return [first ?? '—', ...cells.slice(1).filter((c) => text(c) !== first).map((c) => `${text(c)} on ${c.modeName}`)].join(', ');
};
const plain = (row: SgRow, name: string, value: string): Line => ({ part: 'row', type: 'plain', words: { Name: name, 'Value 1': value }, name: row.name, of: { id: idOf(row) } });

/** A color family's rows, under a head that names its modes. */
const swatchLines = (t: SgTable, rows: readonly { name: string; row: SgRow }[]): Line[] => {
  const one: Record<string, boolean> = t.modes.length < 2 ? { Second: false } : {};
  return [
    { part: 'row', type: 'head', words: { Name: '', 'Value 1': titled(t.modes[0]), 'Value 2': t.modes[1] ? titled(t.modes[1]) : '', ...one }, of: { id: 'head', slots: t.modes.map((m) => m.modeId) } },
    ...rows.map(({ name, row }): Line => {
      const type: RowType = row.display === 'text' || row.display === 'icon' || row.display === 'border' ? row.display : 'fill';
      return { part: 'row', type, name: row.name, of: { id: idOf(row), slots: modesIn(row) }, words: { Name: name, ...Object.fromEntries(row.cells.flatMap((c, i) => [[`Value ${i + 1}`, c.value], [`From ${i + 1}`, c.from ?? ''], [`Note ${i + 1}`, c.note ?? '']])), ...one },
        draw: (h, marks) => {
          const paint = h.paint(row.variableId);
          for (const i of row.cells.keys()) {
            const mark = marks[i];
            if (!mark || !paint) { h.unbound(`Type=${type}`); continue; }
            h.pin([mark], row.collectionId ?? t.collectionId, row.cells[i].modeId);
            if (type === 'border') mark.strokes = [paint]; else mark.fills = [paint];
            const on = row.display === 'default' ? null : h.groundOf(row, i), ground = on ? h.paint(on) : undefined;
            if (ground && mark.parent) mark.parent.fills = [ground];
          }
        } };
    }),
  ];
};
/** A Modes section's columns as rows can hold them: whole brands while they fit, and a brand with more modes than fit in parts. */
export const columnSets = (columns: readonly ModeColumn[]): ModeColumn[][] => {
  const brands: ModeColumn[][] = [], out: ModeColumn[][] = [];
  for (const c of columns) if (c.starts || !brands.length) brands.push([c]); else brands[brands.length - 1].push(c);
  for (const b of brands) {
    const last = out[out.length - 1];
    if (last && last.length + b.length <= MODE_SLOTS) last.push(...b);
    else for (let i = 0; i < b.length; i += MODE_SLOTS) out.push(b.slice(i, i + MODE_SLOTS));
  }
  return out;
};
/** A Modes section: a block for each family of roles, in each set of columns. */
const modeBlocks = (t: SgTable): Block[] => {
  const by = new Map<string, SgRow[]>();
  for (const r of t.rows) { const f = r.token.includes('/') ? r.token.split('/')[0] : ''; if (!by.has(f)) by.set(f, []); by.get(f)!.push(r); }
  const apart = t.key.endsWith('/brands'), sets = columnSets(t.columns!), shared = !apart && t.columns!.some((c) => c.brand);
  let from = 0;
  return sets.flatMap((cs, k) => {
    const at = from;
    from += cs.length;
    const off = Object.fromEntries(Array.from({ length: MODE_SLOTS }, (_, i) => [`Column ${i + 1}`, i < cs.length]).filter(([, on]) => !on)) as Record<string, boolean>;
    const slots = cs.map((c) => c.pins.map((p) => `${p.collectionId}=${p.modeId}`).join('+'));
    const heads = (f: (c: ModeColumn) => string): Record<string, string | boolean> => ({ Name: '', ...Object.fromEntries(cs.map((c, i) => [`Value ${i + 1}`, f(c)])), ...off });
    return [...by].map(([f, rows]): Block => ({ key: `${k ? `${k}:` : ''}${f}`, title: `${f ? cased(f) : t.title}${k ? `, ${apart ? listed([...new Set(cs.flatMap((c) => c.brand ?? []))]) : 'more modes'}` : ''}`,
      line: `${rows.length} ${rows.length === 1 ? 'role' : 'roles'}${apart ? ` that ${rows.length === 1 ? 'changes' : 'change'} with the brand` : shared ? ' the same in every brand' : ''}`, stage: [], rows: [
        ...(apart ? [{ part: 'modes', type: 'brands', words: heads((c) => (c.starts ? c.brand ?? '' : '')), of: { id: 'brands', slots } } as Line] : []), { part: 'modes', type: 'head', words: heads((c) => c.name), of: { id: 'head', slots } },
        ...rows.map((row): Line => {
          const cells = row.cells.slice(at, at + cs.length);
          return { part: 'modes', type: 'row', name: row.name, of: { id: idOf(row), slots }, words: { Name: row.token, ...Object.fromEntries(cells.flatMap((c, i) => [[`Value ${i + 1}`, c.value], ...(c.ink === 'white' ? [[`Black ${i + 1}`, false], [`White ${i + 1}`, true]] : [])])), ...off },
            draw: (h, marks) => {
              const paint = h.paint(row.variableId);
              for (const [i, c] of cells.entries()) {
                const mark = marks[i];
                if (!mark || !paint) { h.unbound('Type=row'); continue; }
                // The part's places stand for the first set of columns; a later set's are pinned row by row.
                for (const p of cs[i].pins) h.pin(k ? [mark.parent as SgNode, mark] : [mark], p.collectionId, p.modeId);
                mark.fills = c.sheer ? [...h.page, paint] : [paint];
              }
            } };
        })] }));
  });
};
/** A text style's row: the sample in the style, and its sizes and font; or in Latin and Arabic side by side. */
const styleLine = (row: SgRow, name: string): Line => {
  /** The line height a size is set on: said again for another mode only where it differs. */
  const lines = (c: SgCell): string | undefined => c.value.split(' / ')[1];
  const [latin, arabic] = [latinOf(row), arabicOf(row)], size = (cs: readonly SgCell[]): string => [cs[0].value, ...cs.slice(1).filter((c) => c.value !== cs[0].value).map((c) => `${lines(c) === lines(cs[0]) ? formatPx(c.num ?? 0) : c.value} on ${c.modeName}`)].join(', ');
  return { part: 'specimen', row, name: row.name, of: { id: idOf(row), slots: arabic.length ? ['latin', 'arabic'] : ['latin'] }, type: arabic.length ? 'scripts' : 'style',
    words: { Name: name, 'Value 1': size(latin), ...(arabic.length ? { 'Value 2': size(arabic) } : { 'From 1': `${latin[0].str ?? ''} ${latin[0].face ?? ''}`.trim() }) },
    draw: async (h, marks) => { for (const [i, c] of [latin[0], ...arabic.slice(0, 1)].entries()) await h.type(marks[i], row, c); } };
};
/** The most a bar is drawn at: four times its size, or the most that fits the row; 0 where one at its own size doesn't. */
const BAR_W = 1060;
const scaleOf = (rows: readonly SgRow[]): 0 | 1 | 2 | 4 => { const most = Math.max(0, ...rows.map((r) => r.cells[0]?.num ?? 0)); return most * 4 <= BAR_W ? 4 : most * 2 <= BAR_W ? 2 : most <= BAR_W ? 1 : 0; };
const barLine = (row: SgRow, scale: number): Line => ({ part: 'specimen', row, type: 'bar', name: row.name, of: { id: idOf(row) }, words: { Name: row.token, 'Value 1': perMode(row.cells), 'From 1': row.cells[0]?.rem ?? '' },
  draw: (h, marks) => {
    const shown = (row.cells[0]?.num ?? 0) <= 0 ? 0 : scale < 4 ? 1 : 2, halves = marks.filter((m): m is SgNode => !!m);
    for (const m of halves.slice(shown)) m.visible = false;
    if (shown) h.bar(halves.slice(0, shown), row, scale > 1);
  } });

/** A palette's strips: one, or more where it has more steps than a strip holds. */
const stripLines = (t: SgTable, mode: number): Line[] => {
  const out: Line[] = [];
  for (let at = 0; at < t.rows.length; at += STRIP_SLOTS) {
    const rows = t.rows.slice(at, at + STRIP_SLOTS);
    out.push({ part: 'strip', of: { id: sheetModes(t.modes)[mode].modeId, slots: rows.map(idOf) }, words: Object.fromEntries(Array.from({ length: STRIP_SLOTS }, (_, i) => [[`Step ${i + 1}`, rows[i]?.token ?? ''], [`Show ${i + 1}`, i < rows.length]]).flat() as [string, string | boolean][]), name: t.title,
      draw: (h, marks) => { if (t.modes.length > 1) h.pin(marks.slice(0, rows.length), t.collectionId, sheetModes(t.modes)[mode].modeId); for (const [i, row] of rows.entries()) { const mark = marks[i], paint = h.paint(row.variableId); if (mark && paint) mark.fills = [paint]; else h.unbound('_Docs-strip'); } } });
  }
  return out;
};
/** A grid style's numbers in words, each with the variable it comes from and anything the plan warns of. */
const gridWords = (r: SgRow): string => {
  const [cols, gutter, margin, each, max] = r.extra ?? [];
  const chips = (x: typeof cols, all: boolean): string => { const parts = (x?.alias ?? '').split(' · ').filter((p) => p && (all || p.startsWith('⚠'))).map((p) => (p.includes('/') ? stepOf(p) : p)); return parts.length ? ` (${parts.join(', ')})` : ''; };
  return [`From ${r.cells[0].value}`, `${cols.value} columns${chips(cols, false)}`, `gutter ${gutter.value}${chips(gutter, true)}`, `margin ${margin.value}${chips(margin, true)}`, `each column ${each.value.replace('\n', ' ')}`, `content up to ${max.value}`].join(', ');
};

/** A section of the Overview: one block, or two for the card on both surfaces. */
const overviewBlocks = (t: SgTable): Block[] => {
  const [title, line] = OVERVIEW_WORDS[t.overview!];
  const block = (more: Partial<Block>): Block => ({ key: '', title, line, stage: [], rows: [], ...more });
  const family = (r: SgRow): string => r.name.split('/').slice(-2)[0];
  const num = (r: SgRow): number => r.cells[0]?.num ?? 0;
  switch (t.overview) {
    case 'use': {
      const has = (end: string): SgRow | undefined => t.rows.find((r) => r.name === end || r.name.endsWith(`/${end}`));
      const on = (ground: SgRow, caption: string): Shape[] => [{ kind: 'card', row: ground, caption, rows: t.rows }];
      const inverse = has('color/inverse/background/secondary');
      return [block({ stage: on(has('color/foreground/raised')!, 'On the page') }),
        ...(inverse ? [block({ key: 'inverse', title: `${title}, inverse`, line: 'The same card on the inverse surface.', surface: 'inverse', stage: on(inverse, 'On the inverse surface') })] : [])];
    }
    case 'palette': {
      const by = new Map<string, SgRow[]>();
      for (const r of t.rows) { if (!by.has(family(r))) by.set(family(r), []); by.get(family(r))!.push(r); }
      return [block({ stage: [...by].map(([f, rows]) => ({ kind: 'ramp', row: rows[0], rows, caption: rows[0].family ?? f })) })];
    }
    case 'type': return [block({ rows: [
      ...(t.rows.some((r) => arabicOf(r).length) ? [{ part: 'specimen', type: 'scripts-head', words: { Name: '', 'Value 1': 'Latin', 'Value 2': 'Arabic' }, of: { id: 'scripts-head', slots: ['latin', 'arabic'] } } as Line] : []),
      ...t.rows.map((r) => styleLine(r, cased(r.token.split('/')[0])))] })];
    // One line of them, smallest first, as the drawing has it.
    case 'space': return [block({ gap: 28, stage: t.rows.map((row) => ({ kind: 'square', row, caption: trimNum(num(row), 2) })) })];
    case 'shape': return [block({ stage: t.rows.map((row) => ({ kind: 'radius', row, of: t.rows.length, caption: row.token })) })];
    case 'depth': return [block({ stage: t.rows.map((row) => ({ kind: 'effect', row, caption: row.token.split('/').pop()! })) })];
    default: {
      const most = Math.max(...t.rows.map(num));
      return [block({ stage: t.rows.map((row) => ({ kind: 'duration', row, share: num(row) / most, caption: `${row.token} · ${row.cells[0].value}` })) })];
    }
  }
};
/** A table's blocks: itself, or one per group for a table whose every token has a group of its own (Interactive's Primary,
 *  Neutral and Destructive, the text styles' Display and Title, the shadows for a dark page). */
const blocksOf = (t: SgTable): Block[] => {
  if (t.columns) return modeBlocks(t);
  if (t.overview) return overviewBlocks(t);
  const root = t.key.split('|')[2] ?? '', path = t.path ?? (/^(typography|shadow|gradient)$/.test(t.type) ? root : root.split('/').slice(1).join('/'));
  const line = (n: number, noun: string, under = ''): string => `${[path, under].filter(Boolean).map((p) => `${p}/`).join('')}${path || under ? '… · ' : ''}${n} ${n === 1 ? noun : `${noun}s`}`;
  const grouped = (): [string, { name: string; row: SgRow }[]][] => {
    const by = new Map<string, { name: string; row: SgRow }[]>();
    for (const row of t.rows) {
      const [g, ...rest] = row.token.split('/'), k = rest.length ? g : '';
      if (!by.has(k)) by.set(k, []);
      by.get(k)!.push({ name: k ? rest.join('/') : g, row });
    }
    return [...by];
  };
  const whole = (noun: string, stage: Shape[], rows: Line[], more = ''): Block[] => [{ key: '', title: t.title, line: `${line(t.rows.length, noun)}${more}`, stage, rows }];
  const px = (r: SgRow): string => perMode(r.cells, (c) => trimNum(c.num ?? 0, 2));
  if (t.type === 'color' && t.kind === 'primitive') return sheetModes(t.modes).map((m, i, all) => ({ key: all.length > 1 ? m.name : '', title: all.length > 1 ? `${t.title}, ${titled(m)}` : t.title, line: line(t.rows.length, 'step'), stage: [], rows: stripLines(t, i) }));
  if (t.type === 'grid') return whole('style', t.rows.map((row) => ({ kind: 'grid', row, caption: `${row.token} · ${row.cells[0].value}` })), t.rows.map((row) => plain(row, row.token, gridWords(row))), ' · drawn at an eighth of their size');
  if (t.type === 'animation') return whole('pattern', t.rows.filter((r) => r.variableId).map((row) => ({ kind: 'animation', row, caption: row.token })),
    t.rows.map((row) => plain(row, row.token, [row.extra?.[1].value, `${row.variableId ? 'Plays ' : ''}${row.cells[0].value}.`, `Reduced motion: ${row.extra?.[0].value ?? '—'}`].filter(Boolean).join(' '))), t.rows.some((r) => !r.variableId) ? ' · a pattern with no card is one Figma can’t hold as a style' : '');
  if (t.type === 'color') return t.path?.endsWith('/interactive')
    ? grouped().map(([g, rows]) => ({ key: g, title: g ? `${t.title}, ${g}` : t.title, line: line(rows.length, 'role', g), stage: [], rows: swatchLines(t, rows) }))
    : whole('role', [], swatchLines(t, t.rows.map((row) => ({ name: row.token, row }))));
  if (t.type === 'typography') return grouped().map(([g, rows]) => ({ key: g, title: g ? cased(g.replace(/[-_]/g, ' ')) : t.title, line: line(rows.length, 'style', g), stage: [], rows: [
    ...(rows.some(({ row }) => arabicOf(row).length) ? [{ part: 'specimen', type: 'scripts-head', words: { Name: '', 'Value 1': 'Latin', 'Value 2': 'Arabic' }, of: { id: 'scripts-head', slots: ['latin', 'arabic'] } } as Line] : []), ...rows.map(({ name, row }) => styleLine(row, name))] }));
  // Its columns after the first hold one line per layer or stop, in the style's order.
  const layers = (r: SgRow): string => { const cols = [r.cells[0].value, ...(r.extra ?? []).map((x) => x.value)].map((v) => v.split('\n')); return cols[0].map((_, i) => cols.map((c) => c[i]).filter((v) => v && v !== '—').join(' ')).join('; '); };
  if (t.type === 'shadow') return grouped().map(([g, rows]) => {
    const mode = /^shadow-(.+)$/.exec(g)?.[1];
    return { key: g, title: g === 'shadow' ? 'Depth' : mode ? `Depth, ${mode}` : g ? cased(g.replace(/[-_]/g, ' ')) : 'Other effects', line: line(rows.length, 'style', g), ...(mode ? { mode } : {}),
      stage: rows.map(({ name, row }) => ({ kind: 'effect', row, caption: name })), rows: rows.map(({ name, row }) => plain(row, name, layers(row))) };
  });
  if (t.type === 'gradient') return whole('style', t.rows.map((row) => ({ kind: 'gradient', row, caption: row.token })), t.rows.map((row) => plain(row, row.token,
    `${row.cells[0].value}: ${(row.extra?.[0].value ?? '').split('\n').map((at, i) => [row.extra![1].value.split('\n')[i], stepOf((row.extra![2]?.value.split('\n')[i] ?? '').replace(/^—$/, '')), `at ${at}`].filter(Boolean).join(' ')).join(', ')}`)));
  const kind = t.rows[0]?.specimen?.kind, staged = (k: ShapeKind, name: (r: SgRow) => string = (r) => r.token): Shape[] => t.rows.map((row) => ({ kind: k, row, of: t.rows.length, caption: k === 'opacity' ? row.cells[0].value : `${name(row)} · ${px(row)}` }));
  if (t.shape === 'height') return [{ key: '', title: t.title, line: `${path}/… · the height of buttons and fields`, stage: staged('height', (r) => r.token.replace(/\/height$/, '')), rows: [] }];
  if (t.shape === 'square') return whole('size', staged('square'), []);
  if (kind === 'radius' && t.rows.every((r) => r.specimen?.kind === 'radius')) return whole('step', staged('radius'), []);
  if (kind === 'stroke') return whole('width', staged('stroke', (r) => r.token.replace(/^border-width\//, '')), []);
  if (kind === 'opacity') return whole('step', staged('opacity'), []);
  if (kind === 'font') {
    // A line height or a letter spacing is a share of the size, which one line of sample can't show.
    const share = t.type === 'lineHeight' || t.type === 'letterSpacing';
    return whole(t.type === 'fontWeight' ? 'weight' : t.type === 'fontFamily' ? 'font' : t.type === 'fontSize' ? 'size' : 'step', [], t.rows.map((row) => (share ? plain(row, row.token, perMode(row.cells)) : {
      part: 'specimen', row, type: 'style', name: row.name, of: { id: idOf(row) }, words: { Name: row.token, 'Value 1': perMode(row.cells), 'From 1': row.cells[0]?.from ?? '' }, draw: (h, marks) => h.type(marks[0], row, row.cells[0]) })));
  }
  const scale = scaleOf(t.rows);
  if (!scale) return whole('width', [], t.rows.map((r) => plain(r, r.token, `${perMode(r.cells)}${r.cells[0]?.rem ? ` · ${r.cells[0].rem}` : ''}`)));
  return whole(path === 'space' || t.kind === 'primitive' ? 'step' : 'size', [], t.rows.map((r) => barLine(r, scale)), scale === 4 ? ' · bars at four times their size' : scale === 2 ? ' · bars at twice their size' : ' · bars at their own size');
};
/** The parts a run's sections are drawn with, beyond the header, the section's title and the notes' text. */
export const partsFor = (tables: readonly SgTable[]): DocsPart[] => {
  const blocks = tables.flatMap(blocksOf);
  return [...new Set(blocks.flatMap((b): DocsPart[] => [...b.rows.map((r) => r.part), ...(b.stage.length ? ['stage', 'example'] as const : [])]))];
};

export interface SheetHost {
  createFrame(): SgNode;
  /** Note an instance as this table's, so one Figma refuses partway takes it back (#5940). */
  made(n: SgNode): SgNode;
  /** What this table has made so far is whole, and stays whatever is refused next. */
  whole(): void;
  parts: DocsPartsResult['parts'];
  /** Load a layer's font; false, with the miss named, where the host won't. */
  ensureFont(f: unknown): Promise<boolean>;
  /** A paint bound to the variable; undefined where the file has none by that id. */
  paint(variableId: string): unknown;
  /** The variable a mark stands on, or null for the page's own color. */
  groundOf(row: SgRow, i: number): string | null;
  /** The sheet's own fill. */
  page: unknown[];
  record(n: SgNode, part: string): void;
  part(n: SgNode): string;
  /** Whether a person put a note, link, lock or the like on it or in it; `alone`, on it. */
  noted(n: SgNode, alone?: boolean): boolean;
  /** A short stand-in for a text, to tell whether it changed. */
  hash(s: string): string;
  /** Whether a section still reads as it did when it was last drawn (#6896). */
  asLeft(wrap: SgNode): Promise<boolean>;
  yieldTo(): Promise<void>;
  miss(m: string): void;
  /** Milliseconds by step, for the console's line: `rows` to make them, `paint`, `words`, `wait` for Figma. */
  spent: Record<string, number>;
  /** A color with nothing to paint it on. */
  unbound(member: string): void;
  /** Set a sample in the row's text style, or in the one property its variable is for, as it is in this cell. */
  type(n: SgNode | undefined, row: SgRow, cell: SgCell): Promise<void>;
  /** Pin marks to a mode of a collection, before they are painted (#6685): the open file can go on showing a mark in the mode it
   *  was painted in, where the mode is only its parent's. The file holds the right
   *  color, and closing and opening it shows it; that a pin of its own is enough has not been seen in Figma. */
  pin(marks: readonly (SgNode | undefined)[], collectionId: string, modeId: string): void;
  /** Play the row's animation style on a card. */
  play(n: SgNode, row: SgRow): void;
  /** Make each of a bar's parts as wide as its variable, or twice as wide. */
  bar(parts: readonly SgNode[], row: SgRow, twice: boolean): void;
  /** Bind a shape's fields to its row's variable. */
  bind(n: SgNode, fields: readonly string[], row: SgRow, what: string): void;
  /** Put the row's effect or paint style on a shape. */
  style(n: SgNode, kind: 'effect' | 'gradient', row: SgRow): Promise<void>;
  /** A paint bound to a role by the end of its name; a plain gray where the file has none. */
  role(name: string): unknown;
  /** The links added in Dev Mode to the layers on this one's page, by layer id: read once a run. */
  devLinks(n: SgNode): Promise<ReadonlyMap<string, readonly { url: string; name?: string }[]>>;
  /** An instance of the file's set for this component, at `axes` over its default, with `label` where given; null where the
   *  file has no set Prism3 built under that name. */
  live(set: string, axes: Readonly<Record<string, string>>, label?: string): Promise<SgNode | null>;
  /** The color collection's mode of this name, to pin a stage to. */
  modeNamed(name: string): { collection: unknown; modeId: string } | null;
}

export const sheetWriter = (h: SheetHost) => {
  const kids = (n: SgNode): SgNode[] => (n.children ?? []) as SgNode[];
  const lay = (f: SgNode, dir: 'HORIZONTAL' | 'VERTICAL', gap: number, width: number): void => {
    f.layoutMode = dir;
    f.itemSpacing = gap;
    f.layoutSizingHorizontal = 'FIXED';
    f.resize?.(width, 1);
    f.layoutSizingVertical = 'HUG';
  };
  const frame = (name: string, part: string): SgNode => { const f = h.createFrame(); f.name = name; f.fills = []; h.record(f, part); return f; };
  /** Fonts are read off the component once: every instance of it is set in the same. */
  const ready = new Map<unknown, Promise<boolean>>();
  const fontsOf = (main: SgNode): Promise<boolean> => {
    if (!ready.has(main)) ready.set(main, Promise.all(((main.findAll?.((n) => n.type === 'TEXT') ?? []) as SgNode[]).map((n) => h.ensureFont(n.fontName))).then((r) => r.every(Boolean)));
    return ready.get(main)!;
  };
  const timed = <T>(step: string, f: () => T): T => { const at = Date.now(), r = f(); h.spent[step] = (h.spent[step] ?? 0) + Date.now() - at; return r; };
  /** A fresh instance's words, in one call. `keys`: its properties' names, where they are known. */
  const fill = (inst: SgNode, words: Record<string, string | boolean>, keys = Object.keys(inst.componentProperties ?? {})): void => {
    const props: Record<string, string | boolean> = {};
    for (const [name, v] of Object.entries(words)) {
      const k = keys.find((x) => x === name || x.startsWith(`${name}#`));
      if (k) props[k] = v; else h.miss(`${String(inst.name)} has no ${name} property`);
    }
    inst.setProperties?.(props);
  };
  /** Words written into an instance that stays from run to run: only those that still read as Prism3 last wrote them. */
  const write = (inst: SgNode, words: Record<string, string>): void => {
    const was = wroteIn(inst), now = wordsIn(inst);
    const ours = Object.entries(words).filter(([k]) => !(k in was) || now[k] === was[k]), due = ours.filter(([k, v]) => now[k] !== v);
    if (due.length) fill(inst, Object.fromEntries(due));
    if (ours.some(([k, v]) => was[k] !== v)) writeRecord(inst, WORDS_KEY, JSON.stringify({ ...was, ...Object.fromEntries(ours) }));
  };
  const instance = async (part: 'header' | 'section' | 'text', kind: string): Promise<SgNode | null> => {
    const main = h.parts[part] as SgNode | undefined;
    if (!main?.createInstance || !await fontsOf(main)) return null;
    if (part !== 'section') followWidth(main as unknown as PartNode);
    const i = h.made(main.createInstance() as SgNode);
    h.record(i, kind);
    return i;
  };

  /** The texts of a sheet's notes or of the card: Prism3's refreshed, each found by the title it was given, one it never had added, and
   *  one that no longer applies taken out while nobody changed it or put anything on it (`isTheirs`). The frame records which it had, so a text a
   *  designer deleted stays deleted. */
  const texts = async (column: SgNode, want: readonly (readonly [string, string])[]): Promise<void> => {
    const were = readRecord(column, WORDS_KEY), had = were.split('|').filter(Boolean);
    const over = kids(column).filter((k) => { const title = wroteIn(k).Title; return !!title && !want.some(([t]) => t === title); });
    // #7110: one somebody put a note or a link on, or restyled, is theirs, as one they reworded is.
    const dev = over.length ? await h.devLinks(column) : new Map<string, never[]>();
    for (const k of over) if (!isTheirs(k, dev)) { const title = wroteIn(k).Title!; k.remove?.(); had.splice(had.indexOf(title), 1); }
    for (const [Title, Description] of want) {
      const mine = kids(column).filter((t) => wroteIn(t).Title === Title), t = mine.length || had.includes(Title) ? null : await instance('text', 'text');
      for (const k of t ? [t] : mine) write(k, { Title, Description });
      if (t) { column.appendChild?.(t); t.layoutSizingHorizontal = 'FILL'; had.push(Title); }
    }
    if (had.join('|') !== were) writeRecord(column, WORDS_KEY, had.join('|'));
  };

  const padded = (f: SgNode, top: number, bottom: number): void => { f.paddingTop = top; f.paddingRight = SHEET_PAD; f.paddingBottom = bottom; f.paddingLeft = SHEET_PAD; };
  /** The two notes' frame, put under the header. */
  const notesIn = (sheet: SgNode): SgNode => {
    const f = frame('Notes', 'notes');
    sheet.insertChild?.(kids(sheet).findIndex((n) => h.part(n) === 'group-header') + 1, f);
    padded(f, SHEET_PAD, 0);
    lay(f, 'HORIZONTAL', SHEET_PAD, SHEET_W);
    return f;
  };
  /** What a person did to a text Prism3 wrote: anything but the words and sizes Prism3 gives it. */
  const isTheirs = (n: SgNode, dev: ReadonlyMap<string, readonly { url: string; name?: string }[]>): boolean => !wroteIn(n).Title || !asWritten(n) || h.noted(n) || carries(n, dev) || restyled(n);
  /** Lay a sheet out as this build does, whatever an earlier one or a closed run left: the side column goes with the texts
   *  Prism3 wrote in it, and what a person wrote, changed or put there stays, in its own frame under the notes; so does a column
   *  they changed, whole. The widths go last. A width somebody changed is left. Gives whether anything of a person's was kept. */
  const relay = async (sheet: SgNode): Promise<boolean> => {
    const body = kids(sheet).find((n) => h.part(n) === 'body'), column = body && kids(body).find((n) => h.part(n) === 'column');
    let kept = false;
    if (column) {
      const dev = await h.devLinks(sheet);
      // A column somebody changed stays whole, with the texts in it.
      const whole = columnChanged(column) || h.noted(column, true) || dev.has(String(column.id));
      for (const k of whole ? [] : kids(column).slice()) if (!isTheirs(k, dev)) k.remove?.();
      kept = whole || kids(column).length > 0;
      if (!kept) column.remove?.();
      else {
        sheet.insertChild?.(kids(sheet).indexOf(body), column);
        if (![column.paddingTop, column.paddingRight, column.paddingBottom, column.paddingLeft].some(Number)) padded(column, SHEET_PAD, 0);
        column.resize?.(CARD_W, Number(column.height) || 1);
        // Figma takes HUG only on auto layout, and a column a person turned it off on stays as they have it.
        if (column.layoutMode !== 'NONE') column.layoutSizingVertical = 'HUG';
      }
    }
    const header = kids(sheet).find((n) => h.part(n) === 'group-header');
    if (header?.type === 'INSTANCE') {
      const main = await header.getMainComponentAsync?.() as SgNode | null | undefined;
      if (main && await fontsOf(main)) followWidth(main as unknown as PartNode);
    }
    // Figma hugs and fills in auto layout alone, which a person can turn off on either.
    for (const f of [body, sheet]) if (f && Math.abs(Number(f.width) - FORMER_SHEET_W) < 0.5) { f.resize?.(SHEET_W, Number(f.height) || 1); if (f.layoutMode !== 'NONE') f.layoutSizingVertical = 'HUG'; }
    if (header && sheet.layoutMode !== 'NONE' && header.layoutSizingHorizontal !== 'FILL') header.layoutSizingHorizontal = 'FILL';
    return kept;
  };
  /** The card: found or new, its texts filled in. The caller marks and places it. */
  const card = async (had: SgNode | null, words: readonly (readonly [string, string])[], put: (f: SgNode) => void): Promise<SgNode> => {
    const f = had ?? h.createFrame();
    if (!had) {
      f.name = 'How to read these';
      f.fills = h.page;
      f.clipsContent = false;
      padded(f, SHEET_PAD, SHEET_PAD);
      lay(f, 'VERTICAL', 48, CARD_W);
      put(f);
    }
    await texts(f, words);
    return f;
  };

  /** A new sheet's layers: the header, its notes and the empty sections. The caller names, marks and places it. */
  const build = async (id: string, tables: readonly SgTable[]): Promise<{ frame: SgNode; sections: SgNode }> => {
    const f = h.createFrame();
    f.fills = h.page;
    f.clipsContent = false;
    const front = id === OVERVIEW_GROUP, width = front ? OVERVIEW_W : SHEET_W;
    lay(f, 'VERTICAL', 0, width);
    const header = await instance('header', 'group-header');
    if (header) { f.appendChild?.(header); header.layoutSizingHorizontal = 'FILL'; }
    if (!front) await texts(notesIn(f), notesOf(id, tables));
    const body = frame('Body', 'body'), sections = frame('Sections', 'guides');
    f.appendChild?.(body);
    if (front) {
      const column = frame('Notes', 'notes');
      body.appendChild?.(column);
      lay(column, 'VERTICAL', 48, OVERVIEW_COLUMN_W);
      await texts(column, notesOf(id, tables));
    }
    body.appendChild?.(sections);
    lay(sections, 'VERTICAL', SECTION_GAP, SECTION_W);
    padded(body, SHEET_PAD, SHEET_PAD);
    lay(body, 'HORIZONTAL', SHEET_PAD, width);
    return { frame: f, sections };
  };

  /** The header's words, and a tab for each sheet beside this one, its own marked; its notes; and, for a sheet not marked
   *  `SHEET_LOOK`, the layout, which the caller marks once the row is whole. Gives whether a person's work left the column. */
  const head = async (sheet: SgNode, title: string, id: string, brand: string, tabs: readonly string[], tables: readonly SgTable[]): Promise<boolean> => {
    // The Overview's note is in its column, and no earlier build laid it out another way.
    const front = id === OVERVIEW_GROUP, holder = front ? kids(sheet).find((n) => h.part(n) === 'body') : sheet;
    const laid = front || readRecord(sheet, LOOK_KEY) === SHEET_LOOK, notes = (holder && kids(holder).find((n) => h.part(n) === 'notes')) ?? (laid ? null : notesIn(sheet));
    if (notes) await texts(notes, notesOf(id, tables));
    const kept = !laid && await relay(sheet);
    headWords(sheet, title, id, brand, tabs, tables);
    await fitTabs(sheet);
    return kept;
  };
  /** A header's tabs on one line: the gap between them is the part's own where they fit at it, and closes up where they
   *  don't, by what the tabs measure in the brand's font. Where even the gap inside a tab wouldn't do, they wrap as before. */
  const fitTabs = async (sheet: SgNode): Promise<void> => {
    const header = kids(sheet).find((n) => h.part(n) === 'group-header');
    const barOf = (n: SgNode | null | undefined): SgNode | null => (n?.findOne?.((k) => k.name === 'Tabs') as SgNode | null | undefined) ?? null;
    const bar = barOf(header), main = header?.type === 'INSTANCE' ? await header.getMainComponentAsync?.() as SgNode | null | undefined : null, its = barOf(main);
    if (!bar || !its) return;
    const shown = kids(bar).filter((t) => t.visible !== false), row = bar.parent as SgNode, usual = Number(its.itemSpacing) || 0;
    const room = Number(sheet.width) - (Number(row.paddingLeft) || 0) - (Number(row.paddingRight) || 0);
    const fit = shown.length > 1 ? Math.floor((room - shown.reduce((n, t) => n + Number(t.width), 0)) / (shown.length - 1)) : usual;
    const gap = fit < usual && fit >= (Number(shown[0]?.itemSpacing) || 0) ? fit : usual;
    // A host that keeps the gap leaves the tabs to wrap.
    if (bar.itemSpacing !== gap) try { bar.itemSpacing = gap; } catch { /* wraps */ }
  };
  const headWords = (sheet: SgNode, title: string, id: string, brand: string, tabs: readonly string[], tables: readonly SgTable[]): void => {
    const header = kids(sheet).find((n) => h.part(n) === 'group-header');
    if (!header) return;
    const names = tabs.slice(0, TAB_SLOTS);
    write(header, { Path: `${brand ? `${brand} / ` : ''}Style guides /`, Here: title, Brand: brand, Title: title, Description: ledeOf(id, tables, brand), ...Object.fromEntries(names.map((t, i) => [`Tab ${i + 1} name`, t])) });
    const find = (name: string): SgNode | null => header.findOne?.((n) => n.name === name) as SgNode | null;
    for (let i = 0; i < TAB_SLOTS; i++) {
      const tab = find(`Tab ${i + 1}`), here = names[i] === title;
      if (!tab) continue;
      if (tab.visible !== (i < names.length)) tab.visible = i < names.length;
      for (const n of i < names.length ? kids(tab) : []) if (n.type === 'TEXT') n.fills = find(here ? 'Here' : 'Path')?.fills; else if (n.visible !== here) n.visible = here;
    }
  };

  /** A grid style at an eighth of its size: plain frames, as wide as its breakpoint, the content's widest shaded and each
   *  column in the style's own color. */
  const gridOf = (row: SgRow): SgNode => {
    const g = row.specimen as Extract<SgRow['specimen'], { kind: 'grid' }>, S = GRID_SPECIMEN_SCALE, H = 34;
    const paint = (c: { r: number; g: number; b: number; a?: number }): unknown[] => [{ type: 'SOLID', visible: true, opacity: c.a ?? 1, blendMode: 'NORMAL', color: { r: c.r, g: c.g, b: c.b } }];
    const box = (name: string, w: number, fills: unknown): SgNode => { const f = h.createFrame(); f.name = name; f.fills = fills; f.resize?.(Math.max(0.5, w), H); return f; };
    const frame = box('Shape', Math.max(1, g.frame * S), [h.role('color/background/primary')]);
    frame.strokes = [h.role('color/border/primary')]; frame.strokeWeight = 1; frame.strokeAlign = 'INSIDE'; frame.clipsContent = true;
    const put = (name: string, x: number, w: number, fills: unknown): void => { const f = box(name, w * S, fills); frame.appendChild?.(f); if (Number.isFinite(x)) { f.x = x * S; f.y = 0; } };
    if (g.cap !== null && g.frame > g.cap) put('Content cap', (g.frame - g.cap) / 2, g.cap, paint({ r: 47 / 255, g: 91 / 255, b: 211 / 255, a: 0.14 }));
    const cw = columnWidth(g.frame, g.columns, g.gutter, g.margin);
    for (let i = 0; i < g.columns; i++) put(`Column ${i + 1}`, g.margin + i * (cw + g.gutter), cw, paint(g.color ?? { r: 1, g: 0, b: 0, a: 0.1 }));
    return frame;
  };
  /** A palette in one line, each step a part of it bound to its variable, the brand's own colors taller. */
  const rampOf = ({ row, rows = [] }: Shape, place: (f: SgNode) => void): void => {
    const f = h.createFrame(), tall = /(\/|-)(primary|accent|secondary)[^/]*\/[^/]+$/.test(row.name) ? RAMP.brand : RAMP.plain;
    f.name = 'Shape';
    f.fills = [];
    place(f);
    lay(f, 'HORIZONTAL', 0, STAGE_W);
    f.clipsContent = true;
    f.cornerRadius = 8;
    f.strokes = [h.role('color/border/secondary')];
    f.strokeWeight = 1;
    f.strokeAlign = 'OUTSIDE';
    for (const step of rows) {
      const chip = h.createFrame(), paint = h.paint(step.variableId);
      chip.name = step.name;
      f.appendChild?.(chip);
      chip.resize?.(STAGE_W / rows.length, tall);
      if (paint) chip.fills = [paint]; else h.unbound('_Docs-example');
    }
  };
  /** How long one movement lasts, as a bar in proportion to the longest, on a line of its own. */
  const barOf = ({ share = 0 }: Shape, place: (f: SgNode) => void): void => {
    const f = h.createFrame(), bar = h.createFrame();
    f.name = 'Shape';
    f.fills = [];
    place(f);
    lay(f, 'HORIZONTAL', 0, STAGE_W);
    bar.name = 'Bar';
    f.appendChild?.(bar);
    bar.resize?.(Math.max(1, share * MOTION_W), 16);
    bar.cornerRadius = 8;
    bar.fills = [h.role('color/interactive/primary/fill/rest')];
  };
  /** A card of the brand's own surface, corners, shadow and type, with its components where the file has them. The inverse
   *  one holds what has an inverse look of its own: the text and the buttons. */
  const useCard = async ({ row: ground, rows = [] }: Shape, place: (f: SgNode) => void): Promise<void> => {
    const inverse = /(^|\/)inverse\//.test(ground.name), ink = inverse ? 'color/inverse/text' : 'color/text';
    const f = h.createFrame();
    f.name = 'Shape';
    place(f);
    lay(f, 'VERTICAL', 16, USE_W);
    f.clipsContent = false;
    f.paddingTop = 32; f.paddingRight = 32; f.paddingBottom = 32; f.paddingLeft = 32;
    f.fills = [h.role(inverse ? 'color/inverse/background/secondary' : 'color/foreground/raised')];
    const corner = rows.find((r) => r.specimen?.kind === 'radius'), shadow = rows.find((r) => r.specimen?.kind === 'effect'), voice = rows.find((r) => r.specimen?.kind === 'style');
    if (corner) h.bind(f, ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius'], corner, 'radius');
    if (shadow) await h.style(f, 'effect', shadow);
    const badge = inverse ? null : await h.live('badge', {}, CARD_COPY.badge);
    if (badge) f.appendChild?.(badge);
    const words = await instance('text', 'text');
    if (words) {
      f.appendChild?.(words);
      words.layoutSizingHorizontal = 'FILL';
      fill(words, { Title: CARD_COPY.title, Description: CARD_COPY.body });
      const title = words.findOne?.((n) => n.name === 'Title') as SgNode | null, body = words.findOne?.((n) => n.name === 'Description') as SgNode | null;
      if (title && voice) {
        const cell = latinOf(voice)[0];
        h.pin([title], voice.collectionId!, cell.modeId);
        await h.type(title, voice, cell);
      }
      if (title) title.fills = [h.role(`${ink}/primary`)];
      if (body) body.fills = [h.role(`${ink}/secondary`)];
    }
    const divider = inverse ? null : await h.live('divider', {});
    if (divider) { f.appendChild?.(divider); divider.layoutSizingHorizontal = 'FILL'; }
    const buttons: SgNode[] = [];
    for (const [appearance, label] of [['filled', CARD_COPY.primary], ['outline', CARD_COPY.secondary]] as const) {
      const b = await h.live('button', { appearance, surface: inverse ? 'inverse' : 'default' }, label);
      if (b) buttons.push(b);
    }
    if (!buttons.length) return;
    const line = frame('Buttons', 'buttons');
    f.appendChild?.(line);
    lay(line, 'HORIZONTAL', 12, USE_W - 64);
    for (const b of buttons) line.appendChild?.(b);
  };
  /** A shape, bound to what it shows, and put where it stands (`place`) before it is painted or bound (#6685). It is a frame of the sheet's own, not in an instance, so its size can be bound. */
  const shapeOf = async (shape: Shape, place: (f: SgNode) => void): Promise<void> => {
    const { kind, row, of = 1 } = shape;
    if (kind === 'grid') { place(gridOf(row)); return; }
    if (kind === 'ramp') { rampOf(shape, place); return; }
    if (kind === 'duration') { barOf(shape, place); return; }
    if (kind === 'card') { await useCard(shape, place); return; }
    // As wide as the drawing has it, or as wide as lets a line of them fit the stage.
    const side = Math.max(64, Math.min(120, Math.floor((SECTION_W - 80 + 48) / of) - 48));
    const f = h.createFrame(), size = Math.max(0.01, row.cells[0]?.num ?? 0);
    f.name = 'Shape';
    place(f);
    const [w, tall] = kind === 'height' ? [120, size] : kind === 'square' ? [size, size] : kind === 'effect' ? [160, 120] : kind === 'gradient' ? [240, 120] : [side, side];
    f.resize?.(w, tall);
    f.fills = [h.role(kind === 'radius' || kind === 'stroke' || kind === 'effect' || kind === 'animation' ? 'color/foreground/raised' : 'color/foreground/brand')];
    if (kind === 'radius' || kind === 'stroke' || kind === 'animation') { f.strokes = [h.role('color/border/brand')]; f.strokeWeight = 2; f.strokeAlign = 'INSIDE'; }
    if (kind === 'height') h.bind(f, ['height'], row, 'height');
    else if (kind === 'square') h.bind(f, ['width', 'height'], row, 'size');
    else if (kind === 'radius') h.bind(f, ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius'], row, 'radius');
    else if (kind === 'stroke') h.bind(f, ['strokeWeight'], row, 'border width');
    else if (kind === 'opacity') h.bind(f, ['opacity'], row, 'opacity');
    else { f.cornerRadius = 8; if (kind === 'animation') h.play(f, row); else await h.style(f, kind, row); }
  };
  /** What the sections drawn so far this run hold, for a note whose token now has its row in one of them. */
  const drawnSoFar: Drawn[] = [], given = new Set<string>();
  /** A note whose token's row is in a section still to come, where that one's own notes wait for this section in turn. The old
   *  block it is on stays beside the new ones until it is written there, so a run that ends between the two loses nothing. */
  let waiting: { c: Carried; block: SgNode; wrap: SgNode; /** Whether somebody has typed on it since it was drawn. */ typed(): boolean; /** Its section's frame in Earlier docs. */ aside(unsure: boolean): Promise<SgNode>; /** The heading it gave to the new block. */ heading(): SgNode | undefined }[] = [];
  /** The old blocks now in Earlier docs, which stay there. */
  const keptAside = new Set<SgNode>();
  /** The sections a block that waited has since gone from. */
  const settled = new Set<SgNode>();
  const notKept: NotKept[] = [];
  /** Give a block kept aside a copy of its heading, which is on the new one. */
  const headTo = (block: SgNode, heading: SgNode): void => { const c = heading.removed ? undefined : (heading as { clone?(): SgNode }).clone?.(); if (c) block.insertChild?.(0, h.made(c)); };
  /** Draw a table's blocks into its section, in place of the ones there. Each new block is filled hidden, and the old ones
   *  go only once every new one is done, so a draw that fails leaves the old rows. Notes and links on the old rows are
   *  written onto the new ones before that (#6524). `next`: the tables still to draw; `refused`: the ones Figma refused;
   *  `outside`: the ones on the page that this run doesn't draw.
   *  Where a row with a note has moved to one of `next`, it draws nothing and gives back false, so that one is drawn first;
   *  `now`: it was put off once already. `names`: each token's name when the old rows were drawn. `aside`: a frame in Earlier docs,
   *  which the old rows go into in place of going, where somebody typed on one, or (`unsure`) where that can't be told (#6896). */
  const section = async (wrap: SgNode, t: SgTable, { next, refused, outside, now, names, aside }: { next: readonly SgTable[]; refused: readonly SgTable[]; outside: readonly SgTable[]; now: boolean; names: Readonly<Record<string, { name: string }>>; aside(unsure: boolean): Promise<SgNode> }): Promise<boolean> => {
    // A block marked `filling` is one an earlier run was stopped in.
    for (const k of kids(wrap).filter((x) => h.part(x) === 'filling')) k.remove?.();
    const old = kids(wrap).filter((k) => h.part(k) === 'table');
    // Read before anything new is in the section, which its print would read too. An earlier build recorded no words, so its
    // section is told by the whole print, and by what its rows say now for anything typed while the new ones are drawn.
    const unsure = old.some((b) => !readSaid(b)) && !await h.asLeft(wrap), said = new Map(old.map((b) => [b, readSaid(b) ?? saidIn(b, h.part, h.hash)]));
    const planned = blocksOf(t), standing = planned.flatMap((b) => ['block' as const, ...(b.stage.length ? ['stage' as const] : []), ...b.stage, ...b.rows].map((x) => ({ shown: standsFor(t, b, x), at: b.key })));
    const alone = (x: Shown): boolean => x.kind === 'block' || x.kind === 'stage';
    const stagesIn = (o: SgNode, were: ReadonlyMap<string, Shown>): SgNode[] => (were.size && ![...were.values()].some((x) => x.kind === 'stage') ? [] : kids(o).filter((k) => h.part(k) === 'stage'));
    const dev = old.length ? await h.devLinks(wrap) : new Map<string, never[]>();
    /** Each layer an old block holds, and what it stands for: by the block's record, or by its name where the record doesn't know
     *  it, as on a copy, whose layers have new ids. One that can't be told is named in the result if it holds a note. */
    const stood: { on: SgNode; shown: Shown; block: SgNode }[] = [];
    for (const block of old) {
      const were = readShows(readRecord(block, SHOWS_KEY), (id) => names[id]?.name), key = readRecord(block, BLOCK_KEY);
      const here = standing.filter((x) => x.at === key).map((x) => x.shown), known = [...were.values()].filter((x) => x.name), others = standing.map((x) => x.shown);
      const add = (on: SgNode, shown: Shown): void => { stood.push({ on, block, shown: shown.name ? shown : { ...shown, name: String(on.name) } }); };
      for (const on of [block, ...kids(block), ...stagesIn(block, were).flatMap(kids)]) {
        const was = were.get(String(on.id)), name = String(on.name);
        if (was) { add(on, was); continue; }
        const part = h.part(on), kind = on === block ? 'block' : part === 'stage' ? 'stage' : part === 'example' ? 'shape' : part === 'header' ? 'heading' : '';
        // A heading goes over to the new block of its group. One whose group is gone goes with it.
        if (kind === 'heading') { if (!here.length) add(on, { kind, id: `${t.key}:${key}`, name: String(block.name) }); continue; }
        if (kind === 'block' || kind === 'stage') { add(on, here.find((x) => x.kind === kind) ?? { kind, id: `${t.key}:${key}`, name: String(block.name) }); continue; }
        const like = (x: Shown): boolean => (kind ? x.kind === kind : x.kind === 'row' || x.kind === 'modes' || x.kind === 'sample') && x.name === name;
        const strip = kind || on.type !== 'INSTANCE' ? undefined : here.find((x) => x.kind === 'strip' && x.name === name);
        if (strip) {
          // Its steps are read off its words: the ones it showed, not the ones there are now.
          const says = wordsIn(on), idAt = (w: string): string => Object.entries(names).find(([, x]) => x.name === w || x.name.endsWith(`/${w}`))?.[0] ?? '';
          add(on, { ...strip, slots: Array.from({ length: STRIP_SLOTS }, (_, k) => (says[`Show ${k + 1}`] === false ? '' : idAt(String(says[`Step ${k + 1}`] ?? '')))) });
          continue;
        }
        const row = known.find(like) ?? here.find(like) ?? others.find(like);
        if (row) { add(on, row); continue; }
        const type = on.type === 'INSTANCE' ? String((await on.getMainComponentAsync?.() as SgNode | null)?.name ?? '').replace('Type=', '') : '';
        add(on, here.find((x) => x.kind === 'head' && !!type && x.id.endsWith(`:${type}`)) ?? { kind: 'unknown', id: '', name });
      }
    }
    /** A row of `ts` for a token whose row left this section. */
    const rowIn = (ts: readonly SgTable[], x: Shown): SgTable | undefined => ts.find((o) => o !== t && blocksOf(o).some((b) => sameRow([...b.stage, ...b.rows].map((l) => ({ shown: standsFor(o, b, l) })), { shown: x })));
    for (const { on, shown } of stood) if (!alone(shown) && !(shown.kind === 'strip' ? shown.slots?.every((s) => sameRow(standing, { shown, slot: s })) : sameRow(standing, { shown })) && carries(on, dev)) {
      if (!now && rowIn(next, shown)) return false;
      // Its row is drawn, or due, where this run can't write to it: this section stays as it is, with the note.
      if (sameRow(drawnSoFar, { shown })) continue;
      const to = rowIn(refused, shown) ?? rowIn(outside, shown);
      if (to) throw new Error(`a note or link on ${shown.name} belongs in ${to.title}, which ${refused.includes(to) ? 'couldn’t be drawn' : 'this run doesn’t draw'}`);
    }
    /** Where each mark is in a row of this type, as the places to go down through: found in the part once. */
    const marksAt = new Map<SgNode, number[][]>();
    const placesOf = (v: SgNode): number[][] => {
      if (!marksAt.has(v)) {
        const out: number[][] = [], walk = (n: SgNode, at: number[]): void => { for (const [i, k] of kids(n).entries()) { if (k.name === 'Mark') out.push([...at, i]); walk(k, [...at, i]); } };
        walk(v, []);
        marksAt.set(v, out);
      }
      return marksAt.get(v)!;
    };
    /** Each part's variants by name, and its properties' names once an instance has said them. */
    const sets = new Map<string, { of: Map<string, SgNode>; keys?: string[] }>();
    for (const part of partsFor([t])) {
      const main = h.parts[part] as SgNode | undefined;
      if (!main || !await fontsOf(main)) throw new Error(`the ${part} part has no font this Figma can load`);
      sets.set(part, { of: new Map(part === 'strip' ? [['', main]] : kids(main).map((m) => [String(m.name), m])) });
    }
    const variantOf = (part: string, name: string): SgNode | null => {
      const v = sets.get(part)?.of.get(name);
      if (v?.createInstance) return v;
      h.miss(`the ${part} part has no ${name} variant`);
      return null;
    };
    const make = (v: SgNode, into: SgNode): SgNode => timed('rows', () => { const i = h.made(v.createInstance!() as SgNode); into.appendChild?.(i); return i; });
    const say = (part: string, inst: SgNode, words: Record<string, string | boolean>): void => { const set = sets.get(part)!; timed('words', () => fill(inst, words, set.keys ??= Object.keys(inst.componentProperties ?? {}))); };
    /** Time what a mark or a shape takes to paint, the waits for a style's font included. */
    const painting = async <T>(f: () => T | Promise<T>): Promise<T> => { const at = Date.now(), r = await f(); h.spent.paint = (h.spent.paint ?? 0) + Date.now() - at; return r; };
    /** An instance as a frame that can hold other layers, with everything in it noted as this table's. */
    const opened = (inst: SgNode, part: string): SgNode => {
      const f = h.made((inst.detachInstance?.() ?? inst) as SgNode);
      for (const k of kids(f)) h.made(k);
      h.record(f, part);
      return f;
    };
    /** Before anything is bound: Figma resolves a bound font in the mode its layer is in at that moment. */
    const pinned = (marks: readonly (SgNode | undefined)[], row: SgRow): void => { if (t.modes.length > 1 && row.cells[0]?.modeId) h.pin(marks, row.collectionId ?? t.collectionId, row.cells[0].modeId); };
    /** Each new layer that stands for something, block by block. */
    let drawn: Drawn[] = [];
    const drawStage = async (into: SgNode, block: Block): Promise<void> => {
      const surface = block.surface ?? 'default', [v, ex] = [variantOf('stage', `Surface=${surface}`), variantOf('example', `Surface=${surface}`)];
      if (!v || !ex) return;
      const stage = opened(make(v, into), 'stage');
      stage.name = 'Stage';
      if (block.gap !== undefined) stage.itemSpacing = block.gap;
      const mode = block.mode && h.modeNamed(block.mode);
      if (mode) {
        stage.setExplicitVariableModeForCollection?.(mode.collection, mode.modeId);
        // The page of that mode, which its raised cards stand out from: a brand's dark surfaces can all be one color.
        stage.fills = [h.role('color/background/primary')];
      }
      drawn.push({ shown: standsFor(t, block, 'stage'), on: stage });
      for (const x of block.stage) {
        const inst = make(ex, stage);
        say('example', inst, { Caption: x.caption });
        const box = opened(inst, 'example');
        box.name = x.row.name;
        drawn.push({ shown: standsFor(t, block, x), on: box });
        await painting(() => shapeOf(x, (f) => {
          box.insertChild?.(0, f);
          if (mode) for (const n of kids(box)) n.setExplicitVariableModeForCollection?.(mode.collection, mode.modeId);
          pinned([f], x.row);
        }));
        // The caption was painted with its part, before it stood here.
        if (mode) for (const n of kids(box)) if (n.type === 'TEXT') n.fills = [h.role('color/text/secondary')];
        await breathe(2);
      }
    };
    const all: Drawn[] = [], lost: NotKept[] = [], blocks: SgNode[] = [], moved: { heading: SgNode; from: SgNode; b: number }[] = [];
    const titles = (b: number): Record<string, string> => ({ Title: planned[b].title, Description: planned[b].line });
    let n = 0, swapped = false;
    /** Hand back to Figma every `ROWS_PER_YIELD` rows; a shape is about two. */
    const breathe = async (by = 1): Promise<void> => {
      const was = Math.floor(n / ROWS_PER_YIELD);
      n += by;
      if (Math.floor(n / ROWS_PER_YIELD) === was) return;
      const at = Date.now(); await h.yieldTo(); h.spent.wait = (h.spent.wait ?? 0) + Date.now() - at;
    };
    try {
      for (const block of planned) {
        const f = frame(block.title, 'filling');
        writeRecord(f, BLOCK_KEY, block.key);
        f.visible = false;
        f.clipsContent = false;
        wrap.appendChild?.(f);
        blocks.push(f);
        drawn = [{ shown: standsFor(t, block, 'block'), on: f }];
        if (block.stage.length) await drawStage(f, block);
        for (const row of block.rows) {
          const v = variantOf(row.part, row.type ? `Type=${row.type}` : '');
          if (!v) continue;
          const inst = make(v, f);
          if (row.name) inst.name = row.name;
          const marks = placesOf(v).map((to) => to.reduce<SgNode | undefined>((n, i) => (n ? kids(n)[i] : n), inst));
          if (row.row) pinned(marks, row.row);
          if (row.draw) await painting(() => row.draw!(h, marks));
          say(row.part, inst, row.words);
          // An empty line under a value still takes its height, and lifts the value off the row's middle (#6683).
          if (row.type === 'style' && !row.words['From 1']) { const from = inst.findOne?.((n) => n.name === 'From 1') as SgNode | null; if (from) from.visible = false; }
          drawn.push({ shown: standsFor(t, block, row), on: inst });
          await breathe();
        }
        writeRecord(f, SHOWS_KEY, showsRecord(drawn));
        recordSaid(f, saidIn(f, h.part, h.hash));
        all.push(...drawn);
      }
      // What people put on the old rows goes onto the new ones while both are there. Read last, so a note added while the rows
      // were drawn is kept too.
      const at = Date.now(), carried: { c: Carried; block: SgNode }[] = [], later: typeof waiting = [], taken = new Set<Carried>();
      for (const { on, shown, block } of stood) {
        const example = shown.kind === 'shape' ? h.parts.example : shown.kind === 'stage' ? h.parts.stage : undefined;
        const has = await readCarried(on, shown, dev, alone(shown), example && kids(example as unknown as SgNode)[0]);
        // A palette's line is many tokens: what is on one of its places is named by that one.
        carried.push(...has.map((c) => ({ block, c: shown.kind === 'strip' && c.slot ? { ...c, shown: { ...shown, name: names[c.slot]?.name ?? shown.name } } : c })));
      }
      for (const { c } of waiting) {
        const to = sameRow(all, c);
        if (to) lost.push(...await writeCarried(to, c, given)); else if (sameRow(all, { shown: c.shown })) lost.push(...allOf(c, goneWith(c, true))); else continue;
        taken.add(c);
      }
      const gone: NotKept[] = [];
      for (const { c, block } of carried) {
        const there = [...all, ...drawnSoFar], to = sameRow(all, c) ?? sameRow(drawnSoFar, c);
        if (to) gone.push(...await writeCarried(to, c, given));
        else if (!sameRow(there, { shown: c.shown }) && rowIn(next, c.shown)) later.push({ c, block, wrap, aside, typed: () => typed(block), heading: () => moved.find((m) => m.from === block)?.heading });
        else gone.push(...allOf(c, goneWith(c, !!sameRow(there, { shown: c.shown }))));
      }
      if (carried.length) h.spent.notes = (h.spent.notes ?? 0) + Date.now() - at;
      for (const [b, f] of blocks.entries()) {
        // The heading stays from run to run, so its words can tell a designer's: it moves over once every row is in, to the
        // block of the same group, wherever that now stands.
        const headingOf = (o: SgNode): SgNode | undefined => kids(o).find((k) => h.part(k) === 'header');
        const from = old.find((o) => readRecord(o, BLOCK_KEY) === planned[b].key && headingOf(o)), was = from && headingOf(from);
        const heading = was ?? await instance('section', 'header');
        if (heading && !was) write(heading, titles(b));
        if (heading) { f.insertChild?.(0, heading); if (was) moved.push({ heading, from: from!, b }); }
        lay(f, 'VERTICAL', 0, SECTION_W);
      }
      // Asked last, with nothing waited for between a no and the swap, so words typed while the rows were drawn count too. A
      // heading that went over to its group's new block took its words along. One still here is a copy somebody made, or its group
      // is gone, so words typed over it are theirs as a row's are, and so is a note
      // or link on a copy (#7075). One whose group is gone has its note named in the result instead.
      const typed = (b: SgNode): boolean => typedOn(b, said.get(b)!, h.part, h.hash) || kids(b).some((k) => h.part(k) === 'header' && (!asWritten(k) || (moved.some((m) => m.from === b) && carries(k, dev))));
      const into = unsure || old.some(typed) ? await aside(unsure) : null;
      // The new section has the heading that was there, so the kept one gets a copy of it.
      if (into) {
        for (const { heading, from } of moved) headTo(from, heading);
      } else lost.push(...gone); // Kept aside, a note that finds no new row is still on its old one.
      for (const f of blocks) { f.visible = true; h.record(f, 'table'); }
      // THE SWAP: the new rows are whole and showing, so the old ones go. Once one has, the new ones are the section.
      const swap = (): void => { swapped = true; notKept.push(...lost); drawnSoFar.push(...all); };
      for (const f of old) {
        if (into) { into.appendChild?.(f); keptAside.add(f); } else if (later.some((x) => x.block === f)) continue; else f.remove?.();
        if (!swapped) swap();
        h.whole();
      }
      if (!swapped) swap();
      h.whole();
      // A block kept for a note that is written now goes, once no other note on it waits.
      const done = waiting.filter((x) => taken.has(x.c));
      waiting = [...waiting.filter((x) => !taken.has(x.c)), ...later];
      for (const x of done) if (!x.block.removed && !keptAside.has(x.block) && !waiting.some((w) => w.block === x.block)) {
        // It stood on its sheet while it waited, so somebody may have typed on it since its section was asked (#6896).
        if (x.typed()) {
          const f = await x.aside(false), heading = x.heading();
          if (heading) headTo(x.block, heading);
          f.appendChild?.(x.block);
          keptAside.add(x.block);
          h.whole();
        } else x.block.remove?.();
        settled.add(x.wrap);
      }
    } catch (e) {
      if (swapped) throw e;
      // Refused: the rows that were there get their headings back. The caller takes the new ones out, but for one someone put
      // a layer of their own in.
      for (const { heading, from } of moved) try { from.insertChild?.(0, heading); } catch { /* the host's own refusal is the one reported */ }
      throw e;
    }
    for (const { heading, b } of moved) write(heading, titles(b));
    return true;
  };
  /** A section's own frame, empty. */
  const wrapOf = (): SgNode => { const f = h.createFrame(); f.fills = []; f.clipsContent = false; lay(f, 'VERTICAL', SECTION_GAP, SECTION_W); return f; };
  /** The same for a section kept in Earlier docs, on the page's color as it was on its sheet. */
  const asideOf = (): SgNode => { const f = wrapOf(); f.fills = h.page; padded(f, SHEET_PAD, SHEET_PAD); f.resize?.(SHEET_W, 1); f.layoutSizingVertical = 'HUG'; return f; };
  return { build, head, card, section, wrapOf, asideOf, notKept, settled };
};
