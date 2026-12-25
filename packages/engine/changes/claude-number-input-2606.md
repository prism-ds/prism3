---
engine: minor
component-contract: additive
---
New component (#2606): NumberInput, a form field for typing any number, with a minus and a plus button inside its trailing end. It has TextField's label, message, statuses, sizes and focus edge. `showSteppers` turns the buttons off, a read-only field has none, and `prefix` and `suffix` draw a unit beside the number. `min`, `max`, `step`, `largeStep` and `formatOptions` match Slider's. In Figma that is 84 variants, and no existing component's variants change. The component schema lets a switch sit on a part that some states leave out, and adds `hostInkStates`, the states at which a host's ink reaches a nested button. TextField, Counter and Slider now send people to NumberInput by name. No token name moves.
