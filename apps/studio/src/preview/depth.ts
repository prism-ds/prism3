/**
 * Depth's preview section, drawn in the Shape & depth preview (UI redesign S9.2; concept v6's V4). #4571 (owner decision
 * Q-ME3 A) moved its Motion section to the Motion tab's own preview (`preview/motion.ts`); #4812 (owner decisions,
 * 2026-12-02) merged Depth into Shape's tab, so this module mounts no page: `preview/shape.ts` draws its section.
 *
 * WHAT IT SHOWS, in the legacy Style guide's markup (owner direction for the domain previews, as Type's): one section,
 * headed and described as the lever section it pairs with (Q23; Shadow tint's edits reveal it too, `PREVIEW_HEADING`).
 * **Elevation**: the seven shadows, xs to 2xl and `inset` set apart, each a card in the brand's page color with its
 * token and CSS; then the shadow color at full strength and as painted (owner decision D7 A). All of it in the previewed
 * mode only. The page grounds it and gives it the levers panel's gray, as its other sections (`preview/shape.ts`).
 */
import { rp, theme } from '../state/store';
import { shadowRampSection, shadowTintSection } from './sections/index';
import { palSection, type SgCtx } from './sections/kit';

/** The preview's own copy. APPROVED (owner, 2026-10-04) unless marked DRAFT; the DRAFT strings are in the S9.2
 *  fragment's "Copy for owner approval" block. */
export const DEPTH_PREVIEW_COPY = {
  shadowsTitle: 'Shadows',                                            // DRAFT (concept v6's board title)
  color: {
    title: 'Shadow color',                                            // DRAFT
    full: 'Full strength',                                            // DRAFT
    painted: 'As painted, 12%',                                       // DRAFT
    note: 'Shadows use this color at 10–14% opacity, so the hue looks subtler than the swatch.',
    paintedDark: 'As painted, 30%',                                   // DRAFT (#5792)
    noteDark: 'In dark, shadows use this color at 25–35% opacity.',   // DRAFT (#5792)
  },
} as const;

/** The Elevation section for the mode `cur`, headed and described as its lever section (`copy`, Q23). */
export const elevationSection = (c: SgCtx, cur: string, copy: { title: string; desc: string }): HTMLElement => {
  const C = DEPTH_PREVIEW_COPY;
  const e = palSection(copy.title, copy.desc);
  e.append(shadowRampSection(c, rp.shadows, cur, { title: C.shadowsTitle }), shadowTintSection(theme.shadow, cur, C.color));
  return e;
};
