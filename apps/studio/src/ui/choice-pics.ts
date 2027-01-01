/**
 * The small pictures a choice tile shows above its name (#5484, Q-CT1 A): the colors of the brand in view, in its Light,
 * drawn as the thing the choice changes. Decoration only (`aria-hidden`, brand content): the option's name says what it is.
 */
import { brandTheme, resolveAllModes, type BrandInput } from '@prism3/engine';
import { resolvedModes } from '../state/verdict';
import { brandState, currentMode, inMode, theme } from '../state/store';
import { bandOf } from '../state/fills-input';
import { h } from '../shell/dom';

/** The Light of the brand in view: an added brand's modes draw that brand's, the file's own draw Light. */
const lightMode = (): string => {
  const brand = theme.customModes?.find((m) => m.name === currentMode)?.brand;
  return (brand !== undefined && theme.customModes?.find((m) => m.brand === brand && m.base === 'light')?.name) || 'light';
};
const light = (role: string, otherwise: string): string =>
  resolvedModes(theme).find((m) => m.mode === lightMode())?.roles[role]?.hex ?? otherwise;
const step = (palette: string, key: string, otherwise: string): string =>
  theme.palettes.find((p) => p.palette === palette)?.steps.find((s) => s.key === key)?.hex ?? otherwise;

const box = (background: string): HTMLElement => {
  const el = h('span', 'p3-tilepic');
  el.dataset.content = '';
  el.setAttribute('aria-hidden', 'true');
  el.style.background = background;
  return el;
};
/** A button, its label a bar: no words, so an option's text is its name alone. */
const mark = (background: string, ink: string, edge: string): HTMLElement => {
  const m = h('span', 'p3-tilepic-btn');
  m.style.background = background;
  m.style.borderColor = edge;
  const bar = h('span', 'p3-tilepic-bar');
  bar.style.background = ink;
  m.append(bar);
  return m;
};

/** Light's scrim alpha for each strength, the steps the engine's `SCRIM_STEPS` gives (`5484-tiles` types them too). */
const SCRIM_ALPHA: Record<string, number> = { standard: 0.4, strong: 0.8 };
/** Behind a dialog: the page under the scrim, and the panel over it. */
export const scrimPic = (strength: string): HTMLElement => {
  const page = light('background.primary', '#ffffff');
  const el = box(`linear-gradient(rgba(0, 0, 0, ${SCRIM_ALPHA[strength] ?? 0}), rgba(0, 0, 0, ${SCRIM_ALPHA[strength] ?? 0})), ${page}`);
  const panel = h('span', 'p3-tilepic-panel');
  panel.style.background = light('foreground.raised', page);
  el.append(panel);
  return el;
};

/** Hover fill: a hovered outline button under each method. */
export const hoverPic = (method: string): HTMLElement => {
  const ink = light('interactive.primary.text.hover', '#000000');
  const fill = light('interactive.primary.fill.hover', ink);
  const el = box(light('background.primary', '#ffffff'));
  el.append(method === 'solid' ? mark(fill, light('interactive.primary.on-fill', '#ffffff'), fill)
    : mark(method === 'wash' ? `color-mix(in srgb, ${ink} 12%, transparent)` : 'transparent', ink, ink));
  return el;
};

type Roles = Record<string, { hex?: string }> | null | undefined;
/** The brand in view's resolved roles in `mode`, which are already worked out. */
const rolesNow = (mode: string): Roles => resolvedModes(theme).find((m) => m.mode === mode)?.roles as Roles;

// ── Pictures of a choice the brand has not made ─────────────────────────────────────────
// Each is a whole resolve of the brand with that one choice changed, which is too slow to do for every tile inside an edit.
// So a tile is drawn with the colors it had, and worked out again after the page has painted, one resolve a task, and only
// when something that can change it has: everything in the brand but the choice itself.
type Job = { el: HTMLElement; run: () => void };
const drawn = new Map<string, { sig: string; colors: string[] }>();
let queue: Job[] = [];
const step1 = (): void => {
  const job = queue.shift();
  if (job?.el.isConnected) job.run();
  if (queue.length) setTimeout(step1);
};
const afterPaint = (job: Job): void => {
  if (!queue.length) requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(step1)));
  queue.push(job);
};

