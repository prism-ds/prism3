/**
 * Color › Contrast's contrast views, as data (#5095 S1; the owner's decisions of 2026-12-07: option A, rows link only;
 * the words owner-approved 2026-12-07). DOM-free, so `test-contrast-pairs.ts` imports it in Node.
 *
 * WHAT IT READS. Only what the engine gives: each mode's contrast checks (`contrastChecks`), its resolved roles for their
 * colors, its `warnings`, and `resolvePreview().contracts`.
 *
 * WHAT IT COUNTS. The Roles list is exactly the set the verdict counts (`state/verdict.ts`): every check the engine
 * lists, in every mode the brand ships. A role also held on a second ground is a pair of its own there (#6057). A pair is
 * below its floor by the verdict's own test (`ratio + 1e-9 < min`), so the tiles and the verdict cannot disagree on a
 * borderline ratio. Each pair in each mode is one check: below floor, near floor (at or above it by less than `NEAR_FLOOR_MARGIN`), or
 * pass. The three add up to the verdict's total. `test-contrast-pairs.ts` holds that against `verdictOf`, and
 * `test-chrome.mjs` section 5095 holds the drawn tiles and cells against the verdict on the bar.
 *
 * WHERE A PAIR IS SET. Rows link only, never edit (owner decision 2, 2026-12-07): each pair names the pages whose
 * settings move it. The ink's page by its family (`homeOfRole`); a ground that is a ramp step, not a role, is the
 * contrast floor, which Color › Contrast sets.
 */
import { contrast, contrastChecks, hex, hexToRgb, shownColors, type ContrastCheck, type ModeResult } from '@prism3/engine';

export type PairMode = ModeResult;
type PairRole = ModeResult['roles'][string];
type ColorFormat = Parameters<typeof contrastChecks>[1];

/** Within this much above its floor, a pair is "near floor" (the wireframe's "within a threshold"); a ratio, as the
 *  floors are. The owner's call, 2026-12-07 on #5120: 0.25 (it was 0.5). */
export const NEAR_FLOOR_MARGIN = 0.25;

export type Verdict3 = 'below' | 'near' | 'pass';
/** The verdict's own test, and the near band above it. */
export const judge = (ratio: number, min: number): Verdict3 =>
  ratio + 1e-9 < min ? 'below' : ratio - min < NEAR_FLOOR_MARGIN ? 'near' : 'pass';

/** Text, or not text (an icon, a fill, a border, an indicator). By the role's own name: a `text`, `on-fill` or
 *  `placeholder` segment is read as text. */
export type PairKind = 'text' | 'non-text';
export const kindOf = (role: string): PairKind =>
  role.split('.').some((s) => s === 'text' || s === 'on-fill' || s === 'placeholder') ? 'text' : 'non-text';

/** The page that sets a role, by its family. A ground that is a ramp step (not a role) is the contrast floor. */
export type HomePage = 'fills' | 'interactive' | 'contrast';
export const homeOfRole = (role: string, isRole: boolean): HomePage => {
  if (!isRole) return 'contrast';
  const p = role.startsWith('inverse.') ? role.slice('inverse.'.length) : role;
  if (p.startsWith('disabled.')) return 'contrast';
  if (p.startsWith('interactive.') || p.includes('.link.')) return 'interactive';
  return 'fills';
};

/** One role's check in one mode. */
export type Cell = {
  readonly ratio: number; readonly min: number; readonly against: string; readonly state: Verdict3;
  readonly inkHex: string; readonly groundHex: string | null;
  readonly model: PairRole['model']; readonly legibleFor?: string; readonly alpha?: number;
};
/** A role on one of its grounds, every mode. `key` tells a role's pairs apart: the role for its own ground, `role@second`
 *  or `role@tier` for another ground it is also held on (#6057). `worst` is its lowest margin (ratio minus floor) over the
 *  modes it is checked in. */
