/** The type sample (#1942; UI redesign S6.2): a few of the brand's text styles, set in its faces, on the page
 *  color. Not the full ramp: one large display style, then a title, body, label and caption, each labeled with
 *  its token name. Shared: Brand's Style guide draws it first, before Background (owner decision Q67), and the
 *  Type preview draws it first too. Read-only.
 *
 *  ONE MODE (owner decision Q66): each line is the composite as it resolves in the mode handed in, its face from
 *  that mode's `font.family.<text type>`, its weight, size, line height and letter spacing from that mode's
 *  values. A line's face is ALWAYS its own text type's: the display line is set in `font.family.display`, never
 *  in the body face. `test:smoke` holds every line's first face to the emission's `core.font.family.<type>`.
 *
 *  Stamps its root with the shared-section marker (`data-sg-section="type-sample"`, `kit.ts`'s header).
 *  WHAT IT IS HANDED. The section context, the resolved typography, the mode, the ground's ink role (the
 *  Style guide can draw on the inverse fill), and what the host knows of its fonts. Nothing here reads the session.
 *
 *  THE FULLER SAMPLE (#5484, owner decision Q-CT10 B), `more`, on the Type preview only: an eyebrow and a code line, the
 *  five weights, an italic and an underlined link where the brand ships them, the sizes on a phone, and Arabic when it is
 *  on. Its words are DRAFT for the owner.
 *
 *  A FACE IT CAN'T SHOW, SAID (#3138, owner decisions Q1, Q3 A). A line whose face can't load here is drawn in a
 *  fallback and says so; a line whose family has no cut at its weight is drawn at the nearest real cut with
 *  `font-synthesis: none`, and says so. The note sits under the line (`type-sample-note`); `ui/fonts.ts` decides. */
import { opens, pressParts, PRESS_SAYS } from '../press';
import { scriptSizesOf, scriptWeightIn, scriptsOf, type Theme, type TypeComposite } from '@prism3/engine';
import { ARABIC_PROBE, drawFace, faceDraw, fontAvailable, italicIn, type HostFonts } from '../../ui/fonts';
import { el, hook, palSection, specimen, tokenPillCopy, type SgCtx } from './kit';
import { applyUnderline } from './weights-by-face';

/** The display style the sample opens with: large, but not the largest (owner decision Q67: the largest can be
 *  160px). `display.md.strong` is 64px in the default theme. APPROVED by the owner (2026-10-02): change it here
 *  and nowhere else. A brand that emits no `display.md.strong` gets its largest display style. */
export const TYPE_SAMPLE_DISPLAY = 'display.md.strong';
/** The rest of the sample, in order: a title, body, label and caption, by text type, size and weight. A brand
 *  missing one falls back to that text type's first plain `md` style, then its first plain style. */
export const TYPE_SAMPLE_REST: ReadonlyArray<readonly [string, string, string]> = [
  ['title', 'md', 'strong'], ['body', 'md', 'default'], ['label', 'md', 'emphasis'], ['caption', 'md', 'default'],
];
/** The sample's words (owner decision Q67). */
export const TYPE_SAMPLE_TEXT = 'The quick brown fox jumps over the lazy dog';
/** The line under a sample line drawn smaller than its style, so every word fits the pane (#4186, owner decision
 *  4186.1 A, 2026-11-20). Approved by the owner (2026-12-11). */
export const TYPE_SAMPLE_SHOWN = (shown: number, own: number): string => `Shown at ${shown}px to fit. Its size is ${own}px.`;
/** The section's heading and description. DRAFT: pending the owner's approval. */
export const TYPE_SAMPLE_TITLE = 'Type sample';
export const TYPE_SAMPLE_DESC = 'A sample of the brand’s text styles, each labeled with its token name.';
/** The Type preview's, whose last lines name what they show rather than one token (#5484). DRAFT. */
export const TYPE_SAMPLE_DESC_MORE = `Your brand’s text styles in use. ${PRESS_SAYS}`;

type Typography = Theme['typography'];
/** A style with no italic or link modifier in its name. */
const plain = (c: TypeComposite): boolean => !c.italic && !c.link;

/** The styles the sample draws, in order. Exported so a test can ask what a brand's sample holds. */
export const typeSamplePicks = (ty: Typography): TypeComposite[] => {
  const all = ty.composites.filter(plain);
  const display = all.find((c) => c.path === TYPE_SAMPLE_DISPLAY)
    ?? all.filter((c) => c.group === 'display').reduce<TypeComposite | undefined>((a, c) => (!a || c.sizePx > a.sizePx ? c : a), undefined);
  const rest = TYPE_SAMPLE_REST.map(([g, v, w]) => all.find((c) => c.path === `${g}.${v}.${w}`)
    ?? all.find((c) => c.group === g && c.variant === v) ?? all.find((c) => c.group === g));
  return [display, ...rest].filter((c): c is TypeComposite => !!c);
};

