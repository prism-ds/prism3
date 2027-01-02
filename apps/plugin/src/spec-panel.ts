/**
 * A COMPONENT'S SPECS SHEET IN ITS OWN FILE (#4488 PR 7, #6803): which set it is for, where it stands, when it's due, and what becomes
 * of the one before it. What it says is `component-sheet-plan.ts` and how it's drawn `component-sheet.ts`, the one drawing there is:
 * Update file's Specs step, an agent and the selection all come here (`main.ts` `specSheet`).
 *
 * ONE SHEET FOR EACH SET. It carries the tag the panel before it had (`spec-tag.ts`), so everything that finds, counts, moves or removes
 * a component's specs asks the same layer it always did. A component Prism3 didn't build, and any component of a library, has no set of
 * ours here: its sheet has no such tag, stands where it was drawn, and is nobody's but the person's who drew it.
 *
 * WHERE (Q4488.3 A). In the row under its set, right of the usage sheets, or in their place where there are none (#5412). The row is one
 * box: where something of ours or somebody's is in the way, the whole row goes under it. So a sheet is never refused for its place,
 * whatever Prism3 put there in the same run, and nobody's work is covered or moved.
 *
 * WHEN IT'S DUE (`specKey`): none drawn, drawn in an earlier look, or drawn from another definition, brand or build of the set. It is
 * asked at each read of the file, so it reads each variant's stamp and no layer: a change by hand to the set isn't seen here.
 *
 * WHAT WAS THERE BEFORE. Prism3's own, untouched, goes once the new one stands. One somebody changed goes whole into Earlier docs
 * (Q4488.6 A), the older look's included. A copy somebody made is theirs and stays (`ownSpec`).
 */
import { currentDefId } from '@prism3/engine';
import { componentSpec, type ComponentDef, componentDefs } from '@prism3/engine/components';
import { agentFacts } from './agent-facts';
import { fnv } from './style-guide';
import { SHEET_CLEAR, earlierBox, settleEarlier, sheetSpot } from './sheet-place';
import { keepEarlier } from './earlier-docs';
import { markAnchor, sheetsMovedByHand } from './set-moved';
import { USAGE_WIDTHS, SPECS_TAB, usageTabs } from './usage-sheet';
import { DOC_PANEL_NS, DOC_PANEL_PRINT, ownPanel, panelFamily, panelSpot, readPanelTag, rerecordPrint, setIds, type PNode, type PanelApi, type PanelParent, type SheetBack } from './doc-panel';
import { sheetsPrint, sheetsRead } from './usage-read';
import { SHEET_KEY, SPEC_PANEL_PRINT, looseSheets, sheetRead, writtenOn, type SheetPlace } from './component-sheet';
import { SPEC_PANEL_KEY, SPEC_PANEL_NS, readSpecTag, nameCopies, nameLeft, removeOwn, surelyOwn, type SpecTag } from './spec-tag';
import { STAMP_KEY } from './write-components';
import type { Box } from './part-markers';
import { asideName, mainsOf, type Reading } from './shown-words';

export { SPEC_PANEL_PRINT };
/** The least of a sheet, to ask where a row starts. */
const SHEET_FIRST_PLACE = [{ x: 0, y: 0, width: 880, height: 1 }] as const;
/** What it was drawn from (`specKey`). Shared, so another tool can read it. */
export const SPEC_PANEL_PLAN = 'specPanelPlan';
/** Raise when the look or the words of every sheet change, so each drawn one reads as due again. 4: the sheet of the shared parts, in
 *  place of the 880 panel (#4488). 5: the section for agents (#7135). 6: the tables that say the same as one, and what is set inside in plain words (#7202, #7262). */
const SPEC_FORMAT = 6;
/** Where the look before put a spec: this far right of a usage frame. */
const SPEC_GAP = 40;

