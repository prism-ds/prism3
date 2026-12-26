/**
 * WHICH BINDINGS ARE THIS BRAND'S (#5563): of the variables and styles a layer scan found in use, the ids of the ones the
 * open brand put in this file. Remap leaves those alone. Pure: names in, ids out; it reads no file.
 *
 *   · A variable is the brand's when it is local and its name starts with the brand's root (`rootOf`).
 *   · A style is the brand's when it is local and has a name the brand's theme writes: a text style, or a shadow, blur or
 *     gradient. Prism3's styles carry no root, so the names come from the plans Apply theme writes.
 * Anything from another library, or local and named otherwise, is not: that is what a remap is for.
 */
import { buildStylesPlan, buildTextStylePlan, rootOf } from '@prism3/engine/figma';
import type { Theme } from '@prism3/engine';
import type { LayerScan } from './layer-scan';

/** The names of every style the brand's theme writes: its text styles, then its shadows, blurs and gradients. */
export const ownStyleNames = (theme: Theme): Set<string> => { const plan = buildStylesPlan(theme); return new Set([...buildTextStylePlan(theme), ...plan.effects, ...plan.paints].map((s) => s.name)); };

export const ownBindings = (scan: Pick<LayerScan, 'values'>, theme: Theme): string[] => {
  const own = new Set<string>();
  let styles: Set<string> | null = null;      // built only when a local style is in use
  for (const { binding: b } of scan.values) {
    if (b.kind === 'raw' || b.remote || b.name === null || own.has(b.id)) continue;
    if (b.kind === 'variable') { if (rootOf(b.name) === theme.root) own.add(b.id); continue; }
    if ((styles ??= ownStyleNames(theme)).has(b.name)) own.add(b.id);
  }
  return [...own];
};