export type RolePair = {
  readonly key: string; readonly role: string; readonly own: boolean; readonly kind: PairKind; readonly byMode: Readonly<Record<string, Cell | undefined>>; readonly worst: number;
};
const keyOf = (c: ContrastCheck): string => (c.pair === 'own' ? c.role : `${c.role}@${c.pair}`);

/** A ground's hex in a mode: a role's, a ramp step's (`neutral.050`), or plain `white` or `black`, the contrast floor's name
 *  when a brand's second surface is one (#6236). Every page reads a ground here, as the engine's `overrideGroundRgb` does. */
export type GroundHex = (mode: { readonly roles: Readonly<Record<string, { readonly hex: string } | undefined>> }, ground: string) => string | null;
export const groundHexer = (paletteHex: (palette: string, step: string) => string | null): GroundHex => (m, g) => {
  const r = m.roles[g];
  if (r) return r.hex;
  if (g === 'white' || g === 'black') return g === 'white' ? '#ffffff' : '#000000';
  const i = g.lastIndexOf('.');
  return i > 0 ? paletteHex(g.slice(0, i), g.slice(i + 1)) : null;
};

/** The contrast floor in each standard mode the brand ships: `[mode, step]`, the ground `foreground.brand` is measured
 *  against there. Read by the Floor setting tile here and by the Contrast card's floor line (`shell/preview.ts`). */
export const floorSteps = (all: readonly { readonly mode: string; readonly roles: Readonly<Record<string, { readonly against?: string } | undefined>> }[],
  modes: readonly string[]): (readonly [string, string])[] =>
  modes.filter((m) => m === 'light' || m === 'dark')
    .map((m) => [m, all.find((x) => x.mode === m)?.roles['foreground.brand']?.against ?? ''] as const).filter(([, f]) => f);

/** The color a see-through ground shows as where `ink` reads worst on it, which is what its ratio measures (#5792). */
export const washHex = (m: PairMode, ground: string, ink: string, format: ColorFormat): string | null => {
  const g = m.roles[ground];
  if (!g?.tint || g.model !== 'ink-on-surface') return null;
  const on = (c: Parameters<typeof hex>[0]): number => contrast(hexToRgb(ink), c);
  return hex(shownColors(m.roles, ground, format).reduce((a, b) => (on(b) < on(a) ? b : a)));
};

/** Every pair the engine checks, with a cell per mode it is checked in, in `modes`' order. Not sorted. */
export const rolePairs = (all: readonly PairMode[], modes: readonly string[], hexOf: GroundHex, format: ColorFormat = 'hex'): RolePair[] => {
  const pairs = new Map<string, { role: string; own: boolean; byMode: Record<string, Cell | undefined>; worst: number }>();
  for (const mode of modes) {
    const m = all.find((x) => x.mode === mode);
    if (!m) continue;
    for (const c of contrastChecks(m, format)) {
      const key = keyOf(c), own = c.pair === 'own', r: PairRole = m.roles[c.role]!;
      const p = pairs.get(key) ?? pairs.set(key, { role: c.role, own, byMode: {}, worst: Infinity }).get(key)!;
      p.byMode[mode] = { ratio: c.ratio, min: c.min, against: c.against, state: judge(c.ratio, c.min), inkHex: r.hex,
        groundHex: washHex(m, c.against, r.hex, format) ?? hexOf(m, c.against),
        // A wash is drawn as one on its own ground; its color on another is measured as it stands.
        ...(own ? { model: r.model, legibleFor: r.legibleFor, alpha: r.alpha } : { model: 'ink-on-surface' }) };
      p.worst = Math.min(p.worst, c.ratio - c.min);
    }
  }
  return [...pairs].map(([key, p]) => ({ key, ...p, kind: kindOf(p.role) }));
};

/** Lowest margin first (failing, then near floor, then the rest), ties by name so the order is stable. */
export const byMargin = <T extends { readonly worst: number }>(rows: readonly T[], name: (r: T) => string): T[] =>
  [...rows].sort((a, b) => a.worst - b.worst || name(a).localeCompare(name(b)));

