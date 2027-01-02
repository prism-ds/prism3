/**
 * WHETHER A FILE AN OLDER PRISM3 LEFT STILL HOLDS WHAT IT WROTE (#6804).
 *
 * `file-moved.ts` tells one window's values from another's by a stamp each Theme write has left since #6009. A file last
 * written before that has none, so every such file asked "The file may have changed" at its first Update file, with nobody
 * having changed anything. What such a file does have is the value record (`theme-record.ts`, #5198): each value Theme wrote,
 * and a print of each style. So the file is compared with that. It is put together again from what the file holds, never from
 * what today's engine would write, so an engine update, or a saved brand moved to a new value as the file opened, is no difference.
 *
 * WHERE IT LOOKS: every value and style the record names, and every place this very write would change (`dry-run.ts`, the real
 * writers over a stand-in), so none is missed for not being on a list. A place the record can't vouch for asks.
 *
 * ONLY FOR A FILE NO STAMPING VERSION EVER WROTE: no stamp and no word for a brand on its way (`COMING_KEY`). Once there is a
 * word, a missing stamp is another window's write part-way. An older version clears the record before its first variable and
 * leaves it, whole, in the same step as the saved brand, so a record that reads goes with the saved brand.
 *
 * WHAT IS NO DIFFERENCE: a variable, style or mode of Prism3's own the record doesn't name, since an earlier Theme left it and
 * the last one didn't touch it (a renamed token, a brand taken out). WHAT STILL ASKS: a value that isn't the recorded one, a
 * mode a person added, one of today's names the record lacks, a file with no whole record, and anything that doesn't read.
 *
 * A FIELD THE RECORD DOESN'T HAVE (a gradient's opacity, a style's paragraph spacing) is unchanged only at the value Figma gives a
 * new one (`NEW`). One nobody here has heard of asks.
 *
 * A LINE HEIGHT OR LETTER SPACING LINKED TO A VARIABLE, as every text style's is in a brand with Arabic, reads as that variable's pixels
 * (#1356), and the percentage the record's print was taken with is nowhere in the file (#6905). The variable and the link are compared,
 * so the percentage is no part of the question: any one of today's rows has will do.
 *
 * A SHADOW LINKED TO VARIABLES, as each is in a file with two brands, was left with a spread of 0 whatever Theme wrote (#6923). There a 0
 * reads as the recorded spread, as today's rows have it, unless another linked shadow in the file still has its own: Figma's desktop app
 * drops them all, its connector none, so a 0 is then a person's. An agent's paste leaves no stamp, so its files come here whatever their
 * age. Any other spread is compared, and so is every spread of a shadow nothing links.
 *
 * WHAT IT CAN'T SEE. A spread set to 0 by hand in a file whose linked shadows are all at 0, which is what Prism3 left there itself. The record holds what a link resolves to, not the link, so one pointed elsewhere at the same value reads as
 * unchanged. It has no description, scope, code name or publishing setting, which an engine update moves too, and Figma gives a
 * variable font's axes for every style with nothing to tell a hand-set one by: a stamp compares none of those either. A mode,
 * variable or style another window has just added reads as left over until that window's word arrives, its first write, which the
 * looks before and after the version is saved both ask for. A hand-edited animation style isn't compared: Theme keeps those
 * (`write-animation-styles.ts`).
 */
import type { ThemePlans } from './apply-theme';
import { COMING_KEY, HELD_KEY, type Apart } from './file-moved';
import { dryRun, readOnce } from './dry-run';
import { NS, canon, type SharedDataPort } from './persist-figma';
import { availableStylesByFamily, fillMissingWeights, resolveCutPlan } from './preload-fonts';
import { unrenamed } from './prune-figma';
import { fontPreloadApiOf, type ThemeHost } from './theme-ports';
import { RECORD_KEY, readRecord, stylePrint, valueOf, type ThemeRecord } from './theme-record';
import type { Moved } from './theme-edits';
import { unrecordedOf, type AnimationStyleNode } from './write-animation-styles';
import { ownedModeIds, type VariablesApi } from './write-figma';

