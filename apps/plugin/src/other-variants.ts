/**
 * THE OTHER VARIANTS ON A SHEET (#7135 step 3), picked by rule from the set itself and never by hand:
 *
 *   a part that is switched on and off   Optional parts: each the other way from its default, by itself, then all of them on
 *   any other property with a choice     a table of its own, each value once, and the rest at its default
 *
 * WHERE A VALUE ISN'T AT THE DEFAULT (Button's flush inset is for text buttons only), all of the property's values move to the nearest place that
 * has every one of them, and the section's line says which. Where no place has them all (no one provider has every style a sign-in button comes
 * in), each value is shown at the place nearest the default that has it, and its name says what else is different there.
 *
 * A PART THE DEFAULT DOESN'T HAVE (Banner's neutral icon is in its neutral tone only) is switched on the nearest variant that has it, and its
 * name says so: on the default, nothing would change.
 *
 * ONE PART INSIDE ANOTHER, `↳ close` under `header`, is shown with the part it is in.
 */
import { USAGE_WORDS, words, type UsageCase, type UsageTable } from './usage-plan';

type Values = Readonly<Record<string, string>>;
/** A set, as this asks it: each variant's values, the default's first, and the switches it has beside them, by name, with their defaults, and for one the default variant doesn't have, the nearest that does. */
export interface SetOn { base: Values; all: readonly Values[]; switches: readonly { name: string; on: boolean; at?: Values }[] }
export interface Spread { tables: UsageTable[]; line?: string }

const isSwitch = (vs: readonly string[]): boolean => vs.every((v) => /^(true|false|on|off)$/i.test(v)), isOn = (v: string | undefined): boolean => /^(true|on)$/i.test(v ?? '');
const valuesOf = (s: SetOn, k: string): string[] => [...new Set(s.all.map((v) => v[k]))];
const bare = (name: string): string => words(name.replace(/^↳\s*/, ''));
/** A table with one row, or one column, for each case. */
const casesOf = (prop: string, list: readonly UsageCase[]): { prop: string; values: string[]; cases: Record<string, UsageCase> } => ({ prop, values: list.map((_, i) => String(i)), cases: Object.fromEntries(list.map((c, i) => [String(i), c])) });

/** Every part `s` switches. `where`: what each example has beside. `offOnly`: only the ones that are off until somebody switches them on. */
export const partsOf = (s: SetOn, size: string | undefined, where: Values = {}, offOnly = false): Spread | null => {
  const parts = [
    ...Object.keys(s.base).flatMap((k) => { const vs = valuesOf(s, k); return vs.length > 1 && isSwitch(vs) ? [{ name: k, on: isOn(s.base[k]), at: {} as Values, flip: (on: boolean): UsageCase => ({ name: '', where: { [k]: vs.find((v) => isOn(v) === on)! } }) }] : []; }),
    ...s.switches.map((x) => ({ name: x.name, on: x.on, at: x.at ? Object.fromEntries(Object.entries(x.at).filter(([k, v]) => v !== s.base[k])) : {}, flip: (on: boolean): UsageCase => ({ name: '', on: { [x.name]: on } }) })),
  ];
  const join = (cs: readonly UsageCase[]): Pick<UsageCase, 'where' | 'on'> => ({ where: Object.assign({}, ...cs.map((c) => c.where ?? {})), on: Object.assign({}, ...cs.map((c) => c.on ?? {})) });
  const list = parts.filter((p) => !offOnly || !p.on).map((p): UsageCase => {
    const i = parts.indexOf(p), within = p.name.startsWith('↳') ? parts.slice(0, i).reverse().find((x) => !x.name.startsWith('↳')) : undefined;
    return { name: [`${bare(p.name)}: ${p.on ? 'off' : 'on'}`, ...Object.values(p.at).map(words)].join(' · '), ...join([{ name: '', where: { ...p.at } }, ...(within ? [within.flip(true)] : []), p.flip(!p.on)]), ...(p.on ? {} : { tint: true }) };
  });
  if (!list.length) return null;
  const off = parts.filter((p) => !p.on);
  if (off.length > 1) list.push({ name: USAGE_WORDS.allOn, ...join(parts.map((p) => p.flip(true))), tint: true });
  const sizes = size !== undefined && size in s.base ? valuesOf(s, size) : [];
  return { line: USAGE_WORDS.partsLine(off.length > 0, parts.some((p) => p.on), off.length > 1), tables: [{ where, cols: sizes.length > 1 ? [{ prop: size!, values: USAGE_WORDS.inOrder(sizes) }] : [], rows: [casesOf('part', list)] }] };
};

/** Each value of `k`, once. Null where the set has no choice of it. */
export const propertyOf = (s: SetOn, k: string): Spread | null => {
  const values = k in s.base ? valuesOf(s, k) : [];
  if (values.length < 2) return null;
  const others = Object.keys(s.base).filter((x) => x !== k), apart = (v: Values): string[] => others.filter((x) => v[x] !== s.base[x]);
  const said = (v: Values): string => apart(v).map((x) => `${words(x)} ${words(v[x])}`).join(', ');
  // The places that hold each value, by everything else a variant has.
  const held = new Map<string, { at: Values; has: Set<string> }>();
  for (const v of s.all) { const key = JSON.stringify(others.map((x) => v[x])); if (!held.has(key)) held.set(key, { at: v, has: new Set() }); held.get(key)!.has.add(v[k]); }
  const whole = [...held.values()].filter((p) => p.has.size === values.length).sort((a, b) => apart(a.at).length - apart(b.at).length)[0];
  if (whole) {
    const where = Object.fromEntries(apart(whole.at).map((x) => [x, whole.at[x]]));
    return { tables: [{ where, cols: [{ prop: k, values }], rows: [] }], ...(apart(whole.at).length ? { line: USAGE_WORDS.movedTo(said(whole.at)) } : {}) };
  }
  const near = values.map((value): UsageCase => {
    const at = s.all.filter((v) => v[k] === value).sort((a, b) => apart(a).length - apart(b).length)[0];
    return { name: [words(value), ...apart(at).map((x) => words(at[x]))].join(' · '), where: Object.fromEntries([[k, value], ...apart(at).map((x) => [x, at[x]])]) };
  });
  return { tables: [{ cols: [casesOf(k, near)], rows: [] }], line: USAGE_WORDS.nearLine };
};