export type Tally = { readonly below: number; readonly near: number; readonly pass: number; readonly total: number };
/** The tiles: every cell of `pairs` in `modes`, by state. */
export const tallyOf = (pairs: readonly RolePair[], modes: readonly string[]): Tally => {
  let below = 0, near = 0, pass = 0;
  for (const p of pairs) for (const m of modes) {
    const c = p.byMode[m];
    if (!c) continue;
    if (c.state === 'below') below++; else if (c.state === 'near') near++; else pass++;
  }
  return { below, near, pass, total: below + near + pass };
};

/** A component pair from `resolvePreview().contracts`, by margin. `min` 0 is no floor (a pressed state, #1281). */
export type ContractRow = {
  readonly key: string; readonly component: string; readonly variant: string; readonly label?: string; readonly fg: string; readonly bg: string;
  readonly min: number; readonly byMode: Readonly<Record<string, { readonly ratio: number; readonly pass: boolean } | undefined>>; readonly worst: number;
};
export const contractRows = (contracts: readonly { component: string; variant: string; fg: string; bg: string; min: number; label?: string;
  byMode: Partial<Record<string, { ratio: number; pass: boolean }>> }[], modes: readonly string[]): ContractRow[] =>
  contracts.map((c, i) => {
    let worst = Infinity;
    if (c.min > 0) for (const m of modes) { const r = c.byMode[m]; if (r) worst = Math.min(worst, r.ratio - c.min); }
    return { key: `${i}`, component: c.component, variant: c.variant, label: c.label, fg: c.fg, bg: c.bg, min: c.min, byMode: c.byMode, worst };
  });
/** A contract's state in a mode: its own `pass`, and the near band above its floor; `null` with no floor. */
export const contractState = (min: number, r: { readonly ratio: number; readonly pass: boolean }): Verdict3 | null =>
  min > 0 ? (!r.pass ? 'below' : r.ratio - min < NEAR_FLOOR_MARGIN ? 'near' : 'pass') : null;

// ── grounds (P1) ──────────────────────────────────────────────────────────────────────────────────────────────────────
/** The kind of ground a band is, which orders the bands: the contrast floor, the page, the other backgrounds, the inverse
 *  ones, then every fill. */
export type GroundKind = 'floor' | 'page' | 'surface' | 'inverse' | 'inverse-surface' | 'fill';
export const groundKind = (ground: string, isRole: boolean): GroundKind =>
  !isRole ? 'floor'
    : ground === 'background.primary' ? 'page'
      : ground.startsWith('background.') ? 'surface'
        : ground === 'inverse.background.primary' ? 'inverse'
          : ground.startsWith('inverse.background.') ? 'inverse-surface' : 'fill';
const KIND_ORDER: readonly GroundKind[] = ['floor', 'page', 'surface', 'inverse', 'inverse-surface', 'fill'];

export type Band = { readonly ground: string; readonly kind: GroundKind; readonly hex: string | null; readonly pairs: readonly RolePair[] };
/** One mode's bands: each pair on the ground it is measured against in `mode`, drawn in the color its first pair is measured
 *  on: a see-through ground as it shows (#5792), never its solid color. */
export const bandsOf = (pairs: readonly RolePair[], mode: PairMode): Band[] => {
  const by = new Map<string, RolePair[]>();
  for (const p of pairs) {
    const c = p.byMode[mode.mode];
    if (!c) continue;
    (by.get(c.against) ?? by.set(c.against, []).get(c.against)!).push(p);
  }
  return [...by].map(([ground, ps]) => ({ ground, kind: groundKind(ground, !!mode.roles[ground]), hex: ps[0]!.byMode[mode.mode]!.groundHex, pairs: ps }))
    .sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || b.pairs.length - a.pairs.length || a.ground.localeCompare(b.ground));
};

