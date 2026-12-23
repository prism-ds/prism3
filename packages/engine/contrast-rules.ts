/**
 * Prism3 engine — CONTRAST RULES THAT MORE THAN ONE COMPONENT NEEDS (#6038, #6039): what a control looks like in a contrast
 * theme (forced colors, such as Windows contrast themes), and which band an inverse control is for. Each is written once
 * here, and every def whose page needs it uses the constant, so the page, `components.ai.json` and the MCP show the same
 * words. `test.ts` holds which pages show each one.
 *
 * Tried in Chromium's emulation of a light and a dark contrast theme, not on Windows. The wording is DRAFT.
 */

/** Forced colors repaint every background with the page's, so a state shown by a fill alone is lost. */
export const CHECKED_IN_CONTRAST_THEMES = 'A contrast theme removes fills, so on and off can look the same. Under @media (forced-colors: active), draw a checked fill, the radio dot and the on track in Highlight, the check, the dash and the on thumb in HighlightText, and the off thumb and every edge in ButtonText. Draw a disabled control in GrayText, with its check, dash and on thumb in Canvas';

/** The browser grays a natively disabled control in forced colors; nothing grays an `aria-disabled` one. */
export const INACTIVE_IN_CONTRAST_THEMES = 'A contrast theme draws an `aria-disabled` control exactly like an enabled one. Under @media (forced-colors: active), set its text, icon and edge to GrayText';

/** A bar is a painted box, and a transparent border becomes visible, so the current page stops standing out. */
export const CURRENT_IN_CONTRAST_THEMES = 'A contrast theme hides the current page\'s mark. Under @media (forced-colors: active), draw its bar, underline or border in CanvasText, and any transparent border on the other items in Canvas';

/** #6039: measured on `foreground.brand` in every example brand, the inverse primary labels, link and ring are 1.15 to 1.92:1 in light and dark; a neutral label is 4.24 to 6.33:1. */
export const INVERSE_BAND = 'a band filled with inverse.background.primary, which is dark on a light page and light on a dark one';
export const NOT_ON_BRAND = 'Not for a band filled with foreground.brand: in light and dark, the focus ring, a link and most outline or text labels can fall below 2:1 there, and a neutral label below 4.5:1.';
