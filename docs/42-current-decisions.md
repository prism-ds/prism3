# 42 — Current decisions index

> One row per live decision — what was decided, when, and which doc § owns it. The individual docs
> stay the record; this file is the router. See #886 for why this exists and why it is an index
> rather than a fifth vision document.

---

## Why this file, and why not a vision document

Prose staleness in this repo is caught by four gates, and their combined scope is narrow: a stale
**path** (`lint-layout-claims.ts`), an expired **advisory window** (`lint-advisory-expiry.ts`), the
**gate list** drifting (`lint-doc-gates.ts`), a shipped **skill** making a false claim
(`lint-skills.ts`). **Nothing anywhere catches a decision superseded by a later decision.** That was
caught by convention — the repo marks superseded claims (`**Corrected 2026-08-12**`, `**Re-cut**`,
retained superseded-text blocks) rather than deleting them — which works where an author remembers and
is invisible where one doesn't.

The instinct is a single vision doc. That is the wrong shape and the corpus already proved it: three
documents claimed north-star status (`07-e2e-journey`, `11-multi-brand-vision`,
`35-naming-and-packaging`), all three went eight days without a touch while `19` §3's platform
reversal, `38` Arc 4's re-cut, and docs 39/40/41 landed around them. A vision doc restates content that
lives elsewhere, which makes it the fastest artifact in the repo to go stale **and** the one least
amenable to a gate — its claims are prose about intent, not checkable references. A fourth would
freeze like the first three.

**An index is pointers, and pointers are checkable.** `lint-layout-claims.ts` already proves the
pattern for paths — a claimed path must resolve, and a real directory must be described, **both
directions**. The same shape applies here: every decision named below must resolve to a real doc
section that exists, and every doc section marked as recording a decision must appear below. The
second arm is the one that does the work and the one it is tempting to skip — without it this file
silently narrows to whatever someone remembered to add, reports clean, and becomes exactly the
artifact it was built to replace (`docs/34` shape 9).

## The convention

A decision-recording section is a heading — any level from `##` to `####` — matching:

```
Decided (YYYY-MM-DD, #NNN): <title>
```

