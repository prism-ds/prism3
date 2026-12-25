## (2026-12-24) — The build-ui skill says to write a size with no token as its component states it (#6405)

**What changed.** `rules.md` rule 2 and the ledger in `finish.md` (`skills/prism3-build-ui/`). A component's entry or contract gives a few sizes as a number, because no token holds them: a field's 120px, a small Dialog's 400px, the transparent edge for contrast themes. The skill now says to write that number, comment it with the component, and list it under **Used**.

**Why.** Rule 2 said never to use a raw value, and the specs stated some. The agent round (#6288) found such a size 15 times across its 40 runs. No agent left one out, but none had a rule to point to.

**What a fresh agent did with each text.** Given the same contract lines, it wrote 120px and 400px with the old rules and the new ones. The new text added the comment that names the component. So this settles the contradiction and makes the number easy to review. It does not change what a careful agent builds.

**Not here.** A token for these sizes: the Button's is #5641, which the owner deferred. Letter spacing in the same rule is #6303, in another lane. The scorer's list of stated sizes is #6304.

**The review caught the first wording.** It said to write what `get_component` lists under `fixed`, and `fixed` also holds `buildWidth` and `buildHeight`, the size the design file draws. An agent following it would have fixed a text field at 320px. The text now says to skip those two, here and in `mcp.md`. A fresh agent given both kinds wrote 120px and 400px, and left 320px and 560px out. **Trap:** no gate reads whether a sentence in a skill is true.
