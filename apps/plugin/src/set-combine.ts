/**
 * SETS COMBINED INTO ONE (#5629), the apply's half: each instance of an old set placed in the file is moved onto the
 * combined set's member that draws the same, and what a designer set on it goes with it. The ledger's `combine` entry
 * (`component-renames.ts`) names the sets; `oldSetsOf` and `combineDue` (`update-plan.ts`) find them and count this work.
 *
 * WHY A SWAP, NOT A MOVE OF THE MEMBERS. Whether a variant appended to another set keeps its id and key is unmeasured on a
 * real host, and the host rewrites a component property's id when a set takes a member in, so an icon chosen on an
 * instance could be lost. A swap is the host's own "swap instance", as the `merge` path already uses (#3392).
 *
 * WHAT IS CARRIED, AND WHAT IS CHECKED. The host matches a swapped instance's layers and properties by name. Its component
 * properties (the icon) are read before anything moves and written back where they differ after, on every instance: one
 * nested in a component placed elsewhere holds its own icon under the old set's property, and its outer instance is never
 * swapped itself. A size a designer set, one that differs from the instance's own old variant, is put back; one that only
 * followed the old variant takes the new one's. An override the host dropped can't be written back, so it is named.
 *
 * NOTHING IS REMOVED. The old set stays, for files that use the library.
 */
import { instancesInFile } from './live-instances';
import { failureDetail } from './host-detail';

type Prop = { type?: string; value?: unknown };
export type PlacedNode = {
  id?: unknown; name?: unknown; type?: unknown; parent?: unknown; width?: unknown; height?: unknown;
  componentProperties?: Record<string, Prop>;
  overrides?: readonly { overriddenFields?: readonly string[] }[];
  swapComponent?(c: unknown): void; resize?(w: number, h: number): void; setProperties?(p: Record<string, unknown>): void;
};
export type OldMember = { width?: unknown; height?: unknown; getInstancesAsync?(): Promise<PlacedNode[]> };

/** A placed instance as a result line names it: the slot carries' own form (#4351), since Report a problem cuts a line
 *  at ` instance "`, the name being the designer's. */
export const saidInstance = (i: PlacedNode): string => `placed instance "${String(i.name ?? '')}" (${String(i.id)})`;
const differs = (a: number, b: number): boolean => Math.abs(a - b) > 0.5;

const bare = (k: string): string => k.replace(/#[^#]*$/, '');
const placedOf = (m: OldMember): Promise<PlacedNode[]> => instancesInFile(m);
const nested = (i: PlacedNode): boolean => {
  for (let q = i.parent as PlacedNode | null | undefined; q; q = q.parent as PlacedNode | null | undefined) if (q.type === 'INSTANCE') return true;
  return false;
};
/** The fields a designer changed on the instance's layers, one per layer. Its properties are carried by name instead. */
const changed = (i: PlacedNode): string[] => (i.overrides ?? []).flatMap((o) => o.overriddenFields ?? []).filter((f) => f !== 'componentProperties');

/** Move every instance of each pair's `from` onto its `to`. `moved` counts them; `misses` names each that could not move or
 *  lost something. */
export const moveInstances = async (pairs: readonly { from: OldMember; to: OldMember }[], breathe?: () => Promise<void>): Promise<{ moved: number; misses: string[] }> => {
  const misses: string[] = [];
  const was = new Map<string, { props: Record<string, Prop>; fields: string[]; w: number; h: number; resized: boolean }>();
  for (const { from } of pairs) {
    for (const i of await placedOf(from)) was.set(String(i.id), { props: { ...i.componentProperties }, fields: changed(i), w: Number(i.width), h: Number(i.height),
      resized: differs(Number(i.width), Number(from.width)) || differs(Number(i.height), Number(from.height)) });
    await breathe?.();
  }
  // The outer ones first: an instance nested in another follows its main by itself, unless a designer swapped it there.
  for (const inner of [false, true]) for (const { from, to } of pairs) for (const i of await placedOf(from)) {
    if (nested(i) !== inner) continue;
    try { i.swapComponent!(to); } catch (e) { misses.push(`${saidInstance(i)} -> NOT MOVED, REFUSED (${failureDetail(e)})`); }
  }
  let moved = 0;
  for (const { to } of pairs) {
    for (const i of await placedOf(to)) {
      const w = was.get(String(i.id));
      if (!w) continue;
      moved++;
      try {
        const back: Record<string, unknown> = {};
        for (const [k, p] of Object.entries(i.componentProperties ?? {})) {
          const old = p.type === 'VARIANT' ? undefined : Object.entries(w.props).find(([o, x]) => bare(o) === bare(k) && x.type === p.type)?.[1];
          if (old && old.value !== p.value) back[k] = old.value;
        }
        if (Object.keys(back).length) i.setProperties!(back);
        if (w.resized && (differs(Number(i.width), w.w) || differs(Number(i.height), w.h))) i.resize?.(w.w, w.h);
      } catch (e) { misses.push(`${saidInstance(i)} -> icon or size REFUSED (${failureDetail(e)})`); }
      const now = changed(i);
      const lost = w.fields.filter((f) => { const at = now.indexOf(f); if (at < 0) return true; now.splice(at, 1); return false; });
      if (lost.length) misses.push(`${saidInstance(i)} -> override LOST: ${[...new Set(lost)].join(', ')}`);
    }
    await breathe?.();
  }
  return { moved, misses };
};
