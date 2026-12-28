/**
 * WHERE A COMPONENT'S SHEETS SIT (#4488, Q4488.3 A): in a row under its set, on the same page, so a longer doc never moves a
 * set. The usage frame starts at the set's left edge, `SHEET_BELOW` under it, and the specs follow on its right.
 *
 * ON NOTHING. A place is clear when nothing but the set's own sheets is in it: another set and its labels, a right-to-left
 * set, another component's sheets, or a layer somebody put there. Where something is, the row goes under it. It is never
 * refused, so no set waits for room and nobody is asked to move their work.
 *
 * SETS COME FIRST. A set never makes room for a sheet: nothing that places a set reads a sheet as in its way (`isSheetNode`), and
 * once a run's sets are where they stay, `settleSheets` moves each row a set has reached. What somebody laid ON a sheet, a note
 * say, isn't in its way: the row stays under it.
 */
import type { PNode, PanelParent } from './doc-panel';
import type { Box } from './part-markers';
import { readPanelTag } from './doc-panel';
import { readSpecTag } from './spec-tag';
import { readTag } from './canvas-furniture';
import { anchorMoved, markAnchor, readSetMark } from './set-moved';

/** Between a set, or what is under it, and its sheets. */
export const SHEET_BELOW = 160;
/** The least space kept beside a sheet, and between a usage frame and its specs. */
export const SHEET_CLEAR = 80;
export const EARLIER_KEY = 'earlierDocs';
/** The page's Earlier docs frame (`earlier-docs.ts`): Prism3's own, and it makes way for a sheet. */
export const isEarlierDocs = (n: unknown): boolean => { try { const x = n as PNode; return x.type === 'FRAME' && x.getSharedPluginData?.('prism3', EARLIER_KEY) === String(x.id); } catch { return false; } };
const tagOf = (n: unknown): { set: string; state: string; id?: string } | null => readPanelTag(n as PNode) ?? readSpecTag(n);
/** The set a live sheet belongs to: a usage frame's or a spec's. */
export const sheetOf = (n: unknown): string | undefined => { const t = tagOf(n); return t?.state === 'live' ? t.set : undefined; };
/** Whether a node is one of the Docs' own drawings, which no set is ever placed around. */
export const isSheetNode = (n: unknown): boolean => sheetOf(n) !== undefined || isEarlierDocs(n);

const num = (v: unknown): number => Number(v ?? 0);
const box = (n: PNode): Box => ({ x: num(n.x), y: num(n.y), width: num(n.width), height: num(n.height) });
const kidsOf = (parent: unknown): readonly PNode[] => ((parent as PanelParent | null | undefined)?.children ?? []) as readonly PNode[];
const meets = (a: Box, b: Box, by = 0): boolean => a.x - by < b.x + b.width && b.x < a.x + a.width + by && a.y - by < b.y + b.height && b.y < a.y + a.height + by;
/** What is Prism3's to keep a sheet off, wherever it stands: a set, its labels, or another component's sheets. */
const ours = (n: PNode): boolean => n.type === 'COMPONENT_SET' || n.type === 'COMPONENT' || !!readTag(n as never) || sheetOf(n) !== undefined;

/** The nearest clear place under `set` for something `size` big. `skip`: what this draw replaces or moves. `was`: where the row
 *  stood; it stays there while that is clear of every set, and what already lay over it is not in its way. */
export const sheetSpot = (set: PNode, size: { width: number; height: number }, skip: ReadonlySet<PNode>, was?: Box): { x: number; y: number } => {
  const under = num(set.y) + num(set.height) + SHEET_BELOW, x = num(set.x);
  const stays = was && Math.abs(was.x - x) < 0.5 && was.y >= under - 0.5 ? was : undefined;
  const there = kidsOf(set.parent).filter((n) => n !== set && !skip.has(n) && !n.removed && n.visible !== false && !isEarlierDocs(n));
  const boxes = there.filter((n) => ours(n) || !stays || !meets(stays, box(n))).map(box);
  const at = { x, y: stays ? stays.y : under, width: size.width, height: size.height };
  for (let hit = true; hit;) {
    hit = false;
    for (const b of boxes) if (meets(at, b, SHEET_CLEAR - 0.5)) { at.y = b.y + b.height + SHEET_BELOW; hit = true; }
  }
  return { x: at.x, y: at.y };
};

