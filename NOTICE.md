# Work from others

<!-- DRAFT for the owner (#6048). `apps/plugin/test-license.ts` holds this list to the license files in the repository
     and to the packages the products bundle. -->

The [`LICENSE`](LICENSE) file covers Prism3's own work. It doesn't cover what is listed here. Each item belongs to its
owner and keeps its own license.

## In what Prism3 ships

| What | Where | License | Its notice |
|---|---|---|---|
| Inter, a typeface | `apps/studio/chrome/fonts/`, Studio, the Figma plugin and the docs | SIL Open Font License 1.1 | `apps/studio/chrome/fonts/OFL-Inter.txt` |
| JetBrains Mono, a typeface | the same places | SIL Open Font License 1.1 | `apps/studio/chrome/fonts/OFL-JetBrains-Mono.txt` |
| Tabler Icons, the icons in Prism3's own interface | `apps/studio/src/shell/icons/tabler.ts`, Studio and the Figma plugin | MIT | `apps/studio/src/shell/icons/LICENSE-Tabler.txt` |
| Remix Icon, most of the icons a brand gets | `packages/engine/icons/`, Studio, the Figma plugin, and the components a brand gets | Remix Icon License 1.0, not an open source license | `packages/engine/icons/LICENSE`, and `packages/engine/icons/NOTICE.md` for the few drawn for Prism3 |
| Provider marks: payment, sign-in and social logos | `packages/engine/marks/`, all of them in Studio, some in the Figma plugin, and the components a brand gets | None given. They are their owners' trademarks. | `packages/engine/marks/NOTICE.md` |
| `jszip`, and the `pako`, `lie`, `immediate` and `setimmediate` inside it | TokenPress, the exporter plugin | MIT (`jszip` also offers the GPL, version 3) | Not complete: the built plugin has `jszip`'s copyright line, and not the license text. [#6753](https://github.com/prism-ds/prism3/issues/6753) is to add it. |

## In the repository only

| What | Where | License | Its notice |
|---|---|---|---|
| shadcn/ui component source | `docs/superpowers/notes/4617-build-screens-rerun/app/src/components/ui/`, a test run | MIT | `docs/licenses/LICENSE-shadcn-ui.txt` |
| shadcn/ui component markup | `packages/tokens/qa/shadcn-components.html`, a page a check draws | MIT | the same file |
| Class names read from shadcn/ui | `packages/engine/schema/shadcn-classes.json`, which a check compares with | MIT | the same file |
| Lucide icons | `packages/tokens/qa/shadcn-components.html` | ISC, and MIT for the icons it took from Feather | `docs/licenses/LICENSE-lucide.txt` |
| Feather icons | `apps/tokenpress/design/ui-sketch.html` and `apps/tokenpress/design/ui-sketch-v2.html`, two design sketches | MIT | `docs/licenses/LICENSE-feather.txt` |
| Inter and JetBrains Mono, whole, inside the page | `docs/superpowers/ui-redesign/concept-v6.html` and `docs/superpowers/ui-redesign/style-tiles/style-tiles.html`, two design pages | SIL Open Font License 1.1 | The two font files in the table above |
| Remix icons | `docs/superpowers/ui-redesign/concept-v6.html` | Remix Icon License 1.0 | `packages/engine/icons/LICENSE` |
| Vite's starter files | `docs/superpowers/notes/4617-build-screens-rerun/app/` | CC0 1.0: Vite gives up its rights in them | None needed |

The OKLab color conversion in `packages/engine/color.ts` uses the matrices its author published, and credits them there.

The tools that build and test Prism3 are npm packages that `package-lock.json` names. They are installed, not copied
here, and each keeps its own license.
