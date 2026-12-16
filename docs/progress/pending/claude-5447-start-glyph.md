## (2026-12-16) — The Start tab's rail glyph is Tabler's new-section (#5447)

**What changed.** The rail's Start tab drew Tabler's `plus`, a stand-in. The owner decided on 2026-12-15 that it draws `new-section` (a plus inside a dashed square). `new-section` is vendored from @tabler/icons 3.49.0 with `vendor-icons.mjs`, so `tabler.ts` and `tabler-digest.json` each gain exactly that one icon. `dom.ts` names it `newSection`, and `pages.ts` points Start at it. The label "Start" stays DRAFT (Q-SR12 A).

**Kept on purpose.** `plus` stays in the vendored set: the brand menu's "New brand" item (`bar.ts`) still draws it.

**Test.** `test:chrome`'s rail arm now expects `newSection` for Start in the icon order, and a new arm holds the Start tile to the Tabler name `new-section`, a literal from the decision rather than read from `dom.ts`. Mutation: Start's glyph back to `plus` fails both by name, at every width and theme. No behavior or token output changes, so there is no engine change file.
