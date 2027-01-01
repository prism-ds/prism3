/**
 * WHAT A PERSON CHANGED WHILE AN UPDATE OR A BUILD RAN (#5890, #6139).
 *
 * An update reads the file once, then writes for minutes, handing the thread back as it goes. Whatever a person did to a
 * variant after that read was overwritten, and a layer they added was deleted. This holds how each variant read when Prism3
 * last had it, and says what differs now. It is asked at three moments, with nothing awaited between the look and what
 * Prism3 does next:
 *
 *   · BEFORE A VARIANT'S FIRST WRITE (`begin`). It differs: the build leaves it, whole.
 *   · INSIDE ITS WRITE, after every wait on Figma (`theirs`, `mayDrop`, `deleted`). The layer that differs keeps what it has,
 *     a layer Prism3 never read isn't removed, and one somebody deleted isn't made again. The variant is left unfinished, so
 *     the next run finishes it around the edit.
 *   · BEFORE ITS RECORD AND STAMP (`since`). Prism3 has written all of it, so it is finished, and the edit is recorded as one.
 *
 * AN UNDO takes back Prism3's writes and its mark together. So a variant that no longer carries the build's own mark is left
 * for the next run, never stamped over what the undo put back.
 *
 * WHAT IS COMPARED is what the as-built record compares (`layerSig`), and the rotation, the blend mode and the place of a
 * layer out of the flow, which a build writes too. What Figma derives (a size, a place in auto layout, a layer that
 * follows the middle or the far edge it is pinned to) moves with no edit and is left out. An instance's main can't be read without waiting, so a swap is told by the ids of the layers inside it.
 *
 * A BUILD (#6139) has one too, for the variants it makes: each is held as it is finished and asked about before its record.
 *
 * COST: each layer is kept as a few short hashes. A variant's own snapshots give the look before the build and the one before
 * the record; the build adds one read of a variant before its first write, one after its last, and one of a layer beside
 * each wait.
 */
import { layerPart } from '@prism3/engine/components';
import { NS } from './persist-figma';
import { OF_STYLE } from './layer-settings';
import { REACTIONS_PATH } from './reactions';
import { marksOn } from './by-hand';
import { UPDATING_KEY, baselineDiff, baselineOf, hashOf, instSignature, layerSig, linkSig, liveLayer, liveSnap, filledModes, mainSignature, nodesByPath, ownProps, placeSaid, placeUnlaid, propId, sameSpot, placeDiffers, unlikeMoved, type Art, type Baseline, type Spot, type Edits, type SnapNode, type Unlike } from './member-baseline';

/** One layer as it read. `own` is what it is, `type` what a text or effect style sets, `place` what its parent writes on it,
 *  `links` its component properties, `driven` what one can drive (shown or hidden, a nested instance's values), `moves` a
 *  variant's prototype links, `words` and `shown` what a property's link would set, `art` the drawing of the vectors it holds,
 *  `spot` where it is, out of the flow, `turns` whether a property shows it now, and its place without what Figma works out. */
type Layer = { name: string; art?: Art; spot?: Spot; turns?: { shown: boolean; place: string }; path: string; live: unknown; words: unknown; shown: boolean; under: string; kids: string; own: string; type: string; place: string; links: string; driven: string; moves: string };
export type Look = Map<string, Layer>;
type Live = { id?: unknown; removed?: unknown; parent?: unknown; children?: readonly unknown[]; type?: unknown; getSharedPluginData?(ns: string, k: string): string };

const idOf = (n: unknown): string => String((n as Live | null | undefined)?.id ?? '');
const kidsOf = (n: unknown): readonly unknown[] => (n as Live).children ?? [];
const nameOf = (n: unknown): string => String((n as { name?: unknown }).name ?? '');
const linksOf = (n: unknown): string => hashOf(linkSig((n as { componentPropertyReferences?: Record<string, string> | null }).componentPropertyReferences));
const partOf = (n: unknown): string => layerPart(n as { name?: string });
const layerOf = (n: SnapNode, path: string, under: string): Layer => {
  const s = layerSig(n), at = n.at!;
  const turns = (n.componentPropertyReferences as Record<string, string> | null | undefined)?.visible ? { turns: { shown: n.visible !== false, place: hashOf(placeUnlaid(s.place)) } } : {};
  return { name: partOf(at.live), ...turns, ...(at.art ? { art: at.art } : {}), ...(at.spot ? { spot: at.spot } : {}), path, live: at.live, words: n.characters, shown: n.visible !== false, under, kids: at.kids.join(), own: hashOf(s.own), type: hashOf(s.type), place: hashOf(placeSaid(n, s.place)), links: hashOf(s.links), driven: hashOf(s.driven), moves: at.moves ?? '' };
};
/** The look a snapshot taken for one holds, with no further read of the host. */
export const lookOf = (snap: SnapNode): Look => {
  const out: Look = new Map();
  const under = new Map<SnapNode, string>([[snap, '']]);
  for (const [path, n] of nodesByPath(snap)) {
    for (const c of n.children ?? []) under.set(c, n.at!.id);
    out.set(n.at!.id, layerOf(n, path, under.get(n)!));
  }
  return out;
};
/** The same, read now, with nothing awaited. */
export const lookAt = (node: unknown, isVariant = true): Look => lookOf(liveSnap(node, isVariant));
export const isGone = (n: unknown): boolean => { try { return 'removed' in (n as Live) && (n as Live).removed === true; } catch { return true; } };

