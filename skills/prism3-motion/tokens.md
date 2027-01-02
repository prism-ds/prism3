# prism3-motion — the tokens and the patterns

Part of the `prism3-motion` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## The tokens you bind

Bind a **preset** where one fits the change, and otherwise the **role** a family offers, never the
shape or step behind it. The preset or role says why; the brand picks the value.

| Family | Roles | Use it for |
|---|---|---|
| `motion.preset.<name>` | `state`, `fade`, `crossfade`, `move`, `reveal`, `draw`, `surface`, `expand`, `step`, `settle`, `pop`, `press` | One kind of change, timed as a whole. Each preset has `.duration`, `.easing`, `.delay` and `.duration-reduced`, and `.transition` bundles the first three. Bind these first. |
| `motion.preset.<name>.exit` | on `fade`, `reveal`, `draw`, `surface`, `settle`, `pop`, `expand` | The closing half of an arriving preset, with the same five slots: one step shorter, on the exit role. `expand`'s is timed like its opening until the brand sets it. Bind it for the leave, so a brand that re-times the leave changes it in one place. |
| `motion.duration.*` | `instant`, `fast`, `normal`, `moderate`, `slow`, `slower`, `long`, `longer`, `longest`, `slowest` | How long a change takes, shortest to longest. Scaled by the brand's tempo. |
| | `spin`, `sweep` | Loop periods: one spinner turn, one pass of an indeterminate progress bar. Not tempo-scaled. |
| `motion.duration-reduced.*` | the same role names | The twin of each duration under `prefers-reduced-motion`: a short fade that always shows. |
| `motion.easing-role.*` | `default`, `enter`, `exit`, `emphasized` | The curve, named by what the change does. |
| `motion.easing.*` | `linear`, `standard`, `decelerate`, `accelerate`, `expressive`, `calm`, and any curve the brand adds | Curve shapes. Reach for a shape only where no role fits, such as `motion.easing.linear` for a constant-speed loop. |
| `motion.spring.*` | `snappy`, `gentle`, `bouncy`, `effects`, `soft` | Physical motion for things a person drags, flicks or releases. `effects` moves opacity and color and never overshoots; `soft` settles slowly and never overshoots either. |
| `motion.spring-easing.*` | the same spring names | A spring as a CSS curve, for code that can't run a spring. |
| `motion.spring-duration.*` | the same spring names | How long that spring takes to settle. Play the curve over it. |
| `motion.delay.*` | `show`, `min-show`, `hide`, `skip`, `hold` | How long a tooltip or a busy indicator waits before it shows, the least time a shown one stays, how long a tooltip waits before it hides, the window in which the next tooltip shows at once, and how long a swapped label, such as a confirmation, stays before the first one returns. Not tempo-scaled. |
| `motion.distance.*` | `nudge` | The small offset an element travels as it enters or leaves, such as a toast sliding in. |
| `motion.stagger` | — | The interval between siblings that arrive in sequence. |

**On a phone.** A brand can point a preset at another step or curve below 768px wide. The exported CSS switches the
preset's own names there, in the token CSS, the Tailwind theme and the shadcn/ui theme, so bind the preset once and write
no media query for its timing. A component that binds `motion.duration.*` itself doesn't switch. Reduced motion still wins. In the `.ai.json` sidecar, the entry of a
preset that switches says what it follows on a phone. Figma doesn't show phone motion yet: its animations play the preset's
timing for every width, so check a phone in the browser.

The `.ai.json` sidecar has one entry per motion token, with what it's for. Its `motion_presets` block
names each preset's tokens and, in `resolves_to`, what each slot points at for this brand, exit half
included. Read it when the table above doesn't settle a choice.

## Patterns: what a component's motion moves

A **pattern** is one component half that moves, such as `dialog/enter`. It lists its **tracks**: each
moves one element through one property group (opacity, transform, size or color) on a named preset,
with the element's own distance or start scale, and says what the track does under reduced motion.
A track may also say what it starts `after`, `motion.stagger` or a duration step: delay it by that
token, and don't delay it under reduced motion. That wait doesn't change on a phone, even where the
preset it follows is shorter there.
A pattern holds no timing of its own, so the brand's presets still decide every value.

Read the patterns from the `.ai.json` sidecar's `motion_patterns` block, which carries the brand's
own: a brand can re-point a track's preset, distance, start scale or reduced kind, but never add or
drop a track. A component's docs list the patterns it plays. When you animate a component that has a
pattern, play its tracks as listed, on their presets; the recipes in `recipes.md` are those patterns in words.

| Patterns | For |
|---|---|
| `dialog/enter`, `dialog/exit`, `dialog/bottom/enter`, `dialog/bottom/exit`, `dialog/end/enter`, `dialog/end/exit` | Dialog, per placement |
| `toast/enter`, `toast/exit` | Toast |
| `tooltip/show`, `tooltip/hide` | Tooltip |
| `popover/open`, `popover/close` | Popover and menu |
| `accordion/expand`, `accordion/collapse` | Accordion |
| `tabs/select`, `switch/toggle`, `segmented/select` | Tabs, switch, segmented control |
| `fade/in`, `fade/out`, `hover`, `pressed`, `pressed/release` | Any element that fades, and any control's hover and press |
| `step`, `reveal`, `draw/in`, `draw/out`, `settle` | A carousel advancing a slide, content arriving on view, a line drawn on and off, and a moved thing coming to rest. No component plays these yet |
