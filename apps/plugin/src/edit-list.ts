/**
 * WHAT SOMEBODY CHANGED IN A SET, ONE LAYER AT A TIME (#5484, owner decision Q-HE3 A): the list a set's row in Updates opens before a run. Each
 * entry names the variant, the layer and what differs, theirs beside Prism3's.
 *
 * WHAT IS LISTED IS WHAT THE UPDATE DECIDES BY. It starts from the check's own `handEdits`, uncapped, and drops none: an entry it can say nothing
 * more of still names its variant and its layer. A layer added or removed also changes the box around it, which is no edit of its own, so that
 * box is left out where its record shows nothing else on it moved, and only there.
 *
 * "PRISM3'S" IS WHAT OVERWRITE WRITES: the plan's value, or, for the few settings a plan leaves out, what the update puts back in its place
 * (`BARE`). Where neither is certain, the entry names the setting and gives no value. A variant with a layer
 * added or removed is left whole, whatever is chosen (`plan` in `update-apply.ts`), so each edit on it says so (`left`).
 *
 * It decides nothing, is in no hash, and is worked out for edited variants only, when the panel's own check asks. Not executor code: it only reads.
 */
import type { AnatomyPlan, ReadPorts } from '@prism3/engine/components';
import { handEditCauses, nodesByPath, type Baseline, type SnapNode } from './member-baseline';
import { layerAt, marksOn } from './by-hand';
import { REACTIONS_PATH } from './reactions';
import type { DrawVar } from './drawn';
import { renamedPath } from './renamed-paths';
import { num } from './spec-redlines';
import { pacer } from './pace';
import type { ListedEdit } from './messages';

type Part = AnatomyPlan['root'];
type Ports = ReadPorts & { varsNamed?: ReadonlyMap<string, DrawVar> };
type Value = { text: string; color?: string };
/** One edited variant, as the check read it. `now` and `baseline` are what the edit was found by. */
export type EditedVariant = { name: string; id: string; snap: SnapNode; baseline: Baseline | null; now: Baseline; plan?: AnatomyPlan; live?: unknown; whole?: boolean;
  /** #7101: on a variant Prism3 adopted, the settings of each layer that are its person's. */ adopted?: ReadonlyMap<string, readonly string[]>;
  edits: readonly { path: string; layer?: 'added' | 'removed'; /** The update removes the layer, or builds it again. */ lost?: true }[] };

