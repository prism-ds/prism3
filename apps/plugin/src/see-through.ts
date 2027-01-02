/**
 * WHAT IS SEEN ONLY BY WHAT IS UNDER IT (#7135 Q3, owner decision 2027-01-01; #7247): a piece that is nothing but a see-through fill, a Veil
 * say, stands on a checkerboard, as Studio's swatches do, so how much it lets through is clear in light and in dark.
 *
 * BY RULE, from the piece itself: nothing in it, no border and no shadow, and every fill lets something through in some mode of the file. So one
 * added later has it too, and a Banner, whose tint is only the ground of what is in it, doesn't.
 *
 * ONE SHAPE FOR ALL THE SQUARES, so a large one costs two layers. Its colors are the caller's to bind.
 */
import type { PNode, PanelVariable } from './doc-panel';

type Color = { a?: number };
type Paint = { visible?: boolean; opacity?: number; color?: Color; boundVariables?: { color?: { id: string } }; gradientStops?: readonly { color?: Color; boundVariables?: { color?: { id: string } } }[] };
const shown = (x: unknown): Paint[] => (Array.isArray(x) ? x as Paint[] : []).filter((p) => p.visible !== false);
/** Every value a variable has, in any mode, its aliases followed. */
export const valuesOf = (vars: readonly PanelVariable[], id: string, hop = 0): unknown[] => (hop > 8 ? [] : Object.values(vars.find((v) => v.id === id)?.valuesByMode ?? {}).flatMap((x) => {
  const to = x as { type?: string; id?: string } | undefined;
  return to?.type === 'VARIABLE_ALIAS' && to.id ? valuesOf(vars, to.id, hop + 1) : [x];
}));
const clear = (vars: readonly PanelVariable[], c: { color?: Color; boundVariables?: { color?: { id: string } } }): boolean =>
  (c.boundVariables?.color ? valuesOf(vars, c.boundVariables.color.id) : [c.color]).some((v) => ((v as Color | undefined)?.a ?? 1) < 1);
/** Whether `n` is nothing but fills that let what is under it through. */
export const seeThrough = (n: PNode, vars: readonly PanelVariable[]): boolean => {
  const fills = shown(n.fills);
  return fills.length > 0 && !(n.children ?? []).some((c) => c.visible !== false) && !shown(n.strokes).length && !shown((n as { effects?: unknown }).effects).length
    && fills.every((p) => (p.opacity ?? 1) < 1 || (p.gradientStops ? p.gradientStops.some((s) => clear(vars, s)) : clear(vars, p)));
};
/** Every other square of a board `w` by `h`, as one shape. The last ones are cut at its edge. */
export const checksSvg = (w: number, h: number, square: number): string => {
  let d = '';
  for (let y = 0, row = 0; y < h; y += square, row++) for (let x = row % 2 ? square : 0; x < w; x += 2 * square) { const r = Math.min(w, x + square), b = Math.min(h, y + square); d += `M${x} ${y}L${r} ${y}L${r} ${b}L${x} ${b}Z`; }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="${d}" fill="#000000"/></svg>`;
};
