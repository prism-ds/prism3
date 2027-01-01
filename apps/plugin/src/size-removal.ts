/**
 * THE SIZES A BRAND TURNED OFF, IN UPDATE FILE (#5556, PR 2; owner decisions Q4 B, Q6 and the 2026-12-21 table).
 *
 * The brand's `componentSizes` narrows each def before it is planned (`component-sizes.ts`), so a turned-off size is in the
 * file and not in the plan. It is no drop: Prism3 still builds it for a brand that keeps it. So it is its own case, counted
 * apart, and it goes only when the person ticks it in the Queue, as an unused icon does (`icon-retire.ts`).
 *
 *   removed   nothing in the file uses any variant of it.
 *   retired   something does: kept, marked deprecated, and listed with where. So is one with a variant edited by hand, or
 *             with no as-built record, since an edit on it could not be told.
 *
 * A SIZE GOES WHOLE OR STAYS WHOLE. Its variants link to each other (the hover of a large Tag is another large Tag), so a
 * size with some taken out would break the prototype links of a placed instance, and read as edited by hand from then on.
 * So a variant of the size that Prism3 didn't build, or whose name can't be read, keeps the size too, and is named.
 *
 * WHAT COUNTS AS A USE: an instance on any page, a layer of another instance, or a component property that starts on the
 * variant or lists it. What does not: an instance inside a variant this run removes too (a row's control, both off), and
 * one in a usage or spec panel that holds only what Prism3 drew. The check also passes over one inside a variant the update rewrites,
 * whose nests are all kept sizes afterwards.
 *
 * THE CHECK SAYS, THE REMOVAL DECIDES. The removal runs after every set is written, so what the update re-points is clear,
 * and in the reverse of the update's order, so a parent goes before what it nests. Each size is read again: its records
 * against what is there, then its instances, all its variants at once. In the same turn as the last answer come the
 * component properties, a variant added since the run began, and whether any variant changed while it was read (`faceOf`).
 * Nothing is awaited between those and the `remove()`s. What is left open is the time Figma takes to answer that one
 * request. Stop is read before each size and again right before its removal, and a stopped run removes nothing more.
 *
 * WHAT IT CANNOT SEE: files that use the published library. No plugin call lists their instances, so the row says so.
 * WHAT IT DOES NOT COUNT: a prototype link that changes to a turned-off variant (#5883). The guide says so.
 *
 * Not executor code: `write-components.ts` does not import it, so it moves no `EXECUTOR_REVISION`.
 */