/** A variant as the run's own check read it: the hashes its record would hold, and each instance's main and own values. `theirs`:
 *  those of `rest` its main has too. `sized`: the sides it has a size of its own on. */
export type AsRead = { name: string; base: Baseline; nests: Map<string, { main: string; rest: Record<string, string>; theirs: Set<string>; sized: Set<string>; props: Record<string, { value: string; set: boolean }>; unlike: unknown }> };
/** What every instance says of itself, whatever is set on it. */
const ALWAYS = new Set(['type', 'kids', 'refs', 'isExposedInstance']);
/** THE SIDES A LISTED SIZE IS THE INSTANCE'S OWN ON (review of #6869). Resizing by hand takes the binding off, so there is no value left to
 *  compare. It is its own where its main still binds that side, or where neither does and it is held at another size than its main's. */
const ownSizes = (n: SnapNode, rest: Record<string, unknown>, of: Record<string, unknown>): Set<string> => new Set((['width', 'height'] as const).filter((k) => {
  if (!(n.overridden as string[] | undefined)?.includes(k) || k in rest) return false;
  if (k in of) return true;
  let main: unknown;
  try { main = (n.main as Record<string, unknown> | null | undefined)?.[k]; } catch { return false; }
  return n[k === 'width' ? 'layoutSizingHorizontal' : 'layoutSizingVertical'] === 'FIXED' && Math.abs(Number(n[k]) - Number(main)) > 0.5;
}));
export const asRead = (name: string, snap: SnapNode): AsRead => {
  const nests: AsRead['nests'] = new Map();
  for (const [p, n] of nodesByPath(snap)) {
    if (n.type !== 'INSTANCE') continue;
    const m = n.mainComponent as { name?: string; parent?: { name?: string; type?: string } | null } | undefined;
    // Where the host lists no overrides, a value the main hands down can't be told from one set here, so none is compared.
    const { main: _m, props: own, ...rest } = JSON.parse(instSignature(n) ?? '{}') as { main?: unknown; props?: [string, unknown, unknown][] };
    const set = new Set([...(own ?? []), ...(Array.isArray(n.overridden) ? ownProps(n) : [])].map(([k]) => k)), props: Record<string, { value: string; set: boolean }> = {};
    for (const [k, v] of Object.entries((n.componentProperties ?? {}) as Record<string, { value?: unknown }>)) { const id = propId(k); props[id] = { value: JSON.stringify(v?.value), set: set.has(id) }; }
    for (const k of filledModes(n)) delete (rest as Record<string, unknown>)[k];   // #6864: it says nothing
    const said = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, JSON.stringify(v)])), of = Object.keys(said).some((k) => !ALWAYS.has(k)) || (n.overridden as string[] | undefined)?.some((k) => k === 'width' || k === 'height') ? mainSignature(n) : {};
    const theirs = new Set(Object.keys(said).filter((k) => said[k] === JSON.stringify(of[k])));
    nests.set(p, { main: m?.parent?.type === 'COMPONENT_SET' ? `${m.parent.name}/${m.name}` : m?.name ?? '', rest: said, theirs, sized: ownSizes(n, rest, of), props, unlike: n.unlike });
  }
  return { name, base: baselineOf(snap), nests };
};
/** What a person changed on a variant between the run's check and its set's turn, or null. The run has written other sets
 *  meanwhile, so an instance is compared on what was set on it and on which component it is of, `renamed` saying what this
 *  run calls each component it renamed.
 *
 *  A VALUE THE INSTANCE ONLY TAKES FROM ITS MAIN IS NOBODY'S EDIT (#6864). Figma lists a width or a height as set on an instance
 *  that still follows its main's (a nested focus ring, #3477), so an update of the nested set moved it here. One the main has too, at
 *  the check and now, is passed over. One that was the instance's own, or is now, counts. */