const writeTag = (n: PNode, t: SpecTag): void => n.setSharedPluginData?.(SPEC_PANEL_NS, SPEC_PANEL_KEY, JSON.stringify({ ...t, id: String(n.id ?? '') }));
const allSpecPanels = (api: Pick<PanelApi, 'root'>): { node: PNode; tag: SpecTag }[] =>
  (api.root.findAllWithCriteria({ types: ['FRAME'], sharedPluginData: { namespace: SPEC_PANEL_NS, keys: [SPEC_PANEL_KEY] } }) as readonly PNode[])
    .flatMap((node) => { const tag = readSpecTag(node); return tag && !node.removed ? [{ node, tag }] : []; });
/** Where a spec from before a tag named its layer may stand: in its set's row, right of the usage sheets or where they were, or as the
 *  look before put it. */
const specSpots = (set: PNode): { x: number; y: number }[] => {
  const u = liveUsagePanel(set), under = sheetSpot(set, SHEET_FIRST_PLACE, new Set()), beside = (by: number): { x: number; y: number } => ({ x: Number(u!.x) + Number(u!.width) + by, y: Number(u!.y) });
  return u ? [beside(SHEET_CLEAR), beside(SPEC_GAP)] : [under, ...USAGE_WIDTHS.map((w) => ({ x: under.x + w + SHEET_CLEAR, y: under.y })), panelSpot(set)];
};
/** The live specs of `set` beside it that are surely Prism3's (`ownSpec`), wherever else in the file one has gone. */
export const ownSpecsOf = (api: Pick<PanelApi, 'root'>, set: PNode): PNode[] => {
  const all = allSpecPanels(api).filter((o) => o.tag.state === 'live');
  return all.filter(({ node, tag }) => tag.set === String(set.id) && node.parent === set.parent && ownSpec(node, tag, false, all)).map((o) => o.node);
};
/** Whether a live spec panel is surely Prism3's, never a copy that may be a designer's (#5897, `surelyOwn`). */
export const ownSpec = (n: PNode, tag: Pick<SpecTag, 'def' | 'set' | 'id'>, setGone = false, all: readonly { node: PNode; tag: Pick<SpecTag, 'def' | 'set' | 'id'> }[] = []): boolean => {
  if (!surelyOwn(n, tag, readSpecTag, specSpots, setGone)) return false;
  // #5977: a set records its usage panel's frame (`ownPanel`) and not its spec's. So with another spec of the set anywhere in the
  // file (`all`), one with no id counts only where Prism3 puts it: moved off that spot, either may be the original.
  if (tag.id !== undefined || setGone || !all.some((o) => o.node !== n && o.tag.id === undefined && o.tag.set === tag.set && o.tag.def === tag.def)) return true;
  const set = ((n.parent as { children?: readonly PNode[] } | null | undefined)?.children ?? []).find((c) => String(c.id ?? '') === tag.set);
  return !!set && specSpots(set).some((at) => Math.abs((n.x ?? 0) - at.x) <= 0.5 && Math.abs((n.y ?? 0) - at.y) <= 0.5);
};
/** This set's earlier live spec panels: by its id (one from before #5897 only beside it), or its def's on its parent whose set is gone. */
const earlierSpecPanels = (api: Pick<PanelApi, 'root'>, set: PNode, defId: string): PNode[] => {
  const present = setIds(api), all = allSpecPanels(api).filter(({ tag }) => tag.state === 'live');
  return all.filter(({ node, tag }) => (tag.set === String(set.id ?? '') || (node.parent === set.parent && tag.def === defId && !present.has(tag.set)))
    && ownSpec(node, tag, !present.has(tag.set), all)).map((p) => p.node);
};
/** Whether a set's specs hold only what Prism3 drew: what Clean up may remove. A frame somebody wrote in is not. One with no record reads
 *  as edited, the safe direction. */
export const specPanelUnedited = async (n: PNode): Promise<boolean> => (await specPanelRead(n)) === 'same';
/** The same, telling one that was edited from one that can't be told (#6881). */
export const specPanelRead = async (n: PNode): Promise<Reading> => { const was = await sheetRead(n); return was !== 'edited' && (await writtenOn([n])).length ? 'edited' : was; };
/** Whether one has a record to be held to. */
export const specRecorded = (n: PNode): boolean => !!(n.getSharedPluginData?.(SPEC_PANEL_NS, SPEC_PANEL_PRINT) || n.getSharedPluginData?.(SPEC_PANEL_NS, 'componentSheetPrint'));

