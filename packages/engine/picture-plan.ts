/**
 * Prism3 engine — WHICH MEMBER A PICTURE SHOWS, AND WHAT IS INSIDE IT (#5484 round two, PR A).
 *
 * `pictureSource(materialize)` answers with one member of one set as a `PictureNode`: its layout plan with every nested
 * component replaced by that component's own plan, at the coordinate the host names, with the host's words and icons.
 * It is what an instance in the file shows. `picture-draw.ts` turns the answer into markup.
 *
 * It projects only the members a picture needs, so a set of 576 costs what a set of 5 does.
 */
import type { ComponentDef } from './component-schema';
import { isExcludedCoordinate, variantsOf } from './component-schema';
import { componentDefs } from './components';
import { type FigmaNodePlan, ICON_PLACEHOLDER, figmaAnatomyPlan, iconComponentName } from './anatomy-figma';
import type { PictureNode } from './picture-draw';

/** A coordinate by the names the set shows in Figma: `{ size: 'small', 'leading icon': 'true' }`. */
export type PictureCoord = Readonly<Record<string, string>>;

/** The icon a picture shows where a component waits for one. The library's stand-in reads "FPO", which is for whoever
 *  places the component, not for whoever is looking at it. */
export const PICTURE_ICON = iconComponentName('favorite');

/**
 * THE MEMBER THAT STANDS FOR THE SET, where the first one doesn't show what the component is: a switch that is on, a tab
 * with its bar, a mark that isn't white on white. `nest` does the same for a component inside it, by layer name. Everything not named here is the set's
 * first member, which is the one Figma places.
 */
export const PICTURE_SAMPLE: Readonly<Record<string, { coord?: PictureCoord; nest?: Readonly<Record<string, PictureCoord>> }>> = {
  'provider-logo': { coord: { name: 'logo/apple-pay' } },
  'wallet-button': { coord: { style: 'black' } },
  'switch-control': { coord: { selection: 'on' } },
  'switch-row': { nest: { control: { selection: 'on' } } },
  'checkbox-control': { coord: { selection: 'checked' } },
  'checkbox-row': { nest: { control: { selection: 'checked' } } },
  'radio-control': { coord: { selection: 'checked' } },
  'radio-row': { nest: { control: { selection: 'checked' } } },
  'tab-item': { coord: { selection: 'selected' } },
  'segmented-control-segment': { coord: { selection: 'selected' } },
  'nav-item': { coord: { selection: 'selected' } },
};

/** What a child carries about its place in its PARENT, which an instance keeps and its component's root never states. */
const PLACE = [
  'layoutGrow', 'layoutAlign', 'absoluteInset', 'absoluteStrokeInset', 'absoluteCenter', 'absoluteCenterOn', 'cornerInset',
  'footPin', 'footShare', 'atNextStart', 'zeroOpacity', 'glyphInset', 'pin', 'maxWidth',
] as const satisfies readonly (keyof FigmaNodePlan)[];
/** What only the file or the properties panel reads, left off so a plan stays small on the plugin's message channel. */
const UNDRAWN = [
  'propertyRef', 'visibleProp', 'visible', 'textDefault', 'swapTarget', 'nestTarget', 'nestPrefer', 'nestItemPrefer', 'nestVariant',
  'nestExpose', 'nestOverrides', 'nestTexts', 'nestFill', 'instanceSizing', 'aspectLock', 'fixedPaint', 'literalTint', 'descendantFills', 'nestTextInk', 'nestCodeInk',
  'slotSettings', 'slotPreferred', 'slotPreferredWhenBuilt', 'slotProp', 'absoluteScale', 'overflowDirection', 'textAlignVertical',
  'primaryAxisSizingMode', 'counterAxisSizingMode',
] as const satisfies readonly (keyof FigmaNodePlan)[];

/** The words, icons and switches a host sets on an instance, by the nested set's own property names. */
type Set_ = { texts: Record<string, string>; swaps: Record<string, string>; switches: Record<string, boolean> };

