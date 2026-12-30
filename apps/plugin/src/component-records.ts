/**
 * WHAT PRISM3'S RECORDS SAY OF A COMPONENT (#4365 PR 2), read-only. Each variant Prism3 builds carries a stamp, which names
 * the plan it was drawn from, and an as-built record, which says what it held right after (`member-baseline.ts`). This
 * reads both off the component itself, with the update check's own reading of a variant and of a hand edit (`readMember`,
 * `editsLeft`), so a sheet and Update file can't disagree about one. It writes nothing and decides nothing.
 *
 * OLDER IS ASKED OF THE STAMP, never of the values: a stamp whose plan is not today's, or an executor revision since that
 * redraws this set (`reaches`). `plans` are the definition's, resolved for THIS file's brand. A library's component was built
 * for the library's brand, which its file holds and this one doesn't, so it is never laid against a plan here: against
 * another brand's settings an unedited Button differs on every variant. Nor is it laid against its own records: they hold each
 * variable by its id, a library's ids are others in another file, and every bound layer would read as edited.
 */
import { componentDefs, planComponentName, type AnatomyPlan } from '@prism3/engine/components';
import { coordKey, currentDefId, partRenames, sourceIdOf } from '@prism3/engine';
import type { RecordFacts } from './component-records-model';
import { setNameOf } from './build-deps';
import { isRtlName } from './canvas-furniture';
import { reaches } from './executor-reach';
import { EXECUTOR_REVISION } from './executor-revision';
import { baselineOf, builtByPrism3, type OwnershipRead } from './member-baseline';
import type { DrawVar } from './drawn';
import { reactionMap } from './reactions';
import { editsLeft, readMember, retainedOf } from './update-plan';
import { memberStamp, planHalf, revHalf } from './write-components';

type Live = { name?: unknown; type?: unknown; remote?: unknown; children?: readonly unknown[]; parent?: unknown };

/** The definition a component goes by, under its name today or an earlier one. A right-to-left set goes by its own id,
 *  `rtl/text-field`, which the brand's catalog has plans for (#5510). */
export const definitionOf = (target: unknown): string | null => {
  const t = target as Live, name = String(t.name ?? '');
  const id = currentDefId(isRtlName(name) ? setNameOf(name) : t.type === 'COMPONENT_SET' ? name : name.split('/')[0]);
  const def = componentDefs.find((d) => d.id === sourceIdOf(id) && d.figmaProperties);
  // A set is a set's definition, and a lone component one that builds lone components.
  return def && !!def.figmaProperties?.emitAsComponents === (t.type !== 'COMPONENT_SET') ? id : null;
};

/** `plansOf` gives a definition's plans in this file's brand; asked only for a component of this file. `vars`: this file's
 *  variables, to tell damage from an edit as the update check does. */
export const readRecords = async (target: unknown, plansOf: (def: string) => readonly AnatomyPlan[] | null, opts: { pause?: () => Promise<void>; vars?: ReadonlyMap<string, DrawVar> } = {}): Promise<RecordFacts> => {
  const t = target as Live, set = t.type === 'COMPONENT_SET', def = definitionOf(target), remote = t.remote === true;
  const nodes = set ? (t.children ?? []) : [target];
  // A lone component stands for one value of its definition: `icon/check` is `name=check`.
  const plans = def && !remote ? plansOf(def) : null;
  const planned = new Map((plans ?? []).map((p) => { const name = planComponentName(p); return [set ? coordKey(name) ?? name : name.replace(/^[^=]*=/, ''), p] as const; }));
  const keyOf = (name: string): string => (set ? coordKey(name) ?? name : name.slice(setNameOf(name).length + 1));
  const read: Awaited<ReturnType<typeof readMember>>[] = [];
  for (const n of nodes) { read.push(await readMember(n, String((n as Live).name ?? ''), undefined, remote ? undefined : opts.vars)); await opts.pause?.(); }
  // A record names its variant by id, and a library's ids are others here: one that matched by chance would read as a copy added by hand.
  const own = (m: (typeof read)[number]): OwnershipRead => ({ id: m.id, stamp: m.stamp, ...(remote ? {} : { recordId: m.baseline?.id }) });
  const ours = builtByPrism3(read.map(own));
  const out: RecordFacts = { def, remote, members: read.length, stamped: 0, recorded: 0, unproven: 0, partWay: 0, damaged: 0, edits: [], edited: 0, byHand: [], retained: [], plan: plans ? { older: 0, absent: [], dropped: [] } : null };
  const edits = new Map<string, RecordFacts['edits'][number]>();
  const seen = new Set<string>(), retained = set && !remote ? retainedOf(target) : new Set<string>(), reactions = reactionMap((plans ?? []).map(planComponentName), plans?.[0]?.pressState);
  let layers: ReadonlyMap<string, string> = new Map();
  try { if (def) layers = partRenames(def); } catch { /* a ledger Update file refuses too: no layer is read as renamed */ }
  for (const m of read) {
    const plan = planned.get(keyOf(m.name));
    seen.add(keyOf(m.name));
    if (!ours(own(m))) { out.byHand.push(m.name); continue; }
    if (!plan && retained.has(keyOf(m.name))) { out.retained.push(m.name); continue; }
    out.stamped++;
    if (m.updating) out.partWay++;
    // A stamp from before executor revisions doesn't say which one drew it (`revisionUnknown` in the update check).
    const rev = revHalf(m.stamp), unknown = m.unproven || rev === '';
    if (unknown || m.baseline?.unproven?.length) out.unproven++;
    if (out.plan) {
      if (!plan) out.plan.dropped.push(m.name);
      else if (!m.unproven && (planHalf(m.stamp) !== planHalf(memberStamp(plan)) || (!unknown && reaches(def!, Number(rev), EXECUTOR_REVISION)))) out.plan.older++;
    }
    if (!m.baseline) continue;
    out.recorded++;
    if (remote) continue;
    const { edit: e, damaged, rxv } = editsLeft(def ?? '', m, baselineOf(m.snap), plan, layers, reactions, undefined, opts.vars && { varName: (id) => (opts.vars!.get(id) as { name?: string } | undefined)?.name ?? null });
    if (damaged.length || rxv.dangling) out.damaged++;
    if (!e) continue;
    let any = false;
    for (const how of ['changed', 'added', 'removed'] as const) for (const part of e[how]) {
      any = true;
      const k = `${how}|${part}`, was = edits.get(k);
      if (was) was.members++; else edits.set(k, { part, how, members: 1 });
    }
    if (any) out.edited++;
  }
  // Every variant with no stamp is a designer's; where none has one, the component is, and nothing was "added".
  if (!out.stamped) out.byHand = [];
  if (out.plan && set) out.plan.absent = [...planned].filter(([k]) => !seen.has(k)).map(([, p]) => planComponentName(p));
  out.edits = [...edits.values()].sort((a, b) => b.members - a.members || (a.part < b.part ? -1 : 1));
  return out;
};
