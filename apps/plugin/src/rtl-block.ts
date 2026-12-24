/**
 * THE RIGHT-TO-LEFT SETS ON A PAGE (#5510 PR 7): a block of their own, below everything else on their component's page,
 * under one header. `seatNewSet` (`canvas-furniture.ts`) gives each new set its place in the block's row; this heads the
 * block and keeps it clear of what is above it.
 */
import { SET_GAP, pageBox } from './write-components';
import { isRtlName, isRtlNode, RTL_HEADER, type XNode } from './canvas-furniture';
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

/**
 * MOVE THE BLOCK DOWN, WHOLE, UNTIL NOTHING ELSE ON THE PAGE IS UNDER IT, `SET_GAP` clear. `room` is for a run
 * that just drew a header: the block then goes under everything. Without it only a real overlap moves the block, so one a
 * designer placed stays there.
 */
export const settleRtl = (page: { readonly children: readonly unknown[] }, room = false): number => {
  const shown = (page.children as readonly XNode[]).filter((n) => n.visible !== false);
  const block = shown.filter(isRtlNode), box = (n: XNode) => pageBox(n as Parameters<typeof pageBox>[0]);
  const rest = shown.filter((n) => !block.includes(n)).map(box), mine = block.map(box);
  let dy = 0;
  for (let hit = true; hit;) {
    hit = false;
    for (const b of mine) for (const r of rest) {
      const over = r.y + r.height + (room ? SET_GAP : 0) - (b.y + dy);
      if (over > 0 && r.y < b.y + dy + b.height && (room || (r.x < b.x + b.width && r.x + r.width > b.x))) { dy += r.y + r.height + SET_GAP - (b.y + dy); hit = true; }
    }
  }
  // Every node of the block, a hidden one too: it moves as one.
  if (dy) for (const n of (page.children as readonly XNode[]).filter(isRtlNode)) n.y = (n.y ?? 0) + dy;
  return dy;
};
