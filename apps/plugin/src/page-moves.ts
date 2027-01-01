/**
 * SETS MOVE TO THE PAGE THE TAXONOMY NAMES NOW (#2989, owner decision Q656 A) — on a file built before a part joined its
 * consumer's page, the part's set still sits on its old page (`↳ Breadcrumb Item`, `↳ Code Cell`). Update and Set up
 * file both move it, through this one module, so the two cannot disagree on what moves.
 *
 * WHAT MOVES: a set Prism3 built (`prism3Set`), named for one of the defs a `FORMER_PAGES` entry lists, found at the top
 * level of that entry's page. A single-component def (#3148, the provider logos) has no set: its components Prism3 built,
 * each a top-level `<id>/<value>`, move together as one, under the def's current id or an earlier one the ledger
 * renames into it (the update renames them after the move). A set anywhere else is where a designer put it and stays, as does a set a designer
 * built under the same name. With the set go the nodes that are its own by tag (`ownerSet`): its labels, its backdrop
 * and its live usage panel, so the page it leaves holds nothing of it. A usage panel moved onto a page another set
 * leads is replaced there by the lead's next draw, or kept aside if a designer edited it, as any family member's
 * earlier panel is (#2927).
 *
 * WHAT IS KEPT: the nodes are moved, never rebuilt, so every id, every instance placed from the set, every override and
 * every hand edit (#2956) comes with it.
 *
 * NO MOVE EVER DELETES A PAGE (the owner's standing rule, #2989): a page the move leaves with nothing on it is named in
 * the result, for the owner to delete. So is one left holding only its own page header, the one a build placed there
 * (#5391, owner decision 2026-12-14): the header names a page with nothing under it, and stays until the page goes.
 * Clean up offers such a page as removable (#5392, owner decision 2026-12-17), opt-in, and only while it is still that
 * empty (`emptyFormerPages`, `removeEmptyFormerPages`).
 *
 * WHERE IT LANDS: right of everything on the destination page, `SET_GAP` past it, level with the page's top set, so it
 * overlaps nothing. The Update's re-spacing (#2542) then tidies the row where every set on the page is one it reads.
 */
import { FORMER_PAGES, NEST_PREFIX, leafForDef, leafPageName, movesClause, TAXONOMY, type Taxonomy } from './file-taxonomy';
import type { TableMove } from './style-guide';

/** THE STYLE-GUIDE TABLES ON A FORMER PAGE (#3171): the same page-move path for a table, which lives with the style guide's
 *  own plugin data (`style-guide.ts`), since the style-guide run calls it too (owner decision Q3171.7 A). */
export { tableMovesDue, relocateTables, type TableMove } from './style-guide';
import { resolveComponentPage, type PagesApi, type PageLike } from './file-setup';
import { ownerSet, prism3Set, type PNode } from './doc-panel';
import { isSheetNode, settleSheets } from './sheet-place';
import { SET_GAP, STAMP_KEY } from './write-components';
import { NS } from './persist-figma';
import { builtByPrism3, readBaseline } from './member-baseline';
import { formerDefIds } from '@prism3/engine';
import { isStandaloneComponentOf } from '@prism3/engine/components';
import { headerAsLeft } from './page-header';
import { moveOwn, type XNode } from './canvas-furniture';

/** One set to move: by its set name (the def id), from and to full page names. */
export type PageMove = { set: string; from: string; to: string };

type MovePage = PageLike & { readonly children?: readonly PNode[] };

const topSets = (page: MovePage | undefined, defs: readonly string[]): PNode[] =>
  (page?.children ?? []).filter((n) => n.type === 'COMPONENT_SET' && defs.includes(String(n.name ?? '')) && prism3Set(n));

/** A single-component def's components Prism3 built at the top level of `page` (#3148): named `<id>/<value>` under the
 *  def's id or an earlier one, owned by the stamp, never the name, as a set's members are. */
const topSingles = (page: MovePage | undefined, def: string): PNode[] => {
  const ids = [def, ...formerDefIds(def)];
  const comps = (page?.children ?? []).filter((n) => n.type === 'COMPONENT' && ids.some((id) => isStandaloneComponentOf(String(n.name ?? ''), id)));
  const reads = comps.map((m) => ({ id: m.id === undefined ? undefined : String(m.id), stamp: m.getSharedPluginData?.(NS, STAMP_KEY) ?? '', recordId: readBaseline(m as never)?.id }));
  const owned = builtByPrism3(reads);
  return comps.filter((_, i) => owned(reads[i]));
};

