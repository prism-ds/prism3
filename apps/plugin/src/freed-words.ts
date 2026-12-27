/**
 * THE WORDS A TEXT GETS BACK WHEN ITS PROPERTY GOES (#6660).
 *
 * While a component property drives a text, its words are the property's, so nothing that looks for a person's edit counts them.
 * An update that removes the property makes them the layer's own again, and each look then read Prism3's removal as an edit.
 *
 * They are Prism3's only while they are the words the text showed. Any others are somebody's, typed since, and so is a link gone
 * from a property this run didn't remove. So the words are compared here, never left out.
 *
 * Its own file, since the executor imports `run-edits.ts` and runs none of this.
 */
import { hashOf, layerSig, nodesByPath, propId, type SnapNode } from './member-baseline';
import { saysNow, type Look } from './run-edits';

/** The properties an update has removed from a set so far, by id, each with the default it had. */
export type Removed = Map<string, unknown>;
/** Each text a property drives, by layer: that property, and how the layer reads with its words its own. */
export type Driven = ReadonlyMap<string, { by: string; path: string; own: string }>;

export const drivenIn = (snap: SnapNode): Driven => new Map([...nodesByPath(snap)].flatMap(([path, n]) => {
  const { characters: by, ...rest } = (n.componentPropertyReferences ?? {}) as Record<string, string>;
  if (!by || !n.at) return [];
  const freed = Object.defineProperty({ ...n, componentPropertyReferences: rest }, 'at', { enumerable: false, value: n.at }) as SnapNode;
  return [[n.at.id, { by: propId(by), path, own: hashOf(layerSig(freed).own) }] as const];
}));

/** `was`, with each text this run took the property off as it reads with its words its own, to compare with `now`. */
export const freedIn = (was: Look, driven: Driven, now: Look, removed: Removed): Look => {
  const linked = (id: string, path: string): boolean => {
    // Figma can give a layer a new id, so one that is gone is looked for at its path.
    const l = now.get(id) ?? [...now.values()].find((x) => x.path === path);
    return !!(l?.live as { componentPropertyReferences?: Record<string, string> | null } | undefined)?.componentPropertyReferences?.characters;
  };
  return new Map([...was].map(([id, l]) => {
    const d = driven.get(id);
    return [id, d && removed.has(d.by) && !linked(id, d.path) ? { ...l, own: d.own } : l] as const;
  }));
};

type Placed = { id?: unknown; type?: unknown; characters?: unknown; componentProperties?: unknown; componentPropertyReferences?: Record<string, string> | null; children?: readonly unknown[] };
/** Does an instance placed on a page still say what it says now (`saysNow`)? Asked again later, once `removed` holds what the run
 *  took. A text it freed is read as still driven while it shows the words it showed, or the property's default: which of the two
 *  Figma leaves on a copy isn't measured. */
export const stillSays = (inst: unknown, removed: Removed): (() => boolean) => {
  const drove = new Map<string, { link: string; words: unknown }>();
  const note = (n: Placed): void => { const link = n.componentPropertyReferences?.characters; if (link) drove.set(String(n.id), { link, words: n.characters }); n.children?.forEach((c) => note(c as Placed)); };
  note(inst as Placed);
  const was = saysNow(inst);
  const asDriven = (raw: unknown): Placed => {
    const n = raw as Placed, d = drove.get(String(n.id)), by = d && propId(d.link);
    const freed = !!d && !n.componentPropertyReferences?.characters && removed.has(by!) && (n.characters === d.words || n.characters === removed.get(by!));
    return { id: n.id, type: n.type, characters: n.characters, componentProperties: n.componentProperties, componentPropertyReferences: freed ? { characters: d.link } : n.componentPropertyReferences, children: n.children?.map(asDriven) };
  };
  return () => saysNow(removed.size ? asDriven(inst) : inst) === was;
};
