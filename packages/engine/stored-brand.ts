/**
 * Prism3 engine — A STORED BRAND IN AN OLDER SHAPE, REPAIRED (#5985).
 *
 * A brand saved in a Figma file or a browser outlives the build that wrote it, and later builds refuse some of what an
 * earlier one accepted or wrote. This is the one place those shapes are repaired. The panel and the web read it through
 * Studio (`legacy-input.ts`, which words each repair for the designer), and the plugin's main thread through
 * `persist-figma.ts`'s `restoreInput`. They were two lists, and four shapes only the panel repaired left a file that
 * opened cleanly and then failed in Clean up, the style guide, overrides and component builds. A shape added here
 * reaches every reader.
 *
 * STORED BRANDS ONLY, at load, after `deserializeBrandInput` has settled the version stamp. New input never passes
 * through here, so a design.md or an edit in the panel is still refused (but for the radio dot below).
 *
 * WHAT IT REPAIRS, and only that, in this order:
 *   - Q-HC2 (owner decision A, 2026-12-22): a custom mode holding the name of an added brand's generated high contrast
 *     (#5779) takes the next free name, and its settings go with it (`mode-clash.ts`). First, so every later repair names
 *     the mode as it now is.
 *   - #6677 (owner decision Q-RD1 A, 2026-12-26): a radio dot of 80, no longer a choice, becomes 70 (`currentRadioDot`).
 *     Before the anchors, because the build refuses it ahead of them. A design.md is read the same way (`design-md.ts`).
 *   - #4165 (owner decision, 2026-12-27): a color picked for a resting link was saved under `….link.default`, which is
 *     `….link.rest` now. Left alone it would draw nothing, and the next update would change the link color.
 *   - #5729 (owner decision A, 2026-12-22): an icon name #5131 removed takes its successor (`icon-map.ts`). Before the
 *     anchors, because the build refuses an old icon name ahead of them.
 *   - #1756 (Q-MH13 A): `motionPersonality.brandOnly`, a brand's own stored motion numbers, is dropped. Nothing read
 *     them, so no motion changes. Before anything that builds the brand, which refuses the group.
 *   - #1756 (Q-MH2 A, Q-MH3 A): an exit track saved on `preset.draw` or `preset.expand` takes that preset's `.exit`, its
 *     closing half now. The engine refuses an exit on an arriving preset's opening, and Studio offered these picks before.
 *     `draw`'s closing is shorter, so the load says so; `expand`'s is timed the same. A design.md is read the same way.
 *   - #7066: a motion track's typed distance, refused since #6777, becomes the nearest space step.
 *   - #6777: a motion start size outside the list takes the nearest one in it.
 *   - #4206 (owner decision A, 2026-11-19): `typography.links: []` (refused since #3707) is dropped, so the default applies.
 *   - #5068: a `typography.links` without bare `body` and `caption` (refused since #4040) gets both back, first, with every
 *     other entry kept in its stored order. A sized one (`body.lg`) goes, since the bare one covers its size.
 *   - #4538 (owner decision 2026-12-22): a minimum viewport of 0 or below is raised (`min-viewport.ts`).
 *   - #4206: a `modeAnchors` column the brand has no interactive column for (ignored before #3873) is dropped.
 *   - #4206: an anchor step off its ramp (read as 500 before #3873) moves to the nearest step, the one the build's refusal names.
 *   - #6028: an outline wash text can't be read on moves to the step the build's refusal names, so a pressed wash of 40
 *     becomes 30 (owner decision A on #6113, 2026-12-23).
 *   - Q6102.1 (owner decision A, 2026-12-24): a name that gives two tokens one CSS name takes the next free one, and
 *     everything that used it follows (`name-clash.ts`). Last, because only a brand the build takes otherwise is asked.
 * Anything else the build refuses is left exactly as stored, so it is still refused, in the build's own words.
 *
 * PURE: the argument is never changed, and it comes back as itself when nothing is repaired and no setting is blank. Read defensively, because
 * a stored brand is public shared data. The copy is through JSON, which a stored brand is: the plugin's sandbox is not
 * guaranteed `structuredClone`.
 */
import { brandTheme, type BrandInput } from './theme';
import { withoutBlanks } from './brand-shape';
import { repairSavedExits, repairStartScales, repairTypedDistances } from './motion-patterns';
import { migrateIconNames, type IconNameMigration } from './icon-map';
import { raiseMinViewport } from './min-viewport';
import { resolveAllModes } from './modes';
import { renameClashingModes, type ModeRename } from './mode-clash';
import { renameClashingNames, type NameRename } from './name-clash';
import { currentRadioDot } from './scale';
import { TYPE_LINK_REQUIRED } from './theme-type';