export const changedSince = (was: AsRead, snap: SnapNode, renamed: ReadonlyMap<string, string>): Edits | null => {
  const now = asRead(was.name, snap), d = baselineDiff(was.base, now.base);
  const changed = d.changed.filter((p) => {
    const a = was.nests.get(p), b = now.nests.get(p);
    if (!a || !b || (renamed.get(a.main) ?? a.main) !== b.main || placeDiffers(was.base, now.base, p)) return true;
    const follows = (x: typeof a, k: string): boolean => (k in x.rest ? x.theirs.has(k) : !x.sized.has(k));
    if (Object.keys({ ...a.rest, ...b.rest }).some((k) => a.rest[k] !== b.rest[k] && !(follows(a, k) && follows(b, k)))) return true;
    if (unlikeMoved(a.unlike, b.unlike)) return true;   // #6900
    // A property on one side only is one this run added to the nested set or took off it.
    return Object.keys(a.props).some((k) => { const x = a.props[k], y = b.props[k]; return !!y && (x.set || y.set) && x.value !== y.value; });
  });
  const e = { changed: new Set(changed), added: new Set(d.added), removed: new Set(d.removed) };
  return any(e) ? e : null;
};

const none = (): Edits => ({ changed: new Set(), added: new Set(), removed: new Set() });
export const any = (e: Edits): boolean => e.changed.size + e.added.size + e.removed.size > 0;
const join = (to: Edits, e: Edits): Edits => { for (const k of ['changed', 'added', 'removed'] as const) for (const p of e[k]) to[k].add(p); return to; };
/** THE SAME DRAWING. Figma redraws a glyph's vectors to scale when the frame that holds them changes size, which Prism3's own
 *  writes do, so each point is compared as a share of that frame. */
const drawing = (a: Art): (string | number)[] => {
  let i = 0;
  return (a.paths.match(/[A-Za-z]+|-?\d*\.?\d+(?:e[-+]?\d+)?/g) ?? []).map((t) => (/[A-Za-z]$/.test(t) ? (i = 0, t) : Number(t) / ((i++ % 2 ? a.h : a.w) || 1)));
};
const sameArt = (a?: Art, b?: Art): boolean => {
  if (a?.paths === b?.paths) return true;
  if (!a || !b || (a.w === b.w && a.h === b.h)) return false;
  const x = drawing(a), y = drawing(b);
  return x.length === y.length && x.every((v, i) => (typeof v === 'number' && typeof y[i] === 'number' ? Math.abs(v - (y[i] as number)) < 0.001 : v === y[i]));
};
/** Is the layer itself, whatever its parent writes on it, as it was? */
const same = (a: Layer, b: Layer): boolean => a.own === b.own && sameArt(a.art, b.art);
/** THE SAME PLACE (`sameSpot`). Compared only across a wait. Prism3's writes between two waits can move a layer by several roundings,
 *  and nobody can have touched it then: `still` reads it after them. */
const samePlace = (a: Layer, b: Layer): boolean => a.place === b.place && a.spot?.length === b.spot?.length && (!a.spot || sameSpot(a.spot, b.spot!));
const renamed = (a: Layer, b: Layer): boolean => a.path !== '.' && a.name !== b.name;
/** A layer somebody renamed reads as the as-built record reads one: gone under its old name, and added, with all it holds,
 *  under the new. `true` where `id` is one, or is inside one. */
const retitled = (was: Look, now: Look, e: Edits): ((id: string, a: Layer, b: Layer) => boolean) => (id, a, b) => {
  for (let x: Layer | undefined = a, k = id; x; k = x.under, x = was.get(k)) {
    const y = now.get(k);
    if (y && renamed(x, y)) { e.removed.add(a.path); e.added.add(b.path); return true; }
  }
  return false;
};
const differ = (a: Layer, b: Layer): boolean => !same(a, b) || a.type !== b.type || !samePlace(a, b) || a.links !== b.links || a.driven !== b.driven || a.kids !== b.kids;
/** FIGMA GIVES A LAYER A NEW ID when it settles a set (#1473, #1516), and nobody did that. So a layer whose id is gone is
 *  looked for at its own path, among the layers with an id not seen before. */
