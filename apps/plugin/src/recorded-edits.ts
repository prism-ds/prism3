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
import { coordPairs } from '@prism3/engine';
import { diffAnatomy, planComponentName, type AnatomyPlan, type HostNode, type ReadPorts } from '@prism3/engine/components';
import type { DrawVar } from './drawn';
import { BASELINE_KEY, baselineDiff, heldFields, heldSignature, nodesByPath, ownProps, readBaseline, sameSpot, spotOf, type Baseline, type SnapNode, type Unlike } from './member-baseline';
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

/** The name of the set property that drives a field of the layer, without the id Figma adds. */
const refOf = (n: SnapNode, field: string): string | undefined => { const id = (n.componentPropertyReferences as Record<string, unknown> | null | undefined)?.[field]; return typeof id === 'string' ? id.split('#')[0] : undefined; };

/** The property the plan has drive a field of the part. */
const drives = (p: AnatomyPlan['root'], field: string): string | undefined => (p.propertyRef?.field === field ? p.propertyRef.prop : field === 'visible' ? (p as { visibleProp?: string }).visibleProp : undefined);
/** Is a field driven by the set's property the plan names for it, so what shows there is the set's? */
const linked = (n: SnapNode, p: AnatomyPlan['root'], field: string): boolean => { const want = drives(p, field); return want !== undefined && refOf(n, field) === want; };

