/**
 * THE OPT-IN ICON DELETE IN UPDATE FILE (#4100, owner decisions #3076 Q4 A and #5052 Q6 A).
 *
 * A Prism3 icon the brand's file no longer needs, one the brand's icon map replaced or one of the six #5123 retired, is
 * kept by an update and marked deprecated (Q2). This is the one path that removes it, and only when the person ticks it
 * in the Queue. It follows #1521's rule: nothing is deleted that was not listed first, and the delete reads the file
 * again rather than trusting the list.
 *
 * ── WHAT IS NEVER REMOVED ────────────────────────────────────────────────────────────────────────────────
 *
 *   no Prism3 stamp        never listed, whatever its name: a designer's own `icon/plus` is not ours to name.
 *   a name the plan has    never listed: the icon is current.
 *   a copy                 its as-built record names another node (Figma's Duplicate copies stamp and record).
 *   no as-built record     a hand edit could not be told from what Prism3 drew.
 *   edited by hand         its drawing differs from its record, or its description from the one Prism3 wrote.
 *   published              or Figma would not say: files using the library hold instances this one cannot see.
 *   in use                 one instance anywhere in the file keeps it, and it is listed with where.
 *   not counted            a count that failed is not a count of zero.
 *
 * ── TWO READS, AND THE SECOND DECIDES ────────────────────────────────────────────────────────────────────
 *
 * The check runs before the update re-points the generated components, so an icon they still draw has instances then. It
 * offers an icon whose only instances sit in a Prism3 component or inside another instance, which the update may clear,
 * and keeps one a designer placed. The apply (`retireIcons`) runs after every set is written and reads each chosen icon
 * again, in full. THE COUNT IS THE LAST THING AWAITED: `remove()` follows it in the same turn, so no instance can arrive
 * between the count and the delete.
 *
 * Not executor code: `write-components.ts` does not import it, so it moves no `EXECUTOR_REVISION`.
 */
import { COMPONENT_RENAMES } from '@prism3/engine';
import { brandIconNames, effectiveIcons, type BrandIcons } from '@prism3/engine/components';
import { byWhy } from '../../studio/src/state/update-scope';
import { failureDetail } from './apply-summary';
import { STAMP_SHAPE, UPDATING_KEY, baselineDiff, baselineOf, readBaseline, snapshotMember, upgradeRecord } from './member-baseline';
import { NS } from './persist-figma';
import { ownDescription } from './update-plan';
import { STAMP_KEY, descriptionIsOurs } from './write-components';

const PREFIX = 'icon/';
const ICON_LEDGER = COMPONENT_RENAMES.filter((r) => r.def === 'icon');
/** The icon names Prism3 retired with no successor (#5123), from the rename ledger. The test holds the list to the six
 *  the owner named, so a later retirement is a decision, never a side effect. */
export const RETIRED_ICONS: readonly string[] = ICON_LEDGER.flatMap((r) => (r.kind === 'drop' && r.value !== undefined ? [r.value] : []));
export const isIconName = (name: string): boolean => name.startsWith(PREFIX);
const RENAMED = new Map(ICON_LEDGER.flatMap((r) => (r.kind === 'value' ? [[r.from, r.to] as const] : [])));

/** The names this brand's file may retire: the retired six and the names its map replaces, less any the brand still builds. */
export const retireNames = (icons: BrandIcons | undefined): Set<string> => {
  const now = effectiveIcons(icons, () => {});
  const built = new Set(brandIconNames(now));
  return new Set([...RETIRED_ICONS, ...Object.keys(now?.map ?? {})].filter((n) => !built.has(n)));
};

type Live = {
  id: string; name: string; type?: string; description?: string; parent?: Live | null;
  getSharedPluginData?(ns: string, k: string): string;
  getPublishStatusAsync?(): Promise<unknown>;
  getInstancesAsync?(): Promise<unknown>;
  remove(): void;
};
type Root = { findAllWithCriteria(c: { types: string[] }): readonly unknown[] };

const stamped = (n: Live): boolean => { try { return STAMP_SHAPE.test(n.getSharedPluginData?.(NS, STAMP_KEY) ?? ''); } catch { return false; } };
/** Whether `n` is a Prism3 icon under one of `names`. A name from before a rename counts as the name it has now. */
export const isRetired = (n: unknown, name: string, names: ReadonlySet<string>): boolean => {
  if (!name.startsWith(PREFIX)) return false;
  const v = name.slice(PREFIX.length);
  try { return names.has(RENAMED.get(v) ?? v) && (n as Live).parent?.type !== 'COMPONENT_SET' && stamped(n as Live); } catch { return false; }
};

export type IconKept = { name: string; why: string };
/** What the check offers: the icons a ticked delete would act on, and the ones it would leave, each with why. */
export type IconOffer = { offer: { id: string; name: string }[]; kept: IconKept[] };
/** What the apply did. `failed`: the host refused these removals. `skipped`: the update stopped, so none was tried. */
export type IconsRetired = { removed: string[]; kept: IconKept[]; failed: IconKept[]; skipped?: true };

const n = (k: number, one: string): string => `${k} ${one}${k === 1 ? '' : 's'}`;
/** DRAFT wording for the owner (#4100). */
export const RETIRE_COPY = {
  copy: 'a copy of another icon',
  record: 'Prism3 has no record of how it was built',
  edited: 'edited by hand',
  published: 'published, so other files may use it',
  unknown: 'Figma didn’t say whether it is published',
  uncounted: 'its instances couldn’t be counted',
  changed: 'it changed since the check',
  used: (k: number, where: readonly string[]): string => `${n(k, 'instance')} still ${k === 1 ? 'uses' : 'use'} it (${where.slice(0, 2).join(', ')}${where.length > 2 ? `, and ${where.length - 2} more` : ''})`,
  keptLine: (x: { names: readonly string[]; why: string }): string => `Kept ${x.names.join(', ')}: ${x.why}.`,
  removed: (names: readonly string[]): string => `Removed ${n(names.length, 'unused icon')}: ${names.join(', ')}.`,
  failed: (x: IconKept): string => `${x.name} could not be removed (${x.why}).`,
  skipped: 'No icons were removed, because the update stopped first.',
  head: (k: number): string => (k ? `removed ${n(k, 'unused icon')}` : 'no icons removed'),
} as const;