/** A family stack as CSS, each name quoted, so the first face reads back exactly. */
export const cssStack = (stack: readonly string[]): string =>
  stack.map((f) => (/^[a-z-]+$/.test(f) ? f : `"${f.replace(/"/g, '')}"`)).join(', ');

/** The widest word of a line, as drawn: each run of non-spaces measured on its own. `.tsm-text` never breaks inside a word
 *  (#4186), so a word too wide for the line runs on in one box and is measured whole. */
const widestWord = (text: HTMLElement): number => {
  let widest = 0;
  for (const t of text.childNodes) {
    if (t.nodeType !== Node.TEXT_NODE) continue;
    const data = (t as Text).data;
    for (const m of data.matchAll(/\S+/g)) {
      const r = document.createRange();
      r.setStart(t, m.index ?? 0); r.setEnd(t, (m.index ?? 0) + m[0].length);
      widest = Math.max(widest, r.getBoundingClientRect().width);
    }
  }
  return widest;
};

/** A line's own width, as drawn on one line. */
const lineWidth = (text: HTMLElement): number => {
  const r = document.createRange();
  r.selectNodeContents(text);
  return r.getBoundingClientRect().width;
};

/** #4186 (owner decision 4186.1 A, 2026-11-20): a line is drawn at its style's size unless a word would not fit the pane;
 *  then at the largest whole pixel size at which every word fits, with the line under it saying both sizes. Measured, not
 *  capped by a ratio: a face's widest word in ems differs by face, case and tracking, and a cap that guessed would either
 *  break a word in a wide face or shrink a line that fits. */
const fitLine = (text: HTMLElement, own: number, size: HTMLElement, room: number, one: boolean): void => {
  text.style.fontSize = `${own}px`;
  let shown = own;
  const width = one ? lineWidth : widestWord;
  if (one) {
    // Q5484.3 A: the large line is one line: as many of the sentence's words as fit at its own size, and never fewer than two.
    const words = TYPE_SAMPLE_TEXT.split(' ');
    text.textContent = TYPE_SAMPLE_TEXT;
    while (room > 0 && words.length > 2 && lineWidth(text) > room) { words.pop(); text.textContent = words.join(' '); }
  }
  const widest = width(text);
  if (room > 0 && widest > room) {
    shown = Math.max(1, Math.floor((own * room) / widest));
    text.style.fontSize = `${shown}px`;
    // Glyph advances round by size, so a computed size can land a pixel over: step down until every word fits.
    while (shown > 1 && width(text) > room) { shown -= 1; text.style.fontSize = `${shown}px`; }
  }
  size.hidden = shown === own;
  size.textContent = shown === own ? '' : TYPE_SAMPLE_SHOWN(shown, own);
};