/** Draw `el` from `colors` of the brand with `change` made, now from what was last worked out under `key`, and again after
 *  paint (`data-pending` until then) if the brand has changed since in anything but what `without` leaves out. `null` colors
 *  where the engine refuses the choice: drawn from `refused`. */
const later = (el: HTMLElement, key: string, without: (b: BrandInput) => void, change: (b: BrandInput) => void,
  mode: string, colors: (roles: Roles) => string[], paint: (c: string[]) => void): void => {
  const rest = structuredClone(brandState) as BrandInput;
  without(rest);
  const sig = JSON.stringify(rest);
  const had = drawn.get(key);
  paint(had?.colors ?? colors(rolesNow(mode)));
  if (had?.sig === sig) return;
  el.dataset.pending = 'true';
  afterPaint({ el, run: () => {
    const input = structuredClone(brandState) as BrandInput;
    change(input);
    let roles: Roles;
    try { roles = resolveAllModes(brandTheme(input)).find((m) => m.mode === mode)?.roles as Roles; } catch { roles = rolesNow(mode); }
    const c = colors(roles);
    drawn.set(key, { sig, colors: c });
    paint(c);
    delete el.dataset.pending;
  } });
};

/** Main button: the button each action palette would give, in the Light of the brand in view. */
export const actionPic = (palette: string): HTMLElement => {
  const mode = lightMode();
  const el = box(light('background.primary', '#ffffff'));
  const button = mark('transparent', 'transparent', 'transparent');
  el.append(button);
  const colors = (roles: Roles): string[] => [roles?.['interactive.primary.fill.rest']?.hex ?? '#000000', roles?.['interactive.primary.on-fill']?.hex ?? '#ffffff'];
  const paint = ([fill, ink]: string[]): void => {
    button.style.background = fill!;
    button.style.borderColor = fill!;
    (button.firstElementChild as HTMLElement).style.background = ink!;
  };
  // The palette in use is the brand as it stands.
  if (palette === (brandState.actionPalette ?? 'primary')) paint(colors(rolesNow(mode)));
  else later(el, `action ${mode} ${palette}`, (b) => { delete b.actionPalette; }, (b) => { b.actionPalette = palette; }, mode, colors, paint);
  return el;
};

/** Dark sections: the band each palette would draw in `mode`, with a line of its text. The checked tile is the band the
 *  brand has, whatever step was picked for it: pressing it writes nothing. */
export const bandPic = (palette: string, mode: string): HTMLElement => {
  const el = box('transparent');
  const line = h('span', 'p3-tilepic-bar p3-tilepic-line');
  el.append(line);
  const colors = (roles: Roles): string[] => [roles?.['inverse.background.primary']?.hex ?? '#000000', roles?.['inverse.text.primary']?.hex ?? '#ffffff'];
  const paint = ([band, ink]: string[]): void => { el.style.background = band!; line.style.background = ink!; };
  if (palette === bandOf(mode).palette) { paint(colors(rolesNow(mode))); return el; }
  const without = (b: BrandInput): void => { if (b.surfaces?.[mode]) delete (b.surfaces[mode] as Record<string, unknown>).inverseBase; };
  later(el, `band ${mode} ${palette}`, without, (b) => {
    const steps = theme.palettes.find((p) => p.palette === palette)?.steps ?? [];
    // What choosing it writes (`setBandPalette`): the neutral takes the default, any other its darkest step.
    const at = { ...(b.surfaces?.[mode] ?? {}) } as Record<string, unknown>;
    if (palette === inMode('neutral', mode) || !steps.length) delete at.inverseBase;
    else at.inverseBase = { palette, step: Number(steps[steps.length - 1].key) };
    b.surfaces = { ...b.surfaces, [mode]: at } as BrandInput['surfaces'];
  }, mode, colors, paint);
  return el;
};

/** Gray buttons: a light gray fill, or a near black one. */
export const emphasisPic = (emphasis: string): HTMLElement => {
  const neutral = inMode('neutral', lightMode());
  const dark = step(neutral, '950', '#111111');
  const fill = emphasis === 'strong' ? dark : step(neutral, '200', '#d9d9d9');
  const el = box(light('background.primary', '#ffffff'));
  el.append(mark(fill, emphasis === 'strong' ? light('background.primary', '#ffffff') : dark, fill));
  return el;
};
