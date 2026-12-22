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
import { above, instancesOf, placesOf, type Live } from './icon-retire';
import { isLiveSpecPanel } from './spec-tag';
import { STAMP_KEY } from './write-components';

type Page = Live & { loadAsync?(): Promise<void>; findAllWithCriteria?(c: { types: string[] }): readonly unknown[] };
export type UsageHost = { root: { children: readonly unknown[] } };
export type SizeUsageArgs = { defs?: string[] };

export type SizeCount = {
  size: string; variants: number; placed: number; inPrism3: number; inInstances: number;
  /** Variants whose instances Figma did not list: this size is not known to be unused. Absent when none. */
  uncounted?: number;
  /** Where the placed ones are, most first, as `top layer on page`; `morePlaces` counts the places not listed. */
  where?: { place: string; instances: number }[];
  morePlaces?: number;
};
export type SetUsage = {
  def: string; name: string; id: string; page: string; published: boolean | null;
  /** The sizes `componentSizes` may leave out for this component. Empty when it offers no choice. */
  canTurnOff: readonly string[];
  /** The component whose sizes a part follows (`SIZE_PARTS`). */
  follows?: string;
  /** Sizes other components nest: turned off, the variants they nest stay. By size, the components. */
  nestedBy?: Record<string, string[]>;
  sizes: SizeCount[];
};

export const PLACES_NAMED = 5;
const BATCH = 24;
export const OTHER_FILES = 'Files that use this library are not counted: Prism3 can only see the open file.';

const isPanel = (p: Live): boolean => isLivePanel(p as unknown as PNode) || isLiveSpecPanel(p);
/** A variant's size under the names it has now, or undefined: no size axis, or a name that is not a coordinate. */
const sizeOf = (def: string, name: string): string | undefined => {
  let k = coordKey(name) ?? '';
  try { k = renameCoordinate(def, k).key; } catch { /* read under the name it has */ }
  return coordPairs(k).find(([a]) => a === 'size')?.[1];
};
const errText = (e: unknown): string => (e as Error)?.message ?? String(e);

export const sizeUsage = async (host: UsageHost, a: SizeUsageArgs, breathe: () => Promise<void> = () => new Promise((r) => setTimeout(r, 0))): Promise<{ components: SetUsage[]; missing: string[]; unreadable: { id: string; error: string }[]; otherFiles: string }> => {
  const tick = pacer(breathe), nests = sizeNests(componentDefs), order = SIZE_CHOICES.avatar.sizes;
  const defOf = new Map(componentDefs.filter((d) => 'size' in d.variants && !d.figmaProperties?.emitAsComponents && (!a.defs || a.defs.includes(d.id))).flatMap((d) => [d.id, ...formerDefIds(d.id)].map((n) => [n, d] as const)));
  const unreadable: { id: string; error: string }[] = [], components: SetUsage[] = [], sets: [Live, Page][] = [];
  // Every page is loaded before anything is counted, so an instance's ancestors can be read.
  for (const page of host.root.children as readonly Page[]) {
    try {
      await page.loadAsync?.();
      for (const n of (page.findAllWithCriteria?.({ types: ['COMPONENT_SET'] }) ?? []) as readonly Live[]) if (defOf.has(n.name)) sets.push([n, page]);
    } catch (e) { unreadable.push({ id: page.id, error: errText(e) }); }
    await breathe();
  }
  for (const [set, page] of sets) try {
    const def = defOf.get(set.name)!, bySize = new Map<string, SizeCount & { at: Map<string, number> }>();
    const members = (set.children ?? []).flatMap((m) => { const size = sizeOf(def.id, m.name); return size ? [{ m, size }] : []; });
    for (let i = 0; i < members.length; i += BATCH) {
      const lists = await Promise.all(members.slice(i, i + BATCH).map(async ({ m, size }) => ({ size, l: await instancesOf(m) })));
      for (const { size, l } of lists) {
        const c: SizeCount & { at: Map<string, number> } = bySize.get(size) ?? { size, variants: 0, placed: 0, inPrism3: 0, inInstances: 0, at: new Map() };
        bySize.set(size, c);
        c.variants++;
        if (!l) c.uncounted = (c.uncounted ?? 0) + 1;
        for (const x of l ?? []) {
          const up = above(x);
          if (up.some(isPanel)) c.inPrism3++;
          else if (up.some((p) => p.type === 'INSTANCE')) c.inInstances++;
          else if (up.some((p) => p.type === 'COMPONENT' && STAMP_SHAPE.test(p.getSharedPluginData?.(NS, STAMP_KEY) ?? ''))) c.inPrism3++;
          else { c.placed++; const [at] = placesOf([x]); c.at.set(at, (c.at.get(at) ?? 0) + 1); }
        }
        await tick();
      }
    }
    const p = await set.getPublishStatusAsync?.().catch(() => null);
    components.push({
      def: def.id, name: def.name, id: set.id, page: page.name, published: p ? p !== 'UNPUBLISHED' : null,
      canTurnOff: SIZE_CHOICES[def.id]?.droppable ?? [],
      ...(SIZE_PARTS[def.id] ? { follows: SIZE_PARTS[def.id] } : {}),
      ...(nests[def.id] ? { nestedBy: nests[def.id] } : {}),
      sizes: [...bySize.values()].sort((x, y) => order.indexOf(x.size) - order.indexOf(y.size)).map(({ at, ...c }) => {
        const where = [...at].sort((x, y) => y[1] - x[1]).map(([place, instances]) => ({ place, instances }));
        return { ...c, ...(where.length ? { where: where.slice(0, PLACES_NAMED) } : {}), ...(where.length > PLACES_NAMED ? { morePlaces: where.length - PLACES_NAMED } : {}) };
      }),
    });
  } catch (e) { unreadable.push({ id: set.id, error: errText(e) }); }
  return { components, missing: (a.defs ?? []).filter((id) => !components.some((c) => c.def === id)), unreadable, otherFiles: OTHER_FILES };
};
