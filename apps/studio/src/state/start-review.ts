/**
 * START'S REVIEW, WITH NO DOM (#2075 S2, owner decisions Q-SR1 to Q-SR12 A, 2026-12-11). The screen is
 * `shell/start-area.ts`; what it shows and every decision it makes live here, so a Node test holds them
 * (`test-start-review.ts`).
 *
 * SOURCE-AGNOSTIC (Q-SA13 A, #2852 Q-FS2 A). The screen reviews a file facts report, wherever it came from: the plugin's
 * scan of the open file (Q-SR1 A), or a report the web build opened (Q-SR2 A). The PDF and web adapters will feed the
 * same screen later. The engine reads the report into the seed (`seedFromFacts`) and the review model
 * (`reviewFromSeed`, #2075 S1); this module adds what the screen needs around them:
 *
 *   · the scope line while the plugin scans, and the coverage line after, read from the report's own `scope` and
 *     `coverage` (S1's sidecar holds neither, so they come from the report, as S1's PR said they would);
 *   · the pinned preview (Q-SR3 A): a button, a text block and a surface in the draft theme;
 *   · the action palette's three choices, each a square of the draft's button fill beside its name, as Q5484.2 A
 *     draws them (Q-SR8 A had them as the draft's buttons);
 *   · the fonts the scan found, for the families' control (Q-SR9 A);
 *   · "Use these" (Q-SR11 A): the confirmed draft through the normal compile and contrast checks, a failure shown first.
 *
 * Every user-facing string is in `START_COPY` and is a DRAFT for the owner (Q-SR12 A), with the review model's own
 * DRAFT strings (`BAND_LABEL`, `EVIDENCE_SOURCE`, `NO_EVIDENCE`, `layersLabel`).
 */
import { plainReason, type Said } from './messages';
import {
  acceptAll, brandTheme, checkDraft, confirmedInput, canUse, formatRatio, hexToRgb, idFromName, openPicks, requireFactsFormat, resolveAllModes, reviewFromSeed, rgbToOklch, seedFromFacts,
  type ActionPalette, type BrandInput, type DraftCheck, type FileFactsReport, type PickKey, type Review,
} from '@prism3/engine';

