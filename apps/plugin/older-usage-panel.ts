/**
 * THE USAGE PANEL AS THE LAST RELEASE BEFORE THE SHEETS DREW IT (#4488, PR 6): a fixture, so a test can put a real one on a page
 * and see what an update makes of it. The planner and the drawing are that release's, as they were; what they share with the
 * plugin today (the tag, the print, the part markers) they take from it, so an older file's panel is checked by today's reading.
 * Never edit it to make a test pass: it stands for panels already in people's files.
 */
/* eslint-disable */
import { docSections, type DocSection, type DocSectionId, type ComponentDef, componentDefs } from '@prism3/engine/components';
import { contrast, formatRatio, type RGB } from '@prism3/engine';
import { fontLoader, tailFinder } from './src/host-lookups';
import { fnv } from './src/style-guide';
import { markAnchor } from './src/set-moved';
import { readUpdatesOff } from './src/updates-off';
import { isRtlNode, readTag, rtlMoves } from './src/canvas-furniture';
import { readSpecTag, nameCopies, nameLeft, removeOwn } from './src/spec-tag';
import { BLOCK_COLORS, CAPTION, CHIP_SLOTS, CODE_STYLE, TOOL_MONO, DOC_BLOCK_SET, DO_ROWS, LABEL_CELL, SPECIMEN, STAGE_PAD, TOP_PADDING, docBlockVariant, firstLinePad, lineBox, repairDocBlock, specimenShows, variantValues, type DNode, type DocBlockSize, type DocBlockType } from './src/doc-block';
import { DOC_PANEL_KEY, DOC_PANEL_LINKS, DOC_PANEL_NS, DOC_PANEL_PLAN, DOC_PANEL_PRINT, NON_TEXT_FLOOR, PANEL_DO_ITEMS, PANEL_FULL_ROWS, PANEL_GAP, PANEL_MODES, PANEL_OMITS, PANEL_PAD, PANEL_WIDTH, SECTION_GAP, anatomyEntry, anatomyMarks, codeRuns, earlierPanels, familyRef, findDocBlock, firstSentences, fixedInk, groundCaption, groundExample, groundIn, hasPanel, lastChangedFor, nameInFamily, overlaps, ownPanel, ownerSet, panelFamily, panelPrint, panelSpot, panelUnedited, plain, prism3Set, readPanelTag, setIds, wholeDraw, type HasRtl, type LinkItem, type PNode, type PanelApi, type PanelOutcome, type PanelParent, type PanelReleases, type PanelTag } from './src/doc-panel';
import { MARK_DISC, MARK_GAP, MARK_SEP, anatomyMembers, boxOn, find, reveal, showable, type AnatomyMark, type Box } from './src/part-markers';
import { containerSides, leftBlocks, leftColumns, partMarkers, shownParts, type MarkedSpecimen } from './older-part-markers';

const SPEC_GAP = PANEL_GAP;
const notDrawn = (set: PNode, defId: string): string => (hasPanel(set) ? `The usage sheet for ${defId} stays as it was` : `No usage sheet for ${defId}`);

/** The width the panel's rule gave when it was drawn (`panelLayout`): a member resized since makes the panel due. */
export const DOC_PANEL_WIDTH = 'docPanelWidth';
/** The first lines the panel was drawn against (#5250, `firstLineKey`): a type change since makes the panel due, so
 *  its part discs and the template's label offset are worked out again. */
export const DOC_PANEL_LINE = 'docPanelLine';
/** On the set's parent: each set whose panel the last draw found blocked, with the panel's height and plan then
 *  (`docPanelBlockers`). Cleared when the panel is drawn. */
export const DOC_PANEL_BLOCKED = 'docPanelBlocked';
/** The frame that holds the "Last changed in" block (#2889), between the header and the first section. */
export const LAST_CHANGED = 'last-changed';
/** On each section frame: the model section it draws. */
export const DOC_SECTION_KEY = 'docSection';
/** THEMING SIDE BY SIDE (#2970 Q2 A): the two modes sit in a row `MODE_GAP` apart, unless that row would make the panel
 *  this wide or wider; then they stack. No cap otherwise: a single wide specimen widens the panel as far as it needs. */
export const THEMING_ROW_MAX = 960;
export const MODE_GAP = 16;

const SIZE: DocBlockSize = 'sm';
/** Raise when the panel's layout moves without its plan moving, so every drawn panel reads as due again. 2: one panel
 *  per family, and the anatomy markers with their leaders (#2927). 3: the title sizes, the space above Do and Don't, and
 *  Related as linked lists (#2970). 4: each specimen at its member's own width, the panel widening to fit (#2970 items 1
 *  and 4, #2916). 5: a specimen never under what its def declares, so Dialog's anatomy no longer collapses (#3205).
 *  6: each specimen sized again once its panel is on the page, where the host kept 5's width only until the panel
 *  moved there (#3205 follow-up). 7: each specimen FILLs its stage, its width set by the stage's padding, since Figma drops a
 *  width written to a layer inside an instance and 4–6's widths never held in a real file (#3205, owner review 2026-11-13).
 *  8: the anatomy markers as `_Label`-ink discs with one direct leader per part, each ending in a dot on its part's
 *  edge, and no brackets (#3773, owner decision B). 9: each anatomy entry's number drawn as its marker's disc, not
 *  as text in its label (#2927, owner decision Q2927-R1 A). 10: every frame the panel makes hugs its height, so
 *  Theming's row of modes no longer clips a member taller than 100px (#5241); and each mode's example is a member that
 *  reads on that mode's ground, so a provider's black mark is no longer drawn on the dark one (#5242), and its caption names the style it shows (`Dark · White`) when that is not the default.
 *  11: each anatomy entry's disc, and every Field label, centered on the description's first line (#5250, owner
 *  decision C): the disc in a `marker-slot` padded down, the label in the template's `label-cell`.
 *  12: List item's text is a nested Title (#2456), so each Do and Don't line, typed on the text layer that goes, is
 *  written again.
 *  The as-built ledger records it per set (`panel`, `main.ts` `ledgerNow`), so a raise
 *  makes a lead set due in Update file's check even when its set is current (#3205, the format-due credit). */
export const PANEL_FORMAT = 12;
/** THE TITLES (#2970 item 5, owner decision): the panel's title and each section's, in px, with their letter-spacing
 *  in percent. The tracking is the studio's: its 20px page titles take `ls-tightest` (−4%) and its 16px section titles
 *  `ls-tighter` (−3%), the default theme's values (`theme.ts` `LETTER_SPACINGS`). Written over the block's text style,
 *  whose face and weight (`title/…/strong`) stay. */
export const TITLE_TYPE = { size: 18, tracking: -4 } as const;
export const SECTION_TYPE = { size: 16, tracking: -3 } as const;
/** Between a parts-list entry's disc and its Field block (#2927, Q2927-R1 A; HELD FOR THE OWNER with the disc's top
 *  alignment, under the copy-file QA). */
export const ENTRY_GAP = 8;
/** THE DISC ON THE FIRST LINE (#5250, owner decision C, 2026-12-10): an entry's disc sits in this frame, padded down
 *  by (description line − `MARK_DISC`) / 2, so its center is the description's first line's, as the label's is
 *  (`doc-block.ts`, `labelPad`). A description line shorter than the disc pads the Field block down instead, by the
 *  same rule the other way (#3360's first-line pair). */
export const MARK_SLOT = 'marker-slot';
/** An entry's two pads from its Field block's description line, in px; undefined when that has no px line height. */
export const entryPads = (field: PNode | undefined): { disc: number; field: number } | undefined => {
  const D = lineBox(findText(find(field, 'row') ?? field, 'text'));
  return D === undefined ? undefined : { disc: firstLinePad(D, MARK_DISC), field: firstLinePad(MARK_DISC, D) };
};
/** The first lines the panel lines up (#5250): the template's sm Field label and description line heights, in px, as
 *  `label/description`, or empty with no template. Recorded on each panel (`DOC_PANEL_LINE`) and on the as-built
 *  ledger's lead sets, so a brand's type change makes the panels due. `/title` follows once the template's List items hold
 *  a nested Title (#2456): a panel drawn before that lost its Do and Don't lines when they gained it. */
