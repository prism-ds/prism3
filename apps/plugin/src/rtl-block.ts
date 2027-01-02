/**
 * THE RIGHT-TO-LEFT SETS ON A PAGE (#5510 PR 7): a block of their own under one header, left of their component.
 * `seatRtl` places the sets a run created, at the nearest spot there that is clear of everything else (#6802).
 * Nothing that was in the file before the run moves.
 */
import { SET_GAP, pageBox } from './write-components';
import { readBaseline } from './member-baseline';
import { setNameOf, sourceIdOf } from './build-deps';
import { isRtlName, isRtlNode, moveOwn, prism3Built, readTag, FURNITURE_NS, RTL_HEADER, rtlMoves, type XNode } from './canvas-furniture';
import { ensureHeaderOver, HEADER_FOR_KEY, HEADER_GAP, headerFor, headerSize, type HeaderPage, type HNode, type PageHeaderApi, type PageHeaderOutcome } from './page-header';
import { isSheetNode, settleSheets } from './sheet-place';

/** The header's words (owner decision Q-RC9 A, 2026-12-24). */
export const RTL_HEADER_COPY = { title: 'Right to left', description: 'For Arabic and other right-to-left pages.', primary: RTL_HEADER };

/** The header over a set a build landed, as `headerFor` finds it, or the block's own for a right-to-left set. The block's
 *  is called once the run's builds are done, so it seats the run's new sets first, with the header's room over them. */
export const headerOver = (defId: string, pageName: string, defs: Parameters<typeof headerFor>[2], stood?: Stood): ReturnType<typeof headerFor> => {
  const own = isRtlName(defId) ? blockHeader(pageName, stood) : headerFor(defId, pageName, defs, (n) => isRtlNode(n as XNode));
  // CAUGHT: a sheet left where it stands is moved by the next update.
  return own && { key: own.key, label: async (api, page): Promise<PageHeaderOutcome> => { const o = await own.label(api, page); try { settleSheets(page); } catch { /* the next update moves them */ } return o; } };
};
const blockHeader = (pageName: string, stood?: Stood): NonNullable<ReturnType<typeof headerFor>> => ({
  key: `${pageName}\u0000${RTL_HEADER}`,
  label: async (api: PageHeaderApi, page: HeaderPage): Promise<PageHeaderOutcome> => {
    // CAUGHT: the sets are built, and one not moved sits where the build put it, clear of the rest.
    if (stood) try { seatRtl(page, stood, headerSize(api)); } catch { /* left where the build put it */ }
    const out = await ensureHeaderOver(api, page, RTL_HEADER, RTL_HEADER_COPY, () => (page.children as readonly HNode[]).filter((n) => isRtlNode(n as XNode)));
    if (out.status === 'placed') for (const h of (page.children as readonly XNode[]).filter(isBlockHeader)) notePlace(h);
    return out;
  },
});

/** `main.ts` calls this for what a def built as components of their own. A mirrored icon is seated with the block
 *  (`seatRtl`), and a left-to-right one is already clear of it, so there is nothing to do here. */
export const seatLoose = (_page: { readonly children: readonly unknown[] }, _defId: string, _names: readonly string[]): void => {};

/** Where Prism3 last put the block's header. One that no longer reads so was moved by a person, and is theirs to place. */
const PLACE_KEY = 'headerAt';
const isBlockHeader = (n: XNode): boolean => n.getSharedPluginData?.(FURNITURE_NS, HEADER_FOR_KEY) === RTL_HEADER;
const notePlace = (n: XNode): void => (n as HNode).setSharedPluginData?.(FURNITURE_NS, PLACE_KEY, `${n.x},${n.y}`);
const whereLeft = (n: XNode): boolean => n.getSharedPluginData?.(FURNITURE_NS, PLACE_KEY) === `${n.x},${n.y}`;

/** MOVE THE HEADER TO ITS BLOCK (#6877): over it as a new one is placed, after somebody moved a set and an update redrew its labels.
 *  It stays where anything but a sheet is in the way there: `settleRtl`, run next, would move the set out from under it. A copy
 *  somebody made of it is theirs, and counts as neither the header nor the block. */