/** DRAFT (Q-SR12 A and the build plan's strings): every word the Start area shows. */
export const START_COPY = {
  area: 'Start',
  title: 'Start',
  fromFile: 'From this Figma file',
  // #5563, DRAFT: a scan somebody stopped, over the review of what it had read.
  partial: 'You stopped this scan, so only what it had read is here.',
  openScan: 'Open a scan',
  openScanHint: 'A scan the Prism3 plugin saved, or an agent captured, as a scan file (.json).',
  saveScan: 'Save the scan',
  // #5345 (the start dialog's sources, now Start's): the color, example and design.md cards. "Start from a color" and the
  // examples' line are the owner's DRAFT list (comment 7795302498); the design.md card keeps the dialog's title.
  // Q-FR2 A (the owner, 2026-12-24; the drawing in "The first run and the Components page"): with no brand open the brand color
  // leads and the other ways in are one quiet list. Every string here is DRAFT. The web has no Figma file to add a brand to.
  lead: (host: 'figma' | 'web'): string => (host === 'figma' ? 'Make a brand, then add it to this file.' : 'Make a brand, then export it.'),
  fromColor: 'Start from your brand color',
  colorHint: 'Prism3 builds the shades, text colors and components from it. Everything can be changed later.',
  others: 'Other ways to start',
  importHint: 'A brand brief saved from Prism3.',
  pasteInstead: 'Paste',
  blank: 'Start blank',
  blankHint: 'Gray, with every setting at its default.',
  fromFileHint: 'Reads the colors, type and spacing already in it.',
  noFrames: 'This file has no frames to read yet.',
  chooseScan: 'Scan…',
  preview: 'Preview in this color',
  previewOf: 'A button, a text field, a tag and seven shades in this color.',
  previewCancel: 'Cancel', previewContinue: 'Continue', previewTag: 'Tag', previewField: 'Text field',
  examples: 'Explore an example',
  // Q5484.6 A: what choosing one does today. Each sentence is said only where it is true: with no brand open there is none to
  // replace, and the web has no Figma file.
  examplesHint: (host: 'figma' | 'web', open: boolean): string =>
    [open ? 'Replaces the brand open here.' : '', host === 'figma' ? 'The Figma file changes only when you update it.' : ''].filter(Boolean).join(' '),
  // #5979, DRAFT: in the add mode, under the ways in that open a new project rather than add a brand.
  replacesHint: 'Opens in a new project, in place of the open brand.',
  importMd: 'Import a design.md',
  // #5345 step 2, the add mode (the owner's DRAFT list, comment 7795302498, A2): the title and the line under it.
  addTitle: 'Add a brand to this file',
  // #6310 (Q-ST2 A), DRAFT: while an agent's command sets up the file, over the choices that wait for it.
  agentWorks: 'Your agent is setting up this file. You can choose here when it’s done.',
  addHint: 'Read a scan or a design.md, review what was found, then add it beside the brands already here.',
  // #5345 step 3, the add mode's ending. Every string here is new wording: DRAFT (#5345), asked about on the issue.
  addUse: 'Add to this file',
  addedLine: (name: string, modes: readonly string[]): string => `Added ${name} to this file as ${plural(modes.length, 'mode', 'modes')}: ${modes.join(', ')}.`,
  // #6781 (owner, Q-PG.3 A): under the line above, only when the add changed a color the file held. DRAFT.
  recoloredLine: (name: string, colors: readonly string[]): string => `${colors.length === 1 ? 'This color' : 'These colors'} in the file changed to match ${name}: ${colors.join(', ')}.`,
  droppedTitle: "A brand’s modes can’t hold these, so the file kept its own:",
  droppedRow: (field: string, kept: string): string => `${field} · ${kept}`,
  // #6876, DRAFT: a brand added again. What stayed as the file has it, one row each, then what couldn't stay.
  keptTitle: (name: string): string => `Kept as this file has them, where ${name}’s design.md says something else:`,
  notKeptTitle: (name: string): string => `These didn’t work with ${name}’s new design.md, so they now follow it:`,
  broughtTitle: (name: string): string => `Set from ${name}’s design.md, where this file had nothing set:`,
  keptName: (name: string): string => `Name: ${name}`,
  settingOff: 'turned off',
  addAnother: 'Add another brand',
  addRefused: (why: string): Said => ({ text: ['This brand couldn’t be added.', / is the file's own brand/.test(why) ? 'It’s already this file’s main brand.' : plainReason(why)].filter(Boolean).join(' '), why }),
  themed: 'This file already has a Prism3 theme.',
  themedLink: 'Open it in Theme',
  reading: 'Reading this file',
  check: 'Check these',
  found: 'Found in the file',
  defaults: 'Not in the file: using the default',
  why: 'Why',
  confirm: 'Confirm',
  confirmed: 'Confirmed',
  changed: 'Changed',
  acceptAll: 'Accept all',
  use: 'Use these',
  exportDraft: 'Export the draft',
  openLeft: (n: number): string => `${n} ${n === 1 ? 'pick' : 'picks'} to confirm`,
  pickFromFile: 'Pick another color from this file',
  enterColor: 'Enter a color',
  noAccent: 'No accent',
  enterFont: 'Enter a font',
  previewButton: 'Button',
  previewText: 'Text on the page',
  checksFailed: 'Check these before you use the draft:',
  // #5484 step 6, DRAFT, round one's words: what happened, then what to do; the engine's or the reader's own text is behind Details.
  refused: (why: string): Said => ({ text: ['This draft couldn’t be made.', plainReason(why)].filter(Boolean).join(' '), why }),
  scanFailed: (why: string): Said => ({ text: 'The scan stopped. Scan again.', why: why || null }),
  notAReport: (why: string): Said => ({ text: 'This file isn’t a Prism3 scan.', why }),
  // #4869, DRAFT for the owner: the web fetches the review as a file of its own. It could not be had; and it came from a newer
  // Studio than the page that is open.
  reviewMissing: 'The review didn’t load. Check your connection, then open the scan again.',
  reviewOutdated: 'The review didn’t load. Reload the page, then open the scan again.',
  scanAgain: 'Scan again',
  startOver: 'Start over',
  // #6061: DRAFT for the owner.
  overTitle: 'Start over?',
  overBody: 'Your choices in this review are not saved anywhere else. Export the draft first to keep them.',
  overGo: 'Discard choices',
  lacks: (parts: readonly string[]): string => `it has no ${parts.length > 1 ? `${parts.slice(0, -1).join(', ')} or ` : ''}${parts[parts.length - 1]}`,
  misshapen: 'part of it is not in the form a scan has',
  // #5563 Track 1, part 1: the overview of what the scan found. Every string is DRAFT (#5563), pre-approved by the owner.
  overviewTitle: 'What the scan found',
  overviewRaw: 'Raw values',
  overviewDistinct: 'Distinct values',
  overviewPages: 'Pages scanned',
  overviewNone: 'No raw values found: everything the scan read is bound to a style or a variable.',
  overviewBar: 'Raw values by category',
  overviewRow: (distinct: number, uses: number): string => `${plural(distinct, 'value', 'values')} · ${plural(uses, 'use', 'uses')}`,
  overviewBound: (n: number): string => `${n} already bound`,
  // #5563 Track 1, part 2: the candidates the scan found for each pick. DRAFT (#5563), pre-approved by the owner.
  candidatesTitle: 'In the file',
  candidatesNone: 'Nothing in the file to choose from.',
  radiusRow: (px: number, scale: number): string => `${px} px · scale ${scale}`,
} as const;

/** DRAFT (Q-SR3 A): each pick's row name. Where a lever names the same setting, its label (`levers.ts`). */
export const PICK_LABEL: Record<PickKey, string> = {
  primary: 'Primary brand color', accent: 'Accent color', actionPalette: 'Action palette', families: 'Typefaces',
  density: 'Density', radiusScale: 'Radius softness',
};
/** DRAFT: the families' three slots. */
export const FAMILY_LABEL = { display: 'Display', body: 'Body', code: 'Code' } as const;
/** The action palette's three choices (Q-SR8 A), in the order they are drawn, with the lever's own words. */
export const PALETTE_LABEL: Record<ActionPalette, string> = { primary: 'Primary', accent: 'Accent', neutral: 'Neutral' };
/** Density's three named steps (Q-SR9 A), the lever's own labels (`levers.ts`). */
export const DENSITY_STEPS = [['compact', 'Compact'], ['comfortable', 'Comfortable'], ['spacious', 'Spacious']] as const;
/** Radius softness's steps (Q-SR9 A), the lever's own slider steps (`levers.ts`: 0 to 2 by 0.5). */
export const RADIUS_STEPS = [0, 0.5, 1, 1.5, 2] as const;

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** DRAFT (Q-SR12 A): the scope line while the plugin scans. A whole file is read a page at a time, so it names the page (#5563). */
export const scopeLine = (p: { from: 'selection' | 'current-page' | 'whole-file'; frames: number; layers: number; page?: number; pages?: number }): string =>
  p.from === 'whole-file' ? `Reading the whole file: ${p.pages ? `page ${p.page} of ${p.pages}, ` : ''}${plural(p.layers, 'layer', 'layers')}`
  : `${p.from === 'selection' ? 'Reading the selection' : 'Reading this page'}: ${plural(p.frames, 'frame', 'frames')}, ${plural(p.layers, 'layer', 'layers')}`;

/** The share of layers bound to a style or a variable, over every usage the report sums (`bindingSummary`), as a whole
 *  percent. Read from the report, never from the seed. */
export const boundShare = (r: FileFactsReport): number => {
  let bound = 0, all = 0;
  for (const s of Object.values(r.bindingSummary)) { bound += s.variable + s.style; all += s.variable + s.style + s.raw; }
  return all ? Math.round((100 * bound) / all) : 0;
};
/** DRAFT (Q-SR12 A): the coverage line after the scan, from the report's own scope and coverage. */
export const coverageLine = (r: FileFactsReport): string =>
  `${plural(r.coverage.layers, 'layer', 'layers')} read · ${boundShare(r)}% bound to styles or variables`;
/** What the scan read, from the report's scope: the selection, a page, or the file. */
export const scopeOfReport = (r: FileFactsReport): string =>
  r.scope.from === 'selection' ? (r.scope.pages[0]?.name ? `The selection on ${r.scope.pages[0].name}` : 'The selection')
    : r.scope.from === 'current-page' ? `The page ${r.scope.pages[0]?.name ?? ''}`.trim()
      : r.scope.kind === 'file' ? 'The whole file' : plural(r.scope.pages.length, 'page', 'pages');

/** The overview's categories, in the order they are drawn (#5563, the owner reference: colors, spacing, corner radius, font
 *  family, weight, size and line height). Stroke width is not one: the scan does not read it (a gap, filed on #5563). */
export const OVERVIEW_GROUPS = [
  ['colors', 'Colors'], ['spacing', 'Spacing'], ['radius', 'Corner radius'], ['family', 'Font family'], ['weight', 'Font weight'], ['size', 'Font size'], ['leading', 'Line height'],
] as const;
export type OverviewKey = (typeof OVERVIEW_GROUPS)[number][0];
export type OverviewGroup = { key: OverviewKey; label: string; distinct: number; uses: number; bound: number; share: number };
export type Overview = { raw: number; distinct: number; pages: number; groups: OverviewGroup[] };

/** What the scan found, from the report's own usage rows (#5563). A row is a value under one binding (colors also by role,
 *  spacing also by property), so distinct counts values, not rows; a row is raw when its binding is `raw`, and counts its layers as uses. `share` is a whole percent of all raw uses.
 *  Categories with nothing raw are dropped, so the bar and the legend hold only what a designer could still bind. */
export const overviewOf = (r: FileFactsReport): Overview => {
  const u = r.usage, t = u.typography;
  type Row = { binding: { kind: string }; layers: number; paint?: string; color?: string | null; value?: unknown };
  const rows: Record<OverviewKey, Row[]> = {
    colors: u.paints, spacing: u.spacing, radius: u.radii, family: t.fontFamilies, weight: t.fontWeights, size: t.fontSizes, leading: t.lineHeights,
  };
  const groups = OVERVIEW_GROUPS.map(([key, label]) => {
    const all = rows[key] ?? [], raw = all.filter((x) => x.binding.kind === 'raw');
    const uses = raw.reduce((n, x) => n + x.layers, 0);
    // The scan keys a color row by property, role, paint and binding, and a spacing row by property and binding, so one
    // value spans several rows; distinct counts the value itself (a color's paint and hex with alpha, a number).
    const valueOf = (x: Row): string => key === 'colors' ? `${x.paint}|${x.color}` : String(x.value);
    return { key, label, distinct: new Set(raw.map(valueOf)).size, uses, bound: all.reduce((n, x) => n + x.layers, 0) - uses, share: 0 };
  }).filter((g) => g.uses > 0);
  const raw = groups.reduce((n, g) => n + g.uses, 0);
  // Whole percents that add up to 100: each rounded down, then the points left over to the largest remainders, in order.
  const over = (g: OverviewGroup): number => (100 * g.uses) % raw;
  for (const g of groups) g.share = Math.floor((100 * g.uses) / raw);
  let left = groups.length ? 100 - groups.reduce((n, g) => n + g.share, 0) : 0;
  for (const g of [...groups].sort((a, b) => over(b) - over(a))) if (left-- > 0) g.share++;
  return { raw, distinct: groups.reduce((n, g) => n + g.distinct, 0), pages: r.coverage.pages, groups };
};
/** A category's share for the legend: `<1%` for a share that rounds to nothing. */
export const shareText = (g: OverviewGroup): string => (g.uses && !g.share ? '<1%' : `${g.share}%`);

/** The draft's id when the scanned file has no name (owner answer, 2026-12-11). */
export const UNNAMED_ID = 'untitled';
/** The draft's id (owner answer, 2026-12-11): the scanned file's name, slugged as a `design.md` name is (`idFromName`),
 *  or `untitled` when there is no name, or none with a letter or digit in it. */
export const draftId = (fileName: string | null | undefined): string => {
  const n = (fileName ?? '').trim();
  return /[a-z0-9]/i.test(n) ? idFromName(n) : UNNAMED_ID;
};
/** The scanned file's name from an opened scan's own file name: `.json` and a saved scan's `file-facts` suffix
 *  dropped (`saveScanName`), so a scan the plugin saved opens under its file's name. `null` when nothing is left. */
export const nameOfScanFile = (file: string): string | null => {
  const n = file.replace(/\.json$/i, '').replace(/[.\s_-]*file-facts$/i, '').trim();
  return n || null;
};
/** The name "Save the scan" gives its file: the scanned file's id before `file-facts.json`, which `nameOfScanFile`
 *  reads back. DRAFT (Q-SR12 A). */
export const saveScanName = (fileName: string | null | undefined): string => {
  const id = draftId(fileName);
  return id === UNNAMED_ID ? 'file-facts.json' : `${id}.file-facts.json`;
};

/** The parts of a scan the review reads. A report with the right format can still lack one (#6061): an agent wrote it. */
const PARTS = ['coverage', 'bindingSummary', 'scope.pages', 'styles.text', 'usage.paints', 'usage.spacing', 'usage.radii',
  'usage.typography.fontFamilies', 'usage.typography.fontWeights', 'usage.typography.fontSizes', 'usage.typography.lineHeights'] as const;
const partOf = (r: unknown, path: string): unknown => path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | null | undefined)?.[k], r);

/** A report read for review: refused, in the engine's words, when its format is not one this engine reads, and by name
 *  when it lacks a part the review draws. Its id is the scanned file's name (`draftId`). */
export const reviewOfReport = (report: unknown, fileName: string | null = null): { report: FileFactsReport; review: Review } | { error: string } => {
  try {
    const r = report as FileFactsReport;
    if (!r || typeof r !== 'object') throw new Error('it holds no JSON object');
    requireFactsFormat(r.format);
    const lacks: string[] = PARTS.filter((p) => { const v = partOf(r, p); return p === 'coverage' || p === 'bindingSummary' ? !v || typeof v !== 'object' : !Array.isArray(v); });
    // A `coverage` that is there and holds no counts would read "undefined layers".
    if (!lacks.includes('coverage')) for (const n of ['layers', 'pages'] as const) if (typeof r.coverage[n] !== 'number') lacks.push(`coverage.${n}`);
    if (lacks.length) throw new Error(START_COPY.lacks(lacks));
    // The seed and every reading the screen draws, taken here once: a row in the wrong form is refused now, not by a blank
    // page later.
    try {
      const review = reviewFromSeed(seedFromFacts(r, draftId(fileName)));
      if (!Number.isFinite(boundShare(r))) throw new Error();
      coverageLine(r); scopeOfReport(r); overviewOf(r); fileFonts(r); candidatesOf(r, review);
      return { report: r, review };
    } catch { throw new Error(START_COPY.misshapen); }
  } catch (e) {
    return { error: (e as Error).message };
  }
};

/** Whether kept choices are choices about this review (Q5976.4.5): the same form, over the same proposals. A build that
 *  reads the scan another way proposes other values, and its review can't hold them. */
export const samePicks = (fresh: Review, kept: Review): boolean => {
  const form = (r: Review): string => JSON.stringify([r?.format, r?.seedRule, Object.entries(r?.picks ?? {}).map(([k, p]) => [k, p?.proposed ?? null])]);
  return form(fresh) === form(kept);
};

/** Every font family the scan saw (usage and text styles), most-used first, for the families' list (Q-SR9 A). */
const fontCounts = (r: FileFactsReport): Map<string, number> => {
  const n = new Map<string, number>();
  for (const row of r.usage.typography.fontFamilies) if (typeof row.value === 'string' && row.value) n.set(row.value, (n.get(row.value) ?? 0) + row.layers);
  for (const s of r.styles.text) if (s.fontFamily) n.set(s.fontFamily, (n.get(s.fontFamily) ?? 0) + s.layers);
  return n;
};
export const fileFonts = (r: FileFactsReport): string[] => [...fontCounts(r)].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([f]) => f);

export type Candidate = { label: string; layers: number };
export type CandidateKey = 'families' | 'density' | 'radiusScale' | 'actionPalette';
const huesApart = (a: number, b: number): number => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
/** What the scan found behind each pick the review offers beyond a color (#5563 Track 1, part 2), so a choice shows what it would
 *  cover. Read from the report's usage rows with the seed's own cuts (`file-seed.ts`, DENSITY, RADIUS and ACTION PALETTE):
 *  families by layers; density by the padding layers that fall under each step (over 0 and under 8 px compact, over 20 spacious; a 0 padding is no step, as in the seed); radius by
 *  each corner between 1 and 32 px and the scale it would give (a quarter step of 4 px, held to 0 to 2); the action palette by
 *  the layers of main-action fills in each palette's hue, skipping near-white ink. Empty rows are left out. */
export const candidatesOf = (r: FileFactsReport, rv: Review): Record<CandidateKey, Candidate[]> => {
  const use = r.usage, add = (m: Map<string, number>, k: string, n: number): void => { m.set(k, (m.get(k) ?? 0) + n); };
  const top = (m: Map<string, number>, f: (k: string) => string): Candidate[] => [...m].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, n]) => ({ label: f(k), layers: n }));
  const pad = new Map<string, number>(), cor = new Map<string, number>(), pal = new Map<string, number>();
  for (const x of use.spacing) if (x.property === 'padding' && typeof x.value === 'number' && x.value > 0) add(pad, x.value < 8 ? 'Compact' : x.value > 20 ? 'Spacious' : 'Comfortable', x.layers);
  for (const x of use.radii) if (x.value >= 1 && x.value <= 32) add(cor, String(x.value), x.layers);
  const anchors = { Primary: rv.picks.primary.value, Accent: rv.picks.accent.value };
  for (const x of use.paints) {
    if (x.role !== 'button-like' || x.property !== 'fill' || !x.color) continue;
    const o = rgbToOklch(hexToRgb(x.color.slice(0, 7)));
    if (o.l > 0.9) continue;
    const to = o.c < 0.05 ? 'Neutral' : (['Primary', 'Accent'] as const).find((n) => anchors[n]?.h != null && huesApart(o.h as number, anchors[n]!.h as number) <= 15);
    if (to) add(pal, to, x.layers);
  }
  const fam = fontCounts(r);
  return {
    families: top(fam, (f) => f),
    density: top(pad, (d) => d),
    radiusScale: top(cor, (px) => START_COPY.radiusRow(Number(px), Math.min(2, Math.round(Number(px)) / 4))),
    actionPalette: top(pal, (p) => p),
  };
};

