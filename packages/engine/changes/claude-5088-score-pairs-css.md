---
engine: patch
---
score_consumption's pairs read the CSS custom properties refs read (#5088): a pair side written as --<root>-…, the shipped --pds3-…, or either inside var() resolves to the token path it names and is scored as that path is. A property no CSS build writes stays unresolved. Before, a pair copied from an agent's own CSS came back unresolved, and the call vacuous when none resolved.
