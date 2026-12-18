## (2026-12-18) — Usage panels copy and the code-family note, as approved (#4805)

**What changed.** The owner approved three drafts on #4805 (decision comment 7839582586, drafts in 7826432541), and this PR applies them as written:
- **U1:** the Usage panels card's description (`DOCS_COPY.panelsDesc`) is now "Usage notes beside each component set, drawn by Update file once you add them." It was 251 characters and is now 78.
- **U2:** the not-added line (`DOCS_COPY.panelsNotAddedDrawn`) is now "Update file draws no new panels until you add them. The N already drawn stay." It drops the Clean up pointer.
- **N1:** the note under Type's Apply to all (`TYPE_COPY.allNote`) is now "Code is not changed." "Apply to all" still leaves code out (`BULK_CATS`). The old line, "Code keeps its own font family.", implied a code family exists, and since #4851 most brands ship none.

The panels' empty and add lines are kept, as the drafts said.

**Pins.** `apps/studio/test-chrome.mjs` types the three strings from the decision (`TYPE_ALL_NOTE`, `PANELS_COPY`) and checks them on the rendered page:
- `#4805 U1` reads the card's description;
- the existing Q3137.7 check now reads U2;
- `#4805 N1` reads the note beside Apply to all, on both hosts.

Restoring any old string fails its check by name.
