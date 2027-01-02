/**
 * WHICH SIZES THE OPEN FILE USES (#5556, PR 2's read-only first step): the agent command `size-usage`. For each component
 * with a size axis, how many variants each size holds and how many instances of them the file holds, so the owner can
 * see which sizes are unused before the brand's `componentSizes` turns one off.
 *
 * WRITES NOTHING, as every read command (`agent-reads.ts`): pages are loaded, never switched to, and no property or plugin
 * data is set. It reads the file, not the brand, so it answers the same whatever the Sizes setting says now.
 *
 * IT NEVER LETS A SIZE READ AS UNUSED WHEN A PERSON USES IT. What cannot be told apart is counted as placed, and what could
 * not be read is said: on each size it touches (`incomplete`), and on the set, with why.
 *
 * AN INSTANCE IS COUNTED ONCE, by what would have to change before its size could go:
 *   placed       a person's choice: on a page, in a component Prism3 did not build (a duplicate of one it did, and one whose
 *                updates are off, included), in a panel edited by hand, in a slot of a placed instance, or a nested layer
 *                changed from what its component holds.
 *   inPrism3     in a component Prism3 built, or in a usage or spec panel as it drew it. A person's edit inside such a
 *                component is counted here too: telling it apart would mean reading every variant whole.
 *   inInstances  a layer inside another instance, showing the same variant that instance's own component holds there.
 *
 * HOW A NESTED LAYER IS READ (`ownChoice`): from the outermost instance in, each instance is a person's choice when a slot
 * holds it, or when its main component is not the one the layer it came from has. That layer is found by id: Figma names a
 * layer of an instance `I<instance>;<layer in the main>`. No such layer, or one that can't be read, counts as a choice.
 *
 * WHAT IT CANNOT SEE: files that use this library. The Plugin API lists only this file's instances, so every answer says so.
 *
 * QUICK ON A LARGE FILE: one search per page, then one `getInstancesAsync` per sized variant, 24 at a time, the thread
 * handed back once `PACE_MS` of work has run. The only layers walked are those of a panel that holds a counted instance,
 * once a panel, to tell whether it was edited.
 */
import { componentDefs, isStandaloneComponentOf, SIZE_CHOICES, SIZE_PARTS, sizeNests } from '@prism3/engine/components';
import { coordKey, coordPairs, formerDefIds, renameCoordinate } from '@prism3/engine';
import { builtByPrism3, readBaseline } from './member-baseline';
import { NS } from './persist-figma';
import { pacer } from './pace';
import { isLivePanel, type PanelApi, type PNode } from './doc-panel';
import { usageUnedited } from './usage-read';
import { above, instancesOf, placesOf, prism3s, type Live } from './icon-retire';
import { specPanelUnedited } from './spec-panel';
import { isLiveSpecPanel } from './spec-tag';
import { STAMP_KEY } from './write-components';

type Inst = Live & { getMainComponentAsync?(): Promise<Live | null> };
type Page = Live & { loadAsync?(): Promise<void>; findAllWithCriteria?(c: { types: string[] }): readonly unknown[] };
export type UsageHost = { root: { children: readonly unknown[] }; getNodeByIdAsync(id: string): Promise<unknown> };
export type SizeUsageArgs = { defs?: string[] };

export type UseCount = {
  variants: number; placed: number; inPrism3: number; inInstances: number;
  /** Variants whose instances Figma did not list, or not all of which could be read. Absent when none. */
  uncounted?: number;
  /** Where the placed ones are, most first, as `top layer on page`; `morePlaces` counts the places not listed. */
  where?: { place: string; instances: number }[];
  morePlaces?: number;
};
/** `incomplete`: something that could hold or be this size was not read, so counts of 0 do not mean it is unused. */
export type SizeCount = { size: string; incomplete?: true } & UseCount;
export type SetUsage = {
  def: string; name: string;
  /** The set's id, or the first component's for one built as separate components (Spinner). */
  id: string; page: string;
  /** The sizes `componentSizes` may leave out for this component. Empty when it offers no choice. */
  canTurnOff: readonly string[];
  /** The component whose sizes a part follows (`SIZE_PARTS`). */
  follows?: string;
  /** Sizes other components nest: turned off, the variants they nest stay. By size, the components. */
  nestedBy?: Record<string, string[]>;
  /** Why no size of this component is known to be unused. Absent when everything was read. */
  incomplete?: string[];
  /** The variants whose names give no size, and what uses them: each may be any size. Absent when none. */
  noSize?: { names: string[] } & UseCount;
  sizes: SizeCount[];
};

