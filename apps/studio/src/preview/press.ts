/**
 * A PRESS ON THE SAMPLE OPENS ITS SETTING (#5484, owner decision Q-CT9 A).
 *
 * A part of a sample names the one setting it opens, in `data-opens`: a color role (`interactive.primary.fill.hover`), a text
 * size (`type.title.md`), or another control by its hook (`@link-rung-visited`). `settingOf` says which page holds it, and the
 * frame goes there, opens the group it is in and marks its row (`shell/open-setting.ts`).
 *
 * The parts are one Tab stop, a toolbar, with any other button among them (Type's token names, which copy): the arrow keys,
 * Home and End move between them, since a stop for each would put about 45 between the preview's header and what follows. None holds another, so a card's label stands for the card.
 */
import { stepKey } from '../shell/preview';
import type { NewPageKey } from '../shell/pages';

/** What a press does, said on the sample. DRAFT for the owner. */
export const PRESS_SAYS = 'Press a part to open its setting.';

/** Make `n` a part that opens `target`. `name` is what a screen reader says where the part's own words don't say which it is. */
export const opens = <T extends HTMLElement>(n: T, target: string, name?: string): T => {
  n.dataset.opens = target;
  n.setAttribute('role', 'button');
  n.tabIndex = -1;
  if (name) n.setAttribute('aria-label', name);
  return n;
};

/** The page that holds a setting, and how its control or row is found there. */
export const settingOf = (target: string): { readonly page: NewPageKey; readonly sel: string } => {
  if (target.startsWith('@')) {
    const [id, more = ''] = target.slice(1).split(' ');
    const page: NewPageKey = id === 'language-arabic' ? 'brand' : id.startsWith('link-') ? 'interactive' : id.startsWith('gradient') ? 'fills' : 'type';
    return { page, sel: `[data-p3="${id}"]${more}` };
  }
  if (target === 'scrim.default') return { page: 'fills', sel: '[data-p3^="scrim-strength-choice-"][aria-checked="true"]' };   // its strength sets it
  const page: NewPageKey = target.startsWith('type.') ? 'type' : /^(inverse\.)?(interactive|disabled|text\.link)\b/.test(target) ? 'interactive' : 'fills';
  return { page, sel: `[data-role="${target}"]` };
};

/** Drop the key's repeats until it comes up, or another is pressed: the press moves focus to a setting, and a held Enter would
 *  press that too. */
const holdRepeats = (): void => {
  const end = (): void => { window.removeEventListener('keydown', drop, true); window.removeEventListener('keyup', end, true); };
  const drop = (e: KeyboardEvent): void => { if (e.repeat) { e.preventDefault(); e.stopPropagation(); } else end(); };
  window.addEventListener('keydown', drop, true);
  window.addEventListener('keyup', end, true);
};

/** Make the parts in `box` one toolbar, and run `open` with the one pressed. `said` is the line that says what a press does. */
export const pressParts = (box: HTMLElement, name: string, said: HTMLElement | null, open: (part: HTMLElement) => void): void => {
  const parts = [...box.querySelectorAll<HTMLElement>('[data-opens]')];
  if (!parts.length) return;
  box.setAttribute('role', 'toolbar');
  box.setAttribute('aria-label', name);
  if (said) { said.id = 'p3-sample-said'; box.setAttribute('aria-describedby', said.id); }
  const all = [...box.querySelectorAll<HTMLElement>('[data-opens], button')];
  const stop = (n: HTMLElement): void => { for (const p of all) p.tabIndex = p === n ? 0 : -1; };
  stop(parts[0]);
  const inAll = (e: Event): HTMLElement | undefined => all.find((n) => n.contains(e.target as Node));
  const partOf = (e: Event): HTMLElement | null => (e.target as Element).closest<HTMLElement>('[data-opens]');
  box.addEventListener('focusin', (e) => { const n = inAll(e); if (n) stop(n); });
  box.addEventListener('click', (e) => { const p = partOf(e); if (p) { stop(p); open(p); } });
  box.addEventListener('keydown', (e) => {
    const n = inAll(e), p = partOf(e);
    if (!n || e.altKey || e.ctrlKey || e.metaKey) return;
    if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); holdRepeats(); open(p); return; }
    const to = stepKey(all, n, e.key);
    if (to) { e.preventDefault(); to.focus(); }
  });
};
