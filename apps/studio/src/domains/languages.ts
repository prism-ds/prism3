/**
 * Brand › Languages (#5510, PR 11; owner decisions L1 to L10, all A, 2026-12-22): Latin always on, a check for Arabic,
 * and, while it is on, the font Arabic text uses and the components that also get a right-to-left set.
 *
 * A TICK LISTS THE COMPONENT AND QUEUES ITS SET in the file (L6 A), and unticking undoes both. A set already built stays, and its
 * row says so (L8 A). Opening the page writes nothing: a component listed in `design.md` waits to be ticked on Components.
 * The web keeps the list and has no file, so it queues nothing.
 *
 * Built like Modes above it, from the same check rows, and drawn by the Brand page (`domains/brand.ts`), which owns the
 * redraw, the open confirm and the refusal mark. Every write goes through `state/languages-input.ts`.
 */
import { ARABIC_FONT, arabic, arabicOwn, rtlChosen, rtlListed, rtlSelectAll, rtlVariants, setArabicFont, setArabicOff, setArabicOn, setRtlListed } from '../state/languages-input';
import { RTL_CHOICES_DATA } from '../state/rtl-choices-data';
import { GROUPS_COPY } from '../state/component-groups';
import type { PageLends } from '../preview/brand';
import { arabicLabelWarning } from '../state/engine-warnings';
import { glyph, h, hook } from '../shell/dom';
import { checkRow, inlineConfirm, leverBlock, leverOf, setText, stateLine, subLine, textField, type LeverBlock } from '../ui/lever-kit';
import { comboFonts, fontCombo } from '../ui/font-combo';
import { faceStatus, FONT_MISSING, type HostFonts } from '../ui/fonts';

/** The section's copy, the approved wireframe's, but for the two singulars (`stay` and `left` at 1), which are DRAFT. */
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
  missingFigma: (font: string): string => `${font} isn’t in this Figma, so Arabic text can’t show until it’s installed. Your brand still saves ${font}.`,
  missingWeb: (font: string): string => FONT_MISSING.here([font]),
  offTitle: (n: number): string => `Turn off Arabic: drops ${n} settings`,
  offFont: (font: string): string => `Arabic font: ${font}`,
  offLatin: 'After the next update, text set to Arabic uses the brand’s Latin font.',
  offAgain: `Turning Arabic on again starts from ${ARABIC_FONT}.`,
  offRtl: (list: string): string => `Right-to-left components: ${list}`,
  offAgainBare: `Turning Arabic on again starts from ${ARABIC_FONT}, with no components.`,
  off: 'Turn off Arabic',
  stay: (n: number): string => (n === 1 ? 'The component already in this file stays. Update file leaves it as it is.' : `The ${n} components already in this file stay. Update file leaves them as they are.`),
  left: (n: number): string => (n === 1 ? '1 right-to-left component is still in this file. Update file leaves it as it is.' : `${n} right-to-left components are still in this file. Update file leaves them as they are.`),
  variants: (n: number): string => `${n} variants`,
  built: 'In this file. Update file leaves it as it is.',
  heldBy: (names: string): string => `Needed by ${names}`,
  hintPlugin: 'Each one you tick is added to Updates. Update file builds it.',
  hintWeb: 'The Figma plugin builds these. Your choices are saved in the brand’s design.md.',
} as const;

/** What design.md sets for Arabic beside the font, in words ("1 size, 2 line heights"), or none. */
export const ownWords = (): string => {
  const n = arabicOwn();
  return ([[n.sizes, 'size'], [n.lineHeights, 'line height'], [n.weights, 'weight']] as const)
    .filter(([k]) => k).map(([k, one]) => `${k} ${one}${k === 1 ? '' : 's'}`).join(', ');
};

/** The brand's right-to-left components by name, the ones they bring included ("Text field, Checkbox row, Checkbox group"), or none. */
export const rtlWords = (): string => rtlChosen().map((x) => x.choice.name).join(', ');

