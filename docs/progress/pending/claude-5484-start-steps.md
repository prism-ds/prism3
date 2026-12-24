## (2026-12-24) — Start's three steps: brand chosen, file set up, components added (Q-FR1 A, #5484)

**What changed.** In the plugin a chosen brand used to open Theme, and nothing there said the Figma file was still empty. Start now
keeps the person until the file has the brand and some components: three steps, one filled button at a time. The decisions are
`state/start-steps.ts`; `start-area.ts` draws them. The web still opens Theme, since it has no file.

**One way to write.** The buttons call Update file's own run, so Start and the Updates drawer do the same thing and either one's run
shows in both. On Start the step draws it, so the run rail and the toast stay away; on any other page the rail shows it.

**What was added is counted by Figma's side.** `apply-result` carries `added` (variables and styles created) and
`file-setup-result` carries `pages`. Both are the panel's only: `forAgent` drops them, so an agent reads what it always did.

**Focus and speech.** As a step finishes, focus goes to the next step's name, never to its button, so a held Enter starts nothing.
The panel's own status line says the finished step and what it added, once.

**Not here.** How long a step takes, as the drawing has, waits for the run rate (PR 5 of the brief). A file set up already opens on
Theme and keeps Start's ways to start; its summary is PR 9.
