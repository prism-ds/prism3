/**
 * What is below contrast in one mode, and what fixes each (#5484, Q-CT5 A). DOM-free, so `test-fills-input.ts` runs it
 * in Node. Every string here is DRAFT for the owner.
 *
 * ONE FIX FOR EACH CAUSE. The engine lists every check below its floor (`contrastChecks`, the list the verdict counts). A
 * failure's cause is the color a person set: the role itself, the text its icon matches, or the ground it is measured on.
 * Failures with one cause are one fix, led by the worst; the rest are `also`, since they are fixed with it. With nothing set
 * by hand there is no "Use automatic" to offer: the fix is another shade for the role, where a row sets it.
 *
 * WRITES are the rows' own (`setRowOverride`, `writeInteractiveRow`), so a fix here is the brand a press on the row makes.
 */
import { contrast, contrastChecks, hexToRgb, resolveAllModes, type ContrastCheck, type Theme } from '@prism3/engine';
import { brandState, theme } from './store';
import { resolvedModes } from './verdict';
import {
  BORDER_ROWS, FIELD_ROWS, FILL_ROWS, FOREGROUND_ROWS, ICON_ROWS, TEXT_ROWS, iconsPaired, overrideOf, paletteOf, rolesIn, setRowOverride, stepHex, stepOfPath, type FillRow,
} from './fills-input';
import {
  DISABLED_ROWS, INTERACTIVE_ROWS, anchorOf, baselineRoleOf, interactivePaletteOf, interactiveRowsFor, isTextLinkRow, linkSurfacesOf, overrideHeldOf, pickerPalettesOf, unanchored, unoverridden, writeInteractiveRow,
  type InteractiveRow,
} from './interactive-input';
import { homeOfRole, kindOf, type HomePage, type PairKind } from './contrast-pairs';

export type Shade = { readonly palette: string; readonly step: string };
/** A color as it resolves: what Automatic gives, which may be a wash, or a color with no step (White). */
export type AutoColor = { readonly path?: string; readonly alpha?: number; readonly hex?: string };
/** A color a person can set, wherever its row is. */
export type SetRow = {
  readonly role: string; readonly label: string; readonly palettes: readonly string[];
  /** The shade set by hand in the mode, or null. */
  readonly held: Shade | null;
  /** What it takes with nothing set, by its own path. Resolved when asked for: it costs a resolve. */
  readonly auto: () => AutoColor | undefined;
  readonly write: (s: Shade | undefined) => void;
  /** A text link can't be set below its floor (#2990), on its ground or on the `also` surfaces it sits on. */
  readonly blockBelow: boolean;
  readonly also?: readonly string[];
};
export type Failure = { readonly role: string; readonly label: string; readonly kind: PairKind; readonly check: ContrastCheck; readonly inkHex: string; readonly groundHex: string };
export type Fix = {
  readonly lead: Failure;
  /** The color to change, or null where no row sets it (a focus ring): then only its page can. */
  readonly set: SetRow | null;
  /** The other failures this fix answers for. */
  readonly also: readonly Failure[];
  readonly page: HomePage;
};

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const FILLS: readonly FillRow[] = [...FOREGROUND_ROWS, ...FILL_ROWS, ...TEXT_ROWS, ...BORDER_ROWS, ...ICON_ROWS, ...FIELD_ROWS];
const fillRowOf = (role: string): FillRow | undefined => FILLS.find((r) => r.role === role);
/** The color a derived one is drawn from: a button's icon and indicator take its text, its focused and selected states its
 *  resting one, and a link's states its resting link. */
const drawnFrom = (role: string): string => /interactive\./.test(role)
  ? role.replace(/\.(?:icon|indicator)\.(\w+)$/, '.text.$1').replace(/\.(?:focused|selected)$/, '.rest')
  : role.replace(/\.link\.[^.]+$/, '.link.rest');
const intRowOf = (role: string): InteractiveRow | undefined => {
  const key = drawnFrom(role);
  return [...INTERACTIVE_ROWS, ...(theme.interactivePalettes ?? []).flatMap((p) => interactiveRowsFor(p.name, p.palette)), ...DISABLED_ROWS]
    .find((r) => r.role === key && r.write !== 'readout');
};

