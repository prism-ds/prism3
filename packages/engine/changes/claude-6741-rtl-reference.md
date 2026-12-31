---
engine: minor
---
The reference files an agent reads now name the right-to-left sets (#6741). A component that can have one carries
`rightToLeft` in `components.ai.json` and the component-defs export: the Figma set's name, and a note that code uses the
same component with `dir="rtl"`. `figma-conventions.json` names the set on each such component and explains the `rtl/`
and `_rtl/` prefixes. Component schema `prism3-component-defs/2.2`, component docs `prism3-component-docs/1.6`.