export const firstLineKey = (api: Pick<PanelApi, 'root'>): string => {
  const field = (findDocBlock(api)?.children ?? []).find((m) => m.name === docBlockVariant('Field', SIZE));
  const row = find(field, 'row');
  if (!row) return '';
  const r = (n: number | undefined) => (n === undefined ? '-' : String(Math.round(n * 1000) / 1000));
  return `${r(lineBox(findText(find(row, LABEL_CELL) ?? row, 'label')))}/${r(lineBox(findText(row, 'text')))}${itemsNestTitle(api) ? '/title' : ''}`;
};
/** Whether the template's List items hold their text in a nested Title (#2456), as List item is built today. */
const itemsNestTitle = (api: Pick<PanelApi, 'root'>): boolean =>
  !!find(find((findDocBlock(api)?.children ?? []).find((m) => m.name === docBlockVariant('Do-Dont', SIZE)), 'item1'), 'title');

/* ── the pure planner ──────────────────────────────────────────────────────────────────────────────────── */

export type PanelBlock =
  | { type: 'Heading'; text: string; size: DocBlockSize }
  | { type: 'Paragraph'; text: string; size: DocBlockSize }
  /** `n`: an anatomy entry's number (#2927, owner decision Q2927-R1 A), drawn as the same disc as its specimen marker
   *  (`MARK_DISC`) before the label, which then carries no number of its own. */
  | { type: 'Field'; label: string; text: string; n?: number }
  | { type: 'Do-Dont'; do: string[]; dont: string[] }
  | { type: 'Chips'; label: string; chips: string[]; note?: string }
  /** A bulleted list (#2970 item 3): each item's name, the def whose set it links to when the file has one, and a line
   *  after the name (`note`, "In this family"'s summaries, #2970 item 4). */
  | { type: 'Links'; label: string; items: LinkItem[] }
  /** The documented set's default member; `mode` pins one, `marks` numbers the parts on it (and on the members the
   *  draw adds for parts the default does not show). */
  | { type: 'Specimen'; mode?: string; caption?: string; marks?: AnatomyMark[] };
/** One line of a Links block as the panel writes it: the name, then its note after a colon. */
export const linkLine = (i: LinkItem): string => (i.note ? `${i.name}: ${i.note}` : i.name);
export interface PanelSection { id: DocSectionId; title: string; blocks: PanelBlock[]; row?: boolean }
/** `family`: every def on the lead's taxonomy page, the lead included, when it holds more than one (#2927): the panel
 *  lists them under the lede, the lead first, each by its name in the family and its own summary's first sentence,
 *  linked to its set (#2970 Q4 A). */
/** `changed`: the "Last changed in" block's lines (#2889, #2858 piece 2): the lead set's newest release, from the release
 *  notes only (Q479.3 A), its date, then that release's items for the set; or "Unchanged since <first version>"; or none
 *  when the notes hold nothing that old. In the hash, so after a fold only the panels whose block reads differently are
 *  due (#2889, owner decision A). */
