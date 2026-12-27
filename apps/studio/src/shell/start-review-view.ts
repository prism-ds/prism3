/**
 * START'S REVIEW, DRAWN (#2075 S2; cut out of `start-area.ts` for #4869): what the scan found, the draft's preview, and every
 * pick as a row with its options. `start-area.ts` holds the session, the sources and the finish, and hands this a `ReviewDesk`.
 *
 * A FILE OF ITS OWN ON THE WEB. Only a scan reaches the review, so the web page leaves this module out, with the
 * review model it draws (`state/start-review.ts`, the engine's `file-seed.ts` and `file-review.ts`), and fetches it
 * once the page is idle (`start-review-slot.ts`, `web-on-demand.ts`, `on-demand.mjs`). The plugin bundles it as before.
 * So nothing the page draws first may import this module: `test-prod-bundle.ts` holds that on the deployed bundle.
 */
import {
  BAND_LABEL, NO_EVIDENCE, PICK_ORDER, changePick, confirmPick, fitSrgb, hex, hexToRgb, layersLabel, oklchToRgb, rgbToOklch, storedOklch,
  type FileFactsReport, type PickKey, type Review, type ReviewPick, type Section,
} from '@prism3/engine';
import {
  DENSITY_STEPS, FAMILY_LABEL, PALETTE_LABEL, PICK_LABEL, RADIUS_STEPS, START_COPY, candidatesOf, coverageLine, draftInput, fileFonts, overviewOf, paletteSwatches, previewOf, scopeOfReport, shareText,
  type Candidate, type CandidateKey,
} from '../state/start-review';
import { HEX_ERROR } from '../state/start-input';
import { onCommitted } from '../ui/lever-kit';
import { btn, row } from './start-kit';
import { h, hook, pickedMark } from './dom';

// What `start-area.ts` asks of the review beyond drawing it, so the review model is reached through this module alone.
export { acceptAll, canUse, reviewDesignMd, reviewSidecar } from '@prism3/engine';
export { checkLines, leftToConfirm, pressUse, reviewOfReport, samePicks, saveScanName } from '../state/start-review';

/** What the review needs of the Start area around it. */
export type ReviewDesk = {
  readonly edit: (rv: Review) => void;
  readonly redraw: () => void;
  /** What was typed in "Enter a color" and isn't one, by pick. */
  readonly wrongColor: () => Partial<Record<PickKey, string>>;
};
/** The part of Start's state the review draws. */
export type ReviewShown = { readonly partial: boolean; readonly report: FileFactsReport; readonly review: Review };

const SECTION_TITLE: Record<Section, string> = { check: START_COPY.check, found: START_COPY.found, default: START_COPY.defaults };

/** The review, drawn. `desk` is what it needs of Start: its edit, its redraw, and the colors typed that aren't one. */
export const reviewScreen = (s: ReviewShown, desk: ReviewDesk): Node[] => {
  const rv = s.review;
  const cov = hook(h('p', 'p3-review-hint', `${scopeOfReport(s.report)} · ${coverageLine(s.report)}`), 'review-coverage');
  const list = hook(h('div', 'p3-docs-card p3-review-list'), 'review-list');
  const fonts = fileFonts(s.report), cands = candidatesOf(s.report, rv);
  for (const sec of ['check', 'found', 'default'] as const) {
    const picks = PICK_ORDER.map((k) => rv.picks[k]).filter((p) => p.section === sec);
    if (!picks.length) continue;
    const rows = picks.map((p) => pickRow(desk, rv, p, fonts, cands));
    const g = hook(h(sec === 'default' ? 'details' : 'section', 'p3-review-section'), `review-section-${sec}`);
    g.append(h(sec === 'default' ? 'summary' : 'h2', 'p3-docs-cardtitle', SECTION_TITLE[sec]), ...rows);
    list.append(g);
  }
  return [...(s.partial ? [hook(h('p', 'p3-review-line', START_COPY.partial), 'review-partial')] : []), cov, overview(s.report), preview(rv), list];
};