/** A color's plain name away from its section: "Primary border", "Primary buttons: fill, hover". */
export const plainName = (role: string): string => {
  const f = fillRowOf(role);
  if (f) {
    const kind = /(?:^|\.)(border|icon)\./.exec(role)?.[1], isField = role.includes('field.');
    const bare = /(?:^|\.)foreground\./.test(role) ? 'fill' : isField ? undefined : kind;
    return `${bare ? f.label.replace(/^(\w+)/, `$1 ${bare}`) : f.label}${role.startsWith('inverse.') && !/inverse/.test(f.label) ? ', inverse' : ''}`;
  }
  const i = intRowOf(role);
  if (i?.column) {
    const [, part, st] = /\.(icon|indicator)\.(\w+)$/.exec(role) ?? [, i.group.replace(/ · inverse$/, '').toLowerCase(), role.split('.').pop()!];
    return `${cap(i.column)} buttons: ${[part, ...(/^(hover|pressed|focused|selected)$/.test(st!) ? [st] : []), ...(role.startsWith('inverse.') ? ['inverse'] : [])].join(', ')}`;
  }
  if (i?.group === 'Disabled colors') return `Disabled ${i.label.toLowerCase()}`;
  const state = /\.link\.([^.]+)$/.exec(role)?.[1];
  if (i) return `${i.label}${state && state !== 'rest' ? `, ${state}` : ''}`;
  return cap(role.replace(/[.-]/g, ' '));
};

/** What a check is measured against, as it reads after the ratio: a ground ("on the page"), or the label a fill holds. */
export const groundName = (against: string): string => {
  const s = against.startsWith('inverse.') ? ', inverse' : '', b = /background\.(\w+)$/.exec(against)?.[1];
  if (b) return `on ${b === 'primary' ? 'the page' : `the ${b === 'secondary' ? 'second' : 'third'} background`}${s}`;
  if (fillRowOf(against) || intRowOf(against)) { const n = plainName(against); return `${kindOf(against) === 'text' ? 'with' : 'on'} ${n.charAt(0).toLowerCase()}${n.slice(1)}`; }
  return `on the contrast background, ${cap(against.replace('.', ' '))}`;
};

/** The row that sets `role` in `mode`, or null where none does. */
export const setRowOf = (role: string, mode: string): SetRow | null => {
  const f = fillRowOf(role);
  if (f) {
    const palette = paletteOf(f), held = overrideOf(mode, role), at = brandState.overrides?.[mode]?.[role]?.palette;
    return { role, label: plainName(role), palettes: [palette], held: held === undefined ? null : { palette: at || palette, step: held }, blockBelow: false,
      auto: () => baselineRoleOf(role, mode, unoverridden(role, mode)), write: (s) => setRowOverride(mode, f, s?.step) };
  }
  const r = intRowOf(role);
  if (!r) return null;
  const palette = interactivePaletteOf(r), anchor = r.write === 'anchor' ? anchorOf(mode, r.column!) : undefined;
  const link = r.write === 'link-family' ? overrideOf(mode, r.role) : undefined;
  return { role: r.role, label: plainName(r.role), palettes: pickerPalettesOf(mode, r), blockBelow: isTextLinkRow(r),
    held: anchor !== undefined ? { palette, step: String(anchor) } : link !== undefined ? { palette, step: link } : overrideHeldOf(mode, r),
    also: isTextLinkRow(r) ? linkSurfacesOf(r.role) : undefined,
    auto: () => baselineRoleOf(r.role, mode, r.write === 'anchor' ? unanchored(mode, r.column!) : unoverridden(r.role, mode)),
    write: (s) => writeInteractiveRow(mode, r, s && (r.write === 'inverse-fill' || s.palette !== palette ? `${s.palette}::${s.step}` : s.step)) };
};

const groundHexOf = (roles: ReturnType<typeof rolesIn>, against: string): string => {
  const at = stepOfPath(`palette.${against}`);
  return roles[against]?.hex ?? (at && stepHex(at.palette, at.step)) ?? '#ffffff';
};