export interface PanelPlan { def: string; title: string; lede: string; family?: LinkItem[]; changed: string[]; sections: PanelSection[]; hash: string }
/** A variant value or axis as text: hyphens to spaces, first letter capitalized. The labels' rule (`sentenceCase`). */
const sentence = (s: string): string => { const t = s.replace(/-/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
/** The number a repeat's part carries (`cell4` → 4), or null for a part that is not numbered. */
/**
 * The panel for one def, from the doc section model: pure, so the whole content rule is checked with no host
 * (`test-doc-panel.ts`). `names` gives a component id its display name, for Related's chips; an id it does not know
 * shows as the id. `rtl` says which components the file's brand has right to left (#5510).
 */
export const planOlderPanel = (def: ComponentDef, ctx: { modes?: readonly string[]; names?: (id: string) => string; releases?: PanelReleases; rtl?: HasRtl } = {}): PanelPlan => {
  const name = ctx.names ?? ((id: string) => id);
  const sections: PanelSection[] = [];
  const model = docSections(def, { modes: ctx.modes }).sections;
  // THE FAMILY (#2927): the lead's own sections, with the other members' Do and Don't items merged in (Q551 A on Q2).
  const fam = panelFamily(def.id);
  const others = (fam && fam.lead === def.id ? fam.members.filter((m) => m !== def.id) : [])
    .flatMap((m) => componentDefs.filter((d) => d.id === m));
  for (const s of model as DocSection[]) {
    if (PANEL_OMITS.includes(s.id)) continue;
    const blocks: PanelBlock[] = [];
    const field = (label: string, text: string, n: number, mark?: number) => blocks.push({ type: 'Field', label, text: firstSentences(text, n), ...(mark === undefined ? {} : { n: mark }) });
    let row = false;
    switch (s.id) {
      case 'overview':
        if (s.fields.length) for (const f of s.fields) field(f.label, f.text[0], PANEL_FULL_ROWS.includes(f.label) ? Infinity : 2);
        else blocks.push({ type: 'Paragraph', text: firstSentences(s.description, 2), size: SIZE });
        break;
      case 'anatomy': {
        const marks = anatomyMarks(def, s.parts.map((p) => p.id));
        blocks.push({ type: 'Specimen', caption: `Shown on the default member: ${s.specimen.map((x) => `${x.axis} ${x.value}`).join(', ')}`, marks });
        for (const m of marks) {
          const p = s.parts.find((x) => x.id === m.part)!;
          // #3265: "Cell 4" for one instance, "Cells 1–6" for a run, each captioned truly for every part it covers. The
          // number is the entry's disc, never its label's text (Q2927-R1 A): one number source, the marker's.
          const e = anatomyEntry(def, m, (id) => s.parts.find((x) => x.id === id)?.caption ?? '');
          field(`${e.label}${p.optional ? ' (optional)' : ''}`, e.caption, 1, m.n);
        }
        break;
      }
      case 'styles':
        blocks.push({ type: 'Paragraph', text: 'Every variant is in the set to the left.', size: SIZE });
        for (const a of s.axes) blocks.push({ type: 'Chips', label: sentence(a.axis), chips: a.values.map(sentence), note: a.kind === 'runtime' ? 'Changes while in use' : 'Chosen once, when placed' });
        if (s.states.length) blocks.push({ type: 'Chips', label: 'States', chips: s.states.map(sentence) });
        break;
      case 'usage': {
        if (s.usage) blocks.push({ type: 'Paragraph', text: firstSentences(s.usage, 2), size: SIZE });
        // #3986 part 3 (Q-RTL1 A): Figma draws left to right only, so the panel says what changes in right-to-left text,
        // generated from the parts' `mirror` fields. No right-to-left variants. The wording is DRAFT for the owner.
        // #5510 (owner decision Q-RC10 A): then the family's sets built that way, in a file whose brand has them.
        { const use = [def, ...others].filter((d) => ctx.rtl?.(d.id)).map((d) => `\`rtl/${d.id}\``);
          const text = [...(s.rtl ? [`In RTL: ${s.rtl}`] : []), ...(use.length ? [`Use ${use.join(' and ')} on right-to-left pages.`] : [])].join(' ');
          if (text) blocks.push({ type: 'Paragraph', text, size: SIZE }); }
        // The family's items, the lead's first, each once (Q551 A on Q2): the counts are of the merged lists.
        const merged = (pick: (u: { do: string[]; dont: string[] }) => string[]): string[] => [...new Set([s, ...others.map((o) => {
          const u = docSections(o).sections.find((x) => x.id === 'usage');
          return u && u.id === 'usage' ? u : { do: [], dont: [] };
        })].flatMap((u) => pick(u).map(plain)))];
        const all = merged((u) => u.do), allDont = merged((u) => u.dont);
        const d = all.slice(0, PANEL_DO_ITEMS);
        const dn = allDont.slice(0, PANEL_DO_ITEMS);
        if (d.length || dn.length) blocks.push({ type: 'Do-Dont', do: d, dont: dn });
        if (all.length > d.length || allDont.length > dn.length)
          blocks.push({ type: 'Paragraph', text: `Showing ${d.length} of ${all.length} Do items and ${dn.length} of ${allDont.length} Don't items.`, size: SIZE });
        break;
      }
      case 'accessibility':
        for (const f of s.fields) field(f.label, f.text[0], 1);
        // A def whose only accessibility data is its WCAG list or its motion still has the section: it lists the first.
        if (!s.fields.length && s.wcag.length) field('WCAG', s.wcag[0], 1);
        if (!s.fields.length && !s.wcag.length && s.motion.length) field(s.motion[0].label, s.motion[0].text[0], 1);
        break;
      case 'content':
        if (s.guidelines) blocks.push({ type: 'Paragraph', text: firstSentences(s.guidelines, 2), size: SIZE });
        for (const f of s.patterns) field(f.label, f.text[0], 2);
        break;
      case 'theming':
        row = true;
        for (const m of s.modes) blocks.push({ type: 'Specimen', mode: m, caption: sentence(m) });
        break;
      case 'related': {
        // By family (#2970 Q5 A): each member shows as its family, and the panel's own family is dropped. EACH ONCE
        // ACROSS THE LISTS (#3552 Q-UG3 A): a family or component is listed in the first list that names it, in the
        // model's order, so Dialog's Buttons is Built from and not Often used with as well.
        const listed = new Set<string>();
        for (const l of s.lists) {
          const items: LinkItem[] = [];
          for (const id of l.ids) {
            const r = familyRef(id, name);
            if ((fam && r.def === fam.lead) || listed.has(r.def)) continue;
            listed.add(r.def);
            items.push(r);
          }
          if (items.length) blocks.push({ type: 'Links', label: l.label, items });
        }
        if (s.replaces.length) blocks.push({ type: 'Links', label: 'Replaces', items: s.replaces.map((r) => ({ name: plain(r) })) });
        break;
      }
    }
    if (!blocks.length) continue;
    sections.push({ id: s.id, title: s.title, blocks, ...(row ? { row } : {}) });
  }
  // THE FAMILY AS ONE COMPONENT (#2970 item 4, Q3 A and Q4 A): titled with its page's name, the lede the lead's summary,
  // and its parts listed, the lead first and then the page's order. THE LEAD BY ITS NAME ONLY (#3552 Q-UG4 A): the lede
  // is its summary, so its entry does not say that again.
  const family = others.length ? [def, ...others].map((d) => ({ name: nameInFamily(name(d.id), fam!.page), def: d.id, ...(d === def ? {} : { note: firstSentences(d.summary, 1) }) })) : undefined;
  const body = { def: def.id, title: family ? fam!.page : def.name, lede: plain(def.summary), ...(family ? { family } : {}), changed: lastChangedFor(def.id, ctx.releases), sections };
  return { ...body, hash: `${PANEL_FORMAT}:${fnv(JSON.stringify(body), false)}${fnv(JSON.stringify(body), true)}` };
};

const writeTag = (n: PNode, t: PanelTag): void => n.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_KEY, JSON.stringify({ ...t, id: String(n.id ?? '') }));

const byTail = <T extends { name: string }>(all: readonly T[], tail: string): T | undefined =>
  all.find((v) => v.name === tail || v.name.endsWith(`/${tail}`));

/** THE SETS RELATED LINKS TO (#2970 item 3): for each def a Links item names, its set in the file, found as the executor
 *  finds it, by its exact name, document-wide. A def with no set, or with more than one, is left out: its name is plain. */
export const panelLinks = (api: Pick<PanelApi, 'root'>, plan: PanelPlan): Record<string, string> => {
  const items = [...(plan.family ?? []), ...plan.sections.flatMap((s) => s.blocks).flatMap((b) => (b.type === 'Links' ? b.items : []))];
  const want = new Set(items.flatMap((i) => (i.def ? [i.def] : [])));
  if (!want.size) return {};
  const sets = (api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly PNode[]).filter((n) => n.type === 'COMPONENT_SET' && !n.removed && want.has(String(n.name)));
  const out: Record<string, string> = {};
  for (const d of [...want].sort()) { const hit = sets.filter((n) => n.name === d); if (hit.length === 1 && hit[0].id) out[d] = String(hit[0].id); }
  return out;
};
const linksKey = (l: Record<string, string>): string => JSON.stringify(l);




type Paint = { type?: string; visible?: boolean; opacity?: number; color?: { r: number; g: number; b: number }; boundVariables?: { color?: unknown } };
/** Every panel in the file, with its tag. */
const allPanels = (api: Pick<PanelApi, 'root'>): { node: PNode; tag: PanelTag }[] =>
  (api.root.findAllWithCriteria({ types: ['FRAME'], sharedPluginData: { namespace: DOC_PANEL_NS, keys: [DOC_PANEL_KEY] } }) as readonly PNode[])
    .flatMap((node) => { const tag = readPanelTag(node); return tag && !node.removed ? [{ node, tag }] : []; });
/**
 * THE TEXT PRISM3 WRITES INTO `defId`'s PANEL (#2968), today or before one panel per family (#2927): every string of its
 * plan; the wording #2927 changed (each part's own anatomy line, the def's own Do and Don't items and their count); a
 * chip row's "+n more"; the family line; and every text the file's `_Doc-block` template holds. Null for a def the
 * engine no longer has, whose panel then reads as edited: the safe direction.
 */
const SHOWN_ON = 'Shown on ';
/**
 * THE DRY RUN'S PANEL CHECK: 1 when an update would draw the set's panel, else 0. Read as the draw would draw it: the
 * same template lookup and the same plan. Due when the file can draw a panel and the set has none, or its panel was
 * drawn from another plan, or it is not where the set now puts it. A panel that is current is not due, edited or not,
 * and neither is one whose last draw was blocked by what still sits where it goes (`docPanelBlockers`).
 */
export const olderPanelDue = (api: Pick<PanelApi, 'root'>, set: PNode, plan: PanelPlan): number => {
  if (!findDocBlock(api) || !set.parent) return 0;
  // Blocked when last drawn, and the spot is still taken: the draw would be refused again (`docPanelBlockers`).
  if (docPanelBlockers(api, set, plan).length) return 0;
  const live = allPanels(api).filter(({ node, tag }) => tag.state === 'live' && tag.set === String(set.id ?? '') && node.parent === set.parent && ownPanel(node, tag));
  if (live.length !== 1) return 1;
  // A panel a family member still carries from before one panel per family (#2927): the draw replaces it.
  const others = new Set((panelFamily(plan.def)?.members ?? []).filter((m) => m !== plan.def));
  if (allPanels(api).some(({ node, tag }) => tag.state === 'live' && others.has(tag.def) && node.parent === set.parent) && earlierPanels(api, set, plan.def).length > 1) return 1;
  const p = live[0].node;
  const at = panelSpot(set);
  const near = (a: number | undefined, b: number) => Math.abs((a ?? 0) - b) <= 0.5;
  return p.getSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_PLAN) === plan.hash && near(p.x, at.x) && near(p.y, at.y)
    && (p.getSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_LINKS) ?? '') === linksKey(panelLinks(api, plan))
    && (p.getSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_WIDTH) ?? '') === String(panelWidthFor(set))
    && (p.getSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_LINE) ?? '') === firstLineKey(api) ? 0 : 1;
};

const boxOf = (n: PNode): Box => ({ x: n.x ?? 0, y: n.y ?? 0, width: n.width ?? 0, height: n.height ?? 0 });
/** THE NODES A PANEL AT `spot` WOULD LIE ON, as the draw tests it: every node on the parent but `skip` (the panels
 *  this draw replaces or moves aside) and `set`'s own furniture (#2902). Its labels and backdrop are Prism3's, drawn to
 *  fit the set and redrawn with it, so they never keep its panel out. Only by the furniture tag: an untagged
 *  `inverse-bg` is the designer's (Q172.5) and still blocks, as does another set's furniture, which stands for that set.
 *  Shared by the draw and the dry run, so the two cannot disagree. Nor do right-to-left sets (#5510) that start below the set:
 *  an update moves those under what is drawn (`settleRtl`), unless one with its updates off holds them (`rtlMoves`).
 *  One beside the set is where somebody put it, and blocks as anything else does (#6802). A build moves none, so every
 *  one blocks there (`rtlStays`, #6815). */
const blockersAt = (kids: readonly PNode[], spot: Box, skip: ReadonlySet<PNode>, set: PNode, rtlStays = false): PNode[] =>
  kids.filter((c) => !skip.has(c) && !(isRtlNode(c as never) && !rtlStays && rtlMoves(kids) && (c.y ?? 0) >= (set.y ?? 0) + (set.height ?? 0)) && !c.removed && readTag(c as never)?.set !== String(set.id ?? '\u0000') && !ownSpecPanel(c, set) && overlaps(spot, boxOf(c)));