/** The nodes that move for one def: its set, or its single components. */
const topNodes = (page: MovePage | undefined, def: string): PNode[] => {
  const sets = topSets(page, [def]);
  return sets.length ? sets.slice(0, 1) : topSingles(page, def);
};

/** What stays on `page` once `def`'s nodes and their own furniture move off it (#3172): the whole page when none move. */
export const stayingOn = (page: MovePage | undefined, def: string): PNode[] => {
  const nodes = topNodes(page, def);
  const kids = [...(page?.children ?? [])];
  return kids.filter((k) => !nodes.includes(k) && !nodes.includes(ownerSet(k, kids) as PNode));
};

/** THE MOVES DUE, read off the page list and writing nothing, in `FORMER_PAGES` order (a part before the part that nests
 *  it). Empty on a file with no former page, or whose former pages hold no Prism3 set the taxonomy now places elsewhere. */
export const pageMovesDue = (children: readonly PageLike[], t: Taxonomy = TAXONOMY): PageMove[] => {
  const out: PageMove[] = [];
  for (const former of FORMER_PAGES) {
    const from = NEST_PREFIX + former.page;
    const page = children.find((p) => !p.isPageDivider && p.name === from) as MovePage | undefined;
    for (const def of former.defs) {
      if (!topNodes(page, def).length) continue;
      const leaf = leafForDef(former.home ?? def, t)?.leaf;
      if (leaf && leafPageName(leaf) !== from) out.push({ set: def, from, to: leafPageName(leaf) });
    }
  }
  return out;
};

/** What `relocateSets` did: the moves made, and the pages they left with nothing on them, by full page name. */
export type RelocateOutcome = { moved: PageMove[]; emptied: string[] };

const right = (n: PNode): number => (n.x ?? 0) + (n.width ?? 0);

/**
 * MAKE THE MOVES `pageMovesDue` reads now. The destination page is found or created where the build would create it
 * (`resolveComponentPage`). Each node is appended to it (Figma's own move between pages, which keeps the node's id) and
 * shifted by the one offset that puts the set clear of the page's existing nodes, so the set's own nodes keep their
 * places around it.
 */
export const relocateSets = async (api: PagesApi, t: Taxonomy = TAXONOMY): Promise<RelocateOutcome> => {
  await api.loadAllPagesAsync();
  const moved: PageMove[] = [];
  const left = new Set<MovePage>();
  for (const m of pageMovesDue(api.root.children, t)) {
    const from = api.root.children.find((p) => !p.isPageDivider && p.name === m.from) as MovePage | undefined;
    const nodes = topNodes(from, m.set);
    const to = (await resolveComponentPage(api, FORMER_PAGES.find((f) => f.defs.includes(m.set))?.home ?? m.set, t)) as MovePage | null;
    if (!from || !nodes.length || !to || to === from) continue;
    const kids = [...(from.children ?? [])];
    const own = [...nodes, ...kids.filter((k) => !nodes.includes(k) && nodes.includes(ownerSet(k, kids) as PNode))];
    const there = (to.children ?? []).filter((n) => !isSheetNode(n));
    // Level with the page's top set; single components level with its top component too (the icons, on Icons & assets).
    const single = nodes[0].type === 'COMPONENT';
    const sets = there.filter((n) => n.type === 'COMPONENT_SET' || (single && n.type === 'COMPONENT'));
    // The nodes move as one block: its left and top edges are the leftmost and topmost of them (a set alone is itself).
    const x0 = Math.min(...nodes.map((n) => n.x ?? 0));
    const y0 = Math.min(...nodes.map((n) => n.y ?? 0));
    const dx = there.length ? Math.max(...there.map(right)) + SET_GAP - x0 : 0;
    const dy = sets.length ? Math.min(...sets.map((n) => n.y ?? 0)) - y0 : 0;
    for (const n of own) {
      to.appendChild(n);
      moveOwn(n as XNode, dx, dy, { from: String((from as { id?: unknown }).id ?? ''), to: String((to as { id?: unknown }).id ?? '') });
    }
    // The sheets on the page it joined make way for it (#4488).
    try { settleSheets(to); } catch { /* the next update moves them */ }
    moved.push(m);
    left.add(from);
  }
  // Empty, or holding only its own page header (#5391), known to be as Prism3 left it (#7103): the header is kept, and the page named for the owner.
  return { moved, emptied: [...left].filter((p) => trulyEmpty(p as FormerPage, true)).map((p) => p.name) };
};

/** Owner-approved wording (#2989, Q3 A, 2026-10-24): the moves, as the dry run lists them and as the apply reports them done.
 *  A style-guide table Update file moves (#3171, `relocateTables`) is listed on the same line, by its frame's name. */
