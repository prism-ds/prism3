## (2026-12-30) — The five corrections of 2026-10-31 are rules in `prism3-rebind` (#6784)

**What changed.** The weekly retro's Q-R1 (A): the five lines of `docs/corrections.md` that read "Not yet" now have a rule in `skills/prism3-rebind`, and their Rule column names the section. They are: no spec overrides on library instances, spacing goes on the layout, a library instance keeps its component's name (with the `<component> / <role>` exception), the library gets a component only when a screen needs it, and a flow section is not a source.

**Held by a gate.** Each has its own row in the owner-rule register of `lint-skills.ts`, so dropping one fails under its own id.

**One wording change to an old rule.** Section 1 said "A layout override that keeps the instance attached is fine". That could be read to allow a padding override, so it now says a sizing override. The opening of section 1 and `docs/46-never-detach.md` said the same, and are narrowed too (found in review).

**Written for any brand.** The corrections were given during one brand's rebuild. The skill states them without that brand's names, files or decision numbers.
