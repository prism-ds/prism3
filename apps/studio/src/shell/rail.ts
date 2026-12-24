/**
 * The left rail (#2909 IA v2 phase 1; the owner's decisions of 2026-10-24 on the round-3 wireframe, and the round-4
 * wireframe's drafts): a 60px column of tiles, each its icon over a one-word label, the pattern Figma's own left rail
 * uses. On both hosts since phase 2 (Q2909.9 A): the web's rail holds Theme, Components and Export (`railAreas`), with
 * Help and Appearance at its foot and no Minimize.
 *
 * WHAT IT HOLDS, top to bottom:
 *   · the product mark (the logo; its name is the mark's accessible name), then a divider (the owner's R1, #5135,
 *     2026-12-07), which hides with the logo when the rail is short of room;
 *   · the four areas, Theme · Components · Documentation · Export (`RAIL_AREAS`, `pages.ts`), each a place the panel
 *     opens: the area's current tile carries `aria-current="page"`, and `chrome.css` draws it selected (R1);
 *   · at the foot, over its divider, the plugin's Agent toggle (`pinned`, #5866, the owner, 2026-12-22), which never folds;
 *   · after the divider, the nodes the frame places: Minimize's slot (the plugin's own entry mounts Minimize
 *     there, as it does the Agent toggle, `apps/plugin/src/agent-link-ui.ts`),
 *     Help (the old bar's Docs, renamed so it does not collide with Documentation) and Appearance (the old bar's Theme
 *     menu, renamed so it does not collide with the Theme area). The three draw their icon alone, no label: the owner's
 *     #3083 decision of 2026-10-28; each keeps its name and its tooltip.
 *   · at the foot's end, the More tile (#5095 S2, the owner's O1 A, 2026-12-08): drawn only when the rail is folded, below.
 * Update file is not a rail item: it is the top bar's one global action (Q668 A).
 *
 * FITTING A SHORT WINDOW, measured, not a breakpoint (`fit`): with the logo shown and the foot unfolded, does the column
 * overflow? If it does, the foot folds first: Minimize (the plugin's, since #2075 S2), Help, Report a problem and
 * Appearance hide and one "More" tile, whose menu holds the same, takes their place (O1 A; "More" approved by the owner, 2026-12-08). If the folded column still
 * overflows, the Agent toggle drops its word (#5866, Q5866.3 A), and only then does the logo hide too (Q2995.2 A). Last, the
 * area tiles tighten, 53 to 45px each with 20px icons (#5563 R6 A): seven areas need it below 466px. Every area
 * keeps its labeled tile at every height. At heights where the rail fits unfolded, nothing changes.
 *
 * HOW IT TALKS TO THE REST: a tile click calls `go(area)`, which the frame turns into a page change; the frame calls
 * `paint(area)` after every render. Nothing here names a legacy repaint tier (`test-shell-imports.ts`).
 *
 * KEYBOARD: the rail is a `nav` landmark ("Areas") of plain buttons in the tab order. Arrow Up and Arrow Down move
 * between the area tiles, Home and End to the first and the last, as a toolbar of tiles would.
 *
 * The labels and icons are the owner's (Chunk 2, 2026-10-24: Q2909.19 A icons, Q2909.20 A labels). The rail keeps its
 * labels at 380 (Q2909.16 A), the areas' tiles; the foot's draw none (#3083). Its tile states are the owner's R1 (#5135,
 * 2026-12-07), which replaced Q2909.24 A's `fill-2` selected fill: a blue tint, a blue icon and a bold label.
 */
import type { AreaId, RailArea } from './pages';
import { glyph, h, hook, tile } from './dom';
import { must } from '../must';

export type Rail = {
  readonly node: HTMLElement;
  /** Mark `area` as the current one. */
  /** `held`: every area but Start is held (an empty file, #5345 1b). */
  readonly paint: (area: AreaId | null, held?: boolean) => void;
};

/** Mount the rail. `areas` is the host's areas, in order (`railAreas`); `foot` is the frame's own nodes for the rail's
 *  foot, in order (the plugin's Minimize slot, Help, Appearance). */
