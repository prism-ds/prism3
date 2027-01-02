/**
 * A COMPONENT'S USAGE ON ITS PAGE (#846, #4488 PR 6): when its sheets are drawn, where, and what becomes of the ones before.
 * What they say is `usage-plan.ts`, how they look `usage-sheet.ts`, where they stand `sheet-place.ts`, and how a hand edit is told
 * from Prism3's own drawing `doc-panel.ts`.
 *
 * ONE FRAME PER FAMILY, under the family's lead set (#2927), tagged as the panel before it was, so everything that finds,
 * counts, moves or removes a component's usage asks the same layer it always did.
 *
 * AN EARLIER DRAWING, a panel of the look before or a sheet, goes once the new one stands: removed while it still holds what
 * was drawn, else kept whole in Earlier docs with everything somebody did to it (Q4488.6 A). A draw that is refused leaves the
 * set what it had (#5898).
 */
import { sourceIdOf } from '@prism3/engine';
import { componentDefs, type ComponentDef } from '@prism3/engine/components';
import { DOC_PANEL_KEY, DOC_PANEL_LINKS, DOC_PANEL_NS, DOC_PANEL_PLAN, DOC_PANEL_PRINT, PANEL_FORMAT, earlierPanels, ownPanel, panelFamily, readPanelTag, setIds, usageModes, wholeDraw, writePanelTag, type Box, type HasRtl, type PNode, type PanelApi, type PanelOutcome, type PanelParent, type PanelReleases, type SheetBack } from './doc-panel';
import { sheetsPrint, sheetsRead, usageUnedited, writtenPlaces } from './usage-read';
import { isBlank, oursIn, placeOf, placesOn, setOurs } from './brand-words';
import { nameCopies, nameLeft, removeOwn } from './spec-tag';
import { ownSpecsOf, specMovedByHand } from './spec-panel';
import { linkedDefs, planUsage, type UsagePlan } from './usage-plan';
import { drawUsage, linkedTexts, setLinks, usageExamples, type UsageTurned } from './usage-sheet';
import { turnedIn } from './turned-set';
import { readUpdatesOff } from './updates-off';
import { SCRIPT_COLLECTION } from '@prism3/engine/figma';
import { SHEET_CLEAR, earlierBox, settleEarlier, sheetMisplaced, sheetSpot, takeOrder } from './sheet-place';
import { keepEarlier } from './earlier-docs';
import { markAnchor, sheetsMovedByHand } from './set-moved';
import { fileComponentsPageOf } from './file-setup';
import { brandNameOf, savedBrand } from './cover-frame';
import { TOUCHED, watchDraw, type DrawWatch } from './draw-watch';
import { asideName, mainsOf, recordExamples, showSame, type Reading } from './shown-words';
import { fnv, type SgNode } from './style-guide';
import type { DocsPartsApi, DocsPartsPage } from './docs-parts';

/** What a frame shows of the file: the variants its examples were drawn from with their captions, and the brand's name in its
 *  header. A size added, removed or resized makes it due, and so does a brand that was renamed. */
export const DOC_PANEL_SHOWS = 'docPanelShows';
const showsKey = (set: PNode, plan: UsagePlan, brand: string | null, turned?: PNode): string => fnv(JSON.stringify([brand, usageExamples(set, plan, turned)]), false);
/** The set's right-to-left set, where the plan shows one (#7135) and the file has it. */
const turnedOf = (api: Pick<PanelApi, 'root'>, set: PNode, plan: UsagePlan): PNode | undefined =>
  (plan.sheets.some((s) => s.sections.some((x) => x.rtl)) ? turnedIn(api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }), set) as PNode | null ?? undefined : undefined);
