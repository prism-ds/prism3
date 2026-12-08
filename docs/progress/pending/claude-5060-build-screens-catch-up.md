## (2026-12-08) — prism3-build-screens catches up with the rules it cites: token CSS from --css, and the spinner keeps running under reduced motion (#5060)

**What changed.** Shipped skill prose and the skills gate. No engine behavior and no emitted artifact changes.
- **Set-up step 3 (#5117).** It still told an agent with any brand but the house one to write its own stock Style Dictionary build and emit a `[data-theme]` block per mode, "as `prism3-build-ui` rule 3 says". #5150 replaced that rule 3 stopgap with `--css` and `export_theme` `css`, which write `css/<id>.css` with the mode blocks already in it, so the step now points there.
- **The reduced-motion pass (step 4).** It said each movement becomes a fade, citing `prism3-motion` "Before you finish". That item also keeps each functional loop running, slower, and `prism3-build-ui`'s owner-approved copy of the same pass says so. The bullet now says it too.
- **#2874 is fully folded.** Every lesson in the issue and its 2026-10-21 comment is in `prism3-rebind` or `prism3-build-ui` (#5105, #5119), (a) and (b) are not adopted (owner decision B), and the type-size question is #5125.

**Held by.** `lint-skills.ts` check 8: a new `#5117` owner rule held to section 2 of `prism3-build-screens`, and the `#4617` reduced-motion rule now also needs "still runs, slower". Each fails by its id under a mutation.

**Trap.** `prism3-build-screens` restates pointers into `prism3-build-ui` and `prism3-motion` rather than their rules, so a rule change there can leave a pointer here saying the old thing. A PR that changes a rule `prism3-build-screens` cites should read it for the pointer.

**Wording.** Shipped prose, approved by the owner on 2026-12-08; the exact text is in the PR body.