const oddOn = (m: Recorded, ports: Ports, adopted = false): Odd[] => {
  const root = m.plan.root.name, name = planComponentName(m.plan);
  const layers = nodesByPath(m.snap), parts = nodesByPath(m.plan.root as unknown as SnapNode) as unknown as Map<string, AnatomyPlan['root']>;
  const names = [...nodesByPath(m.fileSnap).keys()], inFile = new Map([...layers.keys()].map((p, i) => [p, names[i]] as const));
  const out: Odd[] = [];
  for (const d of diffAnatomy([m.plan], [{ ...m.snap, name } as unknown as HostNode], () => name, ports)) {
    if (adopted ? ELSEWHERE.has(d.field) || lacking(d.field, d.actual) : NOT_A_PERSONS.has(d.field)) continue;
    const at = d.path === root ? '.' : d.path.slice(root.length + 1), n = layers.get(at), part = parts.get(at), path = inFile.get(at);
    if (!n || !part || path === undefined) continue;
    if (d.field === 'characters' && (adopted ? linked(n, part, 'characters') : part.propertyRef?.field === 'characters')) continue;   // the set's one default, never a layer's
    if (adopted && d.field === 'visible' && linked(n, part, 'visible')) continue;   // and so is a switch's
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
 * COUNTED UNLESS IT IS SHOWN TO BE PRISM3'S OR FIGMA'S (review of #7147). Two questions between them cover a layer. Where the plan names a value, the comparison with the plan
 * says whether it is there. Then EVERY FIELD THE LAYER HOLDS (`heldFields`, and the few no record holds, `UNHELD`) is asked whether it holds just what an update leaves: `LEFT`
 * has the rule for each. A field with no rule there is the person's, so one nobody thought of is listed, not lost.
 *
 * THE EXCEPTIONS, each with an arm in `test-adopted-work.ts` that fails without it, are what a person loses nothing by: what they lack (`lacking`: a layer, named by Adopt, a link, an
 * exposure, a ratio lock), a plain value that is what the plan's variable comes to, the set's own slot settings, and what Figma gives a new layer by itself (clipped content, a
 * nested component's own values). LIMIT: the OUTLINE of a glyph's shapes can't be read against the plan; their colors, and how many there are, can.
 *
 * `inside`: whether something set inside a nested component is what an update would write over (`update-plan.ts` knows, as it does for an earlier record).
 */
export const adoptedWork = (read: Recorded, ports: Ports, link: (key: string) => string, inside: (n: SnapNode, part: Part) => boolean): { fields: Map<string, string[]>; added: string[]; lacks: string[] } => {
  const m = { ...read, snap: linksAsLeft(read.snap, read.plan, link) }, fields = new Map<string, string[]>(), added: string[] = [];
  const note = (p: string, f: string): void => { const l = fields.get(p) ?? []; if (!l.includes(f)) fields.set(p, [...l, f]); };
  for (const o of oddOn(m, ports, true)) note(o.path, o.field);
  const names = [...nodesByPath(m.fileSnap).keys()], parts = nodesByPath(m.plan.root as unknown as SnapNode) as unknown as Map<string, Part>, layers = nodesByPath(m.snap);
  const pads = padsOf(layers, parts, ports, m.live), gone: string[] = [];
  [...layers].forEach(([at, n], i) => {
    const part = parts.get(at), path = names[i]!, up = upOf(at);
    if (gone.some((g) => at.startsWith(`${g}/`))) return;
    if (!part) {
      const over = parts.get(up);
      if (over?.type === 'GLYPH' && isShape(over, at, layers.get(up)!)) { if (shapeOdd(n, over, ports, m.live) || shapeSet(n, over, nthShape(layers.get(up)!, at), m.live ? layerAt(m.live, path) as Record<string, unknown> | null : null, ports)) note(names[[...layers.keys()].indexOf(up)]!, 'inside'); return; }   // on the icon, which is what Keep holds (#7139)
      gone.push(at); added.push(path); return;
    }
    for (const f of theirsOn({ n, part, bound: (part.bound ?? {}) as Record<string, unknown>, live: m.live ? layerAt(m.live, path) as Record<string, unknown> | null : null, root: at === '.', inFlow: at !== '.' && !!parts.get(up)?.layoutMode, ports, variant: m.live })) if (f !== 'paddingTop' || pads(at)) note(path, f);
    if (part.glyphPx !== undefined && typeof n.height === 'number' && !near(n.height, part.glyphPx, 0.5)) note(path, 'height');   // the comparison reads its width alone
    for (const f of displaced(n, part, up, layers, parts, ports, m.live)) note(path, f);
    if (n.type === 'INSTANCE' && (inside(n, part) || iconOdd(n, part, ports, m.live))) note(path, 'inside');
    // The order of the layers the plan has too: one it lacks moves none of the others.
    const here = [...layers.keys()].filter((p) => p !== '.' && upOf(p) === at && parts.has(p)), there = [...parts.keys()].filter((p) => p !== '.' && upOf(p) === at && layers.has(p));
    if (here.join('|') !== there.join('|')) note(path, 'kids');
  });
  return { fields, added, lacks: [...parts.keys()].filter((p) => !layers.has(p) && (p === '.' || layers.has(upOf(p)))) };
};
/** The variant with each link to a property Prism3 has since renamed under the name the update gives it (`link`), where that is the one the plan links the layer's field to. Only there: a name Prism3
 *  used once can be another property's today. */
const linksAsLeft = (snap: SnapNode, plan: AnatomyPlan, link: (key: string) => string): SnapNode => {
  const walk = (n: SnapNode, part: Part | undefined): SnapNode => {
    const out = { ...n };
    // What is read inside a nested component is not enumerable, and has to come along (`renamedSnap`).
    for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(n))) if (!d.enumerable) Object.defineProperty(out, k, d);
    const refs = n.componentPropertyReferences as Record<string, string> | null | undefined;
    if (part && refs) out.componentPropertyReferences = Object.fromEntries(Object.entries(refs).map(([f, key]) => {
      const want = f === 'slotContentId' ? (part as { slotProp?: string }).slotProp ?? part.name : drives(part, f), now = link(key);
      return [f, want !== undefined && now.slice(0, now.lastIndexOf('#')) === want ? now : key];
    }));
    if (n.children && n.type !== 'INSTANCE') out.children = n.children.map((c) => walk(c, part?.children.find((p) => p.name === c.name) as Part | undefined));
    return out;
  };
  return walk(snap, plan.root);
};
const upOf = (at: string): string => (at.includes('/') ? at.slice(0, at.lastIndexOf('/')) : '.');
type Paint = { type?: unknown; visible?: unknown; blendMode?: unknown; opacity?: unknown; color?: unknown; boundVariables?: { color?: { id?: unknown } } };
const near = (a: unknown, b: unknown, by = 1.5 / 255): boolean => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < by;
/** More than the one paint an update writes there, or that one hidden, blended or, with no variable, fainter than `want` comes to. A bound paint's
 *  opacity is Figma's (#3527), so it says nothing. */
const layered = (v: unknown, want: string | undefined, ports: Ports, live: unknown): boolean => {
  if (!Array.isArray(v) || !v.length) return false;
  const p = v[0] as Paint;
  if (v.length > 1 || p.visible === false || !['NORMAL', 'PASS_THROUGH', undefined].includes(p.blendMode as string | undefined)) return true;
  if (!want || p.boundVariables?.color) return false;
  const to = comesTo(want, ports, live).filter(isRGB) as { a?: number }[];
  return to.length > 0 && !to.some((c) => near(p.opacity ?? 1, c.a ?? 1, 0.01));
};
/** Which of its glyph's shapes a layer is, from 0, or -1 where it is none. */
const nthShape = (glyph: SnapNode, at: string): number => {
  const own = [...nodesByPath({ ...glyph, children: glyph.children ?? [] }).keys()].filter((p) => p !== '.' && !p.includes('/')), i = own.indexOf(at.slice(at.lastIndexOf('/') + 1));
  return (glyph.children ?? []).map((c, k) => ({ c, k })).filter(({ c }) => SHAPES.has(c.type)).findIndex((x) => x.k === i);
};
const drawnIn = (glyph: Part): string[] => glyph.glyphSvg?.match(/<(path|rect|circle|ellipse|line|polyline|polygon)\b[^>]*>/g) ?? [];
/** Is this one of the shapes Figma draws from the plan's outline? As many as it has; one more is a person's, and so is anything that isn't a shape. */
const isShape = (glyph: Part, at: string, n: SnapNode): boolean => { const nth = nthShape(n, at); return nth >= 0 && nth < Math.max(1, drawnIn(glyph).length); };
/** Something set on a shape besides its color: an update leaves each at Figma's default, or as the outline has it. Not its pins: the writer sets those on every shape, a kept one's too. */
const shapeSet = (n: SnapNode, glyph: Part, nth: number, live: Record<string, unknown> | null, ports: Ports): boolean => {
  const el = drawnIn(glyph)[nth] ?? '', opacity = Number(/\sopacity="([0-9.]+)"/.exec(el)?.[1] ?? 1), bare = { name: n.name, type: 'FRAME', bound: {}, children: [] } as unknown as Part;
  const byOutline = new Set(['fills', 'constraints', ...(/\sstroke(-width)?="/.test(glyph.glyphSvg ?? '') ? ['strokes', 'strokeWeight', 'strokeAlign'] : []), ...(near(n.opacity, opacity, 0.005) ? ['opacity'] : [])]);
  return theirsOn({ n, part: bare, bound: {}, live, root: false, inFlow: false, ports, variant: null }).some((f) => !byOutline.has(f)) || (opacity !== 1 && !near(n.opacity ?? 1, opacity, 0.005));
};
const SHAPES: ReadonlySet<string> = new Set(['VECTOR', 'BOOLEAN_OPERATION', 'GROUP']);
/** Another color than the variable `want` gives: another variable, a plain color that isn't what it comes to, or more than that one paint. */
const inkOdd = (fills: unknown, want: string, ports: Ports, live: unknown): boolean => {
  if (!Array.isArray(fills) || !fills.length) return false;
  const p = fills[0] as Paint, id = p.boundVariables?.color?.id, name = typeof id === 'string' ? ports.varName(id) : undefined;
  return layered(fills, want, ports, live) || (name !== undefined ? name !== want && !name?.endsWith(`/${want}`) : !comesTo(want, ports, live).some((v) => alike(v, p.color)));
};
const alike = (a: unknown, b: unknown): boolean => isRGB(a) && isRGB(b) && (['r', 'g', 'b'] as const).every((k) => near(a[k], b[k]));
/** A color set on an icon, where an update inks it. Only one its own component doesn't show is a person's; where that can't be read, each is asked. */
const iconOdd = (n: SnapNode, part: Part, ports: Ports, live: unknown): boolean => {
  const want = part.descendantFills, own = n.unlike as Unlike | null | undefined;
  if (!want) return false;
  const inks = own ? own.inside.filter((e) => e.k === 'icon').flatMap((e) => (e.raw ?? []) as unknown[]) : ((n as { findAll?(f: (x: SnapNode) => boolean): SnapNode[] }).findAll?.((x) => x.type === 'VECTOR') ?? []).map((x) => x.fills);
  return inks.some((f) => inkOdd(f, want, ports, live));
};
/** The same for a shape of a glyph, which shows the part's color, or, where the part gives none, the outline's own. */
const shapeOdd = (n: SnapNode, glyph: Part, ports: Ports, live: unknown): boolean => {
  const fills = n.fills as Paint[] | undefined;
  if (n.type === 'GROUP' || !Array.isArray(fills)) return false;
  if (glyph.descendantFills) return !fills.length || inkOdd(fills, glyph.descendantFills, ports, live);   // one with its color taken off gets it back
  const own = [...(glyph.glyphSvg ?? '').matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)].map(([, h]) => (h!.length === 3 ? [...h!].map((c) => c + c).join('') : h!)).map((h) => ({ r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255 }));
  return own.length > 0 && fills.length > 0 && (layered(fills, undefined, ports, live) || !!fills[0]!.boundVariables?.color || !own.some((c) => alike(c, fills[0]!.color)));
};
/** PRISM3 PADS THE TOP of one of two cells so an icon sits on a text's first line (`firstLine`), which no plan gives a number for: half of what the line is taller than the icon, or the
 *  other way round, as the writer works it out. Is a cell's padding other than that, and other than none? */
const padsOf = (layers: ReadonlyMap<string, SnapNode>, parts: ReadonlyMap<string, Part>, ports: Ports, live: unknown): ((at: string) => boolean) => {
  const due = new Map<string, number>(), last = (p: string): string => p.slice(p.lastIndexOf('/') + 1);
  for (const [row, { firstLine: f }] of parts) if (f) {
    const at = [...parts.keys()].filter((p) => p !== '.'), cell = at.find((p) => last(p) === f.glyphCell && upOf(p) === row), words = at.find((p) => last(p) === f.textCell && (upOf(p) === row || upOf(upOf(p)) === row));
    const said = words ? layers.get(`${words}/${f.text}`) : undefined, inside = said?.type === 'INSTANCE' ? ((said as { findAll?(q: (x: SnapNode) => boolean): SnapNode[] }).findAll?.((x) => x.type === 'TEXT') ?? []) : said ? [said] : [], text = inside.length === 1 ? inside[0] : undefined;
    const lh = text?.lineHeight as { unit?: string; value?: number } | undefined, line = lh?.unit === 'PIXELS' ? Number(lh.value) : lh?.unit === 'PERCENT' ? (Number(lh.value) / 100) * Number(text!.fontSize) : NaN;
    const icon = Number(comesTo(f.glyph, ports, live).find((v) => typeof v === 'number')), by = Number.isFinite(line - icon) ? (line - icon) / 2 : 0;
    if (cell) due.set(cell, Math.max(0, by));
    if (words) due.set(words, Math.max(0, -by));
  }
  return (at) => !due.has(at) || !near(layers.get(at)?.paddingTop, due.get(at), 0.5);
};
/** The set's, not one variant's (`slot…`), or asked another way here: the pair `padsOf` reads. */
const ELSEWHERE: ReadonlySet<string> = new Set(['slotSettings', 'slotPreferred', 'slotPreferredWhenBuilt', 'firstLine']);
/** Something the plan has and the layer has none of. An update adds it over nothing. */
const lacking = (field: string, actual: string): boolean => (/^(propertyRef|visibleProp)$/.test(field) ? actual.includes('DISCARDED') : field === 'nestExpose' || (field === 'aspectLock' && actual.startsWith('NOT LOCKED')));
const OF_NESTED: ReadonlySet<string> = new Set(['nestOverrides', 'nestTexts', 'nestTextInk', 'nestFill']);
type Part = AnatomyPlan['root'];
/** One layer, with its part. `live`: the node, for what no snapshot holds. `inFlow`: in a box with auto layout, where a pin does nothing. */
type Held = { n: SnapNode; part: Part; bound: Record<string, unknown>; live: Record<string, unknown> | null; root: boolean; inFlow: boolean; ports: Ports; variant: unknown };
type Rule = (h: Held, v: unknown) => boolean;
const some = (v: unknown): boolean => Array.isArray(v) && v.length > 0;
const says = (h: Held, ...fields: string[]): boolean => fields.some((f) => f in h.bound || (h.part as unknown as Record<string, unknown>)[f] !== undefined || (h.part.paddingPx as Record<string, unknown> | undefined)?.[f] !== undefined);
const LIFTED = ['pin', 'absoluteInset', 'absoluteCenter', 'absoluteScale', 'cornerInset', 'cornerEdge', 'footPin', 'atNextStart'];
/** The plan names it, and the comparison with the plan has asked; else only one of these. */
const planned = (also: string[], ...bare: unknown[]): Rule => (h, v) => says(h, ...also) || bare.includes(v);
const paint = (f: 'fills' | 'strokes'): Rule => (h, v) => {
  const own = h.part.literalPaints?.[f], held = h.n[f];
  if (own) return !(Array.isArray(held) ? held : []).some((p) => layered([p], undefined, h.ports, h.variant));
  // A gradient is on no variable, so its own opacity is nobody's but theirs.
  if (f === 'fills' && h.part.gradientFill && !h.part.paints?.fills && !near((held as Paint[] | undefined)?.[0]?.opacity ?? 1, 1, 0.005)) return false;
  return h.part.paints?.[f] || (f === 'fills' && h.part.gradientFill) ? !layered(held, h.part.paints?.[f], h.ports, h.variant) : !some(v) && v !== 'MIXED';
};
const weight: Rule = (h, v) => !some(h.n.strokes) || says(h, 'strokeWeight', 'strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight') || v === 1;
const corner = (f: string): Rule => (h, v) => says(h, 'cornerRadius', f) || v === 0;
/** No auto layout, where these do nothing. */
const still: Rule = (h) => (h.n.layoutMode ?? 'NONE') === 'NONE';
const either = (...l: Rule[]): Rule => (h, v) => l.some((r) => r(h, v));
/** Said by another rule here, or by the comparison with the plan. */
const said: Rule = () => true;

/** WHAT AN UPDATE LEAVES IN EACH FIELD A LAYER CAN HOLD. */
const LEFT: Readonly<Record<string, Rule>> = {
  type: said, kids: said,   // the comparison with the plan, and `adoptedWork`
  // Hidden by Prism3's own property, which is the set's. Hidden by one of their own, an update shows it again.
  visible: (h, v) => v !== false || h.part.visible === false || linked(h.n, h.part, 'visible'),
  opacity: (h, v) => says(h, 'opacity', 'zeroOpacity') || v === 1,
  blendMode: planned([], 'PASS_THROUGH', 'NORMAL', undefined), rotation: (_h, v) => Math.abs(Number(v ?? 0)) <= 0.001, dashPattern: (_h, v) => !some(v),
  fills: paint('fills'), strokes: paint('strokes'), strokeAlign: (h, v) => !some(h.n.strokes) || v === 'INSIDE',
  strokeWeight: weight, strokeTopWeight: weight, strokeRightWeight: weight, strokeBottomWeight: weight, strokeLeftWeight: weight,
  effects: planned(['effectStyle']), effectStyle: planned(['effectStyle']),
  cornerRadius: (h, v) => says(h, 'cornerRadius', 'topLeftRadius', 'topRightRadius', 'bottomRightRadius', 'bottomLeftRadius') || v === 0 || typeof v !== 'number',
  topLeftRadius: corner('topLeftRadius'), topRightRadius: corner('topRightRadius'), bottomRightRadius: corner('bottomRightRadius'), bottomLeftRadius: corner('bottomLeftRadius'),
  layoutMode: planned(['layoutMode'], 'NONE'), layoutWrap: planned(['layoutWrap'], 'NO_WRAP'), grid: planned(['gridColumns']),
  primaryAxisSizingMode: either(still, planned(['primaryAxisSizingMode'])), counterAxisSizingMode: either(still, planned(['counterAxisSizingMode'])),
  primaryAxisAlignItems: either(still, planned(['primaryAxisAlignItems'])), counterAxisAlignItems: either(still, planned(['counterAxisAlignItems'])),
  itemSpacing: either(still, planned(['itemSpacing'], 0)), counterAxisSpacing: either(still, (h) => h.n.layoutWrap !== 'WRAP', planned(['counterAxisSpacing'], 0, null)),
  paddingTop: either(still, planned(['paddingTop'], 0)), paddingRight: either(still, planned(['paddingRight'], 0)), paddingBottom: either(still, planned(['paddingBottom'], 0)), paddingLeft: either(still, planned(['paddingLeft'], 0)),
  // A variant's own place is its set's. `layoutSizing…` is what the modes, the grow and the align come to, each asked itself.
  layoutGrow: (h, v) => h.root || v === (h.part.layoutGrow ?? 0), layoutAlign: (h, v) => h.root || says(h, 'layoutAlign') || v === 'INHERIT' || v === 'MIN', layoutSizingHorizontal: said, layoutSizingVertical: said,
  layoutPositioning: (h, v) => v !== 'ABSOLUTE' || says(h, ...LIFTED),
  constraints: (h, v) => h.root || says(h, ...LIFTED) || h.inFlow || JSON.stringify(v) === '{"horizontal":"MIN","vertical":"MIN"}',
  clipsContent: said,   // Figma clips a new frame by itself, so a person's choice of it can't be told from none
  overflowDirection: planned(['overflowDirection'], 'NONE', undefined), strokesIncludedInLayout: (h, v) => still(h, v) || !some(h.n.strokes) || typeof v !== 'boolean' || v === (h.part.strokeInLayout === true),
  minWidth: planned(['minWidth'], null), maxWidth: planned(['maxWidth'], null), minHeight: planned(['minHeight', 'minLines'], null), maxHeight: planned(['maxHeight'], null),
  width: planned(['width']), height: planned(['height']), targetAspectRatio: planned(['aspectRatio', 'aspectLock', 'absoluteScale'], null),
  textStyle: planned(['textStyle', 'literalFont']), fontSize: planned(['textStyle', 'literalFont']), lineHeight: planned(['textStyle', 'literalFont']), fontName: planned(['textStyle', 'literalFont']), letterSpacing: planned(['textStyle', 'literalFont']),
  characters: (h, v) => h.n.type !== 'TEXT' || says(h, 'characters') || v === '', isExposedInstance: (_h, v) => v !== true, textTruncation: planned([], 'DISABLED', undefined), paragraphSpacing: planned(['textStyle'], 0, undefined), leadingTrim: planned(['textStyle'], 'NONE', undefined), textAutoResize: (h, v) => v === (h.part.textAutoResize ?? 'WIDTH_AND_HEIGHT'),
  textAlignHorizontal: (h, v) => v === (h.part.textAlignHorizontal ?? 'LEFT'), textAlignVertical: (h, v) => v === (h.part.textAlignVertical ?? 'TOP'),
  // A link to a property of Prism3's, asked by the comparison; or one on a field the plan links to none, which an update leaves.
  refs: said,
  main: (h) => mainLeft(h),
};
/** Written by an update and held by no snapshot, so read off the node; and two a snapshot holds and no record does. */
const OF_TEXT = ['textTruncation', 'paragraphSpacing', 'leadingTrim'], UNHELD = ['blendMode', 'rotation', 'dashPattern', ...OF_TEXT, 'overflowDirection', 'strokesIncludedInLayout'];
/** Every field with a rule: a place's is `displaced`. */
export const ASKED: ReadonlySet<string> = new Set([...Object.keys(LEFT), 'x', 'y']);
/**
 * WHERE THE PLAN PUTS A LAYER IT TAKES OUT OF THE FLOW: a ring around its box, a bar along the foot, an icon in a corner, at an edge or over the middle, a caret at the next layer's start. The
 * comparison with the plan reads how such a layer is pinned, never where it sits. This is the writer's own arithmetic, and "the same place" is what it is for a variant Prism3 built (`sameSpot`), what
 * Figma rounds or moves by itself included. A box Figma gives no size for says nothing. A layer in the flow has no place of its own.
 */
const displaced = (n: SnapNode, part: Part, up: string, layers: ReadonlyMap<string, SnapNode>, parts: ReadonlyMap<string, Part>, ports: Ports, live: unknown): string[] => {
  const spot = spotOf({ ...n, layoutPositioning: n.layoutPositioning }, n.parent as Record<string, unknown> | undefined, n.main as Record<string, unknown> | undefined), box = layers.get(up);
  if (!spot || n.layoutPositioning !== 'ABSOLUTE' || !box) return [];
  const num = (name: string | undefined): number | undefined => (name === undefined ? 0 : comesTo(name, ports, live).find((v): v is number => typeof v === 'number'));
  const [W, H] = spot.map((s) => s.box) as [number, number], [w, h] = spot.map((s) => s.size) as [number, number], beside = (p: string): SnapNode | undefined => layers.get(up === '.' ? p : `${up}/${p}`);
  type Due = [at: number, pin: string, size?: number];
  const due = ((): [Due, Due] | null => {
    if (part.absoluteInset) { const a = num(part.absoluteInset), b = num(part.absoluteStrokeInset); return a === undefined || b === undefined ? null : [[-a - b, 'STRETCH', W + 2 * (a + b)], [-a - b, 'STRETCH', H + 2 * (a + b)]]; }
    if (part.footPin) { const across = part.footShare === undefined ? W : Math.round(W * part.footShare); return [[(W - across) / 2, part.footShare === undefined ? 'STRETCH' : 'SCALE', across], [H - h, 'MAX']]; }
    if (part.cornerInset) { const a = num(part.cornerInset); return a === undefined ? null : [[part.cornerEdge === 'MIN' ? a : W - w - a, part.cornerEdge ?? 'MAX'], [H - h - a, 'MAX']]; }
    if (part.pin) return [[part.pin.edge === 'MIN' ? part.pin.inset : W - part.pin.inset - w, part.pin.edge], [(H - h) / 2, 'CENTER']];
    if (part.absoluteCenter) {
      const on = part.absoluteCenterOn ? beside(part.absoluteCenterOn) : undefined;
      return on ? [[Number(on.x) + (Number(on.width) - w) / 2, 'CENTER'], [Number(on.y) + (Number(on.height) - h) / 2, 'CENTER']] : [[(W - w) / 2, 'CENTER'], [(H - h) / 2, 'CENTER']];
    }
    if (part.atNextStart) {
      const sibs = (parts.get(up)?.children ?? []) as Part[], next = sibs.slice(sibs.findIndex((c) => c.name === part.name) + 1).find((c) => beside(c.name) && !LIFTED.some((k) => (c as unknown as Record<string, unknown>)[k] !== undefined)), to = next && beside(next.name);
      return to ? [[Number(to.x), 'MIN'], [Number(to.y) + (box.layoutMode === 'HORIZONTAL' && box.counterAxisAlignItems === 'CENTER' ? (Number(to.height) - h) / 2 : 0), 'MIN']] : null;
    }
    return null;
  })();
  if (!due) return [];
  const pins = (n.constraints ?? {}) as { horizontal?: unknown; vertical?: unknown }, scales = !!part.absoluteScale;
  const out = [pins.horizontal, pins.vertical].some((p, i) => p !== (scales ? 'SCALE' : due[i]![1])) ? ['constraints'] : [];
  out.push(...due.flatMap(([at, pin, size], i) => {
    const s = spot[i]!;
    if (![at, s.at, s.size, s.box].every(Number.isFinite)) return [];
    return [...(sameSpot([{ at, size: s.size, box: s.box, pin, own: false }], [{ ...s, own: false }], true) ? [] : [i ? 'y' : 'x']), ...(size === undefined || sameSpot([{ at: 0, size, box: s.box, pin, own: true }], [{ ...s, at: 0, own: true }], true) ? [] : [i ? 'height' : 'width'])];
  }));
  // A ring's corners are its box's, grown by as much. One its own component gives is nobody's.
  if (part.absoluteInset) for (const c of ['topLeftRadius', 'topRightRadius', 'bottomRightRadius', 'bottomLeftRadius']) {
    const host = box[c], its = (n.main as Record<string, unknown> | undefined)?.[c];
    if (typeof host === 'number' && typeof n[c] === 'number' && n[c] !== its && !near(n[c], host - due[0][0], 1.02)) out.push(c);
  }
  return out;
};
/** AN UPDATE WRITES THESE ON A NESTED COMPONENT, and what the plan names there. Everything else on one is its component's or its person's, and is left. */
const ON_NESTED: ReadonlySet<string> = new Set(['visible', 'main']);
/** The component a nested part is of, where no property of Prism3's picks it: the icon, or the very variant, the plan names. */
const mainLeft = ({ n, part }: Held): boolean => {
  const main = n.mainComponent as { name?: string; parent?: { name?: string; type?: string } | null } | undefined, set = main?.parent?.type === 'COMPONENT_SET' ? main.parent.name : undefined;
  if (linked(n, part, 'mainComponent')) return true;
  // An icon whose component can't be read is nobody's to replace unsaid; another component altogether is the comparison's (`nestTarget`), which says so of one it can't read too.
  if (part.swapTarget) return !!main?.name && (main.name === part.swapTarget || set === part.swapTarget);
  if (!part.nestVariant || !main?.name || !set) return true;
  const is = new Map(coordPairs(main.name));
  return Object.entries(part.nestVariant).every(([a, v]) => !is.has(a) || is.get(a) === v);   // an option the file's set doesn't have yet says nothing
};
/** The fields of a layer that hold something an update wouldn't leave, past what the comparison with the plan asks. One with no rule is the person's. */
const theirsOn = (h: Held): string[] => {
  const nested = h.n.type === 'INSTANCE' || h.part.type === 'INSTANCE_SWAP' || h.part.type === 'NESTED_INSTANCE', at = (f: string): unknown => { try { return f in h.n ? h.n[f] : h.live?.[f]; } catch { return undefined; } };
  const held: [string, unknown][] = [...Object.entries(heldFields(h.n)), ...UNHELD.filter((f) => !(OF_TEXT.includes(f) && h.n.type !== 'TEXT')).map((f): [string, unknown] => [f, at(f)])];
  return held.filter(([f, v]) => (!nested || ON_NESTED.has(f)) && !LEFT[f]?.(h, v)).map(([f]) => f);
};

/** Writes down, on a variant's own record, that a person made the edits at `paths`: the first proof, which no later version or theme takes away. */
export const noteAccepted = (node: unknown, paths: readonly string[]): boolean => {
  const n = node as { id?: unknown; setSharedPluginData?(ns: string, k: string, v: string): void } | undefined, rec = n && readBaseline(n);
  if (!rec || (rec.id && rec.id !== String(n!.id ?? ''))) return false;
  n!.setSharedPluginData?.(NS, BASELINE_KEY, JSON.stringify({ ...rec, accepted: [...new Set([...(rec.accepted ?? []), ...paths])] }));
  return true;
};
