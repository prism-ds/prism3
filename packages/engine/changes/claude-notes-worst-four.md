---
engine: minor
---
Four component notes that led to code people could not use now say what to do. No token, prop, variant or drawing changes.

- Button, Icon button, Flush icon button (every color), Toggle button, Toggle icon button and Sign-in button: a pending or inactive button sets `aria-disabled`, which blocks nothing by itself, so the note on the press handler says to cancel the click with `event.preventDefault()` and, on the first three, not to call the action. Before, a submit button built from the note submitted again on each press.
- Radio.Group and Radio.Row: use native radios that share a name, with no `tabindex`. A custom radio's Tab stop skips disabled options. Before, a group whose first option was disabled could not be reached by keyboard.
- Select: the trigger is a native `<select>` or a `<button type="button" role="combobox">`, never a plain button, which loses the chosen value to its label. A read-only select is the same combobox button, with a hidden input that submits the value.
- CardNumberField: set `dir="ltr"` on the input, so the number keeps its order in a right-to-left page.