const followHeader = (page: { readonly children: readonly unknown[] }): void => {
  const kids = page.children as readonly XNode[], head = kids.find((n) => isBlockHeader(n) && whereLeft(n));
  const block = kids.filter((n) => !isBlockHeader(n) && n.visible !== false && isRtlNode(n));
  if (!head || !block.length) return;
  const at = union(block.map(boxOf)), box = boxOf(head), to = { ...box, x: at.x, y: at.y - HEADER_GAP - box.height };
  if (kids.some((n) => n !== head && n.visible !== false && !isSheetNode(n) && meets(to, boxOf(n)))) return;
  head.x = to.x;
  head.y = to.y;
  notePlace(head);
};

type Box = ReturnType<typeof pageBox>;
const boxOf = (n: XNode): Box => pageBox(n as Parameters<typeof pageBox>[0]);
const meets = (a: Box, b: Box): boolean => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
/** A page as it stood before a run wrote there: every node's id, and what already lay over the right-to-left block,
 *  with its box (a backdrop somebody put behind it, say). */
export type Stood = { had: ReadonlySet<string>; over: ReadonlyMap<string, Box>; /** #6822: each right-to-left set's width then. */ wide: ReadonlyMap<string, number> };
/** Read BEFORE A RUN WRITES, so `seatRtl` moves only what the run drew, and `settleRtl` only for it. */
export const stoodOver = (page: { readonly children: readonly unknown[] }): Stood => {
  const kids = page.children as readonly XNode[], block = kids.filter(isRtlNode), mine = block.map(boxOf);
  const over = mine.length ? kids.filter((n) => n.id && !block.includes(n)).map((n) => [n.id!, boxOf(n)] as const).filter(([, b]) => mine.some((m) => meets(b, m))) : [];
  const wide = block.flatMap((n) => (n.id && (n.type === 'COMPONENT_SET' || n.type === 'COMPONENT') ? [[n.id, boxOf(n).width] as const] : []));
  return { had: new Set(kids.flatMap((n) => (n.id ? [n.id] : []))), over: new Map(over), wide: new Map(wide) };
};

const union = (boxes: readonly Box[]): Box => {
  const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y));
  return { x, y, width: Math.max(...boxes.map((b) => b.x + b.width)) - x, height: Math.max(...boxes.map((b) => b.y + b.height)) - y };
};
/** #6822: whether a set's records name its own variants, as a set Prism3 built here does. A copy somebody made of a whole
 *  set carries the original's stamps and records, which `prism3Built` reads as built: they name nodes the copy doesn't hold. */
const recordsItself = (n: XNode): boolean => (n.type === 'COMPONENT_SET' ? (n.children ?? []) as readonly XNode[] : [n]).some((m) => !!m.id && readBaseline(m)?.id === m.id);
/** Closer than `SET_GAP`, in both directions. */
const crowds = (a: Box, b: Box): boolean => meets({ x: a.x - SET_GAP, y: a.y - SET_GAP, width: a.width + 2 * SET_GAP, height: a.height + 2 * SET_GAP }, b);
type Size = { width: number; height: number };

/**
 * THE NEAREST SPOT FOR A GROUP OF `size` LEFT OF `edge`, `SET_GAP` clear of it and of every one of `obstacles`, never
 * higher than `beside`. `edge` is where the page's left-to-right sets start: a component's usage sheets and specs
 * run rightward under its set (#4488), so none of them reaches left of it. `header`, the size of a header
 * still to be drawn, is kept clear over the group and the block it joins (`block`). Spots are tried at the edges of what
 * is on the page. The nearest wins; among equals, under a block it joins, then level with `beside`. A spot past
 * everything on the left is always clear, so one is found.
 */
