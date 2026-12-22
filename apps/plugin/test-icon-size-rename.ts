/**
 * #4017 — the icon size scale's rename keeps every 16px layer at 16px, in every state a file can be in.
 *
 * `icon/size/xs` was 16px. The 16px step is now `icon/size/2xs`, and `xs` is a NEW 18px step, so the old name is in use
 * again. A pass that matches on the name alone is right once and wrong on every later run. This suite seeds each file
 * state by hand, runs the two write paths over it — the plugin's executors (the panel's and the agent's Apply Theme) and
 * the CLI's real paste payloads — and follows each variable by its ID, never its name.
 *
 * EXPECTED is typed here: the px each seeded variable's layers must still draw, and the px each of today's names must
 * hold. Neither is read from `ICON_SIZES`, `REASSIGNED_PATHS` or the plan (`docs/34`).
 *
 * MUTATIONS, each failing the arm it names: the reused row dropped from `renameMap()` → `old file`; the value check
 * (`isNew`) always false → `second run`; the step-aside dropped → `both, xs still 16`; `xs` left at 16 in `ICON_SIZES` →
 * `new file`.
 */
import { passPayloads, variablePlans } from '@prism3/engine/harness';
import { beginMigration, applyFloatPlan } from './src/write-figma';
import { FileShim } from './file-shim';

let pass = 0, fail = 0;
const ok = (cond: boolean, label: string): void => {
  if (cond) { pass++; console.log(`  ✓ ${label}`); } else { fail++; console.log(`  ✗ ${label}`); }
};

const BRAND = 'ref-legacy', ROOT = 'refds';
const { floats } = variablePlans(BRAND);
const N = (step: string): string => `${ROOT}/icon/size/${step}`;

/** The px a variable resolves to, its aliases followed. */
const pxOf = (f: FileShim, id: string): number | undefined => {
  let v = f.vars.find((x) => x.id === id);
  for (let hop = 0; v && hop < 8; hop++) {
    const x = Object.values(v.valuesByMode)[0] as number | { id: string } | undefined;
    if (typeof x === 'number') return x;
    v = x && f.vars.find((o) => o.id === x.id);
  }
  return undefined;
};
const named = (f: FileShim, name: string) => f.vars.filter((v) => v.name === name);

/** Seed `icon/size/*`: `[name, px, aliased]`. An aliased one points at `core/dimension/<px>`, as Apply Theme leaves it. */
type Seed = [name: string, px: number, aliased?: boolean];
const seed = (f: FileShim, rows: Seed[]): Map<string, string> => {
  const ids = new Map<string, string>();
  if (!rows.length) return ids;
  const core = f.createVariableCollection('core');
  const icon = f.createVariableCollection('icon');
  for (const [name, px, aliased = true] of rows) {
    const v = f.createVariable(name, icon, 'FLOAT');
    if (aliased) {
      const at = `${ROOT}/core/dimension/${px}`;
      let d = named(f, at)[0];
      if (!d) { d = f.createVariable(at, core, 'FLOAT'); d.setValueForMode(core.modes[0].modeId, px); }
      v.setValueForMode(icon.modes[0].modeId, { type: 'VARIABLE_ALIAS', id: d.id });
    } else v.setValueForMode(icon.modes[0].modeId, px);
    ids.set(name, v.id);
  }
  return ids;
};

const AsyncFn = Object.getPrototypeOf(async () => {}).constructor;
type Path = { id: string; run: (f: FileShim) => Promise<string[]> };
const PATHS: Path[] = [
  { id: 'plugin', run: async (f) => {
    const mig = await beginMigration(f.variables);
    await applyFloatPlan(floats, f.variables, mig);
    return mig.outcomes.filter((o) => o.collection === 'icon' && o.status !== 'migrated' && o.status !== 'source-absent').map((o) => `${o.from}: ${o.status}`);
  } },
  { id: 'paste', run: async (f) => {
    const refused: string[] = [];
    for (const p of ['migrate', 'dims-create', 'dims-aliases']) for (const js of passPayloads(BRAND, p)) {
      const r = await new AsyncFn('figma', js)(f) as { refused?: string[] };
      if (p === 'migrate') refused.push(...(r.refused ?? []).filter((x) => x.includes('icon/size')));
    }
    return refused;
  } },
  // The connector's paste steps write the same executor a slice at a time, each step opening its own pass: every
  // icon row in a step of its own, then every alias.
  { id: 'paste steps', run: async (f) => {
    const refused: string[] = [];
    const step = async (plans: typeof floats): Promise<void> => {
      const mig = await beginMigration(f.variables);
      await applyFloatPlan(plans, f.variables, mig);
      refused.push(...mig.outcomes.filter((o) => o.collection === 'icon' && o.status === 'target-occupied').map((o) => `${o.from}: ${o.status}`));
    };
    for (const p of floats) {
      if (p.name === 'icon') for (const row of p.create) await step([{ ...p, create: [row], aliases: [] }]);
      else await step([{ ...p, aliases: [] }]);
    }
    await step(floats);
    return refused;
  } },
];

