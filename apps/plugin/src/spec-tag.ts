/**
 * THE SPEC PANEL'S TAG (#2830 phase 2), apart from `spec-panel.ts` so the usage panel and the update can read it
 * without importing the spec panel's draw (which imports theirs).
 *
 * `live` is the panel the plugin keeps drawn; `kept` is one a designer edited, set aside. `def` is the family's lead
 * and `set` its set's id, as the usage panel's tag (`doc-panel.ts` `PanelTag`).
 */
export const SPEC_PANEL_NS = 'prism3';
export const SPEC_PANEL_KEY = 'specPanel';

export interface SpecTag { v: 1; def: string; set: string; state: 'live' | 'kept'; id?: string }

type Tagged = { readonly id?: string; getSharedPluginData?(ns: string, key: string): string };

/**
 * A COPY IS THE DESIGNER'S (#5897). Figma copies a frame's data with it, so a panel copied to a handbook page carries the
 * original's tag. A tag therefore names the frame it was written on (`id`), and one that names another frame reads as no
 * tag: every reader then leaves the copy alone, as any layer of the designer's.
 */
export const tagIsOwn = (n: Tagged, t: { id?: string }): boolean => t.id === undefined || t.id === String(n.id ?? '');

type Placed = Tagged & { readonly removed?: boolean; readonly x?: number; readonly y?: number; readonly parent?: unknown };
/**
 * WHETHER A LIVE PANEL IS SURELY PRISM3'S, asked before one is removed or renamed (#5897). A tag with an `id` has answered
 * (`tagIsOwn`). One written before the id may be a copy's, so it counts only beside its set (on the set's parent), with no
 * other panel of the set there, or, among several with no id, when it alone is where Prism3 puts it (`spotsOf`). Anywhere
 * else it can't be told from a copy, and is left. `setGone`: the caller has checked the set is gone and `n` is on the page
 * its set is built on again, so only a second panel makes it unsure.
 */
export const surelyOwn = <N extends Placed>(n: N, tag: { def: string; set: string; id?: string }, read: (c: N) => { def: string; set: string; state: string; id?: string } | null, spotsOf: (set: N) => readonly { x: number; y: number }[], setGone = false): boolean => {
  if (tag.id !== undefined) return true;
  const kids = ((n.parent as { children?: readonly N[] } | null | undefined)?.children ?? []).filter((c) => !c.removed);
  const set = kids.find((c) => String(c.id ?? '') === tag.set);
  if (!set && !setGone) return false;
  const same = kids.flatMap((c) => { const t = read(c); return t?.state === 'live' && t.set === tag.set && t.def === tag.def ? [{ c, t }] : []; });
  if (same.some(({ t }) => t.id !== undefined)) return false;
  if (same.length < 2) return true;
  if (!set) return false;
  const spots = spotsOf(set), there = same.filter(({ c }) => spots.some((at) => Math.abs((c.x ?? 0) - at.x) <= 0.5 && Math.abs((c.y ?? 0) - at.y) <= 0.5));
  return there.length === 1 && String(there[0].c.id) === String(n.id);
};

/**
 * NAME `n`'S COPIES (`key` its tag), asked while `n` is still beside them: before Prism3 removes its own panel, before it sets
 * an edited one aside (`kept`), and when Clean up leaves an edited one. A copy with no id would later be the only live panel there, and read as Prism3's
 * (`surelyOwn`), so each one is given the id of the frame it copies.
 */
export const nameCopies = (n: unknown, key: string): void => {
  type Sib = Placed & { setSharedPluginData?(ns: string, k: string, v: string): void };
  const own = n as Sib, tagOf = (c: Sib): Partial<SpecTag> => { try { return JSON.parse(c.getSharedPluginData?.(SPEC_PANEL_NS, key) || '{}') as Partial<SpecTag>; } catch { return {}; } };
  const t = tagOf(own);
  for (const c of (own.parent as { children?: readonly Sib[] } | null | undefined)?.children ?? []) {
    if (c.removed || String(c.id) === String(own.id)) continue;
    const k = tagOf(c);
    if (k.state === 'live' && k.set === t.set && k.def === t.def && k.id === undefined) c.setSharedPluginData?.(SPEC_PANEL_NS, key, JSON.stringify({ ...k, id: String(own.id) }));
  }
};

/** NAME WHAT NOBODY CAN TELL FROM A COPY (#5977): the live panels of `defId` on `parent` with no id, two or more of them, whose set
 *  is gone. Prism3 leaves each now, since either may be the original (`surelyOwn`). Once one moves away the other would read as
 *  Prism3's, so each is given another's id and stays the designer's. */
export const nameLeft = (parent: unknown, defId: string, sets: ReadonlySet<string>, key: string): void => {
  const left = ((parent as { children?: readonly Tagged[] } | null | undefined)?.children ?? []).filter((c) => {
    try {
      const t = JSON.parse(c.getSharedPluginData?.(SPEC_PANEL_NS, key) || '{}') as Partial<SpecTag>;
      return t.state === 'live' && t.def === defId && t.id === undefined && !sets.has(String(t.set));
    } catch { return false; }
  });
  for (const c of left) nameCopies(c, key);
};

/** REMOVE PRISM3'S OWN PANEL, its copies named first (`nameCopies`). */
export const removeOwn = (n: unknown, key: string): void => { nameCopies(n, key); (n as { remove?(): void }).remove?.(); };

export const readSpecTag = (n: unknown): SpecTag | null => {
  try {
    const raw = (n as Tagged | null | undefined)?.getSharedPluginData?.(SPEC_PANEL_NS, SPEC_PANEL_KEY);
    if (!raw) return null;
    const t = JSON.parse(raw) as Partial<SpecTag>;
    return t && t.v === 1 && typeof t.def === 'string' && typeof t.set === 'string' && (t.state === 'live' || t.state === 'kept') && tagIsOwn(n as Tagged, t) ? (t as SpecTag) : null;
  } catch { return null; }
};
/** A spec panel the plugin keeps drawn: it follows its set when Update spaces the sets, as the usage panel does. */
export const isLiveSpecPanel = (n: unknown): boolean => readSpecTag(n)?.state === 'live';
