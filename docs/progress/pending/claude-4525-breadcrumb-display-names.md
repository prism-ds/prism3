## (2026-12-22) — Breadcrumbs' parts are named `Breadcrumb.Item` and `Breadcrumb.Separator` (#4525)

**What changed.** The display names of `breadcrumb-item` and `_breadcrumb-separator` take the dotted form (owner decision A, 2026-12-22). The component contract takes a breaking change, because the contract holds each def's name. The ids don't move, so nothing goes in `COMPONENT_RENAMES`.

**What a diff cannot show.** The singular `Breadcrumb` is deliberate: `Breadcrumbs.Item` fails the name-to-id rule against `breadcrumb-item`, so that spelling would rename the ids too. No plan moves, so no set is redrawn. `_breadcrumb-separator` still comes due once, because its set description names its parent and Update file compares descriptions apart from drawings (#2865). The docs panels on the Breadcrumbs page are due too. `StepItem` and `NavItem` have no dot either; nobody has asked about those. Dated history (the changelog, old release notes, two `evolution` entries) keeps the old names.
