/**
 * #5012 (owner decisions Q5012.1 B, Q5012.2 A, 2026-12-17): WHICH SETS WERE MOVED AWAY FROM THEIR LABELS, BACKDROP OR
 * USAGE PANEL. The owner dragged the Button set elsewhere on its page; the bridge's dry run (which reads the furniture
 * of every set, `furnitureDue`, `docPanelDue`) saw 41 labels, a backdrop and a panel to draw, while the panel's Update
 * file read "Nothing to write". The panel checks only the sets the ledger reads due (`dueOf`), and nothing the ledger
 * holds sees where a set sits. So the file read now reads it, cheaply (Q3137.3 A): no plan, no member, no page load
 * beyond the read's own.
 *
 * THE MARK (Q5012.1 B, first half). Each furniture draw and each panel draw records on the set node one node it drew
 * (the anchor) and where that node sat against the set: its offset and its parent. The read looks the anchor up by id
 * and compares. Recorded as an OFFSET, never as the set's own position: when Update file re-spaces the sets
 * (`respaceSets`) or seats a new one, the set and its furniture move together and the offset holds, so a move Prism3
 * makes is never read as the designer's. An anchor that is gone (the designer deleted it, or a later draw replaced it
 * without a mark) reads as not moved: the safe direction, today's reading.
 *
 * THE PANEL'S OWN PLACE (Q5012.1 B, second half), for a set drawn before the mark: each live usage panel the read's
 * census already collected is compared with where its set puts it (`panelSpot`, the rule `docPanelDue` reads), and on
 * the set's parent. A set whose panel is out of place reads as moved. Not for a set the mark covers: its mark says it.
 *
 * ONLY WHILE PANELS ARE ADDED, the panel half: the update draws a panel only then, so with panels not added a set dragged
 * from its panel alone is not read moved (it would stay "moved" for good). A panel draw that returns early (no
 * `_Doc-block`, no parent) leaves the earlier panel anchor in place, so a set moved from its panel reads moved until a
 * panel is drawn again: its panel really is out of place.
 *
 * WHICH SIDE MOVED is not told apart: a designer who drags a label or the panel, not the set, reads "Due · the set
 * moved" too. The redraw is the same either way.
 *
 * WHAT IT DECIDES: only that the set is due (reason `moved`, `dueOf`), so Update file lists it and its scoped check
 * runs. The check still decides what is drawn (`furnitureDue`, `docPanelDue`), read as the draw would draw it.
 */
import { panelSpot } from './doc-panel';

export const SET_MARK_NS = 'prism3';
export const SET_MARK_KEY = 'furniture-at';
/** One node a draw made for the set, and where it sat against the set then. */
export type Anchor = { id: string; dx: number; dy: number; parent: string };
export type SetMark = { v: 1; furniture?: Anchor; panel?: Anchor };

/** The node surface the mark reads and writes. */
export type MarkNode = {
  readonly id?: string;
  readonly x?: number;
  readonly y?: number;
  readonly width?: number;
  readonly removed?: boolean;
  readonly parent?: unknown;
  getSharedPluginData?(ns: string, key: string): string;
  setSharedPluginData?(ns: string, key: string, value: string): void;
};

const idOf = (n: unknown): string => String((n as { id?: unknown } | null | undefined)?.id ?? '');
const anchorOk = (a: unknown): a is Anchor => !!a && typeof a === 'object' && typeof (a as Anchor).id === 'string' && (a as Anchor).id !== ''
  && Number.isFinite((a as Anchor).dx) && Number.isFinite((a as Anchor).dy) && typeof (a as Anchor).parent === 'string';

export const readSetMark = (set: MarkNode): SetMark | null => {
  try {
    const raw = set.getSharedPluginData?.(SET_MARK_NS, SET_MARK_KEY);
    if (!raw) return null;
    const m = JSON.parse(raw) as Partial<SetMark>;
    if (!m || m.v !== 1) return null;
    return { v: 1, ...(anchorOk(m.furniture) ? { furniture: m.furniture } : {}), ...(anchorOk(m.panel) ? { panel: m.panel } : {}) };
  } catch { return null; }
};

