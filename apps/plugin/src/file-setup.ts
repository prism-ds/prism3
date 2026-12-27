/**
 * FILE SETUP (#1554) — the first page-creation code in the repo.
 *
 * Until now every write path hard-coded `figma.currentPage`; nothing anywhere called `figma.createPage`.
 * This module introduces page scaffolding: it reads the taxonomy (`file-taxonomy.ts`) and reconciles the
 * file's PAGE list to it — a `Cover`, native `---` divider pages between sections, empty section-header
 * pages, the empty Foundations placeholders, and the Sandbox `↳ File Components` page. It also exposes
 * `resolveComponentPage`, which the page-aware `build-components` uses to find-or-create the one
 * `↳ <family>` page a component set belongs on.
 *
 * TWO PROPERTIES CARRY THE WHOLE DESIGN:
 *   • IDEMPOTENT — a re-run finds pages by NAME and repositions in place; it never duplicates a named
 *     page, and it deletes one page only: Figma's own empty "Page 1" (`removeFirstPage`, #6686). Every other page
 *     stays (the same additive posture as the theme write, which refuses to delete a variable it cannot prove is
 *     stale). Dividers are matched by `isPageDivider`, not by name,
 *     because `---` is deliberately non-unique.
 *   • NEVER MOVES A PAGE THAT EXISTS (#2597) — file-setup and the build position only the pages they
 *     create. A header, divider, placeholder or component page already in the file stays where it is,
 *     wherever that is: a designer's arrangement is theirs, and the in-place Update's page order
 *     (`reorderPages`, listed in its dry run) is the one write that moves pages. Until #2597 an existing
 *     page was pulled tight against its anchor when it sat before it, and on a real file whose Foundations
 *     page lived under Sandbox that dragged every later section header to the end of the file.
 *
 * PORTED, NOT COUPLED TO `figma`: every document mutation goes through the `PagesApi` port so
 * `test-file-setup.ts` can drive it with an in-memory shim. The global `figma` satisfies the port
 * structurally (`DocumentNode.children`/`insertChild`/`appendChild`, `createPage`, `createPageDivider`,
 * `loadAllPagesAsync`) with no cast — the same shape every other executor's port takes.
 */
import { TAXONOMY, NEST_PREFIX, FORMER_PAGES, leafPageName, leafForDef } from './file-taxonomy';
import type { Taxonomy, TaxonomySection } from './file-taxonomy';

/** The minimal page-node surface this module touches — a page's NAME, its divider flag, and (for the
 *  File Components page) the ability to receive the template-asset nodes. `appendChild` is `unknown` so
 *  the real `PageNode` (whose `appendChild` takes a `SceneNode`) satisfies it without a cast. */
export interface PageLike {
  name: string;
  readonly isPageDivider?: boolean;
  /** A page's canvas fill. Optional so the port stays minimal. `ensureNamed` writes it on a page it just created
   *  (#1565), and `setPageCanvas` on one that still has Prism3's earlier white (#6692). The real `PageNode.backgrounds` is a settable `Paint[]`, which
   *  is assignable to `readonly unknown[]`, so the global `figma` satisfies this addition with no cast —
   *  the same structural fit the header claims for the rest of the port. */
  backgrounds?: readonly unknown[];
  /** Where the page's canvas mark is kept (`CANVAS_KEY`, #6692). Optional, as above. */
  getSharedPluginData?(namespace: string, key: string): string;
  setSharedPluginData?(namespace: string, key: string, value: string): void;
  appendChild(child: unknown): void;
  findOne?(predicate: (node: unknown) => boolean): unknown;
}

/**
 * The document surface. `insertChild(index, page)` is Figma's own reposition primitive. For a page already
 * in the list, this module does NOT assume how the host reads `index` (#2597): the real file's page list
 * after a build is only reachable if the host reads it in the list BEFORE the page is taken out, so a
 * forward move lands one slot early, while the earlier shim read it after (remove-then-splice). Every move
 * goes through `moveAfter`, which is right under either reading. Reading `root.children` requires the
 * pages to be loaded, hence `loadAllPagesAsync` on the port.
 */