/** The set's live spec panel (#2830): it sits right of the usage panel and moves right when the usage panel is drawn
 *  further right (`drawOlderPanel`), so it never keeps the usage panel out. */
const ownSpecPanel = (c: PNode, set: PNode): boolean => { const t = readSpecTag(c); return t?.state === 'live' && t.set === String(set.id ?? '\u0000'); };
/** Whether Update makes room past these blockers: each one is, or belongs to, a Prism3 set in the set's row and right of
 *  it, which the re-spacing moves `SET_GAP` past the panel (`respaceSets`). The dry run reads the moves themselves.
 *  A set whose updates are off holds the page still (#2956), so then no run makes room (#6414). */
const updateMakesRoom = (set: PNode, hits: readonly PNode[], kids: readonly PNode[]): boolean => !kids.some((k) => k.type === 'COMPONENT_SET' && readUpdatesOff(k) && prism3Set(k)) && hits.every((h) => {
  const o = ownerSet(h, kids);
  return !!o && o !== set && prism3Set(o) && (o.x ?? 0) > (set.x ?? 0)
    && (o.y ?? 0) < (set.y ?? 0) + (set.height ?? 0) && (o.y ?? 0) + (o.height ?? 0) > (set.y ?? 0);
});

type Blocked = Record<string, { h: number; w?: number; plan: string }>;
const readBlocked = (parent: PanelParent): Blocked => {
  try { return JSON.parse(parent.getSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_BLOCKED) || '{}') as Blocked; } catch { return {}; }
};
const writeBlocked = (parent: PanelParent, setId: string, rec: { h: number; w: number; plan: string } | null): void => {
  if (!parent.setSharedPluginData) return;
  const all = readBlocked(parent);
  if (rec) all[setId] = rec;
  else if (!(setId in all)) return;
  else delete all[setId];
  parent.setSharedPluginData(DOC_PANEL_NS, DOC_PANEL_BLOCKED, Object.keys(all).length ? JSON.stringify(all) : '');
};

/**
 * THE NODES THAT KEPT THIS SET'S PANEL FROM BEING DRAWN, and still would: read from the record the blocked draw left
 * (its height and plan) with the draw's own overlap test. Empty when there is no record for this plan, or the spot is
 * now clear: then the draw is worth trying, and `olderPanelDue` counts it.
 */
export const docPanelBlockers = (api: Pick<PanelApi, 'root'>, set: PNode, plan: PanelPlan): PNode[] => {
  const parent = set.parent as PanelParent | null | undefined;
  if (!parent) return [];
  const rec = readBlocked(parent)[String(set.id ?? '')];
  if (!rec || rec.plan !== plan.hash) return [];
  const at = panelSpot(set);
  const skip = new Set<PNode>([...earlierPanels(api, set, plan.def), ...(parent.children as readonly PNode[]).filter((c) => readPanelTag(c)?.state === 'kept' && readPanelTag(c)?.def === plan.def)]);
  return blockersAt(parent.children as readonly PNode[], { x: at.x, y: at.y, width: rec.w ?? PANEL_WIDTH, height: rec.h }, skip, set);
};

/** The text layer in a Do or Don't row: the part its item text is written into, read from the def (#2902). It is the
 *  nested Title's (#2456), and List.Item's own text layer had the same name, so a file not updated yet is written too. */
const ITEM_TEXT = componentDefs.find((d) => d.id === 'title')?.figmaProperties?.texts?.title?.part ?? '';
/** The TEXT layer named `name` under `n`, or `n` itself when it is that layer. */
const findText = (n: PNode | undefined, name: string): PNode | undefined =>
  n?.type === 'TEXT' && n.name === name ? n : (n?.children ?? []).reduce<PNode | undefined>((f, c) => f ?? findText(c, name), undefined);
/** A component property's key by its name: Figma suffixes it with `#id` on an instance. */
const propKey = (n: PNode, name: string): string | undefined =>
  Object.keys(n.componentProperties ?? {}).find((k) => k === name || k.startsWith(`${name}#`));

/** How many left columns a member's containers take (`leftColumns`), read off its layers as the host lays them out. */
const leftColumnsOf = (member: PNode, marks: readonly AnatomyMark[], every: readonly AnatomyMark[] = marks): number => {
  const M = boxOn(member);
  const found = shownParts(member, marks, every);
  const sides = containerSides(found.map((f) => ({ path: f.mark.path, container: f.mark.container, box: f.box })), M);
  const items = found.filter((f, k) => f.here && sides[k] === 'left').map((f) => ({ path: f.mark.path, top: f.box.y - M.y, height: f.box.height, blocked: leftBlocks(f, found, M.y) }));
  return items.length ? Math.max(...leftColumns(items).map((c) => c.column)) + 1 : 0;
};
/** The stage a specimen `w` wide needs: its padding on the right, and on the left its padding or, when the specimen
 *  carries a container's marker, the left gutter's columns of discs (`MARK_DISC`, #3773), whichever is more. No bracket
 *  tiers: a container's leader comes in from the gutter, so nested containers share a column wherever their discs fit. */
const stageFor = (w: number, columns: number): number =>
  w + STAGE_PAD + Math.max(STAGE_PAD, columns ? MARK_GAP + columns * (MARK_DISC + 2 * MARK_SEP) : 0);
/**
 * THE NARROWEST AN EXAMPLE MAY BE (#3205). Whether a member is `built` comes from the def alone, never from the sizing
 * the member reports: a root the def builds at a width (`placementWidth`, `builtSize` naming the member's value on its
 * axis, or `center` naming it, as Pagination's simple member at 428) is `built`. Its floor's width comes from the member:
 * the width the executor built it at; Dialog's center member 560, Banner's 480. Otherwise the root's literal `minWidth`,
 * per size where it is one per size (the member's `size`, else the def's default); else 0.
 */
export const exampleFloor = (def: ComponentDef | undefined, m: PNode | undefined): { built: boolean; width: number } => {
  const a = def?.anatomy;
  const root = a?.parts[a.root] as { kind?: string; placementWidth?: number; builtSize?: { axis: string; widths: Record<string, unknown> }; center?: { axis: string; value: string; placementWidth?: number }; minWidth?: number | Record<string, number> } | undefined;
  if (!root || root.kind !== 'box' || !m) return { built: false, width: 0 };
  const v = variantValues(m.name);
  const size = v.size ?? String(def?.props?.find((p) => p.name === 'size')?.default ?? '');
  const b = root.builtSize;
  const axisValue = b ? (b.axis === 'size' ? size : v[b.axis]) : undefined;
  // A member whose name does not carry the axis (a set built before it was one) is read as built: the def builds every
  // listed value at a width, so a fixed specimen at the member's width is right for each.
  // A `center` root is built at its width only at the member it names (#2518, #3211); every other member hugs as declared.
  const c = root.center;
  const built = typeof root.placementWidth === 'number' || (!!b && (axisValue === undefined || (axisValue in b.widths && b.widths[axisValue] !== 'hug')))
    || (!!c && typeof c.placementWidth === 'number' && v[c.axis] === c.value);
  if (built) return { built, width: Math.round(Number(m.width ?? 0)) };
  const min = root.minWidth;
  const w = typeof min === 'number' ? min : min && size in min ? min[size] : 0;
  return { built: false, width: w > 0 ? w : 0 };
};
/**
 * HOW WIDE A SET'S PANEL IS (#2970 Q1 A, Q2 A): every specimen at its member's own width, so the panel is as wide as its
 * widest stage needs plus its padding, never narrower than `PANEL_WIDTH`. Theming shows the default member twice side by
 * side, unless that row would make the panel `THEMING_ROW_MAX` or wider: then the two stack (`stack`). Pure on the set,
 * so Build's seat, the dry run's spacing and the apply all read the one number. A set with no def: its default only.
 */
