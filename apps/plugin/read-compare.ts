/**
 * What the component reader read, laid against the definition's own spec data (#4365 PR 1). `test-roundtrip.ts` builds every
 * component with the plugin's own executor and calls this on each. The expected side is the engine's `componentSpec`,
 * which never sees the file; the read is `component-facts.ts` and `component-read.ts`, which never see a definition. So
 * neither answers for the other. Figma's keys and names are restated here where the reader has a list of its own
 * (docs/34): a key the reader drops shows as LOST.
 */
import { figmaTextStyleName, figmaVarName, type ComponentSpec } from '@prism3/engine/components';
import type { FactsHost } from './src/component-facts';
import type { FactNode } from './src/component-facts-model';
import type { Followed, ReadPaint, ReadSpec, ReadValue } from './src/component-read';

/** The file's own answers by id, off its catalogs: the stand-in lists its variables and styles and has no lookup by id. */
export const hostOf = async (shim: unknown): Promise<FactsHost> => {
  type Named = { id: string; name: string };
  const s = shim as { variables: { getLocalVariablesAsync(): Promise<Named[]> }; getLocalTextStylesAsync(): Promise<Named[]>; getLocalEffectStylesAsync(): Promise<Named[]>; getNodeByIdAsync?(id: string): Promise<unknown> };
  const vars = new Map((await s.variables.getLocalVariablesAsync()).map((v) => [v.id, v]));
  const styles = new Map([...await s.getLocalTextStylesAsync(), ...await s.getLocalEffectStylesAsync()].map((v) => [v.id, v]));
  return { variables: { getVariableByIdAsync: async (id) => vars.get(id) ?? null }, getStyleByIdAsync: async (id) => styles.get(id) ?? null, getNodeByIdAsync: async (id) => (await s.getNodeByIdAsync?.(id)) ?? null };
};

export type Finding = { member: string; part: string; what: string; want: string; got: string };
/** `rule`: a number the definition says how to calculate, read as the number alone. */
export type Compared = { matched: number; rule: number; wrong: Finding[]; lost: Finding[]; extra: Finding[] };
const covers = (where: Record<string, string>, c: Record<string, string>): boolean => Object.entries(where).every(([a, v]) => c[a] === v);
const below = (path: string): string => path.split('/').slice(1).join('/') || 'root';
/** A name as the file writes it is rooted on its brand; the definition's is not. */
const same = (file: string, token: string): boolean => file === token || file.endsWith(`/${token}`);