export interface PagesApi {
  root: {
    readonly children: readonly PageLike[];
    insertChild(index: number, child: PageLike): void;
    appendChild(child: PageLike): void;
  };
  /** The page the person is on: `removeFirstPage` moves them off it first, since Figma can't remove it (#6686). */
  readonly currentPage?: PageLike;
  createPage(): PageLike;
  /** Native page divider — `isPageDivider` true, default name `---`. Called with no argument so Figma
   *  supplies the default; a custom `dividerName` must be all dashes/asterisks/spaces and would throw on
   *  a plain `---`, so we never pass one. */
  createPageDivider(dividerName?: string): PageLike;
  setCurrentPageAsync(page: PageLike): Promise<void>;
  loadAllPagesAsync(): Promise<void>;
}

const isDivider = (p: PageLike): boolean => p.isPageDivider === true;

/** The solid paint for a page's canvas. The shape matches `file-components.ts`'s `solid()`, so both write the same object. */
const canvasOf = (v: number): readonly unknown[] => [
  { type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: v, g: v, b: v } },
];

/**
 * The canvas of every page Prism3 makes: solid #F7F7F7 (owner decision 2026-12-26, #6692), the Prism3 brand's
 * `color/foreground/primary` in light, so the white boards and usage panels stand out from it. It was #FFFFFF (#1565).
 *
 * A VALUE, NOT A VARIABLE, and the same for every brand. Figma's plugin docs name no page among the nodes that take a
 * variable. Set up file also runs before the theme is in the file, so a color read from the theme would give one file two
 * canvases. No token is read or changed: the brand's own page color (`color/background/primary`) is a different thing.
 *
 * Written on creation (`ensureNamed`), and by Update file on a page that still has the earlier white (`setPageCanvas`). A
 * page someone colored stays, white included once the page is marked (`CANVAS_KEY`). Divider pages have no canvas and are never filled.
 */
const PAGE_CANVAS = canvasOf(247 / 255);

/**
 * THE MARK THAT A PAGE'S CANVAS IS SETTLED (#6692), on the page itself. White from a person and Prism3's earlier white are
 * the same paint, so the paint can't say whose it is. A marked page was made with the new canvas, or an update has already
 * been over it, so any color it has now is a person's, white included, and Update file leaves it.
 */
const CANVAS_NS = 'prism3', CANVAS_KEY = 'pageCanvas';
const canvasSettled = (p: PageLike): boolean => !!p.getSharedPluginData?.(CANVAS_NS, CANVAS_KEY);
/** CAUGHT: a mark Figma won't write never fails the setup, the build or the update it is part of. */
const settleCanvas = (p: PageLike): void => { try { p.setSharedPluginData?.(CANVAS_NS, CANVAS_KEY, '1'); } catch { /* unmarked, as a page from before the mark */ } };

/** A named (non-divider) page by exact name, or null. */
const findNamed = (api: PagesApi, name: string): PageLike | null =>
  api.root.children.find((p) => !isDivider(p) && p.name === name) ?? null;

/** #3308 (Q3308.3 A): the File Components page Set up file made, found by its name, or null. Never created here: a
 *  build that needs `_Doc-block` on a file not set up says so through `ensureDocBlock`'s caller. */
export const fileComponentsPageOf = (api: Pick<PagesApi, 'root'>, taxonomy: Taxonomy = TAXONOMY): PageLike | null => {
  for (const section of taxonomy.sections) for (const leaf of section.leaves) if (leaf.fileComponents) return findNamed(api as PagesApi, leafPageName(leaf));
  return null;
};

