/**
 * PLACED INSTANCES KEEP A SWITCH WHOSE DEFAULT MOVED (#5577).
 *
 * Figma shows an instance's own value for a property, and the set's default where it has none. So moving a switch's
 * default moves every placed instance nobody touched: with Search field's `label` off by default, each placed field would
 * lose its visible label on the next update. Where the ledger has a `keep` entry for the property, the update reads the
 * instances showing the kept value BEFORE the default is edited, and writes that value onto each one AFTER, when it
 * differs from the new default and so is an override whatever the host does with a value equal to it.
 *
 * It reaches the instances in this file only. A file using the published library takes the new default when it accepts
 * the library's update, and no plugin run here can write to it.
 *
 * NO PAUSE FROM THE DEFAULT'S EDIT TO THE LAST WRITE (#5846 review). `keepShown` is synchronous and takes no yield: once the
 * default has moved, the next run can't tell which instances showed the old value, so a run stopped or closed between two
 * writes would lose the rest for good. The pauses are all in `showing`, before anything is changed. So a stop finds
 * either the old default with nothing written, or the new one with every value kept.
 *
 * An instance inside another instance follows its own main component's copy, which is written first; it is written
 * itself only if it still reads the new default after that, so no needless override is left on a sublayer.
 */
import { failureDetail } from './host-detail';
import { inkOf } from './member-baseline';

export type KeepNode = {
  id?: unknown; name?: unknown; type?: unknown; parent?: unknown; removed?: unknown; children?: readonly KeepNode[];
  componentProperties?: Record<string, { type?: string; value?: unknown }>;
  getMainComponentAsync?(): Promise<unknown>; findAll?(f: (n: KeepNode) => boolean): unknown[]; fills?: unknown; fontName?: unknown;
  getInstancesAsync?(): Promise<readonly KeepNode[]>;
  setProperties?(p: Record<string, string | boolean>): void;
};
export type KeptDefault = { property: string; value: boolean; instances: number };

const valueOf = (i: KeepNode, key: string): unknown => { try { return i.componentProperties?.[key]?.value; } catch { return undefined; } };
/** A placed instance's name as a miss gives it, or nothing where even that can't be read. */
const named = (i: KeepNode): string => { try { return ` "${String(i.name ?? '')}"`; } catch { return ''; } };
/** A placed instance that could not be kept as it was, by name where it has one. */
export const notKept = (set: string, who: string, property: string, value: boolean, why: string): string =>
  `${set} instance${who}: ${property} could not be kept ${value ? 'on' : 'off'}${why ? ` (${why})` : ''}`;
const inInstance = (i: KeepNode): boolean => {
  let p = i.parent as KeepNode | null | undefined;
  while (p) { if (p.type === 'INSTANCE') return true; p = p.parent as KeepNode | null | undefined; }
  return false;
};

/** The instances of `members` in this file that show `value` for the property `key`, read before its default moves. */
export const showing = async (members: readonly KeepNode[], key: string, value: boolean, breathe?: () => Promise<void>): Promise<KeepNode[]> => {
  const out = new Set<KeepNode>();
  let k = 0;
  for (const m of members) {
    if (breathe && ++k % 24 === 0) await breathe();
    for (const i of (await m.getInstancesAsync?.()) ?? []) if (valueOf(i, key) === value) out.add(i);
  }
  // One somebody switched during a pause keeps what they chose. One that can't be read is `keepShown`'s to name.
  return [...out].filter((i) => { const v = valueOf(i, key); return v === undefined || v === value; });
};

/** The variant a layer is in. */
const variantOf = (layer: KeepNode): KeepNode | null | undefined => {
  let main = layer.parent as KeepNode | null | undefined;
  while (main && main.type !== 'COMPONENT') main = main.parent as KeepNode | null | undefined;
  return main;
};
/** The layer that stands for `layer` in the placed copy `i`, as Figma names it: `I<copy>;<layer>`, or `I<copy>;<instance>;<layer>`
 *  for one inside an instance the variant nests (#2781). */