type Obj = Record<string, any>;
/** A number near enough to be the same one, through Figma's float32 and the record's four decimals. */
const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-4 * Math.max(1, Math.abs(a));
/** `want`, a value as the record spells it, against `held`, the file's in the same spelling: number by number. */
const NUM = /-?\d+(?:\.\d+)?(?:e-?\d+)?/g;
const sameValue = (kind: string, want: string, held: string): boolean => {
  if (want === held) return true;
  if (want[0] === '{' && held[0] === '{') return canon(kept(JSON.parse(want), JSON.parse(held))) === canon(JSON.parse(want));   // a spring, whatever order its fields come in
  if (kind === 'c') return false;
  const a = want.match(NUM) ?? [], b = held.match(NUM) ?? [];
  return a.length > 0 && a.length === b.length && want.replace(NUM, '#') === held.replace(NUM, '#') && a.every((x, i) => near(+x, +b[i]!));
};
/** `held` where it moved from `was`, else `was`, which has the digits Figma's float32 loses. Theme writes five decimals, and an
 *  effect's color (`f32`) at float32 already. */
const kept = (was: unknown, held: unknown, f32 = false): unknown => {
  if (typeof held === 'number') return typeof was === 'number' && near(was, held) ? was : f32 ? held : +held.toFixed(5);
  if (Array.isArray(held)) return held.map((x, i) => kept(Array.isArray(was) ? was[i] : undefined, x, f32));
  if (!held || typeof held !== 'object') return held;
  const w = (was && typeof was === 'object' ? was : {}) as Obj;
  return Object.fromEntries([...Object.keys(w).filter((k) => k in held), ...Object.keys(held).filter((k) => !(k in w))].map((k) => [k, kept(w[k], (held as Obj)[k], f32)]));
};
/** What Figma gives each field Theme's rows don't carry, on a style nobody touched. The fields are its typings' own list
 *  (`plugin-api.d.ts`), by effect, paint and text style. The values are Figma's, which the typings can have wrong: they say a drop
 *  shadow written without `showShadowBehindNode` has `false`, and Figma gives `true` (#6849). Of a paint's three they give a solid
 *  one's alone, and of a text style's none. A gradient stop has none, and a grid's row carries every field. */
const NEW: Readonly<Record<'effect' | 'paint' | 'stop' | 'grid' | 'text', Obj>> = {
  effect: { showShadowBehindNode: true },
  paint: { visible: true, opacity: 1, blendMode: 'NORMAL' },
  stop: {},
  grid: {},
  text: { leadingTrim: 'NONE', paragraphIndent: 0, paragraphSpacing: 0, listSpacing: 0, textWrapStyle: 'AUTO', hangingPunctuation: false, hangingList: false },
};
/** Thrown for a field that isn't the recorded one's and isn't as Figma gives it: the file can't be vouched for. */
class Unknown extends Error {}
/** `held` as the row carries it. A field the row lacks, known or not, stops here unless it holds the value Figma gives a new one. */
const carried = (held: Obj, row: Obj, fresh: Obj): Obj => {
  for (const [k, v] of Object.entries(held)) if (!(k in row) && v !== undefined && v !== fresh[k]) throw new Unknown(k);
  return Object.fromEntries(Object.entries(held).filter(([k]) => k in row));
};
/** A color without the space it was picked in, which Figma may give back: Theme picks none, so any but this same sRGB one is a person's. */
const plainColor = ({ sourceColor: from, ...c }: Obj): Obj => {
  if (from && !(from.space === 'SRGB' && ['r', 'g', 'b'].every((k) => near(from[k], c[k])))) throw new Unknown('sourceColor');
  return c;
};
/** Later ones win, so one a Rename wrote (`… (Prism3)`) stands for the name it was asked for (`prune-figma.ts`). */
const byName = <T extends { name: string }>(list: readonly T[]): Map<string, T> =>
  new Map([...list].sort((a, b) => Number(a.name !== unrenamed(a.name)) - Number(b.name !== unrenamed(b.name))).map((x) => [unrenamed(x.name), x]));