export const PLACES_NAMED = 5;
const BATCH = 24;
export const OTHER_FILES = 'Files that use this library are not counted: Prism3 can only see the open file.';
/** DRAFT wording. */
export const INCOMPLETE = {
  noSize: (names: readonly string[]): string => `Prism3 can’t read a size from ${names.length === 1 ? 'the name of 1 variant' : `the names of ${names.length} variants`}, so each may be any size.`,
  page: (name: string): string => `The page ${name} couldn’t be read, so instances on it may be missing.`,
} as const;

/** A variant's size under the names it has now, or undefined: a name that is not a coordinate, or one with no size. */
const sizeOf = (def: string, name: string): string | undefined => {
  let k = coordKey(name) ?? '';
  try { k = renameCoordinate(def, k).key; } catch { /* read under the name it has */ }
  return coordPairs(k).find(([a]) => a === 'size')?.[1];
};
const errText = (e: unknown): string => (e as Error)?.message ?? String(e);
const once = <T,>(f: (n: Live) => T): ((n: Live) => T) => { const seen = new Map<string, T>(); return (n) => { if (!seen.has(n.id)) seen.set(n.id, f(n)); return seen.get(n.id)!; }; };

type Kind = 'placed' | 'inPrism3' | 'inInstances';
/** Which of the three an instance is, over one read of the file: what is asked of a node twice is read once. */
const reader = (host: UsageHost): ((x: Live) => Promise<Kind>) => {
  const mainOf = once(async (n): Promise<Live | null> => { try { return (await (n as Inst).getMainComponentAsync?.()) ?? null; } catch { return null; } });
  const drawn = once(async (p): Promise<boolean> => {
    const n = p as unknown as PNode;
    try { return isLivePanel(n) ? await usageUnedited(host as unknown as Pick<PanelApi, 'root'>, n) : await specPanelUnedited(n); } catch { return false; }
  });
  const read = (m: Live) => ({ id: m.id, stamp: m.getSharedPluginData?.(NS, STAMP_KEY) ?? '', recordId: readBaseline(m)?.id });
  /** For a set, or a component in none: whether one of its components is Prism3's and not a copy. */
  const owned = once((h): ((c: Live) => boolean) => {
    if (!prism3s(h)) return () => false;
    const by = builtByPrism3((h.type === 'COMPONENT_SET' ? h.children ?? [] : [h]).map((m) => ({ id: m.id, stamp: '' })));
    return (c) => by(read(c));
  });
  /** `n`, a layer of the instance `root`, shows the variant `root`'s component holds there. */
  const follows = async (n: Live, root: Live): Promise<boolean> => {
    const bare = (id: string): string => id.replace(/^I/, ''), at = `${bare(root.id)};`;
    if (!bare(n.id).startsWith(at)) return false;
    const layer = bare(n.id).slice(at.length);
    try {
      const twin = (await host.getNodeByIdAsync(layer.includes(';') ? `I${layer}` : layer)) as Live | null, main = await mainOf(root);
      if (!twin || !main || !above(twin).some((p) => p.id === main.id)) return false;
      const now = await mainOf(n);
      return !!now && now.id === (await mainOf(twin))?.id;
    } catch { return false; }
  };
  /** A person's choice, or a layer that follows the instance it is in. See the header. */
  const ownChoice = async (x: Live, up: readonly Live[]): Promise<boolean> => {
    let root: Live | undefined, slot = false, own = true;
    for (const n of [...up].reverse().concat(x)) {
      if (n.type === 'SLOT') slot = true;
      if (n.type !== 'INSTANCE') continue;
      own = !root || slot || !(await follows(n, root));
      if (own) root = n;
      slot = false;
    }
    return own;
  };
  return async (x) => {
    const up = above(x);
    for (const p of up) if (isLivePanel(p as unknown as PNode) || isLiveSpecPanel(p)) return (await drawn(p)) ? 'inPrism3' : 'placed';
    if (!(await ownChoice(x, up))) return 'inInstances';
    return up.some((p) => p.type === 'COMPONENT' && owned(p.parent?.type === 'COMPONENT_SET' ? p.parent : p)(p)) ? 'inPrism3' : 'placed';
  };
};

type Tally = UseCount & { at: Map<string, number> };
const tally = (): Tally => ({ variants: 0, placed: 0, inPrism3: 0, inInstances: 0, at: new Map() });
const said = ({ at, ...c }: Tally): UseCount => {
  const where = [...at].sort((x, y) => y[1] - x[1]).map(([place, instances]) => ({ place, instances }));
  return { ...c, ...(where.length ? { where: where.slice(0, PLACES_NAMED) } : {}), ...(where.length > PLACES_NAMED ? { morePlaces: where.length - PLACES_NAMED } : {}) };
};