export const panelLayout = (set: PNode, def: ComponentDef | undefined = componentDefs.find((d) => d.id === set.name)): { width: number; stack: boolean } => {
  const w0 = (set.children ?? [])[0]?.width ?? 0;
  const anatomy = def?.anatomy ? docSections(def).sections.find((s) => s.id === 'anatomy') : undefined;
  const marks = anatomy && anatomy.id === 'anatomy' ? anatomyMarks(def!, anatomy.parts.map((p) => p.id)) : [];
  const stages = anatomyMembers(set, marks).map((a) => stageFor(a.member.width ?? 0, leftColumnsOf(a.member, a.marks, marks)));
  const row = 2 * stageFor(w0, 0) + MODE_GAP;
  const stack = row + 2 * PANEL_PAD >= THEMING_ROW_MAX;
  return { width: Math.ceil(Math.max(PANEL_WIDTH - 2 * PANEL_PAD, stageFor(w0, 0), ...stages, stack ? 0 : row) + 2 * PANEL_PAD), stack };
};
export const panelWidthFor = (set: PNode): number => panelLayout(set).width;

type PanelDrawOptions = { names?: (id: string) => string; releases?: PanelReleases; rtl?: HasRtl; rtlStays?: boolean };
/** The modes Theming shows: those of the file's color collection (the one holding `color/background/primary`) that
 *  `PANEL_MODES` names, in that order, with each one's collection and id for pinning. None before a theme. */
const panelModes = async (api: Pick<PanelApi, 'variables'>): Promise<{ modes: string[]; pin: Map<string, { collection: unknown; modeId: string }> }> => {
  const pin = new Map<string, { collection: unknown; modeId: string }>();
  const vars = api.variables;
  if (!vars?.getLocalVariableCollectionsAsync) return { modes: [], pin };
  const ground = byTail(await vars.getLocalVariablesAsync(), 'color/background/primary');
  const cols = await vars.getLocalVariableCollectionsAsync();
  const col = cols.find((c) => c.id === ground?.variableCollectionId);
  if (!col) return { modes: [], pin };
  for (const m of PANEL_MODES) {
    const mode = col.modes.find((x) => x.name.toLowerCase() === m);
    if (mode) pin.set(m, { collection: col, modeId: mode.modeId });
  }
  return { modes: [...pin.keys()], pin };
};
/**
 * Draw the usage panel for `def`'s family beside `def`'s set fresh: place a new panel beside the set unless something
 * sits there, then remove the set's earlier panels that are unedited (its family's per-def panels among them, #2927) and
 * keep aside the edited ones. A draw that is refused (`wholeDraw`) or blocked removes neither (#5898). Only the family's
 * lead draws one (`leadsPanel`): for any other member this returns at once, having drawn and removed nothing. Never throws
 * for a missing template.
 */
export const drawOlderPanel = (host: PanelApi, set: PNode, def: ComponentDef, opts: PanelDrawOptions = {}): Promise<PanelOutcome> =>
  wholeDraw(host, (api, made) => drawPanel(api, set, def, opts, made));