const nearestClear = (size: Size, beside: Box, edge: number, obstacles: readonly Box[], block: readonly Box[], header: Size | null): { x: number; y: number } => {
  const head = header ? HEADER_GAP + header.height : 0, wide = header ? Math.max(size.width, header.width) : size.width;
  // The header sits `HEADER_GAP` over its own block, nearer than `SET_GAP`, so it is held clear of everything else.
  const others = obstacles.filter((o) => !block.includes(o));
  const right = beside.x + beside.width, bottom = beside.y + beside.height;
  const xs = new Set([edge - SET_GAP - wide, edge - SET_GAP - size.width, beside.x]);
  const ys = new Set([beside.y, bottom + SET_GAP, bottom + SET_GAP + head]);
  for (const o of obstacles) {
    for (const x of [o.x, o.x + o.width + SET_GAP, o.x - SET_GAP - wide]) xs.add(x);
    for (const y of [o.y + o.height + SET_GAP, o.y + o.height + SET_GAP + head, o.y - SET_GAP - size.height]) ys.add(y);
  }
  let best: { x: number; y: number; cost: readonly number[] } | undefined;
  const nearer = (a: readonly number[], b: readonly number[]): boolean => { const i = a.findIndex((v, k) => v !== b[k]); return i >= 0 && a[i]! < b[i]!; };
  for (const x of xs) for (const y of ys) {
    // Never higher than what it goes beside: that is where the page's title is.
    if (y < beside.y) continue;
    const at = { width: size.width, height: size.height, x, y };
    const all = header ? union([...block, at]) : at;
    const over = header ? { x: all.x, y: all.y - head, width: Math.max(all.width, header.width), height: header.height } : null;
    if (at.x + at.width + SET_GAP > edge || (!!over && over.x + over.width + SET_GAP > edge)) continue;
    const away = Math.max(0, beside.x - (at.x + at.width), at.x - right) + Math.max(0, at.y - bottom);
    const under = block.length > 0 && at.x < right && at.x + at.width > beside.x && at.y >= bottom;
    const cost = [away, under ? 0 : 1, at.y - beside.y, Math.abs(at.x - beside.x)];
    if (best && !nearer(cost, best.cost)) continue;
    if (obstacles.some((o) => crowds(at, o)) || (!!over && others.some((o) => crowds(over, o)))) continue;
    best = { x, y, cost };
  }
  return best!;
};

/**
 * SEAT THE RIGHT-TO-LEFT SETS THIS RUN CREATED, each with what was drawn for it, once everything else on the page is drawn
 * (#6802). They go left of the page's left-to-right sets, the first level with its component and the next beside the block,
 * so no usage or specs sheet drawn later needs their place. A set that was in the file before the run is somebody's to
 * place, and stays.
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
  const sets = stays.filter((c) => (c.type === 'COMPONENT_SET' || c.type === 'COMPONENT') && !isRtlNode(c));
  for (const set of made) {
    const group = withDrawn(set), at = union(group.map(boxOf));
    // Its component: the left-to-right set of that name. A mirrored icon has none, so it goes beside what the page holds.
    // #6822: of several by that name, the ones whose records name their own variants, else the ones Prism3 built: a copy of
    // it, parked far off, sends nothing out to it. Where none can be told apart, all of them.
    const named = sets.filter((c) => c.name === sourceIdOf(setNameOf(set.name ?? '')));
    const self = named.filter(recordsItself), built = self.length ? self : named.filter(prism3Built), own = built.length ? built : named;
    const beside = (own.length ? own : sets).flatMap(withDrawn).map(boxOf);
    // Nothing to go beside: the page holds only what this run made, and the first of it stays where the build put it.
    if (!sets.length) { placed.push(at); obstacles.push(at); continue; }
    // Only its component's row and what Prism3 made say where the sets start: a component of somebody's own, elsewhere on
    // the page, is in the way or isn't, and sends nothing out to it (#6815).
    const row = own.length ? union(own.flatMap(withDrawn).map(boxOf)) : null;
    const inRow = (c: XNode): boolean => !!row && boxOf(c).y < row.y + row.height && boxOf(c).y + boxOf(c).height > row.y;
    const counted = sets.filter((c) => own.includes(c) || (!named.includes(c) && (prism3Built(c) || inRow(c))));
    const edge = union((counted.length ? counted : sets).flatMap(withDrawn).map(boxOf)).x;
    // Beside the block already there, where it lies left of the sets; one that lies anywhere else isn't joined.
    const joins = placed.length > 0 && union(placed).x + union(placed).width + SET_GAP <= edge;
    const to = nearestClear(at, joins ? union(placed) : union(beside), edge, obstacles, joins ? placed : [], old ? null : header);
    for (const n of group) moveOwn(n, to.x - at.x, to.y - at.y);
    const now = { ...at, ...to };
    placed.push(now);
    obstacles.push(now);
  }
};

/**
 * MOVE DOWN WHAT AN UPDATE DREW OVER, `SET_GAP` clear of what it lay under, and past the rest of the block. Each set moves
 * with what was drawn for it, and the header with the set under it; one that nothing lies over stays (#6815). Not for a
 * sheet: those make way for the block, as they do for every set (`settleSheets`). One a
 * designer placed stays, and so does one over something in `stood` that hasn't moved or changed size since. Returns the
 * farthest any moved.
 */