/** #4365 PR 3: the same page, made at the end of a file that was never set up (a specs file), where a sheet's parts go. */
export const fileComponentsPageFor = (api: PagesApi): { page: PageLike; created: boolean } => {
  const there = fileComponentsPageOf(api);
  if (there) return { page: there, created: false };
  for (const section of TAXONOMY.sections) for (const leaf of section.leaves) if (leaf.fileComponents) return ensureNamed(api, leafPageName(leaf));
  throw new Error('no page for the Docs parts');
};

/** Find-or-create a named page. A created page is appended at the end (Figma's `createPage` semantics);
 *  positioning is the caller's job via `placeAfter`. (The field is `page`, not `node`, so the bundled
 *  main thread carries no `node:`-prefixed token — `build.mjs`'s sandbox scan rejects that substring.) */
const ensureNamed = (api: PagesApi, name: string): { page: PageLike; created: boolean } => {
  const existing = findNamed(api, name);
  if (existing) return { page: existing, created: false };
  const page = api.createPage();
  page.name = name;
  // On CREATION only (#1565): a re-run reaches the branch above and never touches an existing page's fill, so a
  // designer's recolor survives every later scaffold.
  page.backgrounds = PAGE_CANVAS;
  settleCanvas(page);
  return { page, created: true };
};

/**
 * MOVE `page` STRAIGHT AFTER `anchor` (the front when null), right under either reading of the host's index (#2597).
 * The index is the anchor's in the list as it stands, plus one. Read before the page is taken out (the host), a page
 * moving forward lands just after the anchor; read after (remove-then-splice), it lands one slot past it. Either
 * way it is then after the anchor, so the one correction is a BACKWARD move, which both readings place the same.
 * A backward move is right the first time under both. An anchor not in the list moves nothing.
 */
const moveAfter = (root: Pick<PagesApi['root'], 'children' | 'insertChild'>, page: PageLike, anchor: PageLike | null): void => {
  const at = (): number => (anchor ? root.children.indexOf(anchor) + 1 : 0);
  if (anchor && at() === 0) return;
  if (root.children[at()] === page) return;
  root.insertChild(at(), page);
  if (root.children[at()] !== page) root.insertChild(at(), page);
};

/**
 * Put a page this run CREATED (appended at the end) straight after `anchor`, or at the front when `anchor` is null.
 * Only ever called for a created page: an existing page is never moved here (#2597), so a re-run, a build or a
 * file-setup leaves a designer's arrangement exactly as it found it.
 */
const placeAfter = (api: PagesApi, node: PageLike, anchor: PageLike | null): void => moveAfter(api.root, node, anchor);

/** Ensure a native divider sits immediately before `ref`. Reused if the page just before `ref` is
 *  already a divider; otherwise created and moved into the gap. */
const ensureDividerBefore = (api: PagesApi, ref: PageLike): void => {
  const idx = api.root.children.indexOf(ref);
  if (idx > 0 && isDivider(api.root.children[idx - 1])) return;
  const div = api.createPageDivider();
  // Straight after the page before `ref`, so immediately before `ref` (#2597: through `moveAfter`, whatever the
  // host's index reading and wherever the host put the new divider).
  moveAfter(api.root, div, idx > 0 ? api.root.children[idx - 1] : null);
};

/** The last existing page (header or any leaf, empty or on-demand) of a section, by document order. The anchor for
 *  the NEXT section's header only when this one has no header, so no span (`sectionEndAnchor`). Null when the section
 *  has no page in the file yet. */
const lastExistingPageOfSection = (api: PagesApi, section: TaxonomySection): PageLike | null => {
  const names = [section.header, ...section.leaves.map(leafPageName)];
  let best: PageLike | null = null;
  let bestIdx = -1;
  for (const name of names) {
    const p = findNamed(api, name);
    if (!p) continue;
    const i = api.root.children.indexOf(p);
    if (i > bestIdx) { best = p; bestIdx = i; }
  }
  return best;
};