/** `set`'s live spec panels on its parent, recorded again in the current form where unedited (#4097, `rerecordPrint`): how
 *  many were written. Read off the set's parent, never a search of the file (`apply/no-walk`). */
export const rerecordSpecPanels = async (set: PNode): Promise<number> => {
  let n = 0;
  for (const node of (set.parent as PanelParent | null | undefined)?.children as readonly PNode[] ?? []) {
    const tag = node.removed ? null : readSpecTag(node);
    if (tag?.state === 'live' && tag.set === String(set.id ?? '') && (await rerecordPrint(node, SPEC_PANEL_NS, SPEC_PANEL_PRINT).catch(() => false))) n++;
  }
  return n;
};
/** The set's live usage panel on its parent, if drawn. */
const liveUsagePanel = (set: PNode): PNode | undefined =>
  ((set.parent as PanelParent | null | undefined)?.children as readonly PNode[] | undefined ?? [])
    .find((c) => { const t = c.removed ? null : readPanelTag(c); return t?.state === 'live' && t.set === String(set.id ?? '') && ownPanel(c, t); });
const num = (v: unknown): number => Number(v ?? 0);
const boxOf = (n: PNode): Box => ({ x: num(n.x), y: num(n.y), width: num(n.width), height: num(n.height) });

/** #7106: whether a set's spec is off every place Prism3 gives it on the set's page, so somebody moved it or the set. One on another page says nothing: an earlier version left it there when it moved the set. Asked while the usage sheets beside it are where they were drawn. */
export const specMovedByHand = (set: PNode, spec: PNode): boolean => {
  if (spec.parent !== set.parent) return false;
  const near = (a: number, b: number): boolean => Math.abs(a - b) <= 0.5;
  // With no usage sheets it starts at the set's left edge, as far down as the page had room.
  return !specSpots(set).some((at) => near(num(spec.x), at.x) && near(num(spec.y), at.y)) && !(!liveUsagePanel(set) && near(num(spec.x), num(set.x)) && num(spec.y) >= num(set.y) + num(set.height));
};

/** A SET'S PLACE FOR ITS SHEET, with what the draw takes the place of (`gone`). The usage sheets move with it where the row has to. */
const placeSpec = (set: PNode, sheet: PNode, gone: readonly PNode[]): { x: number; y: number } => {
  const u = liveUsagePanel(set), left = u ? num(u.width) + SHEET_CLEAR : 0;
  // The row as it stands: the usage sheets, and an earlier spec still in its place beside them. What somebody laid on it stays there.
  const here = [...(u ? [u] : []), ...gone.filter((g) => g.parent === set.parent && Math.abs(num(g.x) - num(u?.x ?? set.x) - left) < 0.5 && (!u || Math.abs(num(g.y) - num(u.y)) < 0.5))].map(boxOf);
  const row = [...(u ? [{ ...boxOf(u), x: 0, y: 0 }] : []), { ...boxOf(sheet), x: left, y: 0 }];
  const at = sheetSpot(set, row, new Set([sheet, ...gone, ...(u ? [u] : [])]), here.length ? here : undefined);
  if (u && (at.x !== u.x || at.y !== u.y)) { u.x = at.x; u.y = at.y; markAnchor(set, 'panel', u); }
  return { x: at.x + left, y: at.y };
};

/** THE TAB. The usage sheets name the specs in their header only while there are some (Q4488.17 A), and that is no edit of them. One
 *  somebody changed is left as it is. */
const tabSpecs = async (set: PNode, on: boolean): Promise<void> => {
  const u = liveUsagePanel(set);
  const mains = u && await mainsOf(u);
  if (!mains || (await sheetsRead(u, mains)) !== 'same' || !usageTabs(u, on)) return;
  u.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_PRINT, await sheetsPrint(u, mains));
};
/** After Clean up has removed specs: the sets on these pages with none left lose the tab. CAUGHT: a tab left on says a little too much. */
export const untabSpecs = async (api: Pick<PanelApi, 'root'>, sets: readonly PNode[]): Promise<void> => {
  for (const set of sets) try { if (!ownSpecsOf(api, set).length) await tabSpecs(set, false); } catch { /* as above */ }
};