const drawPanel = async (api: PanelApi, set: PNode, def: ComponentDef, opts: PanelDrawOptions, made: PNode[]): Promise<PanelOutcome> => {
  const out: PanelOutcome = { def: def.id, drawn: false, sections: [], replaced: 0, kept: [], skipped: [], misses: [], grounds: [] };
  const fam = panelFamily(def.id);
  if (fam && fam.lead !== def.id) return out;
  const parent = set.parent as PanelParent | null | undefined;
  if (!parent || typeof parent.insertChild !== 'function') { out.skipped.push(`No usage sheet for ${def.id}: the set has no parent to place it on`); return out; }
  const blocks = findDocBlock(api);
  if (!blocks) { out.missing = [DOC_BLOCK_SET]; return out; }
  // #5250: the template's label offset worked out again from the brand's type as it is now, before any block is drawn.
  const tmpl: string[] = [];
  try { repairDocBlock(blocks as DNode, api as never, tmpl); } catch { /* the blocks are drawn as the template has them */ }
  made.length = 0;   // the template's own layers, never taken back with a refused panel
  if (tmpl.length) out.template = [...new Set(tmpl)];
  const variant = (type: DocBlockType, size: DocBlockSize = SIZE): PNode | undefined => (blocks.children ?? []).find((m) => m.name === docBlockVariant(type, size));
  const { modes, pin } = await panelModes(api);
  const plan = planOlderPanel(def, { modes, names: opts.names, releases: opts.releases, rtl: opts.rtl });

  // THE EARLIER PANELS wait for the fresh one to land (#5898), and stay exactly as they are if it cannot.
  const edited: PNode[] = [], unedited: PNode[] = [];
  for (const p of earlierPanels(api, set, def.id)) (await panelUnedited(api, p) ? unedited : edited).push(p);

  const vars = api.variables ? await api.variables.getLocalVariablesAsync() : [];
  const variableAt = tailFinder(vars);
  const loadFont = fontLoader(api);
  /** Each mode's stage ground (#5242): the Specimen block's stage color in that mode, as the file resolves it. */
  const grounds = new Map([...pin].flatMap(([m, { modeId }]) => { const g = groundIn(vars, BLOCK_COLORS.stage, modeId, variableAt); return g ? [[m, g] as const] : []; }));
  /** The member a mode's example shows (#5242): one that reads on that mode's ground. */
  const exampleFor = (mode: string | undefined): PNode | undefined => {
    const ground = mode ? grounds.get(mode) : undefined;
    if (!member || !ground) return member;
    const m = groundExample(set, member, ground);
    const ink = m ? null : fixedInk(member);
    if (ink) out.grounds!.push(`The ${mode} example of ${def.id} is drawn at ${formatRatio(contrast(ink, ground))} on its ground, under the ${NON_TEXT_FLOOR}:1 floor for a non-text mark; no member of its set clears it, so it shows the default`);
    return m ?? member;
  };
  const paint = (tail: string): unknown[] => {
    const v = variableAt(tail);
    if (!v || !api.variables) { out.misses.push(tail); return []; }
    return [api.variables.setBoundVariableForPaint({ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 1, b: 1 } } as never, 'color', v as never)];
  };
  const frame = (name: string, dir: 'HORIZONTAL' | 'VERTICAL', gap: number): PNode => {
    const f = api.createFrame();
    f.name = name;
    f.fills = [];
    f.layoutMode = dir;
    f.itemSpacing = gap;
    hugY(f);
    return f;
  };
  /** HUG ITS HEIGHT (#5241), as the spec panel's frames do (#4883): a frame the plugin creates keeps `createFrame`'s
   *  fixed 100px height unless told to hug, so Theming's row of modes clipped a member taller than that (a text field cut
   *  off at its foot). Its padding stays the block's own, the same above and below. */
  const hugY = (n: PNode): void => { try { n.layoutSizingVertical = 'HUG'; } catch { /* outside auto layout */ } };
  const fill = (n: PNode): void => { try { n.layoutSizingHorizontal = 'FILL'; } catch { /* outside auto layout */ } };
  /** How a code span is drawn, looked up once, at the first code span (#3552 Q-UG2 A): the file's code style with its font
   *  loaded; else, when the file has no code style because the brand names no code face (#4806), the tool's own mono
   *  (`TOOL_MONO`, the first face the host loads); null when neither can be drawn, a miss named once. */
  type CodeDraw = { style: string } | { font: { family: string; style: string } };
  let codeDraw: CodeDraw | null | undefined;
  const codeDrawOf = async (): Promise<CodeDraw | null> => {
    if (codeDraw !== undefined) return codeDraw;
    const s = byTail((await api.getLocalTextStylesAsync?.()) ?? [], CODE_STYLE);
    if (s) {
      codeDraw = { style: s.id };
      if (s.fontName) {
        try { await api.loadFontAsync(s.fontName); } catch { out.misses.push(`${s.fontName.family} ${s.fontName.style} unavailable, so code is drawn as plain text`); codeDraw = null; }
      }
      return codeDraw;
    }
    for (const font of TOOL_MONO) {
      try { await api.loadFontAsync(font); codeDraw = { font }; return codeDraw; } catch { /* the next face */ }
    }
    out.misses.push(`no monospace face (${TOOL_MONO.map((f) => f.family).join(', ')}), so code is drawn as plain text`);
    codeDraw = null;
    return codeDraw;
  };
  /** Write `text` into a layer, and when `type` is given, its size and letter-spacing over the block's text style. A code
   *  span in it is written without its backticks and drawn in the code style (#3552 Q-UG2 A). */
  const write = async (n: PNode | undefined, text: string, what: string, type?: { size: number; tracking: number }): Promise<boolean> => {
    if (!n) { out.misses.push(`${DOC_BLOCK_SET} has no ${what} layer`); return false; }
    const f = n.fontName as { family?: unknown; style?: unknown } | undefined;
    if (!f || typeof f.family !== 'string' || typeof f.style !== 'string') { out.misses.push(`${what}: mixed or unreadable font`); return false; }
    try { await loadFont({ family: f.family, style: f.style }); } catch { out.misses.push(`${f.family} ${f.style} unavailable`); return false; }
    const shown = codeRuns(text);
    n.characters = shown.text;
    if (shown.runs.length) {
      const code = await codeDrawOf();
      if (code) for (const [a, b] of shown.runs) {
        if ('style' in code) {
          try { await n.setRangeTextStyleIdAsync?.(a, b, code.style); } catch { out.misses.push(`${what}: code not drawn in ${CODE_STYLE}`); }
        } else {
          try { n.setRangeFontName?.(a, b, code.font); } catch { out.misses.push(`${what}: code not drawn in ${code.font.family}`); }
        }
      }
    }
    if (type) {
      try { n.fontSize = type.size; n.letterSpacing = { value: type.tracking, unit: 'PERCENT' }; } catch { out.misses.push(`${what}: size not set`); }
    }
    return true;
  };
  const links = panelLinks(api, plan);
  const block = (type: DocBlockType, size?: DocBlockSize): PNode | undefined => {
    const v = variant(type, size);
    const i = v?.createInstance?.();
    if (!i) out.misses.push(`${DOC_BLOCK_SET} has no ${docBlockVariant(type, size ?? SIZE)} variant`);
    else made.push(i);
    return i;
  };
  const { markFace, disc, drawMarkers } = partMarkers(api, out.misses);
  const setBool = (i: PNode, name: string, value: boolean): void => { const k = propKey(i, name); if (k) i.setProperties?.({ [k]: value }); };

  // The member the specimens show: the set's own default, its first.
  const member = (set.children ?? [])[0];
  const layout = panelLayout(set, def);
  const panel = frame(`${plan.title} usage`, 'VERTICAL', SECTION_GAP);
  panel.paddingTop = PANEL_PAD; panel.paddingRight = PANEL_PAD; panel.paddingBottom = PANEL_PAD; panel.paddingLeft = PANEL_PAD;
  panel.fills = paint('color/background/primary');
  panel.strokes = paint('color/border/secondary');
  panel.strokeWeight = 1;
  panel.resize?.(layout.width, 1);
  panel.layoutSizingHorizontal = 'FIXED';
  panel.layoutSizingVertical = 'HUG';
  // The anatomy's specimens, each with the marks whose parts it shows (#2916).
  const anatomy: MarkedSpecimen[] = [];
  /** THE SPECIMEN AT ITS MEMBER'S OWN WIDTH (#2970 Q1 A), NEVER UNDER WHAT THE DEF DECLARES (#3205). The swap keeps the
   *  sizing the template's placeholder had, a Badge's hug, so a member built at a width that hugs its content instead
   *  lays its fill-width text out at its narrowest: Banner's text went one letter per line, Checkbox.Row's label
   *  wrapped, and Dialog's anatomy drew about 60px wide, its title one letter per line (#3205). Which members show at a
   *  width (`specimenWidth`): a def that builds its root at a width (`placementWidth`, `builtSize`, `center`), whatever
   *  sizing the member reports, and any member that reads FIXED, each at its member's width. Any other member hugs, and
   *  takes its main's own floor, as every instance does.
   *
   *  NO WIDTH IS WRITTEN TO THE SPECIMEN. It is a layer inside its `_Doc-block` instance, and Figma silently drops a width
   *  written to one (`resize`, `minWidth`: the live run of 0.205.0, docs/45 §6), while it keeps a sizing mode
   *  and a padding. #3211 and #3318 set FIXED, `resize` and `minWidth`: only the FIXED held, so in the template each
   *  specimen froze at the width it hugged (Dialog 62px with no floor, Accordion at its 120px floor, its title wrapped and
   *  "components" broken across lines; owner review, 2026-11-13). So the specimen FILLs its stage, and the stage's
   *  left and right padding leave exactly the member's width between them, the spare split evenly so it stays centered
   *  (`fitSpecimens`). The stage FILLs its block, so its width is the panel's, which `panelLayout` already makes wide
   *  enough; a stage still too narrow widens the panel. */
  /** Every specimen drawn, with its member: fitted again once the panel is on the page and after the markers' gutters. */
  const sized: { i: PNode; m: PNode }[] = [];
  /** Each stage's left padding before the spare is split: the stage's own, or the markers' gutter (`drawMarkers`). */
  const baseLeft = new Map<PNode, number>();
  const specimenWidth = (m: PNode): number => {
    const floor = exampleFloor(def, m);
    return floor.built || m.layoutSizingHorizontal !== 'HUG' ? Math.max(Math.round(Number(m.width ?? 0)), floor.width) : 0;
  };
  const sizeSpecimen = (i: PNode, m: PNode): void => {
    if (!sized.some((x) => x.i === i)) sized.push({ i, m });
    const sp = find(i, 'specimen');
    if (!sp) return;
    const want = specimenWidth(m);
    try {
      if (want > 0) {
        sp.layoutSizingHorizontal = 'FILL';
        if (m.layoutSizingVertical === 'HUG' || exampleFloor(def, m).built) sp.layoutSizingVertical = 'HUG';
      } else sp.layoutSizingHorizontal = 'HUG';
    } catch { out.misses.push(`the specimen of ${def.id} could not take its member's width`); }
  };
  /** Each stage's padding set so its FILLing specimen is its member's width, centered; the panel widened when a stage
   *  is too narrow for that. A hugging specimen's stage keeps its left gutter and `STAGE_PAD` on the right. */
  const fitSpecimens = (): void => {
    const place = (): number => {
      let short = 0;
      for (const { i, m } of sized) {
        const sp = find(i, 'specimen');
        const stage = sp?.parent as PNode | undefined;
        if (!sp || !stage) continue;
        const want = specimenWidth(m);
        const left = baseLeft.get(stage) ?? Number(stage.paddingLeft ?? STAGE_PAD);
        if (!baseLeft.has(stage)) baseLeft.set(stage, left);
        const spare = want > 0 ? Number(stage.width ?? 0) - left - STAGE_PAD - want : 0;
        short = Math.max(short, -spare);
        const half = Math.max(0, spare) / 2;
        try { stage.paddingLeft = left + Math.floor(half); stage.paddingRight = STAGE_PAD + Math.ceil(half); }
        catch { out.misses.push(`the specimen of ${def.id} could not take its member's width`); }
      }
      return short;
    };
    for (let k = 0; k < 4; k++) {
      const short = place();
      if (short <= 0) return;
      panel.resize?.(Math.ceil(Number(panel.width ?? 0) + short), panel.height ?? 1);
      panel.layoutSizingVertical = 'HUG';
    }
  };
  const showSpecimen = async (i: PNode, m: PNode | undefined, mode?: string, caption?: string): Promise<void> => {
    // The mode before the component it shows, as a sheet's marks are (#6685).
    if (mode) {
      const pm = pin.get(mode);
      if (pm && i.setExplicitVariableModeForCollection) i.setExplicitVariableModeForCollection(pm.collection, pm.modeId);
      else out.misses.push(`the ${mode} mode could not be pinned`);
    }
    const key = propKey(i, SPECIMEN);
    if (key && m?.id) {
      i.setProperties?.({ [key]: String(m.id) });
      sizeSpecimen(i, m);
      if (!await specimenShows(i, String(m.id))) out.misses.push(`An example for ${def.id} still shows another component`);   // #4900. DRAFT
    }
    else out.misses.push(`No specimen for ${def.id}: ${key ? 'the set has no member' : `${DOC_BLOCK_SET} has no ${SPECIMEN} property`}`);
    if (caption) await write(findText(i, 'caption'), caption, 'caption');
    else setBool(i, CAPTION, false);
  };
  /**
   * EVERY LISTED NUMBER ON A SPECIMEN (#2916, Q551 A on Q3). The default member shows what it can, a hidden part shown
   * through the boolean that hides it. A part it cannot show is drawn on one more specimen, of the member that shows
   * the most of what is left, and so on, numbered across them. A part no member shows is listed and named in the run.
   */
  const markSpecimens = async (into: PNode, first: PNode, marks: readonly AnatomyMark[]): Promise<void> => {
    let left = [...marks];
    const refused = new Set<AnatomyMark>();
    const take = (i: PNode): number => {
      const spec = find(i, 'specimen');
      if (!spec) return 0;
      const here = left.filter((m) => reveal(spec, m.path, () => refused.add(m)));
      left = left.filter((m) => !here.includes(m));
      if (here.length) anatomy.push({ spec, stage: find(i, 'stage'), marks: here });
      return here.length;
    };
    take(first);
    const used = new Set<PNode | undefined>([member]);
    const was = variantValues(member?.name);
    while (left.length) {
      let best: PNode | undefined, most = 0;
      for (const m of set.children ?? []) {
        if (used.has(m)) continue;
        const c = left.filter((x) => showable(m, x.path)).length;
        if (c > most) { best = m; most = c; }
      }
      if (!best) break;
      used.add(best);
      const i = block('Specimen');
      if (!i) break;
      into.appendChild?.(i);
      fill(i);
      const now = variantValues(best.name);
      // DRAFT wording (Q10): the axes on which this member differs from the default.
      await showSpecimen(i, best, undefined, `${SHOWN_ON}${Object.keys(now).filter((k) => now[k] !== was[k]).map((k) => `${k} ${now[k]}`).join(', ') || best.name}`);
      // A member that held the parts but could not show them (a boolean the host refused): no specimen, and no more.
      if (!take(i)) { i.remove?.(); break; }
    }
    for (const m of left) out.misses.push(refused.has(m) ? `part ${m.n} (${m.part}) stayed hidden, because Figma refused to show it` : `part ${m.n} (${m.part}) is shown by no member of ${def.id}'s set`);
  };

  const header = frame('header', 'VERTICAL', 8);
  panel.appendChild?.(header);
  fill(header);
  for (const [type, size, text] of [['Heading', 'lg', plan.title], ['Paragraph', 'md', plan.lede]] as const) {
    const i = block(type, size);
    if (!i) continue;
    header.appendChild?.(i); fill(i);
    await write(findText(i, 'text'), text, 'text', type === 'Heading' ? TITLE_TYPE : undefined);
  }

  /** #5250: an entry drawn with no px description line to line its disc up on, named once in the run. */
  let unlined = false;
  const draw = async (into: PNode, b: PanelBlock): Promise<void> => {
    const i = block(b.type === 'Links' ? 'Field' : b.type, b.type === 'Heading' || b.type === 'Paragraph' ? b.size : SIZE);
    if (!i) return;
    // A NUMBERED ANATOMY ENTRY (#2927, owner decision Q2927-R1 A): a row of its part's disc, the one `disc` draws for the
    // specimen's marker, then the Field block, so the list and the specimen read their number from one drawing.
    if (b.type === 'Field' && b.n !== undefined) {
      await markFace();
      const row = frame(`entry ${b.n}`, 'HORIZONTAL', ENTRY_GAP);
      into.appendChild?.(row);
      fill(row);
      // #5250: the disc and the Field block padded down to one first line, read before the text is written.
      const slot = frame(MARK_SLOT, 'VERTICAL', 0);
      slot.appendChild?.(disc(b.n));
      row.appendChild?.(slot);
      try { slot.layoutSizingHorizontal = 'HUG'; } catch { /* outside auto layout */ }
      row.appendChild?.(i);
      i.layoutGrow = 1;
      const pads = entryPads(i);
      if (!pads) unlined = true;
      else {
        slot.paddingTop = pads.disc;
        if (pads.field) i.paddingTop = pads.field;
      }
    } else {
      into.appendChild?.(i);
      fill(i);
    }
    switch (b.type) {
      case 'Heading': case 'Paragraph': await write(findText(i, 'text'), b.text, 'text'); break;
      case 'Field': await write(findText(find(i, 'row') ?? i, 'label'), b.label, 'label'); await write(findText(find(i, 'row') ?? i, 'text'), b.text, 'text'); break;
      case 'Do-Dont':
        // More room above the columns (#2970 item 2): the block's own Top padding spacer, over the section's gap.
        setBool(i, TOP_PADDING, true);
        for (const [col, items] of [['do', b.do], ['dont', b.dont]] as const) {
          const c = find(i, col);
          if (!c) { out.misses.push(`${DOC_BLOCK_SET} has no ${col} column`); continue; }
          if (!items.length) { c.visible = false; continue; }
          for (let k = 1; k <= DO_ROWS; k++) {
            const row = find(c, `item${k}`);
            if (!row) { if (k <= items.length) out.misses.push(`${DOC_BLOCK_SET} has no item${k} in ${col}`); continue; }
            if (k > items.length) { row.visible = false; continue; }
            await write(findText(row, ITEM_TEXT), items[k - 1], 'item text');
          }
        }
        break;
      case 'Chips': {
        await write(findText(i, 'label'), b.label, 'label');
        const shown = b.chips.length > CHIP_SLOTS ? [...b.chips.slice(0, CHIP_SLOTS - 1), `+${b.chips.length - CHIP_SLOTS + 1} more`] : b.chips;
        for (let k = 1; k <= CHIP_SLOTS; k++) {
          const chip = find(i, `chip${k}`);
          if (!chip) { if (k <= shown.length) out.misses.push(`${DOC_BLOCK_SET} has no chip${k}`); continue; }
          if (k > shown.length) { chip.visible = false; continue; }
          await write(findText(chip, 'label'), shown[k - 1], 'chip label');
        }
        if (b.note) await write(findText(i, 'note'), b.note, 'note');
        else setBool(i, CAPTION, false);
        break;
      }
      case 'Links': {
        // One line per item, bulleted, each name a link to its component's set where the file has one (#2970 item 3).
        const row = find(i, 'row') ?? i;
        await write(findText(row, 'label'), b.label, 'label');
        const t = findText(row, 'text');
        if (!(await write(t, b.items.map(linkLine).join('\n'), 'text')) || !t) break;
        try { t.setRangeListOptions?.(0, String(t.characters).length, { type: 'UNORDERED' }); } catch { out.misses.push(`${b.label}: list bullets not set`); }
        // Only the name is the link; a note after it is plain. Offsets are in the written text, its backticks removed.
        let at = 0;
        for (const x of b.items) {
          const node = x.def ? links[x.def] : undefined;
          const len = codeRuns(x.name).text.length;
          if (node) {
            try { t.setRangeHyperlink?.(at, at + len, { type: 'NODE', value: node }); t.setRangeTextDecoration?.(at, at + len, 'UNDERLINE'); }
            catch { out.misses.push(`${b.label}: no link to ${x.name}`); }
          }
          at += codeRuns(linkLine(x)).text.length + 1;
        }
        break;
      }
      case 'Specimen': {
        const shown = exampleFor(b.mode);
        await showSpecimen(i, shown, b.mode, b.caption && b.mode ? groundCaption(b.caption, member, shown) : b.caption);
        if (b.marks?.length) await markSpecimens(into, i, b.marks);
        break;
      }
    }
  };

  // THE FAMILY (#2927, #2970 Q4 A): every set the panel covers, as a bulleted list under the lede, each name linked to its
  // set and followed by its own summary. DRAFT label (Q10).
  if (plan.family) await draw(header, { type: 'Links', label: 'In this family', items: plan.family });

  // LAST CHANGED IN (#2889, #2858 piece 2, Q479.3 A): under the header, above Overview, as the approved wireframe places
  // it. No block type of its own: the version line is a Heading block and the release's items a Paragraph block under
  // it, bulleted. The wording is the approved wireframe's ("Last changed in", "Unchanged since").
  if (plan.changed.length) {
    const lc = frame(LAST_CHANGED, 'VERTICAL', 4);
    panel.appendChild?.(lc);
    fill(lc);
    const h = block('Heading', SIZE);
    if (h) { lc.appendChild?.(h); fill(h); await write(findText(h, 'text'), plan.changed[0], 'text'); }
    const items = plan.changed.slice(1);
    const para = items.length ? block('Paragraph', SIZE) : undefined;
    if (para) {
      lc.appendChild?.(para); fill(para);
      const t = findText(para, 'text');
      if (await write(t, items.join('\n'), 'text') && t) {
        try { t.setRangeListOptions?.(0, String(t.characters).length, { type: 'UNORDERED' }); } catch { out.misses.push('Last changed in: list bullets not set'); }
      }
    }
  }

  for (const s of plan.sections) {
    const d = block('Divider');
    if (d) { panel.appendChild?.(d); fill(d); }
    const sec = frame(s.title, 'VERTICAL', 8);
    sec.setSharedPluginData?.(DOC_PANEL_NS, DOC_SECTION_KEY, s.id);
    panel.appendChild?.(sec);
    fill(sec);
    const h = block('Heading', SIZE);
    if (h) { sec.appendChild?.(h); fill(h); await write(findText(h, 'text'), s.title, 'text', SECTION_TYPE); }
    // Theming's modes side by side, or stacked when side by side would be too wide (#2970 Q2 A).
    const side = !!s.row && !layout.stack;
    const into = s.row ? frame('modes', side ? 'HORIZONTAL' : 'VERTICAL', MODE_GAP) : sec;
    if (s.row) { sec.appendChild?.(into); fill(into); }
    for (const b of s.blocks) {
      await draw(into, b);
      if (side) { const last = (into.children ?? []).slice(-1)[0]; if (last) last.layoutGrow = 1; }
    }
    out.sections.push(s.id);
  }
  if (unlined) out.misses.push(`the part discs of ${def.id} sit at the top of their entries: ${DOC_BLOCK_SET}'s description has no px line height`);

  const at = panelSpot(set);
  parent.appendChild(panel);
  panel.x = at.x;
  panel.y = at.y;
  // FITTED AGAIN WHERE IT LANDS (#3205 follow-up): each specimen's sizing mode set again, and its stage's padding fitted
  // to the stage's width there, once nothing above it moves again. That is before the markers, which are placed from
  // the specimens' final boxes.
  for (const { i, m } of sized) sizeSpecimen(i, m);
  fitSpecimens();
  out.marked = await drawMarkers(anatomy, { into: () => panel, left: baseLeft, settle: (needs) => {
    fitSpecimens();
    // A GUTTER WIDER THAN THE RULE ALLOWED (the host laid a specimen out unlike its member, so its discs took more columns
    // than `leftColumnsOf` read): the panel widens again, before the places are read, so every specimen keeps its width.
    const need = Math.max(0, ...needs()) + 2 * PANEL_PAD;
    if (need > (panel.width ?? 0)) { panel.resize?.(Math.ceil(need), panel.height ?? 1); panel.layoutSizingVertical = 'HUG'; }
    fitSpecimens();
  } });

  // NOTHING UNDER IT: every other node on the parent, the set and its labels included, but the earlier panels this
  // draw is about to remove or move, and the kept ones it moves when they are in the way.
  const box = boxOf;
  const kids = parent.children as readonly PNode[];
  const kept = kids.filter((c) => readPanelTag(c)?.state === 'kept' && readPanelTag(c)?.def === def.id);
  const movers = new Set<PNode>([panel, ...unedited, ...edited.filter((e) => e.parent === parent), ...kept]);
  const hits = blockersAt(kids, box(panel), movers, set, opts.rtlStays);
  if (hits.length) {
    // Recorded, so the dry run does not list it as due again until the spot is clear (`docPanelBlockers`).
    writeBlocked(parent, String(set.id ?? ''), { h: panel.height ?? 0, w: panel.width ?? PANEL_WIDTH, plan: plan.hash });
    panel.remove?.();
    markAnchor(set, 'panel', null);
    out.sections = [];
    delete out.marked;
    const hit = hits[0];
    out.skipped.push(updateMakesRoom(set, hits, kids)
      ? `${notDrawn(set, def.id)}: "${hit.name ?? 'a layer'}" sits right of the set, where the sheet goes. Run Update file to make room, then the sheet is drawn`
      : `${notDrawn(set, def.id)}: "${hit.name ?? 'a layer'}" sits right of the set, where the sheet goes. Move it, then build again or run Update file`);
    return out;
  }
  writeBlocked(parent, String(set.id ?? ''), null);

  const family = fam && fam.members.length > 1 ? { family: fam.page } : {};
  writeTag(panel, { v: 1, def: def.id, set: String(set.id ?? ''), state: 'live', ...family });
  panel.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_LINKS, linksKey(links));
  panel.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_WIDTH, String(layout.width));
  panel.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_LINE, firstLineKey(api));
  panel.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_PRINT, await panelPrint(panel));
  // The first earlier panel goes while the new one can still be taken back, so a refusal there leaves the set the panel it
  // had. From then on nothing here throws, so the new one stays, whatever is refused.
  const clear = (p: PNode | undefined): void => { if (p) { removeOwn(p, DOC_PANEL_KEY); out.replaced++; } };
  clear(unedited.shift());
  out.drawn = true;
  // #5012 (Q5012.1 B): the panel is the set's panel anchor (`set-moved.ts`), so the file read sees the set moved away.
  markAnchor(set, 'panel', panel);

  // THE EDITED PANELS, KEPT ASIDE: renamed, retagged, and moved below everything in the panel's column on this parent.
  const below = (n: PNode): void => {
    const x = panel.x ?? 0;
    const col = (parent.children as readonly PNode[]).filter((c) => c !== n && !c.removed && (c.x ?? 0) < x + (n.width ?? 0) && x < (c.x ?? 0) + (c.width ?? 0));
    n.x = x;
    n.y = Math.max(...col.map((c) => (c.y ?? 0) + (c.height ?? 0))) + PANEL_GAP;
  };
  // THE SET'S SPEC PANEL (#2830, Q2830.1 B) sits `SPEC_GAP` right of its usage panel: a usage panel drawn further right
  // (its set grew wider) pushes it right, so the two never overlap and the spec panel keeps its gap. Done before the
  // edited panels go below everything, so they are measured clear of it. A kept spec panel is the designer's and stays put.
  try {
    unedited.forEach(clear);
    const specs = (parent.children as readonly PNode[]).filter((c) => !c.removed && ownSpecPanel(c, set));
    for (const sp of specs) {
      if (overlaps({ ...box(panel), width: (panel.width ?? 0) + SPEC_GAP }, box(sp))) sp.x = (panel.x ?? 0) + (panel.width ?? 0) + SPEC_GAP;
    }
    for (const e of edited) {
      nameCopies(e, DOC_PANEL_KEY);
      if (!String(e.name ?? '').endsWith(' (edited)')) e.name = `${e.name ?? `${def.name} usage`} (edited)`;
      writeTag(e, { v: 1, def: def.id, set: String(set.id ?? ''), state: 'kept', ...family });
      if (e.parent === parent) below(e);
      out.kept.push(String(e.name));
    }
    // #5977: what is left beside the new panel with no id is a copy or an original nobody can tell from one, so it is named here.
    // Later, on its own there, it would read as Prism3's.
    nameCopies(panel, DOC_PANEL_KEY);
    nameLeft(parent, def.id, setIds(api), DOC_PANEL_KEY);
    for (const k of kept) if (overlaps(box(panel), box(k)) || specs.some((sp) => overlaps(box(sp), box(k)))) below(k);
    // Last: until it is written the panel reads as due (`olderPanelDue`), so the next update clears what is still under it.
    panel.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_PLAN, plan.hash);
  } catch { out.skipped.push(`The new usage sheet for ${def.id} is drawn, but Figma refused the last step. Run Update file again`); }
  out.misses = [...new Set(out.misses)];
  return out;
};

/**
 * Before a set is built on `page`: its def's unedited panels whose set is gone come off, as its labels do, so the new
 * set's placement does not measure them. An edited one stays. Returns how many went.
 */
export const clearOrphanPanels = async (api: Pick<PanelApi, 'root'>, page: unknown, defId: string): Promise<number> => {
  const present = setIds(api);
  let n = 0;
  for (const p of allPanels(api).filter(({ node, tag }) => tag.state === 'live' && tag.def === defId && node.parent === page && !present.has(tag.set) && ownPanel(node, tag, true))) {
    if (await panelUnedited(api, p.node)) { removeOwn(p.node, DOC_PANEL_KEY); n++; }
  }
  nameLeft(page, defId, present, DOC_PANEL_KEY);
  return n;
};