/** Whether a usage frame is out of its set's place: one of the two was moved by hand, or a set or its labels reach it. */
export const sheetMisplaced = (set: PNode, sheet: PNode): boolean => {
  const mark = readSetMark(set)?.panel;
  if (sheet.parent !== set.parent) return true;
  if (mark?.id === String(sheet.id) ? anchorMoved(set, mark, sheet) : Math.abs(num(sheet.x) - num(set.x)) > 0.5) return true;
  const b = box(sheet);
  return b.y < num(set.y) + num(set.height) || kidsOf(set.parent).some((n) => n !== sheet && !n.removed && ours(n) && sheetOf(n) !== String(set.id) && meets(b, box(n)));
};

/** Move each row of sheets on a page that a set, its labels or another row now reaches, and Earlier docs below them all. Run once
 *  the sets are where they stay. Returns the sets whose row moved, by name. */
export const settleSheets = (page: unknown): string[] => {
  const moved: string[] = [], kids = kidsOf(page), sets = kids.filter((n) => n.type === 'COMPONENT_SET' && !n.removed);
  // From the top down, so a row that moves is in its place before the next one is read.
  for (const set of [...sets].sort((a, b) => num(a.y) - num(b.y))) {
    const mine = kids.filter((n) => !n.removed && sheetOf(n) === String(set.id));
    // Two of a kind: one is a copy somebody made, and only the one that names itself is surely Prism3's (`surelyOwn`).
    const row = mine.filter((n) => { const t = tagOf(n); return t?.id !== undefined || mine.filter((m) => !readPanelTag(m) === !readPanelTag(n)).length < 2; }), lead = row.find((n) => readPanelTag(n)) ?? row[0];
    if (!lead) continue;
    const reached = row.some((s) => kids.some((n) => !row.includes(n) && !n.removed && n.visible !== false && ours(n) && meets(box(s), box(n))));
    if (!reached) continue;
    const all = row.map(box), left = Math.min(...all.map((b) => b.x)), top = Math.min(...all.map((b) => b.y));
    const whole = { x: left, y: top, width: Math.max(...all.map((b) => b.x + b.width)) - left, height: Math.max(...all.map((b) => b.y + b.height)) - top };
    const at = sheetSpot(set, whole, new Set(row)), dx = at.x - left, dy = at.y - top;
    if (!dx && !dy) continue;
    for (const n of row) { n.x = num(n.x) + dx; n.y = num(n.y) + dy; }
    if (readPanelTag(lead)) markAnchor(set, 'panel', lead);
    moved.push(String(set.name));
  }
  settleEarlier(page);
  return moved;
};
/** Where Earlier docs stands on a page that has it. */
export const earlierBox = (page: unknown): Box | undefined => { const f = kidsOf(page).find(isEarlierDocs); return f && box(f); };
/** Keep Earlier docs at the bottom of its page, clear of everything a run drew and of what it has grown onto. `was`: where it stood
 *  before anything was added to it. What somebody laid on it there, a note say, doesn't move it. */
export const settleEarlier = (page: unknown, was: Box | undefined = earlierBox(page)): void => {
  const kids = kidsOf(page), frame = kids.find(isEarlierDocs);
  if (!frame || !kids.some((n) => n !== frame && !n.removed && n.visible !== false && meets(box(frame), box(n)) && (ours(n) || !was || !meets(was, box(n))))) return;
  frame.y = Math.max(...kids.filter((n) => n !== frame && !n.removed && n.visible !== false).map((n) => num(n.y) + num(n.height))) + SHEET_BELOW;
};