/** What a set's sheet is drawn from, in one line: the definition as this brand builds it, the brand's name, its right-to-left list, and
 *  which build each variant of the set and of its right-to-left set came from. Its first part is the look. */
export const specKey = (set: PNode, def: ComponentDef, of: { materialize: (d: ComponentDef) => ComponentDef; brand?: string; /** The brand's right-to-left list, where it has a script for one. */ rtl?: readonly string[] | null; turned?: PNode | null }): string => {
  // `<engine>|<plan>|<revision>`: only the plan says the variant changed.
  const built = (s: PNode | null | undefined): unknown => s && (s.children ?? []).map((m) => [m.name, (m.getSharedPluginData?.(SPEC_PANEL_NS, STAMP_KEY) ?? '').split('|')[1]]);
  const s = JSON.stringify([componentSpec(def, { def: of.materialize(def) }), agentFacts(def), of.brand, of.rtl ?? null, String(set.name), built(set), built(of.turned)]);
  return `${SPEC_FORMAT}:${fnv(s, false)}${fnv(s, true)}`;
};
/** #4882: why a set's live spec is behind `key`, or null: `look`, drawn in an earlier look; `component`, what it says changed. */
export const specPanelBehind = (n: PNode, key: string): 'look' | 'component' | null => {
  const was = n.getSharedPluginData?.(SPEC_PANEL_NS, SPEC_PANEL_PLAN) ?? '';
  return was === key ? null : was.split(':')[0] === key.split(':')[0] ? 'component' : 'look';
};

/** A sheet somebody edited, set aside. `moved`: it isn't beside its set any more, so it stays where it is and not in Earlier docs. */
export interface KeptSpec { name: string; moved: boolean }
/** What `drawSheet` does differently for a set of this file, and what comes after it. Read before anything is made. */
export const homeOf = (api: Pick<PanelApi, 'root' | 'createFrame' | 'createText' | 'loadFontAsync'>, set: PNode, defId: string): { sheet: SheetPlace; finish: (sheet: PNode, key: string) => Promise<void>; kept: KeptSpec[]; back: SheetBack[] } => {
  const parent = set.parent as PanelParent, kept: KeptSpec[] = [], tag = (n: PNode, state: SpecTag['state']): void => writeTag(n, { v: 1, def: defId, set: String(set.id), state });
  const lead = panelFamily(defId)?.lead ?? defId;
  const old = earlierSpecPanels(api, set, defId);
  // #7106: read before anything moves. One that is edited goes to Earlier docs, which its own line says.
  const back: SheetBack[] = [], u = liveUsagePanel(set), unmoved = !u || !sheetsMovedByHand(set, u), away = new Set(unmoved ? old.filter((n) => specMovedByHand(set, n)) : []);
  const stoodAt = u && `${num(u.x)},${num(u.y)}`;
  // Drawn from the selection before a sheet had its set's tag (#6803).
  // Asked of the whole file, as `ownSpec` is: with two that can't be told apart, either may be somebody's copy.
  const loose = looseSheets(api.root.findAllWithCriteria({ types: ['FRAME'], sharedPluginData: { namespace: SPEC_PANEL_NS, keys: [SHEET_KEY] } }), { id: String(set.id) }).filter((n) => n.parent === parent && !readSpecTag(n));
  const aside = async (e: PNode, unsure: boolean): Promise<void> => {
    away.delete(e);
    nameCopies(e, SPEC_PANEL_KEY);
    e.name = asideName(String(e.name), unsure ? 'unsure' : 'edited');
    tag(e, 'kept');
    kept.push({ name: String(e.name), moved: e.parent !== parent });
  };
  return {
    kept, back,
    sheet: {
      earlier: [...old, ...loose], aside,
      place: (n, gone) => placeSpec(set, n, gone),
      // Tagged before the ones it replaces go, so a write refused here leaves the set the spec it had (#5821).
      claim: (n) => tag(n, 'live'),
      tabs: usageTabNames(set),
    },
    finish: async (n, key) => {
      if (!unmoved && u && `${num(u.x)},${num(u.y)}` !== stoodAt) back.push('usage');
      if (away.size) back.push('specs');
      const stood = earlierBox(parent);
      // Into Earlier docs: what was just set aside, and the copies the look before left beside the set. One on another page stays there.
      for (const k of (parent.children as readonly PNode[]).filter((c) => { const t = c.removed ? null : readSpecTag(c); return t?.state === 'kept' && (t.set === String(set.id) || t.def === lead && defId === lead); })) await keepEarlier(api as never, parent as never, k);
      settleEarlier(parent, stood);
      nameCopies(n, SPEC_PANEL_KEY);
      nameLeft(parent, defId, setIds(api), SPEC_PANEL_KEY);
      await tabSpecs(set, true);
      // Last: until it is written the sheet reads as due, so the next update finishes what is left.
      n.setSharedPluginData?.(SPEC_PANEL_NS, SPEC_PANEL_PLAN, key);
    },
  };
};
/** The tabs of a set's sheets, the specs' last; none where it is alone. */
const usageTabNames = (set: PNode): string[] => { const u = liveUsagePanel(set); return u ? [...(u.children ?? []).map((c) => String(c.name)), SPECS_TAB] : []; };

