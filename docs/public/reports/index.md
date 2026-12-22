# Analysis reports

Generated reports on the 76 registered components, read from their definitions and the emission, and one on a recorded agent eval. Each report is a page and a JSON twin with the same data; `regen.ts --check` fails when either is stale.

| Report | Covers | JSON |
|---|---|---|
| [Token usage](token-usage.md) | every token: which components, parts, variants and states bind it, the inverse per component, and the tokens no component binds | [token-usage.json](token-usage.json) |
| [Component dependencies](component-dependencies.md) | what nests what, directly and transitively, and which components a change reaches | [component-dependencies.json](component-dependencies.json) |
| [Component comparison](component-comparison.md) | state sets, variant axes, props, size rungs and defaults side by side, with every difference between peers | [component-comparison.json](component-comparison.json) |
| [Props vocabulary](props-vocabulary.md) | every prop name with its components, types and value sets, and where one name takes several value sets or two names read as one concept | [props-vocabulary.json](props-vocabulary.json) |
| [Icon usage](icon-usage.md) | which glyphs each component draws, and which icon-set glyphs no component names | [icon-usage.json](icon-usage.json) |
| [Agent eval](agent-adherence.md) | how well a coding agent followed Prism3 in one recorded run, with and without the build-ui skill, every failure included | [agent-adherence.json](agent-adherence.json) |

For agents: [index.json](index.json) lists the same reports.
