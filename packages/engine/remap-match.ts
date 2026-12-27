/**
 * THE REMAP MATCHER (#5563): for a value found in a design and what a layer uses it for, which Prism3 role it should be.
 * Pure: plain data in, plain data out, no Figma and no disk. It proposes; it applies nothing.
 *
 *   matchValue(value, modes, targets, settings?)  → Match       one value, in one layer's modes
 *   matchPlaces(value, places, targets, settings?) → Split[]    one value over many layers, split where the answer differs
 *
 * THE OPEN QUESTIONS ARE SETTINGS. How near is near, what to do with a near match, and what to do when several roles share
 * a value are the owner's to answer (#5563, questions 1 and 5). `MATCH_SETTINGS` holds the proposal's recommendation, and
 * another answer is another value there and nothing else:
 *   · `near`: `suggest` (1 A) offers a near match and picks nothing; `match` (1 B) picks it; `off` (1 C) never offers one.
 *   · `colorLimit`, `sizeLimit`: the limits, ΔE 5 (CIEDE2000) and 4 px.
 *   · `shared`: `ask` (5 A) picks nothing; `first` (5 B) picks the first in the fixed order; `old-name` (5 C) picks the one
 *     the old variable's or style's name points to, and asks when it points to none or to several.
 *
 * WHAT IS OFFERED. A variable under the brand's `root` whose Figma scopes allow the use, so a text color is never offered
 * a border role and a primitive, which has no scope, is never offered at all. A frame is never offered a mark's, an icon's
 * or a button label's color (`MARK`). Text and effects are offered styles.
 *
 * COMPARED WHERE THE LAYER IS. A variable's value is read through its aliases in the modes in force on the layer (its
 * light or dark, its brand), each collection falling back to its default. So #ffffff text is one role on a light screen
 * and another on a dark one, and `matchPlaces` says so rather than choosing for both.
 *
 * WHEN ROLES SHARE A VALUE. Plain page roles come first (`tierOf`): `text/primary` before `text/link/hover` before
 * `inverse/text/primary`. One role left in the first tier that has any is an exact match. Several is `choose`. The rest of
 * the list is always there to pick from, best first, so the first entry is the suggestion whatever the settings. An
 * inverse role or a state (hover, pressed, disabled) is offered only when the value is exactly its own (`exactOnly`).
 *
 * THE ORDER, in full: exact before near; then, for near ones, the difference plus `TIER_STEP` per tier (a plain role a
 * little further off beats a hover state); then, for text and effects, the sum of their parts' differences; then the tier; then shared words with the old name; then, for a length midway
 * between two, the larger; then the file's own order.
 */
import { deltaE2000, hexToRgb } from './color';
import { rootOf, tailOf } from './figma-names';

export type MatchSettings = { near: 'suggest' | 'match' | 'off'; colorLimit: number; sizeLimit: number; shared: 'ask' | 'first' | 'old-name' };
export const MATCH_SETTINGS: MatchSettings = { near: 'suggest', colorLimit: 5, sizeLimit: 4, shared: 'ask' };

type Alias = { type: 'VARIABLE_ALIAS'; id: string };
type Rgba = { r: number; g: number; b: number; a?: number };
/** Figma's own variables, collections and styles satisfy these, and so does a write plan's plain data. */
export type TargetVariable = { id: string; name: string; resolvedType: string; variableCollectionId: string; scopes: readonly string[]; valuesByMode: { readonly [modeId: string]: unknown } };
export type TargetCollection = { id: string; defaultModeId: string; modes: readonly { modeId: string; name: string }[] };
export type TextSetting = { family: string; style: string; size: number; lineHeight: string | null; letterSpacing: string | null };
export type EffectSetting = { type: string; color: string | null; offsetX: number | null; offsetY: number | null; radius: number | null; spread: number | null };
/** A text style, each part a value or the id of the variable it is bound to. */
export type TargetTextStyle = { id: string; name: string; family: string | Alias; style: string | Alias; size: number | Alias; lineHeight: string | null; letterSpacing: string | null };
export type TargetEffectStyle = { id: string; name: string; effects: readonly (Omit<EffectSetting, 'color' | 'radius'> & { color: string | null | Alias; radius: number | null | Alias })[] };
export type MatchTargets = {
  /** The brand's variable root (`rootOf`): only variables under it are offered, whatever else the file holds. */
  root: string;
  variables: readonly TargetVariable[];
  collections: readonly TargetCollection[];
  textStyles?: readonly TargetTextStyle[];
  effectStyles?: readonly TargetEffectStyle[];
};