export const settleRtl = (page: { readonly children: readonly unknown[] }, stood?: Stood): number => {
  const all = page.children as readonly XNode[], block = all.filter(isRtlNode);
  const shown = all.filter((n) => n.visible !== false);
  const still = (n: XNode): boolean => { const was = stood?.over.get(n.id ?? ''), b = boxOf(n); return !!was && was.x === b.x && was.y === b.y && was.width === b.width && was.height === b.height; };
  const rest = shown.filter((n) => !block.includes(n) && !isSheetNode(n) && !still(n)).map(boxOf);
  const sets = block.filter((n) => n.type === 'COMPONENT_SET' || n.type === 'COMPONENT').sort((a, b) => (a.y ?? 0) - (b.y ?? 0));
  const units = sets.map((set) => [set, ...block.filter((c) => c !== set && !sets.includes(c) && readTag(c)?.set === set.id)]);
  // The header, and anything whose set is gone, goes with the topmost set.
  const loose = block.filter((n) => !units.some((u) => u.includes(n)));
  if (units[0]) units[0].push(...loose);
  else if (loose.length) units.push(loose);
  let far = 0;
  for (const unit of units) {
    const mine = unit.filter((n) => n.visible !== false).map(boxOf);
    if (!mine.some((b) => rest.some((r) => meets(b, r)))) continue;
    // Once it moves, the rest of the block is in the way too.
    const others = units.filter((u) => u !== unit).flatMap((u) => u.filter((n) => n.visible !== false).map(boxOf));
    const move = (dx: number, dy: number): void => {
      // Every node of the unit, a hidden one too.
      for (const n of unit) {
        const ours = isBlockHeader(n) && whereLeft(n);
        moveOwn(n, dx, dy);
        if (ours) notePlace(n);
      }
    };
    const right = Math.max(...mine.map((b) => b.x + b.width)), top = Math.min(...mine.map((b) => b.y));
    // #6822: a set that grew wider, and meets only what starts past where it ended before, moves left of it rather than under
    // a whole column. Room there is asked of every frame, one already partly under the set included.
    const set = unit[0]!, was = stood?.wide.get(set.id ?? ''), now = boxOf(set);
    const hits = rest.filter((r) => mine.some((b) => meets(b, r)));
    if (was !== undefined && now.width > was && hits.every((r) => r.x >= now.x + was)) {
      const dx = Math.min(...hits.map((r) => r.x)) - SET_GAP - right;
      const there = [...shown.filter((n) => !block.includes(n) && !isSheetNode(n)).map(boxOf), ...others];
      if (!mine.some((b) => there.some((r) => crowds({ ...b, x: b.x + dx }, r)))) { move(dx, 0); continue; }
    }
    let dy = 0;
    for (let hit = true; hit;) {
      hit = false;
      for (const b of mine) for (const r of [...rest, ...others]) {
        if (meets({ ...b, y: b.y + dy }, r)) { dy = r.y + r.height + SET_GAP - top; hit = true; }
      }
    }
    move(0, dy);
    far = Math.max(far, dy);
  }
  return far;
};

/** AFTER AN UPDATE HAS DRAWN: a set that grew can reach a right-to-left set. That one makes room. Returns the names of the sets it moved. */
export const settleRtlAfterUpdate = (page: { readonly children: readonly unknown[] }, stood?: Stood): string[] => {
  if (!rtlMoves(page.children)) return [];
  const sets = (page.children as readonly XNode[]).filter((n) => n.type === 'COMPONENT_SET' && isRtlNode(n));
  const was = sets.map((n) => `${n.x},${n.y}`);
  // CAUGHT: a header left where it was is only off its row.
  try { followHeader(page); } catch { /* stays */ }
  settleRtl(page, stood);
  // #6822: over the block again: with only the topmost of two moved down, it stays over the other.
  try { followHeader(page); } catch { /* stays */ }
  return sets.filter((n, i) => `${n.x},${n.y}` !== was[i]).map((n) => String(n.name));
};