/** The draft input as it stands, open picks and all, for the preview (the review refuses `confirmedInput` until it can
 *  be used, and the preview must show every change at once, Q-SR3 A). */
export const draftInput = (rv: Review): BrandInput => confirmedInput(acceptAll(rv));

export type PreviewColors = { surface: string; text: string; fill: string; onFill: string; radius: number; font: string | null };
const roleHex = (input: BrandInput, role: string): string => {
  const m = resolveAllModes(brandTheme(input))[0];
  return m.roles[role]?.hex ?? '#000000';
};
const firstFamily = (f: string | readonly string[] | null | undefined): string | null => (typeof f === 'string' ? f : f?.[0] ?? null);
/** What Start's preview draws of a brand that isn't chosen yet (Q-FR2 A): its light mode, whatever the panel's own theme is. */
export type BrandPreview = { readonly surface: string; readonly text: string; readonly hint: string; readonly fill: string; readonly onFill: string; readonly ink: string; readonly edge: string; readonly field: string; readonly tag: string; readonly tagInk: string; readonly shades: readonly string[] };
const SHADES = [25, 100, 300, 450, 600, 750, 950];
export const brandPreview = (input: BrandInput): BrandPreview | null => {
  try {
    const theme = brandTheme(input), roles = resolveAllModes(theme)[0].roles;
    const hex = (role: string): string => roles[role].hex;
    const steps = theme.palettes.find((p) => p.palette === 'primary')!.steps;
    return {
      surface: hex('background.primary'), text: hex('text.primary'), hint: hex('text.secondary'),
      fill: hex('interactive.primary.fill.rest'), onFill: hex('interactive.primary.on-fill'), ink: hex('interactive.primary.text.rest'), edge: hex('interactive.primary.border.rest'),
      field: hex('field.border.rest'), tag: hex('foreground.brand-subtle'), tagInk: hex('text.brand'),
      shades: SHADES.map((n) => steps.find((x) => x.num === n)!.hex),
    };
  } catch {
    return null;
  }
};