const standIn = (i: KeepNode, layer: KeepNode): KeepNode | undefined => {
  const id = `I${String(i.id).replace(/^I/, '')};${String(layer.id).replace(/^I/, '')}`;
  const find = (n: KeepNode): KeepNode | undefined => {
    for (const c of n.children ?? []) {
      if (String(c.id) === id) return c;
      const f = c.type === 'INSTANCE' && !id.startsWith(`${String(c.id)};`) ? undefined : find(c);
      if (f) return f;
    }
    return undefined;
  };
  return find(i);
};
/** Where `layer` sits under `top`, by position, and what stands at that place in `i`, where it is an instance of that name (#6900). Read
 *  by place because Figma gives a copy's slot rows of its own, with new ids, once one is written. */
const placeIn = (top: KeepNode | null | undefined, layer: KeepNode): number[] | null => {
  const at: number[] = [];
  for (let n = layer; n !== top; n = n.parent as KeepNode) { const k = (n.parent as KeepNode | null)?.children?.findIndex((c) => c === n || String(c.id) === String(n.id)) ?? -1; if (k < 0) return null; at.unshift(k); }
  return at;
};
const atPlace = (i: KeepNode, at: number[] | null, name: unknown): KeepNode | undefined => {
  try {
    let n: KeepNode | undefined = at ? i : undefined;
    for (const k of at ?? []) n = n?.children?.[k];
    return n?.type === 'INSTANCE' && n.name === name ? n : undefined;
  } catch { return undefined; }
};
/** `showingNested`'s answer: each layer with the copy it is in, the layer's place in a copy, and the copies whose slot has rows of its
 *  own that show the value. Those follow nothing, so nothing is written on them, and they are counted. */
export type Shown = { list: Map<KeepNode, KeepNode>; again: (placed: KeepNode) => KeepNode | undefined; own: KeepNode[] };
/** How many copies deep a layer is: the nearest the page's own layers first, so one that follows it is read after it. */
const depth = (n: KeepNode): number => String(n.id).split(';').length;

/**
 * A NESTED PART'S SWITCH, THE SAME WAY (#4421). A set turning a part of a component it nests on or off (Steps' last line)
 * moves every placed copy that never set that switch itself. So the update keeps what each copy shows, as above: `layer` is
 * the nested instance in the set's own variant, and these are the layers that stand for it in the placed copies, which
 * Figma names `I<copy>;<layer>`, where they still show `value`. A copy whose layer has another id (a slot somebody
 * refilled) doesn't follow the set, so it needs nothing. `drawn` leaves out what Prism3 draws itself (its panels), which
 * should show the component as it is now. The copy nearest the page's own layers comes first, so one that follows it is
 * read after it (`keepShown`). Each layer comes with the placed copy it is in, the one a person can find by name.
 */
export const showingNested = async (layer: KeepNode, key: string, value: boolean, drawn: (n: KeepNode) => boolean, unread: (who: string, why: string) => void): Promise<Shown> => {
  const main = variantOf(layer), own: KeepNode[] = [];
  const isDrawn = (n: KeepNode): boolean => {
    for (let p = n.parent as KeepNode | null | undefined; p; p = p.parent as KeepNode | null | undefined) if (drawn(p)) return true;
    return false;
  };
  // Read once the wait is over, with none after it, so what somebody switches meanwhile stays theirs. One deleted
  // meanwhile has nothing to keep; any other that can't be read can't be kept, so it is named.
  const copies = (await main?.getInstancesAsync?.()) ?? [], place = placeIn(main, layer), again = (i: KeepNode): KeepNode | undefined => atPlace(i, place, layer.name);
  const list = new Map(copies.flatMap((i): [KeepNode, KeepNode][] => {
    try {
      if (isDrawn(i)) return [];
      const at = standIn(i, layer);
      if (!at) { const row = again(i); if (row && valueOf(row, key) === value) own.push(i); }
      // Read here and not through `valueOf`, whose `undefined` would pass a switch that can't be read off as one not shown.
      return at && at.componentProperties?.[key]?.value === value ? [[at, i]] : [];
    } catch (e) {
      let gone = false;
      try { gone = i.removed === true; } catch { /* not known to be deleted */ }
      if (!gone) unread(named(i), failureDetail(e));
      return [];
    }
  }).sort(([a], [b]) => depth(a) - depth(b)));
  return { list, again, own };
};