const settled = (was: Look, now: Look): ((id: string, a: Layer) => string) => {
  let news: Map<string, string> | null = null;
  return (id, a) => {
    if (now.has(id)) return id;
    news ??= new Map([...now].filter(([k]) => !was.has(k)).map(([k, l]) => [l.path, k] as const));
    return news.get(a.path) ?? id;
  };
};
/** `look` under the ids its layers have now, with what each read as left alone (#6139). */
const resettle = (look: Look, node: unknown): void => {
  const now = lookAt(node), at = settled(look, now), to = new Map([...look].map(([id, l]) => [id, at(id, l)] as const));
  const next = [...look].map(([id, l]) => [to.get(id)!, { ...l, live: now.get(to.get(id)!)?.live ?? l.live, under: to.get(l.under) ?? l.under }] as const);
  look.clear();
  for (const [id, l] of next) look.set(id, l);
};
const between = (was: Look, now: Look): Edits => {
  const e = none(), at = settled(was, now), met = new Set<string>(), title = retitled(was, now, e);
  for (const [was0, a] of was) {
    const id = at(was0, a), b = now.get(id);
    met.add(id);
    if (!b) e.removed.add(a.path);
    else { if (!title(id, a, b) && differ(a, b)) e.changed.add(b.path); if (a.moves !== b.moves) e.changed.add(REACTIONS_PATH); }
  }
  for (const [id, b] of now) if (!met.has(id)) e.added.add(b.path);
  return e;
};

/** PRISM3'S OWN STYLE WRITE (#6260), which the wait just taken was for: the style it gives `node`, `''` to take one off, and how the
 *  layer's type and effects stood right before. */
export type StyleWrite = { node: unknown; text: string } | { node: unknown; effect: string };
const HELD = { text: ['fontSize', 'lineHeight', 'fontName', 'letterSpacing', ...OF_STYLE], effect: ['effects'] } as const;
type Styles = Record<keyof typeof HELD, { id: unknown; value: string }>;
const stylesOf = (n: unknown): Styles => {
  const x = n as Record<string, unknown>, one = (k: keyof typeof HELD, id: string) => ({ id: x[id], value: hashOf(HELD[k].map((f) => x[f])) });
  return { text: one('text', 'textStyleId'), effect: one('effect', 'effectStyleId') };
};
/** Does the layer hold what that write leaves, and nothing else? A size, a font or an effect set by hand takes its style off, so a
 *  layer that holds the style has none; taking one off leaves its values. What the write wasn't for, or was refused, stands as it did. */
const asStyled = (w: StyleWrite & { was: Styles }): boolean => {
  const now = stylesOf(w.node), to = 'text' in w ? { k: 'text', id: w.text } as const : { k: 'effect', id: w.effect } as const;
  return (['text', 'effect'] as const).every((k) => (k === to.k && to.id && now[k].id === to.id) || (now[k].value === w.was[k].value && (now[k].id === w.was[k].id || (k === to.k && now[k].id === to.id))));
};

/** #6953: THE LAYERS PRISM3 HAS JUST SWITCHED TO ANOTHER COMPONENT, by id. Moving the default of a swap property switches it in every variant at
 *  once, and all a layer shows is then the new one's. `swapped` is each property moved and the component it now names. `false` for one that is
 *  somebody's: it names another component, or holds a look of its own it didn't have before, or can't be read against its component. */
export const switchedIn = (was: SnapNode, now: SnapNode, swapped: ReadonlyMap<string, string>): Map<string, boolean> => {
  // By id: the update may have renamed the layer, or one around it, since the first read.
  const before = new Map([...nodesByPath(was).values()].map((n) => [n.at?.id, n])), out = new Map<string, boolean>();
  for (const n of nodesByPath(now).values()) {
    const then = before.get(n.at?.id);
    const to = swapped.get((n.componentPropertyReferences as Record<string, string> | null | undefined)?.mainComponent ?? '');
    // One that shows what it did before wasn't switched, and is compared as any other layer.
    if (n.type !== 'INSTANCE' || to === undefined || idOf(n.main) === idOf(then?.main)) continue;
    const a = then?.unlike as Unlike | null | undefined, b = n.unlike as Unlike | null | undefined;
    const read = (u: typeof a): boolean => !!u && Object.keys(u.abs).some((k) => k.startsWith('.|'));
    // Where the one it showed before can't be read (a library's, or deleted), there is no look to hold this one against.
    out.set(n.at!.id, idOf(n.main) === to && read(b) && (!read(a) || !Object.keys(b!.look).some((k) => a!.abs[`.|${k}`] !== b!.abs[`.|${k}`])));
  }
  return out;
};

