---
engine: minor
token-contract: additive
---
A fifth spring, `soft`, which settles slowly and never bounces: `motion.spring.soft`, `motion.spring-duration.soft` and
`motion.spring-easing.soft` (#1756). Any motion preset can be pointed at it. A preset eased by a spring now ships its
combined `transition` value in the CSS, as the other presets do.