/** And the mode it is shown in, which a copy outside it doesn't inherit. */
const pinnedTurned = async (api: PanelApi, t: PNode | undefined): Promise<UsageTurned | undefined> => {
  const script = t && (await api.variables?.getLocalVariableCollectionsAsync?.())?.find((c) => c.name === SCRIPT_COLLECTION), modeId = script && (t as { explicitVariableModes?: Record<string, string> }).explicitVariableModes?.[script.id];
  return t && { set: t, ...(modeId ? { pin: { collection: script, modeId } } : {}) };
};
/** The page the shared parts stand on; null in a file never set up, which draws no sheets. */
export const partsPageOf = (api: Pick<PanelApi, 'root'>): DocsPartsPage | null => fileComponentsPageOf(api as unknown as Parameters<typeof fileComponentsPageOf>[0]) as unknown as DocsPartsPage | null;
/** THE SETS THE ROWS LINK TO (#2970 item 3): each def the plan names, by its one set in the file. */
export const usageLinks = (api: Pick<PanelApi, 'root'>, plan: UsagePlan, all = api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly PNode[]): Record<string, string> => {
  const want = new Set(linkedDefs(plan)), out: Record<string, string> = {};
  const sets = all.filter((n) => n.type === 'COMPONENT_SET' && !n.removed && want.has(String(n.name)));
  for (const d of [...want].sort()) { const hit = sets.filter((n) => n.name === d); if (hit.length === 1 && hit[0].id) out[d] = String(hit[0].id); }
  return out;
};

/** THE DRY RUN'S CHECK: 1 when an update would draw the set's sheets. Due when there are none, or they were drawn from another
 *  plan, link to sets that are gone, show variants that changed or a brand's old name, or are out of their set's place. */
export const docPanelDue = (api: Pick<PanelApi, 'root'>, set: PNode, plan: UsagePlan): number => {
  if (!set.parent || !partsPageOf(api)) return 0;
  const live = earlierPanels(api, set, plan.def);
  if (live.length !== 1) return 1;
  const p = live[0], data = (k: string): string => p.getSharedPluginData?.(DOC_PANEL_NS, k) ?? '';
  return readPanelTag(p)?.set === String(set.id) && data(DOC_PANEL_PLAN) === `${PANEL_FORMAT}:${plan.hash}` && data(DOC_PANEL_LINKS) === JSON.stringify(usageLinks(api, plan))
    && data(DOC_PANEL_SHOWS) === showsKey(set, plan, brandNameOf(savedBrand(api.root)), turnedOf(api, set, plan)) && !sheetMisplaced(set, p) ? 0 : 1;
};

export type UsageDrawOptions = { names?: (id: string) => string; releases?: PanelReleases; rtl?: HasRtl; /** Lets what other people did arrive (`LATE_MS`). */ settle?: () => Promise<void> };
/**
 * HOW LONG THE LAST LOOK WAITS FOR SOMEBODY ELSE'S EDIT (#6887, seen on a real file 2026-12-30). A plugin reads the file as it is on this
 * computer. The draw holds the thread, so an edit another person makes meanwhile may not be here yet when the old sheet is read for
 * the last time, and it would go with the sheet. So the thread is handed back for this long first. It narrows the gap and can't
 * close it: an edit still on its way when the sheet is removed is lost, and nothing here can know of it.
 */
export const LATE_MS = 500;
/** Draw the usage of `def`'s family under `def`'s set. Only the family's lead draws one: for any other member this returns at once,
 *  having drawn and removed nothing. */
export const drawDocPanel = (host: PanelApi, set: PNode, def: ComponentDef, opts: UsageDrawOptions = {}): Promise<PanelOutcome> =>
  wholeDraw(host, async (api, made) => {
    const w = watchDraw();
    try { return await draw(api, set, def, opts, made, w); } catch (e) { await leaveTheirs(w, made, set, def, e); throw e; }
  });
/** A draw that stops partway takes back what it made (`wholeDraw`), but not a sheet somebody has already worked on (#6887): that stays,
 *  set aside as an edited one is, and the run says so beside what stopped the draw (`leftLine`). */