/**
 * WHERE THE NEXT SECTION'S CREATED HEADER HANGS OFF (#2605): the end of `section`'s SPAN, the pages from its header
 * to the next divider, never the furthest of its pages wherever it sits. A leaf a designer keeps in another section
 * (a Foundations page under Sandbox) is not where Foundations ends, and anchoring off it put a created `Components`
 * inside Sandbox. When a divider closes the span AND the page after it is one of `next`'s own leaves, the anchor is
 * that divider, so a created `next` header reuses it and lands where a deleted one stood, ahead of its own pages.
 * Otherwise (a designer's page or section after the divider, another header, the end of the file) the anchor is the
 * span's last page: the created header gets a divider of its own and the divider that was there stays with whatever
 * follows it, never absorbed into the new header's span. A section with no header in the file has no span, and falls
 * back to its furthest page.
 */
const sectionEndAnchor = (api: PagesApi, section: TaxonomySection, next?: TaxonomySection): PageLike | null => {
  const children = api.root.children;
  const span = sectionSpan(children, section);
  if (!span) return lastExistingPageOfSection(api, section);
  const end = span.start + span.pages.length;
  const after = children[end + 1];
  return children[end] && next && after && ownIn(next)(after) ? children[end] : children[end - 1];
};

/**
 * WHERE THE FIRST SECTION'S CREATED HEADER HANGS OFF (#2634): Cover, read as a span the way `sectionEndAnchor` reads one.
 * When the page straight after Cover is a divider and the page after that is one of `first`'s own leaves, the anchor is
 * that divider, so a created header reuses it and lands where a deleted one stood, ahead of its own pages. Otherwise
 * Cover itself, and the created header gets a divider of its own.
 */
const coverAnchor = (api: PagesApi, cover: PageLike, first?: TaxonomySection): PageLike => {
  const children = api.root.children;
  const i = children.indexOf(cover);
  const div = children[i + 1];
  const after = children[i + 2];
  return i >= 0 && first && div && isDivider(div) && after && ownIn(first)(after) ? div : cover;
};

/** The name Figma gives a new file's one page. ENGLISH ONLY (#6686): Figma documents no other name for it, so in a Figma
 *  set to a language that names it otherwise, the page stays. */
const FIGMA_FIRST_PAGE = 'Page 1';

/** What `removeFirstPage` reads of a page before it removes it. A page that can't answer is kept. */
type FirstPage = PageLike & { readonly children?: readonly unknown[]; readonly guides?: readonly unknown[]; loadAsync?(): Promise<void>; remove?(): void };

/** Figma's own first page, still empty: that name, no layer and no guide. */
const isEmptyFirstPage = (p: FirstPage): boolean => !isDivider(p) && p.name === FIGMA_FIRST_PAGE && p.children?.length === 0 && !p.guides?.length;

/**
 * REMOVE FIGMA'S OWN EMPTY "Page 1" (#6686, owner decision 2026-12-26, A), the one page this module ever deletes. Kept
 * when it has another name, has any layer or guide on it, can't be read, or is the only page left. The person is moved to
 * `to` first when they are on it, and it stays if that fails. Returns how many pages went (two can share the name).
 *
 * CALLED LAST, once Prism3's own pages are there, by Set up file, and by a component build in a file with no Cover, so a
 * first build that never ran Set up file (an agent's scripts) ends the same. A run stopped before it leaves the page for
 * the next run. CAUGHT: a page Figma won't remove is a leftover, never a failed run.
 */