/** A file no stamping version ever wrote: no stamp, and no word for a brand on its way. */
export const beforeStamps = (root: SharedDataPort): boolean => !root.getSharedPluginData(NS, HELD_KEY) && !root.getSharedPluginData(NS, COMING_KEY);

/** What the last Theme left beside the saved brand. A hand edit moves none of it, so when it moved to a file `beforeStamps`, an older
 *  version came back, by a restore or an undo, and its record goes with its values (#6832). */
export const themeData = (root: SharedDataPort): string => [HELD_KEY, COMING_KEY, RECORD_KEY].map((k) => root.getSharedPluginData(NS, k)).join('\n');

/** What a write may change without its being asked about, and the record can't vouch for (Q6804-2): an engine update moves each of
 *  these too, and a stamp compares none. Nothing else is let by. */
export const NOT_COMPARED: ReadonlySet<string> = new Set(['name', 'description', 'scopes', 'hiddenFromPublishing', 'codeSyntax']);

/** #678: whether a style's field already holds what the next Theme writes there (`to`), as Figma gives it back: a color's digits, a field nobody set, a linked line height in pixels, a linked shadow's lost spread. */
export const holdsAlready = (on: Obj, field: string, to: unknown): boolean => {
  if ((field === 'lineHeight' || field === 'letterSpacing') && on.boundVariables?.[field]) return true;
  const fresh = { ...NEW.effect, ...NEW.paint } as Obj;
  const bare = (held: any, want: any): unknown => {
    if (Array.isArray(held)) return held.map((x, i) => bare(x, Array.isArray(want) ? want[i] : undefined));
    if (!held || typeof held !== 'object' || !want || typeof want !== 'object') return held;
    return Object.fromEntries(Object.entries(held).filter(([k, x]) => k in want || (x !== undefined && x !== fresh[k] && !(k === 'boundVariables' && !Object.keys(x as Obj).length)))
      .map(([k, x]) => [k, k === 'spread' && x === 0 && held.boundVariables ? want[k] : bare(x, want[k])]));
  };
  return canon(kept(to, bare(on[field], to)) ?? null) === canon(to ?? null);
};
/** The file's values and styles, each against the record of what the last Theme wrote. */
const againstRecord = async (host: ThemeHost, rec: ThemeRecord, plans: ThemePlans, tick?: () => Promise<void>) => {
  const file = readOnce(host), fonts = await availableStylesByFamily(fontPreloadApiOf(host));
  // A weight the family lacks, or spells its own way: what Theme writes in place of the planned cut.
  const filled = fillMissingWeights(plans.textPlan, plans.fontPlan, fonts);
  const cuts = resolveCutPlan([...filled.plans, ...plans.brandPlan], filled.text, fonts).plans;
  const values = await valuesAgree(file, rec, plans, cuts, tick), styles = await stylesAgree(file, rec, plans, filled.text, values.nameOf, tick);
  return { file, values, styles };
};
/** #678: the places whose value isn't the recorded one, in a file whose stamp can't say (`movedFrom`): one an older Prism3 or an agent's paste last wrote. Only what the record names, so a
 *  variable, mode or style a person added isn't one. Null with no whole record. `plansOf`: the saved brand's plans, asked for only then. */
export const movedFromRecord = async (host: ThemeHost, plansOf: () => ThemePlans | null, tick?: () => Promise<void>): Promise<{ moved: Moved[]; knows(id: string, modeId: string): boolean } | null> => {
  const rec = readRecord(host.root), plans = rec && plansOf();
  if (!rec || !plans) return null;
  const { file, values, styles } = await againstRecord(host, rec, plans, tick), by = new Map<string, string[]>();
  for (const [id, mode] of values.moved) by.set(id, [...by.get(id) ?? [], mode]);
  const vars = new Map((await (file.variables as VariablesApi).getLocalVariablesAsync()).map((v) => [v.id, v]));
  return { moved: [...[...by].map(([id, modes]) => ({ id, modes })), ...styles.moved.map((id) => ({ id, modes: [''] }))], knows: (id, m) => (vars.has(id) ? values.vouched(vars.get(id)!, m) : styles.vouched.has(id) || styles.moved.includes(id)) };
};

