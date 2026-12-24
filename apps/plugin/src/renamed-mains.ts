/**
 * A NESTED COMPONENT PRISM3 RENAMED SINCE THE RECORD (#6339).
 *
 * The as-built record holds which component an instance is of by its NAME (`member-baseline.ts`, v3), so a rename moves the hash
 * of every variant that nests it. Updated in one run, the check reads them all before anything is renamed. Updated in two, the
 * second check read 64 untouched Link variants as edited by hand, because the first had renamed their icon.
 *
 * The rename ledger says every name it can have had. A path is as recorded where the instance, read under one of those names and
 * otherwise as it stands, reproduces the recorded hash. So a color, a property or a swap a person made reproduces nothing and
 * stays an edit; and a person's swap from the old component to the renamed one is no change at all.
 *
 * Not told apart: a member an option merged away (`merge`) can have had any value of that option. Only the value the ledger
 * merged it into is tried, so an instance that nested another value still reads as changed, as it did.
 */
import { COMPONENT_RENAMES, coordPairs, formerDefIds, type ComponentRename } from '@prism3/engine';
import { asRecorded, nodesByPath, type Baseline, type SnapNode } from './member-baseline';

type Main = { name?: string; parent?: { name?: string; type?: string } | null };
const LIMIT = 200;

/** Every name a set's variant can have had, as `[set, pairs in order]`, its own first. */
const formerVariants = (set: string, name: string, ledger: readonly ComponentRename[]): [string, [string, string][]][] => {
  const mine = ledger.filter((r) => r.def === set);
  const seen = new Set<string>(), all: [string, string][][] = [];
  const add = (pairs: [string, string][]): void => { const k = JSON.stringify(pairs); if (!seen.has(k) && all.length < LIMIT) { seen.add(k); all.push(pairs); } };
  add(coordPairs(name));
  for (let i = 0; i < all.length; i++) {
    const pairs = all[i], at = (axis: string, value?: string): number => pairs.findIndex(([a, v]) => a === axis && (value === undefined || v === value));
    const put = (n: number, ...to: [string, string][]): void => add([...pairs.slice(0, n), ...to, ...pairs.slice(n + 1)]);
    for (const r of mine) {
      if (r.kind === 'value' && at(r.axis, r.to) >= 0) put(at(r.axis, r.to), [r.axis, r.from]);
      else if (r.kind === 'axis' && at(r.to) >= 0) put(at(r.to), [r.from, pairs[at(r.to)][1]]);
      else if (r.kind === 'merge' && at(r.axis) < 0) for (let n = 0; n <= pairs.length; n++) add([...pairs.slice(0, n), [r.axis, r.into], ...pairs.slice(n)]);
    }
  }
  return [set, ...formerDefIds(set, ledger)].flatMap((id) => all.map((p): [string, [string, string][]] => [id, p]));
};
/** Every name a component with no set can have had (`icon/placeholder`), its own first. */
const formerNames = (name: string, ledger: readonly ComponentRename[]): string[] => {
  const cut = name.indexOf('/');
  if (cut < 0) return [name];
  const id = name.slice(0, cut), all = [name.slice(cut + 1)];
  for (let i = 0; i < all.length && all.length < LIMIT; i++) for (const r of ledger) if (r.kind === 'value' && r.def === id && r.to === all[i] && !all.includes(r.from)) all.push(r.from);
  return [id, ...formerDefIds(id, ledger)].flatMap((d) => all.map((v) => `${d}/${v}`));
};

/** The instance as it read under each name its component can have had since, never the name it has. */
const underFormer = (n: SnapNode, ledger: readonly ComponentRename[]): SnapNode[] => {
  const m = n.mainComponent as Main | undefined;
  if (n.type !== 'INSTANCE' || !m?.name) return [];
  if (m.parent?.type !== 'COMPONENT_SET') return formerNames(m.name, ledger).slice(1).map((name) => ({ ...n, mainComponent: { ...m, name } }));
  // An older record holds the variant's values among the instance's properties too.
  const own = Object.entries((n.componentProperties ?? {}) as Record<string, { type?: unknown }>).filter(([, p]) => p?.type !== 'VARIANT');
  return formerVariants(m.parent.name ?? '', m.name, ledger).slice(1).map(([set, pairs]) => ({
    ...n, mainComponent: { ...m, name: pairs.map(([a, v]) => `${a}=${v}`).join(', '), parent: { ...m.parent, name: set } },
    ...(n.componentProperties ? { componentProperties: Object.fromEntries([...own, ...pairs.map(([a, value]) => [a, { type: 'VARIANT', value }])]) } : {}),
  }));
};

/** The record, with each nested component Prism3 renamed since read under its name now. Pure; `stored` itself where none is. */
export const withRenamedMains = (stored: Baseline, now: Baseline, snap: SnapNode, ledger: readonly ComponentRename[] = COMPONENT_RENAMES): Baseline => {
  let out = stored;
  for (const [p, n] of nodesByPath(snap)) if (n.type === 'INSTANCE') out = asRecorded(stored, now, out, p, () => underFormer(n, ledger));
  return out;
};
