/**
 * A HAND EDIT ITS OWN RECORD HOLDS AS BUILT (#6969). The as-built record tells an edit by a difference, and there is none where the record was
 * written over the edit: Accept as baseline records a variant as it stands, so from then on it reads as Prism3's own. While the plan stays, that
 * is what the choice says. But an update that writes the variant for any reason, even a change on another layer, put Prism3's values back on that
 * edit, and the check had listed nothing.
 *
 * So for a variant an update is about to write, each layer that agrees with its record is asked here whether what it holds is a person's.
 * THREE PROOFS, the first that answers:
 *
 *   1. THE RECORD SAYS SO (`Baseline.accepted`): the paths a person accepted. Written since #6969, and exact.
 *   2. A VARIANT THAT IS UP TO DATE HOLDS THE SAME, against the plan it was built from. An untouched one never differs from its own plan, so there
 *      it is a person's, and the same value on this variant is too. This is Radio control: 56 variants up to date with a 1px ring, 4 to redraw.
 *   3. THE VALUE CAN'T BE PRISM3'S: a plain number or color where the plan binds a variable, and not what that variable comes to. Asked only
 *      where the plan hasn't moved since the variant was built; elsewhere an older plan may have written it. `UNPROVEN_KEY` is no proof: a
 *      variant Capture baseline recorded, or an update wrote with no record, carries it untouched, and a field a later plan binds read as edited. So is another variable or style than the plan names, where the plan hasn't moved: Prism3 only ever writes the one it names.
 *
 * WHAT AN UPDATE LEARNS HERE IT WRITES DOWN, on the up-to-date variants too (`SetPreview.recorded`): the proof is gone once a version changes them all.
 * SO DOES THEME, BEFORE ITS FIRST WRITE (#7042, `unnotedEdits`): the third proof is gone once the variable comes to the value the edit holds.
 *
 * WHAT IT CANNOT SAY: an edit accepted before #6969 on a variant whose plan has moved, where no variant that is up to date holds the same. Nothing in the file tells that from what an older Prism3 drew.
 *
 * ASKED ONCE A RUN (`Judged`, #7012): the third proof compares with what a variable comes to, and Theme, earlier in the same run, may write that
 * variable. The answer the person was shown stands for as long as the layer holds the same value, so Theme's own write neither hides an edit nor makes one.
 *
 * NEVER ASKED OF WHAT PRISM3 OR FIGMA MAY LEAVE UNLIKE THE PLAN BY THEMSELVES (`NOT_A_PERSONS`): a layer missing or of another type, the links
 * and settings Figma can refuse (#5984), what is set inside a nested component, and the measures Figma works out. Accepted since #6969, an edit there is
 * in the first proof all the same.
 *
 * Not executor code: it only reads.
 */
import { diffAnatomy, planComponentName, type AnatomyPlan, type HostNode, type ReadPorts } from '@prism3/engine/components';
import type { DrawVar } from './drawn';
import { BASELINE_KEY, baselineDiff, heldSignature, nodesByPath, ownProps, readBaseline, type Baseline, type SnapNode } from './member-baseline';
import { layerAt } from './by-hand';
import { NS } from './persist-figma';

export const NOT_A_PERSONS: ReadonlySet<string> = new Set([
  'member', 'children', 'type', 'glyphSvg',
  'propertyRef', 'visibleProp', 'slotSettings', 'slotPreferred', 'slotPreferredWhenBuilt', 'slotProp', 'swapTarget', 'nestTarget', 'nestExpose', 'nestOverrides', 'nestTexts', 'nestTextInk', 'nestFill', 'literalTint',
  'primaryAxisSizingMode', 'counterAxisSizingMode', 'layoutAlign', 'layoutGrow', 'instanceSizing', 'textAutoResize', 'aspectRatio', 'aspectLock', 'placementWidth', 'placementHeight',
  'minLines', 'firstLine', 'glyphPx', 'glyphInset', 'absoluteInset', 'absoluteCenter', 'absoluteScale', 'pin', 'cornerInset', 'cornerEdge', 'footPin', 'atNextStart', 'layoutPositioning',
]);

/** One value a layer holds that its plan doesn't. `plain`: a number or color of its own where the plan binds a variable, which comes to another. */
type Odd = { path: string; key: string; field: string; plain: boolean; /** Another variable or style than the one its plan names. */ other?: boolean; /** #7012: the value itself, where it has no variable. */ own?: string };
/** #7012: whether a value without its variable was one a person set, by variant, layer, value and the variable the plan names, as a check found it. */
export type Judged = Map<string, boolean>;
type Ports = ReadPorts & { drawVars?: ReadonlyMap<string, DrawVar>; judged?: Judged };
/** A variant as this reads it: `snap` under the ledger's layer names, `fileSnap` as the file has them, which the record goes by. */
export type Recorded = { id: string; baseline: Baseline; now: Baseline; plan: AnatomyPlan; snap: SnapNode; fileSnap: SnapNode; live?: unknown;
  /** The plan is the one it was built from. */ samePlan: boolean; /** Up to date, so nothing on it is left from an older Prism3. */ settled: boolean };

