/**
 * The style guides' options (H4–H9), behind Options on Docs' Style guides row (#4882, Q-DX1 A). Until the page became one
 * list this file was a page of its own, with a tree and a run; the choice is now the row's (`documentation.ts`) and the run
 * is Update file's.
 *
 * Each option is saved as it changes, and the sheets already drawn are drawn again with it (`withOption`). #4488's next
 * sheets fix several of these, and the ones no sheet reads then go (Q-DX6 A).
 *
 * Copy: approved by the owner (H4–H10), or shipped. Classes take the `p3-` scope; state is in ARIA attributes.
 */
import type { StyleGuideCatalog, StyleGuideKind } from '../../../plugin/src/messages';
import { guidesChoiceOf, hasLengths, kindsOf, type PageOptions, type SavedStyleGuide } from '../state/style-guides';
import { glyph, h, hook, switchEl } from './dom';

/** The options, for the kinds of table the file keeps, or every kind while it keeps none. `save` is told the whole set. */
export const guideOptions = (cat: StyleGuideCatalog | null, rec: SavedStyleGuide, off: string | null, save: (opt: PageOptions) => void): HTMLElement => {
  const opt = rec.opt;
  const put = (key: keyof PageOptions, v: unknown): void => save({ ...opt, [key]: v } as PageOptions);
  const sw = (key: keyof PageOptions, label: string): HTMLElement => {
    const s = switchEl(`sg-opt-${kebab(String(key))}`, label, (on) => put(key, on));
    s.el.dataset.key = String(key);
    s.el.disabled = off !== null;
    s.set(opt[key] === true);
    return s.el;
  };
  const select = (role: string, key: keyof PageOptions, label: string, opts: readonly (readonly [string, string])[]): HTMLElement => {
    const wrap = h('div', 'p3-selwrap');
    const s = hook(h('select', 'p3-select'), role);
    s.setAttribute('aria-label', label);
    s.dataset.key = role;
    for (const [v, l] of opts) { const o = h('option', undefined, l); o.value = v; s.append(o); }
    s.value = String(opt[key]);
    s.onchange = () => put(key, s.value);
    wrap.append(s, glyph('chev'));
    return wrap;
  };
  const seg = (key: keyof PageOptions, opts: readonly (readonly [string, string])[], label: string): HTMLElement =>
    segment(`sg-opt-${kebab(String(key))}`, label, opts, String(opt[key]), (v) => put(key, v)).el;
  const lever = (label: string, ctl: HTMLElement, hint = '', wide = false): HTMLElement => {
    const el = h('div', wide ? 'p3-sg-lever p3-sg-lever-wide' : 'p3-sg-lever');
    el.append(h('span', 'p3-sg-lever-name', label), ctl);
    if (hint) el.append(h('p', 'p3-sub p3-sg-hint', hint));
    return el;
  };
  const grp = (role: string, title: string, levers: HTMLElement[]): HTMLElement => {
    const g = hook(h('div', 'p3-sg-ogroup'), role);
    g.append(h('h3', 'p3-sg-ogroup-title', title), ...levers);
    return g;
  };
  const body = hook(h('fieldset', 'p3-sg-plain'), 'sg-options');
  body.setAttribute('aria-label', 'Style guide options');
  body.disabled = off !== null;
  if (off) body.title = off;
  const c = cat ? guidesChoiceOf(cat, rec) : null;
  const kept = cat ? cat.tables.flatMap((t, i) => (c!.choice !== 'chosen' || c!.list.includes(t.key) ? [i] : [])) : [];
  const k = cat ? kindsOf(cat, new Set(kept)) : new Set<StyleGuideKind>();
  body.append(grp('sg-group-all', 'All tables', [
    lever('Table header', seg('header', [['dark', 'Dark'], ['light', 'Light']], 'Table header'), 'The header row’s fill.'),
    lever('Aliases', sw('aliases', 'Aliases'), 'Show the variable each value aliases, as a chip beside it.'),
    lever('Description', sw('description', 'Description'), 'Adds each variable’s description to its row.'),
    // DRAFT for the owner (#2372): the label, the two choices' wording and the placement.
    lever('Token names', seg('tokenNames', [['full', 'Full path'], ['short', 'Short']], 'Token names'), 'Full path prints each variable’s whole name, as its alias chips do. Short drops the part the table’s title already names.'),
    lever('Name cell', sw('nameCell', 'Name cell'), 'Adds a name you can edit to each row, such as “Text Primary”. A rerun keeps your edits.'),
    ...(hasLengths(k) ? [lever('REM', sw('rem', 'REM'), 'Shows each length in REM too, in its own cell, at a 16px base.')] : []),
  ]));
  if (k.has('color')) body.append(grp('sg-group-color', 'Color', [
    lever('Color value', select('sg-opt-value-format', 'valueFormat', 'Color value', [['hex', 'Hex'], ['rgba', 'RGB-A'], ['hsl', 'HSL'], ['hsb', 'HSB']]),
      'How each value cell prints the color. A translucent hex adds its alpha as a percentage.', true),
    lever('Color sample', select('sg-opt-color-sample', 'colorSample', 'Color sample', [['auto', 'From each token’s role'], ['default', 'Generic'], ['text', 'Text'], ['border', 'Border'], ['icon', 'Icon'], ['transparency', 'Transparency']]),
      'By default a text role draws “Aa”, a border role an outline, an icon role a diamond, and a translucent value a checkerboard.', true),
  ]));
  if (k.has('dimension')) body.append(grp('sg-group-dimension', 'Spacing and size', [
    lever('Dimension display', seg('dimensionDisplay', [['filled', 'Filled bar'], ['line', 'Bracket']], 'Dimension display'), 'One style for every dimension row, drawn at its value. A radius draws a rounded corner either way.'),
  ]));
  if (k.has('font')) body.append(grp('sg-group-font', 'Font variables', [
    lever('Font sample', select('sg-opt-font-sample', 'fontSample', 'Font sample', [['auto', 'From each variable’s kind'], ['generic', 'Generic'], ['family', 'Family'], ['size', 'Size'], ['weight', 'Weight'], ['letterSpacing', 'Letter spacing'], ['lineHeight', 'Line height']]),
      '“Abc 123” with one property bound to the variable. By default each variable binds the property it is for.', true),
  ]));
  if (k.has('text')) body.append(grp('sg-group-text', 'Text styles', [
    lever('Paragraph spacing', sw('paragraphSpacing', 'Paragraph spacing')),
    lever('Text decoration', sw('textDecoration', 'Text decoration')),
  ]));
  return body;
};

