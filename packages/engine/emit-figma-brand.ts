/**
 * Prism3 engine — THE BRAND LAYER in the Figma emission (#4472 phase 5, `docs/47-brands-as-modes.md` §2.16–§2.18, §4).
 * PURE, node-free, so it can bundle wherever the other Figma builders do.
 *
 * A file with a second brand (any custom mode: each is a brand's since #5642, `modesAsBrands`) gains one `brand` collection with one mode per brand,
 * named by `brandLayerModeName`: the file's own brand first (`prism3`), then each added brand in the order its modes are
 * declared. Today's collections keep their names, their variables and their bindings. What changes is where a value
 * comes from:
 *
 *   · `color` keeps only its appearance modes. In `light` and `dark` each role ALIASES its twin in `brand`, at
 *     `<root>/brand/<appearance>/color/…` (Q-BL1 A, §4.1: appearance first, then the path of the variable it feeds), and
 *     so does each role in the high-contrast modes (phase 3: the engine generates each brand's, §2.17). Wireframe is
 *     left exactly as it was. A tinted wash the brands share is not twinned: it aliases a fill role in `color`, which follows the
 *     brand already.
 *   · Every non-color collection keeps one mode where a brand used to add one. Its `Default` row aliases a twin at
 *     `<root>/brand/<path of the row>` when any brand's value differs from the file's own. `core/font/family/*` always
 *     has a twin (Q-BL2 A, §4.2), and since #5642 (Q2 A) that twin aliases the brand's own `core/font/typeface/<name>`
 *     in each brand's mode, so a font is a token in the one `core` set. So a family that only a component binds, such as a button label's, follows the brand switch too
 *     (JOB 137's third lesson).
 *   · Every `brand/*` variable is hidden from publishing and has no scopes (§2.18), and carries no code syntax: it is a
 *     Figma layer, never a token.
 *
 * An added brand is still resolved by the engine as one internal mode per appearance (`harbor-light`, `harbor-dark`,
 * `brandModeName`), so contrast, palette swaps and levers are reused. Those names stop here: none of them is a Figma mode
 * once this has run. A brand's durations arrive already snapped to the file's steps (`brandTheme`, Q-BL3 A, §4.3), so
 * the motion twins alias primitives the file already has.
 *
 * A file with no brand record is returned untouched, by identity: `brandLayerOf` is `null` and `applyBrandLayer`
 * hands back the groups it was given. That is the single-brand byte-identity `regen --check` holds.
 *
 *   · SHADOWS (#5278, docs/47 §3 step 5). Effect styles have no modes, so a brand can't be a mode of `shadow/lg`. Each
 *     layer of each style in `shadow/*` (light, and HC light), `shadow-dark/*` (dark) and `shadow-hc-dark/*` (HC dark) instead BINDS its color and its blur to two
 *     twins, `<root>/brand/<appearance>/shadow/<step>/<layer>/{color,blur}` (the layer counted from 1, in the order the
 *     style lists its effects), each brand's mode holding that brand's own layer. So the one effect style follows the
 *     brand switch, and an added brand's `shadow-<internal mode>/*` set is not emitted. JOB 137 check 6 proved the
 *     binding in Figma. Every layer is twinned in a two-brand file, whether or not a brand differs, as every color role
 *     is: a shadow's color is a color, and a re-import that retints or softens a brand then moves no style's binding.
 *     Only color and blur vary between brands (`buildShadow`: tint moves the color, softness the blur); a brand whose
 *     layer differs in kind, offset, spread or count is refused, loudly, rather than shown with the file's geometry.
 *     A twin here feeds an effect style, not a variable, so no variable aliases it.
 *
 * HC dark has twins of its own, never dark's: a file's dark can set its own shadow, which HC dark does not take. A set of
 * a mode no brand owns is left as it was.
 */
import type { Theme } from './theme';
import type { CodeBrand } from './emit-dtcg-overlay';
import type { FigmaCollectionFile, FigmaVar } from './emit-figma-color';
import type { FigmaEffectStylesFile, FigmaEffectStyle, FigmaShadowEffect } from './emit-figma-styles';
import { brandLayerModeName, fileBrandSlug, type LayerAppearance } from './brand-mode';
import { figmaBrandTwinDescription, figmaBrandShadowTwinDescription } from './figma-description';

