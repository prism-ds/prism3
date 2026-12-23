## (2026-12-23) — The remap matcher: which role a value should be, and how often it is right (#5563)

**What changed.** `packages/engine/remap-match.ts` takes a value, what a layer uses it for and the modes in force on the layer, and returns the roles it could be, best first, as `exact`, `choose`, `near`, `none` or `bound`. It is pure and applies nothing. The proposal's questions 1 and 5 are settings (`MATCH_SETTINGS`): suggest, match or off; the limits; ask, first or old name. The defaults are the recommendations, and another answer changes one value.

**How often the first suggestion is right,** on three brand files (four brands) in light and dark, each written by the plugin's own Apply Theme: 93% when the value is the role's own, 86% when it is knocked off by a few units, 90% when the old variable's name is known too. On 30 colors from older products, within ΔE 5: 39% get a suggestion and all 35 are a role a person would accept. ΔE 8 answers 68% (58 of 61 acceptable) and ΔE 12 answers 92% (80 of 83).

**Read those numbers with care.** The lists of uses and of acceptable roles are typed in the test, and one rule was added after seeing them: an inverse role or a state is offered only for its exact value. Before it, 19 of 53 suggestions for the older products' colors were wrong, nearly all of them such a role. It is a rule about what those roles are, not about those colors, but no second set of files has checked it.

**What the real file showed.** 85 of the house brand's color values are stored as a color and a separate opacity (Figma's `{ color, opacity }`), not as one color or an alias. A fixture written by hand had none, and the matcher read those roles as having no value until it ran on an applied theme.

**Left out on purpose.** A shadow is matched only against one with the same number of layers. Text in another typeface has no match: that is a design decision.

**From the review.** Typed-in values found what the score table could not, because it has no text styles, white icons or half-pixel borders. Figma refuses to narrow the scopes of a motion timing, so timings carry every scope and were offered for borders and corners; a length now takes number variables only. A text difference was the largest of its parts, so one part off tied with two; the sum of the parts settles it. A black frame on a light page still has no good answer, which is an open question on #5563.
