/**
 * THE RIGHT-TO-LEFT SETS ON A PAGE (#5510 PR 7): a block of their own under one header, next to their component.
 * `seatRtl` places the sets a run created, at the nearest spot that is clear of everything else on the page (#6802).
 * Nothing that was in the file before the run moves.
 */
import { SET_GAP, pageBox } from './write-components';
import { setNameOf, sourceIdOf } from './build-deps';
import { isRtlName, isRtlNode, readTag, RTL_HEADER, rtlMoves, type XNode } from './canvas-furniture';
import { ensureHeaderOver, HEADER_GAP, headerFor, headerSize, type HeaderPage, type HNode, type PageHeaderApi, type PageHeaderOutcome } from './page-header';

/** The header's words (owner decision Q-RC9 A, 2026-12-24). */
export const RTL_HEADER_COPY = { title: 'Right to left', description: 'For Arabic and other right-to-left pages.', primary: RTL_HEADER };

/** The header over a set a build landed, as `headerFor` finds it, or the block's own for a right-to-left set. The block's
 *  is called once the run's builds are done, so it seats the run's new sets first, with the header's room over them. */
export const headerOver = (defId: string, pageName: string, defs: Parameters<typeof headerFor>[2], stood?: Stood): ReturnType<typeof headerFor> => {
  if (!isRtlName(defId)) return headerFor(defId, pageName, defs, (n) => isRtlNode(n as XNode));
  return {
    key: `${pageName}\u0000${RTL_HEADER}`,
    label: async (api: PageHeaderApi, page: HeaderPage): Promise<PageHeaderOutcome> => {
      // CAUGHT: the sets are built, and one not moved sits where the build put it, clear of the rest.
      if (stood) try { seatRtl(page, stood, headerSize(api)); } catch { /* left where the build put it */ }
      return ensureHeaderOver(api, page, RTL_HEADER, RTL_HEADER_COPY, () => (page.children as readonly HNode[]).filter((n) => isRtlNode(n as XNode)));
    },
  };
};

/** `main.ts` calls this for what a def built as components of their own. A mirrored icon is seated with the block
 *  (`seatRtl`), and a left-to-right one is already clear of it, so there is nothing to do here. */
export const seatLoose = (_page: { readonly children: readonly unknown[] }, _defId: string, _names: readonly string[]): void => {};

type Box = ReturnType<typeof pageBox>;
const boxOf = (n: XNode): Box => pageBox(n as Parameters<typeof pageBox>[0]);
const meets = (a: Box, b: Box): boolean => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
/** A page as it stood before a run wrote there: every node's id, and what already lay over the right-to-left block,
 *  with its box (a backdrop somebody put behind it, say). */
export type Stood = { had: ReadonlySet<string>; over: ReadonlyMap<string, Box> };
/** Read BEFORE A RUN WRITES, so `seatRtl` moves only what the run drew, and `settleRtl` only for it. */
export const stoodOver = (page: { readonly children: readonly unknown[] }): Stood => {
  const kids = page.children as readonly XNode[], block = kids.filter(isRtlNode), mine = block.map(boxOf);
  const over = mine.length ? kids.filter((n) => n.id && !block.includes(n)).map((n) => [n.id!, boxOf(n)] as const).filter(([, b]) => mine.some((m) => meets(b, m))) : [];
  return { had: new Set(kids.flatMap((n) => (n.id ? [n.id] : []))), over: new Map(over) };
};

const union = (boxes: readonly Box[]): Box => {
  const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y));
  return { x, y, width: Math.max(...boxes.map((b) => b.x + b.width)) - x, height: Math.max(...boxes.map((b) => b.y + b.height)) - y };
};
/** Closer than `SET_GAP`, in both directions. */
const crowds = (a: Box, b: Box): boolean => meets({ x: a.x - SET_GAP, y: a.y - SET_GAP, width: a.width + 2 * SET_GAP, height: a.height + 2 * SET_GAP }, b);
type Size = { width: number; height: number };

