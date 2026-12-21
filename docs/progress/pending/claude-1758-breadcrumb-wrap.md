## (2026-12-21) — The breadcrumb's current page label wraps (#1758)

**What changed.** The current page's label wraps and the row grows taller (owner decision B1). It stopped at 240px with
an ellipsis, and nothing in the trail showed the rest. `contentModel.label` is `wrap`, the prose on both defs follows,
and the three breadcrumb admissions leave the `#1758` truncation arm, so no shipped def cuts text off. A new arm,
`#1758 breadcrumbs/current wraps`, holds the statement itself, since the truncation arm passes a def that says nothing.

**Why / what a diff cannot show.** The anatomy's text part does not take `wrap`, so nothing drawn in Figma moves: the
plan's only difference is the code guidance it carries, which moves the member stamps and needs no executor bump. The
schema allows `wrap` only under a root with a build width, and BreadcrumbItem has one root for all three kinds, so the
width would land on every ancestor and overflow member too. It joins Button in the list of labels that wrap in code and
hold one line in the file.

**The trap.** "It wraps" is not enough in code. Rendered with the trail held to one row, a 55-character label at 200%
text in a 480px container gets a 66px column and 16 lines; at 320px with `responsive` off it gets no width at all. The
trail has to let the label drop to its own line. That, and where the ancestors sit beside a two-line label, are held for
the owner in `breadcrumbs.ts` `notes.contested`; `docs/assets/1758-breadcrumb-current-wrap.png` shows the options.
