/**
 * WHICH SETS THE CANVAS DRAWS A SCRIM BEHIND (#2609), in a module of its own that imports nothing at run time, so the
 * panel's queue reads the same entries the draw does (#6675): `canvas-furniture.ts` draws from them, and `build-queue.ts`
 * builds Scrim before each queued set named here. A set added here is ordered with no second list to edit.
 *
 * SCRIM COMES ALONG (#6744, owner decision 2026-12-27, A). Adding one of these to a file with no Scrim adds Scrim first, as
 * a set it nests is added (`drawnOver`). It isn't a nested set: no Dialog holds a Scrim, so it stays out of the plans and
 * of the catalog's `nests`, which is what "Contains" lists. `drawnOver` is read beside the nests by the two walks that say
 * what a build adds first: the plugin's (`missingDependencies`, `build-deps.ts`) and the panel's (`addsFirst`,
 * `component-groups.ts`).
 */

/** How far the backdrop reaches past the inverse members on every side, in px: half the grid's 24px gap, so it
 *  never reaches the neighboring default row. HELD FOR THE OWNER. */
export const BACKDROP_PAD = 12;

/** THE SCRIM BEHIND A DIALOG EXAMPLE (#5436, owner decision 1 on the Scrim wireframe): the Scrim component, built from
 *  its def and named by its id like every Prism3 component, in place of the retired `_scrim-backdrop` template. Its fill
 *  is the def's binding, `color/scrim/default`, so the furniture binds nothing itself. */
export const SCRIM_DEF = 'scrim';

/**
 * THE SCRIM BEHIND EACH EXAMPLE (#2609, owner decisions Q303.2 A and Q303.3 A). A Dialog is the panel alone; the
 * modal backdrop, `color.scrim.default`, is drawn here, one Scrim instance (`SCRIM_DEF`, #5436) behind each member, keyed by
 * the def's placement value. Each entry is how far the scrim reaches past the member on each side, `[top, right,
 * bottom, left]` in px: a centered panel floats with scrim all round; a bottom sheet sits on the screen's bottom edge
 * at its full width, so the scrim shows above it only; an end panel (#2877) sits on the screen's end edge at its full
 * height, so the scrim shows on its start side only, the left on this left-to-right canvas. A full-screen dialog covers the page and has no visible
 * backdrop (Q303.8), so it has no entry. Every reach is at most half the grid's 24px gap, `BACKDROP_PAD`, so a
 * scrim never reaches the neighboring member's. HELD FOR THE OWNER, every number here.
 */
export const SCRIM_BACKDROPS: Readonly<Record<string, { axis: string; reach: Readonly<Record<string, readonly [number, number, number, number]>> }>> = {
  dialog: { axis: 'placement', reach: { center: [BACKDROP_PAD, BACKDROP_PAD, BACKDROP_PAD, BACKDROP_PAD], bottom: [BACKDROP_PAD, 0, 0, 0], end: [0, 0, 0, BACKDROP_PAD] } },
};

/** Scrim's name in a file built before #6201: `earlierLoneName(SCRIM_DEF)`, written out so the panel doesn't carry the module
 *  that makes it (`member-baseline.ts`). `test-scrim-order.ts` holds the two equal. */
export const EARLIER_SCRIM = 'scrim/Component';

/** The sets a build of `id` adds first because the canvas draws them behind it: Scrim, for each set named above. */
export const drawnOver = (id: string): readonly string[] => (SCRIM_BACKDROPS[id] ? [SCRIM_DEF] : []);