export const typeSampleSection = (c: SgCtx, ty: Typography, mode: string, ground: { ink: string }, fonts: HostFonts, more: ((part: HTMLElement) => void) | null = null): HTMLElement => {
  const sec = palSection(TYPE_SAMPLE_TITLE, more ? TYPE_SAMPLE_DESC_MORE : TYPE_SAMPLE_DESC);
  sec.dataset.sgSection = 'type-sample';   // the shared-section marker (`kit.ts`'s header)
  const fams = ty.familiesByMode?.[mode] ?? ty.families;
  const wrs = ty.weightRolesByMode?.[mode] ?? ty.weightRoles;
  const stackOf = (g: string): readonly string[] => fams.find((x) => x.group === g)?.stack ?? [];
  const list = el('div', 'tsm-list');
  const fits: Array<(room: number) => void> = [];
  /** The note under a line whose face, or weight, can't be shown here. Inked as the line above it, with the ground's own ink
   *  role, so it reads on either ground; small text, set here, since the line's own size would make a note as large. */
  const noted = (row: HTMLElement, note: string): void => {
    const n = c.painted(specimen(hook(el('p', 'tsm-note', note), 'type-sample-note')), ground.ink, 'color');
    n.style.color = c.paint(c.cur, ground.ink);
    Object.assign(n.style, { margin: '0', fontSize: '12.5px', lineHeight: '1.5', maxWidth: '100%', overflowWrap: 'anywhere' });
    row.append(n);
  };
  const picks = typeSamplePicks(ty);
  const line = (comp: TypeComposite, role: string, words = TYPE_SAMPLE_TEXT): void => {
    const row = hook(el('div', 'tsm-row'), role);
    row.dataset.group = comp.group;
    row.dataset.token = `type.${comp.path}`;
    const lh = ty.lineHeights.find((l) => l.key === (comp.lineHeightByMode?.[mode] ?? comp.lineHeight))?.value;
    const ls = ty.letterSpacings.find((l) => l.key === (comp.trackingByMode?.[mode] ?? comp.tracking))?.em;
    // A specimen inked with the ground's own ink role, marked with the role it paints so a test reads its color
    // against the emission.
    const text = c.painted(specimen(el('p', 'tsm-text', words)), ground.ink, 'color');
    text.style.color = c.paint(c.cur, ground.ink);
    const stack = stackOf(comp.group);
    text.style.fontFamily = cssStack(stack);
    const own = comp.sizeByMode?.[mode] ?? comp.sizePx;
    text.style.fontSize = `${own}px`;
    text.dataset.px = String(own);   // the style's own size, which a line drawn smaller to fit still reports (#4186)
    const note = drawFace(text, faceDraw(stack[0], wrs.find((w) => w.role === comp.weightRole)?.value ?? 400, italicIn(comp, mode), fonts));
    if (lh !== undefined) text.style.lineHeight = String(lh);
    if (ls !== undefined) text.style.letterSpacing = `${ls}em`;
    if (italicIn(comp, mode)) text.style.fontStyle = 'italic';
    if (comp.textCase !== 'none') text.style.textTransform = comp.textCase;
    const named = comp.group.charAt(0).toUpperCase() + comp.group.slice(1);
    if (more) opens(text, comp.group === 'code' ? '@family-select [data-group="code"]' : `type.${comp.group}.${comp.variant}`, `${named}${comp.group === 'code' ? '' : ` ${comp.variant}`}, ${words}`);   // Code has one size, so no row sets it
    row.append(tokenPillCopy(`type.${comp.path}`), text);
    // #4186: the line under a sample drawn smaller than its style, inked and sized as the face note below it.
    const size = c.painted(specimen(hook(el('p', 'tsm-note'), 'type-sample-size')), ground.ink, 'color');
    size.style.color = c.paint(c.cur, ground.ink);
    Object.assign(size.style, { margin: '0', fontSize: '12.5px', lineHeight: '1.5', maxWidth: '100%' });
    size.hidden = true;
    row.append(size);
    const one = comp.group === 'display';
    if (one) text.style.whiteSpace = 'nowrap';
    fits.push((room) => fitLine(text, own, size, room, one));
    if (note) noted(row, note);
    list.append(row);
  };
  for (const comp of picks) line(comp, 'type-sample-line');
  if (more) {
    const MORE = 'type-sample-more', ink = c.paint(c.cur, ground.ink);
    const of = (g: string, want: (x: TypeComposite) => boolean): TypeComposite | undefined => {
      const own = ty.composites.filter((x) => x.group === g && want(x));
      return own.find((x) => x.variant === 'md') ?? own[0];
    };
    for (const [g, words] of [['eyebrow', 'New this week'], ['code', 'npm install prism3']] as const) { const x = of(g, plain); if (x) line(x, MORE, words); }
    const body = picks.find((x) => x.group === 'body');
    const sizeOf = (x: TypeComposite): number => x.sizeByMode?.[mode] ?? x.sizePx;
    const phoneOf = (x: TypeComposite): number => x.sizeMinByMode?.[mode] ?? x.sizeByMode?.[mode] ?? x.sizeMinPx;
    const slanted = (x: TypeComposite | undefined): boolean => !!x && italicIn(x, mode);
    const numOf = (x: TypeComposite | undefined): number => wrs.find((w) => w.role === x?.weightRole)?.value ?? 400;
    /** Set `n` in a face, slanted or not, and return what to say when it can't be shown as asked. */
    const face = (n: HTMLElement, stack: readonly string[], weight: number, slant: boolean): string | null => {
      Object.assign(n.style, { fontFamily: cssStack(stack), fontStyle: slant ? 'italic' : 'normal' });
      return drawFace(n, faceDraw(stack[0], weight, slant, fonts));
    };
    /** A line that isn't one style: its name, its parts in the body size, and under it each thing its faces can't show. */
    const said = (id: string, name: string, parts: ReadonlyArray<readonly [string, (n: HTMLElement) => string | null, string]>): HTMLElement => {
      const row = hook(el('div', 'tsm-row'), MORE), text = specimen(el('p', 'tsm-text'));
      row.dataset.line = id;
      const head = c.painted(specimen(el('p', 'tsm-note', name)), 'text.secondary', 'color');
      Object.assign(head.style, { margin: '0', fontSize: '12.5px', color: c.paint(c.cur, 'text.secondary') });
      Object.assign(text.style, { color: ink, fontSize: `${body ? sizeOf(body) : 16}px`, lineHeight: '1.5' });
      const notes = parts.map(([words, dress, target], i) => { const n = opens(specimen(el('span', undefined, words)), target); n.style.color = ink; text.append(...(i ? [' · '] : []), n); return dress(n); });
      row.append(head, text);
      for (const note of new Set(notes)) if (note) noted(row, note);
      list.append(row);
      return text;
    };
    const inBody = (n: HTMLElement, weight: number): string | null => face(n, stackOf('body'), weight, slanted(body));
    said('weights', 'Weights', wrs.map((w) => [w.role.charAt(0).toUpperCase() + w.role.slice(1), (n) => inBody(n, w.value), `@weight-pick [data-role="${w.role}"]`]));
    // Only what the brand ships: a type with no italic styles draws none, one with no link styles draws no link, and one set
    // to Italic only draws nothing upright.
    const groups = ['body', ...fams.map((x) => x.group)];
    const italic = groups.map((g) => of(g, (x) => !x.link && (x.italic || slanted(x)))).find((x) => x);
    const link = groups.map((g) => of(g, (x) => x.link)).find((x) => x);
    const styled: [string, (n: HTMLElement) => string | null, string][] = [];
    if (italic) styled.push(['An italic phrase', (n) => face(n, stackOf(italic.group), numOf(italic), true), `@italic-row [data-group="${italic.group}"]`]);
    if (link) styled.push(['An underlined link', (n) => { n.style.color = c.paint(c.cur, 'text.link.rest'); applyUnderline(n, ty.underline); return face(n, stackOf(link.group), numOf(link), slanted(link)); }, '@type-underline-switch']);
    if (styled.length) said('styles', italic && link ? 'Italic and links' : italic ? 'Italic' : 'Links', styled);
    said('phone', 'Sizes on a phone', picks.slice(0, 3).map((x) => [`${x.group.charAt(0).toUpperCase()}${x.group.slice(1)} ${x.variant} ${phoneOf(x)}px`, (n) => inBody(n, numOf(body)), x.group === 'body' ? `type.body.${x.variant}` : `@type-size-mobile [data-group="${x.group}"][data-variant="${x.variant}"]`]));
    // Arabic as the brand ships its body text: the size, line height and weight are the engine's, which the token files and
    // Figma read too (`script-type.ts`).
    const arabic = scriptsOf({ typography: ty }).find((x) => x.name === 'arabic');
    if (arabic && body) {
      const text = said('arabic', 'Arabic', [['خطّط لأسبوعك في مكان واحد', (n) => {
        const note = face(n, [arabic.font, 'sans-serif'], scriptWeightIn({ typography: ty }, arabic.set, body.weightRole, mode), false);
        // An Arabic font can carry no Latin letters, which is what the note's own check measures.
        return fontAvailable(arabic.font, ARABIC_PROBE) ? null : note;
      }, '@language-arabic']]);
      text.lang = 'ar'; text.dir = 'rtl';
      Object.assign(text.style, { justifySelf: 'stretch', fontSize: `${scriptSizesOf(arabic, ty.sizesPx, 'body', body.variant, [sizeOf(body), phoneOf(body)])[0]}px`, lineHeight: String(arabic.lineHeights.body) });
    }
  }
  sec.append(list);
  if (more) pressParts(list, 'Sample', sec.querySelector<HTMLElement>('.psec-d'), more);
  // #4186: fit each line to the list's width when it is laid out, when it resizes, and when a face finishes loading (a face
  // that arrives late draws its words wider or narrower than the fallback measured). A list taken out of the page reads 0
  // wide once, and the observer and listener go with it.
  const refit = (): void => {
    if (!list.isConnected) { ro.disconnect(); document.fonts?.removeEventListener('loadingdone', refit); return; }
    const room = list.clientWidth - 1;
    for (const f of fits) f(room);
  };
  const ro = new ResizeObserver(refit);
  ro.observe(list);
  document.fonts?.addEventListener('loadingdone', refit);
  return sec;
};