/** The places in the file that the record can't vouch for, each by the variable's id and its mode's, or the style's id: none when the
 *  file is as its last Theme left it, wherever this one writes. Every value and style the record names is compared, and so is every
 *  place `write` would change (`dry-run.ts`), whether the record names it or not. `plansOf` is asked only for a file this is
 *  about: the plans of its saved brand, for the shape of a style's row and the names Theme writes now. */
export const unvouched = async (host: ThemeHost, plansOf: () => ThemePlans | null, write: (stand: ThemeHost) => Promise<unknown>, tick?: () => Promise<void>, /** #678 */ apart?: Apart, /** #678: in a file an agent's paste wrote since its stamp, too. */ pasted = false): Promise<string[]> => {
  const rec = pasted || beforeStamps(host.root) ? readRecord(host.root) : null, plans = rec && plansOf();
  if (!rec || !plans) return ['no record'];
  const { file, values, styles } = await againstRecord(host, rec, plans, tick);
  const would = await dryRun(file, write), odd = [...values.odd, ...styles.odd];
  for (const { v, modeId } of would.values) if (!values.vouched(v, modeId)) odd.push(`${v.id}|${modeId}`);
  for (const v of would.removed) for (const m of Object.keys(v.valuesByMode)) if (!values.vouched(v, m)) odd.push(`${v.id}|${m}`);
  for (const { on, field, style } of would.fields) if (!NOT_COMPARED.has(field) && !(style && styles.vouched.has(on.id))) odd.push(on.id);
  // Theme keeps an animation style a person changed, told by a record on the style. One it writes that has none it would write over.
  const animations = (host as { getLocalCustomAnimationStylesAsync?(): Promise<AnimationStyleNode[]> }).getLocalCustomAnimationStylesAsync;
  if (typeof animations === 'function') odd.push(...unrecordedOf(plans.animationPlan, await animations.call(host)).map((s) => s.id));
  const passed = new Set([...apart ?? []].flatMap(([id, modes]) => [...modes].map((m) => (m ? `${id}|${m}` : id))));
  return [...new Set(odd)].filter((x) => !passed.has(x));
};
export const recordAgrees = async (...a: Parameters<typeof unvouched>): Promise<boolean> => { try { return !(await unvouched(...a)).length; } catch { return false; } };