const hexOf = (o: { l: number; c: number; h: number } | null): string | null => (o ? hex(oklchToRgb(fitSrgb(o))) : null);
const oklchOfHex = (s: string): { l: number; c: number; h: number } | null => {
  const t = s.trim();
  if (!/^#[0-9a-f]{6}$/i.test(t)) return null;
  const o = storedOklch(rgbToOklch(hexToRgb(t)));
  return { l: o.l, c: o.c, h: o.h ?? 0 };
};

/** #5563 Track 1, part 1: what the scan found. Three tiles, one stacked bar split by category, and a legend giving each
 *  category's values, uses and share. Raw values only: what is already bound is named beside its category, not drawn. */
const overview = (report: FileFactsReport): HTMLElement => {
  const o = overviewOf(report);
  const box = hook(h('section', 'p3-docs-card p3-review-section'), 'review-overview');
  box.append(h('h2', 'p3-review-sectitle', START_COPY.overviewTitle));
  if (!o.groups.length) return (box.append(hook(h('p', 'p3-review-line', START_COPY.overviewNone), 'review-overview-none')), box);
  const tiles = hook(h('div', 'p3-review-tiles'), 'review-overview-tiles');
  for (const [role, label, n] of [['raw', START_COPY.overviewRaw, o.raw], ['distinct', START_COPY.overviewDistinct, o.distinct], ['pages', START_COPY.overviewPages, o.pages]] as const) {
    const t = hook(h('div', 'p3-review-tile'), `review-overview-${role}`);
    t.append(h('span', 'p3-review-tilen', String(n)), h('span', 'p3-review-hint', label));
    tiles.append(t);
  }
  const bar = hook(h('div', 'p3-review-bar'), 'review-overview-bar');
  bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', START_COPY.overviewBar);
  const legend = h('ul', 'p3-review-legend');
  o.groups.forEach((g) => {
    const seg = hook(h('span', 'p3-review-seg'), 'review-overview-seg');
    seg.style.flexGrow = String(g.uses);
    seg.dataset.group = g.key;
    bar.append(seg);
    const li = hook(h('li', 'p3-review-leg'), 'review-overview-group');
    li.dataset.group = g.key;
    const key = h('span', 'p3-review-key');
    key.dataset.group = g.key;
    const meta = [START_COPY.overviewRow(g.distinct, g.uses), g.bound ? START_COPY.overviewBound(g.bound) : ''].filter(Boolean).join(' · ');
    li.append(key, h('span', 'p3-review-legname', g.label), h('span', 'p3-review-hint', meta), hook(h('span', 'p3-review-pvalue', shareText(g)), 'review-overview-share'));
    legend.append(li);
  });
  box.append(tiles, bar, legend);
  return box;
};

/** The pinned preview (Q-SR3 A): a button, a text block and a surface in the draft theme, redrawn with every change. */
const preview = (rv: Review): HTMLElement => {
  const box = hook(h('div', 'p3-review-preview'), 'review-preview');
  const c = previewOf(draftInput(rv));
  if (!c) return box;
  box.style.background = c.surface;
  box.style.color = c.text;
  // The file's body face where this machine has it, else the panel's own face, never the browser's serif.
  box.style.fontFamily = c.font ? `"${c.font}", var(--p3-font-ui)` : 'var(--p3-font-ui)';
  const text = hook(h('p', 'p3-review-ptext', START_COPY.previewText), 'review-preview-text');
  const b = hook(h('span', 'p3-review-pbtn', START_COPY.previewButton), 'review-preview-button');
  b.style.background = c.fill;
  b.style.color = c.onFill;
  b.style.borderRadius = `${c.radius}px`;
  box.dataset.fill = c.fill;
  box.append(text, b);
  return box;
};

/** One option of a pick: its words after an optional sample, and the tick once it is the choice (Q5484.2 A). */
const option = (role: string, label: string, pressed: boolean, onPick: () => void, sample?: HTMLElement, note?: string): HTMLButtonElement => {
  const b = btn(role, '');
  const words = h('span', undefined, label);
  if (note) words.append(' ', h('span', 'p3-review-note', note));
  b.append(...(sample ? [sample] : []), words, ...(pressed ? [pickedMark()] : []));
  b.setAttribute('aria-pressed', String(pressed));
  b.onclick = onPick;
  return b;
};
const chip = (color: string): HTMLElement => {
  const c = h('span', 'p3-review-chip');
  c.style.background = color;
  return c;
};

/** One pick, a row: its name, its options with the choice marked, its band and state, then "Why" and what else it offers. */
const pickRow = (desk: ReviewDesk, rv: Review, p: ReviewPick, fonts: readonly string[], cands: ReturnType<typeof candidatesOf>): HTMLElement => {
  const r = hook(h('div', 'p3-review-pick'), 'review-pick');
  r.dataset.pick = p.key;
  r.dataset.state = p.state;
  r.dataset.band = p.band;
  // #6336: the row is a group named by its heading, and its Confirm says of what, as its color field does.
  const name = h('h3', 'p3-review-pname', PICK_LABEL[p.key]);
  name.id = `p3-review-pick-${p.key}`;
  r.setAttribute('role', 'group');
  r.setAttribute('aria-labelledby', name.id);
  const band = hook(h('span', 'p3-review-band', BAND_LABEL[p.band]), 'review-band');
  band.dataset.band = p.band;
  let stateEl: HTMLElement;
  if (p.state === 'open') {
    const b = btn('review-confirm', START_COPY.confirm);
    b.setAttribute('aria-label', `${START_COPY.confirm}, ${PICK_LABEL[p.key]}`);
    b.onclick = () => desk.edit(confirmPick(rv, p.key));
    stateEl = b;
  } else stateEl = hook(h('span', 'p3-review-state', p.state === 'changed' ? START_COPY.changed : START_COPY.confirmed), 'review-state');
  const why = hook(h('details', 'p3-review-why'), 'review-why');
  why.append(h('summary', 'p3-review-whysum', START_COPY.why));
  if (p.evidence.length) for (const e of p.evidence) why.append(hook(h('p', 'p3-review-hint', e.text), 'review-evidence'));
  else why.append(hook(h('p', 'p3-review-hint', NO_EVIDENCE), 'review-evidence'));
  const { options, asks } = control(desk, rv, p, fonts);
  options.append(row('p3-review-asks', [why, ...asks, p.key in cands ? candidateList(cands[p.key as CandidateKey]) : null]));
  r.append(name, options, row('p3-review-pmeta', [band, stateEl]));
  return r;
};

/** #5563 Track 1, part 2: what the scan found behind a pick, one line each with its layers, so a choice shows what it would
 *  cover. A color pick's candidates are its swatches above; the rest are listed here, never applied from the list. */
const candidateList = (cs: readonly Candidate[]): HTMLElement => {
  const box = hook(h('div', 'p3-review-cands'), 'review-candidates');
  box.append(h('p', 'p3-review-hint', START_COPY.candidatesTitle));
  if (!cs.length) return (box.append(hook(h('p', 'p3-review-hint', START_COPY.candidatesNone), 'review-candidates-none')), box);
  const ul = h('ul', 'p3-review-candlist');
  for (const c of cs) ul.append(hook(h('li', 'p3-review-hint', `${c.label} · ${layersLabel(c.layers)}`), 'review-candidate-row'));
  return (box.append(ul), box);
};

/** The pick's own options (Q-SR7, Q-SR8, Q-SR9 A), and what a color pick offers beside "Why". Each change confirms the pick
 *  (`changePick`). */
const control = ({ edit, redraw, wrongColor }: ReviewDesk, rv: Review, p: ReviewPick, fonts: readonly string[]): { readonly options: HTMLElement; readonly asks: readonly HTMLElement[] } => {
  const c = hook(h('div', 'p3-review-control'), 'review-control');
  const k = p.key as PickKey;
  const asks: HTMLElement[] = [];
  let opts: HTMLElement[] = [];
  if (k === 'primary' || k === 'accent') {
    const cur = hexOf((p as ReviewPick<'primary'>).value);
    const color = (role: string, o: { readonly hex: string; readonly layers?: number; readonly value: { l: number; c: number; h: number } | null }): HTMLElement =>
      option(role, o.hex, cur === o.hex, () => edit(changePick(rv, k, o.value)), chip(o.hex), o.layers === undefined ? undefined : layersLabel(o.layers));
    const found = p.candidates ?? [];
    opts = found.map((cd) => color('review-candidate', cd));
    // A color picked from the rest of the file, or typed, joins the row, so the choice is always one of its options.
    if (cur && !found.some((cd) => cd.hex === cur)) opts.push(color('review-candidate', rv.fileColors.find((fc) => fc.hex === cur) ?? { hex: cur, value: (p as ReviewPick<'primary'>).value }));
    if (k === 'accent') opts.push(option('review-no-accent', START_COPY.noAccent, p.value === null, () => edit(changePick(rv, 'accent', null))));
    const more = hook(h('details', 'p3-review-more'), 'review-file-colors');
    more.append(h('summary', 'p3-review-whysum', START_COPY.pickFromFile), row('p3-review-swatches', rv.fileColors.map((fc) => color('review-file-color', fc))));
    const type = hook(h('details', 'p3-review-more'), 'review-type-color');
    const enter = hook(h('input', 'p3-text-input p3-value p3-review-field'), 'review-enter-color');
    enter.type = 'text';
    enter.placeholder = '#rrggbb';
    enter.setAttribute('aria-label', `${START_COPY.enterColor}, ${PICK_LABEL[k]}`);
    const wrong = hook(h('p', 'p3-start-err'), 'review-color-error');
    wrong.id = `p3-review-color-error-${k}`;
    wrong.setAttribute('role', 'alert');
    onCommitted(enter, (v) => {
      const o = oklchOfHex(v);
      if (o) { delete wrongColor()[k]; edit(changePick(rv, k, o)); return; }
      if (v.trim()) wrongColor()[k] = v; else delete wrongColor()[k];   // an emptied field asks for nothing
      if (enter.isConnected) sayWrong(); else redraw();   // the press that took focus may have redrawn first
    });
    const sayWrong = (): void => {
      const bad = wrongColor()[k] !== undefined;
      wrong.textContent = bad ? HEX_ERROR : '';
      if (bad) { enter.setAttribute('aria-invalid', 'true'); enter.setAttribute('aria-describedby', wrong.id); }
      else { enter.removeAttribute('aria-invalid'); enter.removeAttribute('aria-describedby'); }
    };
    if (wrongColor()[k] !== undefined) { enter.value = wrongColor()[k]!; sayWrong(); }
    type.append(h('summary', 'p3-review-whysum', START_COPY.enterColor), enter, wrong);
    if (wrongColor()[k] !== undefined) type.open = true;   // the message stays in view through a redraw
    asks.push(more, type);
  } else if (k === 'actionPalette') {
    const sw = paletteSwatches(rv);
    opts = (['primary', 'accent', 'neutral'] as const).map((pal) => {
      const s = sw[pal];
      const b = option('review-palette', PALETTE_LABEL[pal], p.value === pal, () => edit(changePick(rv, 'actionPalette', pal)), s ? chip(s.fill) : undefined);
      b.dataset.palette = pal;
      b.disabled = !s;
      return b;
    });
  } else if (k === 'families') {
    const f = (p as ReviewPick<'families'>).value;
    const listId = 'p3-review-fonts';
    const list = h('datalist', 'p3-review-fontlist');
    list.id = listId;
    for (const font of fonts) { const o = document.createElement('option'); o.value = font; list.append(o); }
    c.append(list);
    for (const slot of ['display', 'body', 'code'] as const) {
      const inp = hook(h('input', 'p3-text-input p3-value p3-review-field'), `review-font-${slot}`);
      inp.type = 'text';
      inp.value = f[slot] ?? '';
      inp.setAttribute('list', listId);
      inp.placeholder = START_COPY.enterFont;
      onCommitted(inp, (v) => edit(changePick(rv, 'families', { ...f, [slot]: v.trim() || null })));
      const label = h('label', 'p3-review-hint', FAMILY_LABEL[slot]);
      label.append(' ', inp);
      opts.push(label);
    }
  } else if (k === 'density') {
    opts = DENSITY_STEPS.map(([v, label]) => option('review-density', label, p.value === v, () => edit(changePick(rv, 'density', v))));
  } else {
    const steps: number[] = [...RADIUS_STEPS];
    if (!steps.includes(p.value as number)) steps.push(p.value as number);
    steps.sort((a, b) => a - b);
    opts = steps.map((v) => {
      const corner = h('span', 'p3-review-corner');
      corner.style.borderTopLeftRadius = `${4 * v}px`;
      return option('review-radius', String(v), p.value === v, () => edit(changePick(rv, 'radiusScale', v)), corner);
    });
  }
  c.append(row(k === 'families' ? 'p3-review-fonts' : 'p3-review-swatches', opts));
  return { options: c, asks };
};