const NO_LINKS = hashOf([]);
/** What a person changed on a variant while its set's own properties were being changed. Those writes re-link layers and move
 *  what a property drives, so on a layer that had a link neither is compared; `renamed` is the parts the update renames. One a
 *  property has just switched to another component (`switched`, #6953) isn't compared, and one that is somebody's counts. One a
 *  property has just shown or hidden is compared without its fill or hug, which Figma works out only while it shows (#6864). */
export const acrossSetWrites = (was: Look, now: Look, renamed: ReadonlyMap<string, string>, switched?: ReadonlyMap<string, boolean>): Edits | null => {
  const kids = (l: Layer): string => l.kids.split(',').map((k) => renamed.get(k) ?? k).join();
  const bare = (l: Look, other: Look, side: string): Look => new Map([...l].map(([id, x]) => {
    const linked = [x, other.get(id)].some((y) => y && y.links !== NO_LINKS);
    const y = other.get(id), turned = x.turns && y?.turns && x.turns.shown !== y.turns.shown;
    return [id, { ...x, ...(turned ? { place: x.turns!.place } : {}), ...(switched?.has(id) ? { own: switched.get(id) ? '' : side, type: '', place: '' } : {}), name: renamed.get(x.name) ?? x.name, links: '', driven: linked ? '' : x.driven, kids: linked && (x.live as Live).type === 'INSTANCE' ? '' : kids(x) }] as const;
  }));
  const e = between(bare(was, now, 'was'), bare(now, was, 'now'));
  return any(e) ? e : null;
};

/** The variant being written: `expect` is each layer as it stood when Prism3 last had it, `dirty` the ones written since,
 *  `mine` the ones Prism3 made or removed. */
type Writing = { name: string; root: unknown; keep: Set<string>; expect: Look; dirty: Map<string, unknown>; written: Set<string>; mine: Set<string>; edits: Edits; short: boolean;
  /** How many waits it has had, and the one each layer was last compared after: with none since, nothing can have changed. */ waits: number; seen: Map<string, number>;
  /** The style write the last wait was for, if it was for one. */ style?: StyleWrite & { was: Styles } };
/** What was found on a variant: `left`, not written or not finished; `kept`, finished with the edit kept. */
export type Found = { how: 'left' | 'kept'; edits: Edits };
export type RunEdits = ReturnType<typeof createRunEdits>;

/** What a run says about a person's changes to one set. `twice`: variants somebody else added first (#5894). `due`: something
 *  is left for the next run. */
export type Meanwhile = { left: string[]; placed: string[]; /** #7117: left for a note or an export setting on a shape of an icon the update would draw again. */ noted?: string[]; kept: string[]; twice: string[]; properties: string[] };
export const isDue = (m: Meanwhile | undefined): boolean => !!m && m.left.length + m.placed.length + (m.noted?.length ?? 0) + m.properties.length > 0;

/** What an instance placed on a page says in its own layers: its words, and what is set on what it nests. What a component
 *  property drives is left out, since the update moves those itself. */
export const saysNow = (inst: unknown): string => {
  const walk = (n: Live & { characters?: unknown; componentProperties?: unknown; componentPropertyReferences?: Record<string, string> | null }, root: boolean): unknown => [
    idOf(n), n.type === 'TEXT' && !n.componentPropertyReferences?.characters ? n.characters : null,
    !root && n.type === 'INSTANCE' ? Object.entries((n.componentProperties ?? {}) as Record<string, { value?: unknown }>).map(([k, p]) => [k, p?.value]) : null,
    kidsOf(n).map((c) => walk(c as Live, false))];
  return hashOf(walk(inst as Live, true));
};

/** #7117: the note, export setting or dev status on a layer, as one string, '' for none. */
export const marksSaid = (node: unknown): string => { const l = marksOn(node); return l.length ? JSON.stringify(l) : ''; };

