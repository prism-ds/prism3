/**
 * WHICH SIZES THE OPEN FILE USES (#5556, PR 2's read-only first step): the agent command `size-usage`. For each component
 * set with a size axis, how many variants each size holds and how many instances of them the file holds, so the owner can
 * see which sizes are unused before the brand's `componentSizes` turns one off.
 *
 * WRITES NOTHING, as every read command (`agent-reads.ts`): pages are loaded, never switched to, and no property or plugin
 * data is set. It reads the file, not the brand, so it answers the same whatever the Sizes setting says now.
 *
 * AN INSTANCE IS COUNTED ONCE, by what would have to change before its size could go:
 *   placed       a designer put it there, on a page or inside a component Prism3 did not build.
 *   inPrism3     a layer of a component Prism3 built, or of a usage or spec panel it draws. Prism3 redraws these.
 *   inInstances  a layer inside another instance: it follows that instance's own component.
 *
 * WHAT IT CANNOT SEE: files that use this library. The Plugin API lists only this file's instances, so every answer says so.
 *
 * QUICK ON A LARGE FILE: one search per page, then one `getInstancesAsync` per sized variant, 24 at a time, the thread
 * handed back once `PACE_MS` of work has run. No layer is walked.
 */
import { componentDefs, SIZE_CHOICES, SIZE_PARTS, sizeNests } from '@prism3/engine/components';
import { coordKey, coordPairs, formerDefIds, renameCoordinate } from '@prism3/engine';
import { STAMP_SHAPE } from './member-baseline';
import { NS } from './persist-figma';
import { pacer } from './pace';
import { isLivePanel, type PNode } from './doc-panel';
import { isLiveSpecPanel } from './spec-tag';
import { STAMP_KEY } from './write-components';

type Live = {
  id: string; name: string; type?: string; key?: string; parent?: Live | null; children?: readonly Live[];
  componentPropertyDefinitions?: Record<string, { type?: string; defaultValue?: unknown; preferredValues?: readonly { key: string }[] }>;
  getSharedPluginData?(ns: string, k: string): string;
  getInstancesAsync?(): Promise<unknown>;
  getPublishStatusAsync?(): Promise<unknown>;
  loadAsync?(): Promise<void>;
  findAllWithCriteria?(c: { types: string[] }): readonly unknown[];
};
export type UsageHost = { root: { children: readonly unknown[] } };
export type SizeUsageArgs = { defs?: string[] };

export type SizeCount = {
  size: string; variants: number; placed: number; inPrism3: number; inInstances: number;
  /** Variants whose instances Figma did not list: this size is not known to be unused. Absent when none. */
  uncounted?: number;
  /** The component properties that start on one of these variants or list it as a preferred value, by component. */
  namedBy?: string[];
  /** Where the placed ones are, most first, as `top layer on page`; `morePlaces` counts the places not listed. */
  where?: { place: string; instances: number }[];
  morePlaces?: number;
};
export type SetUsage = {
  def: string; name: string; id: string; page: string | null; published: boolean | null;
  /** The sizes `componentSizes` may leave out for this component. Empty when it offers no choice. */
  canTurnOff: string[];
  /** The component whose sizes a part follows (`SIZE_PARTS`). */
  follows?: string;
  /** Sizes other components nest: turned off, the variants they nest stay. By size, the components. */
  nestedBy?: Record<string, string[]>;
  sizes: SizeCount[];
};

export const PLACES_NAMED = 5;
const BATCH = 24;
/** The order sizes are listed in: Avatar has all five, smallest first. */
const ORDER = SIZE_CHOICES.avatar!.sizes;
export const OTHER_FILES = 'Files that use this library are not counted: Prism3 can only see the open file.';

const above = (x: Live): Live[] => { const out: Live[] = []; for (let p = x.parent; p && out.length < 1000; p = p.parent) out.push(p); return out; };
const placeOf = (x: Live, up: readonly Live[]): string => {
  const all = [x, ...up];
  const at = all.findIndex((p) => p.type === 'PAGE');
  return at > 0 ? `${all[at - 1].name} on ${all[at].name}` : all[all.length - 1].name;
};
const prism3Built = (p: Live): boolean => {
  if (p.type === 'COMPONENT') return STAMP_SHAPE.test(p.getSharedPluginData?.(NS, STAMP_KEY) ?? '');
  return isLivePanel(p as unknown as PNode) || isLiveSpecPanel(p);
};
/** A variant's size under the names it has now, or null: no size axis, or a name that is not a coordinate. */
const sizeOf = (def: string, name: string): string | null => {
  let k = coordKey(name);
  if (k === null) return null;
  try { k = renameCoordinate(def, k).key; } catch { /* read under the name it has */ }
  return coordPairs(k).find(([a]) => a === 'size')?.[1] ?? null;
};
const errText = (e: unknown): string => (e as Error)?.message ?? String(e);

