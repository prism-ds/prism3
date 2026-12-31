## (2026-12-30) — Library home: the Rebind card (#2879 Q613 4 A, part of #5019)

Decided with the wireframe (owner, 2026-10-23): rebind in v1 is run by an agent, and the home's button copies a `prism3-rebind` prompt.

- The card is the home's (`shell/home.ts`); its button is the plugin entry's (`agent-link-ui.ts`), since only that knows the link's state. Off, the button is disabled and described by the reason. The home writes the prompt on the slot, so the entry needs no library of its own.
- Panel only: it copies text. Nothing reads or writes the file.
- Words are the wireframe's, except three DRAFTs for the owner: the copied prompt, "Not copied. Press Copy rebind prompt again.", and "the Prism3 library" where a library has no name.
- Audit (Q613 5 A) is still not built.
- Test: `test-start-screen.mjs`, the `rebind` arms. Not run in Figma; whether an agent finds the skill from the prompt is untried.
