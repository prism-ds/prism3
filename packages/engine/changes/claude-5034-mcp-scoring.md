---
engine: minor
---
score_consumption scores a CSS custom property against the names a CSS build defines (#5091). A `spring` token, such as `motion.spring.snappy`, is in the token tree but in no CSS build, because no CSS property holds its damping and stiffness. So `var(--pds3-motion-spring-snappy)` used to score as a real name and was undefined in a browser. It now scores as invented, and a suggestion for an invented CSS ref is drawn only from names the CSS defines. The spring's `linear()` curve, `--pds3-motion-spring-easing-snappy`, still scores as real, and so does the dotted path `motion.spring.snappy`, since the tree has it. The result's fields are unchanged.