export const removeFirstPage = async (api: PagesApi, to: PageLike): Promise<number> => {
  let removed = 0;
  for (const page of [...api.root.children] as FirstPage[]) {
    if (page === to || page.name !== FIGMA_FIRST_PAGE) continue;   // before the load, so no other page is loaded for this
    try {
      await page.loadAsync?.();
      if (!isEmptyFirstPage(page)) continue;
      if (!api.root.children.some((p) => p !== page && !isDivider(p))) continue;
      if (api.currentPage === page) await api.setCurrentPageAsync(to);
      // Read again after the waits above: someone else in the file may have drawn on it or renamed it.
      if (!isEmptyFirstPage(page) || !page.remove) continue;
      page.remove();
      removed++;
    } catch { /* it stays */ }
  }
  return removed;
};

/** `removeFirstPage` for a component build, which leaves a file that has been set up alone: Set up file made its Cover. */
export const removeFirstPageOnBuild = async (api: PagesApi, to: PageLike, taxonomy: Taxonomy = TAXONOMY): Promise<number> =>
  findNamed(api, taxonomy.cover) ? 0 : removeFirstPage(api, to);

/** What `scaffoldSkeleton` reconciled — page names created this run, and the File Components page node so
 *  the caller can build the template assets onto it. */
export interface ScaffoldResult {
  created: string[];
  fileComponentsPage: PageLike | null;
  /** #6686: whether Figma's own empty "Page 1" was removed. */
  removedFirstPage: boolean;
}

/**
 * Reconcile the file's page list to the taxonomy skeleton — the pages `file-setup` OWNS: Cover, the
 * dividers, the section headers, every EMPTY leaf (the Foundations placeholders), and the File Components
 * page. Leaves with defs are NOT created here — they are on-demand (`resolveComponentPage`).
 *
 * Walks the taxonomy in file order, threading an `anchor` so each owned page is positioned right after
 * the previous one. On a fresh file this lays the whole spine; on a re-run it is a no-op that repositions
 * nothing already in place.
 */
export const scaffoldSkeleton = async (api: PagesApi, taxonomy: Taxonomy = TAXONOMY): Promise<ScaffoldResult> => {
  await api.loadAllPagesAsync();
  const created: string[] = [];
  const ensureAt = (name: string, anchor: PageLike | null): PageLike => {
    const { page, created: made } = ensureNamed(api, name);
    // Only a page this run creates is positioned (#2597); an existing one stays where the designer has it.
    if (made) { created.push(name); placeAfter(api, page, anchor); }
    return page;
  };

  // Cover, first. The first section's header hangs off it, or off the divider after it that leads into its pages (#2634).
  const cover = ensureAt(taxonomy.cover, null);
  let anchor: PageLike = coverAnchor(api, cover, taxonomy.sections[0]);
  let fileComponentsPage: PageLike | null = null;

  for (const [i, section] of taxonomy.sections.entries()) {
    // A native divider precedes every section. The running `anchor` is the previous group's last
    // existing page (Cover for the first section), so place the header after it, then slip a divider
    // into the gap: anchor, ---, header.
    ensureDividerBefore(api, ensureAt(section.header, anchor));
    // Re-fetch the header after the divider insert (its index moved) to anchor the leaves off it.
    const header = findNamed(api, section.header);
    let leafAnchor: PageLike = header ?? anchor;
    for (const leaf of section.leaves) {
      const full = leafPageName(leaf);
      if (leaf.defs.length === 0) {
        // Owned by file-setup: an empty placeholder or the File Components page.
        leafAnchor = ensureAt(full, leafAnchor);
        if (leaf.fileComponents) fileComponentsPage = leafAnchor;
      } else {
        // On-demand: created by the build. Advance the anchor past it if it already exists, so the next
        // owned leaf (and this section's trailing divider) position correctly around it.
        const existing = findNamed(api, full);
        if (existing) leafAnchor = existing;
      }
    }
    anchor = sectionEndAnchor(api, section, taxonomy.sections[i + 1]) ?? header ?? anchor;
  }

  return { created, fileComponentsPage, removedFirstPage: await removeFirstPage(api, cover) > 0 };
};