const left = new WeakMap<object, string>();
/** The run's line for a new sheet left standing by the draw that `e` stopped, or none. DRAFT wording. */
export const leftLine = (e: unknown, defId: string): string[] => { const n = e && typeof e === 'object' ? left.get(e) : undefined; return n === undefined ? [] : [`Somebody had already changed the new usage sheet for ${defId}, so it is kept as "${n}"`]; };
const leaveTheirs = async (w: DrawWatch, made: PNode[], set: PNode, def: ComponentDef, e: unknown): Promise<void> => {
  const n = w.root;
  let theirs = false;
  try { theirs = await w.changed(made, true); } catch { theirs = !!n && !n.removed; }
  if (!n || !theirs) return;
  const inIt = (x: PNode | null | undefined): boolean => !!x && (x === n || String(x.id) === String(n.id) || inIt(x.parent as PNode | null));
  made.splice(0, made.length, ...made.filter((x) => !x.removed && !inIt(x)));
  try {
    n.name = asideName(String(n.name ?? `${def.name} usage`), 'edited');
    writePanelTag(n, { v: 1, def: def.id, set: String(set.id ?? ''), state: 'kept' });
  } catch { /* it stands, under the name it had */ }
  if (e && typeof e === 'object') left.set(e, String(n.name));
};
const draw = async (api: PanelApi, set: PNode, def: ComponentDef, opts: UsageDrawOptions, made: PNode[], w: DrawWatch): Promise<PanelOutcome> => {
  const out: PanelOutcome = { def: def.id, drawn: false, sections: [], replaced: 0, kept: [], skipped: [], misses: [], grounds: [] };
  const fam = panelFamily(def.id);
  if (fam && fam.lead !== def.id) return out;
  const parent = set.parent as PanelParent | null | undefined, parts = partsPageOf(api);
  if (!parent || typeof parent.insertChild !== 'function') { out.skipped.push(`No usage sheets for ${def.id}: the set has no parent to place them on`); return out; }
  if (!parts) { out.missing = ['File Components']; return out; }
  const { modes, pin } = await usageModes(api);
  const plan = planUsage(def, { modes, names: opts.names, releases: opts.releases, rtl: opts.rtl }), links = usageLinks(api, plan), brand = brandNameOf(savedBrand(api.root)), turned = await pinnedTurned(api, turnedOf(api, set, plan));
  // Read before anything is made, and left exactly as they are if the new ones can't be drawn. Its specs too, while they are
  // where they were drawn: a copy of one beside the set is the designer's, and stays where they put it.
  const specs = ownSpecsOf(api, set);
  const edited: PNode[] = [], unedited: PNode[] = [];
  const unsure = new Set<PNode>();
  for (const p of earlierPanels(api, set, def.id)) { const was = await sheetsRead(p); (was === 'same' ? unedited : edited).push(p); if (was === 'unsure') unsure.add(p); }

  // What the examples show is noted before they are drawn: a set somebody changes meanwhile then reads as due.
  const shows = showsKey(set, plan, brand, turned?.set);
  // #7106: what somebody moved and this draw puts back, read before anything moves. An edited one goes to Earlier docs, and its own line says so.
  const usageAway = unedited.some((p) => sheetsMovedByHand(set, p));
  const back: SheetBack[] = usageAway ? ['usage'] : unedited.length && specs.some((sp) => specMovedByHand(set, sp)) ? ['specs'] : [];
  const d = await drawUsage(api as PanelApi & DocsPartsApi, parts, set, plan, { modes: pin, links, brand, specs: specs.length > 0, turned }, made, w);
  const frame = d.frame, kids = (): readonly PNode[] => parent.children as readonly PNode[];
  Object.assign(out, { misses: d.misses, grounds: d.grounds });
  // One an earlier build drew, whose words its print never read (#6881): where it shows what the new one does, nothing on it is anybody's.
  const mains = unsure.size ? await mainsOf(frame, ...unsure) : new Map();
  for (const p of unsure) if (showSame(p as unknown as SgNode, frame as unknown as SgNode, mains)) { unsure.delete(p); edited.splice(edited.indexOf(p), 1); unedited.push(p); }
  parent.appendChild(frame);
  // What an earlier release set aside for a member of this family goes to Earlier docs with what this draw sets aside. Another
  // component's stays where it is, and is in the way as anybody's own work is.
  const members = new Set(fam?.members ?? [def.id]), kept = kids().filter((c) => { const t = readPanelTag(c); return t?.state === 'kept' && members.has(t.def); });
  const own = new Set<PNode>([frame, ...unedited, ...edited, ...kept, ...specs]);
  // Where the last sheets stood, unless they were a panel beside the set.
  const old = unedited.find((p) => p.parent === parent && !sheetMisplaced(set, p));
  // The place is for the whole row: the sheets, then the set's specs on the right, level with them (Q4488.3 A).
  const boxOf = (n: PNode): Box => ({ x: Number(n.x ?? 0), y: Number(n.y ?? 0), width: Number(n.width ?? 0), height: Number(n.height ?? 0) });
  const row = (lead: PNode): Box[] => specs.reduce<Box[]>((all, sp) => { const l = all[all.length - 1]; return [...all, { ...boxOf(sp), x: l.x + l.width + SHEET_CLEAR, y: l.y }]; }, [boxOf(lead)]);
  const beside = (lead: PNode): boolean => specs.every((sp) => Number(sp.y) === Number(lead.y) && Number(sp.x) >= Number(lead.x) + Number(lead.width));
  const was = old && [old, ...(beside(old) ? specs : [])].map(boxOf);
  const put = (): void => { const at = sheetSpot(set, row(frame), own, was); frame.x = at.x; frame.y = at.y; };
  put();
  takeOrder(parent, frame, [...unedited, ...edited]);
  out.marked = await d.mark();
  // Before the new one is tagged, so a run closed in the wait leaves no sheet that reads as somebody's.
  if (unedited.length) await opts.settle?.();
  // The numbers grow their examples' room, and the set may have been moved meanwhile, so the place is asked for again.
  put();

  const family = fam && fam.members.length > 1 ? { family: fam.page } : {};
  writePanelTag(frame, { v: 1, def: def.id, set: String(set.id ?? ''), state: 'live', ...family });
  frame.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_LINKS, JSON.stringify(links));
  frame.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_SHOWS, shows);
  // Figma is asked for every component first, so nobody can change a sheet between its reading and what follows from it (#6887).
  const all = new Map([...await mainsOf(...unedited.filter((p) => !p.removed)), ...w.mains]);
  // The new one, where somebody worked on it while it was drawn, is theirs from here on: the next draw keeps it.
  if (await w.changed(made)) frame.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_PRINT, TOUCHED);
  else { recordExamples(frame); frame.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_PRINT, await sheetsPrint(frame, all)); }
  // A BRAND'S WORDS (#7135). Each place somebody wrote in goes to the new sheets as it is, in the place of the one drawn there, and the run
  // says where the definition's words have changed under it.
  const filled = new Set<string>(), named = (x: PNode): string => String(placesOn(frame).find((f) => placeOf(f) === placeOf(x))?.name ?? x.name).replace(/^Brand words: /, '');
  const homeOf = (x: PNode): PNode | undefined => (filled.has(placeOf(x)) ? undefined : placesOn(frame).find((f) => placeOf(f) === placeOf(x)));
  /** Said, because somebody emptied it: a place with no words left has the definition's again. */
  const cleared = (p: PNode, theirs: readonly PNode[]): void => { for (const x of placesOn(p)) if (!theirs.includes(x) && oursIn(x) && isBlank(x)) (out.grounds ??= []).push(`${named(x)} on ${def.id} had no words left, so it has the definition’s again`); };
  /** Put `theirs` in the new sheets, then do `then`. Refused partway, each goes back where it was. */
  const carry = async (theirs: readonly PNode[], then: () => void): Promise<void> => {
    const from = theirs.map((x) => { const was = x.parent as PanelParent; return { x, was, at: was.children.indexOf(x), home: homeOf(x)! }; }), said: string[] = [];
    // One somebody has written in on the new sheets already stays too, over the one that was there.
    const fresh = new Set(from.map((f) => f.home)); for (const x of await writtenPlaces(frame, all, [...fresh])) fresh.delete(x);
    const ours = from.map(({ x, home }) => [oursIn(x), oursIn(home)] as const);
    try {
      for (const { x, home } of from) { const into = home.parent as PanelParent; into.insertChild(into.children.indexOf(home) + 1, x); }
      for (const [i, { x }] of from.entries()) if (ours[i][0] !== ours[i][1]) { setOurs(x, ours[i][1]); said.push(`The definition’s words for ${named(x)} on ${def.id} changed. The sheet keeps the brand’s words`); }
      then();
    } catch (e) { for (const [i, { x, was, at }] of [...from.entries()].reverse()) try { was.insertChild(at, x); setOurs(x, ours[i][0]); } catch { /* it stays on the new sheets */ } throw e; }
    for (const { x, home } of from) { filled.add(placeOf(x)); if (fresh.has(home)) home.remove?.(); }
    if (said.length) (out.grounds ??= []).push(...said);
  };
  // The first earlier one goes while the new one can still be taken back. From then on nothing here throws.
  // Each is read again as it goes: it stood there, open to anybody, through the whole draw.
  const clear = async (p: PNode | undefined): Promise<void> => {
    if (!p || p.removed) return;
    let was: Reading = 'edited', theirs: PNode[] = [];
    try {
      // The places first: reading one somebody wrote in can wait on Figma, and nothing after this does. So one nobody had written
      // in is asked again at the end, and no word typed meanwhile goes with the sheet.
      theirs = await writtenPlaces(p, all);
      was = await sheetsRead(p, all); if (was === 'unsure' && showSame(p as unknown as SgNode, frame as unknown as SgNode, all)) was = 'same';
      theirs.push(...await writtenPlaces(p, all, placesOn(p).filter((x) => !theirs.includes(x)))); } catch { was = 'edited'; }
    // Words with no place on the new sheets keep their whole sheet.
    if (was === 'same' && theirs.every((t, i) => homeOf(t) && theirs.findIndex((x) => placeOf(x) === placeOf(t)) === i)) {
      cleared(p, theirs);
      await carry(theirs, () => removeOwn(p, DOC_PANEL_KEY));
      out.replaced++;
      return;
    }
    edited.push(p);
    if (was === 'unsure') unsure.add(p);
  };
  await clear(unedited.shift());
  out.drawn = true;
  if (back.length) out.back = back;
  out.sections = plan.sheets.flatMap((s) => s.sections.map((x) => x.id));
  markAnchor(set, 'panel', frame);
  try {
    for (const p of unedited) await clear(p);
    // From sheets that stay, because somebody edited them, the words are copied. The ones on the sheets stay with them.
    for (const e of edited) {
      const copies = (await writtenPlaces(e)).filter((t, i, l) => homeOf(t) && l.findIndex((x) => placeOf(x) === placeOf(t)) === i).flatMap((t) => (t as unknown as { clone?(): PNode }).clone?.() ?? []);
      try { if (copies.length) await carry(copies, () => undefined); } catch (x) { for (const c of copies) c.remove?.(); throw x; }
    }
    let right = Number(frame.x) + Number(frame.width);
    for (const sp of specs) { sp.x = right + SHEET_CLEAR; sp.y = Number(frame.y); right = Number(sp.x) + Number(sp.width); }
    const stood = earlierBox(parent);
    for (const e of [...edited, ...kept]) {
      const fresh = edited.includes(e);
      if (fresh) {
        nameCopies(e, DOC_PANEL_KEY);
        e.name = asideName(String(e.name ?? `${def.name} usage`), unsure.has(e) ? 'unsure' : 'edited');
        writePanelTag(e, { v: 1, def: def.id, set: String(set.id ?? ''), state: 'kept', ...family });
      }
      // One they moved to another page stays there.
      if (e.parent === parent) await keepEarlier(api, parent, e);
      if (fresh) out.kept.push(String(e.name));
    }
    settleEarlier(parent, stood);
    // #5977: what is left with no id is a copy or an original nobody can tell from one, so it is named here.
    nameCopies(frame, DOC_PANEL_KEY);
    nameLeft(parent, def.id, setIds(api), DOC_PANEL_KEY);
    // Last: until it is written the sheets read as due, so the next update finishes what is left.
    frame.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_PLAN, `${PANEL_FORMAT}:${plan.hash}`);
  } catch { out.skipped.push(`The new usage sheets for ${def.id} are drawn, but Figma refused the last step. Run Update file again`); }
  out.misses = [...new Set(out.misses)];
  return out;
};

