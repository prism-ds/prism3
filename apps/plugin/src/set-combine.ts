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
 * neither has lost anything, and the run goes on. A BUTTON AND ITS COPIES GO TOGETHER OR STAY TOGETHER: the one in a card's
 * component, and the one each placed card shows, so a copy never sits on one set while what it shows is on the other. Only a value that can't be put back there either is a loss, and is named as one.
 *
 * NOTHING IS REMOVED. The old set stays, for files that use the library.
 */
import { instancesInFile } from './live-instances';
import { failureDetail } from './host-detail';
import { copiedFrom, holdOn, putBack, type Carry, type Find } from './carry-overrides';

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
/** How many instances deep `i` sits: what it is a copy of is always less deep, and goes first. */
const depth = (i: PlacedNode): number => {
  let k = 0;
  for (let q = i.parent as PlacedNode | null | undefined; q; q = q.parent as PlacedNode | null | undefined) if (q.type === 'INSTANCE') k++;
  return Math.max(k, copiedFrom(i.id).length);
};
/** The one a button and all its copies come from. */
const family = (i: PlacedNode): string => copiedFrom(i.id).pop() ?? String(i.id);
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

/** What is set on every instance of each `from`, by id, what each is a copy of first. One with a value Prism3 can't write says so in
 *  `stuck`, and so do all it goes together with (`family`). */
export const setOnPlaced = async (froms: readonly OldMember[], breathe?: () => Promise<void>): Promise<Map<string, Was>> => {
  const all: { i: PlacedNode; from: OldMember }[] = [], was = new Map<string, Was>();
  for (const from of froms) all.push(...(await placedOf(from)).map((i) => ({ i, from })));
  all.sort((a, b) => depth(a.i) - depth(b.i));
  const here = new Map(all.map(({ i }) => [String(i.id), i] as const));
  const host = (globalThis as { figma?: { getNodeByIdAsync?: Find } }).figma;
  const find: Find = async (id) => here.get(id) ?? await host?.getNodeByIdAsync?.(id) ?? null;
  for (const [k, { i, from }] of all.entries()) {
    was.set(String(i.id), { ...await holdOn(i as never, from, find), i, from, props: JSON.parse(JSON.stringify(i.componentProperties ?? {})), w: Number(i.width), h: Number(i.height),
      resized: differs(Number(i.width), Number(from.width)) || differs(Number(i.height), Number(from.height)) });
    if (k % 20 === 19) await breathe?.();
  }
  const stuck = new Map<string, string[]>();
  for (const w of was.values()) if (w.stuck.length) stuck.set(family(w.i), [...new Set([...stuck.get(family(w.i)) ?? [], ...w.stuck])]);
  for (const w of was.values()) w.stuck = stuck.get(family(w.i)) ?? [];
  return was;
};

/** Move every instance of each pair's `from` onto its `to`. `moved` counts them; `stayed` holds each left on its old variant with
 *  everything on it, the fields that kept it there, and whether Figma refused them (another run may move it); `misses` names each
 *  that could not move or lost something. */
export type Stayed = { i: PlacedNode; fields: string[]; refused: boolean };
export const moveInstances = async (pairs: readonly { from: OldMember; to: OldMember }[], breathe?: () => Promise<void>): Promise<{ moved: number; stayed: Stayed[]; misses: string[] }> => {
  const misses: string[] = [], stayed: Stayed[] = [];
  const ids = new Map(pairs.map(({ from, to }) => [String(from.id), String(to.id)] as const)), toOf = new Map(pairs.map(({ from, to }) => [from, to] as const));
  const all = [...(await setOnPlaced(pairs.map((p) => p.from), breathe)).values()];
  /** Whether `w` is on `m` now. A copy follows the one it is a copy of by itself, so Figma is asked again at each depth, and of
   *  a component something was just swapped off or onto. */
  const seen = new Map<OldMember, Set<string>>();
  let deep = -1;
  const on = async (w: Was, m: OldMember): Promise<boolean> => {
    if (depth(w.i) !== deep) { seen.clear(); deep = depth(w.i); }
    if (!seen.has(m)) seen.set(m, new Set((await placedOf(m)).map((i) => String(i.id))));
    return seen.get(m)!.has(String(w.i.id));
  };
  /** The families that go back, and the fields that send them. */
  const back = new Map<string, string[]>(), refused = new Set<string>();
  for (const w of all) {
    if (w.stuck.length || back.has(family(w.i)) || !await on(w, w.from)) continue;
    try { w.i.swapComponent!(toOf.get(w.from)!); } catch (e) { refused.add(String(w.i.id)); back.set(family(w.i), []); misses.push(`${saidInstance(w.i)} -> NOT MOVED, REFUSED (${failureDetail(e)})`); }
  }
  await breathe?.();
  for (const w of all) {
    if (w.stuck.length || back.has(family(w.i))) continue;
    const lost = await restore(w.i, w, ids);
    if (lost.length) back.set(family(w.i), [...new Set(lost)]);
  }
  await breathe?.();
  seen.clear();
  // What stays is whole: put on its old variant where it isn't, then read, and written where anything differs.
  for (const w of all) {
    const why = w.stuck.length ? w.stuck : back.get(family(w.i));
    if (!why) continue;
    if (!await on(w, w.from)) { try { w.i.swapComponent!(w.from); } catch { /* read next, and named */ } seen.delete(w.from); }
    const still = [...await restore(w.i, w), ...(await on(w, w.from) ? [] : ['component'])];
    if (still.length) misses.push(`${saidInstance(w.i)} -> override LOST: ${still.join(', ')}`);
    else if (!refused.has(String(w.i.id))) stayed.push({ i: w.i, fields: why, refused: !w.stuck.length });
  }
  let moved = 0;
  seen.clear();
  for (const w of all) if (await on(w, toOf.get(w.from)!)) moved++;
  return { moved, stayed, misses };
};