export const sizeUsage = async (host: UsageHost, a: SizeUsageArgs, breathe: () => Promise<void> = () => new Promise((r) => setTimeout(r, 0))): Promise<{ components: SetUsage[]; missing: string[]; unreadable: { id: string; error: string }[]; otherFiles: string }> => {
  const tick = pacer(breathe), nests = sizeNests(componentDefs), order = SIZE_CHOICES.avatar.sizes, kindOf = reader(host);
  const sized = componentDefs.filter((d) => 'size' in d.variants && (!a.defs || a.defs.includes(d.id)));
  const lone = sized.filter((d) => d.figmaProperties?.emitAsComponents);
  const defOf = new Map(sized.filter((d) => !lone.includes(d)).flatMap((d) => [d.id, ...formerDefIds(d.id)].map((n) => [n, d] as const)));
  const unreadable: { id: string; error: string }[] = [], components: SetUsage[] = [], unread: string[] = [];
  type Found = { def: (typeof sized)[number]; id: string; page: Page; members(): readonly Live[]; size(name: string): string | undefined };
  const found: Found[] = [], alone = new Map<string, Live[]>();
  // Every page is loaded before anything is counted, so an instance's ancestors can be read.
  for (const page of host.root.children as readonly Page[]) {
    try {
      await page.loadAsync?.();
      for (const n of (page.findAllWithCriteria?.({ types: ['COMPONENT_SET', ...(lone.length ? ['COMPONENT'] : [])] }) ?? []) as readonly Live[]) {
        const def = n.type === 'COMPONENT_SET' ? defOf.get(n.name) : undefined;
        if (def) found.push({ def, id: n.id, page, members: () => n.children ?? [], size: (name) => sizeOf(def.id, name) });
        if (n.type !== 'COMPONENT' || n.parent?.type === 'COMPONENT_SET') continue;
        const d = lone.find((x) => isStandaloneComponentOf(n.name, x.id));
        if (!d) continue;
        const l = alone.get(d.id);
        if (l) { l.push(n); continue; }
        const all = [n], sizes: readonly unknown[] = (d.variants as Record<string, readonly unknown[]>).size;
        alone.set(d.id, all);
        found.push({ def: d, id: n.id, page, members: () => all, size: (name) => { const v = name.slice(d.id.length + 1); return sizes.includes(v) ? v : undefined; } });
      }
    } catch (e) { unreadable.push({ id: page.id, error: errText(e) }); unread.push(INCOMPLETE.page(page.name)); }
    await breathe();
  }
  for (const { def, id, page, members: of, size: read } of found) try {
    const bySize = new Map<string, Tally>(), none = tally(), names: string[] = [];
    const members = of().map((m) => {
      const size = read(m.name);
      if (size === undefined) { names.push(m.name); return { m, c: none }; }
      if (!bySize.has(size)) bySize.set(size, tally());
      return { m, c: bySize.get(size)! };
    });
    for (let i = 0; i < members.length; i += BATCH) {
      const lists = await Promise.all(members.slice(i, i + BATCH).map(async ({ m, c }) => ({ c, l: await instancesOf(m) })));
      for (const { c, l } of lists) {
        c.variants++;
        let whole = !!l;
        for (const x of l ?? []) {
          try {
            const kind = await kindOf(x), at = kind === 'placed' ? placesOf([x])[0] : '';
            c[kind]++;
            if (at) c.at.set(at, (c.at.get(at) ?? 0) + 1);
          } catch { whole = false; }
          await tick();
        }
        if (!whole) c.uncounted = (c.uncounted ?? 0) + 1;
        await tick();
      }
    }
    const why = [...(names.length ? [INCOMPLETE.noSize(names)] : []), ...unread];
    components.push({
      def: def.id, name: def.name, id, page: page.name,
      canTurnOff: SIZE_CHOICES[def.id]?.droppable ?? [],
      ...(SIZE_PARTS[def.id] ? { follows: SIZE_PARTS[def.id] } : {}),
      ...(nests[def.id] ? { nestedBy: nests[def.id] } : {}),
      ...(why.length ? { incomplete: why } : {}),
      ...(names.length ? { noSize: { names, ...said(none) } } : {}),
      sizes: [...bySize].sort(([x], [y]) => order.indexOf(x) - order.indexOf(y)).map(([size, c]) => ({ size, ...(why.length || c.uncounted ? { incomplete: true as const } : {}), ...said(c) })),
    });
  } catch (e) { unreadable.push({ id, error: errText(e) }); }
  // A set that was found and could not be read is in `unreadable`, never missing.
  return { components, missing: (a.defs ?? sized.map((d) => d.id)).filter((id) => !found.some((f) => f.def.id === id)), unreadable, otherFiles: OTHER_FILES };
};