/** Why an icon stays whatever uses it, or `null`. Everything but the instance count. */
const keepReason = async (c: Live): Promise<string | null> => {
  const rec = readBaseline(c);
  if (!rec?.id) return RETIRE_COPY.record;
  if (rec.id !== c.id) return RETIRE_COPY.copy;
  const snap = await snapshotMember(c);
  const d = baselineDiff(upgradeRecord(rec, snap).record, baselineOf(snap));
  // A marker says an update stopped inside it, so its differences are not all the designer's: kept either way.
  if (d.changed.length + d.added.length + d.removed.length || c.getSharedPluginData?.(NS, UPDATING_KEY)) return RETIRE_COPY.edited;
  // The description under the deprecation marks, against the one Prism3 recorded.
  if (!descriptionIsOurs({ description: ownDescription(String(c.description ?? '')), getSharedPluginData: (a, b) => c.getSharedPluginData?.(a, b) ?? '' })) return RETIRE_COPY.edited;
  let status: unknown;
  try { status = await c.getPublishStatusAsync?.(); } catch { status = undefined; }
  return status === 'UNPUBLISHED' ? null : status === 'CURRENT' || status === 'CHANGED' ? RETIRE_COPY.published : RETIRE_COPY.unknown;
};

/** Every instance of `c` in the file, or `null` when the host did not answer with a list. */
const instancesOf = async (c: Live): Promise<Live[] | null> => {
  try { const l = await c.getInstancesAsync?.(); return Array.isArray(l) ? (l as Live[]) : null; } catch { return null; }
};
const above = (x: Live): Live[] => { const out: Live[] = []; for (let p = x.parent; p && out.length < 1000; p = p.parent) out.push(p); return out; };
/** The top layer each instance sits in and its page, each once: `Card on Cards`. */
const placesOf = (xs: readonly Live[]): string[] => [...new Set(xs.map((x) => {
  const up = [x, ...above(x)];
  const at = up.findIndex((p) => p.type === 'PAGE');
  return at > 0 ? `${up[at - 1].name} on ${up[at].name}` : up[up.length - 1].name;
}))];
/** An instance the update cannot clear: not inside another instance, and in no component Prism3 built. */
const placedByHand = (x: Live): boolean => !above(x).some((p) => p.type === 'INSTANCE' || (p.type === 'COMPONENT' && stamped(p)));

const iconsIn = (root: Root): Live[] => (root.findAllWithCriteria({ types: ['COMPONENT'] }) as readonly Live[]).filter((c) => c.name.startsWith(PREFIX));

/** THE CHECK: reads only, over the nodes the check's own search found under an icon's name (`isIconName`). `null` when
 *  none is one to retire. */
export const offerIcons = async (icons: readonly unknown[], names: ReadonlySet<string>, breathe?: () => Promise<void>): Promise<IconOffer | null> => {
  const out: IconOffer = { offer: [], kept: [] };
  for (const c of icons as readonly Live[]) {
    if (c.type !== 'COMPONENT' || !isRetired(c, c.name, names)) continue;
    let why = await keepReason(c);
    if (!why) {
      const uses = await instancesOf(c);
      const hand = uses?.filter(placedByHand) ?? [];
      why = !uses ? RETIRE_COPY.uncounted : hand.length ? RETIRE_COPY.used(hand.length, placesOf(hand)) : null;
    }
    if (why) out.kept.push({ name: c.name, why }); else out.offer.push({ id: c.id, name: c.name });
    await breathe?.();
  }
  return out.offer.length + out.kept.length ? out : null;
};

/** THE DELETE, after every set is written: each icon in `ids`, read again in full, removed only if nothing keeps it. */
export const retireIcons = async (root: Root, ids: readonly string[], names: ReadonlySet<string>, breathe?: () => Promise<void>): Promise<IconsRetired> => {
  const out: IconsRetired = { removed: [], kept: [], failed: [] };
  const live = new Map(iconsIn(root).map((c) => [c.id, c] as const));
  for (const id of new Set(ids)) {
    const c = live.get(id);
    const name = c?.name ?? 'An icon';
    if (!c || !isRetired(c, name, names)) { out.kept.push({ name, why: RETIRE_COPY.changed }); continue; }
    const why = await keepReason(c);
    if (why) { out.kept.push({ name, why }); continue; }
    await breathe?.();
    const uses = await instancesOf(c);
    // Nothing is awaited from here to `remove()`.
    if (!uses) out.kept.push({ name, why: RETIRE_COPY.uncounted });
    else if (uses.length) out.kept.push({ name, why: RETIRE_COPY.used(uses.length, placesOf(uses)) });
    else try { c.remove(); out.removed.push(name); } catch (e) { out.failed.push({ name, why: failureDetail(e) }); }
  }
  return out;
};

/** What the run says of it, for the verdict's lines. */
export const retiredLines = (r: IconsRetired): string[] => r.skipped ? [RETIRE_COPY.skipped]
  : [...(r.removed.length ? [RETIRE_COPY.removed(r.removed)] : []), ...byWhy(r.kept).map(RETIRE_COPY.keptLine), ...r.failed.map(RETIRE_COPY.failed)];
