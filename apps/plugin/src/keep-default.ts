/**
 * PLACED INSTANCES KEEP A SWITCH WHOSE DEFAULT MOVED (#5577).
 *
 * Figma shows an instance's own value for a property, and the set's default where it has none. So moving a switch's
 * default moves every placed instance nobody touched: with Search field's `label` off by default, each placed field would
 * lose its visible label on the next update. Where the ledger has a `keep` entry for the property, the update reads the
 * instances showing the kept value BEFORE the default is edited, and writes that value onto each one AFTER, when it
 * differs from the new default and so is an override whatever the host does with a value equal to it.
 *
 * It reaches the instances in this file only. A file using the published library takes the new default when it accepts
 * the library's update, and no plugin run here can write to it.
 *
 * NO PAUSE FROM THE DEFAULT'S EDIT TO THE LAST WRITE (#5846 review). `keepShown` is synchronous and takes no yield: once the
 * default has moved, the next run can't tell which instances showed the old value, so a run stopped or closed between two
 * writes would lose the rest for good. The pauses are all in `showing`, before anything is changed. So a stop finds
 * either the old default with nothing written, or the new one with every value kept.
 *
 * An instance inside another instance follows its own main component's copy, which is written first; it is written
 * itself only if it still reads the new default after that, so no needless override is left on a sublayer.
 */
import { failureDetail } from './host-detail';

export type KeepNode = {
  name?: unknown; type?: unknown; parent?: unknown; removed?: unknown;
  componentProperties?: Record<string, { value?: unknown }>;
  getInstancesAsync?(): Promise<readonly KeepNode[]>;
  setProperties?(p: Record<string, boolean>): void;
};
export type KeptDefault = { property: string; value: boolean; instances: number };

const valueOf = (i: KeepNode, key: string): unknown => { try { return i.componentProperties?.[key]?.value; } catch { return undefined; } };
const inInstance = (i: KeepNode): boolean => {
  let p = i.parent as KeepNode | null | undefined;
  while (p) { if (p.type === 'INSTANCE') return true; p = p.parent as KeepNode | null | undefined; }
  return false;
};

/** The instances of `members` in this file that show `value` for the property `key`, read before its default moves. */
export const showing = async (members: readonly KeepNode[], key: string, value: boolean, breathe?: () => Promise<void>): Promise<KeepNode[]> => {
  const out = new Set<KeepNode>();
  let k = 0;
  for (const m of members) {
    if (breathe && ++k % 24 === 0) await breathe();
    for (const i of (await m.getInstancesAsync?.()) ?? []) if (valueOf(i, key) === value) out.add(i);
  }
  // One somebody switched during a pause keeps what they chose. One that can't be read is `keepShown`'s to name.
  return [...out].filter((i) => { const v = valueOf(i, key); return v === undefined || v === value; });
};

/**
 * Write `value` back onto each, right after the default moved, in the same turn: never `async`, never a yield. A write the
 * host refuses or drops is a miss, by name.
 *
 * A field can be deleted during one of `showing`'s pauses, and reading a removed node throws. So one the host reports as
 * `removed` is skipped, and a read that throws anyway is that field's own miss: either way the rest are still written.
 */
export const keepShown = (set: string, property: string, key: string, value: boolean, list: readonly KeepNode[]): { kept: KeptDefault; misses: string[] } => {
  const misses: string[] = [];
  const miss = (who: string, why: string): void => { misses.push(`${set} instance${who}: ${property} could not be kept ${value ? 'on' : 'off'}${why ? ` (${why})` : ''}`); };
  const live: { i: KeepNode; nested: boolean }[] = [];
  for (const i of list) {
    try { if (i.removed !== true) live.push({ i, nested: inInstance(i) }); } catch (e) { miss('', failureDetail(e)); }
  }
  let instances = 0;
  for (const pass of [false, true]) {
    for (const { i, nested } of live) {
      if (nested !== pass) continue;
      let why = '';
      try { if (!nested || valueOf(i, key) !== value) i.setProperties?.({ [key]: value }); } catch (e) { why = failureDetail(e); }
      if (valueOf(i, key) === value) instances++;
      else {
        let who = '';
        try { who = ` "${String(i.name ?? '')}"`; } catch { /* the miss stands without the name */ }
        miss(who, why);
      }
    }
  }
  return { kept: { property, value, instances }, misses };
};

/** What the update kept, as a line of the run's result. DRAFT wording for the owner (#5577). */
export const keptDefaultLine = (set: string, k: KeptDefault): string =>
  `${set}: ${k.instances} placed ${k.instances === 1 ? 'instance keeps' : 'instances keep'} "${k.property}" ${k.value ? 'on' : 'off'}. New ones start with it ${k.value ? 'off' : 'on'}.`;
