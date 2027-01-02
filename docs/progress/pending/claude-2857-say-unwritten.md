## (2027-01-01) — The run says which motion gets no Figma style (#2857)

**Seen in real Figma (2027-01-01).** A slide's distance takes a number only, and `step` and `settle` get no style with nothing said.

**Change.** A summary line names the general patterns with no style because they only travel. The own-size miss no longer says "yet".

**Gate.** `apps/plugin/test-write-animation-styles.ts`: both lines typed. Mutation: the list of travel-only patterns left empty, and `#2857 the run says` fails by name.
