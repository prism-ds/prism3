# tools/figma-mcp — drive the Figma test loop through `use_figma`

A runbook for an agent. It applies a Prism3 theme, builds components, reads the file back and
reports — through the Figma MCP's `use_figma` tool, with the Prism3 plugin closed (#111, #1553).
§5 is the other mode: the plugin **open** in the owner's Figma with its agent link on, driven by
command through the file (`agent-link.ts`).

**It runs only against a file the owner has designated as a scratch file.** Every script writes to
the file it runs in. If you have not been given a scratch file by name or URL, stop and ask for one.
Never run these scripts against any other file, including a file you created yourself.

## What it is

Every script is plain JavaScript for one `use_figma` call (top-level `await` and `return`, at most
45,000 characters against the tool's 50,000 limit). Each one carries its slice of the plan as data and
a bundle of the **plugin's own executors** — `write-figma.ts`, `write-styles.ts`,
`write-grid-styles.ts`, `write-text-styles.ts`, `preflight.ts`, `preload-fonts.ts`, `persist-figma.ts` —
so the paste path and the plugin path are the same code. `apps/plugin/test-mcp-paste.ts` runs both
against one file model and checks that they leave the same file; it runs in the plugin's `test` gate.

| File | What it does |
|---|---|
| `plan.ts` | Writes the numbered scripts and `manifest.json` for one brand. |
| `report.ts` | Reads the saved results and prints one pass/fail summary. |
| `agent-link.ts` | Prints the short `use_figma` scripts that send a command to the running plugin and read its result (§5). |
| `apps/plugin/mcp-paste.ts` | The generator both CLIs call (slicing, bundling, the plan comparison). |
| `apps/plugin/src/mcp-steps.ts` | The runtime inside each script. |

## 1. Generate

```bash
npx tsx tools/figma-mcp/plan.ts --brand aurora --apply --build all --cleanup --out /tmp/p3-run
```

- `--brand` takes a `.design.md` path (either dialect) or an example id: `aurora`, `harbor`,
  `ref-legacy-redesign`, `ref-standard`.
- `--apply` writes the theme scripts: pre-flight, writes, read-back.
- `--build all` (or `--build button,text-field`) writes the component scripts in dependency order —
  a def's nested and swapped-to defs come first — then one read-back per component page. A set's
  first script places its page (`component-place`); its chunks then switch to that page by name.
- `--cleanup` also writes the wipe scripts into `<out>/cleanup/`.

The output is `001-….js`, `002-….js`, … and `manifest.json`. Each manifest entry has `order`,
`file`, `phase`, `label`, `purpose`, `expect` (what a clean result looks like) and `chars`.

## 2. Run

Load the `figma-use` skill before the first call, as the Figma MCP requires. Then, for each script
in `manifest.json` order:

1. Read the file and pass its whole content as the `use_figma` code, unchanged.
2. Save the returned value, unedited, as `<out>/results/NNN.json` (NNN = the script's `order`).
3. Check `ok`. Continue only on `ok: true`.

Rules:

- **One script per call, in order, never two at once.** Later scripts depend on earlier ones — the
  color alias scripts bind to variables the create scripts wrote.
- **Pre-flight first, all of it.** The first scripts are read-only pre-flight checks. If any of them
  returns `ok: false`, stop: write nothing, and report its `conflicts` — a same-named collection or
  style Prism3 did not create, or a variable of another type.
- **Stop on a failed write.** A result with `threw`, `misses`, or `refused` is `ok: false`. Report it
  and stop. Every script is safe to re-run once the cause is fixed: writes are find-or-create by name,
  component members already in the file are skipped.
- **Do not edit a script.** A change to one slice is invisible to the read-back and the report.
- **Do not add page loops.** Each component script switches to its own page once. Pages are the unit
  of a call.
- **Return values are the only channel.** The scripts log nothing; everything is in what they return.

The expected result for a clean run: every theme step `ok: true` with `misses: []`, every component
step `ok: true`, and the read-backs returning data for the report.

## 3. Report

```bash
npx tsx tools/figma-mcp/report.ts --manifest /tmp/p3-run/manifest.json --results /tmp/p3-run/results
```

The summary starts with `VERDICT: PASS` or `VERDICT: FAIL`, then three lists:

- **FAIL** — pre-flight conflicts; a step that threw, missed or had a write refused; a read-back that
  disagrees with the plan (missing variable, wrong type, scope, value or alias, missing mode or style,
  a text style not bound to its variable); a component step with misses; a set whose variant count
  differs from the plan.
- **WARN** — orphaned variables and stranded collections (reported, never deleted, as in the plugin),
  text styles skipped for a missing font, renames refused.
- **INFO** — counts, which shared-plugin-data mode the host used, and which page-loading path each
  component took.

Report back to the owner: the verdict, every FAIL line as printed, the WARN lines, and the INFO line
about shared plugin data. Add `--json` for machine-readable output.

## 4. Wipe the scratch file between runs

Run the scripts in `<out>/cleanup/` in order, one per call, the same way. They remove **only** what
Prism3's provenance identifies, and return what they kept and why:

- a variable collection only if it carries Prism3's mode-ownership stamp (#1581) **and** every variable
  in it sits under this brand's root;
- a style only if its name is in this brand's plan **and** its description is the engine's own;
- the persisted brand input on the file;
- on each component page, the sets and components this manifest names; then the page itself, only if
  that left it empty.

Section-header pages and dividers stay, and so does anything unstamped or hand-described. This is the
conservative reading — the owner's decision on a wider wipe is open (see the PR).

## Shared plugin data, and the ledger fallback

The theme writes two records as shared plugin data: the mode-ownership stamp on each collection (read
by the pre-flight to tell Prism3's collections from a designer's) and the persisted brand on the file.
The Figma MCP's guidance lists `setPluginData` as unsupported and says nothing about
`setSharedPluginData`, so every script probes it and reports the answer in `shared`:

- `{ mode: 'live' }` — the records are in the file, exactly as the plugin writes them.
- `{ mode: 'ledger', reason }` — the host refused them. The scripts keep going and return the records
  they would have written in `ledger`. Run `report.ts … --ledger-out <out>/ledger.json`, and pass
  `--ledger <out>/ledger.json` to the next `plan.ts` run **for the same file**. Without it, the next
  run's pre-flight reads the first run's collections as someone else's and refuses.

A ledger is keyed by collection id and is valid only for the file it came from.

## 5. Drive the running plugin instead (the agent link, file mailbox)

Sections 1–4 run the plugin's executors with the plugin **closed**. The agent link is the other way
round: the **real plugin, open in the owner's Figma**, does the writing, and you trigger it and read
the output. Every command runs through the same main-thread handler the panel's button reaches, and
the result carries the verdict the panel would show plus the structured facts behind it.

**Precondition — ask for it, never assume it.** The owner opens the file, runs the Prism3 plugin, and presses
**Agent off** at the foot of the left rail, so it reads **Agent on** (or turns on **Agent link** on the library home). A released
plugin starts with it off at every launch; a development build remembers it. While it is off, the
plugin ignores the mailbox entirely, and a command you queued before it was
switched on is answered `stale` rather than run. The same scratch-file rule as above applies: the
commands write to that file.

Each step below prints one short script. Pass it to `use_figma` whole, as in §2.

```bash
npx tsx tools/figma-mcp/agent-link.ts link                              # is anyone listening?
npx tsx tools/figma-mcp/agent-link.ts send status                       # prints the script; the id goes to stderr
npx tsx tools/figma-mcp/agent-link.ts send apply-theme --brand aurora
npx tsx tools/figma-mcp/agent-link.ts send build-components '{"def":"button"}'
npx tsx tools/figma-mcp/agent-link.ts send file-setup
npx tsx tools/figma-mcp/agent-link.ts send style-guide                                 # every table the file keeps
npx tsx tools/figma-mcp/agent-link.ts send style-guide-select '{"tables":["?"]}'           # lists the table keys: refused, nothing saved
npx tsx tools/figma-mcp/agent-link.ts send style-guide-select '{"tables":["<table key>"],"view":null,"add":true}'  # keep a table; name the ones kept already too
npx tsx tools/figma-mcp/agent-link.ts send style-guide '{"tables":["<table key>"]}'       # one kept table, by key
npx tsx tools/figma-mcp/agent-link.ts send prune '{"confirm":false}' --brand aurora
npx tsx tools/figma-mcp/agent-link.ts send readback
npx tsx tools/figma-mcp/agent-link.ts send update-file                                 # a check: what Update file would do
npx tsx tools/figma-mcp/agent-link.ts send update-file '{"confirm":true,"previewHash":"<from the check>"}'
npx tsx tools/figma-mcp/agent-link.ts send panels-clean '{"of":"specs"}'                # a count: what Clean up would remove
npx tsx tools/figma-mcp/agent-link.ts send inspect '{"ids":["12:34"],"depth":1}'          # read-only: any layer
npx tsx tools/figma-mcp/agent-link.ts send component-keys '{"sets":true}'               # read-only: keys, in the master
npx tsx tools/figma-mcp/agent-link.ts send audit-frames '{"ids":["12:34"],"legacy":{"components":["Old Button"]}}'
npx tsx tools/figma-mcp/agent-link.ts send snapshot '{"id":"12:34","scale":1}'          # read-only: a local PNG
npx tsx tools/figma-mcp/agent-link.ts send size-usage '{"defs":["button"]}'             # read-only: uses per size
npx tsx tools/figma-mcp/agent-link.ts send activity '{"limit":5}'                       # read-only: the Activity drawer's runs
npx tsx tools/figma-mcp/agent-link.ts send context                                      # read-only: what the open file is
npx tsx tools/figma-mcp/agent-link.ts send set-properties '{"version":"Before rebind","edits":[{"id":"12:34","props":{"Size":"lg"}}]}'
npx tsx tools/figma-mcp/agent-link.ts send swap-instances '{"version":"Before swap","swaps":[{"id":"12:34","to":{"key":"<component key>"}}]}'
npx tsx tools/figma-mcp/agent-link.ts send restyle-text '{"version":"Before restyle","mode":"match-style","ids":["12:40","12:41"]}'
npx tsx tools/figma-mcp/agent-link.ts send rename-layers '{"version":"Before renames","rule":"component-name","ids":["12:34"]}'   # a preview
npx tsx tools/figma-mcp/agent-link.ts send rename-layers '{"version":"Before renames","rule":"component-name","ids":["12:34"],"confirm":true,"previewHash":"<from the preview>"}'
npx tsx tools/figma-mcp/agent-link.ts send set-layout '{"version":"Before spacing","edits":[{"id":"12:50","itemSpacing":"pds3/space/200","padding":{"top":"pds3/space/300"},"sizing":{"h":"FILL"}}]}'
npx tsx tools/figma-mcp/agent-link.ts send annotate '{"version":"Before notes","add":[{"id":"12:50","label":"Gap: no divider component"}]}'
npx tsx tools/figma-mcp/agent-link.ts send set-text '{"version":"Before copy","edits":[{"id":"12:40","characters":"Pay now"}]}'
npx tsx tools/figma-mcp/agent-link.ts read <id>                          # the result, or where the command is
npx tsx tools/figma-mcp/agent-link.ts read <id> --path result.data.apply.misses
npx tsx tools/figma-mcp/agent-link.ts done <id>                          # after --path reads: the plugin may clear it
```

The loop:

1. Run the `link` script. `link.on: true` means the plugin is listening, unless `standby` is false and
   `transports.mailbox` is false too: then nothing takes a command sent through the file, so ask the owner
   to switch the link off and on. `null` (or `on: false` from a
   build before #4735) means ask the owner to switch the link on. The plugin removes its `link` record
   when the link is switched off or the plugin closes.
2. Send `status` first and read it back. It confirms the round trip and reports the engine version,
   the plugin build (#836), the file's themed state and the commands this build answers.
3. Send one command, then run its `read` script until it returns a result rather than
   `{ pending: true }`. `queued: true` means the plugin has not taken it yet; `claimed: true` means it
   is running. The plugin polls about once a second and runs one command at a time, in send order, so
   send the next command after the previous one has a result. A full `read` collects the result (#4747): the
   plugin clears it at its next poll, so keep what the read returns. A read with `--path` leaves the result in
   place; run `done` once you have read what you need.
4. Check `ok`. On `ok: false`, `error` says why the command was not run (`unknown-command`,
   `bad-version`, `bad-args`, `stale`, `busy` while another write runs, `newer-file` when a newer release wrote the file,
   `needs-person` when `panels-clean` would remove style-guide tables, which the mailbox can't ask about, `handler-threw`); otherwise `result.verdict` is the panel's
   own verdict and `result.data` holds the detail.

On a fresh file, send `file-setup` again after `apply-theme`: setup draws the Cover only from the brand the file
holds, and `apply-theme` does not draw it (#3467, Q6 A).

What a result holds (`apps/plugin/src/agent-protocol.ts` is the definition):

| Field | What it is |
|---|---|
| `v`, `id`, `cmd`, `startedAt`, `finishedAt` | the envelope; `v` is the protocol version |
| `ok` | the action's own verdict — `false` whenever `error` is set |
| `engineVersion`, `transport` | which engine ran it, and `mailbox` |
| `fileName` | the file it ran in (#6011) |
| `stopped` | present when somebody stopped the run: by whom, and when |
| `result.verdict` | the message the panel would have shown: `apply-result`, `component-result`, `file-setup-result`, `style-guide-result`, `prune-result` or `seed-info`, headline and summary byte for byte |
| `result.data` | the facts behind the verdict: misses by axis, orphans, stranded collections, renames (`apply`); the component report, its counters and telemetry (`build`); the prune plan (`prunePlan`); the file-setup pages (`fileSetup`); every style-guide table and its diff (`styleGuide`); the contract checks (`readback`) and a census of every component page with each set's own build report (`components`) |
| `result.logs` | every console line the plugin printed while the command ran |
| `progress` | `component-progress` readings for a build (phase `build`, `wire` or `retry`), and a style-guide run's tables (phase `table`: `done` of `total`, `chunkMs` what the last table took) |
| `error` | `{ code, message }` for a command that was not run |

A result larger than 90 kB is split across several keys; the `read` script reassembles it. If a result
is too large to return in one `use_figma` call, read one subtree with `--path`.

Rules:

- **One command in flight at a time.** Send, read until done, then send the next.
- **Send only the arguments a command takes** (#6012). Any other is refused `bad-args` by name before anything runs, with
  the closest one it does take. `confirm: false` is refused by a command with no preview, such as `set-properties` or
  `apply-theme`: it writes as soon as it runs.
- **Work up to a full style guide one table at a time.** `style-guide` takes `tables`, a list of table keys, such as
  `color|<collection id>|<group path>`. A title is refused with `bad-args` (#5404). To list the file's keys, send
  `style-guide-select {"tables":["?"]}`: no table has that key, so it saves nothing and `result.verdict.error` names
  every key. `style-guide` draws only the tables the file keeps, Docs › Style guides' choice (#5410). A file nobody has chosen for,
  with no style guides drawn, keeps none. So keep each table before you draw it, with
  `style-guide-select {"tables":["<table key>"],"view":null,"add":true}`. Name the tables kept already too: the add drops any
  it isn't given. If a table asked for isn't kept, the whole command is refused, nothing is written, and
  `result.verdict.summary` holds the request that adds it. A finished run also gives each table's key in
  `result.data.styleGuide.tables`. A key that matches no table
  is reported in `result.verdict.summary`. A run limited to chosen tables never deletes or reports another
  table as stale; run without `tables` to have the generator judge those.
  That takes a file that keeps every table (`style-guide-select {"choice":"all"}`) and no `collections` or `types`: with
  only some kept, the run is limited to them.
- **`prune` with `confirm: true` deletes.** Send the preview (`confirm: false`) first and report its
  `result.verdict.summary` to the owner before sending the delete. The delete echoes the preview's
  `result.data.previewHash` as `args.previewHash`, and is refused when the file has changed since, or does not hold the
  brand sent (#3697 R6). It saves a named version before the first removal.
- **`update-file` is the panel's Update file, from a check** (#4994, #5402). The check lists the Queue's rows in
  `result.data.updateFile.groups` and gives a `previewHash`; report it, then send the confirm with that hash. The confirm
  updates the due sets and draws the usage panels, style guides, specs and cover listed. Set up file, Theme and the sets
  waiting to be added are `file-setup`, `apply-theme` and `build-components`.
- **The four node reads write nothing** (`inspect`, `component-keys`, `audit-frames`, `snapshot`). They post no
  verdict: `result.verdict` is `null` and the facts are in `result.data`. A layer that cannot be read is listed in
  `unreadable`, and a capped walk says `truncated: true`. `snapshot`'s PNG is this session's render (`local: true`),
  not the server's: confirm slot and swap work with a server read-back. A snapshot of a big frame is chunked.
- **`stop-run` stops a run an agent started** (#4994), over the desktop bridge: `figma_run {"cmd": "stop-run", "args": {"id": "<run id>"}}`,
  with the id `figma_status` lists under `running` or a timed-out `figma_run` names. An update stops after its set and a
  style guide after its table; nothing is undone. A check runs to its end, and the answer says so. The run's own result then carries `stopped: { by: "agent", at }`. A run
  a person started is never stopped. Through the mailbox it waits behind the run, so it answers that none is going.
- **`size-usage` writes nothing either** (#5556). For each component with sizes it counts the instances of each size in
  the open file: `placed` by a person (with where; slot content and a changed nested layer included), `inPrism3` (in
  components Prism3 built and the panels it drew) and `inInstances` (layers that show what their instance's own component
  holds). `defs` limits it to those component ids; left out, it reads every one and lists in `missing` those not found
  under their names. A size marked `incomplete` is not known to be unused, whatever its counts: the component's
  `incomplete` says why. Files that use the library are never counted.
- **`activity` writes nothing either** (#3309). It returns the Activity drawer's runs this session, newest first, the
  panel's own runs included: read it to diagnose a run the owner started, such as "built with problems", instead of
  asking for the drawer's text. `result.data.runs[].problems` lists each set that was not clean and why.
- **`context` writes nothing either** (#3300). Send it first in a file: it names the stored brand and its modes, the
  variable collections, the sets Prism3 built and which are due (from the as-built ledger alone, so `partial`), the
  commands that read and the ones that write, and what is read-only by default (Q3147.11): pages whose name contains
  FINAL, locked layers and `Original · …` copies, each with its id. Leave those, and anything inside them, unchanged.
- **`set-properties` writes, through the write guard** (#5316). It sets component properties on the instances you list
  (a variant, a boolean, a text, or an instance swap as `{ "key": … }`) and nothing else: no fill, padding, radius or
  size, no other layer, no reset and no removal. `version` is required: it saves a named version with that title before
  its first write or import, and without one it is refused `bad-args` and writes nothing. It refuses a layer on a page whose name
  contains FINAL, a locked layer, an `Original · …` copy, and anything inside one, each listed in `result.data.refused`
  with its `rule`; `protect` adds ids or name patterns and cannot remove a default. Like the reads it posts no verdict:
  read `result.data.changed` (each property before and after) and `refused`. An import by key that stalls refuses its
  own edit after 20 seconds. Confirm the change with a server read-back, as for swap work. It holds the file like every
  other write, as one operation, Layer edits (#5329): sent while another write runs, it is answered `busy` and writes
  nothing, so send it again once that write ends; while it runs, the panel's writes are refused. The canvas shows it
  running, and the Activity drawer, and `activity`, list each run under Layer edits.
- **`swap-instances` writes, through the same guard** (#5316). It swaps each instance you list to a component, as
  `{ "key": … }` (imported; one that stalls refuses its own swap after 20 seconds) or `{ "localId": … }` (a component in
  this file). It calls `swapComponent` on the instance that is already there and never inserts into a slot: an insert
  shows locally but never reaches the server. `version`, the protected layers, `protect`, `busy` and Layer edits work as
  for `set-properties`. Read `result.data.swapped` (each instance's component and size before and after) and `refused`.
  Every result says `serverReadBack: "required"`: confirm each swap with a server read-back before you report it.
- **`restyle-text` writes, through the same guard** (#5316). It attaches a text style to each text layer you list, only
  when the style's font family, font style (the weight; spaces and case aside, so `Semi Bold` matches `SemiBold`) and
  size all equal the layer's. Line height and letter spacing are not compared: the style brings its own, and each one
  it changes is listed in `result.data.changed`. `"mode": "match-style"` takes
  the file's one text style that matches; add `"styleKeys": ["…"]` to match a published library's text styles too, each
  imported by its key (`result.data.styleKeys` has a row for each key). A layer that a local and a library style both
  match is listed as `ambiguous`. `"mode": "instance-counterpart"` takes the style of the same layer in
  the instance's main component. Characters and fills are kept. A layer with no match, more than one, or mixed fonts is
  left as it is and listed in `result.data.unmatched` with its `reason`; `already` lists layers that had the style.
  `version`, the protected layers, `protect`, `busy` and Layer edits work as for `set-properties`.
- **`rename-layers`, `set-layout`, `annotate` and `set-text` preview first, then write through the same guard** (#5317).
  Send one without `confirm`: it writes nothing and saves no version, and `result.data` holds `planned` (each value before
  and after), `refused`, `already` and a `previewHash`. Check `planned`, then send the same args with `"confirm": true` and
  that `previewHash`. If the edits differ, or a listed layer changed since, it is refused `bad-args` and writes nothing:
  preview again. `version`, the protected layers, `protect`, `busy` and Layer edits work as for `set-properties`; a
  preview is also answered `busy` while another write runs. Read `changed` for what was written.
  - `rename-layers` takes `renames` (`[{ id, name }]`), or `ids` with `"rule": "component-name"`, which puts each instance
    back to its component's name. It never renames a page.
  - `set-layout` binds `itemSpacing` and each side of `padding` to a number variable by its exact name in this file, and
    sets `sizing` (`h`, `v`: `FILL`, `HUG` or `FIXED`). A raw number is refused, and so is an instance or anything inside
    one: put the spacing on the layout around it. A variable that is only in a library is not found by name.
  - `annotate` takes `add`, `update` and `remove`. An `index` is the annotation's place on its layer, from 0;
    `result.data.annotations` lists each layer's annotations, so a preview shows which index is which. Every annotation you
    don't list is kept.
  - `set-text` sets text outside instances and keeps its style. For text inside an instance use `set-properties`. A layer
    that mixes text styles is refused, and so is one whose font can't be loaded.
- **What still needs a person in the panel.** Turning the link on, pairing, choosing a file to import, Keep, Overwrite or
  Accept when nobody told you which, and removing something a person edited. No command does these, and none answers a
  question the panel is asking. A plugin can't duplicate a file or restore a version either: ask for the duplicate, or
  build the state you need in a new scratch file with `apply-theme`, `file-setup` and `build-components`.
- **Undo has no command.** Figma doesn't say whose step the next undo takes, so an agent could undo a person's edit. In a
  scratch file nobody else has open, on a development build, `run-code` with `figma.triggerUndo()` straight after a run
  undoes that run (each command that writes is its own undo step, #4158, #6717). Send it through the desktop bridge: through the file
  mailbox the undo takes back the command's own records and leaves the run. Anywhere else, ask the person to press undo.
- **No `cleanup` command exists**, because no panel action removes components. Use §4's scripts.
- **Read each result once, whole, or finish with `done`.** A result is cleared about a second after a full read
  (#4747). One you never read stays until 20 newer results push it out, so read each before sending 20 more commands.
- **One window takes the file's commands** (#4539). If Prism3 is open with the link on in two windows of the file,
  the first holds the mailbox and the other stands by; `link.session` names the holder. The other takes over when
  the holder switches off or closes, or about 30 seconds after the holder's window stops (its `link.beat` stops
  moving). A command waiting at that moment is answered `stale`: send it again.

The keys live under the `prism3agent` namespace of the file's root shared plugin data: `inbox` (yours),
and `claimed`, `unread`, `result:<id>`, `results` and `link` (the plugin's). Each key has one writer, so the two
sides never overwrite each other. `link` exists only while the link is on. Your send script stamps each command
`mailbox: 2`, and the plugin stamps that command's result the same. A full read of a stamped result removes its
command from `inbox`, which tells the plugin it was read, and the plugin clears the result, its claim and its
`results` entry, and each key once it is empty. A result read while the link is off is cleared at the next
switch-on. Scripts from before #4747 send no stamp and never ack: their results stay until retention drops them,
as before. Use one generation of scripts per file: an older `send` drops a newer command's entry as if it were read.

**On the owner's machine, use the desktop bridge instead** (`tools/figma-bridge/README.md`). It runs the
same commands over a localhost WebSocket, with no round trip through the file.

**Not yet verified live:** whether a write made by `use_figma` reaches the owner's open plugin through
multiplayer, and how fast. The plugin polls rather than waits for a change event so that either route
works, but if `read` stays at `queued: true` for more than about ten seconds while `link.on` is true,
report that — it is the first thing this transport needs confirmed.

## What it does not do

- It does not audit per-node component bindings. For that, run `tools/conformance-scan/` against the
  same file after this loop.
- It does not check rendering. The read-back compares names, types, values, aliases, scopes, modes and
  style descriptions and bindings against the plan; how a component looks is for a screenshot.
- It does not rebuild a component that is already in the file — the same stale-set rule the plugin
  follows, since a rebuild would orphan placed instances.
- It has not yet run against a live `use_figma` host. The parity proof is offline, against the plugin's
  in-memory host model; two behaviors are handled both ways and reported, not assumed — shared plugin
  data (live or ledger) and `figma.loadAllPagesAsync` (native, or each page loaded with
  `page.loadAsync()`).

## Notes moved from `tools/CLAUDE.md` (#5397)

The paste-in test loop (#111, #1553): `plan.ts` writes the numbered `use_figma` scripts that apply a
theme, build components and read the file back with the plugin closed; `report.ts` turns the returned
JSON into one pass/fail summary; `README.md` is the runbook, addressed to an agent. **Its gate sibling is
not in this directory, on purpose:** the thing the gate protects is the claim that the paste path writes
exactly what the plugin writes, and both the generator (`apps/plugin/mcp-paste.ts`) and the runtime it
bundles (`apps/plugin/src/mcp-steps.ts`, the plugin's own executors) live in the plugin. So the parity and
size gate is `apps/plugin/test-mcp-paste.ts`, an arm of the plugin's existing `test` step — the two CLIs
here are thin shells over functions that gate already executes (`summarize`, `compareReadback`,
`mergeLedgers`). The runbook's first rule is the one that matters most: the scripts write to whatever
file they run in, so they run only against a scratch file the owner has named.

`agent-link.ts` is the second mode (the agent link, §5 of the runbook): it prints the few-hundred-character
`use_figma` scripts that queue a command for the plugin RUNNING in the owner's Figma and read its result
back through the file's shared plugin data. Same arrangement as the paste loop, for the same reason — the
scripts are generated by `apps/plugin/agent-snippets.ts` and the gate that runs them against the plugin's
real `main.ts` is `apps/plugin/test-agent-link.ts`, an arm of the plugin's `test` step.