/** `read` against `spec`, member by member, over `coords` (each member's coordinate in the definition's axis names). */
export const compareSpec = (spec: ComponentSpec, read: ReadSpec, members: { name: string; def: Record<string, string>; file: Record<string, string>; holds: ReadonlySet<string> }[]): Compared => {
  const out: Compared = { matched: 0, rule: 0, wrong: [], lost: [], extra: [] };
  const say = (v: ReadValue | ReadPaint | undefined): string => (v === undefined ? '' : 'variable' in v ? v.variable : 'style' in v ? `style ${v.style}` : 'raw' in v ? `raw ${v.raw}` : 'held' in v ? `held ${v.held}` : 'gradient' in v ? v.stops.map((x) => say(x.color)).join(' → ') : `unread ${v.unread}`);
  for (const m of members) {
    type Want = { text: string; ok: (v: ReadValue | ReadPaint) => boolean; rule?: boolean };
    const want = new Map<string, Want>(), got = new Map<string, ReadValue | ReadPaint | undefined>();
    const token = (t: string): Want => ({ text: figmaVarName(t), ok: (v) => 'variable' in v && same(v.variable, figmaVarName(t)) });
    for (const r of spec.redlines.filter((x) => covers(x.where, m.def))) for (const p of r.parts) for (const [k, v] of Object.entries(p.values)) {
      want.set(`${below(p.part)}|${k}`, 'token' in v ? token(v.token) : 'px' in v ? { text: `${v.px} ${v.source}`, ok: (x) => 'raw' in x && x.px === v.px, rule: v.source === 'derived' } : { text: `computed ${v.rule}`, ok: (x) => 'raw' in x, rule: true });
    }
    for (const r of spec.type.filter((x) => covers(x.where, m.def))) for (const p of r.parts) want.set(`${below(p.part)}|type`, { text: figmaTextStyleName(p.textStyle), ok: (v) => 'style' in v && v.style === figmaTextStyleName(p.textStyle) });
    for (const r of spec.colors.filter((x) => covers(x.where, m.def))) for (const p of r.parts) {
      for (const k of ['fill', 'stroke', 'ink', 'icon'] as const) if (p[k]) want.set(`${below(p.part)}|${k}`, token(p[k]!));
      if (p.gradient) want.set(`${below(p.part)}|fill`, { text: p.gradient.map(figmaVarName).join(' → '), ok: (v) => 'gradient' in v && v.stops.length === p.gradient!.length && v.stops.every((s, i) => 'variable' in s.color && same(s.color.variable, figmaVarName(p.gradient![i]))) });
    }
    for (const r of read.redlines.filter((x) => covers(x.where, m.file))) for (const p of r.parts) for (const [k, v] of Object.entries(p.values)) got.set(`${p.part}|${k}`, v);
    for (const r of read.type.filter((x) => covers(x.where, m.file))) for (const p of r.parts) got.set(`${p.part}|type`, p.type);
    for (const r of read.colors.filter((x) => covers(x.where, m.file))) for (const p of r.parts) for (const [k, v] of Object.entries(p.roles)) v.forEach((x, i) => got.set(`${p.part}|${k}${i ? ` ${i + 1}` : ''}`, x));
    for (const r of read.effects.filter((x) => covers(x.where, m.file))) for (const p of r.parts) { p.effect.forEach((x) => got.set(`${p.part}|effect`, x)); if (p.opacity) got.set(`${p.part}|opacity`, p.opacity); }
    // A row speaks for every variant it covers, so it can name a part this one doesn't have (`rowsOf`).
    for (const k of [...want.keys()]) if (!m.holds.has(k.split('|')[0])) want.delete(k);
    for (const k of [...got.keys()]) if (!m.holds.has(k.split('|')[0])) got.delete(k);
    for (const [key, w] of want) {
      const [part, what] = key.split('|'), rename: Record<string, string> = { buildWidth: 'width', buildHeight: 'height' };
      const at = `${part}|${rename[what] ?? what}`, v = got.get(at);
      const f = { member: m.name, part, what, want: w.text, got: say(v) };
      if (v === undefined) out.lost.push(f);
      else if (w.ok(v)) { out.matched++; if (w.rule) out.rule++; got.delete(at); }
      else { out.wrong.push(f); got.delete(at); }
    }
    for (const [key, v] of got) { const [part, what] = key.split('|'); out.extra.push({ member: m.name, part, what, want: '', got: say(v) }); }
  }
  return out;
};
/** The parts each variant holds, by its name: what the file has, for `compareSpec`. */
export const partsHeld = (n: FactNode, path = ''): string[] => [path || 'root', ...(n.kids ?? []).flatMap((k) => partsHeld(k, `${path ? `${path}/` : ''}${k.name}`))];