/** Every fix `mode` needs, worst first, kept until the theme changes: a cause may cost a resolve. */
let kept: { theme: Theme; mode: string; fixes: Fix[] } | null = null;
export const fixesIn = (mode: string): Fix[] => {
  if (kept?.theme !== theme || kept.mode !== mode) kept = { theme, mode, fixes: findFixes(mode) };
  return kept.fixes;
};
const findFixes = (mode: string): Fix[] => {
  const m = resolvedModes(theme).find((x) => x.mode === mode);
  if (!m) return [];
  const roles = rolesIn(mode), worst = new Map<string, ContrastCheck>();
  for (const c of contrastChecks(m, theme.colorFormat)) {
    if (c.ratio + 1e-9 >= c.min) continue;
    const was = worst.get(c.role);
    if (!was || c.ratio - c.min < was.ratio - was.min) worst.set(c.role, c);
  }
  /** The color set by hand that this failure comes from, or the role itself. */
  const causeOf = (c: ContrastCheck): string => {
    if (setRowOf(c.role, mode)?.held) return c.role;
    const follows = iconsPaired() ? fillRowOf(c.role)?.follows : undefined;
    if (follows && setRowOf(follows, mode)?.held) return follows;
    if (roles[c.against] && setRowOf(c.against, mode)?.held) return c.against;
    return moved.get(c.role) ?? (follows && worst.has(follows) ? follows : c.role);
  };
  // A color may be dragged below its floor by one that is neither (a link by a tint its text shares): take each color set
  // by hand away, and see which failures go with it. Only while a failure has no set color of its own.
  const moved = new Map<string, string>(), set = Object.keys(theme.overrides?.[mode] ?? {});
  const left = (): ContrastCheck[] => [...worst.values()].filter((c) => { const at = setRowOf(causeOf(c), mode); return !at?.held; });
  for (const role of set) {
    const rest = left();
    if (!rest.length) break;
    const ov = { ...theme.overrides![mode] };
    delete ov[role];
    const without = resolveAllModes({ ...theme, overrides: { ...theme.overrides, [mode]: ov } }).find((x) => x.mode === mode);
    if (!without || !setRowOf(role, mode)) continue;
    const still = new Set(contrastChecks(without, theme.colorFormat).filter((c) => c.ratio + 1e-9 < c.min).map((c) => c.role));
    for (const c of rest) if (!still.has(c.role)) moved.set(c.role, role);
  }
  const by = new Map<string, Failure[]>();
  for (const c of worst.values()) {
    const cause = causeOf(c), set = setRowOf(cause, mode)?.role ?? cause;
    const f: Failure = { role: c.role, label: plainName(c.role), kind: kindOf(c.role), check: c, inkHex: roles[c.role]?.hex ?? '#000000', groundHex: groundHexOf(roles, c.against) };
    by.set(set, [...(by.get(set) ?? []), f]);
  }
  const margin = (f: Failure): number => f.check.ratio - f.check.min;
  return [...by].map(([cause, fs]) => {
    const own = fs.find((f) => f.role === cause), rest = [...fs].sort((a, b) => margin(a) - margin(b));
    const lead = own ?? rest[0]!;
    return { lead, set: setRowOf(cause, mode), also: rest.filter((f) => f !== lead), page: homeOfRole(cause, true) };
  }).sort((a, b) => margin(a.lead) - margin(b.lead));
};

/** The lead's ratio with its own color on automatic. Null when the color to change is its ground, where the lead may move
 *  too, and for a see-through color, which has no ratio of its own. */
export const autoRatio = (fix: Fix, auto: AutoColor): number | null =>
  auto.hex && (auto.alpha ?? 1) >= 1 && fix.set?.role === fix.lead.role ? contrast(hexToRgb(auto.hex), hexToRgb(fix.lead.groundHex)) : null;

export const FIX_COPY = {
  below: (n: number, mode: string): string => `${n} ${n === 1 ? 'color is' : 'colors are'} below contrast in ${mode}`,
  passes: (mode: string): string => `${mode} passes every check`,
  checks: (n: number): string => `${n} checks. Nothing to fix.`,
  measures: (ratio: string, ground: string, kind: PairKind, min: string): string => `${ratio} ${ground}. ${kind === 'text' ? 'Text needs' : 'It needs'} ${min}.`,
  chose: (shade: string, target: string | null, auto: string, ratio: string | null): string => `You chose ${shade}${target ? ` for ${target}` : ''}. Automatic is ${auto}${ratio ? `, at ${ratio}` : ''}.`,
  also: (names: readonly string[]): string => `Fixed with it: ${names.join('; ')}.`,
  fixed: (ratio: string): string => `Fixed. It measures ${ratio} now.`,
  auto: 'Use automatic',
  choose: 'Choose another shade',
  open: (page: string): string => `Open ${page}`,
  elsewhere: (mode: string, n: number): string => `${mode} has ${n} below contrast.`,
  show: (mode: string): string => `Show ${mode}`,
  near: 'Close to the limit',
  nearLine: (n: number): string => `${n} ${n === 1 ? 'passes' : 'pass'} by a small margin`,
  how: 'How contrast is checked',
  settings: (n: number): string => `${n} settings`,
} as const;