export type PictureSource = {
  /** One member. Axes left out take the sample's value, then the set's first. Null where the set has no such member. */
  member: (id: string, coord?: PictureCoord) => PictureNode | null;
  /** The set's axes and their values, by the names Figma shows, in the def's order. */
  axes: (id: string) => Record<string, readonly string[]>;
};

/** `materialize` is the brand's (`brandMaterializer(input, theme)`), so a component setting changes the picture. */
export const pictureSource = (materialize: (def: ComponentDef) => ComponentDef): PictureSource => {
  const defs = new Map<string, ComponentDef>();
  const defOf = (id: string): ComponentDef => {
    const hit = defs.get(id);
    if (hit) return hit;
    const def = componentDefs.find((d) => d.id === id);
    if (!def?.figmaProperties) throw new Error(`picture: '${id}' is not a component set`);
    const made = materialize(def);
    defs.set(id, made);
    return made;
  };
  /** Each axis: the name Figma shows, the name the def uses, and its values. */
  const axesOf = (def: ComponentDef) => {
    const fp = def.figmaProperties!;
    return [
      ...(fp.variantAxes ?? []).map((a) => ({ shown: fp.variantAxisNames?.[a] ?? a, code: a, slot: false, values: (variantsOf(def)[a] ?? []) as readonly string[] })),
      ...(fp.stateAxis ? [{ shown: fp.stateAxis.name ?? 'state', code: 'state', slot: false, values: fp.stateAxis.values as readonly string[] }] : []),
      ...(fp.slotAxes ?? []).map((s) => ({ shown: s.figmaName ?? s.name, code: s.name, slot: true, values: ['false', 'true'] as const })),
    ].filter((a) => a.values.length);
  };
  const planOf = (id: string, coord: PictureCoord): FigmaNodePlan | null => {
    const def = defOf(id);
    const axes = axesOf(def);
    for (const [k, x] of Object.entries(coord))
      if (!axes.some((a) => a.shown === k && a.values.includes(x))) throw new Error(`picture: '${id}' has no ${k}=${x}`);
    const sample = PICTURE_SAMPLE[id]?.coord ?? {};
    const at = Object.fromEntries(axes.map((a) => [a.code, coord[a.shown] ?? sample[a.shown] ?? a.values[0]!]));
    if (isExcludedCoordinate(def, at)) return null;
    const { size, ...rest } = at;
    return figmaAnatomyPlan(def, size, {
      ...Object.fromEntries(axes.filter((a) => a.code !== 'size').map((a) => [a.code, a.slot ? rest[a.code] === 'true' : rest[a.code]])),
      swapTarget: ICON_PLACEHOLDER,
    }).root;
  };
  /** A nested set at the coordinate its host names, or one of the components built on their own (`icon/search`). */
  const targetOf = (name: string, coord: PictureCoord | undefined): FigmaNodePlan => {
    const cut = name.indexOf('/');
    const id = cut < 0 ? name : name.slice(0, cut);
    const only = cut < 0 ? {} : { [axesOf(defOf(id))[0]!.shown]: name.slice(cut + 1) };
    const plan = planOf(id, { ...coord, ...only });
    if (!plan) throw new Error(`picture: '${name}' has no member at ${JSON.stringify(coord)}`);
    return plan;
  };

  const expand = (n: FigmaNodePlan, dir: FigmaNodePlan['layoutMode'], set: Set_, ink: string | undefined, nests: Readonly<Record<string, PictureCoord>>, words?: string): PictureNode | null => {
    if (!((n.visibleProp !== undefined ? set.switches[n.visibleProp] : undefined) ?? n.visible ?? true)) return null;
    const own = ink ?? n.literalTint ?? (n.fixedPaint ? undefined : n.descendantFills);
    if (n.type === 'INSTANCE_SWAP' || n.type === 'NESTED_INSTANCE') {
      const swapped = (n.propertyRef?.field === 'mainComponent' && set.swaps[n.propertyRef.prop]) || n.swapTarget;
      const target = n.type === 'INSTANCE_SWAP'
        ? targetOf(swapped === ICON_PLACEHOLDER || !swapped ? PICTURE_ICON : swapped, undefined)
        : targetOf(n.nestPrefer ?? n.nestTarget!, { ...n.nestVariant, ...nests[n.name] });
      const texts = { ...n.nestTexts }, swaps: Record<string, string> = {}, switches: Record<string, boolean> = {};
      const deeper = (n.nestOverrides ?? []).filter((o) => 'part' in o && o.part);   // a text of what the nested component nests (#2781)
      for (const o of n.nestOverrides ?? []) if (deeper.includes(o)) continue; else if (o.type === 'BOOLEAN') switches[o.property] = o.value; else (o.type === 'TEXT' ? texts : swaps)[o.property] = o.value;
      // The host's choice for an item inside the nested component, and the words it gives one, made on a copy: the plan is shared.
      const prefer = (c: FigmaNodePlan): FigmaNodePlan => {
        const to = n.nestItemPrefer?.find((p) => p.item === c.name);
        const said = deeper.filter((o) => 'part' in o && o.part === c.name && c.type === 'NESTED_INSTANCE').map(({ property, value }) => ({ property, type: 'TEXT' as const, value: String(value) }));
        return { ...c, ...(said.length ? { nestOverrides: [...c.nestOverrides ?? [], ...said] } : {}), ...(to ? { nestTarget: to.prefer, nestVariant: to.variant, nestPrefer: undefined } : {}), children: c.children.map(prefer) };
      };
      // Where the instance fills its parent, the width or height its component was built at gives way.
      const fillsX = dir === 'HORIZONTAL' ? !!n.layoutGrow : !!n.layoutAlign, fillsY = dir === 'HORIZONTAL' ? !!n.layoutAlign : !!n.layoutGrow;
      const { width, height, ...keep } = { ...target.bound, ...n.bound };
      const lift = !!n.absoluteInset;
      const merged: FigmaNodePlan = {
        ...(n.nestItemPrefer || deeper.length ? prefer(target) : target), name: n.name,
        bound: { ...keep, ...(width && !fillsX && !lift && !(n.aspectLock && !n.bound.width) ? { width } : {}), ...(height && !fillsY && !lift ? { height } : {}) },
        ...(fillsX ? { placementWidth: undefined } : {}), ...(fillsY ? { placementHeight: undefined } : {}),
        ...Object.fromEntries(PLACE.map((k) => [k, n[k]])),
      };
      return expand(merged, dir, { texts, swaps, switches }, own, {}, n.nestTextInk);
    }
    const { type, children, ...fields } = n;
    const copy = n.propertyRef?.field === 'characters' ? set.texts[n.propertyRef.prop] : undefined;
    const out = {
      ...fields, type: type === 'CONTENT_SLOT' ? 'FRAME' as const : type,
      ...(copy !== undefined ? { characters: copy } : {}),
      ...(type === 'TEXT' && words ? { paints: { ...n.paints, fills: words } } : {}),   // the host's ink (#3038)
      ...(type === 'GLYPH' && own ? { ink: own } : {}),
      children: children.flatMap((c) => expand(c, n.layoutMode, set, ink, nests, words) ?? []),
    } as PictureNode & Record<string, unknown>;
    for (const k of UNDRAWN) delete out[k];
    for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
    return out;
  };

  return {
    member: (id, coord = {}) => {
      const root = planOf(id, coord);
      return root && expand(root, undefined, { texts: {}, swaps: {}, switches: {} }, undefined, PICTURE_SAMPLE[id]?.nest ?? {});
    },
    axes: (id) => Object.fromEntries(axesOf(defOf(id)).map((a) => [a.shown, a.values])),
  };
};
