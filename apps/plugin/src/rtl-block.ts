/**
 * THE RIGHT-TO-LEFT SETS ON A PAGE (#5510 PR 7): a block of their own, below everything else on their component's page,
 * under one header. `seatNewSet` (`canvas-furniture.ts`) gives each new set its place in the block's row; this heads the
 * block and keeps it clear of what is above it.
 */
import { SET_GAP, pageBox } from './write-components';
import { readUpdatesOff } from './updates-off';
import { isRtlName, isRtlNode, RTL_HEADER, seatNewSet, type XNode } from './canvas-furniture';
import { ensureHeaderOver, headerFor, type HeaderPage, type HNode, type PageHeaderApi, type PageHeaderOutcome } from './page-header';

/** The header's words (owner decision Q-RC9 A, 2026-12-24). */
export const RTL_HEADER_COPY = { title: 'Right to left', description: 'For Arabic and other right-to-left pages.', primary: RTL_HEADER };

/** The header over a set a build landed, as `headerFor` finds it, or the block's own for a right-to-left set. Labeling a
 *  page also settles its block: the run may have put a set, a panel or the page's own header where the block was. */
export const headerOver = (defId: string, pageName: string, defs: Parameters<typeof headerFor>[2]): ReturnType<typeof headerFor> => {
  const own = isRtlName(defId)
    ? { key: `${pageName}\u0000${RTL_HEADER}`, label: (api: PageHeaderApi, page: HeaderPage) => ensureHeaderOver(api, page, RTL_HEADER, RTL_HEADER_COPY, () => (page.children as readonly HNode[]).filter((n) => isRtlNode(n as XNode))) }
    : headerFor(defId, pageName, defs, (n) => isRtlNode(n as XNode));
  return own && { key: own.key, label: async (api, page): Promise<PageHeaderOutcome> => { const o = await own.label(api, page); settleRtl(page, o.status === 'placed'); return o; } };
};

/** SEAT WHAT A DEF BUILT AS COMPONENTS OF THEIR OWN (`names`): a mirrored icon in the block's row, as a set is; and the first
 *  left-to-right ones on a page that held only the block, put right of it by the executor, at the block's left edge
 *  instead, which `settleRtl` then moves down. On a page with no right-to-left node nothing moves. */
export const seatLoose = (page: { readonly children: readonly unknown[] }, defId: string, names: readonly string[]): void => {
  const kids = page.children as readonly XNode[], built = kids.filter((n) => n.type === 'COMPONENT' && names.includes(n.name ?? ''));
  if (isRtlName(defId)) { for (const n of built) seatNewSet(n, defId); return; }
  const block = kids.filter(isRtlNode);
  if (!block.length || !built.length || block.length + built.length < kids.length) return;
  const dx = Math.min(...block.map((n) => n.x ?? 0)) - Math.min(...built.map((n) => n.x ?? 0));
  for (const n of built) n.x = (n.x ?? 0) + dx;
};

/**
 * MOVE THE BLOCK DOWN, WHOLE, UNTIL NOTHING ELSE ON THE PAGE IS UNDER IT, `SET_GAP` clear. `room` is for a run
 * that just drew a header: the block then goes under everything. Without it only a real overlap moves the block, so one a
 * designer placed stays there.
 */
export const settleRtl = (page: { readonly children: readonly unknown[] }, room = false): number => {
  const shown = (page.children as readonly XNode[]).filter((n) => n.visible !== false);
  const block = shown.filter(isRtlNode), box = (n: XNode) => pageBox(n as Parameters<typeof pageBox>[0]);
  const rest = shown.filter((n) => !block.includes(n)).map(box), mine = block.map(box);
  // From the block's own top, which is its header's.
  const top = Math.min(...mine.map((b) => b.y));
  let dy = 0;
  for (let hit = true; hit;) {
    hit = false;
    for (const b of mine) for (const r of rest) {
      const over = r.y + r.height + (room ? SET_GAP : 0) - (b.y + dy);
      if (over > 0 && r.y < b.y + dy + b.height && (room || (r.x < b.x + b.width && r.x + r.width > b.x))) { dy = r.y + r.height + SET_GAP - top; hit = true; }
    }
  }
  // Every node of the block, a hidden one too: it moves as one.
  if (dy) for (const n of (page.children as readonly XNode[]).filter(isRtlNode)) n.y = (n.y ?? 0) + dy;
  return dy;
};

/** Whether the block may move to make room: not while one of its sets has its updates off, which holds it still (#2956). */
export const rtlMoves = (kids: readonly unknown[]): boolean => !(kids as readonly XNode[]).some((k) => k.type === 'COMPONENT_SET' && readUpdatesOff(k) && isRtlNode(k));
/** AFTER AN UPDATE HAS DRAWN: a set that grew, or its new usage panel, can reach the block below it. The block makes room, as
 *  the sets beside a panel do (#6414). Returns the names of the sets it moved. */
export const settleRtlAfterUpdate = (page: { readonly children: readonly unknown[] }): string[] =>
  rtlMoves(page.children) && settleRtl(page) ? (page.children as readonly XNode[]).filter((n) => n.type === 'COMPONENT_SET' && isRtlNode(n)).map((n) => String(n.name)) : [];