const isRGB = (v: unknown): v is { r: number; g: number; b: number } => !!v && typeof v === 'object' && ['r', 'g', 'b'].every((k) => typeof (v as Record<string, unknown>)[k] === 'number');
const SIDES = ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'];
const round = (v: unknown): unknown => (typeof v === 'number' ? Math.round(v * 10000) / 10000 : v);

/** What each variable of this name in the file comes to for this variant. */
const comesTo = (name: string, ports: Ports, live: unknown): unknown[] => {
  const out: unknown[] = [];
  for (const v of ports.drawVars?.values() ?? []) if (v.name === name || v.name.endsWith(`/${name}`)) { try { out.push(v.resolveForConsumer(live).value); } catch { /* unread */ } }
  return out;
};

const oddOn = (m: Recorded, ports: Ports, adopted = false): Odd[] => {
  const root = m.plan.root.name, name = planComponentName(m.plan);
  const layers = nodesByPath(m.snap), parts = nodesByPath(m.plan.root as unknown as SnapNode) as unknown as Map<string, AnatomyPlan['root']>;
  const names = [...nodesByPath(m.fileSnap).keys()], inFile = new Map([...layers.keys()].map((p, i) => [p, names[i]] as const));
  const out: Odd[] = [];
  for (const d of diffAnatomy([m.plan], [{ ...m.snap, name } as unknown as HostNode], () => name, ports)) {
    if ((adopted ? NOT_WORK : NOT_A_PERSONS).has(d.field)) continue;
    const at = d.path === root ? '.' : d.path.slice(root.length + 1), n = layers.get(at), part = parts.get(at), path = inFile.get(at);
    if (!n || !part || path === undefined) continue;
    if (d.field === 'characters' && (adopted ? (n.componentPropertyReferences as Record<string, unknown> | null | undefined)?.characters : part.propertyRef?.field === 'characters')) continue;   // the set's one default, never a layer's
    if (adopted && OF_NESTED.has(d.field) && !heldSignature(n) && !ownProps(n).length) continue;   // it shows its component's own values
    if (d.field !== 'bound' && d.field !== 'paints') { out.push({ path, key: `${at}|${d.field}|${d.actual}`, field: d.field, plain: false, other: /^(textStyle|effectStyle)$/.test(d.field) && !/^NO |resolves to no /.test(d.actual) }); continue; }
    const wants = (d.field === 'bound' ? part.bound : part.paints) as Record<string, string | undefined>;
    for (const said of d.actual.split(', ')) {
      const field = said.slice(0, said.indexOf('→')), want = wants[field];
      if (!want) continue;
      const own = !/→(UNBOUND|PAINT NOT BOUND|NO PAINT)$/.test(said) ? undefined
        : d.field === 'bound' ? (field === 'strokeWeight' && typeof n[field] !== 'number' ? SIDES.map((k) => round(n[k])) : round(n[field])) : (n[field] as unknown[] | undefined)?.[0] ?? null;
      if (own === undefined) { out.push({ path, key: `${at}|${said}`, field, plain: false, other: !said.includes('resolves to no ') }); continue; }
      const paint = own as { color?: unknown; opacity?: number; type?: unknown } | null, to = comesTo(want, ports, m.live);
      const same = (v: unknown): boolean => (d.field === 'bound' ? typeof v === 'number' && [own].flat().every((x) => typeof x === 'number' && Math.abs(x - v) < 0.02)
        : isRGB(v) && isRGB(paint?.color) && (['r', 'g', 'b'] as const).every((k) => Math.abs((paint!.color as { r: number; g: number; b: number })[k] - v[k]) < 1.5 / 255));
      const key = `${at}|${said}|${JSON.stringify(own, (_k, x) => round(x))}`;
      // A side that fills or hugs is Figma's measure, which Theme can move by itself: how it is sized stands for it.
      const sizing = /^(width|height)$/.test(field) ? n[field === 'width' ? 'layoutSizingHorizontal' : 'layoutSizingVertical'] : undefined;
      const value = sizing && sizing !== 'FIXED' ? `${at}|${field}|${sizing}` : key, asked = `${m.id}|${value}|${want}`;
      const theirs = ports.judged?.get(asked) ?? !to.some(same);
      if (to.length) ports.judged?.set(asked, theirs);   // with no such variable in the file yet, there was nothing to compare with
      if (!theirs) continue;   // the binding was lost and nothing shows it: no edit
      out.push({ path, key, field, plain: to.length > 0 && own !== null, own: value });
    }
  }
  return out;
};

