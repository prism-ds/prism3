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
 * followed the old variant takes the new one's. Everything else set on it is held by value and written back
 * (`carry-overrides.ts`, #6846).
 *
 * WHAT CAN'T GO WITH IT KEEPS IT WHERE IT IS (#6846). One holding something Prism3 can't write is never swapped, and one Figma
 * wouldn't give a value back to is put back on its old variant, with everything on it. The old set stays in the file, so
 * neither has lost anything, and the run goes on. Only a value that can't be put back there either is a loss, and is named as one.
 *
 * NOTHING IS REMOVED. The old set stays, for files that use the library.
 */
import { instancesInFile } from './live-instances';
import { failureDetail } from './host-detail';
import { holdOn, putBack, type Carry } from './carry-overrides';

type Prop = { type?: string; value?: unknown };
export type PlacedNode = {
  id?: unknown; name?: unknown; type?: unknown; parent?: unknown; width?: unknown; height?: unknown;
  componentProperties?: Record<string, Prop>;
  overrides?: readonly { overriddenFields?: readonly string[] }[];
  swapComponent?(c: unknown): void; resize?(w: number, h: number): void; setProperties?(p: Record<string, unknown>): void;
};
export type OldMember = { id?: unknown; parent?: { componentPropertyDefinitions?: Record<string, { defaultValue?: unknown }> } | null; width?: unknown; height?: unknown; getInstancesAsync?(): Promise<PlacedNode[]> };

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
type Was = Carry & { i: PlacedNode; from: OldMember; props: Record<string, Prop>; w: number; h: number; resized: boolean };
/** Put back on `i` what `w` says was set on it, and name what still differs. */
const restore = async (i: PlacedNode, w: Was, moved?: ReadonlyMap<string, string>): Promise<string[]> => {
  const off = (): Record<string, unknown> => Object.fromEntries(Object.entries(i.componentProperties ?? {}).flatMap(([k, p]) => {
    const old = p.type === 'VARIANT' ? undefined : Object.entries(w.props).find(([o, x]) => bare(o) === bare(k) && x.type === p.type)?.[1];
    return old && old.value !== p.value ? [[k, old.value]] : [];
  }));
  // One the new set has no place for, such as a property a designer added to the old set, unless it is at its default.
  const defaults = (): Record<string, { defaultValue?: unknown }> => { try { return w.from.parent?.componentPropertyDefinitions ?? {}; } catch { return {}; } };
  const gone = (): string[] => Object.entries(w.props).filter(([o, x]) => x.type !== 'VARIANT' && x.value !== defaults()[o]?.defaultValue && !Object.entries(i.componentProperties ?? {}).some(([k, p]) => bare(k) === bare(o) && p.type === x.type)).map(([o]) => o);
  const sized = (): boolean => !w.resized || !(differs(Number(i.width), w.w) || differs(Number(i.height), w.h));
  try { const back = off(); if (Object.keys(back).length) i.setProperties!(back); } catch { /* read again below, and named */ }
  const lost = await putBack(i as never, w, moved);
  try { if (!sized()) i.resize?.(w.w, w.h); } catch { /* as above */ }
  return [...[...Object.keys(off()), ...gone()].map(bare), ...(sized() ? [] : ['size']), ...lost];
};

/** What is set on every instance of each `from`, by id. One with a value Prism3 can't write says so in `stuck`, and so does the one
 *  it is a copy of: a copy inside a placed component (`I<placed>;<its id>`) follows that one, so the two stay together. */
export const setOnPlaced = async (froms: readonly OldMember[], breathe?: () => Promise<void>): Promise<Map<string, Was>> => {
  const was = new Map<string, Was>();
  for (const from of froms) {
    for (const i of await placedOf(from)) was.set(String(i.id), { ...await holdOn(i as never, from), i, from, props: JSON.parse(JSON.stringify(i.componentProperties ?? {})), w: Number(i.width), h: Number(i.height),
      resized: differs(Number(i.width), Number(from.width)) || differs(Number(i.height), Number(from.height)) });
    await breathe?.();
  }
  for (const [at, w] of was) if (w.stuck.length) for (const [id, o] of was) if (at.endsWith(`;${id}`)) o.stuck.push(...w.stuck);
  return was;
};

/** Move every instance of each pair's `from` onto its `to`. `moved` counts them; `stayed` holds each left on its old variant with
 *  everything on it, the fields that kept it there, and whether Figma refused them (another run may move it); `misses` names each
 *  that could not move or lost something. */
export type Stayed = { i: PlacedNode; fields: string[]; refused: boolean };
export const moveInstances = async (pairs: readonly { from: OldMember; to: OldMember }[], breathe?: () => Promise<void>): Promise<{ moved: number; stayed: Stayed[]; misses: string[] }> => {
  const misses: string[] = [], stayed: Stayed[] = [];
  const ids = new Map(pairs.map(({ from, to }) => [String(from.id), String(to.id)] as const));
  const was = await setOnPlaced(pairs.map((p) => p.from), breathe);
  const kept = new Set<string>();
  for (const [id, w] of was) if (w.stuck.length) { kept.add(id); stayed.push({ i: w.i, fields: [...new Set(w.stuck)], refused: false }); }
  // The outer ones first: an instance nested in another follows its main by itself, unless a designer swapped it there.
  for (const inner of [false, true]) for (const { from, to } of pairs) for (const i of await placedOf(from)) {
    if (nested(i) !== inner || kept.has(String(i.id))) continue;
    try { i.swapComponent!(to); } catch (e) { misses.push(`${saidInstance(i)} -> NOT MOVED, REFUSED (${failureDetail(e)})`); }
  }
  // And the outer ones first again, since a nested one shows what is put back on its main.
  for (const inner of [false, true]) for (const { from, to } of pairs) {
    const there = new Set((await placedOf(to)).map((i) => String(i.id)));
    for (const [id, w] of was) {
      if (w.from !== from || nested(w.i) !== inner) continue;
      const on = there.has(id);
      // One that can't move and followed its main anyway goes back too.
      const lost = on && w.stuck.length ? w.stuck : await restore(w.i, w, on ? ids : undefined);
      if (!lost.length) continue;
      if (on) {
        try { w.i.swapComponent!(from); } catch { /* read below */ }
        const still = await restore(w.i, w);
        if (!still.length) { if (!kept.has(id)) stayed.push({ i: w.i, fields: [...new Set(lost)], refused: true }); continue; }
        misses.push(`${saidInstance(w.i)} -> override LOST: ${still.join(', ')}`);
      } else misses.push(`${saidInstance(w.i)} -> override LOST: ${lost.join(', ')}`);
    }
    await breathe?.();
  }
  let moved = 0;
  for (const { to } of pairs) moved += (await placedOf(to)).filter((i) => was.has(String(i.id))).length;
  return { moved, stayed, misses };
};
