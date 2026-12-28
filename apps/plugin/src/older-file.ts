/**
 * WHETHER A FILE AN OLDER PRISM3 LEFT STILL HOLDS WHAT IT WROTE (#6804).
 *
 * `file-moved.ts` tells one window's values from another's by a stamp each Theme write has left since #6009. A file last
 * written before that has none, so every such file asked "The file may have changed" at its first Update file, with nobody
 * having changed anything. What such a file does have is the value record (`theme-record.ts`, #5198): each value Theme wrote,
 * and a print of each style. So the file is compared with that. It is put together again from what the file holds, never from
 * what today's engine would write, so an engine update, or a saved brand moved to a new value as the file opened, is no difference.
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
 * WHAT IT CAN'T SEE. The record holds what a link resolves to, not the link, so one pointed elsewhere at the same value reads as
 * unchanged. It has no description, scope, code name or publishing setting, which an engine update moves too, and Figma gives a
 * variable font's axes for every style with nothing to tell a hand-set one by: a stamp compares none of those either. A mode,
 * variable or style another window has just added reads as left over until that window's word arrives, its first write, which the
 * looks before and after the version is saved both ask for. A hand-edited animation style isn't compared: Theme keeps those
 * (`write-animation-styles.ts`).
 */
import type { ThemePlans } from './apply-theme';
import { COMING_KEY, HELD_KEY } from './file-moved';
import { NS, canon } from './persist-figma';
import { availableStylesByFamily, fillMissingWeights, resolveCutPlan } from './preload-fonts';
import { unrenamed } from './prune-figma';
import { fontPreloadApiOf, type ThemeHost } from './theme-ports';
import { readRecord, stylePrint, valueOf, type ThemeRecord } from './theme-record';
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
/** What Figma gives each field Theme's rows don't carry, on a style nobody touched: its typings' own list (`plugin-api.d.ts`), by
 *  effect, paint, layout grid and text style. A gradient stop has none. */