/**
 * The paths of each variant asked about that hold a person's edit their record has as built. `all`: every variant of the set with a record. What the
 * others hold is read only when one asked about differs from its plan somewhere. `onValue`: told each value without its variable on one asked about, since
 * no record holds a size set by hand: sized again, it would read as the same edit (#7012).
 */
export const recordedEdits = (all: readonly Recorded[], ports: Ports, onValue?: (value: string) => void): ((m: Recorded) => string[]) => {
  const odd = new Map<Recorded, Odd[]>();
  const of = (m: Recorded): Odd[] => { if (!odd.has(m)) odd.set(m, oddOn(m, ports)); return odd.get(m)!; };
  let theirs: Set<string> | undefined;
  /** What the up-to-date variants hold that their own plan doesn't, and another variable or style on any whose plan hasn't moved. An edit their record doesn't hold isn't one of these: it may be since changed. */
  const upToDate = (): Set<string> => (theirs ??= new Set(all.filter((x) => x.samePlan).flatMap((x) => of(x).filter((o) => x.settled || o.other).map((o) => o.key))));
  return (m) => {
    const d = baselineDiff(m.baseline, m.now), differs = new Set(d.changed);
    const held = (p: string): boolean => !differs.has(p);
    const out = new Set((m.baseline.accepted ?? []).filter(held));
    for (const o of of(m)) if (o.own) onValue?.(`${m.id}|${o.own}`);
    for (const o of of(m)) if (held(o.path) && !out.has(o.path) && ((o.plain && m.samePlan) || upToDate().has(o.key))) out.add(o.path);
    return [...out];
  };
};

/**
 * THE WORK ON A VARIANT A PERSON BUILT AND PRISM3 ADOPTED (#7101). Its record was taken as it stood, so nothing differs from it, and the next update put
 * Prism3's values over whatever the person had drawn. All of it is theirs until an update finishes the variant, so each layer that holds something
 * Prism3 would write over is an edit: `fields` says which settings, by layer, and `added` the layers the plan has no place for. Asked by the check and by
 * Adopt itself, which names them. A variant adopted by an earlier version is read the same way, since its stamp says so (`ADOPTED`).
 *
 * NOT COUNTED: what loses nothing (a link or a slot setting it lacks, a layer it lacks, a number or a color that is what the plan's variable comes to), and
 * what Figma gives a new layer by itself (clipped content, a nested component's own values). The drawing of a glyph's shapes can't be read against the plan.
 */
