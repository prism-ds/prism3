/** Prism3 engine — WHAT A STYLE IS IN ANOTHER SCRIPT (#5510, owner decisions 2026-12-21 and 2026-12-22): its size, line height and
 *  weight in Arabic, from the brand's Latin ones. PURE.
 *
 *  Both emitters read it: Figma's `script` collection (`emit-figma-script.ts`) and the token files and CSS (`tree.ts`). So a
 *  website and a Figma file can't come to differ. Studio's Type preview reads it too (`preview/sections/type-sample.ts`). One thing differs on purpose: Figma binds a line height only as whole
 *  pixels, where code keeps the ratio, as Latin's does.
 */
import type { Theme } from './theme';
import { LINE_HEIGHT_LADDER, SCRIPT_NAMES, TYPE_GROUPS, WEIGHT_ROLE_DEFAULT, WEIGHT_ROLE_ORDER, mobileEndpoint, type ScriptInput, type ScriptName, type TypeGroup, type WeightRoleName } from './theme-type';

/** A script as both emitters read it: every line height settled, the sizes the brand named and the script's own settings. */
export type ResolvedScript = { name: ScriptName; font: string; sizes: Record<string, number>; lineHeights: Record<TypeGroup, number>; set: ScriptInput };
/** The line height each text type takes in another script, as a multiple of its size (Q1 A: taller lines). Body is 1.45,
 *  not 1.55, so a medium field stays 44px beside a 44px Button (owner decision 2026-12-22, `test.ts` `#5510(g)`). */
const SCRIPT_LINE_HEIGHT: Record<TypeGroup, number> = { display: 1.45, title: 1.45, label: 1.45, eyebrow: 1.45, body: 1.45, caption: 1.55, code: 1.55 };
/** The sizes that stay as they are in Latin (Q1 A's table): display and code whole, and the largest title and eyebrow. */
const SCRIPT_KEEPS_SIZE = new Set(['display', 'code', 'title/2xl', 'eyebrow/lg']);
/** A text size in another script, `[desktop, mobile]`: the brand's own where it names one (its mobile size derived as a
 *  Latin heading's is), else one step up the ladder for titles and smaller text (Q1 A). `latin` is the size's own pair. */
export const scriptSizesOf = (s: ResolvedScript, ladder: number[], group: TypeGroup, size: string, latin: readonly [number, number]): [number, number] => {
  const set = s.sizes[`${group}/${size}`];
  if (set !== undefined) return [set, latin[0] === latin[1] ? set : mobileEndpoint(ladder, group, set)];
  if (SCRIPT_KEEPS_SIZE.has(group) || SCRIPT_KEEPS_SIZE.has(`${group}/${size}`)) return [...latin];
  const up = (px: number): number => ladder[ladder.indexOf(px) + 1] ?? px;
  return [up(latin[0]), up(latin[1])];
};

/**
 * THE WEIGHT A SCRIPT DRAWS A ROLE AT in one `core` mode (`null` is the default one). It is the script's own number,
 * else the brand's base one, limited by the brand's heaviest weight in that mode (#5510, owner decision 2026-12-22,
 * Q-RC5 A). The heaviest is the `max` role's number, and one at the engine's default (900) limits nothing. The limit is
 * never under the role's own Latin number there, so a role the brand sets heavier than its `max` stays level with Latin.
 */
export const scriptWeightIn = (theme: Pick<Theme, 'typography'>, set: ScriptInput, role: WeightRoleName, mode: string | null): number => {
  const base = theme.typography.weightRoles;
  const held = (mode && theme.typography.weightRolesByMode?.[mode]) || base;
  const of = (rows: typeof base, r: WeightRoleName): number => rows.find((x) => x.role === r)!.value;
  const own = set.weights?.[role] ?? of(base, role), max = of(held, 'max');
  return max === WEIGHT_ROLE_DEFAULT.max ? own : Math.min(own, Math.max(max, of(held, role)));
};

/** The settings the schema already holds to a list or a range, refused here too for a brand built without that check.
 *  DRAFT wording, listed in the PR. */
const checkValues = (scripts: NonNullable<Theme['typography']['scripts']>): void => {
  const known = (at: string, v: unknown, all: readonly unknown[]): void => {
    if (!all.includes(v)) throw new Error(`typography.scripts${at}: '${v}' is not one of ${all.join(', ')}.`);
  };
  for (const [name, s] of scripts) {
    known('', name, SCRIPT_NAMES);
    for (const [g, v] of Object.entries(s.lineHeights ?? {})) { known(`.${name}.lineHeights`, g, TYPE_GROUPS); known(`.${name}.lineHeights.${g}`, v, LINE_HEIGHT_LADDER); }
    for (const [r, v] of Object.entries(s.weights ?? {})) {
      known(`.${name}.weights`, r, WEIGHT_ROLE_ORDER);
      if (!(Number.isInteger(v) && v > 0 && v < 1001)) throw new Error(`typography.scripts.${name}.weights.${r}: ${v} is not a whole number from 1 to 1000.`);
    }
  }
};

/** The brand's scripts, each setting checked and settled. None for a brand with no `scripts`. */
export const scriptsOf = (theme: Pick<Theme, 'typography'>): ResolvedScript[] => {
  if (!theme.typography.scripts?.length) return [];
  checkValues(theme.typography.scripts);
  return theme.typography.scripts.map(([name, s]): ResolvedScript => ({
    name, font: s.font.trim(), lineHeights: { ...SCRIPT_LINE_HEIGHT, ...s.lineHeights }, set: s,
    sizes: Object.fromEntries(Object.entries(s.sizes ?? {}).flatMap(([g, rungs]) => Object.entries(rungs).map(([size, px]) => [`${g}/${size}`, px] as const))),
  }));
};