/** A segmented choice, one of `opts`, each its value and its label. The arrow keys move and pick, as a radio group's do. */
export const segment = <T extends string>(role: string, label: string, opts: readonly (readonly [T, string])[], cur: T | null, set: (v: T) => void): { readonly el: HTMLElement; readonly paint: (cur: T | null, off: string | null) => void } => {
  const el = hook(h('div', 'p3-seg p3-choice'), role);
  el.setAttribute('role', 'radiogroup');
  el.setAttribute('aria-label', label);
  let now = cur;
  const btns = opts.map(([v, l]) => {
    const b = hook(h('button', 'p3-seg-tab', l), `${role}-${v}`);
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.key = `${role}=${v}`;
    b.dataset.label = l;   // the bold width every option reserves (#3115)
    b.onclick = () => { if (now !== v) set(v); };
    return b;
  });
  el.addEventListener('keydown', (e) => {
    const i = btns.indexOf(e.target as HTMLButtonElement);
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (i < 0 || !step) return;
    e.preventDefault();
    const to = btns[(i + step + btns.length) % btns.length];
    to.focus();
    to.click();
  });
  const paint = (c: T | null, off: string | null): void => {
    now = c;
    btns.forEach((b, i) => {
      const on = opts[i][0] === c;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on || (c === null && i === 0) ? 0 : -1;
      b.disabled = off !== null;
      if (off) b.title = off; else b.removeAttribute('title');
    });
  };
  el.append(...btns);
  paint(cur, null);
  return { el, paint };
};

/** A hook's spelling of an option key: `nameCell` → `name-cell`. */
const kebab = (k: string): string => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
