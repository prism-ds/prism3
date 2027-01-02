/**
 * THE CONTRAST PAIRS A KEPT COLOR FAILS (#678, Q678.6, built as A): Prism3 checks each text, glyph and edge against the surface it sits on, and then a color somebody changed by hand is
 * kept in its place. So every pair one of those reaches is measured again with theirs in it, and one that was met and isn't any more is named.
 *
 * ONLY WHAT MOVED. A role reads its color through its links, in its mode and its brand, as the next update would leave them. One that meets no changed value on the way is as Prism3
 * checked it. The pairs and their floors are the engine's own list (`contrastChecks`), so none is kept here.
 *
 * WHAT IT CAN'T MEASURE: a color of theirs that is see-through, or a library's. It decides nothing, and only reads.
 */
import { contrast, contrastChecks, contrastOnSurface, fileBrandSlug, floorRatio, formatRatio, hexToRgb, modesAsBrands, resolveAllModes } from '@prism3/engine';
import type { ThemePlans } from './apply-theme';
import { COLOR_NAMES } from './preflight';
import type { EditedHere } from './theme-edits';
import { hexOf } from './theme-record';

export type BrokenPair = { readonly role: string; readonly against: string; readonly mode: string; readonly ratio: number; readonly min: number };
type Row = { readonly modes: readonly string[]; readonly to: readonly (string | null)[]; readonly values: readonly unknown[] };
const isColor = (x: unknown): x is Parameters<typeof hexOf>[0] => !!x && typeof x === 'object' && typeof (x as { r?: unknown }).r === 'number';

export const brokenPairs = (p: ThemePlans, edits: readonly EditedHere[]): BrokenPair[] => {
  /** Each color somebody set, by its name and the mode Prism3 wrote it in. */
  const theirs = new Map<string, { to?: string; color?: string }>();
  for (const e of edits) if (!('style' in e)) for (const m of e.modes) if (m.yours.color && !m.yours.text.includes('%')) theirs.set(`${e.name}\n${m.was}`, { ...(m.to ? { to: m.to } : {}), color: m.yours.color });
  if (!theirs.size) return [];
  const { theme } = p, rows = new Map<string, Row>();
  for (const r of p.colorPlan.palette) rows.set(r.name, { modes: [], to: [], values: [r.value] });
  const links = new Map(p.colorPlan.color.aliases.map((r) => [r.name, r.targetsByMode]));
  for (const r of p.colorPlan.color.create) rows.set(r.name, { modes: p.colorPlan.color.modes, to: links.get(r.name) ?? [], values: r.valuesByMode });
  for (const c of p.brandPlan) for (const r of c.rows) rows.set(r.name, { modes: c.modes, to: r.aliasByMode, values: r.valuesByMode });
  const root = p.colorPlan.color.create[0]?.name.split('/')[0] ?? '', own = p.brandPlan[0]?.modes[0];
  /** What a variable comes to in an appearance and a brand, and whether one of theirs is on the way. */
  const comesTo = (name: string, modes: readonly string[], depth = 0): { hex: string; moved: boolean } | null => {
    const r = rows.get(name), i = r ? Math.max(0, r.modes.findIndex((m) => modes.includes(m))) : -1, mode = r?.modes[i];
    const set = mode !== undefined ? theirs.get(`${name}\n${mode}`) : [...theirs].find(([k]) => k.startsWith(`${name}\n`))?.[1];
    const to = set ? set.to : r?.to[i];
    if (to && depth < 10) { const on = comesTo(to, modes, depth + 1); if (on) return { hex: on.hex, moved: on.moved || !!set }; }
    if (set) return set.color ? { hex: set.color, moved: true } : null;
    const x = r?.values[i];
    return isColor(x) ? { hex: hexOf({ ...x, a: 1 }), moved: false } : null;
  };
  const out: BrokenPair[] = [], custom = modesAsBrands(theme.customModes ?? [], own ?? fileBrandSlug(p.theme.id, root));
  for (const m of resolveAllModes(theme)) {
    const c = custom.find((x) => x.name === m.mode), appearance = c?.base ?? m.mode;
    if (!p.colorPlan.color.modes.includes(appearance) && !p.colorPlan.color.modes.includes(m.mode)) continue;
    const modes = [...(p.colorPlan.color.modes.includes(m.mode) ? [m.mode] : [appearance]), c?.brand ?? own ?? ''], moved = new Set<string>();
    const roles = Object.fromEntries(Object.entries(m.roles).map(([role, r]) => {
      const now = comesTo(`${root}/${COLOR_NAMES.color}/${role.replace(/\./g, '/')}`, modes);
      if (!now?.moved) return [role, r];
      moved.add(role);
      return [role, { ...r, hex: now.hex }];
    }));
    for (const k of contrastChecks(m, theme.colorFormat)) {
      const step = roles[k.against] ? null : comesTo(`${root}/core/palette/${k.against.replace(/\./g, '/')}`, modes);
      if (!roles[k.role] || !(moved.has(k.role) || moved.has(k.against) || step?.moved) || (!roles[k.against] && !step)) continue;
      const ink = hexToRgb(roles[k.role]!.hex), ratio = step ? contrast(ink, hexToRgb(step.hex)) : contrastOnSurface(ink, roles, k.against, theme.colorFormat);
      if (floorRatio(ratio) < k.min && floorRatio(k.ratio) >= k.min) out.push({ role: k.role.replace(/\./g, '/'), against: k.against.replace(/\./g, '/'), mode: m.mode, ratio, min: k.min });
    }
  }
  return out.filter((x, i) => out.findIndex((y) => y.role === x.role && y.against === x.against && y.mode === x.mode) === i);
};

/** DRAFT: the row's line, and the result's. It names two, the ones furthest below. */
export const brokenPairsLine = (l: readonly BrokenPair[]): string => {
  if (!l.length) return '';
  const worst = [...l].sort((a, b) => a.ratio / a.min - b.ratio / b.min).slice(0, 2).map((x) => `${x.role} on ${x.against} in ${x.mode} is ${formatRatio(x.ratio)}, and needs ${formatRatio(x.min)}`);
  return `With your colors kept, ${l.length === 1 ? 'a contrast pair Prism3 checks fails' : `${l.length} contrast pairs Prism3 checks fail`}: ${worst.join('; ')}${l.length > 2 ? `; and ${l.length - 2} more` : ''}.`;
};
