# prism3-build-screens — set up the theme

Part of the `prism3-build-screens` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## 2. Set up the theme

**Code.** Five steps, in this order:

1. **Install the brand's registry item, not the plain CSS.** `npx shadcn add` with the registry
   URL or the exported registry item: `<brand>.shadcn.registry-item.json` from Studio, or
   `shadcn/<brand>.registry-item.json` from the CLI or the MCP. The item carries the rules
   for focus rings, the destructive Button and link and error text that the plain CSS (`<brand>.shadcn.css` from Studio, `shadcn/<brand>.css` from the CLI or
   the MCP) leaves out. The install steps are in `apps/studio/README.md`, under "The shadcn/ui
   theme".
2. **Make the stock class edits** listed in the same section for the project's style, the `style`
   in its `components.json`. A new project has nova; an older one has `new-york`, with other sizes
   and corners. Without the edits, a solid Button's label can fall under 4.5:1 while it's hovered.
3. **Add the token CSS for the same brand.** The shadcn/ui variables cover only shadcn's own names.
   A component spec binds `space.*`, `size.*`, `radius.*` and the other Prism3 roles, so the page
   needs those as CSS custom properties too. For the house brand, install the
   `@prism3/tokens` tarball. The package isn't on a registry, so build the tarball in a checkout of
   the Prism3 repository and install the file:

   ```bash
   npm ci && npm pack -w @prism3/tokens                # in the checkout; writes prism3-tokens-<version>.tgz
   npm install <checkout>/prism3-tokens-<version>.tgz  # in the page's project
   ```

   For any other brand, write `css/<id>.css` with the CLI's `--css`
   or the MCP's `export_theme` with `css` in `include`, as `prism3-build-ui` rule 3 says. If the
   brand has no brief, so neither can run, build the token CSS with stock Style Dictionary over the
   brand's token files, one `[data-theme="<mode>"]` block per mode, and list that build under
   Invented. #4636 tracks an export that makes this step unnecessary. Each mode is a
   `[data-theme="<mode>"]` block, so the mode switch below reaches it.
4. **Use one mode switch for both themes.** shadcn/ui reads dark mode from a `dark` class on the
   root element; Prism3's token CSS reads it from `data-theme`. Set both from the same switch, in
   the same place, so the two can never disagree:

   ```js
   function setMode(mode) {               // "light" or "dark"
     const root = document.documentElement;
     root.classList.toggle("dark", mode === "dark");
     root.dataset.theme = mode;
   }
   ```

   Pick the first mode from `prefers-color-scheme` before the page paints, so it never flashes the
   wrong mode.
5. **Load the brand font.** The theme names the font family but does not load it. Load the face
   the brief names, and confirm in the render (step 4) that it is the face on screen, not the
   fallback.

**Figma.** Prism3's variables, text styles and components are either in the file, materialized by
the plugin, or published as a team library the file enables. Check which before the first write
(`prism3-rebind`, sections 2 and 8). Bind each frame's variable mode, so switching light and dark
switches the whole frame.
