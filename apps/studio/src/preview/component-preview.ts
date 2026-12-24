/**
 * A FAMILY'S PREVIEW (#5484 round two, PR C; Q-CP10 A): one picture at rest, then its states side by side, with a switch
 * for each set in the family and one for the brand's modes.
 *
 * WHAT IS LEFT OUT WHERE IT WOULD SAY NOTHING. A family of one set has no set switch, a brand with light alone has no mode
 * switch (owner, 2026-12-24), and a set with no states has no row of them.
 *
 * WHO CAN READ IT. Each picture is one image named for its set, and a state's for its state too, so no two share a name.
 * The group is named for the set shown. The switches are radio groups (`choice`) or a select, and a pick redraws the
 * pictures alone, so focus stays on the switch.
 */
import { lastGoodInput, theme } from '../state/store';
import { componentPictures, pictureStates } from '../state/component-pictures';
import { componentsPage, setComponentsPage } from '../state/components-page';
import { entryOf, listNameOf, rootsOf, type GroupRow } from '../state/component-groups';
import type { Catalog } from '../state/component-catalog';
import { glyph, h, hook } from '../shell/dom';
import { choice } from '../ui/lever-kit';
import { pictureStage, showIn, shownModes } from './picture';

/** DRAFT (#5484): the block's words. */
export const PREVIEW_COPY = {
  sets: 'Component',
  modes: 'Mode',
  states: 'States',
  shows: (set: string): string => `Preview of ${set}`,
  state: (set: string, state: string): string => `${set}, ${state}`,
} as const;

/** Icon button opens on its first root, the flush icon button, until the owner says which set stands for it (Q-PIC4,
 *  #6586). */
const HELD = 'Icon button';

/** The set that stands for a family: the one it is named for (Tag for Tag), else the one nothing else in the family nests
 *  (Radio group for Radio). */
export const leadOf = (catalog: Catalog, row: GroupRow): string | undefined => {
  const bare = (x: string): string => x.toLowerCase().replace(/s$/, '');
  const named = row.label === HELD ? undefined : row.ids.find((id) => bare(listNameOf(entryOf(catalog, id)?.name ?? '')) === bare(row.label));
  return named ?? rootsOf(catalog, row.ids)[0] ?? row.ids[0];
};

/** The block for one family, or null where this host draws no pictures. */
export const componentPreview = (catalog: Catalog, row: GroupRow): HTMLElement | null => {
  const lead = leadOf(catalog, row);
  const pictures = componentPictures(lastGoodInput, theme);
  if (!pictures || !lead) return null;
  const nameOf = (id: string): string => { const e = entryOf(catalog, id); return e ? listNameOf(e.name) : id; };
  const el = hook(h('div', 'p3-pv'), 'component-preview');
  el.setAttribute('role', 'group');
  const body = h('div', 'p3-pv-body');
  const modes = shownModes();
  const setNow = (): string => { const s = componentsPage().shown.set; return s && row.ids.includes(s) ? s : lead; };
  const modeNow = (): string => { const m = componentsPage().shown.mode; return modes.some((x) => x.mode === m) ? m! : modes[0]?.mode ?? 'light'; };
  const stages = (): HTMLElement[] => [...body.querySelectorAll<HTMLElement>('.p3-pic')];

  const paint = (): void => {
    const id = setNow();
    el.setAttribute('aria-label', PREVIEW_COPY.shows(nameOf(id)));
    const main = pictureStage(id, nameOf(id), { now: true })!;
    const states = pictureStates(pictures, id);
    const row2 = states.length ? hook(h('ul', 'p3-pv-states'), 'component-preview-states') : null;
    if (row2) {
      row2.setAttribute('aria-label', PREVIEW_COPY.states);
      for (const s of states) {
        const li = h('li', 'p3-pv-state');
        li.dataset.state = s.state;
        li.append(pictureStage(id, PREVIEW_COPY.state(nameOf(id), s.label), { coord: { state: s.state }, now: true, least: 160 })!, h('span', 'p3-pv-word', s.label));
        row2.append(li);
      }
    }
    body.replaceChildren(main, ...(row2 ? [row2] : []));
    showIn(stages(), modeNow());
  };

  const bar = h('div', 'p3-pv-bar');
  if (row.ids.length > 1) {
    const c = choice(PREVIEW_COPY.sets, 'component-preview-set', row.ids.map((id) => ({ v: id, l: nameOf(id) })), (id) => {
      setComponentsPage({ shown: { ...componentsPage().shown, set: id } });
      c.set(id);
      paint();
    });
    c.set(setNow());
    bar.append(c.el);
  }
  const pickMode = (mode: string): void => {
    setComponentsPage({ shown: { ...componentsPage().shown, mode } });
    showIn(stages(), mode);
  };
  if (modes.length === 2) {
    const c = choice(PREVIEW_COPY.modes, 'component-preview-mode', modes.map((m) => ({ v: m.mode, l: m.label })), (mode) => { c.set(mode); pickMode(mode); });
    c.set(modeNow());
    c.el.classList.add('p3-pv-modes');
    bar.append(c.el);
  } else if (modes.length > 2) {
    // Four segments don't fit beside the sets, or at all in a narrow panel, so more than two modes are a small select.
    const wrap = h('div', 'p3-selwrap p3-pv-modes'), sel = hook(h('select', 'p3-select'), 'component-preview-mode');
    sel.setAttribute('aria-label', PREVIEW_COPY.modes);
    for (const m of modes) { const o = h('option', undefined, m.label); o.value = m.mode; sel.append(o); }
    sel.value = modeNow();
    sel.onchange = () => pickMode(sel.value);
    wrap.append(sel, glyph('chev'));
    bar.append(wrap);
  }
  paint();
  el.append(...(bar.children.length ? [bar] : []), body);
  return el;
};
