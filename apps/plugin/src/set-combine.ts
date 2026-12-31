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
 *
 * TWO VARIANTS OF ONE SET THAT MERGE (#6851) move their instances here too, and there the old variant IS removed after (`update-apply.ts`), so one
 * instance that stays keeps its whole set waiting. What can't go is therefore looked for before anything moves: `cantMove` reads each
 * instance, and in the update also moves A COPY of it, taken away again, and compares. A copy inside another instance can't be
 * tried that way, so one with something Prism3 can't write stays. The width is put back whether or not a designer set it, since a merged size set nothing else,
 * unless the instance hugs or fills (`flows`). Pinned to both sides, or scaling, it follows only when what holds it is resized, so its size is a set one.
 */
import { instancesInFile } from './live-instances';
import { failureDetail } from './host-detail';
import { copiedFrom, holdOn, putBack, settled, SIZING, sizingOf, type Carry, type Find, type Sizing } from './carry-overrides';

type Prop = { type?: string; value?: unknown };
export type PlacedNode = {
  id?: unknown; name?: unknown; type?: unknown; parent?: unknown; width?: unknown; height?: unknown;
  componentProperties?: Record<string, Prop>;
  overrides?: readonly { overriddenFields?: readonly string[] }[];
  swapComponent?(c: unknown): void; resize?(w: number, h: number): void; setProperties?(p: Record<string, unknown>): void;
  clone?(): PlacedNode & { remove?(): void };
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
/** Whether auto layout sets this side of `i`: it hugs what is in it, or fills what holds it. */
const flows = (i: PlacedNode, side: 'Horizontal' | 'Vertical'): boolean => /^(HUG|FILL)$/.test(String((i as Record<string, unknown>)[`layoutSizing${side}`]));
type Was = Carry & { i: PlacedNode; from: OldMember; props: Record<string, Prop>; /** The sides to put back. */ size: { width?: number; height?: number }; /** How its sides sized. */ sizing: Sizing };
/** Put back on `i` what `w` says was set on it, and name what still differs. */
const restore = async (i: PlacedNode, w: Was, moved?: ReadonlyMap<string, string>): Promise<string[]> => {
  const off = (): Record<string, unknown> => Object.fromEntries(Object.entries(i.componentProperties ?? {}).flatMap(([k, p]) => {
    const old = p.type === 'VARIANT' ? undefined : Object.entries(w.props).find(([o, x]) => bare(o) === bare(k) && x.type === p.type)?.[1];
    return old && old.value !== p.value ? [[k, old.value]] : [];
  }));
  // One the new set has no place for, such as a property a designer added to the old set, unless it is at its default.
  const defaults = (): Record<string, { defaultValue?: unknown }> => { try { return w.from.parent?.componentPropertyDefinitions ?? {}; } catch { return {}; } };
  const gone = (): string[] => Object.entries(w.props).filter(([o, x]) => x.type !== 'VARIANT' && x.value !== defaults()[o]?.defaultValue && !Object.entries(i.componentProperties ?? {}).some(([k, p]) => bare(k) === bare(o) && p.type === x.type)).map(([o]) => o);
  const sized = (): boolean => !(['width', 'height'] as const).some((k) => w.size[k] !== undefined && differs(Number(i[k]), w.size[k]!));
  try { const back = off(); if (Object.keys(back).length) i.setProperties!(back); } catch { /* read again below, and named */ }
  let lost = await putBack(i as never, w, moved);
  const sizing = moved ? sizingOf(i as never) : w.sizing;
  // Resizing it moves what is pinned to its sides, so what was put back is looked at again (#6883).
  try { if (!sized()) { i.resize?.(w.size.width ?? Number(i.width), w.size.height ?? Number(i.height)); lost = [...await putBack(i as never, w, moved), ...lost.filter((f) => (SIZING as readonly string[]).includes(f))]; } } catch { /* as above */ }
  // Figma fixes the side that wasn't set as it takes the one that was.
  lost.push(...await settled(i as never, (['width', 'height'] as const).filter((k) => w.size[k] !== undefined), sizing));
  return [...[...Object.keys(off()), ...gone()].map(bare), ...(sized() ? [] : ['size']), ...lost];
};

/** What is set on every instance of each `from`, by id, what each is a copy of first. One with a value Prism3 can't write says so in
 *  `stuck`, and so do all it goes together with (`family`). `into`: the variant each merges into, where they are of one set. */
export const setOnPlaced = async (froms: readonly OldMember[], breathe?: () => Promise<void>, into?: ReadonlyMap<OldMember, OldMember>): Promise<Map<string, Was>> => {
  const all: { i: PlacedNode; from: OldMember }[] = [], was = new Map<string, Was>();
  for (const from of froms) all.push(...(await placedOf(from)).map((i) => ({ i, from })));
  all.sort((a, b) => depth(a.i) - depth(b.i));
  const here = new Map(all.map(({ i }) => [String(i.id), i] as const));
  const host = (globalThis as { figma?: { getNodeByIdAsync?: Find } }).figma;
  const find: Find = async (id) => here.get(id) ?? await host?.getNodeByIdAsync?.(id) ?? null;
  for (const [k, { i, from }] of all.entries()) {
    const width = Number(i.width), height = Number(i.height), w = differs(width, Number(from.width)), h = differs(height, Number(from.height));
    const hold = await holdOn(i as never, from, find, into?.get(from));
    // What a copy only shows from the one it is a copy of comes along with that one.
    const of = into && copiedFrom(i.id).map((id) => was.get(id)).find(Boolean);
    if (into && copiedFrom(i.id).length) hold.stuck.push(...hold.held.filter((x) => x.risk && !(of?.from === from && of.held.some((y) => y.at === x.at && y.field === x.field && y.said === x.said))).map((x) => x.field));
    const set = { ...(flows(i, 'Horizontal') ? {} : { width }), ...(flows(i, 'Vertical') ? {} : { height }) };
    was.set(String(i.id), { ...hold, i, from, sizing: sizingOf(i as never), props: JSON.parse(JSON.stringify(i.componentProperties ?? {})),
      size: !into ? (w || h ? set : {}) : { ...(Number.isFinite(width) && !flows(i, 'Horizontal') ? { width } : {}), ...(h && !flows(i, 'Vertical') ? { height } : {}) } });
    if (k % 20 === 19) await breathe?.();
  }
  const stuck = new Map<string, string[]>();
  for (const w of was.values()) if (w.stuck.length) stuck.set(family(w.i), [...new Set([...stuck.get(family(w.i)) ?? [], ...w.stuck])]);
  for (const w of was.values()) w.stuck = stuck.get(family(w.i)) ?? [];
  return was;
};

type Pair = { from: OldMember; to: OldMember };
const mapsOf = (pairs: readonly Pair[]) => ({ ids: new Map(pairs.map(({ from, to }) => [String(from.id), String(to.id)] as const)), toOf: new Map(pairs.map(({ from, to }) => [from, to] as const)) });
/** How an instance sits in what holds it, which a copy beside it doesn't share, and a swap doesn't touch. */
const SITS = new Set(['layoutPositioning', 'layoutAlign', 'layoutGrow', 'constraints']);
/** #6917: put a copy on the page of the one it was made of. Figma makes it on the page that is open, and a prototype link can't leave its page. */
const besidePage = (copy: PlacedNode, i: PlacedNode): void => {
  const pageOf = (n: PlacedNode): PlacedNode | undefined => { let p = n.parent as PlacedNode | null | undefined; while (p && p.type !== 'PAGE') p = p.parent as PlacedNode | null | undefined; return p ?? undefined; };
  try { const at = pageOf(i); if (at && String(pageOf(copy)?.id) !== String(at.id)) (at as { appendChild?(n: unknown): void }).appendChild?.(copy); } catch { /* it is tried where it is */ }
};
/** #6851: each instance that can't go with its variant into the one that stays, and all it goes together with. `attempt`: also move a copy of each
 *  that has something set on it, which writes to the file, so the check leaves it out. */
export const cantMove = async (pairs: readonly Pair[], attempt: boolean, breathe?: () => Promise<void>): Promise<PlacedNode[]> => {
  const { ids, toOf } = mapsOf(pairs), all = [...(await setOnPlaced(pairs.map((p) => p.from), breathe, toOf)).values()];
  const no = new Set(all.filter((w) => w.stuck.length).map((w) => family(w.i)));
  for (const w of attempt ? all : []) {
    if (!w.held.length || copiedFrom(w.i.id).length || no.has(family(w.i))) continue;
    let copy: ReturnType<NonNullable<PlacedNode['clone']>> | undefined;
    if (!w.i.clone && !w.held.some((h) => h.risk)) continue;
    try {
      copy = w.i.clone!();
      besidePage(copy, w.i);
      copy.swapComponent!(toOf.get(w.from)!);
      let lost = (await restore(copy, w, ids)).filter((f) => !SITS.has(f));
      // #6917: a link depends on where its layer sits (one that scrolls stays in its screen), so a copy may not hold it on the old variant either.
      // Then the copy says nothing about it. The instance itself is asked as it moves, and goes back whole if Figma refuses.
      if (lost.includes('reactions')) { copy.swapComponent!(w.from); if ((await restore(copy, w)).includes('reactions')) lost = lost.filter((f) => f !== 'reactions'); }
      if (lost.length) no.add(family(w.i));
    } catch { no.add(family(w.i)); } finally { copy?.remove?.(); }
    await breathe?.();
  }
  return all.filter((w) => no.has(family(w.i))).map((w) => w.i);
};

/** Move every instance of each pair's `from` onto its `to`. `moved` counts them; `stayed` holds each left on its old variant with
 *  everything on it, the fields that kept it there, and whether Figma refused them (another run may move it); `misses` names each
 *  that could not move or lost something. `merge`: they are variants of one set, so where one can't go, none is moved. */
export type Stayed = { i: PlacedNode; fields: string[]; refused: boolean };
export const moveInstances = async (pairs: readonly Pair[], breathe?: () => Promise<void>, merge = false): Promise<{ moved: number; stayed: Stayed[]; misses: string[] }> => {
  const misses: string[] = [], stayed: Stayed[] = [];
  const { ids, toOf } = mapsOf(pairs);
  const all = [...(await setOnPlaced(pairs.map((p) => p.from), breathe, merge ? toOf : undefined)).values()];
  if (merge && all.some((w) => w.stuck.length)) return { moved: 0, stayed: all.filter((w) => w.stuck.length).map((w) => ({ i: w.i, fields: w.stuck, refused: false })), misses };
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