export const adoptedWork = (m: Recorded, ports: Ports): { fields: Map<string, string[]>; added: string[] } => {
  const fields = new Map<string, string[]>(), added: string[] = [];
  const note = (p: string, f: string): void => { const l = fields.get(p) ?? []; if (!l.includes(f)) fields.set(p, [...l, f]); };
  for (const o of oddOn(m, ports, true)) note(o.path, o.field);
  const names = [...nodesByPath(m.fileSnap).keys()], parts = nodesByPath(m.plan.root as unknown as SnapNode) as unknown as Map<string, Part>;
  const gone: string[] = [];
  [...nodesByPath(m.snap)].forEach(([at, n], i) => {
    const part = parts.get(at), path = names[i]!;
    if (gone.some((g) => at.startsWith(`${g}/`))) return;
    // A glyph's own shapes are Figma's, drawn from the plan's outline.
    if (!part) { gone.push(at); if (parts.get(at.slice(0, Math.max(0, at.lastIndexOf('/'))) || '.')?.type !== 'GLYPH') added.push(path); return; }
    for (const f of unplanned(n, part, m.live ? layerAt(m.live, path) as Record<string, unknown> | null : null, at === '.')) note(path, f);
  });
  return { fields, added };
};
const NOT_WORK: ReadonlySet<string> = new Set(['member', 'children', 'propertyRef', 'visibleProp', 'slotSettings', 'slotPreferred', 'slotPreferredWhenBuilt', 'slotProp', 'nestExpose', 'aspectLock']);
const OF_NESTED: ReadonlySet<string> = new Set(['nestOverrides', 'nestTexts', 'nestTextInk', 'nestFill']);
type Part = AnatomyPlan['root'];
/** The settings a layer has where its plan says nothing and an update writes a fixed value (`claimDefaults`), which the comparison with the plan passes over. */
const unplanned = (n: SnapNode, part: Part, live: Record<string, unknown> | null, root: boolean): string[] => {
  if (n.type === 'INSTANCE' || part.type === 'INSTANCE_SWAP' || part.type === 'NESTED_INSTANCE') return [];
  const out: string[] = [], text = n.type === 'TEXT', bound = (part.bound ?? {}) as Record<string, unknown>, px = (part.paddingPx ?? {}) as Record<string, unknown>;
  const say = (f: string, odd: unknown): void => { if (odd) out.push(f); };
  const at = (f: string): unknown => { try { return live?.[f]; } catch { return undefined; } };
  const some = (v: unknown): boolean => Array.isArray(v) && v.length > 0, strokes = some(n.strokes);
  say('opacity', !part.zeroOpacity && n.opacity !== undefined && n.opacity !== 1);
  say('visible', n.visible === false && part.visible !== false && !(n.componentPropertyReferences as Record<string, unknown> | null | undefined)?.visible);
  say('effects', !part.effectStyle && (some(n.effects) || n.effectStyleId));
  say('fills', !text && !part.paints?.fills && !part.literalPaints?.fills && !part.gradientFill && some(n.fills));
  say('strokes', !part.paints?.strokes && !part.literalPaints?.strokes && strokes);
  say('strokeAlign', strokes && n.strokeAlign !== undefined && n.strokeAlign !== 'INSIDE');
  say('blendMode', !['PASS_THROUGH', 'NORMAL', undefined].includes(at('blendMode') as string | undefined));
  say('rotation', Math.abs(Number(at('rotation') ?? 0)) > 0.001);
  say('dashPattern', some(at('dashPattern')));
  const planned = (f: string): boolean => f in bound || (part as unknown as Record<string, unknown>)[f] !== undefined;
  for (const f of ['minWidth', 'maxWidth', 'minHeight', 'maxHeight']) say(f, typeof n[f] === 'number' && !planned(f) && !(f === 'minHeight' && planned('minLines')));
  say('layoutWrap', n.layoutWrap === 'WRAP' && !planned('layoutWrap'));
  if (!root) {
    say('layoutAlign', n.layoutAlign !== undefined && !['INHERIT', 'MIN'].includes(String(n.layoutAlign)) && !planned('layoutAlign'));
    say('layoutGrow', n.layoutGrow !== undefined && n.layoutGrow !== (part.layoutGrow ?? 0));
    say('layoutPositioning', n.layoutPositioning === 'ABSOLUTE' && !['pin', 'absoluteInset', 'absoluteCenter', 'absoluteScale', 'cornerInset', 'cornerEdge', 'footPin', 'atNextStart'].some((k) => (part as unknown as Record<string, unknown>)[k] !== undefined));
  }
  if (text) {
    say('textTruncation', !['DISABLED', undefined].includes(at('textTruncation') as string | undefined));
    say('textAlignHorizontal', n.textAlignHorizontal !== undefined && n.textAlignHorizontal !== (part.textAlignHorizontal ?? 'LEFT'));
    say('textAlignVertical', n.textAlignVertical !== undefined && n.textAlignVertical !== (part.textAlignVertical ?? 'TOP'));
    say('textAutoResize', n.textAutoResize !== undefined && n.textAutoResize !== (part.textAutoResize ?? 'WIDTH_AND_HEIGHT'));
    return out;
  }
  for (const c of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) say(c, !(c in bound) && !('cornerRadius' in bound) && Number(n[c] ?? 0) !== 0);
  say('overflowDirection', !['NONE', undefined].includes(n.overflowDirection as string | undefined) && n.overflowDirection !== part.overflowDirection);
  if (part.layoutMode && part.layoutMode !== 'GRID') {
    for (const f of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'itemSpacing']) say(f, !(f in bound) && px[f] === undefined && Number(n[f] ?? 0) !== 0);
    say('strokesIncludedInLayout', strokes && typeof n.strokesIncludedInLayout === 'boolean' && n.strokesIncludedInLayout !== (part.strokeInLayout === true));
  }
  return out;
};

/** Writes down, on a variant's own record, that a person made the edits at `paths`: the first proof, which no later version or theme takes away. */
export const noteAccepted = (node: unknown, paths: readonly string[]): boolean => {
  const n = node as { id?: unknown; setSharedPluginData?(ns: string, k: string, v: string): void } | undefined, rec = n && readBaseline(n);
  if (!rec || (rec.id && rec.id !== String(n!.id ?? ''))) return false;
  n!.setSharedPluginData?.(NS, BASELINE_KEY, JSON.stringify({ ...rec, accepted: [...new Set([...(rec.accepted ?? []), ...paths])] }));
  return true;
};
