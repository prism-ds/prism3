/**
 * Color's sample page (#5484; owner decisions Q-CT2 A and Q-CT10 B, the fuller sample as round three drew it): the open
 * brand in use, above the full lists on Color › Surfaces & fills and Interactive. Every word here is DRAFT for the owner.
 *
 * WHAT IT COVERS is the coverage table the owner took: `test-chrome.mjs` section `5484-sample` holds that list typed by
 * hand, and reads each part's color off the page against the engine's own answer.
 *
 * EVERY PAINTED PART NAMES ITS ROLES (`data-sg-binds`, `fill=` `ink=` `edge=`, as the Interactive section's buttons do), so
 * a test holds each to what it paints.
 *
 * A PICTURE, NOT CONTROLS. A button here is a span, so nothing takes a Tab stop or says it can be pressed. Its text is
 * read out as text. Its fonts and corner are the brand's own.
 */
import { opens, pressParts, PRESS_SAYS } from './press';
import type { ResolvedGradient, Theme } from '@prism3/engine';
import { h } from '../shell/dom';
import { brandControlShape } from '../state/shape-input';
import { currentMode, rp, subscribe, theme } from '../state/store';
import { resolvedModes } from '../state/verdict';
import { modeLabel } from '../shell/preview';
import { previewColumns } from './interactive';
import { buttonCornerPx } from './sections/button-layout';
import { SG_ICON } from './sections/cards';
import { SG_SURFACES, el, ground, hook, palSection, sgContext, specimen, type SgCtx, type SgRole } from './sections/kit';
import { cssStack, typeSamplePicks } from './sections/type-sample';
import { drawFace, faceDraw, italicIn, type HostFonts } from '../ui/fonts';
import type { PageLends } from './brand';

/** The CSS for a RESOLVED gradient: the engine's stops, at their positions, interpolated as it says. */
export const gradientCss = (g: ResolvedGradient): string => {
  const stops = g.stops.slice().sort((a, b) => a.position - b.position).map((s) => `${s.hex} ${Math.round(s.position * 100)}%`).join(', ');
  return g.kind === 'radial'
    ? `radial-gradient(${g.shape} at ${Math.round(g.center[0] * 100)}% ${Math.round(g.center[1] * 100)}% in ${g.interpolation}, ${stops})`
    : `linear-gradient(${g.angle}deg in ${g.interpolation}, ${stops})`;
};

type Paint = { readonly fill?: string; readonly ink?: string; readonly edge?: string };
/** Names the built-in button sets go by here. A set the brand added goes by its own. */
const SET_WORDS: Readonly<Record<string, string>> = { neutral: 'Gray', destructive: 'Delete' };
const STATUS = ['success', 'warning', 'danger', 'info'] as const;
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

type ColorSampleOptions = {
  /** Every button set the brand ships, as [name, column]. */
  readonly columns: ReadonlyArray<readonly [string, string]>;
  /** A control's corner, in px. */
  readonly corner: number;
  readonly fonts: HostFonts;
  /** Open the setting of the part that was pressed. */
  readonly open: (part: HTMLElement) => void;
};