/**
 * Write `value` back onto each, right after the default moved, in the same turn: never `async`, never a yield. A write the
 * host refuses or drops is a miss, by name.
 *
 * A field can be deleted during one of `showing`'s pauses, and reading a removed node throws. So one the host reports as
 * `removed` is skipped, and a read that throws anyway is that field's own miss: either way the rest are still written.
 *
 * `nested` gives the instance a miss names, where the one written is a layer inside it (`showingNested`). WRITING ONE COPY CAN GIVE THE NEXT NEW
 * LAYERS (#6900): where somebody's component holds a copy, one placed from it is redrawn, and the layer read before is gone, though its line is
 * still on. So a layer that doesn't answer is looked for again at its place before it is called lost.
 */
export const keepShown = (set: string, property: string, key: string, value: boolean, list: readonly KeepNode[], of?: Shown): { kept: KeptDefault; misses: string[] } => {
  const misses: string[] = [], placed = (i: KeepNode): KeepNode => of?.list.get(i) ?? i;
  const miss = (who: string, why: string): void => { misses.push(notKept(set, who, property, value, why)); };
  const live: { i: KeepNode; nested: boolean }[] = [];
  for (const i of list) {
    try { if (i.removed !== true) live.push({ i, nested: inInstance(i) }); else if (of && placed(i).removed !== true) live.push({ i, nested: true }); } catch (e) { miss(named(placed(i)), failureDetail(e)); }
  }
  let instances = 0;
  for (const pass of [false, true]) {
    for (const { i, nested } of live) {
      if (nested !== pass) continue;
      let why = '';
      try { if (!nested || valueOf(i, key) !== value) i.setProperties?.({ [key]: value }); } catch (e) { why = failureDetail(e); }
      const row = valueOf(i, key) === value ? i : of?.again(placed(i));
      if (row && row !== i && valueOf(row, key) !== value) try { row.setProperties?.({ [key]: value }); } catch (e) { why = failureDetail(e); }
      if (valueOf(row ?? i, key) === value) instances++;
      else miss(named(placed(i)), why);
    }
  }
  for (const i of of?.own ?? []) { const row = of!.again(i); if (row && valueOf(row, key) === value) instances++; }
  return { kept: { property, value, instances }, misses };
};

/** What the update kept, as a line of the run's result. DRAFT wording for the owner (#5577). */
export const keptDefaultLine = (set: string, k: KeptDefault): string =>
  `${set}: ${k.instances} placed ${k.instances === 1 ? 'instance keeps' : 'instances keep'} "${k.property}" ${k.value ? 'on' : 'off'}. New ones start with it ${k.value ? 'off' : 'on'}.`;

// ---- what a person set inside a nested component, across a swap to another set (#3038) -----------------------------

type Prop = { name: string; type?: string; value: string | boolean };
type Held = { placed: KeepNode; layer: KeepNode; props: Prop[]; ink?: unknown };
export type HeldInside = { set: string; part: string; copies: Held[]; misses: string[] };
const bare = (k: string): string => k.split('#')[0]!;
const textIn = (n: unknown): KeepNode | undefined => { const t = (n as KeepNode | null)?.findAll?.((x) => x.type === 'TEXT') as KeepNode[] | undefined; return t?.length === 1 ? t[0] : undefined; };
const setOf = (n: unknown): unknown => { const p = (n as KeepNode | null)?.parent as KeepNode | null | undefined; return p?.type === 'COMPONENT_SET' ? p.name : undefined; };
/** What a miss calls a property: the words and the color as a person knows them, and any other by its name in the panel. */
const said = (p: Prop): string => (p.type === 'TEXT' ? `"${String(p.value)}"` : `${p.name} ${p.value === true ? 'on' : p.value === false ? 'off' : p.type === 'INSTANCE_SWAP' ? 'swapped' : String(p.value)}`);
const lost = (h: { set: string; part: string }, i: KeepNode, what: string, why = ''): string => `${h.set} instance${named(i)}: ${h.part} ${what} could not be kept${why ? ` (${why})` : ''}`;