/** The pinned preview's colors in the draft theme's first mode: the page, its text, and the main action. `null` when
 *  the engine refuses the draft. */
export const previewOf = (input: BrandInput): PreviewColors | null => {
  try {
    const m = resolveAllModes(brandTheme(input))[0];
    const hex = (role: string): string => m.roles[role]?.hex ?? '#000000';
    return {
      surface: hex('background.primary'), text: hex('text.primary'), fill: hex('interactive.primary.fill.rest'), onFill: hex('interactive.primary.on-fill'),
      radius: 4 * (typeof input.radiusScale === 'number' ? input.radiusScale : 1), font: firstFamily(input.typography?.families?.body),
    };
  } catch {
    return null;
  }
};
/** The action palette's choices (Q-SR8 A): each the draft's main button with that palette, or `null` when it can't be
 *  drawn (accent with no accent picked). */
export const paletteSwatches = (rv: Review): Record<ActionPalette, { fill: string; onFill: string } | null> => {
  const base = draftInput(rv);
  const one = (p: ActionPalette): { fill: string; onFill: string } | null => {
    if (p === 'accent' && !rv.picks.accent.value) return null;
    try {
      const input: BrandInput = { ...base, actionPalette: p === 'primary' ? undefined : p };
      if (p === 'primary') delete input.actionPalette;
      return { fill: roleHex(input, 'interactive.primary.fill.rest'), onFill: roleHex(input, 'interactive.primary.on-fill') };
    } catch {
      return null;
    }
  };
  return { primary: one('primary'), accent: one('accent'), neutral: one('neutral') };
};

