## (2026-12-03) — The tokens README names every face the token CSS asks for (#4826)

`@prism3/tokens`' "Load the faces yourself" section (#4818) named two faces. The shipped CSS asks for four: Inter
(body, label, caption, eyebrow) and JetBrains Mono (code) in every mode, Playfair Display (display, title) in every mode
but `brand-b`, and Clash Display (display, title) under `brand-b`. Clash Display is not on Google Fonts. The section is
now a table of face, roles, modes and where to get it; the Google Fonts link adds JetBrains Mono, and Clash Display is
self-hosted under the family name the CSS asks for. Google Fonts stays the PoC's loading approach (owner decision
2026-12-03). The new prose is a draft for the owner.

`check-readme-faces.mjs`, the third step of `check:package`, holds the table to the built CSS (docs/34): it follows each
`--pds3-core-font-family-<role>` in each block to its typeface's first family, never the engine input. Arms: [ASKED]
every (face, role, mode) both ways, [REACH] no other declaration references a typeface, [LINK] the link fetches
exactly the Google Fonts rows, [SELF] a self-hosted row names its CSS family. It does not check that a face really is
on Google Fonts; that needs the network. A brand whose code face is unnamed (main's #4851) drops the code rows from the
CSS, and the table must drop them with it.

From the #4821 review's nits: the ejected page's `color-scheme` rules are now read in both scheme passes of
`eject.ts`'s render check (the root with no `data-theme`, then with `dark` and `light`), against the README's rules
written out in the tool; and `renderCheck`'s local type is `SchemeRead`, no longer shadowing the exported `Mode`.