/**
 * THE NEAREST SPOT FOR A GROUP OF `size` BESIDE `beside`, `SET_GAP` clear of every one of `obstacles` and never higher
 * than `beside`; a diagonal spot counts `SET_GAP` farther. `header`, the size of a header still to be drawn, is kept
 * clear over the group and the block it joins (`block`). Spots are tried at the edges of what is on the page. The nearest
 * wins; among equals, under `beside`, then right and left, or right first where the group joins a block. A spot past
 * everything is always clear, so one is found.
 */
const nearestClear = (size: Size, beside: Box, obstacles: readonly Box[], block: readonly Box[], header: Size | null): { x: number; y: number } => {
  const head = header ? HEADER_GAP + header.height : 0, wide = header ? Math.max(size.width, header.width) : size.width;
  // The header sits `HEADER_GAP` over its own block, nearer than `SET_GAP`, so it is held clear of everything else.
  const others = obstacles.filter((o) => !block.includes(o));
  const xs = new Set([beside.x, beside.x + beside.width + SET_GAP, beside.x - SET_GAP - wide]);
  const ys = new Set([beside.y, beside.y + head, beside.y + beside.height + SET_GAP, beside.y + beside.height + SET_GAP + head]);
  for (const o of obstacles) {
    for (const x of [o.x, o.x + o.width + SET_GAP, o.x - SET_GAP - wide]) xs.add(x);
    for (const y of [o.y, o.y + o.height + SET_GAP + head, o.y - SET_GAP - size.height]) ys.add(y);
  }
  const joins = block.length > 0, right = beside.x + beside.width, bottom = beside.y + beside.height;
  // Under its component, the first set has the header's room over it too. That room is not distance.
  const between = joins ? 0 : head;
  let best: { x: number; y: number; cost: readonly number[] } | undefined;
  const nearer = (a: readonly number[], b: readonly number[]): boolean => { const i = a.findIndex((v, k) => v !== b[k]); return i >= 0 && a[i]! < b[i]!; };
  for (const x of xs) for (const y of ys) {
    // Never higher than what it goes beside: that is where the page's title is.
    if (y < beside.y) continue;
    const at = { width: size.width, height: size.height, x, y };
    const all = header ? union([...block, at]) : at;
    const over = header ? { x: all.x, y: all.y - head, width: Math.max(all.width, header.width), height: header.height } : null;
    // Measured from the group itself: the header is wide, and would make a far spot read as near.
    const column = at.x < right && at.x + at.width > beside.x, row = at.y < bottom && at.y + at.height > beside.y;
    const under = column && at.y >= bottom, after = at.x >= right && row, before = at.x + at.width <= beside.x && row;
    // Summed, so a diagonal spot is no nearer than a straight one. Right under its component, the header's room is not distance.
    const away = Math.max(0, beside.x - (at.x + at.width), at.x - right) + Math.max(0, at.y - bottom - (under ? between : 0))
      + (under || after || before ? 0 : SET_GAP); // a diagonal spot reads as farther than a straight one
    const side = joins ? (after ? 0 : under ? 1 : before ? 2 : 3) : (under ? 0 : after ? 1 : before ? 2 : 3);
    const cost = [away, side, Math.abs(at.x - beside.x) + Math.abs(at.y - beside.y)];
    if (best && !nearer(cost, best.cost)) continue;
    if (obstacles.some((o) => crowds(at, o)) || (!!over && others.some((o) => crowds(over, o)))) continue;
    best = { x, y, cost };
  }
  return best!;
};

/**
 * SEAT THE RIGHT-TO-LEFT SETS THIS RUN CREATED, each with what was drawn for it, once everything else on the page is drawn
 * (#6802). The first goes next to its component, whatever is below it; the next beside the block. A set that was in the
 * file before the run is somebody's to place, and stays.
 */