export type MatchUse = 'text' | 'icon' | 'button' | 'frame' | 'shape' | 'stroke' | 'gap' | 'wrap-gap' | 'padding' | 'corner' | 'type' | 'shadow' | 'blur';
/** What the design holds. `was` is the variable or style it is bound to now, when there is one. */
export type FoundValue = {
  category: 'color' | 'space' | 'radius' | 'stroke-width' | 'text' | 'effect'; use: MatchUse;
  value: string | number | TextSetting | readonly EffectSetting[];
  was?: { id: string; name: string | null };
};
/** Collection id to mode id, for the collections a layer has a mode of. */
export type Modes = { readonly [collectionId: string]: string };
/** `difference` is 0 for an exact match: ΔE for a color, px for a length, and for text and effects the largest of theirs.
 *  `value` is what the role is on that layer, a color or a length in the layer's own modes; null for a style. */
export type Candidate = { id: string; name: string; difference: number; exact: boolean; value: string | number | null };
export type Match = {
  /** `bound`: it is on one of these roles already. `exact`: one role has the value. `choose`: several do. `near`: none
   *  does, and some are within the limit. `none`: nothing is. */
  state: 'bound' | 'exact' | 'choose' | 'near' | 'none';
  /** The role to use with no one asked, under the settings; null when a person has to say. */
  pick: string | null;
  /** Best first. The first is the suggestion. */
  candidates: Candidate[];
};
export type Split = { modes: Modes; layers: number; match: Match };

/** How much further off a role one tier plainer may be and still come first, in ΔE or px. */
const TIER_STEP = 1;
/** A corner this large draws as a capsule on anything, so 1000 and 9999 mean what a 999 role means. */
const CAPSULE = 999;
const FILL = ['ALL_FILLS', 'FRAME_FILL', 'SHAPE_FILL'];
const SCOPES: { readonly [K in Exclude<MatchUse, 'type' | 'shadow' | 'blur'>]: readonly string[] } = {
  text: ['ALL_FILLS', 'TEXT_FILL'], icon: FILL, button: FILL, frame: FILL, shape: FILL, stroke: ['STROKE_COLOR'],
  gap: ['GAP'], 'wrap-gap': ['GAP'], padding: ['GAP'], corner: ['CORNER_RADIUS'],
};
const scopesFor = (v: FoundValue): readonly string[] => (v.category === 'stroke-width' ? ['STROKE_FLOAT'] : SCOPES[v.use as keyof typeof SCOPES] ?? []);

/** The families a use is plainly served by. `button` is the action fill at rest, handled in `tierOf`. */
const HOME: Partial<Record<MatchUse, readonly string[]>> = {
  text: ['text'], icon: ['icon'], frame: ['background', 'foreground'], shape: ['background', 'foreground'], stroke: ['border'],
  gap: ['space'], 'wrap-gap': ['space'], padding: ['space'], corner: ['radius'],
};
const STATE = /^(hover|pressed|focused|selected|visited|disabled|overlay|halo|transparent)$/;
const LAYERED = /^(scrim|veil|glass)$/;
/** An inverse role, or a color role that is a state: offered for its exact value only. Near one of these, a plain layer's
 *  color is a coincidence: in `test-remap-match.ts`'s older products' colors, every such suggestion was wrong. */
const exactOnly = (tail: string): boolean => /^color\/(inverse\/|.*\/(hover|pressed|focused|selected|visited)(\/|$)|disabled\/)/.test(tail);
/** What is drawn on a surface and is never one: an icon, a selection mark, a text caret, a button's label. Figma's fill scopes
 *  let a frame take them, and black is close to all four, so a black band on a light page was offered one. A frame is not,
 *  even for the exact value: it stays unmatched, or gets a page role (#5563, owner decision 2026-12-23). */
