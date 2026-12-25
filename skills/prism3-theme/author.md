# prism3-theme — how to author

Part of the `prism3-theme` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## How to author

1. **Pin the anchors in OKLCH.** Convert the brand's exact hero hex to OKLCH with
   `npx tsx packages/engine/oklch.ts '#2f6b4f'` and set `primary` to the object it prints. Do
   the same for accents (`brandColors`). The engine also takes the hex itself
   (`primary: "#2f6b4f"`; an 8- or 4-digit hex has its alpha dropped) and records the converted
   value in its notes, but the numbers in the brief are what a reader and a diff can check. Pin the brand's *real* colors —
   the engine reproduces an anchor exactly (ΔE00 ~0) and grows the ramp around it, so
   fidelity to the brand comes from accurate anchors, not from you placing steps. When a
   palette needs more than one exact color (several brand blues, or several of a client's
   grays), add up to three more in `primaryPins`, `neutral.pins` or a `brandColors` entry's
   `pins`, in OKLCH or hex. Each is pinned exactly at the step nearest its lightness (CIE L*),
   and the ramp bends through it. A color the palette cannot place is refused with the reason
   (too far from the palette's hue, on a step another color holds, out of order, on step 500
   outside the contrast pivot, or near white or black); read the message and change the
   color, or give it its own palette in `brandColors`. Nothing is moved for you.
2. **Choose the neutral cast.** `neutral: { hue, chroma }` derives a gray with a hint of
   the brand (low chroma — 0.004–0.01; over 0.03 is refused). Both take words too: `hue` is `warm` or `cool`; `chroma` is `pure`,
   `subtle`, `tinted` or `saturated`. `auto: true` keeps the hue on the primary's; `hue` is still required. If the brand ships a *specific* gray, pin it with
   `neutral: { hue, chroma, anchor: {l,c,h} }`. `hue` and `chroma` are still required; the
   anchor overrides them, so set them to the anchor's own hue and chroma. More than one
   brand gray goes in `neutral.pins` (up to three more beside the anchor). Warm and cool grays
   then share one ramp, so its undertone shifts from step to step.
3. **Decide action.** If the brand's interactive color *is* the hero, do nothing
   (`action` defaults to `primary` — the engine notes it so it stays a confirmed choice).
   A hero far from mid-lightness is placed on its ramp by lightness, and the action fill is a
   different step chosen for contrast. If the button must be the exact hero, check
   `interactive.primary.fill.rest` in the `.ai.json`.
   If interactive UI uses an accent, set `actionPalette: <accent-name>`. Links follow the action
   palette unless you set `linkPalette` — point it at `primary`, `neutral`, or an accent to give links
   their own color; a non-color-distinct choice (like `neutral`) is flagged to underline links (WCAG 1.4.1).
4. **Map adjectives → `personality`, and let the engine resolve them.** This used to be a
   judgment you made silently; it is now a controlled vocabulary the engine resolves **and
   logs**, which is the point — a choice made for the brand should be as visible as one you
   made yourself. Read the brief's language, map it onto the traits, and set them:

   ```yaml
   personality: [energetic, premium]     # in priority order
   ```

   | Trait | What it sets |
   |---|---|
   | `energetic` | snappy motion, expressive type scale |
   | `calm` | relaxed motion, subtle neutral fill |
   | `premium` | expressive type scale, crisp shadows, subtle neutral fill |
   | `restrained` | crisp shadows, subtle neutral fill |
   | `bold` | strong neutral fill, expressive type scale, display up to 3xl |
   | `generous` | spacious density, **round corners**, wider reading column |
   | `dense` | compact density, wider container |
   | `soft` | soft corners, soft shadows |
   | `sharp` | square corners, crisp shadows |

   **A trait only fills a lever you
   left absent**: anything you set explicitly always wins, and the engine records what it
   declined to change. Between traits, the first listed wins.

   Your judgment still does the real work, one step earlier: the brief says "sassy,
   irreverent, fresh" and *you* decide that lands on `[energetic, bold]`. The vocabulary is
   closed, so an unrecognized word is rejected rather than silently ignored — map to the
   nearest trait rather than inventing one. Sliders take the same words directly
   (`radiusScale: soft`), and anything the brief doesn't speak to stays at its default.
5. **Write the prose body.** One or two paragraphs of intent — what the brand feels like,
   why action is (de)coupled, why the page is tinted. It's the rationale, and downstream
   authoring agents read it.