/**
 * Ensure a section's header page exists — the minimal skeleton the page-aware build needs when it runs before
 * (or without) a full `scaffoldSkeleton`. A header it CREATES goes at the end of the previous section's span
 * (`sectionEndAnchor`), else after Cover (`coverAnchor` for the first section), else at the end, with a divider before it. An existing header is returned as found:
 * the build creates no divider beside it and moves nothing (#2597), whatever page sits before it.
 */
const ensureSectionHeader = (api: PagesApi, taxonomy: Taxonomy, section: TaxonomySection): PageLike => {
  const found = findNamed(api, section.header);
  if (found) return found;
  const idx = taxonomy.sections.indexOf(section);
  const prev = idx > 0 ? sectionEndAnchor(api, taxonomy.sections[idx - 1], section) : null;
  const cover = findNamed(api, taxonomy.cover);
  const anchor = prev ?? (cover && idx === 0 ? coverAnchor(api, cover, section) : cover);
  const header = ensureNamed(api, section.header).page;
  placeAfter(api, header, anchor);
  ensureDividerBefore(api, header);
  return header;
};

/**
 * Find-or-create the `↳ <family>` page a component def builds onto, in its correct section position, and
 * return it — the page-aware build's placement (item 3 / #1554). Returns null for a def the taxonomy does
 * not map, so the caller falls back to `currentPage` (the pre-#1554 behaviour) rather than inventing a
 * page.
 *
 * A NEW leaf is anchored after the last existing preceding sibling in its section (or the section header),
 * so building `icon` drops `Icons & assets` between `Semantic tokens` and `Grids & layouts`; in an
 * alphabetical section, after the last of its own pages that sorts before it. Idempotent: a second build of
 * the same family finds the page and returns it where it is, moved by nothing (#2597).
 */
export const resolveComponentPage = async (
  api: PagesApi,
  defId: string,
  taxonomy: Taxonomy = TAXONOMY,
): Promise<PageLike | null> => {
  await api.loadAllPagesAsync();
  const found = leafForDef(defId, taxonomy);
  if (!found) return null;
  const { section, leaf } = found;
  const header = ensureSectionHeader(api, taxonomy, section);

  // Anchor after the last existing sibling that precedes this leaf in taxonomy order; the header otherwise.
  let anchor: PageLike = header;
  for (const sib of section.leaves) {
    if (sib === leaf) break;
    const p = findNamed(api, leafPageName(sib));
    if (p) anchor = p;
  }
  const full = leafPageName(leaf);
  const { page, created } = ensureNamed(api, full);
  // An existing page is left where it is (#2597), in every section: reordering is the in-place Update's, listed in its
  // dry run, never a side effect of a build.
  if (!created) return page;
  // AN ALPHABETICAL SECTION (#2568, owner decision Q260 A): a new page goes after the last of the section's own pages
  // whose name sorts before it, the header otherwise.
  placeAfter(api, page, section.alphabetical ? alphabeticalAnchor(api, section, page) ?? header : anchor);
  return page;
};

/** Strip the `↳ ` prefix off a page name (or return it unchanged) — the inverse of `leafPageName`, for
 *  diagnostics. */
export const stripNestPrefix = (name: string): string =>
  name.startsWith(NEST_PREFIX) ? name.slice(NEST_PREFIX.length) : name;

/* ── page order (#2568, owner decision Q260 A) ──────────────────────────────────────────────────────────── */

/** How an alphabetical section sorts its pages: by the visible name, without the `↳ `, case-insensitive. The exact
 *  name breaks a tie, so the order is total and a re-run never swaps two pages that differ only in case. */
export const comparePageNames = (a: string, b: string): number => {
  const x = stripNestPrefix(a).toLowerCase();
  const y = stripNestPrefix(b).toLowerCase();
  return x < y ? -1 : x > y ? 1 : a < b ? -1 : a > b ? 1 : 0;
};