/** The checks' lines, failures first (Q-SR11 A): a refusal, or each contrast contract that failed. */
export const checkLines = (c: DraftCheck): string[] =>
  c.refused ? [START_COPY.refused(c.refused).text]
    : [...(c.brokenAliases ? [`${plural(c.brokenAliases, 'variable points', 'variables point')} to a value that doesn’t exist`] : []),
      ...c.failures.map((f) => `${f.mode} · ${f.role} · ${formatRatio(f.ratio)} on ${f.against}, needs ${f.min}:1`)];

/**
 * "Use these" (Q-SR11 A). Nothing while a pick is open (the button is off, Q-SR6 A). Otherwise the confirmed draft goes
 * through the normal compile and contrast checks: a clean draft is `use`d; a failing one is `shown`, failures first,
 * and is never used, however often it is pressed: the picks must change first (owner answer, 2026-12-11). A refusal
 * (the engine cannot compile it) is shown the same way. `check` is the engine's `checkDraft`, a seam for a test, since
 * the engine solves contrast for every pick the screen offers.
 */
export const pressUse = (rv: Review, checkOf: (input: BrandInput) => DraftCheck = checkDraft): { act: 'none' } | { act: 'use'; input: BrandInput } | { act: 'show'; check: DraftCheck } => {
  if (!canUse(rv)) return { act: 'none' };
  const input = confirmedInput(rv);
  const check = checkOf(input);
  return check.ok ? { act: 'use', input } : { act: 'show', check };
};

/** The picks the screen still waits on, for the count beside "Use these". */
export const leftToConfirm = (rv: Review): number => openPicks(rv).length;
