## (2026-12-07) — prism3-rebind: ask once, then snap a value between two tokens by its delta (#2874)

**What changed.** The owner's decision of 2026-12-07 on #2874 replaces the rule "an owner's off-scale value is applied raw, flagged and proposed as a token, never snapped". No engine behavior changes.
- **Section 2, a new subsection, "A value between two tokens: ask once, then snap or keep".** Ask the person once, at the start of a rebind, whether a value between two tokens snaps to the nearest token or stays exactly as designed; the answer is the run's default. With no answer, a delta of 4px or less snaps (a tie goes to the larger token) and is listed as a shift, and a larger delta stays raw, flagged and proposed as a token. 4px is stated as the starting default. Every shift is reported with its before and after values. Raw means raw: a value not bound to a Prism3 variable is never left bound to another library's variable or style. The mapping pass points to it.
- **Section 3.** The spacing rule's majority value no longer snaps unconditionally: it binds to the step it matches, and a value between two steps follows the new rule. The off-scale bullet now defers to the new rule. The per-screen log lists shifts with before and after values.
- **Section 7.** The rogue-binding audit counts a raw value still bound to the legacy library's variable or style.
- **Section 9.** The hand-back lists every shift with its before and after values, and every raw value kept with the token it proposes.

**Scope reading.** The decision speaks in px, so the rule covers px values (spacing, padding, gap, radius, size, stroke width). Colors keep the mapping pass's role-and-ΔE treatment; the subsection says so.

**Elsewhere.** No other shipped skill (`prism3-build-ui`, `prism3-theme`, `prism3-motion`, `prism3-bridge`, `prism3-build-screens`, `prism3-build-component`) restates the old rule. `prism3-theme`'s "never rounded to a step" for `layout.marginOverrides` is the engine's own grid input (#3052), not a rebind, and stays.

**Held by.** `lint-skills.ts` check 8 holds five new owner rules, one per placement: ask once, the 4px default by the delta, every shift reported, raw means raw (section 2), and the audit line (section 7). Check 8 held no rule for the old wording. Mutations: "4px" → "6px" fails `#2874 with no answer, 4px decides (section 2)`; dropping the ask-once bullet fails `#2874 ask once, at the start of a rebind (section 2)`.

**Correction (review should-fix).** The 4px rule's "listed as a shift" pattern spanned bullets (`[\s\S]*?`), so moving "and list it as a shift" onto the "More than 4px" bullet passed. It is now bounded to its sentence (`[^.]*?`), and that mutation fails `#2874 with no answer, 4px decides (section 2)`. The other four `#2874` rules had no unbounded span.