export const pageMovesLine = (moves: readonly (PageMove | TableMove)[] | undefined, done: boolean): string => {
  const clause = movesClause(moves?.map((m) => ({ name: 'set' in m ? m.set : m.table, from: m.from, to: m.to })), done);
  return clause ? `${clause}.` : '';
};

/** Owner-approved wording (#2989, Q3 A, 2026-10-24): a page the move left empty. The plugin never deletes a page. */
export const emptiedLine = (pages: readonly string[] | undefined): string =>
  pages?.length ? `${pages.map((p) => p.slice(NEST_PREFIX.length)).join(', ')} ${pages.length === 1 ? 'is' : 'are'} now empty, safe to delete.` : '';

/** A former page as Clean up reads it (#5392): its id, its full name, and what is on it. */
type FormerPage = PageLike & { readonly id?: string; readonly children?: readonly PNode[]; remove?(): void; readonly removed?: boolean };

/** Truly empty, as the owner put it (#5392, owner decision 2026-12-17): nothing on the page, or only its own page header
 *  (#5391), the one the build placed and `relocateSets` already reads as empty, as it was left (#7103). `sure`: known to be, where one from before the note is only not seen to be changed. Anything else on it, of Prism3's or a
 *  designer's, keeps the page off the list. */
const trulyEmpty = (p: Pick<FormerPage, 'name' | 'children'>, sure = false): boolean => (p.children ?? []).every((n) => { const h = headerAsLeft(n as never, p.name); return h === 'left' || (!sure && h === 'unsure'); });

const FORMER_NAMES = new Set(FORMER_PAGES.map((f) => NEST_PREFIX + f.page));
/** One page, tested itself: a former page's name, not a divider, truly empty. */
const isEmptyFormer = (p: FormerPage): boolean => !p.isPageDivider && FORMER_NAMES.has(p.name) && trulyEmpty(p);
/** THE FORMER PAGES CLEAN UP OFFERS (#5392): each page a `FORMER_PAGES` entry names that is truly empty, in the file's
 *  page order, by full page name, each name once. Read only; pages must be loaded. A page of any other name is never offered, empty or
 *  not: it is not one a move left. */
export const emptyFormerPages = (children: readonly PageLike[]): string[] =>
  [...new Set((children as readonly FormerPage[]).filter(isEmptyFormer).map((p) => p.name))];

/** What `removeEmptyFormerPages` did: the pages removed, the one kept because it was open (Figma cannot remove the
 *  current page), and any whose removal threw, each by full page name. */
export type FormerPagesOutcome = { removed: string[]; open: string[]; failed: string[] };

/**
 * REMOVE THE FORMER PAGES CLEAN UP OFFERED (#5392), except those `held`: each page is read again here, itself, and removed only
 * while it is still an empty former page, so a page something was placed on since the check stays. The page open in Figma
 * stays too, named. Each removal is tried on its own.
 */
export const removeEmptyFormerPages = (children: readonly PageLike[], current: unknown, held: readonly string[] = []): FormerPagesOutcome => {
  const out: FormerPagesOutcome = { removed: [], open: [], failed: [] };
  for (const p of [...children] as FormerPage[]) {
    // Held by name, but each page is tested itself: Figma lets two pages share a name, and one of them may hold work or be
    // a divider. Only a page that is itself still an empty former page is touched (#5392 review, must-fix 1).
    if (held.includes(p.name) || !isEmptyFormer(p)) continue;
    if (p === current) { out.open.push(p.name); continue; }
    if (typeof p.remove !== 'function') { out.failed.push(p.name); continue; }
    try { p.remove(); out.removed.push(p.name); } catch { out.failed.push(p.name); }
  }
  return out;
};

const pageNames = (pages: readonly string[]): string => pages.map((p) => p.slice(NEST_PREFIX.length)).join(', ');

/** DRAFT (#5392): Clean up's sentence for the former pages, before and after the removal, and for one kept because it
 *  was open. Empty when there are none. */
export const formerPagesPruneText = (pages: readonly string[], applied: boolean): string =>
  !pages.length ? '' : applied
    ? `Removed ${pages.length === 1 ? 'the empty page' : `${pages.length} empty pages`} ${pageNames(pages)}.`
    : `${pageNames(pages)} ${pages.length === 1 ? 'is an empty page' : 'are empty pages'} a move left behind. Removing ${pages.length === 1 ? 'it' : 'them'} touches nothing else.`;
export const formerPageOpenText = (pages: readonly string[]): string =>
  pages.length ? `${pageNames(pages)} stayed: Figma can't remove the page you have open. Open another page and run Clean up again.` : '';
