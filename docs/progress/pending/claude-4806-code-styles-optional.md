## (2026-12-03) — Code styles ship only for a brand that names a code face (#4806)

The owner's decision on #4806 (2026-12-02, option b): the code family is off by default, so client developers stop
receiving a typography family and text styles the brand never uses.

### What moved

- **Engine.** `deriveFamilies` (`theme-type.ts`) treats an omitted `typography.families.code` as `code: null`. The
  opt-out machinery already existed (#415); only the default changed, at the one choke point both the brand build and
  the per-mode re-derivation pass through, so a dark code face on a brand that names none still throws by name.
- **Brands.** The Prism3 template and Aurora name `code: JetBrains Mono` and keep their code styles. The reference
  brand, Harbor and ref-standard name none and drop them. The reference brand's Figma fixture (`fixtures/figma/ref-legacy`,
  the engine-snapshot half) loses `font/family/code` and `text/code/inline/default` with it, and #3077's decided type
  table loses its `code.inline` row.
- **Contract.** `core.font.family.code` and `core.font.typeface.jetbrains-mono` are demoted to brand-dependent:
  MAJOR, `CONTRACT_VERSION` 17.0.0, accepted after the raise. `type.code.*` was brand-dependent already. Recorded in
  `docs/30`.
- **Exports.** The shadcn/ui and Tailwind themes leave `--font-mono` out for a brand with no code face
  (`OPTIONAL_FONT_ROWS`). Only that row may be absent: every other row's missing role still throws.
- **Plugin.** A usage panel on a file with no `code/inline/default` style draws its code spans in the plugin's own
  system monospace (`TOOL_MONO`: Menlo, then Consolas, then Roboto Mono, which Figma serves everywhere). It is not a
  miss any more; a host that loads none of the three names one.
- **Studio.** "None — no code styles" now removes the key instead of writing `null`, and the select reads None from
  any brand that binds no code family.

### Traps

- The build-identity test (`cli.ts stamps the build identity`) counts committed change notes, so it fails while this
  PR's note is untracked. Commit before running `test.ts`.
- The `minimal-weight-swap` corpus member still swaps code's weight, but on the sparse input that is now inert: the
  member keeps its eyebrow half. `type.code.*` needs no member to stay brand-dependent any more.