export type LanguagesHost = {
  readonly fonts: () => HostFonts;
  /** The file: which sets it holds, and its add queue. */
  readonly sets: PageLends['sets'];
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
  const inFile = (id: string): boolean => o.sets.present()?.includes(`rtl/${id}`) ?? false;
  const builtNow = (): number => RTL_CHOICES_DATA.filter((c) => inFile(c.id)).length;
  // The list is drawn only while Arabic is on, so a search for it finds where to turn that on.
  const b = leverBlock('typography.scripts', { label: C.label, group: true, alsoSays: leverOf('rtlComponents')?.label });
  const list = h('div', 'p3-checks');
  let stays: HTMLElement | null = null;   // its line on the sets the file keeps
  let asked: HTMLElement | null = null;   // the turn-off question's font line, which follows a font changed while it is open
  const latin = hook(h('div', 'p3-check p3-check-fixed'), 'language-latin');
  const box = h('span', 'p3-check-box');
  box.setAttribute('aria-hidden', 'true');
  box.append(glyph('check'));
  const text = h('span', 'p3-check-text');
  text.append(h('span', 'p3-check-name', C.latin), h('span', 'p3-check-note', C.latinNote));
  latin.append(box, text);
  const queue = (ids: readonly string[], on: boolean): void => o.sets.queueSets(ids.filter((id) => !on || !inFile(id)).map((id) => `rtl/${id}`), on, on);
  const turnOff = (): void => {
    const had = rtlListed();
    o.commit('typography.scripts', setArabicOff);
    if (!arabic()) queue(had, false);
  };
  const row = checkRow('p3-language-arabic', 'language-arabic', C.arabic, (on) => {
    if (on) o.commit('typography.scripts', setArabicOn);
    else if (ownWords() || rtlWords()) o.ask(true);   // it asks only when settings design.md made go with it
    else turnOff();
  });
  list.append(latin, row.el);
  const left = hook(stateLine('', 'hint'), 'language-rtl-left');
  b.ctl.append(list, left);
  const drawn: Drawn[] = [{ block: b, keys: ['typography.scripts'], sync: () => {
    row.set(!!arabic(), C.arabicNote);
    const n = arabic() ? 0 : builtNow();
    left.hidden = !n;
    setText(left.lastElementChild!, n ? C.left(n) : '');
    if (stays) { const m = builtNow(); stays.hidden = !m; setText(stays, m ? C.stay(m) : ''); }
    if (asked && arabic()) setText(asked, C.offFont(arabic()!.font));
  } }];
  const nodes = [b.el];
  if (!arabic()) return { nodes, drawn };

  if (o.asking) {
    const items = [C.offFont(arabic()!.font), ...(ownWords() ? [C.own(ownWords())] : []), ...(rtlWords() ? [C.offRtl(rtlWords())] : [])];
    const ul = hook(h('ul', 'p3-confirm-list'), 'language-off-drops');
    for (const d of items) ul.append(h('li', undefined, d));
    asked = ul.firstElementChild as HTMLElement;
    if (rtlWords()) stays = hook(h('p', 'p3-confirm-line'), 'language-off-stays');
    b.ctl.append(inlineConfirm('language-off-confirm', {
      title: C.offTitle(items.length), body: [ul, ...(stays ? [stays] : []), C.offLatin, rtlWords() ? C.offAgainBare : C.offAgain], action: C.off,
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
  const listing = comboFonts(o.fonts().hostFonts);
  const combo = fontCombo(field.el, listing.names, { id: 'p3-arabic-font', list: 'language-font-list', option: 'language-font-option', label: listing.label, picked: commit });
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

  // ── the components (PR 11b) ──
  const r = leverBlock('rtlComponents', { group: true });
  r.el.classList.add('p3-rtl-list');
  /** Write the list, then the file's queue: a change the engine refuses queues nothing. */
  const choose = (ids: readonly string[], on: boolean): void => {
    o.commit('rtlComponents', () => setRtlListed(ids, on));
    if (ids.every((id) => rtlListed().includes(id) === on)) queue(ids, on);
    if (o.asking) o.ask(false);   // the open question lists the components, so it is asked again
  };
  const acts = h('span', 'p3-cp-tier-acts');
  const act = (role: string, label: string, go: () => void): HTMLButtonElement => {
    const x = hook(h('button', 'p3-btn p3-btn-ghost p3-cp-tier-act', label), role);
    x.type = 'button';
    x.onclick = go;
    acts.append(x);
    return x;
  };
  // Each turns itself off once it has acted, so focus moves to the other.
  const all = act('rtl-all', GROUPS_COPY.selectAll, () => { choose(rtlSelectAll(), true); none.focus(); });
  const none = act('rtl-none', GROUPS_COPY.deselectAll, () => { choose([...rtlListed()], false); all.focus(); });
  r.el.querySelector('.p3-lever-head')!.append(acts);
  const checks = h('div', 'p3-checks');
  const rows = RTL_CHOICES_DATA.map((c) => {
    const x = checkRow(`p3-rtl-${c.id}`, 'rtl-set', c.name, (on) => { if (o.sets.off() === null) choose([c.id], on); });
    checks.append(x.el);
    return { c, x };
  });
  r.ctl.append(checks, stateLine(PRISM3_HOST === 'figma' ? C.hintPlugin : C.hintWeb, 'hint'));
  nodes.push(r.el);
  drawn.push({ block: r, keys: ['rtlComponents'], sync: () => {
    const chosen = new Map(rtlChosen().map((k) => [k.choice.id, k.heldBy])), why = o.sets.off();
    for (const { c, x } of rows) {
      const held = chosen.get(c.id), on = !!held, by = held?.join(' and ');
      // A write to the file has the queue: a tick then would list a set and not add it, so every box waits, as Components' do.
      x.set(on, by ? C.heldBy(by) : on || !inFile(c.id) ? `${C.variants(rtlVariants(c))}${on && inFile(c.id) ? ` · ${GROUPS_COPY.inFile}` : ''}` : C.built, !!by || why !== null);
      x.el.title = why ?? '';
    }
    all.disabled = why !== null || !rtlSelectAll().length;
    none.disabled = why !== null || !rtlListed().length;
  } });
  return { nodes, drawn };
};