or, where no single issue owns it, `Decided (YYYY-MM-DD): <title>`. The date and (where present) the
issue number are part of the heading text itself, not metadata beside it, so the gate's detector needs
nothing but the heading. A question id or a slice name goes at the end of the title (`… (Q378)`); any other
heading that opens with "Decided" fails the gate (#1165). `docs/28` §5.1 and §5.2 are the original two instances this convention is
lifted from verbatim.

**Heading-level, not inline.** An inline `**Decision: ...**` paragraph reads fine but is not a
section a reader can be routed to and is not reliably distinguishable from ordinary bold emphasis at
scale — the same scope-vs-promise gap `lint-doc-gates.ts` (#704) hit checking a whole file instead of
a declared region. A handful of decisions predate this convention and are still written inline:
`docs/07-e2e-journey.md` (two), `docs/20-interactive-color-system.md` §5, `docs/23-dashboard-ia-and-component-system.md`,
`docs/35-naming-and-packaging.md`. **Named here as a known, visible gap rather than migrated
silently** — the friction of a real decision not yet indexable is the feature (same posture
`lint-payload-manifest.ts` and `lint-schema-classification.ts` take: a file not yet classified fails
loudly rather than being defaulted in or out).

`docs/00-progress.md` is exempt by genre, the same exemption `lint-layout-claims.ts` and
`lint-advisory-expiry.ts` grant it: its dated entries describe the repo as it was at the time, so a
decision recorded there is correct prose forever and is not this file's subject — the *topic* doc is.

## The index

| decision | date | doc § | issue |
|---|---|---|---|
| `anatomy` nests inside `ComponentDef` | 2026-08-12 | `docs/28-component-anatomy-schema.md` §5.6 | #739 |
| Paint keys are declared by the def, as templates | 2026-08-13 | `docs/28-component-anatomy-schema.md` §5.1 | #758 |
| The engine's rung names are the API, and the default is `md` | 2026-08-14 | `docs/28-component-anatomy-schema.md` §5.2 | #756 |
| Inverse surface-context: cascade to publish, surface as its own Figma collection *(superseded in part by §9.8 — the collection stays, the axis goes)* | 2026-08-20 | `docs/20-interactive-color-system.md` §9.1 | #871 |
| Normalize `on-inverse` and `-inverse` to `.inverse.` *(superseded by §9.9 — one segment, but it left the marker at three depths)* | 2026-08-21 | `docs/20-interactive-color-system.md` §9.2 | #891 |
| A colour control's range is decided case-by-case, not by one universal rule | 2026-08-21 | `docs/20-interactive-color-system.md` §9.3 | #894 |
| `docs/34` holds the diagnosis; `CLAUDE.md` holds a countermeasure only when it's unhookable and statable in one clause | 2026-08-22 | `docs/43-agent-instruction-surface.md` | #922 |
| The inverse surface-context is not optional — the `inverse` lever is removed | 2026-08-23 | `docs/20-interactive-color-system.md` §9.4 | #895 |
| A ground is declared, not overridden | 2026-08-23 | `docs/20-interactive-color-system.md` §9.5 | #956 |
| `against` means one thing; a wash declares that it is one | 2026-08-23 | `docs/20-interactive-color-system.md` §9.6 | #963 |
| Overriding a ground re-derives its dependents' ratios; their values stay, and say so | 2026-08-23 | `docs/20-interactive-color-system.md` §9.7 | #964 |
| A materialization rename is recorded as a rule; the emission diff forces the rule to exist | 2026-08-25 | `docs/44-materialization-renames.md` §5 | #1032 |
| The media veil is its own family, `color.veil.*`, and it is appearance-invariant | 2026-08-25 | `docs/20-interactive-color-system.md` §8.1 | #1030 |
| `outlineInteraction` keeps its `none` and `solid-tint` settings, and `interactive.*.overlay.*` is brand-dependent | 2026-08-27 | `docs/30-versioning-and-compatibility.md` | #957 |
| `typography.displayCeiling` keeps capping the display ramp, and the rungs above the lowest are brand-dependent | 2026-08-27 | `docs/30-versioning-and-compatibility.md` | #957 |
| Inverse is name-encoded and bounded — the `inverse` mode comes off the pointer collection | 2026-08-28 | `docs/20-interactive-color-system.md` §9.8 | #1133 |
| One top-level `inverse.` group — `inverse(X) = inverse.` + X — and `on-` takes a ground, never a role or a rank | 2026-08-28 | `docs/20-interactive-color-system.md` §9.9 | #1140 |
| ONE `color` collection — the pointer tier is deleted and the values take the short name — and the roles are written in reading order with `inverse` last *(supersedes #1135 and #1136)* | 2026-08-29 | `docs/20-interactive-color-system.md` §9.10 | #1148 + #1150 |
| The inverse-context axis is `surface` everywhere (projected `surface=default`/`surface=inverse`), its inverse paint is the projector's `color.*` → `color.inverse.*` rewrite, and a host drives a nested component's `surface` by name (`follow`); `focus-ring`'s `color` axis is renamed and `color` leaves `VARIANT_AXES` | 2026-08-29 | `docs/20-interactive-color-system.md` §9.11 | #1134 |
| The ENGINE surface is everything a consumer can observe — emitted trees AND the projected component surface; `out/` movement is one trigger, not the definition | 2026-09-02 | `docs/30-versioning-and-compatibility.md` | #1252 |
| the rungs are named for intensity, not for the floor they clear | 2026-09-07 | `docs/20-interactive-color-system.md` §8.2 | #1317 |
| Prism 2 is an input, not an authority — shipped component metadata is written for machine readers and cites no provenance | 2026-09-24 | `docs/28-component-anatomy-schema.md` §5.3 | #1623 |
| a brand that narrows `typography.weights` drops the styles for the weights it doesn't use, and those paths are brand-dependent | 2026-09-24 | `docs/30-versioning-and-compatibility.md` | #1632 |
| every type category keeps a weight, label keeps `emphasis`, and eyebrow and code may swap theirs | 2026-09-26 | `docs/30-versioning-and-compatibility.md` | #1639 |
| body and caption keep `default`, the same way label keeps `emphasis` | 2026-09-26 | `docs/30-versioning-and-compatibility.md` | #1681 |
| size is for size, space is for space — a component states its own spacing, and density moves it one step | 2026-09-29 | `docs/28-component-anatomy-schema.md` §5.4 | — |
| no gap goes below 4px at any density | 2026-09-29 | `docs/28-component-anatomy-schema.md` §5.4.1 | — |
| the density step rule stands as written | 2026-09-29 | `docs/28-component-anatomy-schema.md` §5.4.2 | — |
| per-mode density changes heights only | 2026-09-29 | `docs/28-component-anatomy-schema.md` §5.4.3 | — |
| a dismissible tag's label row takes a fixed 4px inset, and the gap floor holds the distance the eye reads | 2026-09-29 | `docs/28-component-anatomy-schema.md` §5.4.4 | — |
| the field label's name hugs its text and wraps at a max width, so the required marker follows it *(changes #1757's decision 2, "the label wraps at field width")* | 2026-09-30 | `docs/28-component-anatomy-schema.md` §5.5 | #1762 |
| the style guide documents every color collection — primitives on Primitive tokens, roles on Semantic tokens — with modes side by side, a bound swatch drawn on its ground, a contrast column from the engine's contract, in-place reruns that delete a superseded table only when it is unedited, and cell components built or adopted on File Components *(superseded in part on 2026-12-22, below: semantic colors are sheets, in Light and Dark)* | 2026-09-28 | `docs/45-style-guide-generator.md` §2 | #259 |
| each style-guide table's header matches its table's width, not the page, and the grid follows the owner's examples — HUG tracks 2px apart, every text cell FILL, text on one line, and a specimen chosen by role that sits on a ground only where it must (none on a palette row, where the swatch fills its cell) — so a table dragged wider reflows; one style-guide run at a time, a second refused | 2026-09-29 | `docs/45-style-guide-generator.md` §2 | #259 |
| a style-guide table can lead with an editable Name column on every table type, its default the token's path humanized ("Text Primary"), a designer's edit kept on rerun and never counted as an edit to the table | 2026-09-29 | `docs/45-style-guide-generator.md` §2 | #259 |
| style-guide tables flow left to right on their page, each token category (color, dimension, font variables, text styles) starting a new row | 2026-09-29 | `docs/45-style-guide-generator.md` §2 | #259 |
| a style-guide row is one token type drawn (the font kinds together), 160px apart; the radius swatch shows one rounded corner through a clip, all four of its inner shape's corners bound; the later-phase note names "shadow and effect" and "other number or string"; a palette swatch fills its cell with an 80px floor | 2026-09-29 | `docs/45-style-guide-generator.md` §2 | #259 |
| *(the bracket on request superseded 2026-12-31: a sheet draws a bar, and the option is gone, #4882 Q-DX6 A)* a style-guide run draws one spacing style for every dimension row, the filled bar by default and the bracket on request, never chosen by role; REM prints in its own column after the base value, never in the value's cell | 2026-09-29 | `docs/45-style-guide-generator.md` §2 | #259 |
| *(`pixels` is refused by name since 2026-12-31, #4882)* a style guide has no Pixels option: the base value always prints, and an older agent-link caller's `pixels` is accepted and ignored, named in the run's notes; a text style's letter spacing and paragraph spacing each get a REM column beside them, a length in px converting and a letter spacing stored as a percentage reading "—" | 2026-09-30 | `docs/45-style-guide-generator.md` §2 | #259 |
| a style-guide spacing specimen's example frame rests 0.01 wide with no padding, since an instance's layer never hugs narrower than its main; a zero value's specimen is hidden and counts as drawn; every padding bind is followed by FIXED, then HUG, so a value smaller than the frame's last width still takes it | 2026-09-30 | `docs/45-style-guide-generator.md` §2 | #259 |
| a PR declares the engine bump in a change note, and a fold assigns one version per batch | 2026-09-30 | `docs/30-versioning-and-compatibility.md` | #1807 |
| never detach a Prism3 component to match a design; place it attached and file the differences | 2026-10-06 | `docs/46-never-detach.md` | #2259 |
| emit a conforming DTCG projection beside the canonical `$extensions` tree, so Style Dictionary is a consumability gate rather than a dependency *(decided 2026-08-07; indexed 2026-10-09, after `19` §9 had described it as open for two months — the first code-layer decision in this table)* | 2026-08-07 | `docs/19-code-library-and-dx.md` §9 | #609 |
| the style guide's guides are grouped into titled sections, and each inverse family sits under its default (Q378) *(superseded in part on 2026-10-19, below: the inverse guides are no longer a second row in Semantic colors; they have their own group, Inverse colors)* | 2026-10-16 | `docs/45-style-guide-generator.md` | #2801 |
| inverse guides are paired inside a group the designer made, and a table the generator no longer draws is offered for removal, never removed silently (Q412 A; the inverse pairing was superseded on 2026-10-19, below) | 2026-10-18 | `docs/45-style-guide-generator.md` | #2816 |
| Inverse colors is its own group below Semantic colors, column-aligned; a group the style-guide generator draws or rearranges is never clipped and never overlaps the frames below it (Q423 A, after the first real run of #2818) *(superseded in part on 2026-12-22, below: Inverse color is a sheet beside Color, and nothing is column-aligned)* | 2026-10-19 | `docs/45-style-guide-generator.md` | — |
| the effect-style and gradient-style tables each sit in a group frame of their own, Effect styles and Gradient styles, stacked last on the semantic page; an effect specimen sits at its header's x in every row, its shadow overflowing the cell | 2026-10-28 | `docs/45-style-guide-generator.md` | #3135 |
| a brand's own glass roles are brand-dependent | 2026-10-27 | `docs/30-versioning-and-compatibility.md` | #3073 |
| the opaque outline hover fill is brand-dependent | 2026-10-27 | `docs/30-versioning-and-compatibility.md` | #3071 |
| grid styles and containers are drawn on their own Grids & layouts page (Q3171.1–7, all A) | 2026-10-30 | `docs/45-style-guide-generator.md` | #3171 |
| the semantic colors are three sheets (Color, Interactive color, Inverse color) drawn from the shared Docs parts: Light and Dark only, on the brand's own page color, one instance a row; an earlier table is replaced where nobody changed it and kept whole in Earlier docs where someone did | 2026-12-22 | `docs/45-style-guide-generator.md` §2 | #4488 |
| every style guide is a sheet: Palettes, Dimensions and Fonts with the primitives; Overlays (scrim and veil), Type (Arabic in the same row as Latin), Space and size, Shape and depth, and Motion after the color sheets; one sheet for grids; the table drawing is gone | 2026-12-22 | `docs/45-style-guide-generator.md` | #4488 |
| a Modes sheet shows every color role in every mode and brand, where a file has more than Light and Dark or more than one brand; roles that differ between brands come first; ten columns to a row | 2026-12-22 | `docs/45-style-guide-generator.md` | #4488 |
| a redrawn row keeps the notes and links on it | 2026-12-24 | `docs/45-style-guide-generator.md` | #6524 |
| a style guide sheet has two notes under its header, How to choose and Watch for, and no side column, so it is 1720 wide; How to read these is one card, first on Semantic tokens; what a person wrote in the column is kept under the notes | 2026-12-26 | `docs/45-style-guide-generator.md` | #3928 |
| a section somebody typed on is kept whole | 2026-12-29 | `docs/45-style-guide-generator.md` | #6896 |
| the reference brand's secondary text is fitted on the page (Q-TXT1 A: `secondaryTextGround: page`, light and dark only) | 2026-10-31 | `docs/06-surface-and-content-color-model.md` | #3221 |
| the code POC's arm 1 ships `@prism3/web-components` and `@prism3/css` (Q83 A, Q87 A) | 2026-11-07 | `docs/35-naming-and-packaging.md` §9.1 | #3408 |
| the class and custom-element prefix is `p3-` (Q97 A); the CSS custom-property prefix (Q98) is still open | 2026-11-07 | `docs/35-naming-and-packaging.md` §9.2 | #3408 |
| `packages/tokens` also builds a shippable token output, beside its consumability gate (Q99 A) | 2026-11-07 | `docs/35-naming-and-packaging.md` §9.3 | #3408 |
| CSS custom properties keep stock Style Dictionary's `--pds3-` prefix (Q98 A) | 2026-11-07 | `docs/35-naming-and-packaging.md` §9.4 | #3408 |
| the shipped token CSS takes stock Style Dictionary's seconds and unrounded alphas; the engine's DTCG stays in ms (C1) | 2026-12-21 | `docs/35-naming-and-packaging.md` §9.5 | #5202 |
| primitives keep their two homes (`core.*`, and top level for motion and opacity); the `.ai.json` `primitives` tier says which leaves are primitives (#4163 A) | 2026-11-19 | `docs/35-naming-and-packaging.md` §10.1 | #4163 |
| the code POC's behavior is native HTML plus a small script (Q86 A); tranche 4's behavior question is decided in §7.2 | 2026-11-07 | `docs/41-internal-and-ejected.md` §7.1 | #3408 |
| arm 1's packages are generated from the defs export, and a parity gate checks them (Q96 A) | 2026-11-07 | `docs/19-code-library-and-dx.md` §10.1 | #3408 |
| `password-field` is in the POC as a third top-level component (Q100 A) | 2026-11-07 | `docs/19-code-library-and-dx.md` §10.2 | #3408 |
| Prism3 never renames a mode in a built file, custom modes included (Q172 A) *(superseded in part by #5828 — an added mode renamed in the panel is renamed in place; `docs/47` §4.12)* | 2026-11-11 | `docs/44-materialization-renames.md` §9.1 | #1040 |
| text, effect and gradient styles carry a rename record; the plugin renames the existing style in place (Q173 A) | 2026-11-11 | `docs/44-materialization-renames.md` §10.1 | #1040 |
| the fold runs from a bot, and live output carries a build identity beside the version (R1) | 2026-11-12 | `docs/30-versioning-and-compatibility.md` | #3698 |
| a PR declares the class of a contract change, and the fold assigns each contract one number per release (choice 2 B) | 2026-12-23 | `docs/30-versioning-and-compatibility.md` | #5976 |
| plain HTML/CSS ships a written behavior contract per interactive component, and web components carry their own behavior (Q-BH1 A) | 2026-11-18 | `docs/41-internal-and-ejected.md` §7.2 | #2454 |
| the scrim's steps are declared taste, not a derivation | 2026-11-18 | `docs/20-interactive-color-system.md` §8.3 | #1043 |
| a hero with no hue (chroma 0.015 or less) takes a near-black main button in light and a near-white one in dark, with the info color for the focus ring (Q-R10.4 B, Q-BL2.4 A, Q-BL2.5 A) | 2026-12-23 | `docs/20-interactive-color-system.md` | #5976 |
| a button's hover and pressed colors go the same way when its ramp has no room for both one way (Q-R10.11 B), and so do a link's (Q-BL2.6 A) | 2026-12-23 | `docs/20-interactive-color-system.md` | #5976 |
| a light button takes a white label where one shade darker fits it; under a dark label its hover and pressed fills get lighter, down to 2:1 on the page, so no page label fades (Q-R10.9 B, Q5792.13 A) | 2026-12-23 | `docs/20-interactive-color-system.md` | #5976 |
| a red brand's Delete is the standard red, stepped until it is 15 ΔE from the main button; red is within 12° of hue 27; a brand that places danger itself keeps its own (Q-R10.5 B, Q-R10.6 B) | 2026-12-23 | `docs/20-interactive-color-system.md` | #5976 |
| the export package — no Style Dictionary preset, no value-shape options, a ZIP, CSS from the Style Dictionary build | 2026-11-19 | `docs/12-token-press-monorepo-eval.md` §12 | #2425 |
| brands as modes: one file holds several brands, and a new brand takes its colors, type, shape and motion from its design.md (B) | 2026-11-25 | `docs/47-brands-as-modes.md` §2.1 | #4472 |
| a brand axis next to the appearance axis: color varies by brand × appearance, type, shape and motion by brand, in a new `brand` collection, and components are not rebound (Q1 A) *(superseded in part by §2.16 and §2.17: `color` keeps its appearances, and the brand is picked on the `brand` layer)* | 2026-11-26 | `docs/47-brands-as-modes.md` §2.2 | #4472 |
| each brand gets every appearance the file has on, high contrast included (Q2 A) | 2026-11-26 | `docs/47-brands-as-modes.md` §2.3 | #4472 |
| colors, type, corners, shadow, density and motion vary per brand; spacing and breakpoints stay shared (Q3 A) | 2026-11-26 | `docs/47-brands-as-modes.md` §2.4 | #4472 |
| component style choices stay one per file until each is brought to the owner (Q4) | 2026-11-26 | `docs/47-brands-as-modes.md` §2.5 | #4472 |
| a field a brand can't hold is imported anyway, the file's value kept and the field named in the report (Q5 A) | 2026-11-26 | `docs/47-brands-as-modes.md` §2.6 | #4472 |
| a `brand` collection whose modes are brand names, and color modes named like "B · dark" (Q6 A) *(the color half superseded by §2.17)* | 2026-11-26 | `docs/47-brands-as-modes.md` §2.7 | #4472 |
| Studio shows one brand at a time with a switcher; the compare view is #4616 (Q7) | 2026-11-26 | `docs/47-brands-as-modes.md` §2.8 | #4472 |
| the file's original brand stays the default brand (Q8 A) | 2026-11-26 | `docs/47-brands-as-modes.md` §2.9 | #4472 |
| the contract version is settled by docs/30's policy when the build reaches it | 2026-11-26 | `docs/47-brands-as-modes.md` §2.10 | #4472 |
| the default brand's modes keep today's names; only an added brand's modes carry its name (§4 A) | 2026-11-29 | `docs/47-brands-as-modes.md` §2.11 | #4472 |
| converting a custom mode used as a brand follows docs/44 §9.1, with new modes added beside it (§4 B) | 2026-11-29 | `docs/47-brands-as-modes.md` §2.12 | #4472 |
| an added brand's modes are named `<brand>-<appearance>` (§4 C A) | 2026-11-29 | `docs/47-brands-as-modes.md` §2.13 | #4472 |
| an added brand may add new color and font primitives; its sizes, radius, spacing and motion come from the shared scales (§4 D) | 2026-11-29 | `docs/47-brands-as-modes.md` §2.14 | #4472 |
| a re-import of the same brand updates it in place; a different brand whose names collide is refused (§4 E) | 2026-11-29 | `docs/47-brands-as-modes.md` §2.15 | #4472 |
| a `brand` layer under today's collections, one mode per brand named after the brand | 2026-12-09 | `docs/47-brands-as-modes.md` §2.16 | #4472 |
| appearance stays a separate, file-wide axis on `color`; a brand starts from light, dark is generated, high contrast always generated | 2026-12-09 | `docs/47-brands-as-modes.md` §2.17 | #4472 |
| the brand layer's variables are hidden from publishing, with empty scopes | 2026-12-11 | `docs/47-brands-as-modes.md` §2.18 | #4472 |
| the variable paths inside `brand` put appearance first, then mirror the variable they feed (Q-BL1 A) | 2026-12-11 | `docs/47-brands-as-modes.md` §4.1 | #4472 |
| `brand` holds each brand's font family name, and `core/font/family/*` aliases it (Q-BL2 A) *(superseded in part by §4.7: a font family becomes a `core` variable)* | 2026-12-11 | `docs/47-brands-as-modes.md` §4.2 | #4472 |
| an added brand's durations snap to the nearest step the file has, and the import report names each snap (Q-BL3 A) | 2026-12-11 | `docs/47-brands-as-modes.md` §4.3 | #4472 |
| no Add a brand for designers until each brand's high contrast is generated (Q-BL4 A) | 2026-12-11 | `docs/47-brands-as-modes.md` §4.4 | #4472 |
| the prism3 example becomes a real two-brand file, with `brand-b` as a brand in the layer (Q-BL5 A) | 2026-12-11 | `docs/47-brands-as-modes.md` §4.5 | #4472 |
| every added mode is a brand; built in the engine and in Studio (#5642 Q1 A) | 2026-12-21 | `docs/47-brands-as-modes.md` §4.6 | #5642 |
| a font family is a token in the one `core` set, never a mode on it; built in #5679 (#5642 Q2 A) | 2026-12-21 | `docs/47-brands-as-modes.md` §4.7 | #5642 |
| Figma uses Light's type in Dark and the run log says so, while code keeps Dark's own type; built in #5677 (#5642 Q3 A) | 2026-12-21 | `docs/47-brands-as-modes.md` §4.8 | #5642 |
| an extra `core` mode in a file is never removed without a confirm, and the run log names every one; not built when recorded (#5642 Q4 A) | 2026-12-21 | `docs/47-brands-as-modes.md` §4.9 | #5642 |
| the shadcn theme keeps shadcn's own dark rule, so a light section inside a dark page stays out | 2026-12-24 | `docs/47-brands-as-modes.md` §4.10 | #4472 |
| the MCP takes a `brands` list beside `brand` | 2026-12-24 | `docs/47-brands-as-modes.md` §4.11 | #4472 |
| Studio's custom modes list becomes "Brands in this file", one row per brand; Remove takes the whole brand, and Add a brand copies the main brand's Light (Q-AM1 A) | 2026-12-23 | `docs/47-brands-as-modes.md` §4.12 | #4472 |
| a mode's own density reaches Figma, as modes of `size` and `control`; its heading sizes and text spacing don't, and Prism3 says so (#5279 A) | 2026-12-27 | `docs/47-brands-as-modes.md` §4.13 | #5279 |
| a brand's Arabic type is a mode of one `script` collection, one size step up with taller lines, set by `scripts` (Q1 A, Q3 A) | 2026-12-21 | `docs/10-figma-materialization.md` §3 | #5510 |
| a brand's heaviest weight limits its Arabic text too, per brand and mode, so both scripts look about equally heavy (Q-RC5 A) | 2026-12-22 | `docs/10-figma-materialization.md` §3 | #5510 |
| a brand's right-to-left components are sets of their own, `rtl/<component>`, made from the left-to-right ones and listed in `rtlComponents` (Q2 A, Q-RC1 A) | 2026-12-22 | `docs/10-figma-materialization.md` §3 | #5510 |
| words typed on an example count as an edit of its sheet | 2026-12-29 | `docs/10-figma-materialization.md` | #6886 |
| No jargon in labels or descriptions: every line on screen in the Studio and the plugin is plain | 2026-12-02 | `docs/29-tone-of-voice.md` §6 | #618 |
| A component set's Figma description carries its Use when and Avoid when lines in full, after the one-line summary | 2026-12-03 | `docs/29-tone-of-voice.md` §4.2 | #4886 |
| `statusSubtleInks` removes the subtle inks, and they are brand-dependent (slice B) | 2026-12-08 | `docs/30-versioning-and-compatibility.md` | #5185 |
| Prism3 hasn't shipped, so build the correct fix and protect no consumer it doesn't have | 2026-12-26 | `docs/30-versioning-and-compatibility.md` | — |
| a link's resting state is `rest`, as every other state family names it | 2026-12-27 | `docs/30-versioning-and-compatibility.md` | #4165 |
| Studio: web and plugin first, brand startup first, the pull request carries a full ejection, ejection tracking parked (Q-SA1 to Q-SA13) | 2026-12-10 | `docs/49-studio-app-and-repo-sync.md` §10.1 | #5254 |
| a switch spells its selection axis `[off, on]`; checkbox and radio keep `[unchecked, checked]` | 2026-09-07 | `docs/28-component-anatomy-schema.md` §5.7.1 | #1326 |
| a DOM-backed boolean prop is bare, and a synthetic-state boolean takes `is` | 2026-09-07 | `docs/28-component-anatomy-schema.md` §5.7.2 | #1326 |
| a composed component exposes its nested component's properties instead of multiplying them into its own set | 2026-09-08 | `docs/28-component-anatomy-schema.md` §5.7.3 | #1330 |
| an icon in the Figma panel is a presence property and, under it, a `↳ swap` property, both lowercase, with the text property first | 2026-09-09 | `docs/28-component-anatomy-schema.md` §5.7.4 | #1380 |
| a disabled field's label dims with it, through one mechanism | 2026-09-13 | `docs/28-component-anatomy-schema.md` §5.7.5 | #1339 |
| a part's presence is a Figma boolean that shows or hides the node | 2026-09-14 | `docs/28-component-anatomy-schema.md` §5.7.6 | #1331 |
| an interactive control's hit target clears 44px at comfortable and spacious, with the small button, tag, field and Select, and compact density, as named exceptions; at compact a medium field is drawn as tall as the button, 36px, and keeps a 44px tap area in code (Q-BL3.2 A, #5976, 2026-12-23, replacing #1437 for the drawn height) | 2026-09-16 | `docs/28-component-anatomy-schema.md` §5.7.7 | #1443 |
| glyph ink binds an icon role, never the `text` role | 2026-09-17 | `docs/28-component-anatomy-schema.md` §5.7.8 | #1471 |
| warning and success swap a field's border, as error does | 2026-09-18 | `docs/28-component-anatomy-schema.md` §5.7.9 | #1517 |
| a control selected in place shows a subtle tint and a 2px outline, and its label keeps its weight | 2026-09-28 | `docs/28-component-anatomy-schema.md` §5.7.10 | #1743 |
| flush alignment is for text buttons only (Q143) | 2026-10-08 | `docs/28-component-anatomy-schema.md` §5.7.11 | #2350 |
| axis values take one order in every component (Q213) | 2026-10-10 | `docs/28-component-anatomy-schema.md` §5.7.12 | #2501 |
| repeating children sit in a native slot named `items`, never behind a boolean per child (Q307) | 2026-10-14 | `docs/28-component-anatomy-schema.md` §5.7.13 | #2649 |
| Figma property names are lowercase everywhere (Q345) | 2026-10-15 | `docs/28-component-anatomy-schema.md` §5.7.14 | #2706 |
| a border never binds an icon or text color role, and every disabled border binds `color.disabled.border` (Q346) | 2026-10-15 | `docs/28-component-anatomy-schema.md` §5.7.15 | #2706 |
| a group exposes its label's emphasis and weight, as a field does, with bold as the default (Q348) | 2026-10-15 | `docs/28-component-anatomy-schema.md` §5.7.16 | #2706 |
| a part that shouldn't be used outside its parent takes the `_` prefix (Q349) | 2026-10-15 | `docs/28-component-anatomy-schema.md` §5.7.17 | #2706 |
| part names follow one naming table, kept in the build-component skill (Q350) | 2026-10-15 | `docs/28-component-anatomy-schema.md` §5.7.18 | #2706 |
| a state a consumer sets has a prop on the component the consumer places (Q351) | 2026-10-15 | `docs/28-component-anatomy-schema.md` §5.7.19 | #2706 |
| every control that can be invalid uses the fields' `status` axis, never an `error` state (Q354) | 2026-10-15 | `docs/28-component-anatomy-schema.md` §5.7.20 | #2706 |
| the member Figma inserts carries the code default on every axis (Q347) | 2026-10-15 | `docs/28-component-anatomy-schema.md` §5.7.21 | #2752 |
| every size axis leads with medium, and Button's icon axes lead with `false` (Q1 B, Q2 A) | 2026-10-16 | `docs/28-component-anatomy-schema.md` §5.7.22 | #2752 |
| the main text is `label`, a glyph layer ends in `Glyph`, and root names come from a closed list (Q365) | 2026-10-16 | `docs/28-component-anatomy-schema.md` §5.7.23 | #2759 |
| Pagination's current page is marked, not filled (Q381) | 2026-10-16 | `docs/28-component-anatomy-schema.md` §5.7.24 | #2665 |
| a slot's preferred item never takes the `_` prefix (Q394) | 2026-10-17 | `docs/28-component-anatomy-schema.md` §5.7.25 | #2783 |
| a selection mark binds its own shape role, `interactive.<c>.indicator.*`, and no shape binds a text role (Q1 A) | 2026-11-03 | `docs/28-component-anatomy-schema.md` §5.7.26 | #3346 |
| a component gets a variant only when its layout or structure changes (Q3 A) | 2026-11-03 | `docs/28-component-anatomy-schema.md` §5.7.27 | #3383 |
| Pagination's current-page underline is a selection mark and binds the indicator role (Q-CC12 A) | 2026-11-11 | `docs/28-component-anatomy-schema.md` §5.7.28 | #3554 |
| the indicator role is for a mark on the page; a mark on a fill takes the fill's side (Q-CC13 A) | 2026-11-11 | `docs/28-component-anatomy-schema.md` §5.7.29 | #3554 |
| a current page in a row may take the bold label, with its width reserved (Q-CC14 A) | 2026-11-11 | `docs/28-component-anatomy-schema.md` §5.7.30 | #3554 |
| a glyph an axis picks is named for the axis value, and a fixed glyph for its shape (Q-CC27 A) | 2026-11-11 | `docs/28-component-anatomy-schema.md` §5.7.31 | #3554 |
| Counter doesn't follow Control shape (Q-CS4 B) | 2026-11-15 | `docs/28-component-anatomy-schema.md` §5.7.32 | #3765 |
| a navigation item's current page takes the indicator role Tabs uses, with a bold label whose width is reserved (Q1, Q4) | 2026-12-06 | `docs/28-component-anatomy-schema.md` §5.7.33 | #4981 |
| in code, a control's height is a minimum that grows with its text (A1) | 2026-12-21 | `docs/28-component-anatomy-schema.md` §5.7.34 | #1758 |
| text wraps by default, as a Prism3 rule stricter than WCAG, and no shipped component truncates or clamps (E1, D3) | 2026-12-21 | `docs/28-component-anatomy-schema.md` §5.7.35 | #1758 |
| a one-line label's fallback comes first, at 320px and at 200% text, and wrapping is the last resort (C2) | 2026-12-21 | `docs/28-component-anatomy-schema.md` §5.7.36 | #1758 |
| the text cursor binds its own role, `color.field.caret` (D3) | 2026-12-21 | `docs/28-component-anatomy-schema.md` §5.7.37 | #5564 |
| Flush icon button is one component with a `tone`, neutral or primary (C) | 2026-12-22 | `docs/28-component-anatomy-schema.md` §5.7.39 | #5629 |
| white is the default Dialog surface, in light and high contrast light; Popover and Menu share it (amends Q3049.4, #3049), and so does the shadcn and Tailwind themes' `popover` (#5812) | 2026-12-22 | `docs/06-surface-and-content-color-model.md` | #3103 |
| the dark page starts at neutral 900 and its main text is neutral 050; supporting text in dark aims for 6:1, with the bar still 4.5:1 (Q5792.1 B, .2 B, .3 B) | 2026-12-22 | `docs/06-surface-and-content-color-model.md` §6b | #5792 |
| raised surfaces in high contrast dark are neutral 850, off a black page and card, and every dark shadow is black at 2.5 times light's strength (Q5792.6 B and F; changes #4131's "reduced" model, not its rule that high contrast dark takes dark's shadow) | 2026-12-22 | `docs/06-surface-and-content-color-model.md` §6b | #5792 |
| in dark, a solid button's hover and pressed fills move away from its label, one visible step each, and may drop to 2:1 on the page or a dialog; the label's 4.5:1 covers them too on the page (Q5792.7 B, .8 B, .9 B, .10 A; replaces the #1456 and #1626 exemption there) | 2026-12-22 | `docs/20-interactive-color-system.md` | #5792 |
| in dark and high contrast, a pressed outline or text label clears its minimum on the wash under it, one background per mode, by moving the label (A on both) | 2026-12-22 | `docs/20-interactive-color-system.md` | #4159 |
| a field the user types into always shows its label; the other value controls can hide it | 2026-12-22 | `docs/28-component-anatomy-schema.md` §5.7.38 | #5577 |
| a black dark page lifts its menus and dialogs one step above the card, neutral 900 over a 950 card; its track grays and field edges step up with them; every other dark page keeps them on the card (Q-BL3.3 A, Q-BL3.6 A) | 2026-12-23 | `docs/06-surface-and-content-color-model.md` §6b | #5976 |
| a light page can use any palette the brand has but a status one, as `{ palette, step }` at 90% lightness or more, with white cards above it; high contrast light stays white, and a dark page stays on the grays | 2026-12-24 | `docs/06-surface-and-content-color-model.md` §6b | #5976 |
| each mode chooses its own strength for the tinted wash on hover and press, and high contrast never moves light's or dark's (B; replaces #1614's one step per role across modes, answers #4020) | 2026-12-26 | `docs/20-interactive-color-system.md` | #6671 |
| on a gray light page, quiet status backgrounds are the status color at 10% over it; a white page keeps the solid 025 step (Q-R10.7 B, Q-BL3.1 A) | 2026-12-23 | `docs/06-surface-and-content-color-model.md` §6b | #5976 |
| a bright brand color can stay exact on its light buttons, off by default: a dark label, and a 1px edge in the step it would have darkened to, which carries the 3:1; selected controls keep that step (Q-P4.1 A to .6 A) | 2026-12-23 | `docs/20-interactive-color-system.md` | #5976 |
| a brand can pick the focus ring's color in each mode from a palette's step, on the page and on the inverse band; Automatic is the default, a step under 3:1 on a surface the ring is drawn on is refused, and high contrast keeps the automatic ring (A) | 2026-12-27 | `docs/20-interactive-color-system.md` | #1966 |
| a brand ramp holds its brand color's strength through the middle, at the same lightness step for step; one hue per ramp; `rampStrength: classic` keeps the ramp as it was (Q-R10.1, Q-R10.3 B, Q-BL1 C, Q-BL2 A, Q-BL3 B) | 2026-12-23 | `docs/06-surface-and-content-color-model.md` §6c | #5976 |
| on a white page the second and third surfaces are 100 and 150 | 2026-12-27 | `docs/06-surface-and-content-color-model.md` | #6691 |
| 050 is at the lightness its name says, and the steps after it space out evenly | 2026-12-26 | `docs/06-surface-and-content-color-model.md` | #3928 |
| text has two tiers, and the third is for icons only (Q-VB4 C) | 2026-12-26 | `docs/06-surface-and-content-color-model.md` | #6693 |
| docs sheets: what changes with the component is drawn, and what changes with the client is written by a person or an agent | 2027-01-01 | `docs/50-brand-words-on-docs-sheets.md` | #7135 |

## Known gaps, named rather than silent

- **The four pre-convention inline decisions** listed above under "The convention" — real decisions,
  not yet in heading form, so not yet indexable. Migrating one is a small, welcome PR; the gate does
  not ask for it and does not let it happen invisibly either, since an inline `**Decision:**` is not
  matched by the detector at all.
- **Levers that can delete guaranteed paths** are no longer an open question. #957's two, `outlineInteraction`
  and `typography.displayCeiling`, are decided and indexed above: demoted to `brandDependent`, levers kept.
  The class is gated by `lint-lever-sweep.ts`, which sweeps every toggle and enum option. What that sweep
  does **not** reach is named in its header. The one instance outside it that was filed, `typography.weights`
  (#1632), is decided and indexed above, and so are its single-role sets (`label`, `eyebrow`, `code`,
  #1639) and the body and caption defaults the form controls bind (#1681). One instance inside the sweep is a live
  defect held on the gate's allowlist until the owner picks a disposition: `density: 'spacious'` removes
  `core.dimension.{3,18}` (#1631).

  (#895 and #957 were each held out of the table while their decisions were open, and indexed once made.
  That is the posture for the ones filed above, too.)

## Maintaining this file

In the PR that lands a decision, write its `Decided (date, #issue): title` heading in the doc that owns it, then run
`npx tsx packages/engine/lint-decisions-index.ts --accept`. That does two things:

- It adds the decision as a file of its own in `packages/engine/schema/decisions/`, so two PRs that each record one edit no
  shared line (#6149). Decisions recorded before that are rows in `packages/engine/schema/decisions-index.json`.
- It adds a row to the table above, after the last row of the same doc. Reword the row if the title alone would not tell a
  reader what was decided. If two PRs meet there, keep both rows.

`--accept` never rewrites, so a superseding decision is a hand edit of its file or row, and of its table row.

The gate (`packages/engine/lint-decisions-index.ts`) fails on an indexed decision that resolves to no real heading, on a
`Decided (...)` heading anywhere in `docs/` that is not indexed, and on a decision and a table row that do not match.

---

*Cross-refs: `34` (gate independence — both-directions is this file's own load-bearing arm),
`28` §5 (the two original `Decided` headings this convention generalizes from).*
