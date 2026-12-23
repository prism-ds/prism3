## (2026-12-23) — The four component notes that failed people worst say what to do (#6030, #6031, #6032)

**What changed.** The notes behind rows 1, 3, 7 and 8 of review 9 (#5976): a pending submit button that still submits, a radio group with no Tab stop, a custom Select that hides its value, and a card number that reverses in a right-to-left page. Wording is DRAFT, pre-approved. Nothing drawn in Figma changes.

**Each sentence was built before it was kept.** A scratch page in Chromium, driven by real mouse and key events and read through the accessibility tree:
- A submit button blocked only in its handler gave 5 submits for 5 presses. With the click canceled, 1. A link with `aria-disabled` followed Enter until its click was canceled.
- Canceling the click does not stop the handler: a blocked button still ran its action 3 times for a click, Enter and Space, and 0 times once the handler returned early.
- With the first option disabled, the old Tab rule skipped a custom radio group. Native radios reached the first enabled option in every case tried, a disabled checked option included. Home and End need both focus and a click: focus alone does not select a native radio.
- A labeled plain button exposed the name "Country" and no value. With `role="combobox"` it exposed the value "Germany". Without `type="button"` that combobox submitted its form on a click and on Enter; with it, never.
- `dir="ltr"` alone keeps the digits in order but moves the number to the left of the box, so the note also names `text-align: match-parent`.

**Where each sentence sits.** `get_component` serves props and not the accessibility block, so the button, card number and read-only Select rules are in prop descriptions, where an agent meets them. The radio and Select trigger rules replace the wrong sentence where it stood, in the accessibility block, so an agent on the MCP does not see them (#6038 owns publishing more).

**Left alone.** `anatomy.codeOnly` in `radio-group` still says "roving tabindex (the checked option at tabindex 0)". It is maintainer-only, and editing it moves the plan digest of every member, which this change must not do.