const valuesAgree = async (host: ThemeHost, rec: ThemeRecord, plans: ThemePlans, cuts: ThemePlans['fontPlan'], tick?: () => Promise<void>): Promise<{ odd: string[]; /** Each recorded value that isn't there, by variable and mode. */ moved: [string, string][]; vouched(v: Obj, modeId: string): boolean; nameOf(link: any): string | undefined }> => {
  const cols = (await host.variables.getLocalVariableCollectionsAsync()) as Obj[];
  const vars = (await (host.variables as VariablesApi).getLocalVariablesAsync()) as unknown as Obj[];
  const byId = new Map(vars.map((v) => [v.id as string, v])), colById = new Map(cols.map((c) => [c.id as string, c])), colByName = byName(cols as { name: string }[]) as Map<string, Obj>;
  const modeOf = (c: Obj, name: string | undefined): string | undefined => c.modes.find((m: Obj) => m.name === name)?.modeId;
  const odd: string[] = [], moved: [string, string][] = [], wrote = new Set<string>();
  /** Each variable the record names, by id: its name there, its kind, its modes and its value in each. */
  const recorded = new Map<string, { name: string; kind: string; modes: readonly string[]; want: readonly string[] }>();
  for (const [name, { m, r }] of rec.c) {
    const c = colByName.get(name);
    if (!c) continue;
    wrote.add(c.id);
    const own = ownedModeIds(c as never), modes = new Set(m.flat());
    for (const x of c.modes as Obj[]) if (!modes.has(x.name) && !own.includes(x.modeId)) odd.push(x.modeId);
    const mine = byName(vars.filter((v) => v.variableCollectionId === c.id) as { name: string }[] as any) as Map<string, any>;
    // One gone doesn't count: Theme puts back what it needs.
    for (const [n, [kind, list, ...want]] of Object.entries(r)) { const v = mine.get(n); if (v) recorded.set(v.id, { name: n, kind, modes: m[list]!, want }); }
  }
  /** What a value comes to, through its links. A linked variable is read in the mode of the same name where the last Theme wrote it one,
   *  else in the first it wrote: a mode left on the collection since can hold nothing. */
  const comesTo = (x: any, mode: string, depth = 0): any => {
    if (x?.type === 'VARIABLE_ALIAS') {
      const v = byId.get(x.id), c = v && colById.get(v.variableCollectionId), names = v && recorded.get(v.id)?.modes;
      return v && c && depth < 10 ? comesTo(v.valuesByMode[modeOf(c, names?.includes(mode) ? mode : names?.[0]) ?? c.modes[0].modeId], mode, depth + 1) : undefined;
    }
    if (x && typeof x === 'object' && 'opacity' in x) { const rgb = comesTo(x.color, mode, depth), a = comesTo(x.opacity, mode, depth); return rgb && typeof a === 'number' ? { ...rgb, a: a / 100 } : undefined; }
    return x;
  };
  const planned = new Map([...plans.fontPlan, ...plans.brandPlan].flatMap((p, i) => p.rows.map((r, j) => [r.name, { modes: p.modes, was: r.valuesByMode, now: cuts[i]!.rows[j]!.valuesByMode }] as const)));
  /** Whether a value is the one the last Theme wrote there. In a mode of `core` the record doesn't name, that is the variable's one
   *  value, which Theme writes in every mode of `core` it made (`write-figma.ts`). In any other, nothing says what it was. */
  const vouched = (v: Obj, modeId: string): boolean => {
    const r = recorded.get(v.id), mode = colById.get(v.variableCollectionId)?.modes.find((m: Obj) => m.modeId === modeId)?.name;
    if (!r || mode === undefined) return false;
    const named = r.modes.indexOf(mode), i = named < 0 && r.modes.length === 1 && r.name.split('/')[1] === 'core' ? 0 : named;
    const held = i < 0 ? undefined : comesTo(v.valuesByMode[modeId], mode);
    if (held === undefined) return false;
    // The record keeps a curve alone, so the rest of the value must be as Theme writes one.
    if (held?.easingFunctionCubicBezier && (held.type !== 'CUSTOM_CUBIC_BEZIER' || held.easingFunctionSpring)) return false;
    if (sameValue(r.kind, r.want[i]!, valueOf(held)[1])) return true;
    const p = planned.get(r.name), j = p?.modes.indexOf(r.modes[i]!) ?? -1;
    return !!p && j >= 0 && p.was[j] === r.want[i] && p.now[j] === held;
  };
  for (const [id, { modes }] of recorded) {
    const v = byId.get(id)!, c = colById.get(v.variableCollectionId)!;
    for (const mode of modes) { const m = modeOf(c, mode); if (m !== undefined && !vouched(v, m)) { odd.push(`${id}|${m}`); moved.push([id, m]); } }
    await tick?.();
  }
  // One of Theme's names today that the last Theme didn't write is somebody else's: this one would write over it.
  const names = new Set([...plans.colorPlan.palette, ...plans.colorPlan.color.create, ...plans.floatPlan.flatMap((p) => p.create as readonly { name: string }[]), ...[...plans.fontPlan, ...plans.motionPlan, ...plans.brandPlan].flatMap((p) => p.rows)].map((x) => x.name));
  for (const v of vars) if (!recorded.has(v.id) && wrote.has(v.variableCollectionId) && names.has(v.name)) odd.push(v.id);
  return { odd, moved, vouched, nameOf: (link) => recorded.get(link?.id)?.name };
};

