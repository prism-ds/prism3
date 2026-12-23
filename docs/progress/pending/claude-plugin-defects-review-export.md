## (2026-12-22) — Start's file review marks your choice, its fields are Prism3's, and Export's Download bar sits at the foot (#5484)

**What changed.** Three plain defects from the plugin UI review. A chosen option on Start's file review draws the thick
selected edge the steps and value picker use. The review's color and font fields are the panel's own text fields, each
under its label. Export's body takes the page's height, so Download stays at the foot on every tab, on both hosts.

**Why / what a diff cannot show.** The chosen option was only `aria-pressed`, with no rule on it. The field rule set a
border and no ground or ink, so the browser's own showed, gray in dark. The labels need no new rule: a full-width field
wraps under its label once the label spans the card, so the three font fields share one column. Section `5484` of the
chrome suite holds all three. Q5484.2 (how the review should look) stays open; both of its options need these.