/** One repair, as data: Studio words it (`legacy-input.ts`), the main thread needs only the brand. */
export type StoredRepair =
  | ({ readonly kind: 'mode' } & ModeRename)
  | { readonly kind: 'icons'; readonly renamed: IconNameMigration['renamed']; readonly dropped: IconNameMigration['dropped'] }
  | { readonly kind: 'radio-dot'; readonly from: unknown; readonly to: number }
  | { readonly kind: 'start-scale'; readonly typed: number; readonly scale: number }
  | { readonly kind: 'brand-only'; readonly names: readonly string[] }
  | { readonly kind: 'distance'; readonly typed: number; readonly step: string; readonly px: number }
  | { readonly kind: 'link-rest' }
  | { readonly kind: 'expand-exit' }
  | { readonly kind: 'draw-exit' }
  | { readonly kind: 'links-empty' }
  | { readonly kind: 'links-required' }
  | { readonly kind: 'min-viewport'; readonly from: number; readonly to: number }
  | { readonly kind: 'anchor-column'; readonly mode: string; readonly column: string }
  /** `mode` with `column`: a `modeAnchors` entry. `column` alone: an interactive palette's own anchor, or the built-in
   *  `primary` or `destructive` when `builtIn`. */
  | { readonly kind: 'anchor-step'; readonly mode?: string; readonly column: string; readonly builtIn?: true; readonly from: unknown; readonly to: number }
  | ({ readonly kind: 'name' } & NameRename)
  | { readonly kind: 'wash'; readonly state: 'hover' | 'pressed'; readonly from: unknown; readonly to: number };

/** A resting link color, as an override named it before #4165. */
const OLD_LINK_REST = /^((?:inverse\.)?(?:text|icon)\.link)\.default$/;

type Loose = Record<string, unknown>;
const isObj = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v);

/** The interactive columns the engine builds for `b`, by name: the built-in two, then `interactivePalettes` (an entry
 *  is named after its palette unless it names itself), or else the legacy `accentPalette`'s one column, `accent`. */
const columnsOf = (b: Loose): Set<string> => {
  const own = Array.isArray(b.interactivePalettes)
    ? b.interactivePalettes.filter(isObj).map((e) => String(e.name ?? e.palette))
    : b.accentPalette !== undefined ? ['accent'] : [];
  return new Set(['primary', 'destructive', ...own]);
};

/** An off-ramp anchor, as the engine refuses it (`theme-brand.ts`, #3873): where it is, and the nearest step it names. */
const OFF_RAMP = /^(modeAnchors\.([^.\s:]+)\.([^.\s:]+)|actionAnchorStep|destructiveAnchorStep|interactivePalettes\[(\d+)\]\.anchorStep): .* is not on the \S+ ramp; the nearest step is (\d+)\./;

/** A wash text can't be read on, as the build refuses it (`refuseUnreadableWash`, `modes.ts`): the state, the step to use,
 *  and the hover that has to come down with a pressed step. */
const UNREADABLE_WASH = /^outlineWash\.(pressed|hover): .* Use (?:a hover of )?(\d+) or less(?:, with a hover of (\d+) or less)?\.$/;
/** Whether `w` puts pressed past the neutral wash's default of 20, which is all that refusal reads. Resolving every mode
 *  is slow and the main thread reads the brand often, so no other brand is asked. */
const mayBeUnreadable = (b: Loose, w: unknown): w is Loose => isObj(w) && b.outlineInteraction !== 'solid-tint'
  && ((typeof w.pressed === 'number' && w.pressed > 20) || (w.pressed === undefined && typeof w.hover === 'number' && w.hover >= 20));

/** Whether `b` sets any anchor `OFF_RAMP` can name. The main thread reads the brand often, so one with none is not built
 *  just to be asked. */
const hasAnchor = (b: Loose): boolean => b.actionAnchorStep !== undefined || b.destructiveAnchorStep !== undefined || isObj(b.modeAnchors)
  || (Array.isArray(b.interactivePalettes) && b.interactivePalettes.some((e) => isObj(e) && e.anchorStep !== undefined));

/** The stored brand `raw` in the shape the engine takes now, and each repair made, in order (none for a current brand). */
export const repairStoredBrand = (raw: unknown): { input: unknown; repairs: StoredRepair[] } => {
  if (!isObj(raw)) return { input: raw, repairs: [] };
  // A blank setting is one not set, for the engine and for every reader of the brand, so it is dropped, and is no repair.
  // A value of the wrong type can stop a step below. The brand is then left exactly as stored, so the build refuses it by name.
  try { return repair(withoutBlanks(raw)); } catch { return { input: raw, repairs: [] }; }
};