export const seatRtl = (page: { readonly children: readonly unknown[] }, stood: Stood, header: Size | null): void => {
  const kids = page.children as readonly XNode[], block = kids.filter(isRtlNode);
  const made = block.filter((n) => (n.type === 'COMPONENT_SET' || n.type === 'COMPONENT') && !!n.id && !stood.had.has(n.id)).sort((a, b) => (a.x ?? 0) - (b.x ?? 0));
  if (!made.length) return;
  const withDrawn = (set: XNode): XNode[] => [set, ...kids.filter((c) => c !== set && readTag(c)?.set === set.id)];
  const moving = new Set(made.flatMap(withDrawn));
  const stays = kids.filter((c) => !moving.has(c));
  const obstacles = stays.map(boxOf), placed = stays.flatMap((c, i) => (isRtlNode(c) ? [obstacles[i]!] : []));
  // Room for a header only over a block this run makes. One already there is headed, or takes a header where it lies.
  const old = placed.length > 0;
  for (const set of made) {
    const group = withDrawn(set), at = union(group.map(boxOf));
    // Its component: the left-to-right set of that name. A mirrored icon has none, so it goes beside what the page holds.
    const own = stays.filter((c) => (c.type === 'COMPONENT_SET' || c.type === 'COMPONENT') && !isRtlNode(c) && c.name === sourceIdOf(setNameOf(set.name ?? ''))).flatMap(withDrawn);
    const others = own.length ? own : stays.filter((c) => !isRtlNode(c));
    // Nothing to go beside: the page holds only what this run made, and the first of it stays where the build put it.
    if (!placed.length && !others.length) { placed.push(at); obstacles.push(at); continue; }
    const to = nearestClear(at, union(placed.length ? placed : others.map(boxOf)), obstacles, placed, old ? null : header);
    for (const n of group) { n.x = (n.x ?? 0) + to.x - at.x; n.y = (n.y ?? 0) + to.y - at.y; }
    const now = { ...at, ...to };
    placed.push(now);
    obstacles.push(now);
  }
};

/**
 * MOVE THE BLOCK DOWN, WHOLE, UNTIL IT LIES OVER NOTHING, `SET_GAP` clear of what it did. For an update, which can grow a
 * set or add its usage panel over the block. One a designer placed stays, and so does one over something in `stood` that
 * hasn't moved or changed size since.
 */
export const settleRtl = (page: { readonly children: readonly unknown[] }, stood?: Stood): number => {
  const shown = (page.children as readonly XNode[]).filter((n) => n.visible !== false);
  const block = shown.filter(isRtlNode), mine = block.map(boxOf);
  const still = (n: XNode): boolean => { const was = stood?.over.get(n.id ?? ''), b = boxOf(n); return !!was && was.x === b.x && was.y === b.y && was.width === b.width && was.height === b.height; };
  const rest = shown.filter((n) => !block.includes(n) && !still(n)).map(boxOf);
  // From the block's own top, which is its header's.
  const top = Math.min(...mine.map((b) => b.y));
  let dy = 0;
  for (let hit = true; hit;) {
    hit = false;
    for (const b of mine) for (const r of rest) {
      if (meets({ ...b, y: b.y + dy }, r)) { dy = r.y + r.height + SET_GAP - top; hit = true; }
    }
  }
  // Every node of the block, a hidden one too: it moves as one.
  if (dy) for (const n of (page.children as readonly XNode[]).filter(isRtlNode)) n.y = (n.y ?? 0) + dy;
  return dy;
};

/** AFTER AN UPDATE HAS DRAWN: a set that grew, or its new usage panel, can reach the block below it. The block makes room, as
 *  the sets beside a panel do (#6414). Returns the names of the sets it moved. */
export const settleRtlAfterUpdate = (page: { readonly children: readonly unknown[] }, stood?: Stood): string[] =>
  rtlMoves(page.children) && settleRtl(page, stood) ? (page.children as readonly XNode[]).filter((n) => n.type === 'COMPONENT_SET' && isRtlNode(n)).map((n) => String(n.name)) : [];