/** The collection the brand layer is. Owner decision 2026-11-26 Q6 A, kept by 2026-12-09 (§2.7, §2.16). */
export const BRAND_COLLECTION = 'brand';
/** The path segment every twin carries after the root. */
const BRAND_SEGMENT = 'brand';
/** The collections whose modes are appearances. Only these twin per appearance; every other collection is brand-wide. */
export const APPEARANCE_COLLECTIONS: readonly string[] = ['color'];
/** The appearances a brand holds: light and dark, and the high contrast generated from them (phase 3, §2.17). */
const APPEARANCES: readonly LayerAppearance[] = ['light', 'dark', 'hc-light', 'hc-dark'];
/** The effect-style set each appearance's shadow is (`buildFigmaShadow`). HC light has none: it uses light's `shadow/*`. */
const SHADOW_SET: Partial<Record<LayerAppearance, string>> = { light: 'shadow', dark: 'shadow-dark', 'hc-dark': 'shadow-hc-dark' };
/** The family rows that always have a twin (Q-BL2 A). Matched on the root-less path. */
const FAMILY_PATH = /^core\/font\/family\//;

/** One brand in the layer: its mode name, and its internal per-appearance modes (absent for the file's own brand). */
export type LayerBrand = { mode: string; modes: Partial<Record<LayerAppearance, string>> | null };
export type BrandLayer = { root: string; brands: LayerBrand[]; internal: Set<string> };

/**
 * The brand layer a theme needs, or `null` for a file with one brand. Read only from `customModes[].brand`, which
 * `brandTheme` has already validated (a slug, never the file's own brand, one mode per appearance, the same levers).
 */
export const brandLayerOf = (theme: Theme): BrandLayer | null => {
  const owned = (theme.customModes ?? []).filter((c) => c.brand !== undefined);
  if (!owned.length) return null;
  const added = new Map<string, Partial<Record<LayerAppearance, string>>>();
  for (const c of owned) {
    const modes = added.get(c.brand!) ?? {};
    modes[c.base as LayerAppearance] = c.name;
    added.set(c.brand!, modes);
  }
  return {
    root: theme.root,
    brands: [
      { mode: brandLayerModeName({ slug: fileBrandSlug(theme.id, theme.root), isDefault: true }), modes: null },
      ...[...added].map(([slug, modes]) => ({ mode: brandLayerModeName({ slug, isDefault: false }), modes })),
    ],
    internal: new Set(owned.map((c) => c.name)),
  };
};

/** Every brand in a file and the mode that holds each appearance, the file's own first; `null` for a one-brand file.
 *  The canonical tree carries it (`$extensions.prism3.brands`), so whatever holds the tree can write CSS per brand. */
export const codeBrandsOf = (theme: Theme): CodeBrand[] | null => brandLayerOf(theme)?.brands.map(({ mode, modes }) => ({
  name: mode,
  modes: Object.fromEntries(APPEARANCES.flatMap((a) => {
    const held = modes ? modes[a] : a === 'light' || theme.modes.includes(a) ? a : undefined;
    return held === undefined ? [] : [[a, held]];
  })),
})) ?? null;

/** The internal modes an added brand resolves in, which never become Figma modes. Empty for a one-brand file. */
export const brandInternalModes = (theme: Theme): Set<string> => brandLayerOf(theme)?.internal ?? new Set();

/**
 * THE PATH RULE, in one place (Q-BL1 A, docs/47 §4.1): a twin sits at the brand root, then `brand`, then the appearance
 * for a color, then the path of the variable it feeds. `pds3/color/text/primary` in light → `pds3/brand/light/color/text/primary`;
 * `pds3/radius/md` → `pds3/brand/radius/md`; `pds3/core/font/family/body` → `pds3/brand/core/font/family/body`.
 */
export const brandTwinName = (root: string, name: string, appearance?: LayerAppearance): string => {
  const prefix = `${root}/`;
  if (!name.startsWith(prefix)) throw new Error(`emit-figma-brand: '${name}' does not start with the brand root '${root}'`);
  return [root, BRAND_SEGMENT, ...(appearance ? [appearance] : []), name.slice(prefix.length)].join('/');
};

/** What a mode holds for a variable, compared across brands: its alias and a wash's opacity, or its value when it has
 *  no alias. An aliased row's `value` is only the resolved fallback, which follows the alias. */
const held = (v: FigmaVar): string => JSON.stringify(v.alias ? [v.alias.name, v.aliasOpacity ?? null] : [v.value]);