const colorSample = (c: SgCtx, theme: Theme, o: ColorSampleOptions): HTMLElement => {
  const { cur } = c;
  const families = theme.typography.familiesByMode?.[cur] ?? theme.typography.families;
  const face = (group: string): string => cssStack(families.find((f) => f.group === group)?.stack ?? []);
  /** The engine's `transparent` resolves with black's hex and no alpha, so its path says it (`sections/fields.ts`). */
  const clear = (k: string): boolean => !!c.role(cur, k)?.path?.endsWith('.transparent');
  /** One painted part: its colors, each from the role it names. */
  const part = (cls: string, text: string | undefined, p: Paint, tag = 'span'): HTMLElement => {
    const n = el(tag, cls, text);
    if (p.fill) n.style.background = clear(p.fill) ? 'transparent' : c.paint(cur, p.fill);
    if (p.edge) n.style.borderColor = c.paint(cur, p.edge);
    // On Contrast, and wherever it shows: a part below its floor is ringed, dashed so color isn't the only sign.
    if (Object.values(p).some((k) => c.fails(cur, k))) n.dataset.below = 'true';
    if (p.ink) specimen(n).style.color = c.paint(cur, p.ink);
    n.dataset.sgBinds = Object.entries(p).map(([k, r]) => `${k}=${r}`).join(' ');
    return n;
  };
  const row = (cls: string, ...nodes: Node[]): HTMLElement => { const n = el('div', cls); n.append(...nodes); return n; };
  const quiet = (cls: string, text: string): HTMLElement => part(cls, text, { ink: 'text.secondary' }, 'p');
  const control = (text: string, p: Paint): HTMLElement => { const b = opens(part('p3-smp-btn', text, p), p.fill ?? p.edge!); b.style.borderRadius = `${o.corner}px`; return b; };
  const filled = (col: string, text: string, state = 'rest', inv = ''): HTMLElement =>
    control(text, { fill: `${inv}interactive.${col}.fill.${state}`, ink: `${inv}interactive.${col}.on-fill` });
  const field = (text: string, p: Paint): HTMLElement => opens(part('p3-smp-field', text, p), p.edge!);
  const rest = { fill: 'field.fill', edge: 'field.border.rest', ink: 'field.placeholder' };
  /** A control over the name of what it shows. */
  const named = (b: HTMLElement, name: string): HTMLElement => { b.setAttribute('aria-label', `${b.textContent}, ${name}`); return row('p3-smp-state', b, quiet('p3-smp-cap', name)); };
  const ringed = (b: HTMLElement, offset: number): HTMLElement => {
    b.style.outline = `2px solid ${c.paint(cur, 'border.focus')}`;
    b.style.outlineOffset = `${offset}px`;
    b.dataset.sgBinds += ' ring=border.focus';
    b.dataset.opens = 'border.focus';
    return b;
  };

  const body = el('p', 'p3-smp-p');
  body.append(opens(part('', 'Tasks, notes and dates stay together. ', { ink: 'text.primary' }), 'text.primary'),
    opens(part('p3-smp-link', 'See how it works', { ink: 'text.link.rest' }), 'text.link.rest'), ' · ', opens(part('p3-smp-link', 'A link you visited', { ink: 'text.link.visited' }), '@link-rung-visited'));
  const title = part('p3-smp-title', 'Plan the week in one place', { ink: 'text.primary' }, 'p');
  // #7091: in the brand's Title style, not only its font: its weight, its slant and its letter spacing. The size is the
  // sample's own, since a brand's can be larger than the card.
  const ty = theme.typography, style = typeSamplePicks(ty).find((x) => x.group === 'title');
  if (style) {
    opens(title, `type.${style.group}.${style.variant}`);
    const slant = italicIn(style, cur), stack = families.find((f) => f.group === 'title')?.stack ?? [];
    Object.assign(title.style, { fontFamily: cssStack(stack), fontStyle: slant ? 'italic' : 'normal', textTransform: style.textCase,
      letterSpacing: `${ty.letterSpacings.find((l) => l.key === (style.trackingByMode?.[cur] ?? style.tracking))?.em ?? 0}em` });
    drawFace(title, faceDraw(stack[0], (ty.weightRolesByMode?.[cur] ?? ty.weightRoles).find((w) => w.role === style.weightRole)?.value ?? 400, slant, o.fonts));
  }

  const card = part('p3-smp-card', undefined, { fill: 'foreground.primary', edge: 'border.primary' }, 'div');
  card.append(opens(part('p3-smp-b', 'A card on the page', { ink: 'text.primary' }, 'p'), 'foreground.primary'),
    row('p3-smp-row', filled('primary', 'On a card'), filled('neutral', 'Gray'), field('A field on a card', rest)));

  const dark = part('p3-smp-card p3-smp-row', undefined, { fill: 'inverse.background.primary', edge: 'inverse.border.primary' }, 'div');
  dark.append(opens(part('p3-smp-b', 'An inverse section', { ink: 'inverse.text.primary' }), 'inverse.background.primary'), filled('primary', 'Button', 'rest', 'inverse.'),
    opens(part('p3-smp-link', 'A link', { ink: 'inverse.text.link.rest' }), 'inverse.text.link.rest'));

  const icons = ['primary', 'secondary', 'brand', ...STATUS].map((k) => { const i = opens(part('p3-smp-ico', undefined, { ink: `icon.${k}` }), `icon.${k}`, `${cap(k)} icon`); i.innerHTML = SG_ICON; return i; });

  // The page under the scrim, dimmed, with the dialog's own panel over both.
  const scrim = part('p3-smp-pic', undefined, { fill: 'background.primary' }, 'div');
  scrim.append(opens(part('p3-smp-wash', undefined, { fill: 'scrim.default' }, 'div'), 'scrim.default', 'Scrim'),
    opens(part('p3-smp-panel p3-smp-b', 'Dialog', { fill: 'foreground.raised', ink: 'text.primary' }), 'foreground.raised'));
  // Glass over a picture: the only way to see through it. Each fill the brand has.
  const glass = row('p3-smp-pic p3-smp-behind', ...['surface', ...Object.keys(theme.glassRoles ?? {})]
    .filter((g) => c.role(cur, `glass.${g}`)).map((g) => opens(part('p3-smp-panel p3-smp-glass', g === 'surface' ? 'Glass' : `Glass ${g.replace(/-/g, ' ')}`, { fill: `glass.${g}`, ink: 'text.primary' }), `glass.${g}`)));
  glass.style.background = `linear-gradient(120deg, ${c.paint(cur, 'foreground.brand')}, ${c.paint(cur, 'foreground.info')})`;
  const gradients = (theme.gradient?.gradientsByMode?.[cur] ?? theme.gradient?.gradients ?? []).map((g, i) => {
    const n = opens(el('div', 'p3-smp-pic'), `@gradient-editor :nth-child(${i + 1})`, `Gradient ${g.name}`);
    n.dataset.gradient = g.name;
    n.style.background = gradientCss(g);
    return n;
  });

  const sec = palSection('Sample', `Your brand’s colors in use. ${PRESS_SAYS}`);
  sec.classList.add('p3-smp');
  sec.append(
    opens(part('p3-smp-tag', 'New', { edge: 'border.primary', ink: 'text.primary' }), 'border.primary'), title, body,
    opens(quiet('p3-smp-p', 'Secondary text looks like this, for details and dates.'), 'text.secondary'),
    quiet('p3-smp-sec', 'Buttons, in every state'),
    row('p3-smp-row p3-smp-states',
      ...(['rest', 'hover', 'pressed'] as const).map((s) => named(filled('primary', 'Save', s), cap(s))),
      named(ringed(filled('primary', 'Save'), 2), 'Focus'),
      named(control('Save', { fill: 'disabled.fill', ink: 'disabled.on-fill' }), 'Disabled'),
      named(control('Save', { edge: 'interactive.primary.border.rest', ink: 'interactive.primary.text.rest' }), 'Outline'),
      ...o.columns.filter(([, col]) => col !== 'primary').map(([n, col]) => named(filled(col, col === 'destructive' ? 'Delete' : 'Save'), SET_WORDS[col] ?? n))),
    quiet('p3-smp-sec', 'Fields'),
    row('p3-smp-row', field('Placeholder', rest), ringed(field('Typing', { ...rest, edge: 'border.focus', ink: 'text.primary' }), -1),
      field('Wrong', { ...rest, edge: 'border.danger', ink: 'text.primary' }), field('Disabled', { fill: 'field.fill', edge: 'disabled.border', ink: 'disabled.text' })),
    quiet('p3-smp-sec', 'Status'),
    row('p3-smp-grid', ...STATUS.map((s) => opens(part('p3-smp-chip', cap(s), { fill: `foreground.${s}-subtle`, ink: `text.${s}` }), `foreground.${s}-subtle`, `${cap(s)}, subtle`)),
      ...STATUS.map((s) => opens(part('p3-smp-chip', cap(s), { fill: `foreground.${s}`, ink: `text.on-${s}` }), `foreground.${s}`))),
    quiet('p3-smp-sec', 'Icons and borders'),
    row('p3-smp-row', ...icons, row('p3-smp-row p3-smp-lines', ...['primary', 'secondary', 'tertiary'].map((k) => opens(part('p3-smp-line', undefined, { edge: `border.${k}` }), `border.${k}`, `${cap(k)} border`)))),
    quiet('p3-smp-sec', 'Page backgrounds and a card'),
    row('p3-smp-grid', ...([['Page', 'background.primary'], ['Second', 'background.secondary'], ['Third', 'background.tertiary'], ['Card', 'foreground.primary']] as const)
      .map(([n, k]) => opens(part('p3-smp-chip', n, { fill: k, edge: 'border.primary', ink: 'text.primary' }), k))),
    card, dark,
    quiet('p3-smp-sec', gradients.length ? 'Dialog, glass and gradients' : 'Dialog and glass'),
    row('p3-smp-grid p3-smp-pics', scrim, glass, ...gradients),
  );
  const out = ground(c, sec, SG_SURFACES[0]);
  const box = out.querySelector<HTMLElement>('.sg-ground')!;
  box.style.fontFamily = face('body');
  pressParts(box, 'Sample', out.querySelector<HTMLElement>('.psec-d'), o.open);
  return out;
};