const NEW: Readonly<Record<'effect' | 'paint' | 'stop' | 'grid' | 'text', Obj>> = {
  effect: { showShadowBehindNode: false, visible: true, blendMode: 'NORMAL', spread: 0 },
  paint: { visible: true, opacity: 1, blendMode: 'NORMAL' },
  stop: {},
  grid: { visible: true },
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

/** Whether every variable and style the file's record names still holds what the record says. `plansOf` is asked only for a
 *  file this is about: the plans of its saved brand, for the shape of a style's row and the names Theme writes now. */
export const recordAgrees = async (host: ThemeHost, plansOf: () => ThemePlans | null, tick?: () => Promise<void>): Promise<boolean> => {
  try {
    const { root } = host;
    if (root.getSharedPluginData(NS, HELD_KEY) || root.getSharedPluginData(NS, COMING_KEY)) return false;
    const rec = readRecord(root), plans = rec && plansOf();
    if (!rec || !plans) return false;
    const fonts = await availableStylesByFamily(fontPreloadApiOf(host));
    // A weight the family lacks, or spells its own way: what Theme writes in place of the planned cut.
    const filled = fillMissingWeights(plans.textPlan, plans.fontPlan, fonts);
    const cuts = resolveCutPlan([...filled.plans, ...plans.brandPlan], filled.text, fonts).plans;
    return await valuesAgree(host, rec, plans, cuts, tick) && await stylesAgree(host, rec, plans, filled.text, tick);
  } catch { return false; }
};

const valuesAgree = async (host: ThemeHost, rec: ThemeRecord, plans: ThemePlans, cuts: ThemePlans['fontPlan'], tick?: () => Promise<void>): Promise<boolean> => {
  const cols = (await host.variables.getLocalVariableCollectionsAsync()) as Obj[];
  const vars = (await (host.variables as VariablesApi).getLocalVariablesAsync()) as unknown as Obj[];
  const byId = new Map(vars.map((v) => [v.id as string, v])), colById = new Map(cols.map((c) => [c.id as string, c]));
  const modeOf = (c: Obj, name: string): string | undefined => c.modes.find((m: Obj) => m.name === name)?.modeId;
  /** What a variable comes to in a mode, through its links: a linked collection is read in the mode of the same name, or its first. */
  const at = (v: Obj | undefined, mode: string, depth = 0): any => {
    const c = v && colById.get(v.variableCollectionId);
    if (!v || !c || depth > 9) return undefined;
    const x = v.valuesByMode[modeOf(c, mode) ?? c.modes[0].modeId] as Obj;
    const through = (y: any): any => (y?.type === 'VARIABLE_ALIAS' ? at(byId.get(y.id), mode, depth + 1) : y);
    if (x && typeof x === 'object' && 'opacity' in x) { const rgb = through(x.color), a = through(x.opacity); return rgb && typeof a === 'number' ? { ...rgb, a: a / 100 } : undefined; }
    return through(x);
  };
  const planned = new Map([...plans.fontPlan, ...plans.brandPlan].flatMap((p, i) => p.rows.map((r, j) => [r.name, { modes: p.modes, was: r.valuesByMode, now: cuts[i]!.rows[j]!.valuesByMode }] as const)));
  const colByName = byName(cols as { name: string }[]) as Map<string, Obj>;
  const known = new Set<string>();
  for (const [name, { m, r }] of rec.c) {
    const c = colByName.get(name);
    if (!c) continue;
    const own = ownedModeIds(c as never), modes = new Set(m.flat());
    if (c.modes.some((x: Obj) => !modes.has(x.name) && !own.includes(x.modeId))) return false;
    const mine = byName(vars.filter((v) => v.variableCollectionId === c.id) as { name: string }[] as any) as Map<string, any>;
    for (const [n, [kind, list, ...want]] of Object.entries(r)) {
      const v = mine.get(n);
      if (!v) continue;   // gone: Theme puts back what it needs
      known.add(v.id);
      for (const [i, mode] of m[list]!.entries()) {
        if (modeOf(c, mode) === undefined) continue;
        const held = at(v, mode);
        if (held === undefined) return false;
        // The record keeps a curve alone, so the rest of the value must be as Theme writes one.
        if (held?.easingFunctionCubicBezier && (held.type !== 'CUSTOM_CUBIC_BEZIER' || held.easingFunctionSpring)) return false;
        if (sameValue(kind, want[i]!, valueOf(held)[1])) continue;
        const p = planned.get(n), j = p?.modes.indexOf(mode) ?? -1;
        if (!p || j < 0 || p.was[j] !== want[i] || p.now[j] !== held) return false;
      }
      await tick?.();
    }
  }
  // One of Theme's names today that the last Theme didn't write is somebody else's: this one would write over it.
  const names = new Set([...plans.colorPlan.palette, ...plans.colorPlan.color.create, ...plans.floatPlan.flatMap((p) => p.create as readonly { name: string }[]), ...[...plans.fontPlan, ...plans.motionPlan, ...plans.brandPlan].flatMap((p) => p.rows)].map((x) => x.name));
  const wrote = new Set(rec.c.map(([n]) => colByName.get(n)?.id));
  return !vars.some((v) => !known.has(v.id) && wrote.has(v.variableCollectionId) && names.has(v.name));
};

/** Each style's row put together again from what the file holds, in today's row's shape, and its print against the recorded one. */
const stylesAgree = async (host: ThemeHost, rec: ThemeRecord, plans: ThemePlans, filled: ThemePlans['textPlan'], tick?: () => Promise<void>): Promise<boolean> => {
  const cols = new Map(((await host.variables.getLocalVariableCollectionsAsync()) as Obj[]).map((c) => [c.id, c.name]));
  const vars = new Map(((await (host.variables as VariablesApi).getLocalVariablesAsync()) as unknown as Obj[]).map((v) => [v.id, v]));
  const nameOf = (link: any): string | undefined => { const n = vars.get(link?.id)?.name; return n && unrenamed(n); };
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
    for (const [name, print] of Object.entries(rec.s[kind] ?? {})) {
      const s = live.get(name), row = today.get(name) ?? rows[0];
      if (!s || !row) continue;   // gone, or a kind Theme no longer writes
      const now: Obj = { ...rebuilt[kind](s, row), name };
      // In the row's own order, which the print was taken in.
      if (stylePrint(Object.fromEntries([...new Set([...Object.keys(row), ...Object.keys(now)])].filter((k) => now[k] !== undefined).map((k) => [k, now[k]]))) !== print) return false;
      await tick?.();
    }
    for (const r of rows) if (live.has(r.name) && !(r.name in (rec.s[kind] ?? {}))) return false;
  }
  return true;
};
