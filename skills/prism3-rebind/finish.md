# prism3-rebind — sorting, the audit and the hand-back

Part of the `prism3-rebind` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## 6. Sorting every difference: improvement, gap, or brand

For each difference that remains after placing attached components, **propose** one of three kinds. The
owner decides; an agent never self-certifies an improvement.

1. **Prism3 improvement.** The Prism3 version is better for accessibility, consistency or best practice:
   a real tap target instead of a bare glyph, an icon on an error message, taller selection rows. Keep it,
   record it, file nothing.
2. **Prism3 gap.** The component can't express something the design legitimately needs: a missing size, a
   missing state (for example a focused field with a value), an input box that won't fill its column, a
   missing ratio, a missing component. File an issue.
3. **Brand-only.** A legitimate brand choice that shouldn't change Prism3 for every brand: a chip style, a
   checkout button with a price slot, a brand blur effect. It belongs in the brand's library or settings.

A difference that a setting resolves (section 2, step 5) is none of the three: change the setting.

**When to stop and file a gap:** when matching the design would need you to detach, restyle a component's
layers, or build a lookalike. Stop, place the attached component, and file the difference with a measured
table: design value, Prism3 value, and where the change would go.

## 7. The rogue-binding audit (read-only, last)

With the agent link on, start with `audit-frames`: give it the frames and, in `legacy`, the old library's text styles,
components and variable prefixes. It lists legacy instances, unstyled text, raw fills, hand-drawn dividers and unnamed
frames. It doesn't look inside instances, or at strokes, spacing, effects and grid styles, so it doesn't replace the walk.

A rogue binding is anything that still resolves to the legacy library. Walk every node in scope and count:

- `node.boundVariables`, every key and alias (this catches stale text aliases and size and spacing bindings);
- `boundVariables.color` on each fill and stroke paint;
- `fillStyleId`, `strokeStyleId`, `effectStyleId`, `textStyleId` and `gridStyleId`;
- per text run: `fillStyleId`, `textStyleId` and its `boundVariables`;
- instances whose main component is remote (nested ones surface only after their parents are detached).
  On the library path, "remote" means remote and not one of Prism3's keys (section 8);
- **inside Prism3 instances too**, for remote styles and variables left by a swap (section 4). On the
  library path, a remote style or variable counts only if its key is not Prism3's (section 8);
- **a remote Prism3 key in a file that holds Prism3 locally is a finding:** an instance whose main, or a
  style or variable whose key, is the published library's twin of something the file holds locally.
  Local always wins, so it counts as rogue even though it is Prism3's. Swap it to the local twin; never
  detach it (section 1).

Report "left on purpose" separately, with a reason for each: photo fills, third-party marks, effects with
no Prism3 equivalent (map effects to Prism3's `shadow/*` and `shadow-dark/*` effect styles and its
gradient styles first), hidden leftovers the owner deferred. Finish by rechecking every fingerprint.

- **Say where each rogue item comes from:** the file, a library main component, or a local team
  component's main. One from a library goes to the library's owner. Inside a local team component,
  report it and don't edit it.
- **Detached-component checks normalize names** (case, spaces, hyphens) and compare structure, not names
  alone.
- **Check the explicit breakpoint and type modes** on every top-level frame (section 3).
- **"Update available" can't be read from the plugin API.** Report it as NOT VERIFIABLE, an owner check
  in the UI.
- **Classify a variable by its collection's key,** never by whether it appears in the published
  descriptor list. A hidden collection has no descriptors, yet published styles bind its variables. On
  the library path, read Prism3's collection keys in the library file, where hidden collections are
  listed too (section 8, step 5).
- **Exempt the placeholder (FPO) fill and deliberate component states** from consistency checks.
- **An instance's own padding isn't a raw value.** Leave instance nodes out of the unbound-spacing scan.
- **Raw means raw.** A value the snap rule kept raw (section 2) is a plain number. One still bound to
  the legacy library's variable or style is rogue: unbind it, write the value back, and count it here.
- **Count the `GAP / ` layers by name:** every layer whose name starts with the prefix (section 1). They are
  built by hand on purpose, so they are not rogue; report the count, and each one's name and screen, beside
  "left on purpose".
- **A quick check by eye, for the owner:** Figma's Outline view (View › Outline, Cmd/Ctrl+Y, also called
  wireframe view) draws library instances in purple and hand-built layers without it. A screen that reads
  mostly purple is mostly Prism3; a layer that isn't purple and isn't a `GAP / ` layer is worth a second look.

Once a set of rebuilt pages is done, run the consistency audit too (section 10). Every node can be
bound to Prism3 while the pages still disagree with each other.

## 9. What to hand back

- Per screen: placed components, overrides, every shift with its before and after values, every raw
  value kept with the token it proposes, grays for review, and what was left on purpose.
- **The end-of-job note:** the Prism3 instances you placed, by component and count; the `GAP / ` layers you
  built by hand, each with what it stands for; and the components worth suggesting, starting with the gaps
  that more than one screen needed.
- **The differences, in the file.** Pin a native Figma annotation on each layer that differs from the design, in categories the owner can filter: improvement, gap, brand-only, decided, question (prefix them with the brand so they don't mix with the file's own), each with its mapping-row ID, and the owner question's number when it has one. Put a contrast failure the owner keeps in the file's accessibility category too. When you re-run, replace only your own categories' notes.
- **The rebuilt page laid out like the source page:** one section per flow, the screens in the source's order and breakpoint order, with the file's own heading components above each section where it has them.
- On the library path: the library, the key table, imports that failed, and the publish status of
  anything a gap depends on.
- The difference table, each row sorted as improvement, gap or brand (proposed), with measurements.
- For a set of rebuilt pages: the consistency audit's findings table, and its row on #2886 (section 10).
- For an audit of someone else's rebuild: the report shape in section 11.
- Issues for the gaps the owner confirms. Brand-only items and setting changes go on a list for the brand's
  own file, kept out of the shared repository.
- Never put a client's name, file name, file key, product or page names into the shared repository,
  including issues and examples.