/**
 * ONCE A RIGHT-TO-LEFT SET IS BUILT OR UPDATED (#7135): its component's sheets, drawn before it in the same run, show the set as it was.
 * They are drawn again where they are behind, and only while nobody has changed them. Edited ones are left as they are and answered as
 * `due`, the component's id, for the caller to list: its next update then sets them aside in Earlier docs, as for any other change.
 * Null where there was nothing to do, and for a component whose updates are off, which no run touches.
 */
export const followTurned = async (host: PanelApi, turnedId: string, opts: UsageDrawOptions = {}): Promise<{ drawn: PanelOutcome } | { due: string } | null> => {
  const id = sourceIdOf(turnedId), lead = panelFamily(id)?.lead ?? id, def = componentDefs.find((d) => d.id === lead);
  const sets = (host.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly PNode[]).filter((n) => n.name === lead && !n.removed);
  if (turnedId === id || !def || sets.length !== 1 || readUpdatesOff(sets[0])) return null;
  const live = earlierPanels(host, sets[0], lead);
  if (!live.length) return null;
  const plan = planUsage(def, { modes: (await usageModes(host)).modes, names: opts.names, releases: opts.releases, rtl: opts.rtl });
  if (!docPanelDue(host, sets[0], plan)) return null;
  return live.length === 1 && (await sheetsRead(live[0])) === 'same' ? { drawn: await drawDocPanel(host, sets[0], def, opts) } : { due: lead };
};