/** `keeps`: each seeded name → the name its variable must end under. Its px must be what it was seeded at. */
type Case = { id: string; rows: Seed[]; keeps: Record<string, string> };
const CASES: Case[] = [
  { id: 'new file', rows: [], keeps: {} },
  { id: 'old file', rows: [[N('xs'), 16], [N('sm'), 20]], keeps: { [N('xs')]: N('2xs'), [N('sm')]: N('sm') } },
  { id: 'old file, literal values', rows: [[N('xs'), 16, false], [N('sm'), 20, false]], keeps: { [N('xs')]: N('2xs'), [N('sm')]: N('sm') } },
  { id: 'old file, under a retired root', rows: [['prism/icon/size/xs', 16]], keeps: { 'prism/icon/size/xs': N('2xs') } },
  { id: 'stopped halfway: xs renamed, the new xs not made', rows: [[N('2xs'), 16], [N('sm'), 20]], keeps: { [N('2xs')]: N('2xs'), [N('sm')]: N('sm') } },
  { id: 'both, already right', rows: [[N('2xs'), 16], [N('xs'), 18]], keeps: { [N('2xs')]: N('2xs'), [N('xs')]: N('xs') } },
  { id: 'xs at 18 alone (2xs deleted)', rows: [[N('xs'), 18]], keeps: { [N('xs')]: N('xs') } },
  { id: 'both, xs still 16', rows: [[N('2xs'), 16], [N('xs'), 16]], keeps: { [N('2xs')]: N('2xs'), [N('xs')]: N('xs-16') } },
];
const LADDER: Record<string, number> = { '2xs': 16, xs: 18, sm: 20, md: 24, lg: 32, xl: 40, '2xl': 64 };

const main = async (): Promise<void> => {
  for (const path of PATHS) {
    console.log(`#4017 — ${path.id}`);
    for (const c of CASES) {
      const f = new FileShim();
      const ids = seed(f, c.rows);
      const judge = (): string[] => {
        const bad: string[] = [];
        for (const [from, to] of Object.entries(c.keeps)) {
          const v = f.vars.find((x) => x.id === ids.get(from));
          const was = c.rows.find((r) => r[0] === from)![1];
          if (v?.name !== to) bad.push(`${from} is now ${v?.name ?? 'gone'}, want ${to}`);
          if (pxOf(f, ids.get(from)!) !== was) bad.push(`${from}'s layers went ${was} → ${pxOf(f, ids.get(from)!)}px`);
        }
        for (const [step, px] of Object.entries(LADDER)) {
          const at = named(f, N(step));
          if (at.length !== 1) bad.push(`${N(step)} held by ${at.length} variables`);
          else if (pxOf(f, at[0].id) !== px) bad.push(`${N(step)} is ${pxOf(f, at[0].id)}px, want ${px}`);
        }
        return bad;
      };
      const refused = await path.run(f);
      const bad = [...judge(), ...refused.map((r) => `refused ${r}`)];
      ok(bad.length === 0, `#4017 ${path.id}, ${c.id}: every seeded variable keeps its id and its px, and the ladder reads 16 / 18 / 20 / 24 / 32 / 40 / 64 (${bad.join('; ') || 'all'})`);
      const at = (): string => JSON.stringify(f.vars.filter((v) => v.name.includes('/icon/size/')).map((v) => [v.id, v.name, pxOf(f, v.id)]).sort());
      const once = at();
      const again = await path.run(f);
      const bad2 = [...judge(), ...again.map((r) => `refused ${r}`), ...(at() === once ? [] : ['the icon variables moved'])];
      ok(bad2.length === 0, `#4017 ${path.id}, ${c.id}, second run: nothing is renamed, resized, added or refused (${bad2.join('; ') || 'none'})`);
    }
  }
  console.log(`\n${pass} passed, ${fail} failed — ${pass + fail} assertions executed`);
  if (fail) process.exit(1);
};
main();
