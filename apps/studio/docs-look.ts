/**
 * THE LOOK OF PRISM3'S OWN DOCS (#5983, owner decision Q-DS1 B): what the Figma docs sheets and the docs site share, typed
 * by hand from the approved spec (design pass 3 on #5983). Two surfaces, one table:
 *
 *   · `apps/plugin/test-docs-parts.ts` holds the sheet parts (`apps/plugin/src/docs-parts.ts`) to it;
 *   · `apps/studio/test-docs-look.ts` holds the site's stylesheet (`docs/public/docs.css`) to it.
 *
 * So a title that changes size in the sheets, or a hairline that changes color on the site, fails by name until this
 * table and both surfaces agree. It imports nothing and neither surface reads it: a table built from either one could
 * only agree with it (docs/34). The site can't import it, being plain CSS; the plugin must not start to.
 *
 * `site` is the custom property that carries the role in `docs.css`, and null where no page draws it yet.
 * `sheet: false` marks a role the sheets don't have.
 *
 * Not held here: spacing, which the site takes from the scale at the step nearest the 2200 wide sheet's, and the parts the
 * sheets don't have (the rail, the drawer, code, the skip link).
 */
export const TYPE = {
  title: { px: 72, line: 76, weight: 700, site: '--title' },
  brand: { px: 24, line: 32, weight: 700, site: '--brand' },
  heading: { px: 20, line: 28, weight: 700, site: '--heading' },
  section: { px: 16, line: 24, weight: 700, site: '--section' },
  lede: { px: 18, line: 28, weight: 400, site: '--lede' },
  body: { px: 16, line: 26, weight: 400, site: '--body' },
  small: { px: 14, line: 22, weight: 400, site: '--small' },
  note: { px: 12, line: 16, weight: 400, site: '--note' },
  badge: { px: 12, line: 16, weight: 700, site: '--badge' },
  code: { px: 13, line: 22, weight: 400, site: '--code', sheet: false },
} as const;
export type TypeRole = keyof typeof TYPE;

/** The site's title on a narrower window: the widest window it takes effect at, then its size and line. */
export const TITLE_STEPS = [[1023, 56, 60], [520, 44, 48]] as const;

export const COLOR = {
  page: { token: 'color.background.primary', site: '--page' },
  ink: { token: 'color.text.primary', site: '--ink' },
  quiet: { token: 'color.text.secondary', site: '--quiet' },
  line: { token: 'color.border.primary', site: '--line' },
  stage: { token: 'color.foreground.primary', site: '--stage' },
  inversePage: { token: 'color.inverse.background.primary', site: '--inverse' },
  inverseQuiet: { token: 'color.inverse.text.secondary', site: '--on-inverse' },
  ok: { token: 'color.foreground.success-subtle', site: '--ok' },
  okInk: { token: 'color.text.success', site: '--on-ok' },
  bad: { token: 'color.foreground.danger-subtle', site: '--bad' },
  badInk: { token: 'color.text.danger', site: '--on-bad' },
  focus: { token: 'color.border.focus', site: '--focus', sheet: false },
  edge: { token: 'color.border.secondary', site: '--edge', sheet: false },
  raised: { token: 'color.foreground.raised', site: '--raised', sheet: false },
  scrim: { token: 'color.scrim.default', site: '--scrim', sheet: false },
} as const;
export type ColorRole = keyof typeof COLOR;
