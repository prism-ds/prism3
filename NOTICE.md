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
| Remix Icon, most of the icons a brand gets | `packages/engine/icons/`, and the components built from it | Remix Icon License 1.0, not an open source license | `packages/engine/icons/LICENSE`, and `packages/engine/icons/NOTICE.md` for the few drawn for Prism3 |
| Provider marks: payment, sign-in and social logos | `packages/engine/marks/`, and the components built from it | None given. They are their owners' trademarks. | `packages/engine/marks/NOTICE.md` |
| `jszip`, and the `pako`, `lie`, `immediate` and `setimmediate` inside it | TokenPress, the exporter plugin | MIT (`jszip` also offers the GPL, version 3) | The comment at the end of the built `apps/tokenpress/dist/code.js` |

## In the repository only

| What | Where | License |
|---|---|---|
| shadcn/ui component source, copyright (c) 2023 shadcn | `docs/superpowers/notes/4617-build-screens-rerun/app/src/components/ui/`, a test run | MIT |
| Class names read from shadcn/ui | `packages/engine/schema/shadcn-classes.json`, which a check compares with | MIT |
| The Vite starter files | `docs/superpowers/notes/4617-build-screens-rerun/app/` | MIT |

The OKLab color conversion in `packages/engine/color.ts` uses the matrices Björn Ottosson published, and credits them there.

The tools that build and test Prism3 are npm packages that `package-lock.json` names. They are installed, not copied
here, and nothing Prism3 ships contains them.