/** The one property a part follows on every variant that has it; several, or one that only some follow, reads as a list. */
const only = (f: readonly Followed[] | undefined): string | undefined => (!f?.length ? undefined : f.length === 1 ? f[0].property : JSON.stringify(f));
const axesOf = (spec: ComponentSpec): Map<string, string> => new Map(spec.axes.map((a) => [a.name, a.figmaName]));
/** Everything but the values, `read` against `spec`: one line for each thing that differs. */
export const compareShape = (spec: ComponentSpec, read: ReadSpec): string[] => {
  const out: string[] = [], fig = axesOf(spec);
  const list = (what: string, want: string[], got: string[]): void => {
    for (const x of want) if (!got.includes(x)) out.push(`${what}: ${x} is in the definition and not read`);
    for (const x of got) if (!want.includes(x)) out.push(`${what}: ${x} is read and not in the definition`);
    const at = want.findIndex((x, i) => x !== got[i]);
    if (at >= 0 && want.length === got.length && want.every((x) => got.includes(x))) out.push(`${what}: read in another order, from ${want[at]}, where ${got[at]} is read`);
  };
  list('axis', spec.axes.map((a) => `${a.figmaName} = ${a.values.join(' | ')}`), read.axes.map((a) => `${a.name} = ${a.values.join(' | ')}`));
  // A component the build places is a `swap` in our model where a designer can't swap it; the file has one instance either way.
  const fixed = new Set(spec.nesting.filter((n) => n.kind === 'fixed').map((n) => n.part));
  const when = (w: Record<string, string[]> | undefined, name: (a: string) => string): string => Object.entries(w ?? {}).map(([a, v]) => ` when ${name(a)} ${v.join(' | ')}`).join('');
  list('part', spec.anatomy.map((p) => `${below(p.part)} ${p.kind === 'swap' && fixed.has(p.part) ? 'instance' : p.kind} x${p.members}${when(p.when, (a) => fig.get(a)!)}`), read.anatomy.map((p) => `${p.part} ${p.kind} x${p.members}${when(p.when, (a) => a)}`));
  const prop = (p: { name: string; type: string; default?: unknown }): string => `${p.name} ${p.type}${p.type === 'TEXT' || p.type === 'BOOLEAN' ? ` ${String(p.default)}` : ''}`;
  list('property', spec.properties.map(prop).sort(), read.properties.map(prop).sort());
  // Rows: the same `where`s in the same order, wherever both key on the same axes.
  const rows = (what: string, key: string[], a: { where: Record<string, string> }[], b: string[], c: { where: Record<string, string> }[]): void => {
    const k = key.map((x) => fig.get(x)!);
    if (JSON.stringify([...k].sort()) !== JSON.stringify([...b].sort())) return;
    const text = (w: Record<string, string>, name: (x: string) => string): string => Object.entries(w).map(([x, v]) => `${name(x)}=${v}`).sort().join(', ');
    list(`${what} row`, a.map((r) => text(r.where, (x) => fig.get(x)!)), c.map((r) => text(r.where, (x) => x)));
  };
  rows('spacing', spec.redlineKey, spec.redlines, read.redlineKey, read.redlines);
  rows('type', spec.typeKey, spec.type, read.typeKey, read.type);
  rows('color', spec.colorKey, spec.colors, read.colorKey, read.colors);
  // Nesting: each part's kind, its component, its property, and the variant each member holds.
  for (const n of spec.nesting) {
    const got = read.nesting.find((x) => x.part === below(n.part)), at = `nesting ${below(n.part)}`;
    if (!got) { out.push(`${at}: not read`); continue; }
    if (n.kind === 'slot') { if (got.kind !== 'slot' || got.properties.length !== 1 || (n.property !== undefined && only(got.properties) !== n.property)) out.push(`${at}: want a slot on ${n.property}, got ${JSON.stringify(got)}`); }
    else if (n.kind === 'swap') { if (got.kind !== 'swap' || only(got.properties) !== n.property || only(got.shownBy) !== n.visibility) out.push(`${at}: want a swap on ${n.property} shown by ${n.visibility}, got ${JSON.stringify(got)}`); }
    else {
      const names = got.kind === 'instance' ? got.components.map((c) => c.name) : [];
      const ok = n.kind === 'fixed' ? names.length > 0 && names.every((x) => n.components.includes(x)) : names.length > 0 && names.every((x) => x === n.component || x.startsWith(`${n.component}/`));
      if (!ok) out.push(`${at}: want ${n.kind === 'fixed' ? n.components.join(' | ') : n.component}, got ${JSON.stringify(got)}`);
      else if (n.kind === 'instance' && got.kind === 'instance' && got.exposed !== n.exposes.length > 0) out.push(`${at}: exposed ${got.exposed}, want ${n.exposes.length > 0}`);
    }
  }
  for (const n of read.nesting) if (!spec.nesting.some((x) => below(x.part) === n.part)) out.push(`nesting ${n.part}: read and not in the definition`);
  return out;
};