/** A twin in one brand's mode: the source mode's value and alias, hidden and unscoped, with no code syntax. */
const twinRow = (name: string, feeds: FigmaVar, source: FigmaVar, root: string, appearance?: LayerAppearance): FigmaVar => ({
  name,
  resolvedType: feeds.resolvedType,
  scopes: [],
  description: figmaBrandTwinDescription(feeds.name.slice(root.length + 1), appearance),
  value: source.value,
  // A see-through color (an alias at an opacity) is held as its own literal, which already carries the alpha: a twin row
  // has no opacity of its own, and the bare alias would paint the solid fill (#5792).
  alias: source.aliasOpacity ? null : source.alias,
  hiddenFromPublishing: true,
});

/** A group of mode files that make one collection's emission (the three `core` files are three groups). */
export type CollectionGroup = { key: string; files: FigmaCollectionFile[] };

/**
 * Regroup an added brand's modes into the brand layer. `groups` are the variable collections as the per-collection
 * builders emit them (each group one collection's mode files, in order). Returns the groups with every internal brand
 * mode gone and each fed row aliasing its twin, plus the `brand` collection's files, one per brand. With no brand
 * record it returns `groups` unchanged and no brand files.
 */
export const applyBrandLayer = <S extends FigmaEffectStylesFile | undefined = undefined>(theme: Theme, groups: CollectionGroup[], shadow?: S): { groups: CollectionGroup[]; brand: FigmaCollectionFile[]; shadow: S } => {
  const layer = brandLayerOf(theme);
  if (!layer) return { groups, brand: [], shadow: shadow as S };
  const { root, brands, internal } = layer;
  const twins: Array<{ name: string; perBrand: FigmaVar[] }> = [];
  const byMode = (files: FigmaCollectionFile[], mode: string): FigmaCollectionFile | undefined => files.find((f) => f.$mode === mode);

  const out = groups.map(({ key, files }): CollectionGroup => {
    const collection = files[0]?.$collection;
    const touchesBrand = files.some((f) => internal.has(f.$mode));
    const kept = files.filter((f) => !internal.has(f.$mode));

    if (collection !== undefined && APPEARANCE_COLLECTIONS.includes(collection)) {
      const next = kept.map((f) => ({ ...f, variables: [...f.variables] }));
      for (const appearance of APPEARANCES) {
        const base = next.find((f) => f.$mode === appearance);
        if (!base) continue;
        // A brand with no mode for this appearance shows the file's own (`addBrandAsModes` adds one per appearance the
        // file has on, so this is a hand-written input's case only).
        const sources = brands.map((b) => (b.modes?.[appearance] ? byMode(files, b.modes[appearance]!) : undefined) ?? base);
        base.variables = base.variables.map((v, i) => {
          const per = sources.map((s) => s.variables[i]!);
          if (per.some((p) => p.name !== v.name)) throw new Error(`emit-figma-brand: ${collection}'s modes list '${v.name}' in different places`);
          // A wash follows its fill role, which is twinned. Where brands differ (one set its own solid dark status
          // background, #5792) the row takes a twin like any other, and drops the opacity the twin's value holds.
          if (v.aliasOpacity && per.every((p) => held(p) === held(v))) return v;
          const name = brandTwinName(root, v.name, appearance);
          twins.push({ name, perBrand: per.map((p) => twinRow(name, v, p, root, appearance)) });
          const { aliasOpacity: _opacity, ...row } = v;
          return { ...row, alias: { type: 'VARIABLE_ALIAS' as const, name } };
        });
      }
      return { key, files: next };
    }

    const isFont = files.some((f) => f.variables.some((v) => FAMILY_PATH.test(v.name.slice(root.length + 1))));
    if (!touchesBrand && !isFont) return { key, files };
    const base = byMode(files, 'Default');
    if (!base) throw new Error(`emit-figma-brand: ${collection} has a brand's mode but no Default mode to alias from`);
    const sources = brands.map((b) => {
      if (!b.modes) return base;
      const own = Object.values(b.modes).map((m) => byMode(files, m!)).filter((f): f is FigmaCollectionFile => !!f);
      // A brand's modes hold the same non-color settings (`brandTheme`), so its files here must agree.
      for (const f of own.slice(1)) {
        if (JSON.stringify(f.variables) !== JSON.stringify(own[0]!.variables))
          throw new Error(`emit-figma-brand: ${collection}'s '${own[0]!.$mode}' and '${f.$mode}' belong to one brand and differ`);
      }
      return own[0] ?? base;
    });
    const next = kept.map((f) => (f === base ? { ...f, variables: f.variables.map((v, i) => {
      const per = sources.map((s) => s.variables[i]!);
      if (per.some((p) => p.name !== v.name)) throw new Error(`emit-figma-brand: ${collection}'s modes list '${v.name}' in different places`);
      const family = FAMILY_PATH.test(v.name.slice(root.length + 1));
      if (!family && per.every((p) => held(p) === held(v))) return v;
      const name = brandTwinName(root, v.name);
      twins.push({ name, perBrand: per.map((p) => twinRow(name, v, p, root)) });
      return { ...v, alias: { type: 'VARIABLE_ALIAS' as const, name } };
    }) } : f));
    return { key, files: next };
  });

  // SHADOWS (#5278): each layer of the file's light, dark and HC dark sets binds its color and blur to twins; every set an added
  // brand's internal mode emitted leaves the file. A brand with no set of its own for an appearance shows the file's.
  let layeredShadow: FigmaEffectStylesFile | undefined;
  if (shadow) {
    const style = new Map(shadow.styles.map((st) => [st.name, st] as const));
    const internalSet = (name: string): boolean => [...internal].some((m) => name.startsWith(`shadow-${m}/`));
    const styles = shadow.styles.filter((st) => !internalSet(st.name)).map((st): FigmaEffectStyle => {
      const appearance = APPEARANCES.find((a) => SHADOW_SET[a] && st.name.startsWith(`${SHADOW_SET[a]}/`));
      if (!appearance) return st;
      const step = st.name.slice(SHADOW_SET[appearance]!.length + 1);
      const sources = brands.map((b) => (b.modes?.[appearance] ? style.get(`shadow-${b.modes[appearance]}/${step}`) : undefined) ?? st);
      for (const src of sources) {
        if (src.effects.length !== st.effects.length) throw new Error(`emit-figma-brand: '${src.name}' has ${src.effects.length} layers and '${st.name}' ${st.effects.length}; only a shadow's color and blur can differ between brands`);
      }
      return { ...st, effects: st.effects.map((e, i) => {
        if (e.type === 'BACKGROUND_BLUR') return e;
        const per = sources.map((src) => src.effects[i] as FigmaShadowEffect);
        const geometry = (x: FigmaShadowEffect): string => JSON.stringify([x.type, x.offset, x.spread, x.visible, x.blendMode]);
        for (const p of per) {
          if (geometry(p) !== geometry(e)) throw new Error(`emit-figma-brand: layer ${i + 1} of '${st.name}' differs between brands in more than its color and blur (${geometry(p)} against ${geometry(e)})`);
        }
        const path = `${root}/shadow/${step}/${i + 1}`;
        const colorName = brandTwinName(root, `${path}/color`, appearance), blurName = brandTwinName(root, `${path}/blur`, appearance);
        twins.push({ name: colorName, perBrand: per.map((p) => shadowTwinRow(colorName, 'COLOR', p.color, st.name, i + 1, 'color')) });
        twins.push({ name: blurName, perBrand: per.map((p) => shadowTwinRow(blurName, 'FLOAT', p.radius, st.name, i + 1, 'blur')) });
        return { ...e, boundVariables: { color: { type: 'VARIABLE_ALIAS' as const, name: colorName }, radius: { type: 'VARIABLE_ALIAS' as const, name: blurName } } };
      }) };
    });
    layeredShadow = { ...shadow, styles };
  }

  const brand: FigmaCollectionFile[] = brands.map((b, k) => ({
    $collection: BRAND_COLLECTION,
    $mode: b.mode,
    variables: twins.map((t) => t.perBrand[k]!),
  }));
  return { groups: out, brand, shadow: (layeredShadow ?? shadow) as S };
};

/** A shadow twin in one brand's mode (#5278): that brand's color or blur for one layer of one effect style, hidden and
 *  unscoped with no code syntax (§2.18), and no alias: a shadow's color is a literal, never a palette step. */
const shadowTwinRow = (name: string, resolvedType: 'COLOR' | 'FLOAT', value: FigmaVar['value'], style: string, layer: number, field: 'color' | 'blur'): FigmaVar => ({
  name,
  resolvedType,
  scopes: [],
  description: figmaBrandShadowTwinDescription(style, layer, field),
  value,
  alias: null,
  hiddenFromPublishing: true,
});