import { coordKey, coordPairs } from '@prism3/engine';
import { figmaAnatomyMembers, planComponentName, planSetLayout, type AnatomyPlan, type ComponentDef, type SizePlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './build-deps';
import { isLivePanel, type PNode } from './doc-panel';
import { usageUnedited } from './usage-read';
import { RETIRE_COPY, above, holdersIn, instancesOf, placesOf, type Live, type Root } from './icon-retire';
import { labelColumns, readLabelColumn } from './label-columns';
import { pacer } from './pace';
import { specPanelUnedited } from './spec-panel';
import { isLiveSpecPanel } from './spec-tag';
import { removable, sizeLines, type SetPreview } from './update-plan';
import type { SizesOffer } from './messages';

/** What the Sizes setting leaves out of one def: each coordinate (`coordKey`) with the plan Prism3 has for it, which tells a link
 *  Prism3 added late from an edit (#6175), and the sizes kept for the components that nest them. */
export type SizesLeftOut = { off: ReadonlyMap<string, AnatomyPlan>; keptFor?: Record<string, string[]> };
/** `plans` are the brand's own; `null` when the setting takes nothing from this def. */
export const sizesLeftOut = async (def: ComponentDef, plan: SizePlan | null, plans: readonly AnatomyPlan[], tick?: () => Promise<void>): Promise<SizesLeftOut | null> => {
  const all = (def.variants as Record<string, readonly unknown[] | undefined>).size;
  if (!plan || !all || (plan.kept[def.id]?.length === all.length && !plan.nestedOnly[def.id])) return null;
  const off = new Map<string, AnatomyPlan>();
  for (const p of figmaAnatomyMembers(def, { swapTarget: SWAP_TARGET })) { off.set(coordKey(planComponentName(p))!, p); await tick?.(); }
  for (const p of plans) off.delete(coordKey(planComponentName(p))!);
  return off.size ? { off, ...(plan.keptFor[def.id] ? { keptFor: plan.keptFor[def.id] } : {}) } : null;
};

/** One turned-off variant in the file. `why`: a reason to keep its size whatever uses it. `uses` and `places`: what uses it,
 *  and where, each place once. `kept`: its size stays, because of it or of another variant of the size. */
export type SizeOff = { member: string; id: string; why?: string; uses?: number; places?: string[]; kept?: true };
/** A size Figma would not remove whole: how many of its variants went, how many are left, and the host's reason. */
export type SizeRefused = { size: string; removed: number; left: number; why: string };
export const sizeOf = (member: string): string => coordPairs(coordKey(member) ?? '').find(([a]) => a === 'size')?.[1] ?? '';
export const bySize = (off: readonly SizeOff[]): Map<string, SizeOff[]> => {
  const out = new Map<string, SizeOff[]>();
  for (const s of off) { const k = sizeOf(s.member); out.set(k, [...(out.get(k) ?? []), s]); }
  return out;
};

const PLACES = 20;
/** What the file's component properties say: the components whose properties start on a variant (by id) or list it (by key),
 *  and the ones whose properties can't be read. */
export type Seen = { named: Map<string, string>; unread: string[] };
export const seenIn = (root: Root): Seen => {
  const out: Seen = { named: new Map(), unread: [] };
  for (const h of holdersIn(root)) {
    try {
      for (const d of Object.values(h.componentPropertyDefinitions ?? {})) for (const k of [d.defaultValue, ...(d.preferredValues ?? []).map((v) => v.key)]) if (typeof k === 'string') out.named.set(k, h.name);
    } catch { out.unread.push(h.name); }
  }
  return out;
};
/** One size read whole: true when nothing keeps any of its variants. Else each reads `kept`.
 *
 *  Every variant is asked for its instances at once, and all are asked again after anything else was awaited, so no answer
 *  is older than the last request. `twice` (the removal) asks again even where no panel was read, since one slow answer
 *  makes the rest old. An instance in a usage or spec panel is no use only where it was in the panel before the panel
 *  read as Prism3 drew it; one that arrived later is a use. `seen` is called after the last answer. */
export const readSize = async (l: readonly SizeOff[], nodes: ReadonlyMap<string, unknown>, root: Root, seen: () => Seen, gone: (id: string) => boolean = () => false, twice = false): Promise<boolean> => {
  const ask = l.filter((s) => !s.why), drawn = new Map<string, ReadonlySet<string>>();
  const all = (): Promise<(Live[] | null)[]> => Promise.all(ask.map((s) => instancesOf(nodes.get(s.id) as Live)));
  let got = await all();
  for (let again = twice; ; again = false) {
    const met = new Map<Live, Set<string>>();
    for (const x of got.flatMap((g) => g ?? [])) for (const p of above(x)) if (!drawn.has(p.id)) met.set(p, (met.get(p) ?? new Set()).add(x.id));
    for (const [p, ids] of met) {
      const spec = isLiveSpecPanel(p);
      if (!spec && !isLivePanel(p as unknown as PNode)) continue;
      again = true;
      drawn.set(p.id, await (spec ? specPanelUnedited(p as unknown as PNode) : usageUnedited({ root } as never, p as unknown as PNode)).catch(() => false) ? ids : new Set());   // #6758: one that can't be read is a use
    }
    if (!again) break;
    got = await all();
  }
  const { named, unread } = seen();
  ask.forEach((s, i) => {
    const c = nodes.get(s.id) as Live, by = named.get(c.id) ?? named.get(c.key ?? '');
    const uses = got[i]?.filter((x) => !above(x).some((p) => gone(p.id) || drawn.get(p.id)?.has(x.id)));
    delete s.uses; delete s.places;
    if (!uses) s.why = RETIRE_COPY.uncounted;
    else if (uses.length) { s.uses = uses.length; s.places = placesOf(uses).slice(0, PLACES); }
    else if (by) s.why = RETIRE_COPY.named([by]);
    else if (unread.length) s.why = RETIRE_COPY.unreadProps(unread);
  });
  const free = l.every((s) => !s.why && !s.uses);
  for (const s of l) if (free) delete s.kept; else s.kept = true;
  return free;
};
/** THE CHECK'S READ over every set with a size off, parents first. `rewrites`: the variants this update writes from the plan. */
export const readSizes = async (sets: readonly { off: SizeOff[]; nodes: ReadonlyMap<string, unknown> }[], root: Root, rewrites: ReadonlySet<string>, breathe?: () => Promise<void>): Promise<void> => {
  if (!sets.length) return;
  const seen = seenIn(root), gone = new Set(rewrites), tick = breathe && pacer(breathe);
  for (const { off, nodes } of sets) for (const l of bySize(off).values()) {
    if (await readSize(l, nodes, root, () => seen, (id) => gone.has(id))) for (const s of l) gone.add(s.id);
    await tick?.();
  }
};

/** #6967: THE SIZES KEPT EARLIER THAT NOTHING USES NOW, by def: of `sets`, each with its variants marked retired, every size
 *  whose uses are all inside another such size. Takes the sets in any order: every size is taken as going, one something
 *  else uses is not, and that is asked again until it holds. Records are not read: the check decides (`freedNow`, `main.ts`). */
export const freeSizes = async (sets: readonly { def: string; off: readonly SizeOff[]; nodes: ReadonlyMap<string, unknown> }[], root: Root, breathe?: () => Promise<void>): Promise<Map<string, Set<string>>> => {
  const tick = breathe && pacer(breathe);
  let left = sets.flatMap(({ def, off, nodes }) => [...bySize(off)].map(([size, l]) => ({ def, size, l, nodes })));
  let props: Seen | undefined;
  const seen = (): Seen => (props ??= seenIn(root));
  for (let was = -1; was !== left.length;) {
    was = left.length;
    const gone = new Set(left.flatMap((x) => x.l.map((s) => s.id))), free: typeof left = [];
    for (const x of left) { if (await readSize(x.l.map((s) => ({ ...s })), x.nodes, root, seen, (id) => gone.has(id))) free.push(x); await tick?.(); }
    left = free;
  }
  const out = new Map<string, Set<string>>();
  for (const { def, size } of left) out.set(def, (out.get(def) ?? new Set()).add(size));
  return out;
};

const n = (k: number, one: string): string => `${k} ${one}${k === 1 ? '' : 's'}`;
/** Why a size stays with a variant Prism3 can't remove with it. DRAFT. */
export const notOurs = (name: string): string => `“${name}” isn’t one Prism3 built, or its name can’t be read`;
/** DRAFT wording, pre-approved on #5556. */
export const SIZES_COPY = {
  due: (k: number | string): string => `${k} to be removed by the Sizes setting`,
  kept: (k: number | string): string => `${k} turned off and kept`,
  done: (k: number): string => `${k} removed by the Sizes setting`,
  left: (k: number): string => `${k} turned off and left in the file`,
  otherFiles: 'Prism3 can’t see other files. Where one uses a removed size from this library, its instances keep their look and stop updating.',
  how: 'To remove them, choose Remove sizes turned off in Updates.',
  stopped: 'They stayed because the update was stopped first. To remove them, choose Remove sizes turned off in Updates again.',
  refused: (set: string, x: SizeRefused): string => x.removed ? `${set} ${x.size}: ${x.removed} of ${n(x.removed + x.left, 'variant')} removed, and Figma refused the other ${x.left} (${x.why}).` : `${set} ${x.size}: Figma refused the removal, so all ${n(x.left, 'variant')} stayed (${x.why}).`,
  nested: (set: string, size: string, by: readonly string[]): string => `${set} ${size} stays where ${by.join(', ')} ${by.length === 1 ? 'nests' : 'nest'} it.`,
} as const;
/** Each size kept, on a line: "tag large kept (15 variants): 5 instances use it (Filters on Cards); edited by hand (1 variant)." */
export const keptSizeLines = (set: string, off: readonly SizeOff[]): string[] => [...bySize(off.filter((s) => s.kept))].map(([size, l]) => {
  const at = [...new Set(l.flatMap((s) => s.places ?? []))], used = l.reduce((a, s) => a + (s.uses ?? 0), 0);
  const why = new Map<string, number>();
  for (const s of l) if (s.why) why.set(s.why, (why.get(s.why) ?? 0) + 1);
  const said = [used ? `${n(used, 'instance')} ${used === 1 ? 'uses' : 'use'} it (${at.slice(0, 8).join(', ')}${at.length > 8 ? `, and ${at.length - 8} more` : ''})` : '', ...[...why].map(([w, k]) => `${w} (${n(k, 'variant')})`)].filter(Boolean);
  return `${set} ${size} kept (${n(l.length, 'variant')}): ${said.join('; ')}.`;
});

/** What the check posts to the panel: per set, the sizes a removal would take, and each size kept, as a line. */
export const sizesOfferOf = (sets: readonly { p: SetPreview; def: string }[]): { sizes?: SizesOffer } => {
  const offer = sets.flatMap(({ p, def }) => { const l = removable(p); return l.length ? [{ def, sizes: [...new Set(l.map((x) => sizeOf(x.member)))], variants: l.length }] : []; });
  const kept = sets.flatMap(({ p }) => sizeLines(p));
  return offer.length + kept.length ? { sizes: { offer, kept } } : {};
};

type Box = { name?: unknown; x?: number; y?: number; width?: number; height?: number };
/** THE SET, CLOSED UP once its sizes are out: the plan's grid keeps the place the build gave it, the variants kept beside
 *  it go under it in rows no wider than it is, and the set is resized round both. The build lays them in one row. */
export const closeUp = (set: { children?: readonly unknown[]; resize?(w: number, h: number): void }, plans: AnatomyPlan[], kept: ReadonlySet<string>): void => {
  const PAD = 24, GAP = 24;
  const cells = new Map(planSetLayout(plans, 'closeUp').cells.map((c) => [coordKey(c.name), c] as const));
  const cols: number[] = [], rows: number[] = [], rest: Box[] = [];
  for (const c of (set.children ?? []) as Box[]) {
    const k = coordKey(String(c.name ?? '')), at = cells.get(k);
    if (at) { cols[at.col] = Math.max(cols[at.col] ?? 0, c.width ?? 0); rows[at.row] = Math.max(rows[at.row] ?? 0, c.height ?? 0); }
    else if (k !== null && kept.has(k)) rest.push(c);
  }
  const end = (l: readonly number[]): number => l.reduce((a, b) => a + (b || 0) + GAP, PAD);
  const w = Math.max(end(labelColumns(cols, readLabelColumn(set as never)).width) - GAP + PAD, ...rest.map((c) => (c.width ?? 0) + 2 * PAD));
  let x = PAD, y = end(rows), tall = 0;
  for (const c of rest) {
    if (x > PAD && x + (c.width ?? 0) > w - PAD) { x = PAD; y += tall + GAP; tall = 0; }
    c.x = x; c.y = y;
    x += (c.width ?? 0) + GAP;
    tall = Math.max(tall, c.height ?? 0);
  }
  set.resize?.(w, rest.length ? y + tall + PAD : y - GAP + PAD);
};