/**
 * After a draw: record `node` as the set's `kind` anchor, or, with no node (nothing drawn), drop that anchor, so a
 * node an earlier draw made is never compared again. CAUGHT: a set that refuses plugin data keeps no mark, and reads
 * as it did before #5012.
 */
export const markAnchor = (set: MarkNode, kind: 'furniture' | 'panel', node: MarkNode | null | undefined): void => {
  try {
    if (typeof set.setSharedPluginData !== 'function') return;
    const was = readSetMark(set) ?? { v: 1 as const };
    const next: SetMark = { ...was };
    if (node && idOf(node)) next[kind] = { id: idOf(node), dx: (node.x ?? 0) - (set.x ?? 0), dy: (node.y ?? 0) - (set.y ?? 0), parent: idOf(node.parent) };
    else delete next[kind];
    set.setSharedPluginData(SET_MARK_NS, SET_MARK_KEY, next.furniture || next.panel ? JSON.stringify(next) : '');
  } catch { /* no mark: read as before */ }
};

const near = (a: number, b: number): boolean => Math.abs(a - b) <= 0.5;

/** Whether the set no longer sits where its anchor puts it: the anchor is on another parent than the set, or its offset
 *  from the set moved. A missing or removed anchor says nothing (false). */
export const anchorMoved = (set: MarkNode, a: Anchor, node: MarkNode | null | undefined): boolean => {
  if (!node || node.removed) return false;
  if (idOf(node.parent) !== a.parent) return false; // the anchor itself was moved to another parent: not the set's move
  if (idOf(set.parent) !== a.parent) return true;
  return !near((node.x ?? 0) - (set.x ?? 0), a.dx) || !near((node.y ?? 0) - (set.y ?? 0), a.dy);
};

/** A live usage panel out of the place its set puts it (`panelSpot`), or on another parent than the set. */
export const panelOutOfPlace = (set: MarkNode, panel: MarkNode): boolean => {
  if (panel.removed) return false;
  if (idOf(panel.parent) !== idOf(set.parent)) return true;
  const at = panelSpot(set);
  return !near(panel.x ?? 0, at.x) || !near(panel.y ?? 0, at.y);
};

/**
 * The sets, by def id, that were moved away from their furniture. `sets` are the present sets' nodes by def id, as the
 * read found them; `panels` the live usage panels the census collected, each with the set id its tag names; `lookup`
 * the host's node lookup by id (`figma.getNodeByIdAsync`), asked once per anchor. Never throws: a set it cannot read
 * reads as not moved.
 */
export const movedSetsOf = async (
  sets: ReadonlyMap<string, MarkNode>,
  panels: readonly { node: MarkNode; set: string }[],
  lookup: (id: string) => Promise<MarkNode | null>,
  /** Whether usage panels are added in this file (`docSettingsNow().panels`). While they are not, the update never draws
   *  a panel, so the panel half (its anchor and the census) is not read: a set dragged from its panel alone would
   *  otherwise read moved for good (#5012 review should-fix 1). */
  panelsAdded = true,
): Promise<string[]> => {
  const out: string[] = [];
  for (const [def, set] of sets) {
    try {
      const mark = readSetMark(set);
      let moved = false;
      for (const a of [mark?.furniture, panelsAdded ? mark?.panel : undefined]) {
        if (!a || moved) continue;
        let node: MarkNode | null = null;
        try { node = await lookup(a.id); } catch { node = null; }
        moved = anchorMoved(set, a, node);
      }
      // A set drawn before the mark, or whose mark names no panel: its live panel's own place.
      if (!moved && panelsAdded && !mark?.panel) moved = panels.some((p) => p.set === idOf(set) && panelOutOfPlace(set, p.node));
      if (moved) out.push(def);
    } catch { /* not moved */ }
  }
  return out;
};
