## (2026-12-24) — Six checks that could pass while something was wrong, or fail while nothing was (#1915, #2101, #4457, #6159, #6173, #6174)

**What changed.** Tests, build checks and types only. No built file changes.

- **#1915** A message field whose type changes in `messages.ts`, or a validator that answers as another message, is a compile
  error in Studio that names the field. Before, the panel dropped the value and nothing said so.
- **#2101** `test:verdict` and `test:start` refuse an `ui.html` older than its sources, with the check the other browser suites
  use.
- **#4457** The plugin's build no longer reads `z / root`, minified, as the home directory of someone who builds as root.
- **#6159** Undo load after two steps from a file brand that didn't open turns the writes off again, for the first reason.
- **#6173** The Tokens page's values: a mode's own units, and `rgb()` colors.
- **#6174** An update that leaves the wrong nested member names it.

**What a diff cannot show.** #1915 found three fields the plugin can send with a value the panel's type has no place for. All
three are meant, so they are listed with the reason. The one worth knowing is `panels-clean-result.of: 'tables'`: `HostMessage`
would read it as the usage panels' count, and only a line in the plugin's `main.ts` keeps it from the panel.

#6174's question, whether another check names the wrong member first, has an answer: none does. With the loop emptied, the update
reads as clean.

#6173's `rgb()` case can't come from a brand today. `brandTheme` always writes hex, and only the legacy regression theme writes
`rgb()`, so the test sets the theme's format itself.

**Trap.** #2101 compares file times. Anything that rewrites a source after the build, such as `git checkout` of one file, needs a
rebuild first. The suite says which file.