/** Each style's row put together again from what the file holds, in today's row's shape, and its print against the recorded one.
 *  `nameOf` names a link only to a variable the record names, whose value is compared: one of that name elsewhere is a person's. */
const stylesAgree = async (host: ThemeHost, rec: ThemeRecord, plans: ThemePlans, filled: ThemePlans['textPlan'], nameOf: (link: any) => string | undefined, tick?: () => Promise<void>): Promise<{ odd: string[]; /** Each recorded style that isn't as it was, by id. */ moved: string[]; vouched: ReadonlySet<string> }> => {
  const odd: string[] = [], moved: string[] = [], vouched = new Set<string>();
  const cols = new Map(((await host.variables.getLocalVariableCollectionsAsync()) as Obj[]).map((c) => [c.id, c.name]));
  const vars = new Map(((await (host.variables as VariablesApi).getLocalVariablesAsync()) as unknown as Obj[]).map((v) => [v.id, v]));
  const fill = new Map(filled.map((r) => [r.name, r.fontStyle]));
  const pct = (was: unknown, u: Obj | undefined): unknown => (u?.unit === 'PERCENT' ? kept(was, u.value) : u?.unit === 'AUTO' ? 'AUTO' : u);
  const rebuilt = {
    effect: (s: Obj, row: Obj): Obj => ({ effects: s.effects.map((e: Obj, i: number) => {
      const was = row.effects[i] ?? row.effects[0], { boundVariables, ...plain } = e, links = Object.entries(boundVariables ?? {});
      const out = kept(was, carried(plain, was, NEW.effect)) as Obj;
      if (out.color) out.color = kept(was.color, plainColor(e.color), true);
      return links.length ? { ...out, boundVariables: kept(was.boundVariables, Object.fromEntries(links.map(([k, x]) => [k, { type: 'VARIABLE_ALIAS', name: nameOf(x) }]))) } : out;
    }) }),
    paint: ({ paints }: Obj, row: Obj): Obj => {
      if (paints.length !== 1) throw new Unknown('paints');
      const { type, gradientTransform, gradientStops, ...rest } = paints[0];
      carried(rest, {}, NEW.paint);
      return { paintType: type, gradientTransform: kept(row.gradientTransform, gradientTransform), stops: gradientStops.map(({ position, color, boundVariables, ...more }: Obj, i: number) => {
        carried(more, {}, NEW.stop);
        return { position: kept(row.stops[i]?.position, position), color: kept(row.stops[i]?.color, plainColor(color)), alias: nameOf(boundVariables?.color) ?? null };
      }) };
    },
    grid: (s: Obj, row: Obj): Obj => ({ layoutGrids: s.layoutGrids.map(({ boundVariables, ...g }: Obj, i: number) => {
      if (Object.keys(boundVariables ?? {}).length) throw new Unknown('boundVariables');
      if (g.alignment === 'STRETCH') delete g.sectionSize;   // Figma ignores it there
      const was = row.layoutGrids[i] ?? row.layoutGrids[0];
      return kept(was, carried(g, was, NEW.grid));
    }) }),
    text: (s: Obj, row: Obj): Obj => {
      const link = s.boundVariables ?? {};
      for (const [k, v] of Object.entries(NEW.text)) if (s[k] !== undefined && s[k] !== v) throw new Unknown(k);
      for (const k of Object.keys(link)) if (link[k] && !(`${k}Var` in row)) throw new Unknown(k);
      return {
        fontFamilyVar: nameOf(link.fontFamily) ?? '', fontFamilyPrimary: s.fontName.family, fontStyleVar: nameOf(link.fontStyle) ?? '',
        fontStyle: s.fontName.style === fill.get(row.name) || s.fontName.style.replace(/ /g, '') === row.fontStyle.replace(/ /g, '') ? row.fontStyle : s.fontName.style,
        fontSizeVar: nameOf(link.fontSize) ?? '', ...(link.fontSize ? { fontSizeCollection: unrenamed(cols.get(vars.get(link.fontSize.id)?.variableCollectionId) ?? '') } : {}),
        ...('fontSizePx' in row ? { fontSizePx: kept(row.fontSizePx, s.fontSize) } : {}),
        lineHeightPct: pct(row.lineHeightPct, s.lineHeight), letterSpacingPct: pct(row.letterSpacingPct, s.letterSpacing),
        ...('lineHeightVar' in row ? { lineHeightVar: nameOf(link.lineHeight) } : {}), ...('letterSpacingVar' in row ? { letterSpacingVar: nameOf(link.letterSpacing) } : {}),
        textCase: s.textCase, textDecoration: s.textDecoration,
        ...('underlineThicknessPct' in row ? { underlineThicknessPct: pct(row.underlineThicknessPct, s.textDecorationThickness), underlineOffsetPct: pct(row.underlineOffsetPct, s.textDecorationOffset) } : {}),
      };
    },
  };
  for (const [kind, rows, list] of [
    ['effect', plans.stylesPlan.effects, await host.getLocalEffectStylesAsync()], ['paint', plans.stylesPlan.paints, await host.getLocalPaintStylesAsync()],
    ['grid', plans.gridPlan, await host.getLocalGridStylesAsync()], ['text', plans.textPlan, await host.getLocalTextStylesAsync()],
  ] as unknown as [keyof typeof rebuilt, Obj[], Obj[]][]) {
    const live = byName(list as { name: string }[]) as Map<string, Obj>, today = new Map(rows.map((r) => [r.name as string, r]));
    // A linked shadow that still has its spread: this file's writer kept them, so a 0 in it is a person's (#6923).
    const spreadsHeld = kind === 'effect' && rows.some((r) => ((live.get(r.name)?.effects ?? []) as Obj[]).some((e, i) => {
      const want = r.effects[i]?.spread;
      return !!e.boundVariables?.color && !!want && near(want, e.spread);
    }));
    for (const [name, was] of Object.entries(rec.s[kind] ?? {})) {
      const s = live.get(name), row = today.get(name) ?? rows[0];
      if (!s || !row) continue;   // gone, or a kind Theme no longer writes
      let same = false;
      try {
        const now: Obj = { ...rebuilt[kind](s, row), name };
        const given = kind === 'text' ? ['lineHeight', 'letterSpacing'].filter((f) => s.boundVariables?.[f]).map((f) => `${f}Pct`) : [];
        // The layers Prism3 left with no spread (#6923).
        const flat = kind === 'effect' && !spreadsHeld ? (now.effects as Obj[]).map((e) => !!e.boundVariables && e.spread === 0) : [];
        same = (given.length || flat.includes(true) ? [now, row, ...rows] : [now]).some((from) => {
          const as: Obj = { ...now, ...Object.fromEntries(given.map((k) => [k, from[k]])),
            ...(flat.length ? { effects: now.effects.map((e: Obj, i: number) => (flat[i] ? { ...e, spread: from.effects[i]?.spread ?? 0 } : e)) } : {}) };
          // In the row's own order, which the print was taken in.
          return stylePrint(Object.fromEntries([...new Set([...Object.keys(row), ...Object.keys(as)])].filter((k) => as[k] !== undefined).map((k) => [k, as[k]]))) === was;
        });
      } catch (e) { if (!(e instanceof Unknown)) throw e; }
      if (same) vouched.add(s.id); else { odd.push(s.id); moved.push(s.id); }
      await tick?.();
    }
    for (const r of rows) if (live.has(r.name) && !(r.name in (rec.s[kind] ?? {}))) odd.push(live.get(r.name)!.id);
  }
  return { odd, moved, vouched };
};