/** THE SETS TO DRAW: every set of a family, by the component, the lead first. `onlyDef`'s family, or all in the file. */
export const specTargets = (api: Pick<PanelApi, 'root'>, onlyDef?: string): { targets: { def: ComponentDef; set: PNode }[]; skipped: string[] } => {
  const sets = (api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly PNode[]).filter((n) => n.type === 'COMPONENT_SET' && !n.removed);
  const targets: { def: ComponentDef; set: PNode }[] = [], skipped: string[] = [];
  const lead = onlyDef === undefined ? undefined : specLead(onlyDef);
  for (const d of componentDefs.filter((x) => specLead(x.id) === x.id && (lead === undefined || lead === x.id)).flatMap((x) => specFamily(x.id))) {
    const hit = sets.filter((s) => currentDefId(String(s.name)) === d.id);
    if (hit.length === 1) targets.push({ def: d, set: hit[0] });
    // Two sets of one name: which one the sheet documents is not this command's call, as for Update.
    else if (hit.length > 1) skipped.push(`No specs sheet for ${d.id}: the file has ${hit.length} sets named ${d.id}`);
    else if (d.id === onlyDef) skipped.push(`No specs sheet for ${d.id}: its set is not in the file`);
  }
  return { targets, skipped };
};
/** The component Docs lists a set's specs under: its family's lead. */
export const specLead = (id: string): string => panelFamily(id)?.lead ?? id;
/** The definitions of a family that build a set, the lead first. Empty for one that isn't listed. */
export const specFamily = (lead: string): ComponentDef[] => {
  const fam = panelFamily(lead);
  return fam ? [lead, ...fam.members.filter((m) => m !== lead)].flatMap((id) => componentDefs.filter((d) => d.id === id && d.figmaProperties && !d.figmaProperties.emitAsComponents)) : [];
};

/**
 * Before a set is built on `page`: its def's unedited live spec panels whose set is gone come off, as its usage panels
 * do (`clearOrphanPanels`), so they neither block the new set's panels nor stand as furniture of no set. An edited one
 * stays. Returns how many went.
 */
export const clearOrphanSpecPanels = async (api: Pick<PanelApi, 'root'>, page: unknown, defId: string): Promise<number> => {
  const present = setIds(api);
  let n = 0;
  for (const p of allSpecPanels(api).filter(({ node, tag }) => tag.state === 'live' && tag.def === defId && node.parent === page && !present.has(tag.set) && ownSpec(node, tag, true))) {
    if (await specPanelUnedited(p.node)) { removeOwn(p.node, SPEC_PANEL_KEY); n++; }
  }
  nameLeft(page, defId, present, SPEC_PANEL_KEY);
  return n;
};