/**
 * LINKS TO SETS BUILT SINCE (#7135, review of #7165). A component is built after its parts, so a part's sheets are drawn before most of
 * the sets they name. Once a run has built the last of them, each drawn sheet gets the links it lacks: the links alone, with nothing drawn
 * again. Only on sheets that say what they would say now, and that nobody has edited. The rest have theirs at their next draw.
 * Returns how many sheets it wrote on. Never throws: a sheet Figma refuses stays as it is.
 */
export const linkLate = async (api: PanelApi, opts: UsageDrawOptions = {}, breathe: () => Promise<unknown> = async () => undefined): Promise<number> => {
  let n = 0;
  try {
    const { modes } = await usageModes(api), sets = api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly PNode[];
    for (const p of api.root.findAllWithCriteria({ types: ['FRAME'], sharedPluginData: { namespace: DOC_PANEL_NS, keys: [DOC_PANEL_KEY] } }) as readonly PNode[]) try {
      const tag = p.removed ? null : readPanelTag(p), def = tag?.state === 'live' ? componentDefs.find((d) => d.id === tag.def) : undefined, data = (k: string): string => p.getSharedPluginData?.(DOC_PANEL_NS, k) ?? '';
      if (!def || !ownPanel(p, tag!)) continue;
      const plan = planUsage(def, { modes, names: opts.names, releases: opts.releases, rtl: opts.rtl }), links = usageLinks(api, plan, sets);
      if (data(DOC_PANEL_PLAN) !== `${PANEL_FORMAT}:${plan.hash}` || data(DOC_PANEL_LINKS) === JSON.stringify(links)) continue;
      await breathe();
      const texts = linkedTexts(p, plan, links), mains = await mainsOf(p);
      for (const { t } of texts) for (const r of (t as unknown as SgNode).getStyledTextSegments?.(['fontName']) as { fontName: { family: string; style: string } }[] ?? []) await api.loadFontAsync(r.fontName);
      // Nothing waits on Figma from here: what is read as nobody's is what is written on and recorded.
      if ((await sheetsRead(p, mains)) !== 'same') continue;
      for (const x of texts) setLinks(x.t, x.links);
      p.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_LINKS, JSON.stringify(links));
      p.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_PRINT, await sheetsPrint(p, mains));
      n++;
    } catch { /* this one has them at its next draw */ }
  } catch { /* none is written */ }
  return n;
};

/** Before a set is built on `page`: its def's unedited sheets whose set is gone come off, as its labels do. An edited one stays. */
export const clearOrphanPanels = async (api: Pick<PanelApi, 'root'>, page: unknown, defId: string): Promise<number> => {
  const kids = (((page as PanelParent).children ?? []) as readonly PNode[]).slice();
  const present = new Set([...setIds(api), ...kids.flatMap((k) => (k.type === 'COMPONENT_SET' && !k.removed ? [String(k.id)] : []))]);
  let n = 0;
  for (const p of kids) {
    const t = p.removed ? null : readPanelTag(p);
    if (t?.state === 'live' && t.def === defId && !present.has(t.set) && ownPanel(p, t, true) && await usageUnedited(api, p)) { removeOwn(p, DOC_PANEL_KEY); n++; }
  }
  nameLeft(page, defId, present, DOC_PANEL_KEY);
  return n;
};
/** A def by id, for a caller with only its name. */
export const usagePlanOf = (id: string, opts: UsageDrawOptions = {}): UsagePlan | null => { const d = componentDefs.find((x) => x.id === id); return d ? planUsage(d, opts) : null; };