/**
 * WHAT WAS SET ON A NESTED INSTANCE IN EACH PLACED COPY, read before the set's own is swapped to another component set (#3038:
 * Banner's action moves from Button.Neutral to Button). The two sets' properties have different ids, so Figma may drop a
 * typed label, a switch or a color set on the copy's. A copy holds a property where it differs from the set's own, and an ink
 * where its label differs from the label of the component it is an instance of. `null` for a swap inside one set, where the
 * properties are the same ones. With no `to` the component stays and the set writes a text on it (#2781), which a placed copy's
 * own should outlast; nobody has measured that either, so it is read and put back the same way.
 *
 * Every wait comes first, the fonts the words need included. The values are read after the last of them, so what somebody types
 * meanwhile is what is kept, and `putBack` writes with no wait after the swap: a run stopped anywhere finds each copy as it was.
 */
export const heldInside = async (set: string, layer: KeepNode, to: KeepNode | null, loadFace: (f: { family: string; style: string }) => Promise<void>): Promise<HeldInside | null> => {
  if (to && setOf(await layer.getMainComponentAsync?.()) === setOf(to)) return null;
  const out: HeldInside = { set, part: String(layer.name), copies: [], misses: [] };
  const mains = new Map<KeepNode, { placed: KeepNode; label?: KeepNode }>();
  const faces = async (n: unknown): Promise<void> => {
    const f = textIn(n)?.fontName as { family?: string; style?: string } | undefined;
    if (f?.family && f.style) try { await loadFace({ family: f.family, style: f.style }); } catch { /* the write names its refusal */ }
  };
  if (to) await faces(to);
  const unread = (i: KeepNode, e: unknown): void => { try { if (i.removed === true) return; } catch { /* not known to be deleted */ } out.misses.push(lost(out, i, 'changes', failureDetail(e))); };
  for (const i of (await variantOf(layer)?.getInstancesAsync?.()) ?? []) {
    try {
      const at = standIn(i, layer);
      if (!at) continue;
      mains.set(at, { placed: i, label: textIn(await at.getMainComponentAsync?.()) });
      await faces(at);
    } catch (e) { unread(i, e); }
  }
  const ours = new Map(Object.entries(layer.componentProperties ?? {}).map(([k, p]) => [bare(k), p.value]));
  for (const [at, { placed, label }] of mains) {
    try {
      const props = Object.entries(at.componentProperties ?? {}).filter(([k, p]) => p.value !== ours.get(bare(k))).map(([k, p]): Prop => ({ name: bare(k), type: p.type, value: p.value as string | boolean }));
      const ink = textIn(at)?.fills;
      const inked = label !== undefined && ink !== undefined && inkOf(ink) !== inkOf(label.fills);
      if (props.length || inked) out.copies.push({ placed, layer, props, ...(inked ? { ink } : {}) });
    } catch (e) { unread(placed, e); }
  }
  out.copies.sort((a, b) => depth(a.placed) - depth(b.placed));
  return out;
};

/** Put back what the swap dropped, right after it and in the same turn: never `async`. A value the copy still shows is left
 *  alone, and one Figma refuses, drops or has no place for is returned as a miss that names the copy and the value. */
export const putBack = (h: HeldInside): string[] => {
  const misses = [...h.misses];
  for (const c of h.copies) {
    let at: KeepNode | undefined;
    try { if (c.placed.removed === true) continue; at = standIn(c.placed, c.layer); } catch { /* named below */ }
    // A variant first: it can change which label the rest land on.
    for (const p of [...c.props].sort((a, b) => Number(b.type === 'VARIANT') - Number(a.type === 'VARIANT'))) {
      let why = '';
      const now = (): [string, { type?: string; value?: unknown }] | undefined => Object.entries(at?.componentProperties ?? {}).find(([k, x]) => bare(k) === p.name && x.type === p.type);
      try {
        const is = now();
        if (is && is[1].value !== p.value) at!.setProperties?.({ [is[0]]: p.value });
        if (now()?.[1].value === p.value) continue;
      } catch (e) { why = failureDetail(e); }
      misses.push(lost(h, c.placed, said(p), why));
    }
    if (c.ink === undefined) continue;
    let why = '';
    try {
      const label = at && textIn(at);
      if (label && inkOf(label.fills) !== inkOf(c.ink)) label.fills = c.ink;
      if (at && inkOf(textIn(at)?.fills) === inkOf(c.ink)) continue;
    } catch (e) { why = failureDetail(e); }
    misses.push(lost(h, c.placed, 'text color', why));
  }
  return misses;
};