/** `listed`: what the run's check found on each layer it named, by id (`marksSaid`), so Overwrite takes those and nothing put on since (#7117). */
export const createRunEdits = (listed: ReadonlyMap<string, string> = new Map()) => {
  const looks = new Map<string, Look>();
  /** Each variant held, by its name: found again where Figma gave it a new id. */
  const names = new Map<string, { id: string; live: unknown }>();
  const lookFor = (node: unknown): Look | undefined => {
    const look = looks.get(idOf(node)), was = look ? undefined : names.get(nameOf(node));
    return look ?? (was && (isGone(was.live) || idOf(was.live) !== was.id) ? looks.get(was.id) : undefined);
  };
  const marks = new Map<string, string>();
  const found = new Map<string, Found>();
  const twice: string[] = [];
  const placed: string[] = [], noted: string[] = [];
  const guards = new Map<string, () => boolean>();
  const properties: string[] = [];
  let cur: Writing | null = null;
  const report = (name: string, how: Found['how'], e: Edits): void => {
    const was = found.get(name);
    if (!was) { found.set(name, { how, edits: e }); return; }
    join(was.edits, e);
    if (how === 'left') was.how = 'left';
  };
  const now = (n: unknown): Layer => layerOf(liveLayer(n, n === cur?.root), '', '');
  const rootOf = (node: unknown): Layer | undefined => [...(lookFor(node)?.values() ?? [])].find((l) => l.path === '.');
  const isLeft = (name: string): boolean => found.get(name)?.how === 'left';
  /** Is what a style sets on this layer as it was, or as Prism3's own style write has just left it? */
  const typed = (c: Writing, id: string, a: Layer, b: Layer): boolean => a.type === b.type || (!!c.style && idOf(c.style.node) === id && asStyled(c.style));
  /** The edits inside the variant being written. A layer Prism3 has written is compared on what it is alone, since its parent
   *  goes on placing it. */
  const inside = (c: Writing, look: Look): Edits => {
    const e = none(), at = settled(c.expect, look), met = new Set<string>(), title = retitled(c.expect, look, e);
    for (const [id, a] of c.expect) {
      const now = at(id, a), b = look.get(now);
      met.add(now);
      if (c.mine.has(id) || c.dirty.has(id)) continue;
      if (!b) e.removed.add(a.path);
      else if (title(now, a, b)) continue;
      else if (!same(a, b) || a.driven !== b.driven || (!c.written.has(id) && (a.type !== b.type || a.place !== b.place || a.links !== b.links))) e.changed.add(b.path);
    }
    for (const [id, b] of look) if (!met.has(id) && !c.mine.has(id)) e.added.add(b.path);
    return e;
  };
  return {
    found: found as ReadonlyMap<string, Found>,
    /** Variants somebody else added before this update could (#5894). */
    twice,
    /** Variants left for what is on an icon's own shape (#7117). */
    noted: noted as readonly string[],
    /** Component properties somebody changed since the check, which the update leaves. */
    properties,
    told: (): Meanwhile | undefined => {
      const by = (how: Found['how']): string[] => [...found].filter(([, f]) => f.how === how).map(([n]) => n);
      const m = { left: by('left').filter((n) => !placed.includes(n) && (!noted.includes(n) || any(found.get(n)!.edits))), placed: [...placed], ...(noted.length ? { noted: [...noted] } : {}), kept: by('kept'), twice: [...twice], properties: [...properties] };
      return Object.values(m).some((l) => l.length) ? m : undefined;
    },
    report, isLeft,
    /** How a variant reads as the build's pass is about to start, or as the build has just made it. */
    hold: (node: unknown, look: Look): void => { looks.set(idOf(node), look); names.set(nameOf(node), { id: idOf(node), live: node }); },
    /** `same`: are the instances placed of this variant, whose content the update carries over, as they were read? */
    guard: (node: unknown, same: () => boolean): void => { guards.set(idOf(node), same); },
    holds: (node: unknown): boolean => looks.has(idOf(node)),
    /** Right before a variant's first write: false where somebody changed it, removed it, or took it out of `set`. */
    begin(name: string, node: unknown, keep: Set<string>, set: unknown): boolean {
      const was = lookFor(node);
      if (!was || isGone(node) || (set && idOf((node as Live).parent) !== idOf(set))) { report(name, 'left', none()); return false; }
      const look = lookAt(node), e = between(was, look);
      if (!names.has(nameOf(node))) { report(name, 'left', e); return false; }
      if (any(e)) { report(name, 'left', e); return false; }
      if (guards.get(idOf(node))?.() === false) { placed.push(name); report(name, 'left', none()); return false; }
      cur = { name, root: node, keep, expect: look, dirty: new Map(), written: new Set(), mine: new Set(), edits: none(), short: false, waits: 0, seen: new Map() };
      marks.set(name, JSON.stringify([...keep]));
      return true;
    },
    /** Prism3 is about to write this layer, or has just written it. */
    wrote(node: unknown): void { const id = idOf(node); if (cur && id) { cur.dirty.set(id, node); cur.written.add(id); } },
    /** Prism3 made this layer and all it holds. */
    made(node: unknown): void {
      if (!cur) return;
      cur.mine.add(idOf(node));
      if ((node as Live).type !== 'INSTANCE') for (const c of kidsOf(node)) this.made(c);
    },
    /** Right before a wait: each layer written since the last one, as Prism3 left it. `style`: the wait is for that style write. */
    still(style?: StyleWrite): void {
      const c = cur;
      if (!c) return;
      for (const [id, n] of c.dirty) { const at = c.expect.get(id); if (at && !isGone(n)) c.expect.set(id, { ...now(n), path: at.path, under: at.under }); }
      for (const id of c.written) { const at = c.expect.get(id); if (at && !c.dirty.has(id) && !isGone(at.live)) { const { place, spot, type, links, kids } = now(at.live); c.expect.set(id, { ...at, place, spot, type, links, kids }); } }
      // One not written yet can have moved with what holds it.
      for (const [id, at] of c.expect) if (at.spot && !c.written.has(id) && !isGone(at.live)) c.expect.set(id, { ...at, spot: now(at.live).spot });
      c.dirty.clear();
      c.waits++;
      c.style = style && { ...style, was: stylesOf(style.node) };
    },
    /** Right after a wait, before anything else runs: what Prism3 had already written, compared whole, and where every other
     *  layer out of the flow stands. */
    woke(): void {
      const c = cur;
      if (!c) return;
      for (const [id, a] of c.expect) {
        const done = c.written.has(id);
        if (!(done || a.spot) || isGone(a.live) || c.mine.has(id)) continue;
        const b = now(a.live);
        const rest = !done || (a.links === b.links && typed(c, id, a, b) && ((a.live as Live).type !== 'INSTANCE' || a.kids === b.kids));
        if (samePlace(a, b) && rest) continue;
        c.edits.changed.add(a.path); c.keep.add(a.path); c.short = true;
      }
    },
    knows: (node: unknown): boolean => !!cur?.expect.has(idOf(node)),
    /** Has somebody changed this layer since Prism3 last had it? Then it is kept from here on. `whole`: what it holds counts too, for a glyph, whose drawing
     *  is replaced. */
    theirs(node: unknown, opt: { whole?: true } = {}): boolean {
      const c = cur, id = idOf(node), was = c?.expect.get(id);
      if (c && was && c.edits.changed.has(was.path)) return true;
      if (!c || !was || c.dirty.has(id) || (c.seen.get(id) ?? 0) === c.waits) return false;
      const b = now(node);
      const inner = (): boolean => { const l = lookAt(node, false); return [...l].some(([k, x]) => { const y = c.expect.get(k); return k !== id && (!y || !same(y, x) || y.name !== x.name); }); };
      if (same(was, b) && (id === idOf(c.root) || was.name === b.name) && was.driven === b.driven && typed(c, id, was, b) && (c.written.has(id) || (was.place === b.place && was.links === b.links && was.kids === b.kids)) && !(opt.whole && inner())) { c.seen.set(id, c.waits); return false; }
      c.edits.changed.add(was.path); c.keep.add(was.path); c.short = true;
      return true;
    },
    /** May Prism3 remove this layer? Not one it never read, and not one somebody changed. */
    mayDrop(node: unknown, path: string): boolean {
      const c = cur;
      if (!c) return true;
      const e = none();
      for (const [id, b] of lookAt(node, false)) {
        if (c.mine.has(id)) continue;
        const was = c.expect.get(id), at = b.path === '.' ? path : `${path}/${b.path}`, mark = marksSaid(b.live);
        // No look holds a mark, and it goes with the layer, so it is asked for here (#7117).
        if (mark && mark !== listed.get(id)) { e.changed.add(at); continue; }
        if (c.dirty.has(id)) continue;
        if (!was || was.name !== b.name) e.added.add(at); else if (!same(was, b) || was.driven !== b.driven || was.type !== b.type) e.changed.add(at);
      }
      if (any(e)) { join(c.edits, e); c.short = true; return false; }
      for (const id of lookAt(node, false).keys()) c.mine.add(id);
      return true;
    },
    /** #7117: may Prism3 draw this glyph again? Not with a note or an export setting on a shape of it, which would go with the shape. The check can't
     *  know which drawings change, so it listed none, and no choice was made over one: the drawing stays and the variant is named. */
    mayRedraw(glyph: unknown): boolean {
      const c = cur;
      if (!c || !kidsOf(glyph).some((k) => [...lookAt(k, false).values()].some((l) => marksSaid(l.live)))) return true;
      if (!noted.includes(c.name)) noted.push(c.name);
      c.short = true;
      report(c.name, 'left', none());
      return false;
    },
    /** Did somebody delete the part at `path`, which `parent` held, or rename it? */
    deleted(parent: unknown, path: string): boolean {
      const c = cur, up = idOf(parent);
      const was = c && [...c.expect].find(([id, l]) => l.under === up && l.path === path && !c.mine.has(id))?.[1];
      if (!was || (!isGone(was.live) && partOf(was.live) === was.name)) return false;
      c!.edits.removed.add(path); c!.short = true;
      return true;
    },
    /** The variant is written. `false` where a layer of it was left, so it isn't to be finished. */
    end(parts: Iterable<unknown>): boolean {
      const c = cur;
      if (!c) return true;
      for (const p of parts) if (!c.expect.has(idOf(p))) c.mine.add(idOf(p));
      const look = lookAt(c.root), e = join(c.edits, inside(c, look));
      looks.set(idOf(c.root), look);
      cur = null;
      if (any(e)) report(c.name, c.short ? 'left' : 'kept', e);
      return !c.short;
    },
    /** A write threw inside the variant: did somebody delete it, or a layer Prism3 had read? Then it is left. */
    fell(): boolean {
      const c = cur;
      if (!c || !(isGone(c.root) || [...c.expect].some(([id, l]) => !c.mine.has(id) && isGone(l.live)))) return false;
      report(c.name, 'left', isGone(c.root) ? none() : join(c.edits, inside(c, lookAt(c.root))));
      cur = null;
      return true;
    },
    /** Is this variant no longer Prism3's to go on writing: left, gone, or taken back by an undo? */
    lost(name: string, node: unknown): boolean {
      if (isLeft(name)) return true;
      const mark = marks.get(name);
      if (isGone(node) || (mark !== undefined && (node as Live).getSharedPluginData?.(NS, UPDATING_KEY) !== mark)) { report(name, 'left', none()); return true; }
      return false;
    },
    /** A property link: written only where nobody has changed the layer's links since, or what the link would set (#6139: words
     *  somebody typed would go back to the property's). It is then held as Prism3's, with whatever the write moved; what already read
     *  differently right before it still does. A property a set has just gained can be missing from its instances for a turn (#4900),
     *  so a layer that reads differently here isn't always somebody's. */
    link(member: unknown, node: unknown, field: string, write: () => void): void {
      const look = lookFor(member);
      if (look && !look.has(idOf(node))) resettle(look, member);
      const was = look?.get(idOf(node));
      if (!look || !was) { write(); return; }
      if (linksOf(node) !== was.links) return;
      const pre = now(node);
      if (field === 'characters' ? pre.words !== was.words : field === 'visible' ? pre.shown !== was.shown : field === 'mainComponent' && pre.kids !== was.kids) return;
      write();
      const post = now(node), next = { ...post, path: was.path, under: was.under };
      for (const k of ['own', 'type', 'place', 'driven', 'kids'] as const) if (pre[k] !== was[k]) next[k] = was[k];
      if (!samePlace(was, pre)) next.spot = was.spot;
      if (!sameArt(was.art, pre.art)) next.art = was.art;
      look.set(idOf(node), next);
    },
    /** A variant's prototype links: whether somebody changed them, and Prism3's own write of them. */
    moved: (node: unknown): boolean => { const was = rootOf(node); return !!was && was.moves !== liveLayer(node, true).at!.moves; },
    rewired: (node: unknown): void => { const was = rootOf(node); if (was) was.moves = liveLayer(node, true).at!.moves ?? ''; },
    /** Every edit on a variant since Prism3 last had it, with any found before. Read live: an edit made during the snapshot's
     *  own waits is in part of it only, and would be recorded as Prism3's. */
    since(name: string, node: unknown, snap: SnapNode): Edits {
      const was = lookFor(node), look = isGone(node) ? lookOf(snap) : lookAt(node);
      const e = cur?.root === node ? join(cur!.edits, inside(cur!, look)) : was ? between(was, look) : none();
      if (any(e)) report(name, found.get(name)?.how ?? 'kept', e);
      return found.get(name)?.edits ?? e;
    },
    /** Has somebody changed a variant Prism3 has just made? */
    touched: (node: unknown): boolean => { const was = lookFor(node); return !!was && any(between(was, lookAt(node))); },
  };
};
