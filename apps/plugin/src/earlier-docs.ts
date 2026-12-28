/**
 * EARLIER DOCS ON A COMPONENT'S PAGE (#4488, Q4488.6 A): the one frame that holds what somebody changed by hand, once its
 * sheet is drawn again. A drawing goes in whole, as they left it: its layers, its notes, its links and its name. Nothing in it is
 * read as Prism3's again, and Clean up offers the frame's drawings to remove. The style guides have theirs on their own pages.
 *
 * It is a plain frame with a title, at the bottom of the page, and it moves only when a sheet reaches it (`settleEarlier`).
 */
import type { PNode, PanelApi } from './doc-panel';
import { EARLIER_KEY, SHEET_BELOW, isEarlierDocs } from './sheet-place';
import { BOLD, solid } from './file-components';

/** DRAFT wording, the style guides' own title. */
export const EARLIER_NAME = 'Earlier docs';
const TITLE = 'Earlier docs title';
const num = (v: unknown): number => Number(v ?? 0);

/** Put `n` in its page's Earlier docs, which is made where the page has none. */
export const keepEarlier = async (api: Pick<PanelApi, 'createFrame' | 'createText' | 'loadFontAsync'>, page: { readonly children: readonly unknown[]; appendChild(c: unknown): void }, n: PNode): Promise<void> => {
  let frame = (page.children as readonly PNode[]).find(isEarlierDocs);
  if (!frame) {
    const kids = (page.children as readonly PNode[]).filter((c) => !c.removed && c.visible !== false && c !== n);
    let font = true;
    try { await api.loadFontAsync(BOLD); } catch { font = false; }
    frame = api.createFrame();
    frame.name = EARLIER_NAME;
    frame.fills = [];
    frame.clipsContent = false;
    frame.layoutMode = 'VERTICAL';
    frame.itemSpacing = SHEET_BELOW;
    frame.layoutSizingHorizontal = 'HUG';
    frame.layoutSizingVertical = 'HUG';
    page.appendChild(frame);
    frame.x = kids.length ? Math.min(...kids.map((c) => num(c.x))) : 0;
    frame.y = kids.length ? Math.max(...kids.map((c) => num(c.y) + num(c.height))) + SHEET_BELOW : 0;
    frame.setSharedPluginData?.('prism3', EARLIER_KEY, String(frame.id));
    if (font) {
      const t = api.createText();
      t.name = TITLE;
      t.fontName = { ...BOLD };
      t.characters = EARLIER_NAME;
      t.fontSize = 48;
      t.fills = solid('#767676');
      frame.appendChild?.(t);
    }
  }
  frame.appendChild?.(n);
};
const isTitle = (c: PNode): boolean => c.type === 'TEXT' && c.name === TITLE;
/** The drawings in Earlier docs among `frames`, which a search for the frames found. */
export const earlierIn = (frames: readonly PNode[]): PNode[] => frames.filter(isEarlierDocs).flatMap((f) => (f.children ?? []).filter((c) => !isTitle(c)));
/** Take a page's Earlier docs off once Clean up has emptied it: nothing is left in it but its title, as Prism3 wrote it. */
export const dropEarlier = (page: { readonly children: readonly unknown[] }): void => {
  for (const f of (page.children as readonly PNode[]).filter(isEarlierDocs)) if ((f.children ?? []).every((c) => isTitle(c) && c.characters === EARLIER_NAME)) f.remove?.();
};
