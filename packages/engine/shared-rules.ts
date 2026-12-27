/**
 * Prism3 engine — BUILD RULES THAT MORE THAN ONE COMPONENT NEEDS (#6034, #6035, #6038). Each rule is written once here; every
 * def whose page needs it lists the constant in its `docs.implementation`, so the page, `components.ai.json` and the MCP
 * show the same words. A rule only one component needs stays in that def. `test.ts` holds which pages show each rule.
 *
 * Each was built from its words alone and tried in Chromium by keyboard, at 320 CSS px and through the accessibility tree.
 * The wording is DRAFT.
 */

/** HTML: a modal dialog makes the rest of the document inert, and inert content is not exposed to assistive technology. */
export const MODAL_LIVE_REGION = 'While a modal dialog is open the page behind it is inert: its live regions are silent, and neither F6 nor a press reaches anything there. Keep a live region inside the dialog, empty when it opens, and write messages into it. It is the dialog\'s message region, not the toast\'s';

/** #6035 (owner, 2026-12-26): a toast while a dialog is open shows above the scrim, in its usual place. */
export const TOAST_OVER_DIALOG = 'A toast shows above an open dialog\'s scrim, in its usual place on the screen: not in the panel, and without waiting. Give each modal `<dialog>` a toast region of its own, outside the panel: a `<section aria-label="Notifications" popover="manual">` holding an empty `role="status"`, shown with `showPopover()` right after `showModal()` and hidden with `hidePopover()` when it closes (left open, it draws under the scrim the next time). Clear the popover\'s default box and place it as the page\'s region. Move a showing toast into the top dialog\'s region, and on again when that dialog closes or is removed, without playing its entrance again';

/** #6638 (owner, 2026-12-27, A): a toast clears an open dialog's pinned footer. Raised, it lies over the end of the body, where
 *  scroll padding alone can't move the last field clear, so the second half goes with the first. */
export const TOAST_CLEARS_FOOTER = 'Where a toast in its usual place would overlap the open dialog\'s pinned footer, set its region\'s `offset` to the distance from the footer\'s top edge to the bottom of the window, so it sits one margin above the footer, in the same corner. Where the two wouldn\'t overlap, leave it. Check again when the window, the footer or the toast changes size';
export const TOAST_CLEARS_FOCUS = 'While a toast covers part of a dialog that scrolls (the body, or the whole panel in a window 480px tall or less), hold that part at its current height, and give its end the same padding and `scroll-padding-bottom`: what the toast covers, plus 16px. A control with focus can then scroll clear of the toast. If it was under the toast already, scroll it into view. Undo both when the toast closes';

/** #6035: which region a message goes to while a modal dialog is open. Every page that sends one to the app's region says it. */
export const DIALOG_MESSAGE_REGION = 'While a modal dialog is open, use the dialog\'s message region, not the toast\'s';

/** #3943 (owner, 2026-12-22, A): what is announced while focus stays put goes to one region. */
export const SHARED_STATUS_REGION = 'Announce through the one polite `role="status"` region the whole app shares, never a region of this component\'s own (Textarea\'s character count is the one exception). It is on the page and empty from app start; clear your message when it no longer applies. ' + DIALOG_MESSAGE_REGION;

/** HTML close requests: only canceling the `keydown` stops the browser closing a dialog or a popover. */
export const ESCAPE_INNERMOST = 'Escape acts on the innermost thing only. Where it clears a field, hides a tooltip or closes a menu, call `preventDefault()` on that keydown, or the dialog or popover around it closes too; `stopPropagation()` is not enough';

/** The other half of the rule above, for a host that a script closes: `preventDefault()` stops the browser, not a script. */
export const ESCAPE_ALREADY_USED = 'Where a script closes it on Escape, ignore a keydown whose `defaultPrevented` is true: something inside has already used that Escape';

/** WCAG 1.4.10 and 1.4.4. `anywhere`, not `break-word`: it also lets a flex or grid item shrink to fit. */
export const LONG_WORDS_BREAK = 'Set `overflow-wrap: anywhere` on the text, so a file name or an email address breaks instead of running out of its box or widening the page';

/** A natively disabled button drops the focus it holds. */
export const DISABLED_TAG_KEEPS_FOCUS = 'In a group, give a disabled tag `aria-disabled="true"`, not the native disabled attribute, which drops keyboard focus. It stays in the arrow order, ignores a press, Delete and Backspace, and takes GrayText for its text and edge in a contrast theme';

/** CSS Color Adjustment: forced colors drop `box-shadow` and repaint backgrounds, and draw a transparent line in a visible color. */
export const PANEL_EDGE = 'Give the panel a transparent edge, outline: 1px solid transparent; outline-offset: -1px. A contrast theme removes its fill and shadow, and draws that line in a visible color';

/** The same, for a value drawn as a filled bar. */
export const BAR_IN_CONTRAST_THEMES = 'A contrast theme removes fills, and the bar with them. Under @media (forced-colors: active), draw the filled part and any thumb in CanvasText, or GrayText when disabled, and outline the track with 1px of CanvasText';
