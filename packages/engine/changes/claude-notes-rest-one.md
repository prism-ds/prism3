---
engine: minor
---
Notes on buttons, links, fields, choices, sliders and counters say what to do in code. No token, prop, variant or drawing changes.

- Buttons and toggles: the reason a control is inactive goes in visible text, the busy message goes in a `role="status"` region outside the button, and a long word breaks inside the button. The selected outline on Toggle button, Toggle icon button and Tag is a border on an `::after`, so the focus ring keeps `outline`.
- Link: an `aria-label` starts with the visible text and ends with "(opens in new tab)" where it applies. Sign-in button and Wallet button take the inverse focus ring on an inverse band.
- Fields: a form that shows its own messages takes `novalidate`. The required marker is `aria-hidden`. A disabled field is still readable by assistive tech. `dir="auto"` applies only while the field holds a value. No field claims WCAG 2.4.13. Textarea's counter speaks after a pause. In CodeInput, typing and pasting replace what is there.
- Choices: the switch thumb reverses in right-to-left text, and a waiting switch keeps focus. A waiting switch and a read-only checkbox, radio or switch cancel the click, or the native input still changes. Row descriptions stay out of the name, a disabled group disables each input, and read-only is set on the radio group. Segmented control gives way to a Select when it does not fit, and its note no longer describes an icon-only option, which the required label never allowed.
- Slider and Counter: stacked thumbs always move, steps count from the minimum, a typed entry is never rewritten while the field has focus, and read-only and disabled are exposed. In a list, a counter's value and announcement name the item.
- MCP: a `get_component` answer that would pass 25,000 characters now leaves out the motion before the brand's values, so `button-destructive` answers with its values again (#6284).
