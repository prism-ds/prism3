## (2026-12-23) — shadcn, Tailwind and the MCP per brand (#4472)

**What changed.** The shadcn/ui and Tailwind themes answer the token CSS's `data-brand`, and `theme_brand` and `export_theme` take `brands`. Phase 3 plan, PR 7; the record is docs/47 §3 step 8. One brand ships the same bytes everywhere.

- **The mode is shadcn's, not ours.** Dark starts at `.dark` and nothing ends it, because a component's `dark:` classes match anything under it. So brand has a "nearest" and dark only has an "above". The theme does not add a `.light`: the colors would switch and the `dark:` classes would not (Q-WB1, asked on #4472, built as recommended).
- **Tailwind inlines.** Under `@theme inline`, `rounded-md` holds the radius itself, so no later rule can change it. Rows that differ between brands read `--<key>-value`, the shape #4309 chose for shadows. Rows that don't differ stay literals, so Prism3's `@theme` block didn't move at all.
- **Checked with the real tools before building:** `shadcn add` (4.23.0) merges nested `@scope` rules into a project's CSS, and the Tailwind CLI passes them through, minified too.
- **The proof is one page with all three files.** `lint-brand-css.ts` [THEME] compiles both themes in stock Tailwind, nests brand and dark, and compares each utility with the token CSS's own name for the role. The two builds share no code.
- **Brand B's shadcn contrast was never measured.** It is now. It misses the same five pairs every other brand does, recorded under the same decisions (Q2997.8 A, #4387).
- **`contracts.failures` was declared as strings** and has been objects since #4200. A client that checks `outputSchema` would have refused any result with a failure. The declaration is fixed here because these objects gain two fields.
- **From #5964's review:** the joined token CSS puts its brand rules together at the end, so gzip sees that each is nearly the last one again: 185 to 179 KB.