export const mountRail = (opts: {
  readonly logo: HTMLElement; readonly areas: readonly RailArea[]; readonly go: (area: AreaId) => void; readonly foot: readonly HTMLElement[];
  /** #5866: the plugin's Agent toggle's slot, over the foot's divider. It never folds: a short window drops its word. */
  readonly pinned?: HTMLElement | null;
  /** #5095 S2 (O1 A): the foot's nodes that fold into `more` when the rail is short of room, and the More tile itself.
   *  `onFold` runs when the fold changes, so the frame can close a menu whose tile just hid. */
  readonly fold?: { readonly folds: readonly HTMLElement[]; readonly more: HTMLElement; readonly onFold: (folded: boolean) => void };
}): Rail => {
  const RAIL_AREAS = opts.areas;
  const node = hook(h('nav', 'p3-rail'), 'rail');
  node.setAttribute('aria-label', 'Areas');
  const mark = hook(h('div', 'p3-rail-mark'), 'rail-mark');
  mark.setAttribute('role', 'img');
  mark.setAttribute('aria-label', 'Prism3');
  opts.logo.setAttribute('aria-hidden', 'true');
  mark.append(opts.logo);
  const tiles = RAIL_AREAS.map((a) => {
    const { btn, mark: m, tip } = tile(`rail-${a.id}`, a.label);
    btn.classList.add('p3-rail-tile');
    btn.setAttribute('aria-label', a.name);
    // #3553 Q-UI13 A: an area tile shows its label at every width, so it draws no tooltip repeating it (after a click it
    // stayed under the resting pointer, over the page's first line). The foot's label-less tiles keep theirs.
    tip.remove();
    m.append(glyph(a.glyph));
    btn.onclick = () => opts.go(a.id);
    return btn;
  });
  const areas = hook(h('div', 'p3-rail-areas'), 'rail-areas');
  areas.append(...tiles);
  areas.addEventListener('keydown', (e) => {
    const i = tiles.indexOf(e.target as HTMLButtonElement);
    if (i < 0) return;
    const to = e.key === 'ArrowDown' ? tiles[(i + 1) % tiles.length] : e.key === 'ArrowUp' ? tiles[(i - 1 + tiles.length) % tiles.length]
      : e.key === 'Home' ? tiles[0] : e.key === 'End' ? tiles[tiles.length - 1] : null;
    if (!to) return;
    e.preventDefault();
    to.focus();
  });
  const foot = hook(h('div', 'p3-rail-foot'), 'rail-foot');
  foot.append(...(opts.pinned ? [opts.pinned] : []), h('span', 'p3-rail-div'), ...opts.foot);
  if (opts.fold) {
    for (const n of opts.fold.folds) n.classList.add('p3-rail-folds');
    opts.fold.more.classList.add('p3-rail-more');
    foot.append(opts.fold.more);
  }
  node.append(mark, h('span', 'p3-rail-div'), areas, foot);
  // The owner's Q2995.2 A: below the height the rail needs (420px is the plugin's least), the logo hides, so every
  // area keeps its label inside the window. #5095 S2 (O1 A): the foot folds into More first; #5866: then the Agent toggle's
  // word goes; then the logo hides; and #5563 R6 A: last, the area tiles tighten. Measured, not a breakpoint: in each state, does the column overflow?
  const over = (): boolean => node.scrollHeight > node.clientHeight + 0.5;
  let folded = false;
  const fit = (): void => {
    const was = folded;
    if (PRISM3_HOST === 'figma' && typeof PRISM3_DEV === 'boolean' && PRISM3_DEV) node.classList.remove('p3-remap-tight');
    delete node.dataset.tight;
    delete node.dataset.wordless;
    delete node.dataset.folded;
    folded = false;
    if (over() && opts.fold) { node.dataset.folded = 'true'; folded = true; }
    if (over() && opts.pinned) node.dataset.wordless = 'true';
    if (over()) node.dataset.tight = 'true';
    if (PRISM3_HOST === 'figma' && typeof PRISM3_DEV === 'boolean' && PRISM3_DEV && over()) node.classList.add('p3-remap-tight');   // only a seventh area needs it, so a release drops the step
    if (!opts.fold || folded === was) return;
    // A tile that just hid cannot hold focus: it moves to the tile that now stands for it.
    const active = document.activeElement;
    const from = folded ? opts.fold.folds : [opts.fold.more];
    const to = folded ? opts.fold.more : opts.fold.folds[opts.fold.folds.length - 1];
    opts.fold.onFold(folded);
    if (active && to && from.some((n) => n.contains(active))) (to.matches('.p3-tile') ? to : to.querySelector<HTMLElement>('.p3-tile'))?.focus();
  };
  // The areas too: a home hides them, and leaving it brings them back in a rail whose own box has not changed.
  const ro = new ResizeObserver(fit);
  ro.observe(node);
  ro.observe(areas);
  const paint = (area: AreaId | null, held = false): void => {
    RAIL_AREAS.forEach((a, i) => {
      const tile = must(tiles[i], `the ${a.id} tile`);
      if (a.id === area) tile.setAttribute('aria-current', 'page');
      else tile.removeAttribute('aria-current');
      // #5345 1b (Q5345.6 A): on an empty file every area but Start is held, in the tab order and out of reach.
      if (held && a.id !== 'start') tile.setAttribute('aria-disabled', 'true'); else tile.removeAttribute('aria-disabled');
    });
  };
  return { node, paint };
};