const repair = (raw: Loose): { input: unknown; repairs: StoredRepair[] } => {
  const free = renameClashingModes(raw as unknown as BrandInput);
  const b = JSON.parse(JSON.stringify(free.input)) as Loose;
  const repairs: StoredRepair[] = free.renamed.map((r) => ({ kind: 'mode', ...r }));

  const dot = currentRadioDot(b.radioDot);
  if (dot !== null) { repairs.push({ kind: 'radio-dot', from: b.radioDot, to: dot }); b.radioDot = dot; }

  let moved = false;
  const restNamed = (own: unknown): boolean => {
    let any = false;
    for (const k of Object.keys(isObj(own) ? own : {})) {
      const now = k.replace(OLD_LINK_REST, '$1.rest'), of = own as Loose;
      if (now === k) continue;
      of[now] ??= of[k];
      delete of[k];
      any = true;
    }
    return any;
  };
  for (const own of Object.values(isObj(b.overrides) ? b.overrides : {})) moved = restNamed(own) || moved;
  if (moved) repairs.push({ kind: 'link-rest' });
  // And in the record of an added brand's last import (#6876), or adding it again reads the move as somebody's. No repair to tell of.
  let record = false;
  for (const c of Array.isArray(b.customModes) ? b.customModes : []) if (isObj(c) && isObj(c.imported)) record = restNamed(c.imported.overrides) || record;

  const { icons, renamed, dropped } = migrateIconNames(b.icons as BrandInput['icons']);
  if (renamed.length) {
    if (icons) b.icons = icons; else delete b.icons;
    repairs.push({ kind: 'icons', renamed, dropped });
  }

  const mp = b.motionPersonality;
  if (isObj(mp) && 'brandOnly' in mp) {
    repairs.push({ kind: 'brand-only', names: isObj(mp.brandOnly) ? Object.keys(mp.brandOnly) : [] });
    delete mp.brandOnly;
    if (!Object.keys(mp).length) delete b.motionPersonality;
  }

  repairs.push(...repairSavedExits(b.motionPersonality));
  repairs.push(...repairTypedDistances(b.motionPersonality));

  repairs.push(...repairStartScales(b.motionPersonality));

  const t = b.typography;
  if (isObj(t) && Array.isArray(t.links) && t.links.length === 0) {
    delete t.links;
    repairs.push({ kind: 'links-empty' });
  }
  if (isObj(t) && Array.isArray(t.links)) {
    const req: readonly string[] = TYPE_LINK_REQUIRED;
    const sizedReq = (e: unknown): boolean => typeof e === 'string' && req.some((g) => e.startsWith(`${g}.`));
    const ok = req.every((g) => (t.links as unknown[]).includes(g)) && !t.links.some(sizedReq);
    if (!ok) {
      t.links = [...req, ...t.links.filter((e) => !req.includes(e as string) && !sizedReq(e))];
      repairs.push({ kind: 'links-required' });
    }
  }

  const vp = raiseMinViewport(b);
  if (vp) repairs.push({ kind: 'min-viewport', ...vp });

  if (isObj(b.modeAnchors)) {
    const cols = columnsOf(b);
    for (const [mode, anchors] of Object.entries(b.modeAnchors)) {
      if (!isObj(anchors)) continue;
      for (const column of Object.keys(anchors)) {
        if (cols.has(column)) continue;
        delete anchors[column];
        repairs.push({ kind: 'anchor-column', mode, column });
      }
      if (!Object.keys(anchors).length) delete b.modeAnchors[mode];
    }
    if (!Object.keys(b.modeAnchors).length) delete b.modeAnchors;
  }

  // Each refusal names one anchor, so this asks the engine again after each move; a brand has a handful of anchors.
  for (let i = 0; i < 32 && hasAnchor(b); i++) {
    let m: RegExpExecArray | null = null;
    try { brandTheme(b as unknown as BrandInput); break; } catch (e) { m = OFF_RAMP.exec((e as Error).message); }
    if (!m) break;
    const [, where, mode, col, idx, near] = m;
    const to = Number(near);
    const own = idx === undefined ? undefined : (b.interactivePalettes as Loose[])[Number(idx)];
    const [holder, key, column] = mode !== undefined ? [(b.modeAnchors as Loose)[mode] as Loose, col!, col!]
      : own ? [own, 'anchorStep', String(own.name ?? own.palette)]
      : [b, where!, where === 'actionAnchorStep' ? 'primary' : 'destructive'];
    const from = holder[key];
    if (from === to) break;   // the engine named the step it already holds: nothing more to move
    holder[key] = to;
    repairs.push({ kind: 'anchor-step', column, from, to, ...(mode !== undefined ? { mode } : own ? {} : { builtIn: true as const }) });
  }

  const w = b.outlineWash;
  if (mayBeUnreadable(b, w)) {
    let m: RegExpExecArray | null = null;
    try { resolveAllModes(brandTheme(b as unknown as BrandInput)); } catch (e) { m = UNREADABLE_WASH.exec((e as Error).message); }
    const move = (state: 'hover' | 'pressed', to: number): void => { repairs.push({ kind: 'wash', state, from: w[state], to }); w[state] = to; };
    if (m) { move(m[1] as 'hover' | 'pressed', Number(m[2])); if (m[3] !== undefined) move('hover', Number(m[3])); }
  }

  repairs.push(...renameClashingNames(b).map((r) => ({ kind: 'name' as const, ...r })));

  return { input: repairs.length || record ? b : raw, repairs };
};