/** A section's pages in the file: everything after its header up to the next divider. Null with no header. */
const sectionSpan = (children: readonly PageLike[], section: TaxonomySection): { start: number; pages: PageLike[] } | null => {
  const h = children.findIndex((p) => !isDivider(p) && p.name === section.header);
  if (h < 0) return null;
  let end = h + 1;
  while (end < children.length && !isDivider(children[end])) end++;
  return { start: h + 1, pages: children.slice(h + 1, end) };
};

/** Whether a page is one Prism3 creates in this section: named as one of its leaves. Any other page is a designer's,
 *  and never moves. */
const ownIn = (section: TaxonomySection): ((p: PageLike) => boolean) => {
  const names = new Set(section.leaves.map(leafPageName));
  return (p) => !isDivider(p) && names.has(p.name);
};

/** Of `placed`, the page `page` goes straight after: the last by name that sorts before it. Null when none does. */
const lastBefore = (placed: readonly PageLike[], page: PageLike): PageLike | null =>
  placed.filter((p) => p !== page && comparePageNames(p.name, page.name) < 0).sort((a, b) => comparePageNames(a.name, b.name)).pop() ?? null;

/** The section's own page a new `page` goes after (`lastBefore` over the section's own pages). */
const alphabeticalAnchor = (api: PagesApi, section: TaxonomySection, page: PageLike): PageLike | null => {
  const span = sectionSpan(api.root.children, section);
  return span ? lastBefore(span.pages.filter(ownIn(section)), page) : null;
};

/**
 * Which of a section's own pages are out of order: those outside the LONGEST run already in order. Keeping that run
 * where it is moves the fewest pages, so one page dropped at the front reads as one page to reorder, not every page
 * after it, and the pages around a designer's page stay its neighbors wherever they can. Ties in length go to the
 * run found first, so the answer is the same on every read of the same list.
 */
const misplaced = (own: readonly PageLike[]): Set<PageLike> => {
  // Longest increasing subsequence by name, O(n²): a section holds tens of pages.
  const len = own.map(() => 1);
  const prev = own.map(() => -1);
  for (let i = 0; i < own.length; i++)
    for (let j = 0; j < i; j++)
      if (comparePageNames(own[j].name, own[i].name) < 0 && len[j] + 1 > len[i]) { len[i] = len[j] + 1; prev[i] = j; }
  let end = -1;
  for (let i = 0; i < own.length; i++) if (end < 0 || len[i] > len[end]) end = i;
  const kept = new Set<PageLike>();
  for (let i = end; i >= 0; i = prev[i]) kept.add(own[i]);
  return new Set(own.filter((p) => !kept.has(p)));
};

/**
 * THE PAGES OUT OF ORDER (#2568): for every alphabetical section, each of its own pages the apply would move, by full
 * page name, sorted by name. Pure over the page list, so the dry run reads it and writes nothing. A designer's page is
 * never in it. Empty when every alphabetical section is in order.
 */
export const pagesOutOfOrder = (children: readonly PageLike[], taxonomy: Taxonomy = TAXONOMY): string[] => {
  const out: string[] = [];
  for (const section of taxonomy.sections) {
    if (!section.alphabetical) continue;
    const span = sectionSpan(children, section);
    if (!span) continue;
    out.push(...[...misplaced(span.pages.filter(ownIn(section)))].sort((a, b) => comparePageNames(a.name, b.name)).map((p) => p.name));
  }
  return out;
};

/**
 * PUT EVERY ALPHABETICAL SECTION IN ORDER (#2568): the Update's apply. Each out-of-order page, in name order, goes
 * straight after the last page in order that sorts before it (the header when none does), the rule a new page follows.
 * Only the section's own pages are handed to `insertChild`; a designer's page is never moved, and nothing is created
 * or deleted. Returns the pages it put in place, by full name: the dry run's list less any still out of order, so the
 * apply counts what the dry run counted.
 */
