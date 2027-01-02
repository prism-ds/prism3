/**
 * WHICH SETS IN THE FILE HAVE NO USAGE PANEL (#3137, owner decisions Q3137.1–8, all A), and the panels Clean up removes.
 *
 * Update file offers the missing panels as a group of their own (Q3137.1 A). Reading "missing" must stay cheap: the
 * read runs inside the file read that already loads every page (`fileSets`), and the badge reuses its answer with no page
 * load (Q3137.3 A). So the census is ONE indexed document search for panel tags, the search `allPanels` in `doc-panel.ts`
 * runs, and it builds no plan and reads no member.
 *
 * THE RULE. A family has its panel when a live tag names its lead def and a set id that is still a component set in the
 * file. Missing = the panel leads that are present, minus those with a panel. Panels are per family (#2927), so only a
 * lead counts (`leadsPanel`); a def with no furniture (the icons, the provider logos, the spinner) draws none.
 *
 * NOT CAUGHT HERE, by design: a panel drawn from an older plan, or one no longer where its set puts it. Those are stale,
 * not missing, and stay with Due and the scoped check (`docPanelDue`), as before. Nor a spot blocked by something that is
 * not a Prism3 set: the scoped check says that, never this read.
 *
 * CLEAN UP (Q3137.7 A). With panels off, the live panels can be removed, but only the ones that still hold what was drawn
 * (`usageUnedited`): a panel a designer edited stays, and one that may be a designer's copy is neither counted nor removed
 * (#5897). The removal re-reads the file; it never trusts the preview's list.
 */
import type { DocsEdited, PanelSet } from './messages';
import { SPEC_PANEL_KEY, nameCopies, removeOwn } from './spec-tag';
import { ASIDE, type Reading } from './shown-words';
import { isEarlierDocs } from './sheet-place';
import { DOC_PANEL_KEY, DOC_PANEL_NS, DOC_PANEL_PRINT, leadsPanel, ownPanel, readPanelTag, type PanelApi, type PanelTag, type PNode } from './doc-panel';
import { sheetsRead, usageRead, usageUnedited } from './usage-read';

/** The root as the census reads it: the document search `allPanels` runs. */
export type CensusRoot = Pick<PanelApi, 'root'>['root'];

/** Every live usage panel in the file, with its tag: one indexed search, by the panel's own plugin-data key. */
export const livePanels = (root: CensusRoot): { node: PNode; tag: PanelTag }[] =>
  livePanelsOf(root.findAllWithCriteria({ types: ['FRAME'], sharedPluginData: { namespace: DOC_PANEL_NS, keys: [DOC_PANEL_KEY] } }) as readonly PNode[]);

/** The live usage panels among `nodes`, with their tags: each node's tag read once. The file read runs it over each page's
 *  search in that page's turn, so a whole file's frames are never read in one turn. */
export const livePanelsOf = (nodes: readonly PNode[]): { node: PNode; tag: PanelTag }[] =>
  nodes.flatMap((node) => { const tag = readPanelTag(node); return tag && tag.state === 'live' && !node.removed ? [{ node, tag }] : []; });

/** The leads whose panel is drawn: a live tag names the lead and a set id that is still a component set in the file. */
export const paneledOf = (tags: readonly PanelTag[], setIds: ReadonlySet<string>): string[] =>
  [...new Set(tags.filter((t) => t.state === 'live' && setIds.has(t.set)).map((t) => t.def))];

/** The present sets that lead a panel family and have no live panel, in `present`'s order. */
export const unpaneledOf = (present: readonly string[], paneled: readonly string[]): string[] =>
  present.filter((id) => leadsPanel(id) && !paneled.includes(id));

/** How many present sets lead a panel family: the count `unpaneledOf` is out of. */
export const panelLeadsOf = (present: readonly string[]): number => present.filter((id) => leadsPanel(id)).length;

/** What Clean up's panels item reads (Q3137.7 A): how many live panels the file holds, and how many of them still hold
 *  what was drawn, so a removal would take them. #5198 slice 4: and those by set (`sets`), each with the set's name as the
 *  file holds it, so Clean up draws one Usage panels row per set. */
export type PanelsCleanCount = { drawn: number; removable: number; sets: PanelSet[] };
/** #5198 slice 4: one set's removable usage panels: the set's id, its name, and how many panels a removal takes for it.
 *  `name` is the component set's own name in the file; a panel whose set is gone is named by the def its tag names. */
export type { PanelSet };

/** #5198 slice 4: what the census reads a set's name with. The host's node lookup by id (`figma.getNodeByIdAsync`): the
 *  census's root answers with the panels alone (`panelRootYielding`), so the sets are looked up one by one, once each. */
export type SetLookup = { getNodeByIdAsync?(id: string): Promise<{ readonly name?: string; readonly type?: string; readonly removed?: boolean } | null> };

