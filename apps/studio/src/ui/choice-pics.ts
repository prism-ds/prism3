/**
 * The small pictures a choice tile shows above its name (#5484, Q-CT1 A): the colors of the brand in view, in its Light,
 * drawn as the thing the choice changes. Decoration only (`aria-hidden`, brand content): the option's name says what it is.
 */
import { brandTheme, resolveAllModes, type BrandInput } from '@prism3/engine';
import { resolvedModes } from '../state/verdict';
import { brandState, currentMode, inMode, theme } from '../state/store';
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

/** The resolved roles of `input` in `mode`, for a picture of a choice the brand has not made. Kept while the brand is the
 *  same, since each answer is a whole resolve; `null` where the engine refuses it. */
let asked = '', answers = new Map<string, Record<string, { hex?: string }> | null>();
const rolesIf = (key: string, change: (b: BrandInput) => void, mode: string): Record<string, { hex?: string }> | null => {
  const now = JSON.stringify(brandState);
  if (now !== asked) { asked = now; answers = new Map(); }
  const k = `${mode}\n${key}`;
  if (!answers.has(k)) {
    const input = JSON.parse(now) as BrandInput;
    change(input);
    let roles: Record<string, { hex?: string }> | null = null;
    try { roles = (resolveAllModes(brandTheme(input)).find((m) => m.mode === mode)?.roles ?? null) as typeof roles; } catch { /* refused: drawn from what the brand has */ }
    answers.set(k, roles);
  }
  return answers.get(k)!;
};

/** Main button: the button each action palette would give, in the Light of the brand in view. */
export const actionPic = (palette: string): HTMLElement => {
  const mode = lightMode();
  const roles = rolesIf(`action ${palette}`, (b) => { b.actionPalette = palette; }, mode);
  const of = (role: string, otherwise: string): string => roles?.[role]?.hex ?? light(role, otherwise);
  const fill = of('interactive.primary.fill.rest', '#000000');
  const el = box(light('background.primary', '#ffffff'));
  el.append(mark(fill, of('interactive.primary.on-fill', '#ffffff'), fill));
  return el;
};

/** Dark sections: the band each palette would draw in `mode`, with a line of its text. */
export const bandPic = (palette: string, mode: string): HTMLElement => {
  const band = rolesIf(`band ${palette}`, (b) => {
    const steps = theme.palettes.find((p) => p.palette === palette)?.steps ?? [];
    // What choosing it writes (`setBandPalette`): the neutral takes the default, any other its darkest step.
    const at = { ...(b.surfaces?.[mode] ?? {}) } as Record<string, unknown>;
    if (palette === inMode('neutral', mode) || !steps.length) delete at.inverseBase;
    else at.inverseBase = { palette, step: Number(steps[steps.length - 1].key) };
    b.surfaces = { ...b.surfaces, [mode]: at } as BrandInput['surfaces'];
  }, mode);
  const now = resolvedModes(theme).find((m) => m.mode === mode)?.roles;
  const of = (role: string, otherwise: string): string => band?.[role]?.hex ?? now?.[role]?.hex ?? otherwise;
  const el = box(of('inverse.background.primary', '#000000'));
  const line = h('span', 'p3-tilepic-bar p3-tilepic-line');
  line.style.background = of('inverse.text.primary', '#ffffff');
  el.append(line);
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