/** Put the sample into a Color page's preview, before `before` (first when none is given), and draw it on every edit and
 *  mode change. It is the preview's Sample side (`data-side-only`, `shell/frame.ts`). Its ground is pinned light, as every
 *  group's is (`groupCards`). */
export const mountColorSample = (stack: HTMLElement, cleanups: (() => void)[], lend: PageLends, before: Element | null = stack.firstElementChild): void => {
  const host = hook(h('div', 'p3-legacy-card p3-groups'), 'color-sample');
  host.dataset.sideOnly = 'sample';
  stack.insertBefore(host, before);
  const paint = (): void => {
    const all = resolvedModes(theme);
    const rolesByMode = new Map<string, Record<string, SgRole | undefined>>(all.map((x) => [x.mode as string, x.roles as Record<string, SgRole | undefined>]));
    const cur: string = rolesByMode.has(currentMode) ? currentMode : rp.modes[0];
    const c = sgContext({ rolesByMode, cur, opp: cur, namespace: theme.namespace, modeLabel, badges: false, paletteHex: () => null });
    // Only columns the engine resolved are drawn (an accent whose palette is gone resolves nothing).
    const columns = previewColumns().filter(([, col]) => !!c.role(cur, `interactive.${col}.fill.rest`));
    const sample = colorSample(c, theme, { columns, corner: buttonCornerPx(theme.dims, rp.modes, cur, brandControlShape(), 32), fonts: lend.fonts(), open: (p) => lend.openSetting?.(p) });
    sample.querySelector<HTMLElement>('.sg-ground')!.dataset.theme = 'light';
    host.replaceChildren(sample);
  };
  cleanups.push(subscribe('brand', paint), subscribe('mode', paint), subscribe('fonts', paint));
  paint();
};