/** #5411: a kind of panel drawn beside its set, as Clean up reads it: its live ones, and whether one still holds what was
 *  drawn. The usage panels' by default, the specs' from `spec-panel.ts`. */
export type PanelKind = { readonly live: (root: CensusRoot) => { node: PNode; tag: { def: string; set: string } }[]; readonly unedited: (api: Pick<PanelApi, 'root'>, n: PNode) => Promise<boolean> };
const USAGE: PanelKind = { live: (root) => livePanels(root).filter(({ node, tag }) => ownPanel(node, tag)), unedited: usageUnedited };

export const panelsCleanCount = async (api: Pick<PanelApi, 'root'> & SetLookup, kind: PanelKind = USAGE): Promise<PanelsCleanCount> => {
  const live = kind.live(api.root);
  const by = new Map<string, PanelSet>();
  let removable = 0;
  for (const { node, tag } of live) {
    if (!(await kind.unedited(api, node))) continue;
    removable++;
    let s = by.get(tag.set);
    if (!s) {
      const n = tag.set ? await api.getNodeByIdAsync?.(tag.set).catch(() => null) : null;
      s = { set: tag.set, name: n && n.type === 'COMPONENT_SET' && !n.removed && n.name ? n.name : tag.def, n: 0 };
      by.set(tag.set, s);
    }
    s.n++;
  }
  return { drawn: live.length, removable, sets: [...by.values()] };
};

/** #4882: the panels of `kind` among `nodes` that somebody edited, and the ones set aside. A copy of a designer's is neither, nor
 *  one with no record of what it held. `unsure`: it can't be told from one somebody edited (#6881). `onlyWritten` tells one whose
 *  reading is an edit only for what somebody wrote in its frames: it is listed all the same, and said as that. */
export const editedPanels = async (api: Pick<PanelApi, 'root'>, nodes: readonly PNode[], kind: { read(n: PNode): { def: string; state: string } | null; recorded(n: PNode): boolean; reads(n: PNode): Promise<Reading>; onlyWritten?(n: PNode): Promise<boolean> }, tick: () => Promise<void>): Promise<DocsEdited[]> => {
  const out: DocsEdited[] = [];
  for (const n of nodes) {
    const tag = n.removed ? null : kind.read(n);
    if (!tag) continue;
    const aside = tag.state === 'kept';
    const was = aside ? 'edited' : kind.recorded(n) ? await kind.reads(n) : 'same';
    // One set aside because it couldn't be told says so in its name (`asideName`).
    const unsure = was === 'unsure' || (aside && String(n.name ?? '').endsWith(ASIDE.unsure));
    if (was !== 'same') out.push({ layer: String(n.id ?? ''), name: String(n.name ?? ''), id: tag.def, ...(aside ? { aside: true as const } : {}), ...(unsure ? { unsure: true as const } : {}),
      ...(!aside && was === 'edited' && await kind.onlyWritten?.(n) ? { written: true as const } : {}), ...(aside && !isEarlierDocs(n.parent) ? { elsewhere: true as const } : {}) });
    await tick();
  }
  return out;
};
/** The usage panels, as `editedPanels` reads them. */
export const USAGE_EDITS = { read: readPanelTag, recorded: (n: PNode): boolean => !!n.getSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_PRINT), reads: usageRead, onlyWritten: async (n: PNode): Promise<boolean> => (await sheetsRead(n)) !== 'edited' };

/** Remove the live panels that still hold what was drawn, re-read now. A panel edited by hand is never removed. Answers
 *  how many were removed, how many edited ones stayed, and the misses (a node the host refused to remove). #5198 slice
 *  4: a panel whose set is in `hold` (a Usage panels row Clean up held) stays too, counted in `held`, not `kept`. */
export const removeUneditedPanels = async (api: Pick<PanelApi, 'root'>, hold: ReadonlySet<string> = new Set(), kind: PanelKind = USAGE): Promise<{ removed: number; kept: number; held: number; misses: string[] }> => {
  let removed = 0, kept = 0, held = 0;
  const misses: string[] = [];
  for (const { node, tag } of kind.live(api.root)) {
    if (hold.has(tag.set)) { held++; continue; }
    const key = kind === USAGE ? DOC_PANEL_KEY : SPEC_PANEL_KEY;
    const miss = (e: unknown): void => { misses.push(`${tag.def}: ${(e as Error)?.message ?? String(e)}`); };
    // #6015: one that can't be read is a miss of its own, so a throw here never hides the ones already removed.
    let same = false;
    try { same = await kind.unedited(api, node); } catch (e) { miss(e); continue; }
    // #5897: a copy of the edited one is named while the two are still side by side, as a redraw names them.
    if (!same) { kept++; try { nameCopies(node, key); } catch { /* the copy is left as it was */ } continue; }
    try { removeOwn(node, key); removed++; } catch (e) { miss(e); }
  }
  return { removed, kept, held, misses };
};
