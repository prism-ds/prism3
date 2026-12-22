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
 *
 * WHAT COUNTS AS A USE: an instance on any page, a layer of another instance, or a component property that starts on the
 * variant or lists it. What does not: an instance inside a variant this run removes too (a row's control, both off), and
 * one in a usage or spec panel, which Prism3 draws. The check also passes over one inside a variant the update rewrites,
 * whose nests are all kept sizes afterwards.
 *
 * THE CHECK SAYS, THE REMOVAL DECIDES. The removal runs after every set is written, so what the update re-points is clear,
 * and in the reverse of the update's order, so a parent goes before what it nests. Each size is counted again, all
 * its variants at once, and nothing is awaited between that count and the first `remove()`. A stopped run removes nothing.
 *
 * WHAT IT CANNOT SEE: files that use the published library. No plugin call lists their instances, so the row says so.
 *
 * Not executor code: `write-components.ts` does not import it, so it moves no `EXECUTOR_REVISION`.
 */
import { coordKey, coordPairs } from '@prism3/engine';
import { figmaAnatomyMembers, planComponentName, planSetLayout, type AnatomyPlan, type ComponentDef, type SizePlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './build-deps';
import { isLivePanel, type PNode } from './doc-panel';
import { RETIRE_COPY, above, holdersIn, instancesOf, type Live, type Root } from './icon-retire';
import { labelColumns, readLabelColumn } from './label-columns';
import { baselineDiff, baselineOf, readBaseline, snapshotMember } from './member-baseline';
import { pacer } from './pace';
import { isLiveSpecPanel } from './spec-tag';
import { removable, sizeLines, type SetPreview } from './update-plan';
import type { SizesOffer } from './messages';

/** What the Sizes setting leaves out of one def: the coordinates (`coordKey`), and the sizes kept for the components that nest them. */
export type SizesLeftOut = { off: ReadonlySet<string>; keptFor?: Record<string, string[]> };
/** `plans` are the brand's own; `null` when the setting takes nothing from this def. */
export const sizesLeftOut = async (def: ComponentDef, plan: SizePlan | null, plans: readonly AnatomyPlan[], tick?: () => Promise<void>): Promise<SizesLeftOut | null> => {
  const all = (def.variants as Record<string, readonly unknown[] | undefined>).size;
  if (!plan || !all || (plan.kept[def.id]?.length === all.length && !plan.nestedOnly[def.id])) return null;
  const off = new Set<string>();
  for (const p of figmaAnatomyMembers(def, { swapTarget: SWAP_TARGET })) { off.add(coordKey(planComponentName(p))!); await tick?.(); }
  for (const p of plans) off.delete(coordKey(planComponentName(p))!);
  return off.size ? { off, ...(plan.keptFor[def.id] ? { keptFor: plan.keptFor[def.id] } : {}) } : null;
};

/** One turned-off variant in the file. `why`: a reason to keep its size whatever uses it. `uses` and `places`: what uses it,
 *  and where, each place once. `kept`: its size stays, because of it or of another variant of the size. */
export type SizeOff = { member: string; id: string; why?: string; uses?: number; places?: string[]; kept?: true };
export const sizeOf = (member: string): string => coordPairs(coordKey(member) ?? '').find(([a]) => a === 'size')?.[1] ?? '';
export const bySize = (off: readonly SizeOff[]): Map<string, SizeOff[]> => {
  const out = new Map<string, SizeOff[]>();
  for (const s of off) { const k = sizeOf(s.member); out.set(k, [...(out.get(k) ?? []), s]); }
  return out;
};

const PLACES = 20;
const placeOf = (x: Live): string => {
  const up = [x, ...above(x)];
  const at = up.findIndex((p) => p.type === 'PAGE');
  return at > 0 ? `${up[at - 1].name} on ${up[at].name}` : up[up.length - 1].name;
};
/** The components whose properties start on a variant (by id) or list it (by key), read once. */
export type Named = ReadonlyMap<string, string>;
export const namedIn = (root: Root): Named => {
  const out = new Map<string, string>();
  for (const h of holdersIn(root)) {
    try {
      for (const d of Object.values(h.componentPropertyDefinitions ?? {})) for (const k of [d.defaultValue, ...(d.preferredValues ?? []).map((v) => v.key)]) if (typeof k === 'string') out.set(k, h.name);
    } catch { /* a set whose properties can't be read names nothing this can act on */ }
  }
  return out;
};
/** What uses `c` now, written onto `s`. */
const readUses = async (s: SizeOff, c: Live, named: Named, gone: (id: string) => boolean): Promise<void> => {
  const l = await instancesOf(c);
  const by = named.get(c.id) ?? named.get(c.key ?? '');
  const uses = l?.filter((x) => !above(x).some((p) => gone(p.id) || isLivePanel(p as unknown as PNode) || isLiveSpecPanel(p)));
  delete s.uses; delete s.places;
  if (!uses) s.why = RETIRE_COPY.uncounted;
  else if (uses.length) { s.uses = uses.length; s.places = [...new Set(uses.map(placeOf))].slice(0, PLACES); }
  else if (by) s.why = RETIRE_COPY.named([by]);
};
/** One size read whole, all its variants asked at once: true when nothing keeps any of them. Else each reads `kept`. */
export const readSize = async (l: readonly SizeOff[], nodes: ReadonlyMap<string, unknown>, named: Named, gone: (id: string) => boolean = () => false): Promise<boolean> => {
  await Promise.all(l.map((s) => (s.why ? undefined : readUses(s, nodes.get(s.id) as Live, named, gone))));
  const free = l.every((s) => !s.why && !s.uses);
  for (const s of l) if (free) delete s.kept; else s.kept = true;
  return free;
};
/** THE CHECK'S READ over every set with a size off, parents first. `rewrites`: the variants this update writes from the plan. */
export const readSizes = async (sets: readonly { off: SizeOff[]; nodes: ReadonlyMap<string, unknown> }[], root: Root, rewrites: ReadonlySet<string>, breathe?: () => Promise<void>): Promise<void> => {
  if (!sets.length) return;
  const named = namedIn(root), gone = new Set(rewrites), tick = breathe && pacer(breathe);
  for (const { off, nodes } of sets) for (const l of bySize(off).values()) {
    if (await readSize(l, nodes, named, (id) => gone.has(id))) for (const s of l) gone.add(s.id);
    await tick?.();
  }
};

/** A RETIRED SIZE NOTHING USES ANY MORE: whether `set`, current by the ledger, holds one a removal could take now, so Update
 *  file lists it again after its instances were swapped away. One edited by hand or with no record stays, so it never does. */
export const holdsFreed = async (set: Live, plan: SizePlan, def: string, record: string, root: Root): Promise<boolean> => {
  let listed: Set<string>;
  try { listed = new Set((JSON.parse(record) as string[]).map((x) => coordKey(x) ?? '')); } catch { return false; }
  const nodes = new Map((set.children ?? []).map((c) => [c.id, c] as const));
  const off = [...nodes.values()].flatMap((c) => {
    const size = sizeOf(c.name);
    return !listed.has(coordKey(c.name) ?? '') || (plan.kept[def]?.includes(size) && !plan.nestedOnly[def]?.[size]) ? [] : [{ member: c.name, id: c.id }];
  });
  const named = off.length ? namedIn(root) : new Map<string, string>();
  for (const l of bySize(off).values()) {
    if (!await readSize(l, nodes, named)) continue;
    const edited = await Promise.all(l.map(async (x) => {
      const c = nodes.get(x.id)!, rec = readBaseline(c), d = rec && baselineDiff(rec, baselineOf(await snapshotMember(c)));
      return !d || d.changed.length + d.added.length + d.removed.length > 0;
    }));
    if (!edited.includes(true)) return true;
  }
  return false;
};

const n = (k: number, one: string): string => `${k} ${one}${k === 1 ? '' : 's'}`;
/** DRAFT wording, pre-approved on #5556. */
export const SIZES_COPY = {
  due: (k: number): string => `${k} to be removed by the Sizes setting`,
  kept: (k: number): string => `${k} turned off by the Sizes setting and still used`,
  done: (k: number): string => `${k} removed by the Sizes setting`,
  left: (k: number): string => `${k} turned off by the Sizes setting and left in the file`,
  otherFiles: 'Prism3 can’t see other files. Where one uses a removed size from this library, its instances keep their look and stop updating.',
  how: 'To remove them, open Updates in the panel and choose Remove sizes turned off.',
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
