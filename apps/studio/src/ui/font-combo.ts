/**
 * The font type-ahead (#113): a text field that, in the plugin, filters the fonts this Figma can load. Type's Add font
 * family and Languages' Arabic font draw the same one (#5510). It is page DOM rather than a datalist, so it scrolls and
 * themes in Figma's iframe. A hint, not a constraint: a name off the list still commits. With no fonts to list (the web,
 * until this computer's are asked for, #5484) the field stays a plain text field.
 */
import { h, hook } from '../shell/dom';
import { localFonts } from '../state/local-fonts';

export type FontCombo = {
  readonly el: HTMLElement;
  /** Offer the list a key press. True when the list took it, so the page prevents the default and does nothing else. */
  readonly key: (e: KeyboardEvent) => boolean;
};

/** Wrap `input`. `list` and `option` are the hooks; `picked` hears a name taken from the list. */
export const fontCombo = (input: HTMLInputElement, fonts: readonly string[], o: { id: string; list: string; option: string; label?: string; picked?: (name: string) => void }): FontCombo => {
  const combo = h('div', 'p3-combo');
  combo.append(input);
  if (!fonts.length) return { el: combo, key: () => false };
  const list = hook(h('div', 'p3-combo-list'), o.list);
  list.id = `${o.id}-list`;
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', o.label ?? 'Font families this Figma can load');
  list.hidden = true;
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  let shown: string[] = [];
  let active = -1;
  const optId = (i: number): string => `${o.id}-o${i}`;
  const setActive = (i: number): void => {
    const rows = [...list.children] as HTMLElement[];
    if (active >= 0 && rows[active]) rows[active].setAttribute('aria-selected', 'false');
    active = i;
    if (i < 0) { input.removeAttribute('aria-activedescendant'); return; }
    const row = rows[i];
    if (!row) return;
    row.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', optId(i));
    row.scrollIntoView({ block: 'nearest' });
  };
  const close = (): void => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); setActive(-1); };
  const open = (): void => {
    if (!shown.length) { close(); return; }
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    list.scrollIntoView({ block: 'nearest' });   // a field near the pane's end opens its list below the fold
  };
  const take = (name: string): void => { input.value = name; close(); o.picked?.(name); };
  const paint = (q: string): void => {
    const needle = q.trim().toLowerCase();
    const pre: string[] = [], mid: string[] = [];
    for (const name of fonts) {
      if (!needle) { pre.push(name); continue; }
      const at = name.toLowerCase().indexOf(needle);
      if (at === 0) pre.push(name); else if (at > 0) mid.push(name);
    }
    shown = pre.concat(mid);
    list.replaceChildren(...shown.map((name, i) => {
      // textContent, never innerHTML: these names are the host's.
      const row = hook(h('div', 'p3-combo-opt', name), o.option);
      row.id = optId(i);
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', 'false');
      // mousedown, not click: the field's blur closes the list before a click lands.
      row.onmousedown = (e) => { e.preventDefault(); input.focus(); take(name); };
      return row;
    }));
    active = -1;
  };
  input.addEventListener('input', () => { paint(input.value); open(); });
  input.addEventListener('focus', () => { paint(input.value); open(); });
  input.addEventListener('blur', () => close());
  // A press on the list's own edge keeps the field focused, so it neither closes the list nor commits a half-typed name.
  list.addEventListener('mousedown', (e) => e.preventDefault());
  combo.append(list);
  return {
    el: combo,
    key: (e) => {
      const isOpen = !list.hidden;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!isOpen) { paint(input.value); open(); if (shown.length) setActive(0); return true; }
        if (!shown.length) return true;
        setActive(e.key === 'ArrowDown' ? (active + 1) % shown.length : (active <= 0 ? shown.length - 1 : active - 1));
        return true;
      }
      if (e.key === 'Escape') { if (!isOpen) return false; close(); return true; }
      if (e.key === 'Enter' && isOpen && active >= 0 && shown[active]) { take(shown[active]); return true; }
      if ((e.key === 'Tab' || e.key === 'Enter') && isOpen) close();
      return false;
    },
  };
};

/** What a font field lists: the fonts this Figma can load, or, on the web, this computer's once asked for (#5484). */
export const comboFonts = (host: readonly string[]): { names: readonly string[]; label?: string } =>
  host.length ? { names: host } : { names: localFonts(), label: LOCAL_FONTS_COPY.listName };
/** #5484 (Q-CT27 A): every string here is a DRAFT, pending the owner's approval. */
export const LOCAL_FONTS_COPY = {
  ask: 'Show fonts on this computer',
  asking: 'Waiting for the browser to share its fonts.',
  listName: 'Fonts on this computer',
  listed: (n: number): string => `${n.toLocaleString('en-US')} ${n === 1 ? 'font' : 'fonts'} on this computer listed. The list stays in this browser.`,
  refused: 'The browser didn’t share its fonts. Type the name instead.',
} as const;