export const reorderPages = (api: { root: Pick<PagesApi['root'], 'children' | 'insertChild'> }, taxonomy: Taxonomy = TAXONOMY): string[] => {
  const before = pagesOutOfOrder(api.root.children, taxonomy);
  for (const section of taxonomy.sections) {
    if (!section.alphabetical) continue;
    const span = sectionSpan(api.root.children, section);
    if (!span) continue;
    const header = api.root.children[span.start - 1];
    const own = span.pages.filter(ownIn(section));
    const move = misplaced(own);
    const placed = own.filter((p) => !move.has(p));
    for (const p of [...move].sort((a, b) => comparePageNames(a.name, b.name))) {
      // Through `moveAfter` (#2597): a page moving forward lands one slot early on the host otherwise.
      moveAfter(api.root, p, lastBefore(placed, p) ?? header);
      placed.push(p);
    }
  }
  const after = new Set(pagesOutOfOrder(api.root.children, taxonomy));
  return before.filter((name) => !after.has(name));
};

/* ── page canvas (#6692) ────────────────────────────────────────────────────────────────────────────────── */

/** Exactly the white `ensureNamed` gave a page before #6692: one visible, opaque, plain #FFFFFF paint with no variable. */
const isGivenWhite = (p: PageLike): boolean => {
  const bg = p.backgrounds;
  if (!bg || bg.length !== 1) return false;
  const x = bg[0] as { type?: string; visible?: boolean; opacity?: number; blendMode?: string; color?: { r: number; g: number; b: number }; boundVariables?: object };
  return x.type === 'SOLID' && x.visible !== false && (x.opacity ?? 1) === 1 && (x.blendMode ?? 'NORMAL') === 'NORMAL'
    && x.color?.r === 1 && x.color.g === 1 && x.color.b === 1 && !Object.keys(x.boundVariables ?? {}).length;
};

/** The pages Prism3 makes, by name, those an earlier version made among them, whose canvas isn't settled yet. */
const unsettledPages = (children: readonly PageLike[], taxonomy: Taxonomy): PageLike[] => {
  const own = new Set([taxonomy.cover, ...taxonomy.sections.flatMap((s) => [s.header, ...s.leaves.map(leafPageName)]), ...FORMER_PAGES.map((f) => NEST_PREFIX + f.page)]);
  return children.filter((p) => !isDivider(p) && own.has(p.name) && !canvasSettled(p));
};

/** THE PAGES STILL ON THE EARLIER WHITE (#6692), by full page name, in the file's order: the ones Prism3 makes whose canvas
 *  is exactly the white it gave them. A page with any other color, any other name, or the mark (`CANVAS_KEY`) is never in it.
 *  White a person set on an unmarked page, before the file's first update, can't be told apart and is in it. Writes nothing. */
export const pagesOnWhite = (children: readonly PageLike[], taxonomy: Taxonomy = TAXONOMY): string[] => unsettledPages(children, taxonomy).filter(isGivenWhite).map((p) => p.name);

/** GIVE THE PAGES THE CHECK LISTED THE CANVAS (#6692), the Update's apply, and mark every page Prism3 made as settled, so a
 *  color a person gives one after this run stays, white included. A page not in `listed` is only marked, never recolored.
 *  Each is tried on its own, so one Figma refuses keeps its white, is named in `refused`, stays unmarked, and is listed
 *  again by the next check. */
export const setPageCanvas = (children: readonly PageLike[], listed: readonly string[], taxonomy: Taxonomy = TAXONOMY): { set: string[]; refused: string[] } => {
  const out = { set: [] as string[], refused: [] as string[] };
  for (const p of unsettledPages(children, taxonomy)) {
    if (listed.includes(p.name) && isGivenWhite(p)) {
      try { p.backgrounds = PAGE_CANVAS; out.set.push(p.name); } catch { out.refused.push(p.name); continue; }
    }
    settleCanvas(p);
  }
  return out;
};
