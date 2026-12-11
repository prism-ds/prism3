/**
 * Prism3 engine — THE BRAND LAYER in the Figma emission (#4472 phase 5, `docs/47-brands-as-modes.md` §2.16–§2.18, §4).
 * PURE, node-free, so it can bundle wherever the other Figma builders do.
 *
 * A file with a second brand (any `customModes[].brand` record) gains one `brand` collection with one mode per brand,
 * named by `brandLayerModeName`: the file's own brand first (`prism3`), then each added brand in the order its modes are
 * declared. Today's collections keep their names, their variables and their bindings. What changes is where a value
 * comes from:
 *
 *   · `color` keeps only its appearance modes. In `light` and `dark` each role ALIASES its twin in `brand`, at
 *     `<root>/brand/<appearance>/color/…` (Q-BL1 A, §4.1: appearance first, then the path of the variable it feeds). The
 *     high-contrast modes, wireframe and any custom mode no brand owns are left exactly as they were (§2.17: high
 *     contrast per brand is phase 3). A tinted wash is not twinned: it aliases a fill role in `color`, which follows the
 *     brand already.
 *   · Every non-color collection keeps one mode where a brand used to add one. Its `Default` row aliases a twin at
 *     `<root>/brand/<path of the row>` when any brand's value differs from the file's own. `core/font/family/*` always
 *     has a twin (Q-BL2 A, §4.2: each brand's family name lives in `brand`, and the family aliases it, with no new `core`
 *     family variable). So a family that only a component binds, such as a button label's, follows the brand switch too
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
 * NOT HERE (later PRs, docs/47 §3): the plugin writer (creating the collection, the one-time conversion, the capacity
 * preflight), high contrast per brand, and binding a shadow's color and blur through `brand` (#4472's emission plan;
 * a brand's shadow still emits as its own effect-style set until then).
 */
import type { Theme } from './theme';
import type { FigmaCollectionFile, FigmaVar } from './emit-figma-color';
import { brandLayerModeName, brandModeSlug, type BrandAppearance } from './brand-mode';
import { figmaBrandTwinDescription } from './figma-description';

/** The collection the brand layer is. Owner decision 2026-11-26 Q6 A, kept by 2026-12-09 (§2.7, §2.16). */
export const BRAND_COLLECTION = 'brand';
/** The path segment every twin carries after the root. */
const BRAND_SEGMENT = 'brand';
/** The collections whose modes are appearances. Only these twin per appearance; every other collection is brand-wide. */
export const APPEARANCE_COLLECTIONS: readonly string[] = ['color'];
/** The appearances a brand holds today (a custom mode can be based on light or dark). */
const APPEARANCES: readonly BrandAppearance[] = ['light', 'dark'];
/** The family rows that always have a twin (Q-BL2 A). Matched on the root-less path. */
const FAMILY_PATH = /^core\/font\/family\//;

/** One brand in the layer: its mode name, and its internal per-appearance modes (absent for the file's own brand). */
export type LayerBrand = { mode: string; modes: Partial<Record<BrandAppearance, string>> | null };
export type BrandLayer = { root: string; brands: LayerBrand[]; internal: Set<string> };

/**
 * The brand layer a theme needs, or `null` for a file with one brand. Read only from `customModes[].brand`, which
 * `brandTheme` has already validated (a slug, never the file's own brand, one mode per appearance, the same levers).
 */
export const brandLayerOf = (theme: Theme): BrandLayer | null => {
  const owned = (theme.customModes ?? []).filter((c) => c.brand !== undefined);
  if (!owned.length) return null;
  const added = new Map<string, Partial<Record<BrandAppearance, string>>>();
  for (const c of owned) {
    const modes = added.get(c.brand!) ?? {};
    modes[c.base as BrandAppearance] = c.name;
    added.set(c.brand!, modes);
  }
  return {
    root: theme.root,
    brands: [
      { mode: brandLayerModeName({ slug: brandModeSlug(theme.id), isDefault: true }), modes: null },
      ...[...added].map(([slug, modes]) => ({ mode: brandLayerModeName({ slug, isDefault: false }), modes })),
    ],
    internal: new Set(owned.map((c) => c.name)),
  };
};

/** The internal modes an added brand resolves in, which never become Figma modes. Empty for a one-brand file. */
export const brandInternalModes = (theme: Theme): Set<string> => brandLayerOf(theme)?.internal ?? new Set();

/**
 * THE PATH RULE, in one place (Q-BL1 A, docs/47 §4.1): a twin sits at the brand root, then `brand`, then the appearance
 * for a color, then the path of the variable it feeds. `pds3/color/text/primary` in light → `pds3/brand/light/color/text/primary`;
 * `pds3/radius/md` → `pds3/brand/radius/md`; `pds3/core/font/family/body` → `pds3/brand/core/font/family/body`.
 */
export const brandTwinName = (root: string, name: string, appearance?: BrandAppearance): string => {
  const prefix = `${root}/`;
  if (!name.startsWith(prefix)) throw new Error(`emit-figma-brand: '${name}' does not start with the brand root '${root}'`);
  return [root, BRAND_SEGMENT, ...(appearance ? [appearance] : []), name.slice(prefix.length)].join('/');
};

/** What a mode holds for a variable, compared across brands: its alias and a wash's opacity, or its value when it has
 *  no alias. An aliased row's `value` is only the resolved fallback, which follows the alias. */
const held = (v: FigmaVar): string => JSON.stringify(v.alias ? [v.alias.name, v.aliasOpacity ?? null] : [v.value]);

/** A twin in one brand's mode: the source mode's value and alias, hidden and unscoped, with no code syntax. */
const twinRow = (name: string, feeds: FigmaVar, source: FigmaVar, root: string, appearance?: BrandAppearance): FigmaVar => ({
  name,
  resolvedType: feeds.resolvedType,
  scopes: [],
  description: figmaBrandTwinDescription(feeds.name.slice(root.length + 1), appearance),
  value: source.value,
  alias: source.alias,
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
export const applyBrandLayer = (theme: Theme, groups: CollectionGroup[]): { groups: CollectionGroup[]; brand: FigmaCollectionFile[] } => {
  const layer = brandLayerOf(theme);
  if (!layer) return { groups, brand: [] };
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
          if (v.aliasOpacity) {
            // A wash follows its fill role, which is twinned. One that differs between brands would need a twin of its own.
            if (per.some((p) => held(p) !== held(v))) throw new Error(`emit-figma-brand: the wash '${v.name}' differs between brands in ${appearance}`);
            return v;
          }
          const name = brandTwinName(root, v.name, appearance);
          twins.push({ name, perBrand: per.map((p) => twinRow(name, v, p, root, appearance)) });
          return { ...v, alias: { type: 'VARIABLE_ALIAS' as const, name } };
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

  const brand: FigmaCollectionFile[] = brands.map((b, k) => ({
    $collection: BRAND_COLLECTION,
    $mode: b.mode,
    variables: twins.map((t) => t.perBrand[k]!),
  }));
  return { groups: out, brand };
};
