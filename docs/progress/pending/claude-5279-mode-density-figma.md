## (2026-12-27) — A mode's own density reaches Figma, and Prism3 says what stays behind (#5279)

**What changed.** A mode with its own density is now a mode of the `size` and `control` collections in Figma, and an added brand's density goes through its `brand` twins. A mode's own heading sizes and text spacing still don't reach Figma. Type says so under those settings, Update file's run log names each mode or brand that sets them, and the guides say it too (all DRAFT).

**Why / what a diff cannot show.**
- **No brand without a per-mode density moves.** The Figma files of the three example brands, each pair of them, and each with a Dark that sets radius, tempo and text spacing were hashed before and after: identical.
- **The label inset is worked out, not read.** The token files can't give a fixed number a per-mode value (#296), so an option row's inset has no override there. Read off its leaf, a spacious Dark's label sat up to 2px above its control's center. Both sides now use `rowLabelInset`.
- **Heights only**, by the older decision in `docs/28` §5.4.3: padding and gaps stay at the brand's density.
- **Dark's heights need the frame's `size` and `control` modes set**, since a Figma collection doesn't follow another's mode. Radius works the same way.
- **A control's corner still ignores a mode that sets only its own radius** in Figma. It was so before, and carrying it would have moved files this change must not. Filed as #6768. The CLI paste path writes `radius` in fewer modes than Apply Theme does: #6769.
- **Removing one of several brands** (#6091) can now also move that brand's control heights, once no brand left differs there. Update file's Theme line and the guide listed weights, corners and motion; both now name control heights.
- **A person's own mode is kept** (from review). Someone who wanted a compact Dark had to make a `dark` mode on `size` by hand, and modes were claimed by name, so the update wrote over it. Now a mode the stamp doesn't list steps aside as `dark-2`. It is in the shared mode step, so `radius` and every other collection are covered, in Update file and in the paste. Each mode is stamped as it is added, so a run that stops part-way can't make Prism3's own look like a person's.
- **On a host that refuses shared data**, each paste script reads the same saved ledger, so a later script would take a mode an earlier one had just added for a person's. One step before the writes moves them, and the rest don't look.
- **Leftover modes on `size` and `control` are named** in the run log, as on `core` and `brand`.
