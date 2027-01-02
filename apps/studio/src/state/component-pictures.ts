/**
 * THE COMPONENTS' PICTURES (#5484 round two, PR B): the slot a host puts its drawer in.
 *
 * A picture is drawn from a set's layout plan (`packages/engine/picture-plan.ts`), which needs the component
 * definitions. The plugin's iframe bundles them, so its entry PROVIDES a drawer here before the studio boots
 * (`apps/plugin/src/ui/component-pictures.ts`), the way it provides the catalog and the specs exporter. The web carries
 * no definition (`component-specs-export.ts`), so it provides none, and the page shows no picture there until the site
 * build makes them.
 *
 * WHICH MODES (owner, 2026-12-24): a card always shows the brand in light, and a component's details can switch between the
 * modes that brand has. Both follow the brand being worked on, and neither follows the tool's own theme.
 *
 * Types only from the engine: nothing here reaches a definition at run time.
 */
import type { BrandInput, Theme } from '@prism3/engine';
import { appearanceSegments, modeGroups, modeLabel } from './mode-label';

/** One brand's pictures. A coordinate is by the names Figma shows (`{ size: 'small' }`); what it leaves out takes the
 *  set's own sample. Null where the set has no such member. */
export type ComponentPictures = {
  html: (id: string, coord?: Readonly<Record<string, string>>) => string | null;
  axes: (id: string) => Readonly<Record<string, readonly string[]>>;
};
export type PictureDrawer = (input: BrandInput, theme: Theme) => ComponentPictures;

let drawer: PictureDrawer | null = null;
let kept: { readonly theme: Theme; readonly pictures: ComponentPictures } | null = null;

/** Called once by the plugin's iframe entry, before the studio evaluates. */
export const providePictures = (d: PictureDrawer): void => { drawer = d; kept = null; };

/** The brand's pictures, each drawn once and kept until the brand changes, or null where the host draws none. */
export const componentPictures = (input: BrandInput, theme: Theme): ComponentPictures | null => {
  if (!drawer) return null;
  if (kept?.theme !== theme) {
    const made = drawer(input, theme), drawn = new Map<string, string | null>();
    kept = {
      theme,
      pictures: {
        axes: made.axes,
        html: (id, coord = {}) => {
          const key = `${id} ${JSON.stringify(coord)}`;
          if (!drawn.has(key)) drawn.set(key, made.html(id, coord));
          return drawn.get(key)!;
        },
      },
    };
  }
  return kept.pictures;
};

/** The modes a picture can show, light first: those of the brand `current` belongs to, and only the ones it has. A brand
 *  with light alone answers with one, so there is nothing to switch. */
export const pictureModes = (
  modes: readonly string[], customModes: Theme['customModes'], current: string,
): readonly { readonly mode: string; readonly label: string }[] => {
  const groups = modeGroups(modes, customModes, '');
  const here = groups?.find((g) => g.modes.some((x) => x.mode === current)) ?? groups?.[0]
    ?? { brand: '', modes: modes.map((mode) => ({ mode, label: modeLabel(mode) })) };
  return appearanceSegments(here, customModes).flatMap((s) => (s.mode === null ? [] : [{ mode: s.mode, label: s.label }]));
};

/** The states a component's details draw side by side (Q-CP10 A), in this order, each where the set has it. The keys are
 *  the definitions' state names; the words are approved. Pending, filled and read-only are a set's own and stay in the file. */
export const PICTURE_STATES = [
  ['rest', 'Rest'], ['hover', 'Hover'], ['pressed', 'Pressed'], ['focus-visible', 'Focus'], ['disabled', 'Disabled'],
] as const;

/** The states one set has, of those above, or none where it has fewer than two: one picture of rest says it all. A state
 *  that can't be drawn stays in the list, and its box says so (`preview/picture.ts`). */
export const pictureStates = (p: ComponentPictures, id: string): readonly { readonly state: string; readonly label: string }[] => {
  let has: readonly string[] = [];
  // A set that can't be read at all has no states to list; the picture above them says it has none.
  try { has = p.axes(id).state ?? []; } catch (e) { console.warn(`picture: ${id}`, e); }
  const all = PICTURE_STATES.filter(([state]) => has.includes(state)).map(([state, label]) => ({ state, label }));
  return all.length > 1 ? all : [];
};
