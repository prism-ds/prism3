# prism3-rebind — auditing rebuilt pages

Part of the `prism3-rebind` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## 10. The consistency audit for rebuilt spec pages

A set of rebuilt pages must be consistent, not only bound to Prism3. The binding audit passes a control
drawn as plain text, because the text uses a library text style. `consistency-audit.js`, next to this
file, finds that kind of drift. It is read-only: it reads the pages and writes nothing.

**When to run it.** After rebuilding a set of pages that share elements, and again after fixing what it found.
Run it on the whole set at once: most checks compare pages with each other.

**How to run it.** It needs a dev build of the plugin with the agent link on, because it runs through the
link's `run-code` command (`apps/plugin/README.md`, the agent link section). Send one input line, then the
file's text, as the code:

```js
const auditInput = { pageId: '12:34', label: 'Checkout flow', run: 3 };
// …then the whole of consistency-audit.js
```

Give `frameIds` instead of `pageId` to audit exactly those frames. The file's header lists every option:
`allow` (roles and texts that check 1 skips, by default headings and titles), `controls` (which
component names count as controls), `mobileMaxWidth` (767 by default) and `library` (which variables
and styles count as the library's). On the library path (section 8), pass the Prism3 collection and
style keys as `library`; the default treats every local variable and style as the library's, which is
right only when Prism3 is materialized in the file. A large set can take longer than the 30-second
default, so pass a longer `timeoutMs` in the command's args.

**The four checks.**

1. **Control label.** Plain text, outside any instance, that repeats the label of a button, link, tab,
   tag or chip instance anywhere in the set. A page heading that matches a navigation link is expected:
   the allowlist skips text whose role or text style name contains `heading` or `title`.
2. **Pairing.** For each element role, the desktop text style and the mobile text style form the same
   pair on every page.
3. **Page to page.** At one breakpoint, each role uses one text style, one component and variant, and
   one spacing to its parent (the auto layout gap, or the distance from the previous sibling).
4. **Binding.** Every variable and style comes from the library, inside instances too, and no visible
   solid fill or stroke outside an instance is a raw color. A hidden paint, or one at 0% opacity, isn't read. Gradient and image paints aren't read either. This is section 7's audit in short form; section 7
   still applies in full to a rebind.

**Padding is yours to read.** Check 3's spacing is the auto layout gap or the distance from the previous
sibling; the script doesn't read padding, and vertical rhythm often lives in a wrapper row's top padding.
Add padding to the spacing you compare: group it by row role and breakpoint across the frames, so a drift
shows as the one frame that differs from the rest.

**What the checks rely on.** A role is the layer name, normalized: lowercase, separators as spaces, and a
trailing `copy` or `copy 2` removed, so `Price copy` and `price` are one role. A number stays, so
`Heading 1` and `Heading 2` are two roles. A layer Figma named (`Frame 12`, `Rectangle 4`, or a text
layer still named after its own text) has no role, and checks 2 and 3 skip it; the output's `coverage`
block counts the text layers without one, so name the layers that matter. A frame is desktop or mobile by the words in its name (`desktop`, `lg`, `xl`;
`mobile`, `phone`, `sm`, `xs`), or by its width when the name has neither. Frames whose names match once those
words are removed are one page at two breakpoints. Check the `frames` list in the output before reading
the findings: a frame classified wrongly makes every pairing finding wrong.

**Reading the findings.** Each finding names its check, frame, node, role, the expected value (what most
pages use) and the actual one. Sort each into a true positive (fix it in the file, then rerun) or a
false positive (intended, such as a drawer title that repeats its trigger's label). Add a false
positive that will recur to `allow`, rather than ignoring it each run. A drift on one page shows up in
checks 2 and 3 both; fix it once.

**Logging the run.** The output's `runsRow` is a row for the Runs table on #2886. Fill its last three
cells (true positives, false positives, and any rule change you made after the run) and add it to the
issue with a comment, together with the findings table. Those rows decide when the audit becomes a
plugin command. `apps/plugin/test-consistency-audit.ts` runs the audit on a fixture and proves each
check fires on a seeded drift and stays quiet on a consistent set; change the audit only with it.

## 11. Auditing and repairing someone else's rebuild

The file has already been rebuilt, by another agent or a designer, and you are asked to check it and fix
what is wrong. Sections 1 to 10 still hold. What changes is that every node already has a value someone
chose, so each write replaces a decision, and the owner needs to see each one and undo any of them.

1. **Report in a fixed shape.**
   - A pass/fail table. NOT VERIFIABLE (the plugin API can't read it) and NOT VERIFIED (blocked, with
     the blocker) are outcomes of their own, never folded into pass.
   - Every change as node ID, value before → value after.
   - Every item skipped or held, with its reason and what unblocks it.
   - A closing "what's left" table.
   - A before/after screenshot pair for each frame you changed.
2. **Save a named version at every pass boundary** (`figma.saveVersionHistoryAsync`, or the owner saves
   one in the UI), so the owner can undo one pass without undoing the others.
3. **Read before each write.** Read the node's current value and compare it with the value you recorded.
   On a mismatch, abort the batch: someone else changed the file since your read.
4. **A library republish moves heights on its own.** When the owner accepts library updates, re-measure
   before the first write. Measurements taken before the update are stale.
5. **Around a structural library publish, snapshot first.** A publish that replaces a component's
   layers (an image area becomes a media component; loose price texts become a price component) resets
   every per-instance override on the replaced layers. Before the owner accepts it, snapshot every
   instance, read-only:
   - **Key each record by its path inside the component, never by layer name.** Names repeat inside one
     component (several layers are called "label"), and a name-keyed record silently overwrites itself.
   - **Store values, never node IDs, for anything the publish replaces:** variant and boolean
     properties, every text (characters and visibility), every nested instance's properties, the image's
     whole fills array and its marker, each child whose visibility differs from the main, and a
     fingerprint (the swap check's: path, type, visibility, characters, image hashes, instance key and
     non-swap properties). Locate each instance by its container and slot index, which survive the
     publish.
   - **Validate it** by re-reading a few random instances with independently written code and comparing
     them field by field against the stored record.
6. **After the accept, restore by diffing, not by rewriting.**
   - Prove the snapshot you restore from is the one on disk: hash the copy in memory and the file.
   - Re-measure positions and heights before the first write.
   - For each field, map the old path onto the new structure, read the current value, write only where it
     differs, and read it back. Report every field as **carried** (already right), **restored** (written
     and read back) or **failed**, per frame. Expect most overrides on surviving layer paths to carry,
     and the fields the new component defaults differently to need restoring.
   - Where the owner wants a value to survive a later update, set it as an explicit override (the toggle
     in section 4).
   - Verify with a mapped-value fingerprint: the expected values derived from the snapshot alone,
     against a fresh read of each instance, compared by hash. Positions and container heights must stay
     within 2px of the post-accept measurement. Then mutate one instance and confirm the check fails on
     it by name, and revert.
7. **"Path gone" during a restore is a library regression.** When an old field has nowhere to go in the new
   structure, the publish dropped something (for example, a state overlay). Report it as failed, with
   the recorded values ready for when the library restores it. Never rebuild it as a lookalike. After every
   accept, also screenshot one instance of each state variant: a dropped feature loses no override, so
   only the picture shows it.
8. **Audit each local component set against the variant rule** (section 3, "Building a local
   component"), read-only first. For every axis, compare the variants that differ only on it, and name
   what changes: layout or structure, color for a state or a status, or something the rule sends
   elsewhere (one part's visibility, text, a nested choice, width). An axis named for a viewport or a width
   (`desktop`/`mobile`) is reported too, even where its layout changes: it is renamed for that layout. Report each set as its variant count
   now against the count the rule gives, with the axes to fold and what each becomes. Reducing a set
   replaces the designers' instances, so it waits for the owner's go-ahead, and then follows steps 5 and 6:
   snapshot every instance first, and restore by diffing.