export const sizeUsage = async (host: UsageHost, a: SizeUsageArgs, breathe: () => Promise<void> = () => new Promise((r) => setTimeout(r, 0))): Promise<{ components: SetUsage[]; missing: string[]; unreadable: { id: string; error: string }[]; otherFiles: string }> => {
  const tick = pacer(breathe);
  const nests = sizeNests(componentDefs);
  const sized = componentDefs.filter((d) => ((d.variants as Record<string, unknown[] | undefined>).size ?? []).length && !d.figmaProperties?.emitAsComponents && (!a.defs || a.defs.includes(d.id)));
  const defOf = new Map(sized.flatMap((d) => [d.id, ...formerDefIds(d.id)].map((n) => [n, d] as const)));
  const unreadable: { id: string; error: string }[] = [];
  const sets: { set: Live; page: Live }[] = [];
  const holders: Live[] = [];
  // Every page is loaded before anything is counted, so an instance's ancestors can be read.
  for (const page of host.root.children as readonly Live[]) {
    try {
      await page.loadAsync?.();
      for (const n of (page.findAllWithCriteria?.({ types: ['COMPONENT', 'COMPONENT_SET'] }) ?? []) as readonly Live[]) {
        if (n.type === 'COMPONENT' && n.parent?.type === 'COMPONENT_SET') continue;
        holders.push(n);
        if (n.type === 'COMPONENT_SET' && defOf.has(n.name)) sets.push({ set: n, page });
        await tick();
      }
    } catch (e) { unreadable.push({ id: page.id, error: errText(e) }); }
    await breathe();
  }
  // Which component's property starts on a node (by id) or lists it (by key), read once for the file.
  const names = new Map<string, Set<string>>();
  for (const h of holders) {
    try {
      for (const d of Object.values(h.componentPropertyDefinitions ?? {})) {
        if (d.type !== 'INSTANCE_SWAP' && d.type !== 'SLOT') continue;
        for (const k of [String(d.defaultValue ?? ''), ...(d.preferredValues ?? []).map((v) => v.key)]) if (k) names.set(k, (names.get(k) ?? new Set()).add(h.name));
      }
    } catch (e) { unreadable.push({ id: h.id, error: errText(e) }); }
    await tick();
  }
  const components: SetUsage[] = [];
  for (const { set, page } of sets) {
    const def = defOf.get(set.name)!;
    try {
      const bySize = new Map<string, SizeCount & { at: Map<string, number>; by: Set<string> }>();
      for (const s of (def.variants as unknown as Record<string, unknown[]>).size.map(String)) bySize.set(s, { size: s, variants: 0, placed: 0, inPrism3: 0, inInstances: 0, at: new Map(), by: new Set() });
      const members = (set.children ?? []).flatMap((m) => { const s = m.type === 'COMPONENT' ? sizeOf(def.id, m.name) : null; return s === null ? [] : [{ m, s }]; });
      for (let i = 0; i < members.length; i += BATCH) {
        const lists = await Promise.all(members.slice(i, i + BATCH).map(async ({ m, s }) => {
          try { const l = await m.getInstancesAsync?.(); return { m, s, l: Array.isArray(l) ? (l as Live[]) : null }; } catch { return { m, s, l: null }; }
        }));
        for (const { m, s, l } of lists) {
          if (!bySize.has(s)) bySize.set(s, { size: s, variants: 0, placed: 0, inPrism3: 0, inInstances: 0, at: new Map(), by: new Set() });
          const c = bySize.get(s)!;
          c.variants++;
          for (const k of [m.id, m.key]) for (const by of (k && names.get(k)) || []) c.by.add(by);
          if (!l) { c.uncounted = (c.uncounted ?? 0) + 1; continue; }
          for (const x of l) {
            const up = above(x);
            if (up.some((p) => p.type === 'INSTANCE') && !up.some((p) => p.type !== 'COMPONENT' && prism3Built(p))) c.inInstances++;
            else if (up.some(prism3Built)) c.inPrism3++;
            else { c.placed++; const at = placeOf(x, up); c.at.set(at, (c.at.get(at) ?? 0) + 1); }
          }
          await tick();
        }
      }
      let published: boolean | null = null;
      try { const p = await set.getPublishStatusAsync?.(); published = p === 'CURRENT' || p === 'CHANGED' ? true : p === 'UNPUBLISHED' ? false : null; } catch { /* unknown */ }
      const kept = nests[def.id];
      components.push({
        def: def.id, name: def.name, id: set.id, page: page.name, published,
        canTurnOff: [...(SIZE_CHOICES[def.id]?.droppable ?? [])],
        ...(SIZE_PARTS[def.id] ? { follows: SIZE_PARTS[def.id] } : {}),
        ...(kept ? { nestedBy: kept } : {}),
        sizes: [...bySize.values()].sort((x, y) => ORDER.indexOf(x.size) - ORDER.indexOf(y.size)).map(({ at, by, ...c }) => {
          const where = [...at].sort((x, y) => y[1] - x[1]).map(([place, instances]) => ({ place, instances }));
          return { ...c, ...(by.size ? { namedBy: [...by] } : {}), ...(where.length ? { where: where.slice(0, PLACES_NAMED) } : {}), ...(where.length > PLACES_NAMED ? { morePlaces: where.length - PLACES_NAMED } : {}) };
        }),
      });
    } catch (e) { unreadable.push({ id: set.id, error: errText(e) }); }
  }
  return { components, missing: a.defs ? a.defs.filter((id) => !components.some((c) => c.def === id)) : [], unreadable, otherFiles: OTHER_FILES };
};
