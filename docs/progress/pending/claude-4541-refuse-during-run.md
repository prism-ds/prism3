## (2026-12-18) — Plugin: Documentation's save and the add queue are refused while a run holds the file (#4541)

Owner decision (2026-12-17): **refuse**, with a plain message. Documentation's settings (`saveDocs`) and the add queue (`addQueue`) write the file root without taking the run guard, so a save or a ticked box during Apply theme, Build set, Style guides or an agent's run used to go through beside it. Each now starts with `refusedWhileHeld`. While `guard.held()` names a run, it writes nothing and answers with the record as the file keeps it. The words are the busy refusal's (`busyMessage`): "<Run> is already running. Try again when it finishes." The panel hears them as one host notice (`figma.notify`), since its control goes back to the kept record. An agent's `add-queue`, `panels-add` or `style-guide-select` fails with them. No new copy.

### Choices the diff doesn't show

- **Not `guarded`.** Wrapping the two writes in `guarded` would make each one take the hold. A save would then be announced as a run, and a Docs save could refuse a Build set click. The check reads the hold and never takes it.
- **The panel's Docs answer carries no `error`.** Studio shows a `docSettings.error` as "Couldn't save … Check you can edit this file", which would be wrong here. The notice says why, and the answer puts the switch back.
- **No page read behind a run.** The refused add-queue answer uses the sets as last read (`presentCache`, which a run drops, so in practice the queue as kept). Awaiting `presentDefs` there loaded every page behind the run, and in `test-agent-link` it never returned while the run was held mid-yield.
- **The post-run Docs save is safe.** Studio saves Docs after `style-guide-result`, and `styleGuide` releases the hold before that reply can arrive, so it isn't refused.

### Tests

- `test-agent-link.ts` `one-run`, with the panel's real style guide held mid-yield: `held/docs-panel`, `held/queue-panel`, `held/queue-agent` and `held/docs-agent`. Each checks only its own record.
- `test-update-kept-main.ts` §6 (#3870): the mid-run Docs add is now refused (`main/docs refused mid-run`), and the same save after the run is kept. The #3870 race is now closed before it starts, and the read-once arm still holds.
- Mutations: `refusedWhileHeld`'s check dropped from `saveDocs` fails `held/docs-panel`, `held/docs-agent` and `main/docs refused mid-run`. Dropped from `addQueue`, it fails `held/queue-panel` and `held/queue-agent`.
