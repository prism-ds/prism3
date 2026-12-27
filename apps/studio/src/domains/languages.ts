/**
 * Brand › Languages (#5510, PR 11a; owner decisions L1 to L10, all A, 2026-12-22): Latin always on, a check for Arabic,
 * and, while it is on, the font Arabic text uses. The right-to-left component list joins with PR 11b.
 *
 * Built like Modes above it, from the same check rows, and drawn by the Brand page (`domains/brand.ts`), which owns the
 * redraw, the open confirm and the refusal mark. Every write goes through `state/languages-input.ts`.
 */
import { ARABIC_FONT, arabic, arabicOwn, rtlListed, setArabicFont, setArabicOff, setArabicOn } from '../state/languages-input';
import { arabicLabelWarning } from '../state/engine-warnings';
import { glyph, h, hook } from '../shell/dom';
import { checkRow, inlineConfirm, leverBlock, setText, stateLine, subLine, textField, type LeverBlock } from '../ui/lever-kit';
import { fontCombo } from '../ui/font-combo';
import { faceStatus, type HostFonts } from '../ui/fonts';

/** The section's copy, the approved wireframe's. Its mentions of components wait for PR 11b, except in the turn-off
 *  question of a brand that already lists some. */
export const LANGUAGES_COPY = {
  label: 'Languages on',
  latin: 'Latin',
  latinNote: 'Always on: the brand’s own type.',
  arabic: 'Arabic',
  arabicNote: 'Right to left, with its own font and sizes.',
  fontLabel: 'Arabic font',
  fontTip: 'Every text style uses it for Arabic, except code.',
  sizes: 'Sizes, line heights and weights come from Prism3. To change one, edit the brand’s design.md.',
  own: (list: string): string => `Set in design.md: ${list}`,
  ownRest: 'The rest come from Prism3.',
  missingFigma: (font: string): string => `Not in this Figma: ${font}. Arabic text can’t show until it’s installed.`,
  missingWeb: (font: string): string => `Not installed on this device: ${font}. The brand still saves it.`,
  offTitle: (n: number): string => `Turn off Arabic: drops ${n} settings`,
  offFont: (font: string): string => `Arabic font: ${font}`,
  offLatin: 'After the next update, text set to Arabic uses the brand’s Latin font.',
  offAgain: `Turning Arabic on again starts from ${ARABIC_FONT}.`,
  offRtl: (list: string): string => `Right-to-left components: ${list}`,
  offAgainBare: `Turning Arabic on again starts from ${ARABIC_FONT}, with no components.`,
  off: 'Turn off Arabic',
} as const;

/** What design.md sets for Arabic beside the font, in words ("1 size, 2 line heights"), or none. */
export const ownWords = (): string => {
  const n = arabicOwn();
  return ([[n.sizes, 'size'], [n.lineHeights, 'line height'], [n.weights, 'weight']] as const)
    .filter(([k]) => k).map(([k, one]) => `${k} ${one}${k === 1 ? '' : 's'}`).join(', ');
};

/** The listed right-to-left components by name ("Text field, Checkbox group"), or none. */
export const rtlWords = (): string => rtlListed().map((id) => `${id[0].toUpperCase()}${id.slice(1).replace(/-/g, ' ')}`).join(', ');

export type LanguagesHost = {
  readonly fonts: () => HostFonts;
  /** The engine's notes on the brand as built. */
  readonly notes: () => readonly string[];
  /** Run a write that returns the engine's refusal or null: the page rebuilds, or marks the lever `key` refused. */
  readonly commit: (key: string, write: () => string | null) => void;
  /** Whether the confirm for turning Arabic off is open, and opening or closing it. */
  readonly asking: boolean;
  readonly ask: (open: boolean) => void;
  /** Where focus returns when the confirm closes. */
  readonly back: () => HTMLElement | null;
};

type Drawn = { block: LeverBlock; keys: readonly string[]; sync: () => void };