// ── why (the detail) ──────────────────────────────────────────────────────────────────────────────────────────────────
/** The other grounds a role is also held on in a mode, as the engine checks them. */
export const alsoOf = (role: string, m: PairMode, format: ColorFormat = 'hex'): ContrastCheck[] =>
  contrastChecks(m, format).filter((c) => c.role === role && c.pair !== 'own');

/** The words, owner-approved 2026-12-07 (on #5120, as written; decision 3 of 2026-12-07 had the build land them for
 *  approval on the real screen). */
export const CONTRAST_VIEW_COPY = {
  /** The view switch. */
  switchLabel: 'Contrast view',
  views: { sections: 'Sections', grounds: 'By ground', pairs: 'All pairs' },
  /** P1's mode chips and filter chips. */
  modesLabel: 'Mode',
  modeChip: (name: string, n: number, f: number): string => `${name} ${n - f}/${n}`,
  filterLabel: 'Show',
  filters: { all: 'All', below: 'Below floor', near: 'Near floor', text: 'Text', nontext: 'Non-text' },
  /** A band's title: the kind of ground, then its token. */
  ground: { floor: 'Contrast floor', page: 'Page', surface: 'Surface', inverse: 'Inverse', 'inverse-surface': 'Inverse surface', fill: 'Fill' } as Record<GroundKind, string>,
  bandCount: (n: number): string => `${n} ${n === 1 ? 'pair' : 'pairs'}`,
  noneShown: 'Nothing matches this filter in this mode.',
  /** The states, said in words as well as by the mark. */
  state: { below: 'Below floor', near: 'Near floor', pass: 'Pass' } as Record<Verdict3, string>,
  noFloor: 'No floor',
  ratio: (ratio: string, min: string): string => `${ratio} / ${min}`,
  /** P2. */
  tiles: { below: 'Below floor', near: 'Near floor', pass: 'Pass', floor: 'Floor setting' },
  tilesNote: (total: number, modes: number): string => `${total} checks across ${modes} ${modes === 1 ? 'mode' : 'modes'}`,
  tabs: { roles: 'Roles', components: 'Component pairs' },
  tabsLabel: 'Pair list',
  colPair: 'Ink on ground',
  colComponent: 'Component pair',
  colFloor: 'Floor',
  rolesCaption: 'Every role with a floor, on each ground it is checked on, in every mode, lowest margin first. These are the checks the Contrast count on the top bar adds up.',
  componentsCaption: 'Every component pair, in every mode, lowest margin first.',
  open: (name: string): string => `Why: ${name}`,
  /** The detail. */
  /** A tile on another ground its role is also checked on (#6057): the ground tells it from the role's own tile. */
  tileOn: (role: string, ground: string): string => `${role} on ${ground}`,
  detailTitle: (ink: string, ground: string): string => `${ink} on ${ground}`,
  perMode: 'In each mode',
  why: 'Why',
  whyBelow: (modes: string, ratio: string, min: string): string => `Below its floor in ${modes}: it measures ${ratio}, and needs ${min}.`,
  whyNear: (modes: string, margin: string): string => `Within ${margin} of its floor in ${modes}.`,
  whyPass: 'At or above its floor in every mode.',
  whyWarning: (mode: string): string => `In ${mode}, a step picked by hand is below its floor.`,
  whyUnresolved: (mode: string, ground: string): string => `In ${mode}, its ground ${ground} isn’t in this mode, so it was measured on the page.`,
  whyAlso: (mode: string, ground: string, ratio: string, min: string): string => `In ${mode}, it is also checked on ${ground}: ${ratio}, needs ${min}.`,
  whyWash: (ground: string, ink: string): string => `A see-through wash over ${ground}. Its ratio is ${ink} on the result.`,
  whyComponent: (fg: string, bg: string): string => `${fg} on ${bg}, as the component draws it.`,
  links: 'Go to',
  setOn: (page: string): string => `Set on ${page}`,
  token: (path: string): string => `${path} in Tokens`,
  close: 'Close',
} as const;