/** DRAFT words: what a designer calls each setting, by the fields a record holds. The order is the list's. */
const WORDS: readonly (readonly [string, readonly string[]])[] = [
  ['Text', ['characters']], ['Component', ['main']], ['Color', ['fills']], ['Border color', ['strokes']],
  ['Border width', ['strokeWeight', 'strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight']], ['Border position', ['strokeAlign']],
  ['Text style', ['textStyle', 'fontName', 'fontSize', 'lineHeight', 'letterSpacing']], ['Effect', ['effectStyle', 'effects']], ['Opacity', ['opacity']], ['Visibility', ['visible']],
  ['Corner radius', ['cornerRadius', 'topLeftRadius', 'topRightRadius', 'bottomRightRadius', 'bottomLeftRadius']],
  ['Padding', ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft']], ['Gap', ['itemSpacing', 'counterAxisSpacing']],
  ['Size', ['width', 'height', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'targetAspectRatio']],
  ['Resizing', ['primaryAxisSizingMode', 'counterAxisSizingMode', 'layoutSizingHorizontal', 'layoutSizingVertical', 'layoutGrow', 'layoutAlign', 'textAutoResize']],
  ['Alignment', ['primaryAxisAlignItems', 'counterAxisAlignItems', 'textAlignHorizontal', 'textAlignVertical']], ['Direction', ['layoutMode', 'layoutWrap', 'grid']],
  ['Position', ['layoutPositioning', 'constraints', 'x', 'y']], ['Clip content', ['clipsContent']],
  ['Blend mode', ['blendMode']], ['Rotation', ['rotation']], ['Border dashes', ['dashPattern']], ['Scrolling', ['overflowDirection']], ['Text truncation', ['textTruncation']],
  ['Paragraph spacing', ['paragraphSpacing']], ['Vertical trim', ['leadingTrim']], ['Layer order', ['kids']],
  ['Component properties', ['props', 'refs', 'isExposedInstance']],
];
/** DRAFT: a setting no word above covers; and a layer whose record can't say what differs. */
const INSIDE = 'Something set inside it', OTHER = 'Another setting', UNSURE = 'Prism3 can’t tell which setting';
/** What an update puts back on a layer whose plan says nothing of the setting. */
const BARE: Record<string, string> = { fills: 'None', strokes: 'None', effects: 'None', opacity: '100%', visible: 'Shown' };
/** #7099: a setting `Baseline.settings` holds, in words (DRAFT). `undefined` is the default, which the record leaves out. */
const SETTING: Record<string, (v: unknown) => string> = {
  blendMode: (v) => sentence(v ?? 'PASS_THROUGH'), rotation: (v) => `${num(v ?? 0)}°`, dashPattern: (v) => (Array.isArray(v) ? v.map((x) => num(x)).join(', ') : 'None'),
  overflowDirection: (v) => sentence(v ?? 'NONE'), textTruncation: (v) => (v ? 'On' : 'Off'), paragraphSpacing: (v) => `${num(v ?? 0)}px`, leadingTrim: (v) => sentence(v ?? 'NONE'),
};
const sentence = (v: unknown): string => { const t = String(v).toLowerCase().replace(/_/g, ' '); return t[0]!.toUpperCase() + t.slice(1); };
const CORNERS = ['topLeftRadius', 'topRightRadius', 'bottomRightRadius', 'bottomLeftRadius'];

/** #7101: a plan's word for what a record names by another. */
const RECORDED: Record<string, string> = { propertyRef: 'refs', visibleProp: 'refs', slotProp: 'refs', swapTarget: 'main', nestTarget: 'main', nestVariant: 'main', nestOverrides: 'props', nestTexts: 'props', literalPaints: 'fills', gradientFill: 'fills', paddingPx: 'paddingLeft', literalFont: 'textStyle', minLines: 'minHeight', placementWidth: 'width', placementHeight: 'height', aspectRatio: 'targetAspectRatio' };

type RGB = { r: number; g: number; b: number };
const hex = (c: RGB): string => `#${[c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
const isRGB = (v: unknown): v is RGB => !!v && typeof v === 'object' && ['r', 'g', 'b'].every((k) => typeof (v as Record<string, unknown>)[k] === 'number');
const idOf = (v: unknown): string | undefined => { const id = ((Array.isArray(v) ? v[0] : v) as { id?: unknown } | null | undefined)?.id; return typeof id === 'string' ? id : undefined; };
const percent = (v: number): string => `${Math.round(v * 100)}%`;

/** A variable's name as the plan says it: without the brand it is filed under. */
const plainName = (name: string, brand: string): string => (brand && name.startsWith(brand) ? name.slice(brand.length) : name);
/** What the file's variables are filed under, by the first one the plan names. */
const brandOf = (root: Part | undefined, ports: Ports): string => {
  const wants: string[] = [];
  const walk = (n: Part): void => { wants.push(...Object.values(n.paints ?? {}).filter((x): x is string => typeof x === 'string'), ...Object.values(n.bound ?? {})); for (const c of n.children ?? []) walk(c as Part); };
  if (root) walk(root);
  const names = [...ports.varsNamed?.keys() ?? []];
  for (const w of new Set(wants)) { const n = names.find((x) => x.endsWith(`/${w}`)); if (n) return n.slice(0, -w.length); }
  return '';
};

const paintOf = (v: unknown, bound: unknown, ports: Ports, brand: string): Value | null => {
  if (!Array.isArray(v)) return null;
  const shown = v.filter((p) => (p as { visible?: boolean }).visible !== false) as Record<string, unknown>[];
  if (!shown.length) return { text: 'None' };
  // Figma draws the last paint on top.
  const top = shown[shown.length - 1]!, id = idOf((top.boundVariables as Record<string, unknown> | undefined)?.color) ?? (shown.length === 1 ? idOf(bound) : undefined);
  const name = id ? ports.varName(id) : null, color = isRGB(top.color) ? hex(top.color) : undefined;
  const faded = !name && typeof top.opacity === 'number' && top.opacity < 1 ? ` ${percent(top.opacity)}` : '';
  const text = name ? plainName(name, brand) : color ? `${color}${faded}` : /^GRADIENT/.test(String(top.type)) ? 'Gradient' : /IMAGE|VIDEO/.test(String(top.type)) ? 'Image' : null;
  return text === null ? null : { text: shown.length > 1 ? `${text} and ${shown.length - 1} more` : text, ...(color ? { color } : {}) };
};
/** The color a variable the plan names comes to on this variant. */
const colorOf = (want: string, ports: Ports, live: unknown, brand: string): string | undefined => {
  try { const c = (ports.varsNamed?.get(brand + want) ?? ports.varsNamed?.get(want))?.resolveForConsumer(live).value; return isRGB(c) ? hex(c) : undefined; } catch { return undefined; }
};

/** What the file holds for a field, or null where it can't be put in a word or two. */
const theirs = (f: string, n: SnapNode, ports: Ports, brand: string): Value | null => {
  if (f in SETTING) return { text: SETTING[f]!(n.settings?.[f]) };
  const bv = (n.boundVariables ?? {}) as Record<string, unknown>, v = n[f];
  if (f === 'fills' || f === 'strokes') return paintOf(v, bv[f], ports, brand);
  const id = idOf(bv[f]), name = id ? ports.varName(id) : null;
  if (name) return { text: plainName(name, brand) };
  if (f === 'textStyle') return typeof n.textStyleId === 'string' && n.textStyleId ? { text: String(ports.styleName(n.textStyleId) ?? n.textStyleName ?? '') || 'Another style' } : { text: 'None' };
  if (f === 'effectStyle' || f === 'effects') return typeof n.effectStyleId === 'string' && n.effectStyleId ? { text: String(ports.styleName(n.effectStyleId) ?? n.effectStyleName ?? '') || 'Another style' }
    : { text: Array.isArray(n.effects) && n.effects.some((e) => (e as { visible?: boolean }).visible !== false) ? 'Its own' : 'None' };
  if (f === 'opacity') return typeof v === 'number' ? { text: percent(v) } : null;
  if (f === 'visible') return { text: v === false ? 'Hidden' : 'Shown' };
  if (f === 'characters') return typeof v === 'string' ? { text: `“${v.length > 60 ? `${v.slice(0, 59)}…` : v}”` } : null;
  if (f === 'main') { const m = n.mainComponent as { name?: string; parent?: { name?: string; type?: string } | null } | undefined; return m?.name ? { text: m.parent?.type === 'COMPONENT_SET' ? `${m.parent.name} · ${variantWords(m.name)}` : m.name } : null; }
  if (/Weight$|Radius$|^padding|Spacing$|^(min|max)?(width|height)$/i.test(f)) { const px = num(v); return px === undefined ? null : { text: `${px}px` }; }
  return null;
};
/** What Overwrite writes for a field, or null where it isn't certain. */
const prism3s = (f: string, part: Part, ports: Ports, live: unknown, brand: string): Value | null => {
  if (f in SETTING) return { text: SETTING[f]!(f === 'overflowDirection' ? part.overflowDirection : undefined) };
  const p = part as Part & Record<string, unknown>;
  if (f === 'fills' || f === 'strokes') {
    const want = part.paints?.[f];
    if (want) { const color = colorOf(want, ports, live, brand); return { text: want, ...(color ? { color } : {}) }; }
    const own = part.literalPaints?.[f], top = Array.isArray(own) ? (own as readonly string[])[own.length - 1] : own as string | undefined;
    if (top) return { text: top.slice(0, 7).toUpperCase(), color: top.slice(0, 7).toUpperCase() };
    // A nested component's paint, a glyph's or a gradient is set some other way, which this can't put in a word.
    return (part.type === 'FRAME' || part.type === 'TEXT') && !(f === 'fills' && p.gradientFill) ? { text: BARE[f]! } : null;
  }
  const want = part.bound?.[f] ?? (CORNERS.includes(f) ? part.bound?.cornerRadius : undefined) ?? (/^stroke\w+Weight$/.test(f) ? part.bound?.strokeWeight : undefined);
  if (want) return { text: want };
  if (f === 'textStyle') return part.textStyle ? { text: part.textStyle } : null;
  if (f === 'effectStyle' || f === 'effects') return part.effectStyle ? { text: part.effectStyle } : part.type === 'FRAME' || part.type === 'TEXT' ? { text: BARE.effects! } : null;
  if (f === 'visible') return p.visibleProp || part.propertyRef ? null : { text: BARE.visible! };
  if (f === 'opacity') return { text: part.zeroOpacity ? '0%' : BARE.opacity! };   // a layer kept only for its room
  if (f === 'main') return part.swapTarget ?? (p.nestVariant ? null : part.nestTarget) ? { text: String(part.swapTarget ?? part.nestTarget) } : null;
  return null;
};

/** A variant as a person says it: its values, `size=medium, selected=true` as "medium · selected". */
export const variantWords = (name: string): string => name.split(', ').map((x) => {
  const at = x.indexOf('=');
  if (at < 0) return x;
  const k = x.slice(0, at), v = x.slice(at + 1);
  return v === 'true' ? k : v === 'false' ? `not ${k}` : v;
}).join(' · ');

const lastOf = (p: string): string => p.split('/').pop()!.replace(/#\d+$/, '');
/** The live layer at a record's path, so it can be shown; the variant itself where there is none. */
const idAt = (live: unknown, path: string, own: string): string => { try { return layerAt(live, path)?.id ?? own; } catch { return own; } };
/** #7099: an icon's own blend mode or rotation, which goes with it as a mark does. */
const turnWords = (k: 'blendMode' | 'rotation', v: string): ListedEdit['fields'][number] => ({ what: k === 'blendMode' ? 'Blend mode' : 'Rotation', yours: SETTING[k]!(k === 'rotation' ? Number(v) : v) });
/** #7100: what the layer takes with it where the update removes it. DRAFT words. */
const marksAt = (live: unknown, path: string): ListedEdit['fields'] => { const n = layerAt(live, path); return n ? marksOn(n).map(([k, v]) => (k === 'blendMode' || k === 'rotation' ? turnWords(k, v) : { what: k === 'annotations' ? 'Annotation' : k === 'exportSettings' ? 'Export settings' : v.includes('READY_FOR_DEV') ? 'Ready for dev' : 'Dev status' })) : []; };

const SIDES = ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'];
/** #7263: the numbers a layer holds of its own where its plan binds a variable that comes to another. */
const ownNumbers = (part: Part, n: SnapNode, ports: Ports, live: unknown, brand: string): string[] => Object.entries(part.bound ?? {}).flatMap(([field, want]) => {
  let to: unknown;
  try { to = (ports.varsNamed?.get(brand + want) ?? ports.varsNamed?.get(want as string))?.resolveForConsumer(live).value; } catch { return []; }
  if (typeof to !== 'number') return [];
  const bound = (n.boundVariables ?? {}) as Record<string, unknown>;
  return (field === 'strokeWeight' ? SIDES : field === 'cornerRadius' ? CORNERS : [field])
    .filter((f) => !bound[f] && !bound[field] && typeof n[f] === 'number' && Math.abs((n[f] as number) - (to as number)) >= 0.02);
});

/** One paint, shown, at full strength. */
const solid = (v: unknown): boolean => Array.isArray(v) && v.length === 1 && (v[0] as { visible?: boolean }).visible !== false && ((v[0] as { opacity?: number }).opacity ?? 1) === 1;

const fieldsOf = (v: EditedVariant, path: string, kidsToo: boolean, layers: ReadonlyMap<string, string>, ports: Ports, brand: string, parts: Map<string, Part>, nodes: Map<string, SnapNode>, causes: ReturnType<typeof handEditCauses>): ListedEdit['fields'] => {
  if (path === REACTIONS_PATH) return [{ what: 'Prototype links' }];
  const own = v.adopted?.get(path), c = own ? { path, via: 'nodes' as const, fields: own.map((f) => RECORDED[f] ?? f) } : causes.find((x) => x.path === path), n = nodes.get(path);
  if (c?.via === 'ink') return [{ what: 'Color of the words inside' }];
  if (c?.via === 'words') return [{ what: 'Words inside' }];
  if (c?.via === 'held') return [{ what: INSIDE }];
  const part = parts.get(path === '.' ? '.' : renamedPath(path.replace(/#\d+$/, ''), layers));
  if (c?.via === 'art' && !c.fields?.length) return [{ what: 'Artwork' }];
  // A record that holds no fields (from before #5266), or that holds the edit as built (#6969), can't say what moved. What differs from today's plan
  // would be a guess: some of it is Prism3's own, from an earlier version, and some of what a person did isn't in a plan at all.
  // #7263: but a plain number where the plan names a variable, and not what the variable comes to, is a person's whatever
  // moved: Prism3 binds it. Those are named.
  const plain = c?.fields?.length || !part || !n ? [] : ownNumbers(part, n, ports, v.live, brand);
  if (!c?.fields?.length && !plain.length) return [{ what: UNSURE }];
  const moved = c?.fields?.length ? c.fields.filter((f) => f !== 'inside' && (f !== 'kids' || !kidsToo)) : plain;
  const out: { what: string; yours?: string; prism3?: string; yoursColor?: string; prism3Color?: string }[] = [];
  for (const [what, fields] of WORDS) {
    const hit = fields.filter((f) => moved.includes(f));
    if (!hit.length) continue;
    // One value for a group only where its fields agree: four corners set alike are one radius, two paddings may not be.
    const one = (l: (Value | null)[]): Value | null => (l.length && l.every((x) => x && x.text === l[0]!.text) ? l[0]! : null);
    const say = what === 'Text style' ? ['textStyle'] : what === 'Effect' ? ['effectStyle'] : hit;
    const a = n ? one(say.map((f) => theirs(f, n, ports, brand))) : null, b = part ? one(say.map((f) => prism3s(f, part, ports, v.live, brand))) : null;
    // The same words on both sides would say nothing differs: a paint's own opacity, say. The setting is named alone.
    const same = !!a && !!b && a.text === b.text;
    // #7263: except a color that is exactly the one Prism3 plans, solid, beside another setting: an update wrote it onto a
    // layer it kept, so the record can't yet say so, and it isn't the person's.
    if (what === 'Color' && same && n && part?.paints?.fills && moved.length > hit.length && solid(n.fills)) continue;
    out.push({ what, ...(a && !same ? { yours: a.text, ...(a.color ? { yoursColor: a.color } : {}) } : {}), ...(b && !same ? { prism3: b.text, ...(b.color ? { prism3Color: b.color } : {}) } : {}) });
  }
  if (moved.some((f) => !WORDS.some(([, l]) => l.includes(f)))) out.push({ what: OTHER });
  if (own?.includes('inside')) out.push({ what: INSIDE });
  return out;
};

const editsOf = (v: EditedVariant, layers: ReadonlyMap<string, string>, ports: Ports, brand: string): ListedEdit[] => {
  // #7098: Prism3 built it and has no record of it, so nothing can say what on it is an edit.
  if (!v.baseline && !v.edits.length) return [{ id: v.id, member: v.name, variant: variantWords(v.name), unchecked: true, fields: [] }];
  const variant = variantWords(v.name), nodes = nodesByPath(v.snap), causes = v.baseline ? handEditCauses(v.baseline, v.now) : [];
  const parts = v.plan ? nodesByPath(v.plan.root as unknown as SnapNode) as unknown as Map<string, Part> : new Map<string, Part>();
  const layered = v.edits.filter((e) => e.layer), top = layered.filter((e) => !layered.some((o) => o.layer === e.layer && e.path.startsWith(`${o.path}/`)));
  const boxes = new Set(top.map((e) => (e.path.includes('/') ? e.path.slice(0, e.path.lastIndexOf('/')) : '.')));
  const own = { member: v.name, variant }, left = top.length ? { left: true as const } : v.whole ? { whole: true as const } : {};
  return [
    ...top.map((e): ListedEdit => ({ id: e.layer === 'added' ? idAt(v.live, e.path, v.id) : v.id, ...own, layer: lastOf(e.path), did: e.layer!, ...left, fields: [] })),
    ...v.edits.filter((e) => !e.layer).flatMap((e): ListedEdit[] => {
      const marks = e.lost ? marksAt(v.live, e.path) : [];
      // A layer listed for its marks alone has nothing else to name.
      const fields = [...(marks.length && v.baseline && !causes.some((c) => c.path === e.path) ? [] : fieldsOf(v, e.path, boxes.has(e.path), layers, ports, brand, parts, nodes, causes)), ...marks];
      // None: the record shows the layers in it are all that moved, and they are listed.
      if (!fields.length) return [];
      return [{ id: idAt(v.live, e.path === REACTIONS_PATH ? '.' : e.path, v.id), ...own, ...(e.path === '.' || e.path === REACTIONS_PATH ? {} : { layer: lastOf(e.path) }), ...left, fields }];
    }),
  ];
};
/** Every edit on these variants, in the order they are given. The thread is handed back between variants. */
export const editList = async (variants: readonly EditedVariant[], layers: ReadonlyMap<string, string>, ports: Ports, breathe?: () => Promise<void>): Promise<ListedEdit[]> => {
  const brand = brandOf(variants.find((v) => v.plan)?.plan?.root, ports), tick = breathe && pacer(breathe), out: ListedEdit[] = [];
  for (const v of variants) { await tick?.(); out.push(...editsOf(v, layers, ports, brand)); }
  return out;
};