export const languagesRow = (o: LanguagesHost): { nodes: HTMLElement[]; drawn: Drawn[] } => {
  const C = LANGUAGES_COPY;
  const b = leverBlock('typography.scripts', { label: C.label, group: true });
  const list = h('div', 'p3-checks');
  let asked: HTMLElement | null = null;   // the turn-off question's font line, which follows a font changed while it is open
  const latin = hook(h('div', 'p3-check p3-check-fixed'), 'language-latin');
  const box = h('span', 'p3-check-box');
  box.setAttribute('aria-hidden', 'true');
  box.append(glyph('check'));
  const text = h('span', 'p3-check-text');
  text.append(h('span', 'p3-check-name', C.latin), h('span', 'p3-check-note', C.latinNote));
  latin.append(box, text);
  const turnOff = (): void => o.commit('typography.scripts', setArabicOff);
  const row = checkRow('p3-language-arabic', 'language-arabic', C.arabic, (on) => {
    if (on) o.commit('typography.scripts', setArabicOn);
    else if (ownWords() || rtlWords()) o.ask(true);   // it asks only when settings design.md made go with it
    else turnOff();
  });
  list.append(latin, row.el);
  b.ctl.append(list);
  const drawn: Drawn[] = [{ block: b, keys: ['typography.scripts'], sync: () => {
    row.set(!!arabic(), C.arabicNote);
    if (asked && arabic()) setText(asked, C.offFont(arabic()!.font));
  } }];
  const nodes = [b.el];
  if (!arabic()) return { nodes, drawn };

  if (o.asking) {
    const items = [C.offFont(arabic()!.font), ...(ownWords() ? [C.own(ownWords())] : []), ...(rtlWords() ? [C.offRtl(rtlWords())] : [])];
    const ul = hook(h('ul', 'p3-confirm-list'), 'language-off-drops');
    for (const d of items) ul.append(h('li', undefined, d));
    asked = ul.firstElementChild as HTMLElement;
    b.ctl.append(inlineConfirm('language-off-confirm', {
      title: C.offTitle(items.length), body: [ul, C.offLatin, rtlWords() ? C.offAgainBare : C.offAgain], action: C.off,
      onConfirm: () => { o.ask(false); turnOff(); }, onCancel: () => o.ask(false), back: o.back,
    }));
  }

  const key = 'typography.scripts.font';
  const f = leverBlock(key, { label: C.fontLabel, forId: 'p3-arabic-font', desc: C.fontTip });
  const commit = (v: string): void => {
    o.commit(key, () => setArabicFont(v));
    // An empty or refused name is put back, in the field that has focus too. That is the field on the page now: a redraw
    // while someone types (the font list arriving) replaces this one.
    const at = document.getElementById('p3-arabic-font') as HTMLInputElement | null;
    if (at) at.value = arabic()?.font ?? '';
  };
  const field = textField('p3-arabic-font', 'language-font', { describedBy: 'p3-arabic-font-missing p3-arabic-font-sizes p3-arabic-label-least', onCommit: commit });
  const combo = fontCombo(field.el, o.fonts().hostFonts, { id: 'p3-arabic-font', list: 'language-font-list', option: 'language-font-option', picked: commit });
  field.el.addEventListener('keydown', (e) => { if (combo.key(e)) e.preventDefault(); });
  const missing = hook(stateLine('', 'warn'), 'language-font-missing');
  missing.id = 'p3-arabic-font-missing';
  const sizes = hook(subLine(''), 'language-sizes');
  sizes.id = 'p3-arabic-font-sizes';
  // Both lines are announced when they change, the warning above all: focus stays in the field as it appears.
  const said = h('div', 'p3-lever-ctl');
  said.setAttribute('aria-live', 'polite');
  // #5730: a medium label the brand sets under 14px, which the engine builds at 14, in the engine-warning module's words.
  const raised = hook(stateLine('', 'warn'), 'language-label-least');
  raised.id = 'p3-arabic-label-least';
  said.append(missing, sizes, raised);
  f.ctl.append(combo.el, said);
  nodes.push(f.el);
  drawn.push({ block: f, keys: [key], sync: () => {
    const font = arabic()?.font;
    if (!font) return;   // turned off elsewhere: the page is about to redraw
    field.set(font);
    const figma = o.fonts().hostFonts.length > 0;
    const ok = faceStatus(font, o.fonts()).ok;
    missing.hidden = ok;
    // Empty while the font is here: the field's `aria-describedby` reads a hidden line's text too.
    setText(missing.lastElementChild!, ok ? '' : figma ? C.missingFigma(font) : C.missingWeb(font));
    const low = arabicLabelWarning(o.notes());
    raised.hidden = !low;
    setText(raised.lastElementChild!, low ?? '');
    setText(sizes, ownWords() ? `${C.own(ownWords())}. ${C.ownRest}` : C.sizes);
  } });
  return { nodes, drawn };
};