const MARK = /(^|\/)(icon|indicator|caret|on-fill)(\/|$)/;
/** 0 a plain page role for this use, 1 another role at rest, 2 a state, a wash or another use's role, 3 inverse. */
const tierOf = (tail: string, v: FoundValue): number => {
  const seg = tail.replace(/^color\//, '').split('/');
  if (seg[0] === 'inverse') return 3;
  if (seg.some((s) => STATE.test(s)) || LAYERED.test(seg[0]!)) return 2;
  if (v.category === 'stroke-width') return seg[0] === 'border-width' ? 0 : 1;
  if (v.use === 'button' && seg[0] === 'interactive') return seg[2] === 'fill' ? 0 : 2;
  if (HOME[v.use]?.includes(seg[0]!)) return seg.length > 2 || seg[1]!.startsWith('on-') ? 1 : 0;
  // Another role at rest. Figma's fill scopes let these through, but a shape is not painted with an icon's ink or a button
  // label's, and an icon is not painted with a page's or a card's ground.
  if (v.use === 'icon') return seg[0] === 'background' || seg[0] === 'foreground' ? 2 : 1;
  const paintsFill = v.use === 'shape' || v.use === 'button';
  return paintsFill && (seg[0] === 'icon' || seg[2] === 'icon' || seg.includes('on-fill')) ? 2 : 1;
};
/** A style has no use to serve, only a place: effect styles have no modes, so a dark layer's shadows are a set of their own
 *  (`shadow-dark/…`), plain on that layer and out of place on any other. `set` is the one the layer's mode has. */
const styleTier = (name: string, set: string): number => (/^shadow/.test(name) && !name.startsWith(`${set}/`) ? 2 : /(^|\/)link(\/|$)/.test(name) ? 1 : 0);
/** The shadow set of the modes in force: `shadow-<mode>` for a mode that has one, else `shadow`. */
const shadowSet = (targets: MatchTargets, modes: Modes): string =>
  targets.collections.map((c) => `shadow-${c.modes.find((m) => m.modeId === modeIn(c, modes))?.name}`)
    .find((set) => targets.effectStyles?.some((s) => s.name.startsWith(`${set}/`))) ?? 'shadow';

const isAlias = (v: unknown): v is Alias => !!v && typeof v === 'object' && (v as Alias).type === 'VARIABLE_ALIAS';
const byte = (c: number): string => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0');
const hexOf = (c: Rgba): string => `#${byte(c.r)}${byte(c.g)}${byte(c.b)}${(c.a ?? 1) < 1 ? byte(c.a!) : ''}`;

const alphaOf = (hex: string): number => (hex.length === 9 ? parseInt(hex.slice(7), 16) : 255);

type Index = { vars: Map<string, TargetVariable>; colls: Map<string, TargetCollection>; offered: TargetVariable[]; ids: Set<string>; reach: string[] };
const indexes = new WeakMap<MatchTargets, Index>();
const indexOf = (t: MatchTargets): Index => {
  let ix = indexes.get(t);
  if (!ix) {
    const offered = t.variables.filter((v) => rootOf(v.name) === t.root && v.scopes.length > 0);
    indexes.set(t, ix = {
      vars: new Map(t.variables.map((v) => [v.id, v])), colls: new Map(t.collections.map((c) => [c.id, c])), offered,
      ids: new Set([...offered, ...(t.textStyles ?? []), ...(t.effectStyles ?? [])].map((x) => x.id)),
      reach: t.collections.filter((c) => c.modes.length > 1).map((c) => c.id).sort(),
    });
  }
  return ix;
};

/** The mode of a collection in force: the layer's, or the default when it has none or one the collection has lost. */
const modeIn = (c: TargetCollection, modes: Modes): string => (c.modes.some((m) => m.modeId === modes[c.id]) ? modes[c.id]! : c.defaultModeId);
/**
 * A variable's value on a layer, its aliases followed in that layer's modes; null when the chain is broken or loops. A
 * color may be stored as a color with its own opacity, either one an alias (Figma's `{ color, opacity }`, the opacity in
 * percent): Prism3's washes and subtle fills are, so it is read as the see-through color a layer shows.
 */
const resolve = (ix: Index, id: string, modes: Modes, left = 20): string | number | null => {
  const v = ix.vars.get(id);
  const c = v && ix.colls.get(v.variableCollectionId);
  if (!v || !c || left === 0) return null;
  const read = (val: unknown): string | number | null => {
    if (isAlias(val)) return resolve(ix, val.id, modes, left - 1);
    if (typeof val === 'number' || typeof val === 'string') return val;
    if (!val || typeof val !== 'object') return null;
    if ('r' in val) return hexOf(val as Rgba);
    if (!('color' in val && 'opacity' in val)) return null;
    const [base, opacity] = [read(val.color), read(val.opacity)];
    if (typeof base !== 'string' || typeof opacity !== 'number') return null;
    const alpha = Math.round((alphaOf(base) * opacity) / 100);
    return `${base.slice(0, 7)}${alpha < 255 ? byte(alpha / 255) : ''}`;
  };
  return read(v.valuesByMode[modeIn(c, modes)]);
};

/** What a role is on a layer, as text to compare: a variable's value, or a style's settings, aliases followed in the layer's
 *  modes. Two layers a role looks the same on give the same text. */
export const roleGives = (id: string, modes: Modes, targets: MatchTargets): string => {
  const ix = indexOf(targets);
  if (ix.vars.has(id)) return String(resolve(ix, id, modes));
  const style = [...(targets.textStyles ?? []), ...(targets.effectStyles ?? [])].find((s) => s.id === id);
  return JSON.stringify({ ...style, id: undefined, name: undefined }, (_, v) => (isAlias(v) ? resolve(ix, v.id, modes) : v));
};

type Limits = Pick<MatchSettings, 'colorLimit' | 'sizeLimit'>;
/** `sum` is set for a value of several parts: it tells one difference from two of the same size. */
type Gap = { difference: number; exact: boolean; sum?: number } | null;
const HEX = /^#([0-9a-f]{6}|[0-9a-f]{8})$/;
/** A color as it is compared: lowercase, and with no opacity written when it is solid. */
const plainHex = (hex: string): string => hex.toLowerCase().replace(/^(#.{6})ff$/, '$1');
const colorGap = (given: string, role: string, lim: Limits): Gap => {
  const [a, b] = [plainHex(given), plainHex(role)];
  if (!HEX.test(a) || !HEX.test(b)) return null;           // not a color this can compare: no match, never a stop
  const [x, y] = [alphaOf(a), alphaOf(b)];
  if (a === b || (x === 0 && y === 0)) return { difference: 0, exact: true };
  if (Math.abs(x - y) > 5) return null;                   // a tint at another strength is another color, whatever its hue
  const difference = deltaE2000(hexToRgb(a.slice(0, 7)), hexToRgb(b.slice(0, 7)));
  return difference <= lim.colorLimit ? { difference, exact: false } : null;
};
const sizeGap = (a: number, b: number, lim: Limits): Gap => {
  const difference = Math.abs(a - b);
  if (difference < 0.01) return { difference: 0, exact: true };
  return difference <= lim.sizeLimit ? { difference, exact: false } : null;
};
/** The largest of several differences, or null when any one is out of its limit. */
const together = (gaps: Gap[]): Gap => (gaps.some((g) => !g) ? null
  : { difference: Math.max(0, ...gaps.map((g) => g!.difference)), exact: gaps.every((g) => g!.exact), sum: gaps.reduce((n, g) => n + g!.difference, 0) });

/** A line height or letter spacing in px at a font size; null for AUTO or none. */
const inPx = (v: string | null, size: number): number | null => (v === null || v === 'AUTO' ? null : v.endsWith('%') ? (parseFloat(v) / 100) * size : parseFloat(v));
/** Text is near only in its own family: another typeface is a design decision, not a difference. Another cut of the
 *  family counts 1 px, and an automatic line height 1 px against a set one. */
const textGap = (a: TextSetting, b: TextSetting, lim: Limits): Gap => {
  if (a.family.toLowerCase() !== b.family.toLowerCase()) return null;
  const spacing = (x: string | null, y: string | null, px: number): Gap => {
    const [p, q] = [inPx(x, a.size), inPx(y, b.size)];
    if (p === null || q === null) return p === q ? { difference: 0, exact: true } : { difference: 1, exact: false };
    return Math.abs(p - q) <= px ? { difference: 0, exact: true } : sizeGap(p, q, lim);
  };
  return together([
    sizeGap(a.size, b.size, lim),
    a.style.toLowerCase().replace(/[\s-]/g, '') === b.style.toLowerCase().replace(/[\s-]/g, '') ? { difference: 0, exact: true } : { difference: 1, exact: false },
    spacing(a.lineHeight, b.lineHeight, 0.5), spacing(a.letterSpacing ?? '0%', b.letterSpacing ?? '0%', 0.05),
  ]);
};
const effectGap = (a: readonly EffectSetting[], b: readonly EffectSetting[], lim: Limits): Gap => {
  if (a.length !== b.length || a.some((e, i) => e.type !== b[i]!.type)) return null;
  return together(a.flatMap((e, i) => [
    e.color && b[i]!.color ? colorGap(e.color, b[i]!.color!, lim) : e.color === b[i]!.color ? { difference: 0, exact: true } : null,
    ...(['offsetX', 'offsetY', 'radius', 'spread'] as const).map((k) => sizeGap(e[k] ?? 0, b[i]![k] ?? 0, lim)),
  ]));
};

/** The words of a name, with the common other words for one thing brought together. */
const SAME: { readonly [word: string]: string } = {
  bg: 'background', surface: 'background', canvas: 'background', page: 'background', fg: 'text', ink: 'text', copy: 'text', stroke: 'border', outline: 'border',
  divider: 'border', line: 'border', error: 'danger', critical: 'danger', negative: 'danger', destructive: 'danger', positive: 'success', caution: 'warning',
  muted: 'secondary', default: 'primary', base: 'primary', card: 'foreground', button: 'interactive', action: 'interactive', cta: 'interactive', btn: 'interactive',
};
const wordsOf = (name: string): Set<string> =>
  new Set(name.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map((w) => SAME[w] ?? w));
const wordsShared = (old: Set<string>, name: string): number => { let n = 0; for (const w of wordsOf(name)) if (old.has(w)) n++; return n; };

type Ranked = Omit<Candidate, 'value'> & { sum: number; tier: number; words: number; larger: number; order: number };
export const matchValue = (v: FoundValue, modes: Modes, targets: MatchTargets, settings: MatchSettings = MATCH_SETTINGS): Match => {
  const ix = indexOf(targets);
  if (v.was && ix.ids.has(v.was.id)) return { state: 'bound', pick: null, candidates: [] };
  const old = wordsOf(v.was?.name ?? '');
  const ranked: Ranked[] = [];
  const offer = (t: { id: string; name: string }, tail: string, gap: Gap, tier: number, larger = 0): void => {
    if (gap && (gap.exact || (settings.near !== 'off' && !exactOnly(tail)))) ranked.push({ id: t.id, name: t.name, difference: gap.difference, exact: gap.exact, sum: gap.sum ?? gap.difference, tier, words: wordsShared(old, tail), larger, order: ranked.length });
  };
  if (v.category === 'text' || v.category === 'effect') {
    const part = <T extends string | number>(p: T | null | Alias): T | null => (isAlias(p) ? resolve(ix, p.id, modes) as T | null : p);
    if (v.category === 'text') for (const s of targets.textStyles ?? []) {
      const [family, style, size] = [part(s.family), part(s.style), part(s.size)];
      if (family !== null && style !== null && size !== null) offer(s, s.name, textGap(v.value as TextSetting, { ...s, family, style, size }, settings), styleTier(s.name, ''));
    } else {
      const set = shadowSet(targets, modes);
      for (const s of targets.effectStyles ?? [])
        offer(s, s.name, effectGap(v.value as readonly EffectSetting[], s.effects.map((e) => ({ ...e, color: part(e.color), radius: part(e.radius) })), settings), styleTier(s.name, set));
    }
  } else {
    const allowed = scopesFor(v);
    for (const t of ix.offered) {
      if (!t.scopes.some((s) => s === 'ALL_SCOPES' || allowed.includes(s))) continue;
      const tail = tailOf(t.name);
      if (v.use === 'frame' && MARK.test(tail)) continue;
      const has = resolve(ix, t.id, modes);
      if (typeof v.value === 'string' && typeof has === 'string') { if (t.resolvedType === 'COLOR') offer(t, tail, colorGap(v.value, has, settings), tierOf(tail, v)); }
      // A length only: motion's timings are numbers with every scope, because Figma refuses to narrow theirs.
      else if (typeof v.value === 'number' && typeof has === 'number' && t.resolvedType === 'FLOAT') {
        const capsule = v.category === 'radius' && v.value > CAPSULE && has >= CAPSULE;
        offer(t, tail, capsule ? { difference: 0, exact: false } : sizeGap(v.value, has, settings), tierOf(tail, v), has);
      }
    }
  }
  const far = (c: Ranked): number => (c.exact ? 0 : c.difference + TIER_STEP * c.tier);
  // Two differences closer than this are one: 14 sits midway between 12 and 16, whatever the last binary digit says.
  const near = (a: number, b: number): number => (Math.abs(a - b) < 1e-6 ? 0 : a - b);
  ranked.sort((a, b) => Number(b.exact) - Number(a.exact) || near(far(a), far(b)) || near(a.sum, b.sum) || a.tier - b.tier
    || (settings.shared === 'first' ? 0 : b.words - a.words) || b.larger - a.larger || a.order - b.order);
  const candidates = ranked.map(({ id, name, difference, exact }) => ({ id, name, difference, exact, value: ix.vars.has(id) ? resolve(ix, id, modes) : null }));
  const best = ranked[0];
  if (!best) return { state: 'none', pick: null, candidates };
  // The roles that can't be told apart from the best one by value and tier.
  const tied = ranked.filter((c) => c.exact === best.exact && c.tier === best.tier && near(c.difference, best.difference) === 0 && near(c.sum, best.sum) === 0 && c.larger === best.larger);
  const settled = tied.length === 1 || settings.shared === 'first'
    || (settings.shared === 'old-name' && best.words > 0 && tied.filter((c) => c.words === best.words).length === 1);
  const state = !best.exact ? 'near' : settled ? 'exact' : 'choose';
  return { state, pick: settled && (best.exact || settings.near === 'match') ? best.id : null, candidates };
};

/**
 * One value over the places that hold it. Places whose modes read the roles alike are matched once, and answers that come
 * out the same are joined, so a value with one answer everywhere is one split; most layers first.
 */
export const matchPlaces = (v: FoundValue, places: readonly { modes: Modes; layers: number }[], targets: MatchTargets, settings: MatchSettings = MATCH_SETTINGS): Split[] => {
  const ix = indexOf(targets);
  const byModes = new Map<string, Split>();
  for (const p of places) {
    const key = ix.reach.map((id) => modeIn(ix.colls.get(id)!, p.modes)).join('|');
    const had = byModes.get(key);
    if (had) had.layers += p.layers;
    else byModes.set(key, { modes: p.modes, layers: p.layers, match: matchValue(v, p.modes, targets, settings) });
  }
  const byAnswer = new Map<string, Split>();
  for (const s of byModes.values()) {
    const key = JSON.stringify([s.match.state, s.match.pick, s.match.candidates[0]?.id]);
    const had = byAnswer.get(key);
    if (had) had.layers += s.layers;
    else byAnswer.set(key, s);
  }
  return [...byAnswer.values()].sort((a, b) => b.layers - a.layers);
};
