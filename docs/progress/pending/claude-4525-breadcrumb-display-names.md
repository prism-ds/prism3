## (2026-12-22) — Breadcrumbs' parts are named `Breadcrumb.Item` and `Breadcrumb.Separator` (#4525)

**What changed.** The display names of `breadcrumb-item` and `_breadcrumb-separator` take the dotted form (owner decision A, 2026-12-22). `COMPONENT_CONTRACT_VERSION` 7.1.0 → 8.0.0, because the contract holds each def's name. The ids don't move, so nothing goes in `COMPONENT_RENAMES`.

**What a diff cannot show.** The singular `Breadcrumb` is deliberate: `Breadcrumbs.Item` fails the name-to-id rule against `breadcrumb-item`, so that spelling would rename the ids too. No plan moves, so Update file has no component set to redraw. The docs panels on the Breadcrumbs page name the parts, so those are due. Dated history (the changelog, old release notes, two `evolution` entries) keeps the old names.
