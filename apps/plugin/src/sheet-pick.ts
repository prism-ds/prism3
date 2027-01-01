/**
 * WHAT DOCS › SPECS SAYS OF THE SELECTION (#4882, build brief PR 11; #7131): the component a sheet would be drawn for, or why none can be.
 *
 * READ AS THE SELECTION MOVES, so it stays small. The component is found as the draw finds it (`targetOf`), and only its name, its
 * parents and its stamps are read, never its layers. Sets of its name are looked for among the ones the last read of the file found,
 * and on its own page, for one Prism3 built alone. It loads no page, imports nothing and writes nothing.
 *
 * WHETHER IT WAS EDITED BY HAND SINCE ITS SHEET has to read every variant, so it is asked apart (`editedSince`), after the rest is
 * said. The sheet keeps a mark of what the component held when it was drawn (`SHEET_SEEN`), and this compares the two.
 */
import { currentDefId, sourceIdOf } from '@prism3/engine';
import { componentDefs } from '@prism3/engine/components';
import { isRtlName, prism3Built } from './canvas-furniture';
import { readFacts, targetOf, type FactsHost } from './component-facts';
import type { ComponentFacts, FactNode } from './component-facts-model';
import { definitionOf } from './component-records';
import { sameComponent, sheetsHere } from './component-sheet';
import type { PickedComponent, SheetPick } from './component-sheet-model';
import { STAMP_SHAPE } from './member-baseline';
import { NS } from './persist-figma';
import { pageOf } from './show-set';
import { specLead } from './spec-panel';
import { readSpecTag } from './spec-tag';
import { fnv } from './style-guide';
import { STAMP_KEY } from './write-components';

type Live = { type: string; id: string; name: string; key?: string; remote?: boolean; removed?: boolean; parent?: unknown; children?: readonly Live[]; getSharedPluginData?(ns: string, key: string): string };
type Page = { name?: unknown; findAllWithCriteria?(c: { types: string[] }): readonly Live[] };
/** What the file says beside the layers: the sets its last read found, and whether it holds a brand. */
export type PickFile = { readonly sets: () => readonly unknown[]; readonly brand: () => boolean };

/** Why a layer that stands for no component does not. A detached copy is a frame that remembers what it was. */
const noneOf = (node: unknown): 'detached' | 'other' => {
  for (let n = node as { detachedInfo?: unknown; parent?: unknown } | null | undefined; n; n = n.parent as typeof n) if (n.detachedInfo) return 'detached';
  return 'other';
};
/** How many sets in the file have this one's name. */
const twinsOf = (set: Live, page: Page | null, file: PickFile): number => {
  const id = currentDefId(set.name), all = new Set<string>();
  for (const s of [...file.sets() as readonly Live[], ...page?.findAllWithCriteria?.({ types: ['COMPONENT_SET'] }) ?? []]) {
    try { if (!s.removed && currentDefId(s.name) === id) all.add(s.id); } catch { /* gone since */ }
  }
  return all.size;
};
/** The set of `def` the last read of the file found. */
const mainOf = (def: string, file: PickFile): Live | undefined => (file.sets() as readonly Live[]).find((s) => { try { return !s.removed && currentDefId(s.name) === def; } catch { return false; } });

export const readPick = async (page: { readonly selection: readonly unknown[]; readonly children: readonly unknown[] }, file: PickFile): Promise<SheetPick> => {
  const [layer, ...rest] = page.selection;
  if (!layer || rest.length) return { picked: null, none: layer ? 'several' : 'nothing' };
  const found = await targetOf(layer);
  if (typeof found === 'string') return { picked: null, none: noneOf(layer) };
  const t = found.target as Live, set = t.type === 'COMPONENT_SET', library = t.remote === true, tag = { id: t.id, name: t.name, ...(t.key ? { key: t.key } : {}) };
  const ours = (set ? t.children ?? [] : [t]).some((m) => STAMP_SHAPE.test(m.getSharedPluginData?.(NS, STAMP_KEY) ?? ''));
  const named = definitionOf(t), def = library || !set ? null : named;
  // Under the set, where it has a place in this file: as `specSheet` decides it.
  // A right-to-left set is on its component's own sheet, where the file has that component.
  const turned = !!def && isRtlName(t.name), home = turned ? mainOf(sourceIdOf(def), file) : t;
  const on = def && home && (prism3Built(t as never) || file.brand()) ? pageOf(home) as Page | null : null, twins = ours && def ? twinsOf(t, on, file) : 1;
  const picked: PickedComponent = {
    layer: String((layer as Live).id), id: t.id, name: (set && ours && named && !isRtlName(t.name) && componentDefs.find((d) => d.id === named)?.name) || t.name, ours, library,
    ...(found.from === 'instance' ? { copy: true as const } : {}), drawn: sheetsHere(page).some((s) => sameComponent(s, tag)),
    ...(ours && def && home ? { lead: specLead(sourceIdOf(def)) } : {}), ...(on ? { page: String(on.name) } : {}), ...(turned && home ? { turned: true as const } : {}), ...(twins > 1 ? { twins } : {}),
  };
  return { picked };
};

/** On a sheet: what the component held when it was drawn (`factsMark`). */
export const SHEET_SEEN = 'componentSheetSeen';
/** A component as a person can change it, in one short mark. A bound number is left out, since the theme moves it and nobody's hand did. */
export const factsMark = (f: ComponentFacts): string => {
  const own = (n: FactNode): unknown => ({ ...n, px: Object.entries(n.px ?? {}).filter(([k]) => !n.bound?.[k]), kids: n.kids?.map(own) });
  return fnv(JSON.stringify([f.properties, f.members.map((m) => [m.name, own(m.root)])]), false);
};
/** Whether a set of this file was changed since its sheet was drawn. False where it has no sheet, or one from before the mark.
 *  `pause` is offered after each variant, and ends the read by throwing. */
export const editedSince = async (id: string, host: FactsHost, pause: () => Promise<void>): Promise<boolean> => {
  const set = await host.getNodeByIdAsync?.(id) as Live | null;
  if (!set || set.removed) return false;
  const sheet = ((set.parent as Live | null)?.children ?? []).find((n) => { const s = readSpecTag(n); return s?.state === 'live' && s.set === id; });
  const was = sheet?.getSharedPluginData?.(NS, SHEET_SEEN);
  return !!was && was !== factsMark(await readFacts(set, host, { pause }));
};
