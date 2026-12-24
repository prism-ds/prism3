# prism3-build-screens — compose

Part of the `prism3-build-screens` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## 3. Compose

**Prefer Prism3's own component on each surface.** Where Prism3 has the component on the target
you are building, place it. Where it doesn't, use the stack's equivalent, restyled to the Prism3
spec, and record it as a stand-in under **Stand-ins** in the ledger, naming the Prism3 component
it stands in for. Never use a stack component where Prism3's own exists on that surface.

- **Figma:** Prism3's components are in the file or its library. Place each one as an instance,
  attached; never detach one, and never restyle its layers to match a mockup (`prism3-rebind`,
  section 1). A piece no component covers is a frame you build by hand and name `GAP / `, then
  what it stands for, as that section says. That includes a component Prism3 only plans: a card
  is a hand-built frame named "GAP / Card", counted in the ledger. Build the phone-width frame
  from the same components as the desktop frame. Draw each overlay state in a frame the height of
  the viewport, so the dialog's placement and the scrim behind it read as an overlay.
  **A script creates the layers, not the agent link.** No agent-link command draws a frame, a text
  layer or an instance in the design, or deletes one, and the released plugin runs no script
  (`run-code` is in development builds only). Create them with a script through Figma's own MCP
  connection, and read the traps in `prism3-rebind`, section 4, first. When the components come from a
  library, `component-keys` run in that library's file lists the keys to place. Then adjust and check the layers with the commands.
- **Code:** Prism3's components don't ship as code yet; coded components are planned (#3408). So
  in code, each Prism3 component you place is the stack's equivalent, restyled to that
  component's spec, and each one is a stand-in. As each Prism3 code component ships, its stand-ins
  are swapped for it.

**Build each stand-in from its spec, not from the stock component.** For each one:

1. Get the component's spec resolved for your brand: `get_component` with the brand, or the
   brand's component contracts (`prism3-build-ui`, "Say what you can't build").
2. Bind the stack primitive's height, padding, gap, radius, colors and type to the tokens the spec
   names. Stock sizes are not Prism3's: measure each stock primitive against its spec, because a
   stock button or switch drawn smaller than the spec passes every name check and still fails the
   44px target floor (`size.md.min-height`).
3. Remove the stock motion and use the recipe in `prism3-motion`.
4. Note in the ledger what still differs from the spec, such as a dialog with no shadow.

**In code, a piece Prism3 has no component for is still left out.** A stand-in always names the Prism3
component it stands in for. A name that appears only in a `planned` list, or nowhere in the
catalog, has no spec to restyle to, so it gets no stand-in: leave it out and name it, as
`prism3-build-ui` says under "Say what you can't build". On the Figma canvas it is a `GAP / `
frame instead, as above.

**Next to a destructive action, the routine action uses the neutral button.** On a screen that
also has a destructive action (Delete account beside Save), the routine action is `button-neutral`,
not the primary `button`, and the destructive one is `button-destructive`. This holds for every
brand, not only one whose primary is close to its destructive color, so the routine action never
looks like the destructive one.

**Lay out the page shell with the layout tokens.** The content width is a `container.*` token and
each layout change happens at a `breakpoint.*` token. Don't type a pixel width for either. No role stands
in front of them, so bind them directly: `<brand>.ai.json` marks both consumable and says what each one is for.
