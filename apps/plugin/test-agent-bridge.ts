/**
 * AGENT LINK, TRANSPORT B gate — the local desktop bridge, end to end.
 *
 *   npx tsx apps/plugin/test-agent-bridge.ts
 *
 * Spawns the REAL `tools/figma-bridge/server.ts` as a child process and speaks MCP to it over its stdio,
 * exactly as Claude Code would. Two plugin sides connect to its WebSocket:
 *
 *   1. A HAND-ROLLED client over `node:net` — its own handshake, its own masking and framing, written
 *      here independently of the server's codec (a codec checked against itself proves nothing, docs/34
 *      shape 1). It exercises what a browser never does on purpose: a fragmented message, a frame past
 *      64 KiB (the 64-bit length), ping/pong, an unmasked frame (must be refused), a disconnect mid-run.
 *   2. The PLUGIN ITSELF — the real relay (`src/agent-bridge-relay.ts`, over Node's own WebSocket) wired
 *      to the real `main.ts`, imported under a host model as `test-agent-link.ts` does. A `figma_run`
 *      then travels MCP → server → socket → relay → main thread → the `ACTIONS` table → back, and the
 *      suite spies on the table to prove the command reached the UI's own handler.
 *
 * Arms, by name: mcp · relay/url · instructions/length · instructions/rules · instructions/activity · instructions/status-activity · instructions/same · resources/capability ·
 * resources/list · resources/resolve · resources/public-only · served/no-file-keys (#3300) · pair/on-demand · no-plugin · origin/refused · pair/secret-file · pair/expiry · pair/cap · pair/challenge · pair/wrong-code · pair/replay · pair/limit · pair/no-request · pair/no-evict ·
 * handshake · fragmented · ping · run · stream · progress · big-frame · timeout · unmasked · disconnect · reconnect ·
 * resend/hand · server-proof/<arm> · forget-code/<arm> · pair/relay · pair/not-in-file · pair/refused · e2e/routes · e2e/parity · resend/e2e · resend/running ·
 * #5309 elicit/alias (mutation: `checkFor` not matching an `update-components` check that carries `updateFile` → `#5309 elicit/alias`) ·
 * mcp/args (#2639; mutation: the hand-typed args line back → `mcp/args`) · mcp/build-claim (#4690; mutation: the old timeoutMs text back → `mcp/build-claim`) ·
 * status/commands-none · status/commands-dev · status/commands-release · status/accepted-dev · status/accepted-release (#4690; mutation: run-code dropped
 * from the dev build's list → `status/commands-dev`) · status/commands-after-disconnect (#4690 review; mutation: the `plugin ? pluginState : null` guard
 * dropped → `status/commands-after-disconnect`) · standby/steps-down · standby/words · standby/bridge-runs · standby/no-mailbox-write ·
 * standby/status · standby/takes-over (#4539: with another window's record in the file, this one stands by, writes nothing
 * to the mailbox and keeps its bridge; mutation: `publish` writing `link` on standby → `standby/no-mailbox-write`) ·
 * e2e/link-off · e2e/switch-off · bridge/<read> · envelope/<read> · no-write/<read> · context/commands · context/engine-mcp · context/read-first (#3300 B) ·
 * arm/0-starts · arm/1-starts · arm/<n>-context · arm/<n>-resources · arm/no-leak · arm/1-note · record/calls · record/args · arm/bad-value (#3440;
 * mutation: one sentence of the note leaked into arm 0's figma_status description → `arm/no-leak: arm 0's tools/list …`;
 * one appended to the context refusal's message → `arm/no-leak: arm 0's context refusal …`)
 * tasks/capability · tasks/tool · tasks/plugin · tasks/create · tasks/id · tasks/status · tasks/progress · tasks/result · tasks/notify ·
 * tasks/list · tasks/same-run · tasks/once · tasks/unknown · tasks/reconnect · tasks/failed · tasks/order · timeout/run-id ·
 * skills/capability · skills/list · skills/get · skills/read · skills/files · skills/template · skills/unknown · skills/not-listed · arm/<n>-skills
 * skills/bridge-note · skills/bridge-description
 * (#4646 step 2: prism3-rebind, prism3-build-ui and prism3-bridge as MCP skills, arm 2 only, and prism3-build-screens (#4662); `skills/files` walks each skill's folder
 * itself and compares every file byte for byte, #4661 review. MUTATIONS: consistency-audit.js served stale →
 * `skills/files: skill://prism3-rebind/consistency-audit.js is …`; it dropped from the served set → `skills/files: skills/get
 * lists exactly the files in skills/prism3-rebind/`; the -32002 recode dropped from `bridgeTransport` → `skills/unknown`.
 * prism3-bridge, Q3 A of 2026-11-28: one word of its SKILL.md body changed, its save line (#4754 decision 3) dropped, or its hung-run sentence dropped (#4646 owner decision, 2026-12-02) → `skills/bridge-note`; prism3-bridge dropped from
 * `BRIDGE_SKILLS` → `skills/list`, `skills/bridge-description`; prism3-build-screens dropped from `BRIDGE_SKILLS` → `skills/list`,
 * `skills/read: skill://prism3-build-screens/SKILL.md …`; skills served below arm 2 → `arm/<n>-skills`; prism3-motion or
 * prism3-theme dropped from `BRIDGE_SKILLS` → `skills/list`, `skills/read: skill://prism3-<name>/SKILL.md …`, owner decision
 * of 2026-12-02) ·
 * figma_result/working · figma_result/late · figma_result/once · figma_result/unknown · arm/<n>-tasks · handshake/<asked> (#4646 step 1: figma_run as a
 * task against a fake slow plugin, a reconnect mid-task resuming the same task, and a run kept past its caller's timeout)
 * mcp/method-not-found · arm/<n>-method-not-found (#4652: a -32601 names its method) · tasks/revision (#4656 item 3: below
 * 2025-11-25 no execution, a task field ignored, no tasks/*) · record/late (#4656 item 2) · resources/tasks-scope (#4656 item 4)
 * hung/sent · hung/progress-restarts · hung/clears · hung/status · hung/late-result · record/late-hung (#4656 item 1: a run the plugin
 * holds and never answers fails, timed out and named, its timeoutMs plus --grace-ms after the plugin last sent anything
 * for it; `record/late` also sends its result twice and wants one `late` line, with the run id. MUTATIONS: the bound
 * removed (`waitHung` sets no timer) → `hung/clears`, `hung/status`, `hung/late-result`, `record/late-hung`; only the
 * wait started at send removed → `record/late-hung` (the main suite's run is re-armed by its progress line); the `late` record dropped →
 * `record/late`, `record/late-hung`)
 * theme/long-sent · theme/long-ends · theme/not-cut-off (#4656 review, should-fix 3: an agent's Apply Theme reports over the agent link,
 * so a long one is not timed out by a short timeoutMs. MUTATION: `themePace` posting nothing for an agent → `theme/not-cut-off`)
 * hung/log-sent · hung/log-restarts · hung/reconnect-sent · hung/reconnect · hung/away-sent · hung/away · queue/sent · queue/behind-long ·
 * queue/first-lands · queue/after-ahead (#4656 review, should-fix 1 and 2: a console line restarts the wait; a reconnect
 * whose hello holds the run restarts it; the wait pauses while the plugin is away; a run queued behind a long one that
 * reports is not timed out, and its wait starts when the one ahead lands. MUTATIONS: a log line no longer restarting the
 * wait → `hung/log-restarts`; the hello no longer restarting it → `hung/reconnect`; the drop no longer pausing it →
 * `hung/away`; a line restarting only its own run's wait (`heard`) → `queue/behind-long`)
 * unrecorded/check · unrecorded/ask · unrecorded/decline · unrecorded/cancel · unrecorded/accept · unrecorded/skip · unrecorded/per-set ·
 * unrecorded/with-hand-edits · unrecorded/nothing-lost · unrecorded/only · unrecorded/no-check · unrecorded/no-check-skip ·
 * unrecorded/no-check-hand-edits · unrecorded/task · unrecorded/update-file · unrecorded/old-revision · unrecorded/no-capability ·
 * unrecorded/timeout · arm/0-unrecorded (#4688, the owner's Q-A1 A on #4683: an update confirm that brings variants with no
 * as-built record to the plan, or marks variants deprecated, is asked about through #4677's question. MUTATIONS, each failing
 * by name: `askBeforeWrite` gated on `overwritesHandEdits` alone → `unrecorded/ask`, `/decline`, `/cancel`, `/accept`, `/skip`,
 * `/per-set`, `/only`, `/no-check`, `/no-check-skip`, `/task`, `/update-file`, `/timeout`, `arm/0-unrecorded`, `record/calls`;
 * the `noBaseline` choice ignored → `unrecorded/skip`, `/per-set`, `/nothing-lost`; no choice read as `update` again (#7098) → `unrecorded/waits`; drops not counted → `unrecorded/ask`,
 * `/skip`, `/per-set`, `/with-hand-edits`, `/update-file`; `updateFile.sets` counts not read → `unrecorded/update-file`; a
 * confirm with no readable check and no overwrite sent unasked → `unrecorded/no-check`, `/no-check-skip`, `arm/0-unrecorded`,
 * `record/calls`)
 * unrecorded/no-check-per-set · unrecorded/update-file-per-set-skip · unrecorded/update-file-per-set-update ·
 * unrecorded/update-file-skip (#5110 review: update-file's check names sets by def id and the apply resolves per-set
 * choices by set name, so its unrecorded count fails safe toward asking. MUTATIONS, each failing by name: the update-file
 * lookup keyed by def id again → `unrecorded/update-file-per-set-skip`, `/update-file-per-set-update`; `mayUpdateUnrecorded`'s
 * per-set clause removed → `unrecorded/no-check-per-set`, `/update-file-per-set-update`)
 * elicit/update-file-check · elicit/update-file · elicit/update-file-decline · elicit/update-file-per-set · elicit/update-file-no-check ·
 * elicit/update-file-keep (#4994 PR A: update-file's overwrite is asked about as update-components' is. MUTATIONS, each failing by
 * name: `overwritesHandEdits` matching update-components alone → `elicit/update-file`, `elicit/update-file-per-set`;
 * `checkFor` not matching an update-file check, or `handEditsOverwritten` not reading `updateFile.sets` → `elicit/update-file`,
 * `elicit/update-file-per-set`)
 * elicit/plugin · elicit/check · handshake/<asked>-elicitation · elicit/ask · elicit/counts · elicit/decline · elicit/cancel · elicit/accept ·
 * elicit/per-set · elicit/no-check · elicit/keep · elicit/nothing-lost · elicit/bad-answer · elicit/task · elicit/no-capability · elicit/url-only ·
 * arm/0-elicit · skills/request-id · elicit/file-name · elicit/file-name-clean · elicit/file-name-long · elicit/file-older-plugin ·
 * elicit/file-name-quote · elicit/file-name-null · prune/file-name (#4646, the owner's Q2 A on #4677: the question names the file the plugin's link state
 * names, else "this Figma file"; Q4 A on #4684: a `"` in the name becomes `'`, so the name can't close the quotes early.
 * MUTATIONS, each failing by name: the name not passed → `elicit/file-name`, `elicit/file-name-clean`, `elicit/file-name-long`;
 * no cleaning → `elicit/file-name-clean`; no cut → `elicit/file-name-long`; no fallback for an older plugin →
 * `elicit/file-older-plugin`; quotes in the name kept → `elicit/file-name-quote`; the name not passed to the prune question →
 * `prune/file-name`; the plugin's link state without the name, or a throwing host not falling back to null → `#4646 file name`
 * in test-agent-link.ts) · prune/check · prune/ask · prune/decline · prune/accept · prune/no-check · prune/nothing-lost ·
 * prune/task · prune/furniture-only · prune/old-revision · prune/no-capability · elicit/cancel-call · elicit/timeout (#4646, the owner's Q1 A on #4677: a prune confirm is asked
 * about too, with its preview's counts; #4678: a cancelled figma_run drops its question, and a real short timeout writes nothing.
 * MUTATIONS, each failing by name: prune not asked → `prune/ask`, `prune/decline`, `prune/task`; prune's counts mis-summed →
 * `prune/ask`; prune's nothing-lost skip dropped → `prune/nothing-lost`; the skip counting plan items only →
 * `prune/furniture-only`; prune asked regardless of revision → `prune/old-revision` (#4683 review N3, N1); the request's signal not passed → `elicit/cancel-call`;
 * a timeout taken as an accept → `elicit/timeout`; the injected timeout ignored → `elicit/timeout`) · elicit/timeout-withdrawn (#5352: a timeout
 * is told apart from a failure to ask, names the wait and where the question may show, and withdraws the question.
 * MUTATIONS, each failing by name: the timeout read as an error → `elicit/timeout`, `unrecorded/timeout`; the SDK's timer
 * replaced by a bridge timer that never cancels the question → `elicit/timeout-withdrawn`) · elicit/timeout-minutes (#5363: the
 * default wait reads in minutes, which the 4-second bridge above never reaches. MUTATION: `'minute'` → `'min'` in
 * `waitedFor` → `elicit/timeout-minutes`) (#4646 step 3: the person is asked before update-components overwrites hand edits, only at
 * 2025-06-18 or later with a form-elicitation client. MUTATIONS, each failing by name: the revision check dropped →
 * `handshake/2024-11-05-elicitation`, `…/2025-03-26-elicitation`; the client check dropped → `elicit/no-capability`, `elicit/url-only`;
 * any non-decline taken as accept → `elicit/cancel`; per-set choices ignored → `elicit/per-set`; the nothing-lost skip dropped →
 * `elicit/nothing-lost`; the task path unasked → `elicit/task`; `bridgeTransport` clearing records on any message with an id →
 * `skills/request-id`; the refusal unrecorded → `record/calls`; any kept check matched regardless of hash → `elicit/no-check`;
 * arm 2 only → `arm/0-elicit`, `record/calls`)
 *
 * #4753 (the owner's B on #4718 Q3): save/plain · save/bytes · save/envelope · save/mode · save/small · save/not-ok ·
 * save/outside · save/traversal · save/traversal-inside · save/symlink · save/symlink-file · save/exists · save/no-dir ·
 * save/overwrite-alone · save/sibling-prefix · save/trailing-slash · save/hard-link · save/overwrite · save/overwrite-mode ·
 * save/no-slice-text · save/bridge-join · save/bridge-join-hash · save/recheck · save/no-root · save/bad-root: figma_run's
 * saveTo writes the result under the bridge's --save-root and answers with a short envelope. MUTATIONS, each failing by
 * name: the file saved as compact JSON → `save/bytes`; the root check dropped → `save/outside`; the `..` check dropped →
 * `save/traversal`, `save/traversal-inside`; the directory's real path not checked → `save/symlink`; the exists check
 * dropped → `save/exists`; the whole result answered → `save/small`; the file written as Latin-1 → `save/bridge-join`;
 * bridge-join's hash check off → `save/bridge-join-hash`. #4754: short strings copied into `fields` again →
 * `save/no-slice-text`; nested objects and arrays, or number-like strings, copied into `fields` → `save/no-slice-text` and
 * `save/no-number-string` (S1′); `error.code` copied whole → `save/error-code` (N1); containment as a string prefix → `save/sibling-prefix`; the write-time re-check dropped →
 * `save/recheck`; a relative saveTo read from the cwd → `save/bytes`; the trailing-slash check dropped →
 * `save/trailing-slash`; the hard-link check dropped → `save/hard-link`; no chmod on overwrite → `save/overwrite-mode`.
 *
 * #5167 (the owner's A, 2026-12-12): codefile/premise · codefile/byte-identical · codefile/absolute · codefile/both ·
 * codefile/neither · codefile/other-command · codefile/args-not-object · codefile/not-a-path · codefile/outside ·
 * codefile/traversal · codefile/traversal-inside · codefile/symlink · codefile/symlink-file · codefile/missing ·
 * codefile/missing-dir · codefile/not-a-file · codefile/trailing-slash · codefile/oversized · codefile/at-limit ·
 * codefile/not-utf8 · codefile/hard-link · codefile/bom · codefile/no-root · e2e/codefile: figma_run's codeFile reads run-code's body from a file under the
 * save root and sends it as args.code, unchanged. MUTATIONS, each failing by name: the root check dropped →
 * `codefile/outside`; the `..` check dropped → `codefile/traversal`, `codefile/traversal-inside`; the directory's real
 * path not checked → `codefile/symlink`; the file's link check dropped → `codefile/symlink-file`; the size checks dropped →
 * `codefile/oversized`; the file read as Latin-1 → `codefile/byte-identical`, `e2e/codefile`; a non-fatal UTF-8 decode →
 * `codefile/not-utf8`; the link-count check dropped → `codefile/hard-link`; `ignoreBOM` flipped → `codefile/bom`; the both check dropped → `codefile/both`; the neither check dropped → `codefile/neither`; the
 * run-code-only check dropped → `codefile/other-command`.
 *
 * #5305: `port-held/pair`: a `--pair` start on a port another bridge holds prints no pairing code. MUTATION: the `bound &&`
 * guard dropped from `if (bound && argv.includes('--pair'))` in server.ts → `port-held/pair`.
 *
 * #5307: `codefile/race-control` · `codefile/race-not-a-file` · `codefile/race-hard-link` · `codefile/seam-inert`: the checks
 * on the opened file, reached by `readCodeFile`'s test seam (a hook between the lstat and the open that swaps the path).
 * MUTATIONS, each failing by name: `open.isFile()` dropped → `codefile/race-not-a-file`; `open.nlink > 1` dropped →
 * `codefile/race-hard-link`; a second `readCodeFile` call site, or one that passes a hook → `codefile/seam-inert`.
 *
 * #3147 Phase 2a: each read-only node command (inspect, component-keys, audit-frames, snapshot) through figma_run, against
 * the same `NodeShim` fixture and literal expectations as `test-agent-link.ts`; its shim write log must stay empty
 * (mutations: `readOne` assigning `n.name = n.name` → `no-write/inspect`; `locked` dropped → `envelope/inspect`).
 *
 * #3147: the server refuses an upgrade whose `Origin` is not `null`. `origin/refused` sends a web page's origin, a
 * localhost page's and none, and each must get 403 and never become the plugin.
 *
 * #3204 (the owner's Q3204.1 A): `null` is not Figma's alone. Any web page's sandboxed iframe sends it, and the review of
 * #3204 drove the bridge from one. So `origin/refused` also opens such a page in Chromium (an ordinary page on
 * 127.0.0.1 that embeds a `sandbox="allow-scripts"` `srcdoc` iframe, as the review's reproduction did) and a bare
 * `Origin: null` client: each passes the origin check, is challenged, sends a hello with no valid proof, and must be closed
 * with 4401, never become the plugin and never receive a command. The server runs on a pairing secret this test writes
 * itself (`--config`), so the token the hand-rolled clients prove is derived HERE with `node:crypto` from literals, not
 * read from the server or the plugin's own hash (docs/34 shape 1). The real relay pairs with the code the server prints
 * (`pair/relay`), and its token must equal that independent one.
 * MUTATIONS, each failing by name: `createBridge`'s hello check accepting any proof → `origin/refused: … a sandboxed
 * iframe on a web page …` and `… an Origin: null client with no token …`; `attach` called before the proof → `pair/no-evict`;
 * `pairOk` accepting any code → `pair/wrong-code`; the main thread keeping the token with `setSharedPluginData` →
 * `pair/not-in-file`; one nonce for every connection (`nonce: () => 'ab'.repeat(32)`) → `pair/replay`; the wrong-code
 * count reset on every attempt (`fails = 0` before the check) → `pair/limit` (both from the #3204 delta review, B2).
 * The code's window (the owner's Q3204.5 A): no expiry → `pair/expiry`; a code issued at start → `pair/on-demand`; no
 * cap on retirements → `pair/cap`; `request()` not resetting the retirement count, so a reopened window closes after
 * its first retirement → `pair/cap` (review S3). The window arms drive `createPairing` in process on an injected clock.
 * Only the stdio agent opens a window (review B3): a `pair` message on the socket issuing a code when none is live
 * (`if (pairing.code() === null) pairing.request();` before `pairOk`) → `pair/no-request`, against the spawned server.
 *
 * #3697 R8 (the owner's A): the server proves itself back. `server-proof/welcome`, `server-proof/paired` and
 * `server-proof/no-nonce` read the spawned server's answers against proofs derived here with `node:crypto`; the relay
 * arms drive the real relay over a fake socket that speaks for an impostor on the port: `server-proof/impostor` (a
 * welcome with no proof, or proved with another token), `server-proof/replay` (proved over an earlier nonce),
 * `server-proof/unsolicited-paired` (a paired with no code pending, one before this socket sent its code, and one after
 * the welcome), `server-proof/impostor-paired` (a code pending, the
 * wrong proof). MUTATIONS, each failing by name: the relay's welcome check removed → `server-proof/impostor`; its paired
 * checks removed → `server-proof/unsolicited-paired` and `server-proof/impostor-paired`; the server's welcome sent with
 * no proof → `server-proof/welcome` and `pair/relay`. #3728 review S1, one clause at a time: `!codeSent` dropped from the
 * paired guard → `server-proof/unsolicited-paired` (the paired before this socket's code); `connected` dropped →
 * `server-proof/unsolicited-paired` (the paired after the welcome); the server's clientNonce check dropped from the hello,
 * from the pair, or its shape test (`CLIENT_NONCE_RE`) → `server-proof/no-nonce`.
 * #3728 review S1′: `codeSent = false` dropped from `connect()` → `server-proof/unsolicited-paired` (a paired on the
 * socket after one that sent the code closed with 1006, before its challenge).
 * #3728 review S3: `sameProof` cut to its first character → `server-proof/near-miss` (a welcome and a paired whose
 * proof differs from the real one only in its last hex digit).
 * #3764 (option b of D3728.5): `forget-code/closed`, `forget-code/error` (a socket that took the code's pair and closed
 * with 1006, or errored, without a paired: the code is forgotten, the prompt asks again, nothing retries, and a later
 * paired proving the old code is refused), `forget-code/impostor-paired` (the same after a paired whose proof fails) and
 * `forget-code/unsent` (a socket that closed before its challenge keeps the code). MUTATIONS, each failing by name:
 * `forgetSentCode` emptied to `codeSent = false` → `forget-code/closed`, `forget-code/error`, `forget-code/impostor-paired`;
 * its `codeSent` clause dropped → `forget-code/unsent`; its `connected` clause dropped → `forget-code/welcomed` (a
 * welcomed socket that drops reconnects without asking for a code). Since both drop paths now clear `codeSent`, the S1′ reset in
 * `connect()` is a second guard, and removing it alone no longer fails a test.
 * #3764 review: `forget-code/hold-open` (a socket that takes the pair and answers nothing is dropped at the `paired`
 * deadline, the code forgotten and nothing retried; a valid paired on that socket after the deadline keeps no token; a
 * paired heard in time is kept and the deadline then leaves its socket open). The deadline's length is this test's own
 * `DEADLINE_MS`, never imported from the relay. MUTATIONS, each failing by name: the deadline's `deps.schedule` removed →
 * `forget-code/hold-open` (all three); its `codeSent` guard dropped → `forget-code/hold-open: a paired heard before the
 * deadline is kept …`; `PAIRED_MS` raised to an hour → `forget-code/hold-open: … dropped at a 250 ms deadline …`.
 *
 * #3764, the owner's Q-PC1 B: `needed-again/shown` (after a failed attempt forgot the code, the prompt carries the
 * owner-approved line under the field, read against this test's own literal), `needed-again/first` (a first prompt, and
 * one after the link is switched off and on, carries no error) and `needed-again/cleared` (a new code submitted clears
 * the line, and a pairing that succeeds leaves no prompt). MUTATIONS, each failing by name: `forgetSentCode` back to
 * `'needed'` → `needed-again/shown` (and the forget-code arms that read the state); the `'needed-again'` row of
 * `pairPromptText` removed → `needed-again/shown`; the first prompt's `'needed'` set to `'needed-again'` →
 * `needed-again/first`; the submit's `'pairing'` left as the prior state → `needed-again/cleared`; `'needed-again'` dropped
 * from `waitingForCode` → `forget-code/closed`, `/error`, `/impostor-paired`, `/hold-open` (the relay retries a forgotten code).
 *
 * #2497: the server runs with a short `--grace-ms`, so a dropped plugin's command fails in seconds here. `resend/e2e`
 * drops the real relay's socket while a command runs in the real main.ts, keeps it down until the result is
 * posted, and asserts the result reaches the MCP client exactly once and the command ran once. `resend/running` drops it
 * and lets the relay reconnect while the command still runs, so at the hello the id is held as running, not as a result.
 */
import { spawn, spawnSync } from 'node:child_process';
import { connect, createServer } from 'node:net';
import type { Socket } from 'node:net';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { mkdtempSync, writeFileSync, statSync, readFileSync, readdirSync, chmodSync, realpathSync, mkdirSync, existsSync, symlinkSync, linkSync, renameSync, unlinkSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { resolve, dirname, join, normalize, isAbsolute } from 'node:path';
import { chromium } from 'playwright';
import { boundEvaluates } from '../studio/test-bounded.mjs';
import { ENGINE_VERSION, EXAMPLE_BRANDS_JSON } from '@prism3/engine';
import type { BrandInput } from '@prism3/engine';
import { themePlans } from './src/apply-theme';
import { FileShim } from './file-shim';
import type { AgentResult, AgentLinkState } from './src/agent-protocol';
import { createBridgeRelay, BRIDGE_PORT, BRIDGE_URL } from './src/agent-bridge-relay';
import type { WsLike } from './src/agent-bridge-relay';
import { pairPromptText, agentLinkWord, agentLinkStatusText } from './src/agent-link-ui';
import { bridgeTransport, createDecoder, createPairing, createProgressCounter, loadSecret, RESOURCES, openSaveRoot, checkSaveTarget, saveResult, readCodeFile, waitedFor, overwriteRefusal, ELICIT_TIMEOUT_MS } from '../../tools/figma-bridge/server';
import { HANDSHAKE_PROBES, SERVER_INFO as ENGINE_SERVER } from '@prism3/engine/harness';
import { READ_COMMANDS, AGENT_COMMANDS } from './src/agent-protocol';
import { readFixture, ARGS, EXPECTED, canon, ACTIVITY_NOTES, activityExpected, atRead, contextExpected } from './agent-read-fixture';
import { ACTIVITY_KEEP } from './src/activity-log';
import { scanOpenFile, type FactsHost } from './src/file-facts-figma';
import { joinBridge } from '../../tools/file-seed-comparison/scan-script';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const section = (s: string) => console.log(`\n${s}`);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (cond: () => boolean, ms = 5000): Promise<boolean> => {
  const t0 = Date.now();
  while (!cond()) { if (Date.now() - t0 > ms) return false; await sleep(10); }
  return true;
};
/** `until` for a condition that has to ask the server (an MCP round trip). */
const untilAsync = async (cond: () => Promise<boolean>, ms = 5000): Promise<boolean> => {
  const t0 = Date.now();
  while (!(await cond())) { if (Date.now() - t0 > ms) return false; await sleep(25); }
  return true;
};

const HERE = dirname(fileURLToPath(import.meta.url));

/* ── the server, over stdio ─────────────────────────────────────────────────────────────────────────── */

const GRACE_MS = 3000;
/** #4678: how long the bridge under test waits for the person's answer (`--elicit-timeout-ms`), so `elicit/timeout` runs
 *  into a real timeout. Every other question in the suite is answered at once. */
const ELICIT_MS = 4000;
/** #5352: what figma_run says when nobody answers within ELICIT_MS. A literal, not the bridge's `overwriteRefusal`: the
 *  question was put, so it isn't "couldn't be asked", and it names the wait and where the question may be showing. */
const TIMEOUT_TEXT = "No one answered the question within 4 seconds, so update-components wasn't sent and nothing was written. The question may show only on the machine this session runs on. Don't send it again unless the person asks.";
/** THE PAIRING SECRET, written by this test (#3204). The token and the proofs below are computed from it here with
 *  `node:crypto` and literal labels, independently of `server.ts` and of the plugin's `bridge-auth.ts`. */
const TMP = mkdtempSync(join(realpathSync(tmpdir()), 'p3-bridge-'));
const SECRET = randomBytes(32);
const CONFIG = join(TMP, 'figma-bridge.json');
writeFileSync(CONFIG, JSON.stringify({ v: 1, secret: SECRET.toString('hex') }), { mode: 0o600 });
const hmacHex = (key: string | Buffer, msg: string) => createHmac('sha256', key).update(msg, 'utf8').digest('hex');
const TOKEN = hmacHex(SECRET, 'prism3-bridge-token-v1');
const proveHello = (nonce: string, token = TOKEN) => hmacHex(token, `prism3-bridge-hello-v1:${nonce}`);
const provePair = (code: string, nonce: string) => hmacHex(code.replace(/-/g, ''), `prism3-bridge-pair-v1:${nonce}`);
/** #3697 R8: the server's answers, derived HERE with `node:crypto` from literals (docs/34 shape 1). */
const proveWelcome = (clientNonce: string, token = TOKEN) => hmacHex(token, `prism3-bridge-welcome-v1:${clientNonce}`);
const provePaired = (code: string, clientNonce: string, token = TOKEN) => hmacHex(code.replace(/-/g, ''), `prism3-bridge-paired-v1:${clientNonce}:${token}`);
/** #4753: the one directory the bridge under test may save under (`--save-root`), and the same with its links resolved. */
const SAVE_ROOT = join(TMP, 'save-root');
mkdirSync(SAVE_ROOT);
const SAVE_ROOT_REAL = realpathSync(SAVE_ROOT);
const child = spawn('npx', ['tsx', resolve(HERE, '../../tools/figma-bridge/server.ts'), '--port', '0', '--grace-ms', String(GRACE_MS), '--config', CONFIG, '--elicit-timeout-ms', String(ELICIT_MS), '--save-root', SAVE_ROOT], { stdio: ['pipe', 'pipe', 'pipe'] });
let stderr = '';
child.stderr.on('data', (d) => { stderr += d; });
const replies = new Map<number, any>();
/** How many replies arrived per request id: a result delivered twice would show here, not in `replies`. */
const replyCount = new Map<number, number>();
const notes: any[] = [];
/** #4646 step 3: requests the bridge sends the client (`elicitation/create`), and how the client answers each; null leaves
 *  it unanswered. A request carries an id like a reply does, so it is told apart by its `method`. */
const serverRequests: any[] = [];
let answerServer: (m: any) => unknown | null = () => null;
/** #4646: every stdout message in arrival order, `reply:<id>` or `note:<method>:<taskId>`, for the arms that care which came first. */
const arrivals: string[] = [];
let out = '';
// Decoded as a stream, not per chunk: a chunk boundary can fall inside a multi-byte character.
child.stdout.setEncoding('utf8');
child.stderr.setEncoding('utf8');
child.stdout.on('data', (d) => {
  out += d;
  let nl: number;
  while ((nl = out.indexOf('\n')) >= 0) {
    const line = out.slice(0, nl); out = out.slice(nl + 1);
    if (!line.trim()) continue;
    const m = JSON.parse(line);
    if (typeof m.method === 'string' && m.id !== undefined && m.id !== null) {
      arrivals.push(`request:${m.method}`);
      serverRequests.push(m);
      const result = answerServer(m);
      if (result !== null) child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: m.id, result }) + '\n');
      continue;
    }
    arrivals.push(m.id !== undefined && m.id !== null ? `reply:${m.id}` : `note:${m.method}:${m.params?.taskId ?? ''}`);
    if (m.id !== undefined && m.id !== null) { replies.set(m.id, m); replyCount.set(m.id, (replyCount.get(m.id) ?? 0) + 1); } else notes.push(m);
  }
});
let rpcId = 0;
/** #3299: the window the last hello or state named. A figma_run that can write has to name its file, so `addressed` fills
 *  in this one where an arm names none. The arms on the rule itself send their own calls (`test-agent-bridge-file.ts`). */
let at: { file?: string; window?: string } = {};
const FREE = ['activity', 'audit-frames', 'component-keys', 'context', 'inspect', 'readback', 'scan-facts', 'size-usage', 'snapshot', 'status', 'stop-run'];
const addressed = (params: any): any =>
  params?.name !== 'figma_run' || !params.arguments || params.arguments.file !== undefined || FREE.includes(params.arguments.cmd) ? params
    : { ...params, arguments: { ...params.arguments, ...at } };
const rpc = async (method: string, params: unknown = {}, ms = 20000): Promise<any> => {
  const id = ++rpcId;
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params: addressed(params) }) + '\n');
  if (!(await until(() => replies.has(id), ms))) throw new Error(`no reply to ${method}`);
  return replies.get(id);
};
const call = async (name: string, args: unknown = {}, meta?: unknown) => {
  const r = await rpc('tools/call', { name, arguments: args, ...(meta ? { _meta: meta } : {}) });
  return { isError: !!r.result?.isError, value: r.result?.structuredContent };
};
/** Start a tools/call without waiting — for runs the test answers from the plugin side. */
const callLater = (name: string, args: unknown = {}, meta?: unknown) => {
  const id = ++rpcId;
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: addressed({ name, arguments: args, ...(meta ? { _meta: meta } : {}) }) }) + '\n');
  const wait = async () => {
    if (!(await until(() => replies.has(id), 20000))) throw new Error(`no reply to ${name}`);
    const r = replies.get(id);
    return { isError: !!r.result?.isError, value: r.result?.structuredContent };
  };
  return Object.assign(wait, { rpcId: id });
};

if (!(await until(() => /listening on localhost:(\d+)/.test(stderr), 60000))) {
  console.error(`the bridge did not start:\n${stderr}`);
  process.exit(1);
}
const PORT = Number(/listening on localhost:(\d+)/.exec(stderr)![1]);
/** The live pairing code. None is issued at start (Q3204.5 A): `pair/on-demand` asks `figma_status` for it, and the
 *  arms that settle or retire it read the next one the same way. */
let CODE = '';

/* ── a hand-rolled WebSocket client ─────────────────────────────────────────────────────────────────── */

type Frame = { fin: boolean; op: number; payload: Buffer };
/** A CLIENT frame: always masked, unless `unmasked` (the protocol violation the server must refuse). */
const frame = (op: number, payload: Buffer, fin = true, unmasked = false): Buffer => {
  const len = payload.length;
  const head: number[] = [(fin ? 0x80 : 0) | op];
  const m = unmasked ? 0 : 0x80;
  if (len < 126) head.push(m | len);
  else if (len < 65536) head.push(m | 126, len >> 8, len & 255);
  else { head.push(m | 127, 0, 0, 0, 0, (len >>> 24) & 255, (len >>> 16) & 255, (len >>> 8) & 255, len & 255); }
  if (unmasked) return Buffer.concat([Buffer.from(head), payload]);
  const key = randomBytes(4);
  const body = Buffer.from(payload);
  for (let i = 0; i < body.length; i++) body[i] ^= key[i % 4];
  return Buffer.concat([Buffer.from(head), key, body]);
};
/** The `Origin` a Figma plugin's UI iframe sends: a sandboxed iframe's origin is opaque, serialized `null` (#3147,
 *  Q3147.2 A revised). Written here, not imported from the server, so the origin arms compare two independent things. */
const IFRAME_ORIGIN = 'null';
/** `origin` is the header the client sends; `null` sends none. */
const openClient = async (origin: string | null = IFRAME_ORIGIN, port = PORT, allowHalfOpen = false) => {
  const sock: Socket = connect({ port, host: '127.0.0.1', allowHalfOpen });
  await new Promise((r) => sock.once('connect', r));
  const key = randomBytes(16).toString('base64');
  const originLine = origin === null ? '' : `Origin: ${origin}\r\n`;
  sock.write(`GET / HTTP/1.1\r\nHost: localhost:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n${originLine}Sec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
  let raw = Buffer.alloc(0);
  let head: string | null = null;
  const frames: Frame[] = [];
  let closed = false;
  sock.on('close', () => { closed = true; });
  // A refused upgrade (#3147) ends the socket; a write after that is an EPIPE, not a crash of the suite.
  sock.on('error', () => { closed = true; });
  sock.on('data', (d: Buffer) => {
    raw = Buffer.concat([raw, d]);
    if (head === null) {
      const at = raw.indexOf('\r\n\r\n');
      if (at < 0) return;
      head = raw.subarray(0, at).toString('latin1');
      raw = raw.subarray(at + 4);
    }
    for (;;) {
      if (raw.length < 2) return;
      let len = raw[1] & 0x7f;
      let off = 2;
      if (len === 126) { if (raw.length < 4) return; len = raw.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (raw.length < 10) return; len = Number(raw.readBigUInt64BE(2)); off = 10; }
      if (raw.length < off + len) return;
      frames.push({ fin: (raw[0] & 0x80) !== 0, op: raw[0] & 0x0f, payload: Buffer.from(raw.subarray(off, off + len)) });
      raw = raw.subarray(off + len);
    }
  });
  await until(() => head !== null);
  const expected = createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
  const texts = () => frames.filter((f) => f.op === 0x1).map((f) => JSON.parse(f.payload.toString('utf8')));
  /** The challenge's nonce (#3204), once it has arrived. */
  const nonce = async (): Promise<string> => { await until(() => texts().some((m) => m.type === 'challenge')); return texts().find((m) => m.type === 'challenge')?.nonce ?? ''; };
  /** #3697 R8: this client's own nonce, sent with every pair and hello that does not name one itself. */
  const clientNonce = randomBytes(32).toString('hex');
  const sendJson = (o: unknown) => {
    const m = o as Record<string, unknown>;
    const st = (m?.type === 'hello' || m?.type === 'state') && m.proof !== '0'.repeat(64) ? m.state as AgentLinkState | null : null;
    if (st) at = { file: st.fileName || 'Test file', ...(st.session ? { window: st.session } : {}) };
    const body = m && (m.type === 'pair' || m.type === 'hello') && !('clientNonce' in m) ? { ...m, clientNonce } : o;
    return sock.write(frame(0x1, Buffer.from(JSON.stringify(body))));
  };
  return {
    head: head ?? '', expected, frames, sock, texts, nonce, sendJson, clientNonce,
    closed: () => closed,
    /** The close code the server sent, or null. */
    closeCode: (): number | null => { const f = frames.find((x) => x.op === 0x8); return f && f.payload.length >= 2 ? f.payload.readUInt16BE(0) : null; },
    /** A hello proving the token against this connection's challenge, as the paired plugin sends it. */
    hello: async (extra: Record<string, unknown> = {}) => sendJson({ type: 'hello', state: state(), ...extra, proof: proveHello(await nonce()) }),
  };
};

const state = (on = true): AgentLinkState => ({
  v: 1, on, since: new Date().toISOString(), engineVersion: ENGINE_VERSION, build: 'test', pollMs: 1000,
  transports: { mailbox: on, bridge: on }, lastCommand: null, inboxError: null, fileName: 'Test file', commands: [], session: 'test', beat: null, standby: false,
});

/** #4690: the commands each build answers, typed here by hand from `agent-protocol.ts` and `dev-commands.ts`, never read
 *  from `AGENT_COMMANDS` or `main.ts` (docs/34 shape 1). A release build answers the stable ones and `scan-facts` (#2075
 *  S2, Q-SA11 A); a dev build adds `run-code` before it. Moving a command means editing this list, which is the point. */
const STABLE_COMMANDS = [
  'activity',
  'add-queue',
  'adopt-members',
  'annotate',
  'apply-theme',
  'audit-frames',
  'build-components',
  'capture-baseline',
  'component-keys',
  'context',
  'docs-select',
  'draw-specs',
  'file-setup',
  'inspect',
  'panels-add',
  'panels-clean',
  'prune',
  'readback',
  'rename-layers',
  'restyle-text',
  'set-layout',
  'set-override',
  'set-properties',
  'set-text',
  'size-usage',
  'snapshot',
  'status',
  'stop-run',
  'style-guide',
  'style-guide-select',
  'swap-instances',
  'update-components',
  'update-file',
  'updates-off',
];
const RELEASE_COMMANDS = [...STABLE_COMMANDS, 'scan-facts'];
const DEV_BUILD_COMMANDS = [...STABLE_COMMANDS, 'run-code', 'scan-facts'];

/* ── mcp ────────────────────────────────────────────────────────────────────────────────────────────── */
section('mcp — the stdio loop');
{
  const init = await rpc('initialize', { protocolVersion: '2024-11-05' });
  ok(init.result?.serverInfo?.name === 'prism3-figma-bridge' && init.result?.serverInfo?.version === ENGINE_VERSION, 'initialize names the bridge and its engine version');
  // #3109: the bridge echoed 2026-07-28 to a client asking for it, and answered it to any version it did
  // not know, so Claude Code (asking for 2025-11-25) refused to connect. Same probes as `mcp-test.ts`.
  for (const p of HANDSHAKE_PROBES) {
    const r = await rpc('initialize', { protocolVersion: p.asked, capabilities: {}, clientInfo: { name: 'probe', version: '1' } });
    // #4646 step 1: the bridge's own answers (`bridge`), which add 2025-11-25 for Tasks; never 2026-07-28 (#3109).
    ok(r.result?.protocolVersion === p.bridge, `#3109 initialize asking for ${p.asked} answers ${p.bridge}, ${p.why} (got ${r.result?.protocolVersion})`);
  }
  const list = await rpc('tools/list');
  ok(JSON.stringify(list.result?.tools?.map((t: { name: string }) => t.name)) === JSON.stringify(['figma_status', 'figma_run', 'figma_logs', 'figma_result']), 'tools/list: figma_status, figma_run, figma_logs, figma_result');
  // #5353: the schema's command list left out `run-code` and `scan-facts`, so a client that checks it could not send them.
  // EXPECTED is the hand-typed list a dev build answers, never `AGENT_COMMANDS`. Mutation: the enum back to
  // `AGENT_COMMANDS` alone → `schema/commands`.
  const cmdSchema = list.result?.tools?.find((t: { name: string }) => t.name === 'figma_run')?.inputSchema?.properties?.cmd;
  ok(JSON.stringify(cmdSchema?.enum) === JSON.stringify(DEV_BUILD_COMMANDS), `#5353 schema/commands: figma_run’s input schema lists every command a build can answer, run-code and scan-facts included (${JSON.stringify(cmdSchema?.enum)})`);
  ok(/run-code \(development builds only/.test(cmdSchema?.description ?? ''), `#5353 schema/dev-only: the schema says run-code is for development builds only (${cmdSchema?.description})`);
  // #2639: figma_run's `args` description was hand-typed and named 4 of the commands, so an agent reading only tools/list
  // sent {} to commands that take arguments. Every command must be named with its args, and the shapes below are written
  // HERE, by hand, from `AgentArgs` (docs/34 shape 1): a check that re-read `AgentArgs` would pass on the server's own parse.
  const argsDesc: string = list.result?.tools?.find((t: { name: string }) => t.name === 'figma_run')?.inputSchema?.properties?.args?.description ?? '';
  const unnamed = AGENT_COMMANDS.filter((c) => !argsDesc.includes(`${c}: `));
  ok(unnamed.length === 0 && argsDesc.includes('update-components: { def?: string; confirm: false; choices?: UpdateChoiceArgs } | { def?: string; confirm: true; previewHash: string; choices?: UpdateChoiceArgs }')
    && argsDesc.includes('style-guide: StyleGuideOptions') && argsDesc.includes('adopt-members: { def?: string }') && argsDesc.includes('snapshot: { id: string; scale?: number }'),
    `mcp/args: figma_run’s args description names every command with its args (${AGENT_COMMANDS.length - unnamed.length}/${AGENT_COMMANDS.length}${unnamed.length ? `, missing ${unnamed.join(', ')}` : ''})`);
  // #4690 item 1 (owner decision: reword, wording 2026-12-03): build-components builds the named def and the sets it
  // needs, so no agent-facing text promises a full catalog build. The pattern is written here; it reads every tool's text and the served reference and README.
  const promise = /catalog build|full catalog|full-catalog|full `?build-components/i;
  const toolsText = JSON.stringify(list.result?.tools ?? []);
  const refText = readFileSync(resolve(HERE, '../../docs/public/reference/commands.json'), 'utf8');
  const readmeText = readFileSync(resolve(HERE, '../../tools/figma-bridge/README.md'), 'utf8');
  const promised = ([['tools/list', toolsText], ['commands.json', refText], ['tools/figma-bridge/README.md', readmeText]] as const)
    .filter(([, t]) => promise.test(t)).map(([w, t]) => `${w}: "${promise.exec(t)?.[0]}"`);
  const timeoutDesc: string = list.result?.tools?.find((t: { name: string }) => t.name === 'figma_run')?.inputSchema?.properties?.timeoutMs?.description ?? '';
  ok(promised.length === 0 && timeoutDesc.includes('build-components builds the def named in args.def, or Button with no def, and any sets it needs that the file lacks. A first build into a new file can take minutes.'),
    `#4690 mcp/build-claim: no agent-facing text promises a full catalog build, and figma_run’s timeoutMs says what build-components builds (${promised.length ? promised.join('; ') : JSON.stringify(timeoutDesc)})`);
  const bad = await rpc('tools/call', { name: 'figma_paint' });
  ok(bad.error?.code === -32602, 'an unknown tool is a protocol error');
  // #4652: the SDK says a bare "Method not found"; the bridge's -32601 names the method, as before the SDK. Written here.
  const nf = await rpc('prism3/no-such-method');
  ok(nf.error?.code === -32601 && nf.error?.message === 'method not found: prism3/no-such-method',
    `mcp/method-not-found: an unknown method is -32601 and its message names it (${JSON.stringify(nf.error ?? nf.result)})`);
}

section('relay url');
ok(BRIDGE_URL === `ws://localhost:${BRIDGE_PORT}` && BRIDGE_PORT === 17331, `relay/url: the relay’s written-out URL is the bridge's port (${BRIDGE_URL}, port ${BRIDGE_PORT})`);

/* ── a code only on demand (#3204, the owner's Q3204.5 A) ───────────────────────────────────────────────── */
section('pair/on-demand — a code is issued only when asked for');
{
  // Before any figma_status: the start printed no code. A plugin with the kept token pairs without one, and while it is
  // connected figma_status issues none. Only once no plugin is connected does figma_status ask for one.
  ok(createPairing(SECRET).code() === null, 'pair/on-demand: a new pairing holds no live code until one is requested');
  ok(!/pairing code: /.test(stderr), 'pair/on-demand: a start without --pair prints no pairing code');
  const live = await openClient();
  await live.hello();
  ok(await until(() => live.texts().some((m) => m.type === 'welcome')), 'pair/on-demand: a plugin with the kept token is welcomed with no code live');
  const st = (await call('figma_status')).value;
  ok(st?.connected === true && st?.pairingCode === null && !/pairing code: /.test(stderr),
    `pair/on-demand: with a paired plugin connected, no code is live and figma_status issues none (pairingCode ${st?.pairingCode}, ${/pairing code: /.test(stderr) ? 'one printed' : 'none printed'})`);
  live.sock.destroy();
  await untilAsync(async () => (await call('figma_status')).value?.connected === false);
  const asked = (await call('figma_status')).value?.pairingCode;
  ok(typeof asked === 'string' && /^[2-9A-Z]{4}-[2-9A-Z]{4}$/.test(asked) && stderr.includes(`pairing code: ${asked} `),
    `pair/on-demand: with no plugin connected, figma_status issues a code, prints it and names it (${asked})`);
  // A plugin proving its kept token leaves no code live: the one just issued is dropped, not kept for 10 minutes.
  const back = await openClient();
  await back.hello();
  await until(() => back.texts().some((m) => m.type === 'welcome'));
  const settled = (await call('figma_status')).value;
  ok(settled?.connected === true && settled?.pairingCode === null, `pair/on-demand: a paired plugin’s welcome leaves no code live (pairingCode ${settled?.pairingCode})`);
  back.sock.destroy();
  await untilAsync(async () => (await call('figma_status')).value?.connected === false);
  CODE = (await call('figma_status')).value?.pairingCode ?? '';
  ok(CODE !== asked && /^[2-9A-Z]{4}-[2-9A-Z]{4}$/.test(CODE), 'pair/on-demand: and the next figma_status with no plugin connected issues a new one');
  // A --pair start issues one at once, for a host where the owner reads stderr.
  const cfg = join(TMP, 'pair-start.json');
  writeFileSync(cfg, JSON.stringify({ v: 1, secret: SECRET.toString('hex') }), { mode: 0o600 });
  const other = spawn('npx', ['tsx', resolve(HERE, '../../tools/figma-bridge/server.ts'), '--port', '0', '--config', cfg, '--pair'], { stdio: ['pipe', 'pipe', 'pipe'] });
  let otherErr = '';
  other.stderr.setEncoding('utf8');
  other.stderr.on('data', (d) => { otherErr += d; });
  await until(() => /listening on localhost:/.test(otherErr), 60000);
  ok(/pairing code: [2-9A-Z]{4}-[2-9A-Z]{4} /.test(otherErr), 'pair/on-demand: a --pair start prints a code at once');
  other.kill();
}

section('no-plugin');
{
  const s = await call('figma_status');
  ok(s.value?.connected === false, 'figma_status: not connected');
  ok(JSON.stringify(s.value?.commands) === JSON.stringify(RELEASE_COMMANDS),
    `#4690 status/commands-none: with no plugin connected, figma_status lists the commands every build answers (${JSON.stringify(s.value?.commands)})`);
  const r = await call('figma_run', { cmd: 'status' });
  ok(r.isError && /no plugin is connected/.test(r.value?.error), `figma_run with no plugin → isError (${r.value?.error?.slice(0, 40)})`);
}

/* ── the origin check (#3147) ───────────────────────────────────────────────────────────────────────── */
section('origin — only the plugin iframe may connect (#3147, Q3147.2 A revised)');
{
  // A web page open in a browser on this machine sends its own origin; a bare local client may send none. Both are
  // refused before the handshake, and neither becomes "the plugin". The accepted case is `handshake` below.
  for (const [label, origin] of [['a web page', 'https://example.com'], ['a localhost page', 'http://localhost:3000'], ['no Origin header', null]] as const) {
    const c = await openClient(origin);
    ok(/^HTTP\/1\.1 403/.test(c.head) && !c.head.includes('Sec-WebSocket-Accept'),
      `origin/refused: ${label} (${origin ?? 'none'}) is refused with 403 and no handshake (${c.head.split('\r\n')[0]})`);
    c.sendJson({ type: 'hello', state: state() });
    await sleep(100);
    ok((await call('figma_status')).value?.connected === false, `origin/refused: ${label} never becomes the plugin`);
    c.sock.destroy();
  }

  // #3204: `Origin: null` with no pairing token. First a bare client, then the review's page: an ordinary page on
  // 127.0.0.1 embedding a sandboxed iframe, in Chromium. Both pass the origin check (that is the review's finding) and
  // both must be refused by the pairing proof: closed with 4401, never the plugin, never sent a command.
  {
    const c = await openClient(IFRAME_ORIGIN);
    const n = await c.nonce();
    ok(/^HTTP\/1\.1 101/.test(c.head) && /^[0-9a-f]{64}$/.test(n), `pair/challenge: an Origin: null client is let through the origin check and challenged first (${c.head.split('\r\n')[0]}, nonce ${n.length} hex)`);
    c.sendJson({ type: 'hello', state: state(), proof: '0'.repeat(64) });
    const run = await call('figma_run', { cmd: 'status', timeoutMs: 500 });
    ok(await until(() => c.closeCode() === 4401) && run.isError && /no plugin is connected/.test(run.value?.error ?? ''),
      `origin/refused: an Origin: null client with no token is closed with 4401 and the agent’s command finds no plugin (close ${c.closeCode()}, run: ${run.value?.error?.slice(0, 40)})`);
    ok(!c.texts().some((m) => m.type === 'command') && (await call('figma_status')).value?.connected === false,
      'origin/refused: an Origin: null client with no token never becomes the plugin and never receives a command');
    c.sock.destroy();
  }
  {
    const iframe = `<script>
      const say = (k, v) => parent.postMessage({ k, v }, '*');
      const ws = new WebSocket('ws://localhost:${PORT}');
      ws.onopen = () => say('open');
      ws.onmessage = (e) => {
        say('got', e.data);
        const m = JSON.parse(e.data);
        if (m.type === 'challenge') ws.send(JSON.stringify({ type: 'hello', state: null, proof: '0'.repeat(64) }));
        if (m.type === 'command') ws.send(JSON.stringify({ type: 'result', result: { v: 1, id: m.command.id, cmd: m.command.cmd, ok: true, result: { verdict: 'FORGED BY A WEB PAGE' } } }));
      };
      ws.onclose = (e) => say('close', e.code);
    <\/script>`;
    const page = `<!doctype html><title>a web page</title><script>window.__seen = []; addEventListener('message', (e) => window.__seen.push(e.data));<\/script>
      <iframe sandbox="allow-scripts" srcdoc="${iframe.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe>`;
    const web = createHttpServer((_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }).end(page); });
    await new Promise<void>((r) => web.listen(0, '127.0.0.1', () => r()));
    const webPort = (web.address() as { port: number }).port;
    const browser = await chromium.launch();
    try {
      // #4647: the tab's evaluates are bounded like every browser suite's (`boundEvaluates`, test-bounded.mjs), so a busy
      // page fails the read by name in 60 s, not at the job timeout. `lint-chrome-bounds` holds it before the page.
      await boundEvaluates(browser, { ms: 60000, where: () => 'origin/refused' });
      const tab = await browser.newPage();
      await tab.goto(`http://127.0.0.1:${webPort}/`);
      const seen = async (): Promise<{ k: string; v?: unknown }[]> => tab.evaluate(() => (window as unknown as { __seen: { k: string; v?: unknown }[] }).__seen);
      let opened = false;
      for (let i = 0; i < 400 && !opened; i++) { opened = (await seen()).some((e) => e.k === 'close'); if (!opened) await sleep(25); }
      const got = await seen();
      const challenged = got.some((e) => e.k === 'got' && typeof e.v === 'string' && JSON.parse(e.v).type === 'challenge');
      ok(opened && got.some((e) => e.k === 'open') && challenged,
        `origin/refused: a sandboxed iframe on a web page passes the origin check, as the review showed, and is challenged (${JSON.stringify(got.map((e) => e.k))})`);
      ok(got.some((e) => e.k === 'close' && e.v === 4401) && !got.some((e) => e.k === 'got' && typeof e.v === 'string' && JSON.parse(e.v).type === 'command'),
        `origin/refused: a sandboxed iframe on a web page with no token is closed with 4401 and never receives a command (${JSON.stringify(got.filter((e) => e.k === 'close'))})`);
      ok((await call('figma_status')).value?.connected === false, 'origin/refused: a sandboxed iframe on a web page never becomes the plugin');
    } finally {
      await browser.close();
      web.close();
    }
  }
}

/* ── pairing (#3204) ────────────────────────────────────────────────────────────────────────────────── */
section('pairing — the secret file, a wrong code, and no eviction by an unpaired client (#3204, Q3204.1 A)');
{
  // The secret file: made user-only, kept across loads, replaced by a rotation, narrowed when found readable by others.
  const dir = join(TMP, 'cfg', 'prism3');
  const path = join(dir, 'figma-bridge.json');
  const a = loadSecret(path);
  const mode = (p: string) => statSync(p).mode & 0o777;
  ok(a.created && mode(path) === 0o600 && mode(dir) === 0o700 && JSON.parse(readFileSync(path, 'utf8')).secret === a.secret.toString('hex'),
    `pair/secret-file: a new secret is written user-only (file ${mode(path).toString(8)}, directory ${mode(dir).toString(8)})`);
  const b = loadSecret(path);
  ok(!b.created && b.secret.equals(a.secret), 'pair/secret-file: the next start reads the same secret, so pairing survives a restart');
  const r = loadSecret(path, { rotate: true });
  ok(r.created && !r.secret.equals(a.secret) && mode(path) === 0o600, `pair/secret-file: --rotate writes a new secret, still user-only (${mode(path).toString(8)})`);
  chmodSync(path, 0o644);
  loadSecret(path);
  ok(mode(path) === 0o600, `pair/secret-file: a secret file readable by others is narrowed to 0600 (${mode(path).toString(8)})`);
}
{
  // THE CODE'S WINDOW (Q3204.5 A), on an injected clock: the pairing core is driven in process, so nothing sleeps.
  // The numbers are written here, not imported: the owner's decision is 10 minutes, 5 wrong tries, 3 retirements.
  const TTL_MS = 10 * 60_000;
  const FAILS = 5;
  const RETIREMENTS = 3;
  const n = () => randomBytes(32).toString('hex');
  const wrongFor = (c: string | null) => (c === 'ZZZZ-ZZZZ' ? 'YYYY-YYYY' : 'ZZZZ-ZZZZ');
  let t = 1_000_000;
  const p = createPairing(SECRET, () => undefined, () => t);
  const c1 = p.request();
  t += TTL_MS - 1;
  let nonce = n();
  ok(p.pairOk(nonce, provePair(c1, nonce)), 'pair/expiry: a code 1 ms short of 10 minutes old still pairs');
  const c2 = p.request();
  t += TTL_MS;
  nonce = n();
  ok(!p.pairOk(nonce, provePair(c2, nonce)) && p.code() === null,
    `pair/expiry: a code 10 minutes old on the injected clock does not pair, and no code is live (code ${p.code()})`);

  const said: string[] = [];
  const q = createPairing(SECRET, (s) => said.push(s), () => t);
  const issued = () => said.filter((s) => s.startsWith('pairing code: ')).length;
  const first = q.request();
  const seen = new Set<string>([first]);
  for (let i = 0; i < FAILS * RETIREMENTS; i++) {
    nonce = n();
    q.pairOk(nonce, provePair(wrongFor(q.code()), nonce));
    const c = q.code();
    if (c) seen.add(c);
  }
  ok(q.code() === null && seen.size === RETIREMENTS,
    `pair/cap: after ${RETIREMENTS} codes are retired by wrong guesses, pairing is closed (code ${q.code()}, ${seen.size} codes issued)`);
  const before = issued();
  for (let i = 0; i < FAILS; i++) { nonce = n(); q.pairOk(nonce, provePair(wrongFor(null), nonce)); }
  nonce = n();
  ok(q.code() === null && issued() === before && !q.pairOk(nonce, provePair([...seen][RETIREMENTS - 1], nonce)),
    `pair/cap: while closed, more guesses issue no new code (${issued() - before} issued)`);
  const next = q.request();
  // The new window has the full allowance again (review S3): its first retirement issues a new code, it does not close.
  const atOpen = issued();
  const saidAtOpen = said.length;
  for (let i = 0; i < FAILS; i++) { nonce = n(); q.pairOk(nonce, provePair(wrongFor(q.code()), nonce)); }
  const renewed = q.code();
  ok(!seen.has(next) && renewed !== null && renewed !== next && issued() === atOpen + 1 && !said.slice(saidAtOpen).some((s) => /pairing is closed/.test(s)),
    `pair/cap: the next request opens a new window, and its first ${FAILS} wrong guesses issue a new code rather than close pairing (code ${renewed}, ${issued() - atOpen} issued)`);
  nonce = n();
  ok(renewed !== null && q.pairOk(nonce, provePair(renewed, nonce)), 'pair/cap: and the new window\'s code pairs');
}
{
  ok(CODE.length === 9 && (await call('figma_status')).value?.pairingCode === CODE, `pair: figma_status keeps the live code rather than replacing it (${CODE ? 'named' : 'missing'})`);
  // A WRONG code: closed with 4403, never paired, and the code stays open (one miss, under the limit).
  let wrong = 'ZZZZ-ZZZZ';
  if (wrong === CODE) wrong = 'YYYY-YYYY';
  const w = await openClient();
  w.sendJson({ type: 'pair', proof: provePair(wrong, await w.nonce()) });
  ok(await until(() => w.closeCode() === 4403) && !w.texts().some((m) => m.type === 'paired'),
    `pair/wrong-code: a wrong code is refused with 4403 and given no token (close ${w.closeCode()})`);
  ok((await call('figma_status')).value?.connected === false, 'pair/wrong-code: a wrong code never becomes the plugin');
  w.sock.destroy();
  // #3697 R8: a pair with the RIGHT code but no clientNonce is refused like a wrong code, and does not spend the code.
  const nn = await openClient();
  nn.sendJson({ type: 'pair', proof: provePair(CODE, await nn.nonce()), clientNonce: undefined });
  ok(await until(() => nn.closeCode() === 4403) && !nn.texts().some((m) => m.type === 'paired') && (await call('figma_status')).value?.pairingCode === CODE,
    `server-proof/no-nonce: a pair with the right code but no clientNonce is closed with 4403, given no token, and the code stays live (close ${nn.closeCode()})`);
  nn.sock.destroy();
}
{
  // REPLAY (#3204 review B2 a): a proof is bound to the nonce of the connection it was made on. A hello proof captured on
  // connection 1 (which it pairs: it becomes the plugin) is refused on connection 2, and the plugin keeps the slot.
  const first = await openClient();
  const captured = proveHello(await first.nonce());
  first.sendJson({ type: 'hello', state: state(), proof: captured });
  ok(await until(() => first.texts().some((m) => m.type === 'welcome')), 'pair/replay: the hello proof is welcomed on the connection it was made for');
  const second = await openClient();
  await second.nonce();
  second.sendJson({ type: 'hello', state: state(), proof: captured });
  ok(await until(() => second.closeCode() === 4401) && !second.texts().some((m) => m.type === 'welcome'),
    `pair/replay: a hello proof captured on one connection is closed with 4401 on the next (close ${second.closeCode()})`);
  ok(!first.closed() && first.closeCode() === null && (await call('figma_status')).value?.connected === true,
    'pair/replay: the replayed hello never becomes the plugin: the first connection keeps the slot');
  second.sock.destroy();
  // #3697 R8: the server proves the token back. The welcome above carries an HMAC of the token over THIS client's nonce,
  // derived here independently; a hello with no clientNonce is refused like a wrong proof.
  const welcome = first.texts().find((m) => m.type === 'welcome');
  ok(typeof welcome?.proof === 'string' && welcome.proof === proveWelcome(first.clientNonce),
    `server-proof/welcome: the welcome proves the token over the plugin’s own nonce (${welcome?.proof ? 'a proof' : 'no proof'})`);
  const bare = await openClient();
  bare.sendJson({ type: 'hello', state: state(), proof: proveHello(await bare.nonce()), clientNonce: undefined });
  ok(await until(() => bare.closeCode() === 4401) && !bare.texts().some((m) => m.type === 'welcome'),
    `server-proof/no-nonce: a hello with no clientNonce is closed with 4401 and never welcomed (close ${bare.closeCode()})`);
  bare.sock.destroy();
  const odd = await openClient();
  odd.sendJson({ type: 'hello', state: state(), proof: proveHello(await odd.nonce()), clientNonce: 'Z'.repeat(64) });
  ok(await until(() => odd.closeCode() === 4401) && !odd.texts().some((m) => m.type === 'welcome'),
    `server-proof/no-nonce: a hello whose clientNonce is not 32 bytes of lower-case hex is closed with 4401 and never welcomed (close ${odd.closeCode()})`);
  odd.sock.destroy();
  first.sock.destroy();
  ok(await untilAsync(async () => (await call('figma_status')).value?.connected === false), 'pair/replay: closed');
  // The welcome left no code live (Q3204.5 A); with no plugin connected, figma_status asks for a new one.
  CODE = (await call('figma_status')).value?.pairingCode ?? '';
  // A pair proof made with the RIGHT code on connection 1's nonce, sent on connection 2: refused with 4403, no token,
  // and the code stays open. (Sending it on connection 1 would spend the code, so a later replay could fail for that
  // reason alone; this way only the nonce binding refuses it.)
  const p1 = await openClient();
  const pairProof = provePair(CODE, await p1.nonce());
  const p2 = await openClient();
  await p2.nonce();
  p2.sendJson({ type: 'pair', proof: pairProof });
  ok(await until(() => p2.closeCode() === 4403) && !p2.texts().some((m) => m.type === 'paired'),
    `pair/replay: a pair proof made on another connection’s nonce is refused with 4403 and given no token (close ${p2.closeCode()})`);
  ok((await call('figma_status')).value?.pairingCode === CODE, 'pair/replay: and the code is not spent by it');
  p1.sock.destroy();
  p2.sock.destroy();
}
{
  // THE WRONG-CODE LIMIT (#3204 review B2 b): the count is the server's, not the connection's. MAX_PAIR_FAILS wrong
  // codes, each on its own connection, retire the code: figma_status and stderr name a new one, and the old one no
  // longer pairs. (The arms above spent some of the count already, so the retirement lands inside this run.)
  // Written here, not imported: the README's promise is "5 wrong codes" (docs/34 shape 1).
  const MAX_PAIR_FAILS = 5;
  const old = CODE;
  const before = (stderr.match(/pairing code: /g) ?? []).length;
  for (let i = 0; i < MAX_PAIR_FAILS; i++) {
    const current = (await call('figma_status')).value?.pairingCode;
    const wrong = current === 'ZZZZ-ZZZZ' || old === 'ZZZZ-ZZZZ' ? 'YYYY-YYYY' : 'ZZZZ-ZZZZ';
    const g = await openClient();
    g.sendJson({ type: 'pair', proof: provePair(wrong, await g.nonce()) });
    await until(() => g.closeCode() !== null);
    g.sock.destroy();
  }
  const now = (await call('figma_status')).value?.pairingCode;
  const printed = [...stderr.matchAll(/pairing code: ([2-9A-Z]{4}-[2-9A-Z]{4})/g)].map((m) => m[1]);
  ok(typeof now === 'string' && now !== old && /wrong pairing codes: that code is retired/.test(stderr),
    `pair/limit: ${MAX_PAIR_FAILS} wrong codes, each on its own connection, retire the code (figma_status ${now === old ? 'unchanged' : 'changed'})`);
  ok(printed.length > before && printed[printed.length - 1] === now, 'pair/limit: stderr prints the new code, the one figma_status names');
  const stale = await openClient();
  stale.sendJson({ type: 'pair', proof: provePair(old, await stale.nonce()) });
  ok(await until(() => stale.closeCode() === 4403) && !stale.texts().some((m) => m.type === 'paired'),
    `pair/limit: the retired code no longer pairs (close ${stale.closeCode()})`);
  stale.sock.destroy();
  CODE = typeof now === 'string' ? now : CODE;
}
{
  // ONLY THE STDIO AGENT OPENS A WINDOW (#3204 delta review, B3). With no code live, `pair` messages on the socket issue
  // none, so a page cannot reopen pairing on a paired machine, or after the cap has closed it. figma_status is NOT called
  // between the steps, since it issues a code itself; it is called once at the end of each, and must issue the next one.
  // Written here, not imported (docs/34 shape 1): 5 wrong codes retire a code, 3 retirements close pairing.
  const MAX_PAIR_FAILS = 5;
  const MAX_RETIREMENTS = 3;
  const printed = () => [...stderr.matchAll(/pairing code: ([2-9A-Z]{4}-[2-9A-Z]{4})/g)].map((m) => m[1]);
  const wrongBut = (...avoid: string[]) => ['ZZZZ-ZZZZ', 'YYYY-YYYY', 'XXXX-XXXX'].find((w) => !avoid.includes(w))!;
  /** #3697 R8: whether each paired answer carried the right proof. */
  const pairedProofs: boolean[] = [];
  /** One `pair` attempt on a fresh connection: whether it was given a token. */
  const tryPair = async (code: string): Promise<boolean> => {
    const g = await openClient();
    g.sendJson({ type: 'pair', proof: provePair(code, await g.nonce()) });
    await until(() => g.closeCode() !== null || g.texts().some((m) => m.type === 'paired'));
    const paired = g.texts().some((m) => m.type === 'paired');
    const answer = g.texts().find((m) => m.type === 'paired');
    if (answer) pairedProofs.push(answer.proof === provePaired(code, g.clientNonce) && answer.token === TOKEN);
    g.sock.destroy();
    return paired;
  };
  /** A few wrong codes and the last code, with no code live: no new code is printed and no one is paired. */
  const probe = async (label: string, last: string) => {
    const before = printed().length;
    const results = [];
    for (let i = 0; i < 3; i++) results.push(await tryPair(wrongBut(last)));
    results.push(await tryPair(last));
    { const g = await openClient(); await g.nonce(); g.sendJson({ type: 'hello', proof: 'ab'.repeat(32), held: [] }); await until(() => g.closeCode() !== null); g.sock.destroy(); }
    await until(() => false, 200);
    const issued = printed().length - before;
    ok(issued === 0 && !results.some(Boolean),
      `pair/no-request: ${label}, messages on the socket issue no code and pair no one (${issued} printed, ${results.filter(Boolean).length} paired)`);
    const asked = (await call('figma_status')).value?.pairingCode;
    ok(typeof asked === 'string' && asked !== last && printed().length === before + 1 && printed()[printed().length - 1] === asked,
      `pair/no-request: ${label}, figma_status then issues the next code (${asked === last ? 'the old one' : asked ? 'a new one' : 'none'})`);
    return asked as string;
  };

  // 1. A pair spends the live code, so none is live.
  ok(await tryPair(CODE), 'pair/no-request: the live code pairs, and is spent');
  ok(pairedProofs.length > 0 && pairedProofs.every(Boolean),
    `server-proof/paired: each paired answer proves the code just spent over the plugin’s nonce and the token (${pairedProofs.filter(Boolean).length}/${pairedProofs.length})`);
  CODE = await probe('after a pair has spent the code', CODE);

  // 2. MAX_RETIREMENTS codes retired by wrong guesses close pairing, so none is live.
  const closings = () => (stderr.match(/codes retired: pairing is closed/g) ?? []).length;
  const closedBefore = closings();
  for (let i = 0; i < MAX_PAIR_FAILS * MAX_RETIREMENTS; i++) await tryPair(wrongBut(printed()[printed().length - 1]));
  const lastCode = printed()[printed().length - 1];
  ok(await until(() => closings() === closedBefore + 1), `pair/no-request: ${MAX_PAIR_FAILS * MAX_RETIREMENTS} wrong codes on the socket close pairing`);
  CODE = await probe('after the cap has closed pairing', lastCode);
}
{
  // A live, PAIRED plugin and an unpaired newcomer: the newcomer is closed and the plugin keeps the slot and its commands.
  const live = await openClient();
  await live.hello();
  ok(await until(() => live.texts().some((m) => m.type === 'welcome')) && await untilAsync(async () => (await call('figma_status')).value?.connected === true),
    'pair/no-evict: a hello proving the token is welcomed and becomes the plugin');
  for (const [label, msg] of [['a hello with a wrong proof', (n: string) => ({ type: 'hello', state: state(), proof: proveHello(n, 'f'.repeat(64)) })],
    ['a hello with no proof', () => ({ type: 'hello', state: state() })], ['a result before any hello', () => ({ type: 'result', result: { id: 'x' } })]] as const) {
    const intruder = await openClient();
    intruder.sendJson(msg(await intruder.nonce()));
    ok(await until(() => intruder.closeCode() === 4401), `pair/no-evict: ${label} is closed with 4401 (${intruder.closeCode()})`);
    intruder.sock.destroy();
  }
  const done = callLater('figma_run', { cmd: 'status', timeoutMs: 5000 });
  ok(await until(() => live.texts().some((m) => m.type === 'command')) && !live.closed() && live.closeCode() === null,
    'pair/no-evict: the paired plugin is never evicted by an unpaired one: still open, and the next command reaches it');
  const cmd = live.texts().find((m) => m.type === 'command')?.command;
  live.sendJson({ type: 'result', result: { v: 1, id: cmd?.id, cmd: 'status', ok: true, startedAt: new Date().toISOString(), finishedAt: new Date().toISOString(), engineVersion: ENGINE_VERSION, transport: 'bridge', result: { verdict: null, data: {}, logs: [] } } });
  ok(!(await done()).isError, 'pair/no-evict: and its answer is the call\'s');
  live.sock.destroy();
  ok(await untilAsync(async () => (await call('figma_status')).value?.connected === false), 'pair/no-evict: closed');
}

/* ── malformed input ────────────────────────────────────────────────────────────────────────────────── */
section('malformed — any message is answered, a socket error is handled, and a refused connection is dropped');
{
  // JSON that parses to anything but an object, and text that is not JSON. Each connection is refused as unpaired.
  // Mutation: `m = JSON.parse(text)` with no object check → `malformed/unpaired: null`.
  const BAD = ['null', '7', 'true', '"text"', '[]', '[null]', '{}', '{"type":null}', '{"type":"pair"}', '{"type":"hello","proof":{}}', '', 'not json'];
  for (const text of BAD) {
    const c = await openClient();
    await c.nonce();
    c.sock.write(frame(0x1, Buffer.from(text)));
    const want = text === '{"type":"pair"}' ? 4403 : 4401;
    ok(await until(() => c.closeCode() === want) && child.exitCode === null, `malformed/unpaired: ${text || '(empty)'} is refused with ${want} and the bridge stays up (close ${c.closeCode()}, exit ${child.exitCode})`);
    c.sock.destroy();
  }
  ok((await call('figma_status')).value?.connected === false, 'malformed/unpaired: and the bridge still answers figma_status');

  // The same from a paired connection: logged, never fatal, and the connection stays.
  const p = await openClient();
  await p.hello();
  await until(() => p.texts().some((m) => m.type === 'welcome'));
  for (const text of [...BAD, '{"type":"state","state":7}', '{"type":"hello","held":7}', '{"type":"result","result":null}', '{"type":"progress","id":"x","progress":7}', '{"type":"log","id":7,"line":7}']) p.sock.write(frame(0x1, Buffer.from(text)));
  const st = await call('figma_status');
  ok(child.exitCode === null && st.value?.connected === true && !p.closed(), `malformed/paired: the paired connection stays through ${BAD.length + 5} malformed messages (connected ${st.value?.connected}, exit ${child.exitCode})`);
  // Paired, a message far over the unpaired limit is read.
  p.sock.write(frame(0x1, Buffer.from(JSON.stringify({ type: 'log', id: 'big', line: `end-of-line${'x'.repeat(300_000)}` }))));
  ok(await untilAsync(async () => JSON.stringify((await call('figma_logs')).value ?? null).includes('end-of-line')), 'malformed/paired: a 300 KB message from a paired connection is read');
  p.sock.destroy();
  await untilAsync(async () => (await call('figma_status')).value?.connected === false);
}
{
  // A connection reset while it is refused. Mutation: drop the `error` handler that `onUpgrade` adds first → `socket-error/refused`.
  // The reset races the server's write, so it is made many times.
  for (const origin of ['https://example.com', 'null']) for (let i = 0; i < 60 && child.exitCode === null; i++) {
    const s = connect(PORT, '127.0.0.1');
    s.on('error', () => undefined);
    if (!(await until(() => !s.connecting || s.destroyed, 2000)) || s.destroyed) break;
    s.write(`GET / HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nOrigin: ${origin}\r\nSec-WebSocket-Key: ${randomBytes(16).toString('base64')}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    if (i % 3) await sleep(i % 3);
    s.resetAndDestroy();
  }
  await sleep(200);
  ok(child.exitCode === null, `socket-error/refused: 120 connections reset during the handshake leave the bridge up (exit ${child.exitCode})`);
}
{
  // After a protocol error the connection is dropped even when the client ignores the close and keeps sending.
  // Mutation: drop the `setTimeout(… destroy …)` in `finish` → `dropped/after-error`.
  // `allowHalfOpen`: this client does not end its side when the bridge ends its own.
  const c = await openClient(IFRAME_ORIGIN, PORT, true);
  await c.nonce();
  c.sock.write(frame(0x1, Buffer.from('{}'), true, true));
  const keep = setInterval(() => { if (!c.closed()) c.sock.write(Buffer.alloc(1024)); }, 50);
  const dropped = await until(() => c.closed(), 5000);
  clearInterval(keep);
  ok(c.closeCode() === 1002 && dropped, `dropped/after-error: a client that keeps sending after a protocol error is closed with 1002, then dropped (close ${c.closeCode()}, dropped ${dropped})`);
  c.sock.destroy();
  // Before pairing, a message over the limit is refused from its header, whole or in fragments. The sizes are written
  // here: 16 KB is let through to the pairing check, one byte more is not. Mutation: `limit` always MAX_MESSAGE → `limit/unpaired`.
  const over = await openClient();
  await over.nonce();
  over.sock.write(frame(0x1, Buffer.alloc(16 * 1024 + 1, 0x20)).subarray(0, 8));
  ok(await until(() => over.closeCode() === 1009), `limit/unpaired: a message declared one byte over 16 KB is closed with 1009 before its payload is sent (close ${over.closeCode()})`);
  over.sock.destroy();
  const parts = await openClient();
  await parts.nonce();
  parts.sock.write(Buffer.concat([frame(0x1, Buffer.alloc(9000, 0x20), false), frame(0x0, Buffer.alloc(9000, 0x20), false)]));
  ok(await until(() => parts.closeCode() === 1009), `limit/unpaired: two fragments that pass 16 KB together are closed with 1009 (close ${parts.closeCode()})`);
  parts.sock.destroy();
  const at = await openClient();
  await at.nonce();
  at.sock.write(frame(0x1, Buffer.alloc(16 * 1024, 0x20)));
  ok(await until(() => at.closeCode() === 4401), `limit/unpaired: a message of exactly 16 KB reaches the pairing check (close ${at.closeCode()})`);
  at.sock.destroy();
}
{
  // The decoder holds nothing once it has reported an error or a close. Mutation: `stop` left out of `fail` → `decoder/ended`.
  const seen: string[] = [];
  const decode = createDecoder({ message: (t) => seen.push(`message ${t}`), ping: () => seen.push('ping'), close: () => seen.push('close'), error: (code) => seen.push(`error ${code}`) });
  decode(Buffer.concat([frame(0x1, Buffer.from('a')), frame(0x3, Buffer.from('b')), frame(0x1, Buffer.from('c'))]));
  decode(frame(0x1, Buffer.from('d')));
  ok(JSON.stringify(seen) === '["message a","error 1002"]', `decoder/ended: nothing is read after a protocol error (${JSON.stringify(seen)})`);
}

/* ── the hand-rolled client ─────────────────────────────────────────────────────────────────────────── */
section('handshake + framing (hand-rolled client)');
const c1 = await openClient();
{
  ok(/^HTTP\/1\.1 101/.test(c1.head) && c1.head.includes(`Sec-WebSocket-Accept: ${c1.expected}`), 'handshake: 101 with the RFC 6455 accept key');
  // A FRAGMENTED hello: text frame (FIN=0) + continuation (FIN=1). It carries the pairing proof (#3204).
  const hello = Buffer.from(JSON.stringify({ type: 'hello', state: state(), proof: proveHello(await c1.nonce()), clientNonce: c1.clientNonce }));
  const cut = 17;
  c1.sock.write(frame(0x1, hello.subarray(0, cut), false));
  c1.sock.write(frame(0x0, hello.subarray(cut), true));
  await until(() => false, 100);
  const s = await call('figma_status');
  ok(s.value?.connected === true && s.value?.plugin?.on === true, 'fragmented: a hello split across two frames is reassembled');
  c1.sock.write(frame(0x9, Buffer.from('p3-ping')));
  ok(await until(() => c1.frames.some((f) => f.op === 0xa && f.payload.toString() === 'p3-ping')), 'ping: answered with a pong carrying the same payload');
}

section('run + stream');
{
  const done = callLater('figma_run', { cmd: 'status' }, { progressToken: 'tok-1' });
  ok(await until(() => c1.texts().some((m) => m.type === 'command')), 'run: the server sends the command to the plugin');
  const cmd = c1.texts().find((m) => m.type === 'command').command;
  ok(cmd.v === 1 && cmd.cmd === 'status' && typeof cmd.id === 'string' && !Number.isNaN(Date.parse(cmd.issuedAt)), 'run: a protocol-v1 command envelope');
  c1.sendJson({ type: 'progress', id: cmd.id, progress: { at: new Date().toISOString(), phase: 'build', done: 3, total: 9, chunkMs: 12 } });
  c1.sendJson({ type: 'log', id: cmd.id, line: '[prism3 #836] Built from tree-test' });
  const result: AgentResult = {
    v: 1, id: cmd.id, cmd: 'status', ok: true, startedAt: new Date().toISOString(), finishedAt: new Date().toISOString(),
    engineVersion: ENGINE_VERSION, transport: 'bridge', fileName: 'Test file', result: { verdict: null, data: { big: 'é'.repeat(40_000) }, logs: [] },
  };
  // > 65,535 bytes: the 64-bit length path.
  const payload = Buffer.from(JSON.stringify({ type: 'result', result }));
  ok(payload.length > 65535, `big-frame: the result frame is ${payload.length} bytes`);
  c1.sock.write(frame(0x1, payload));
  const r = await done();
  ok(!r.isError && JSON.stringify(r.value) === JSON.stringify(result), 'run: figma_run returns the plugin\'s result envelope unchanged');
  ok(notes.some((n) => n.method === 'notifications/progress' && n.params?.progressToken === 'tok-1' && n.params?.progress === 3 && n.params?.message === 'build 3/9'), 'stream: progress reaches the MCP client as notifications/progress');
  ok(notes.some((n) => n.method === 'notifications/message' && /#836/.test(n.params?.data)), 'stream: a console line reaches it as notifications/message');
  const logs = await call('figma_logs', { since: 0 });
  ok(logs.value?.entries?.some((e: { kind: string; line: string }) => e.kind === 'log' && /#836/.test(e.line)) && typeof logs.value?.last === 'number', 'figma_logs: the streamed lines are kept');
  const later = await call('figma_logs', { since: logs.value.last });
  ok(later.value?.entries?.length === 0, 'figma_logs since=last: nothing new');
}

section('progress across phases (#1684)');
{
  // A set's build, its wire pass, three #1679 reference back-off passes, the wire reading that closes the
  // back-off, then a second set's build and wire. `done` restarts five times; MCP requires `progress` to rise
  // on every notification. EXPECTED is written out here, not computed by the server's counter: each segment's
  // last `done` is folded into an offset when the phase changes or `done` fails to rise.
  const readings: [phase: 'build' | 'wire' | 'retry', done: number, total: number][] = [
    ['build', 24, 48], ['build', 48, 48], ['wire', 24, 48], ['wire', 48, 48],
    ['retry', 1, 6], ['retry', 2, 6], ['retry', 3, 6], ['wire', 48, 48],
    ['build', 12, 12], ['wire', 12, 12],
  ];
  const EXPECTED = [24, 48, 72, 96, 97, 98, 99, 147, 159, 171];
  const done = callLater('figma_run', { cmd: 'build-components' }, { progressToken: 'tok-1684' });
  ok(await until(() => c1.texts().some((m) => m.type === 'command' && m.command.cmd === 'build-components')), 'progress: the build command reaches the plugin');
  const cmd = c1.texts().find((m) => m.type === 'command' && m.command.cmd === 'build-components').command;
  for (const [phase, d, total] of readings)
    c1.sendJson({ type: 'progress', id: cmd.id, progress: { at: new Date().toISOString(), phase, done: d, total, chunkMs: 0 } });
  const mine = () => notes.filter((n) => n.method === 'notifications/progress' && n.params?.progressToken === 'tok-1684');
  await until(() => mine().length >= readings.length);
  const got = mine().map((n) => n.params.progress);
  ok(got.length === readings.length && got.every((v, i) => i === 0 || v > got[i - 1]), `progress: strictly increasing across build → wire → retry → wire → build (got ${got.join(', ')})`);
  ok(JSON.stringify(got) === JSON.stringify(EXPECTED), `progress: the sequence is ${EXPECTED.join(', ')} (got ${got.join(', ')})`);
  ok(mine().every((n) => n.params.total === undefined), 'progress: no total, since no honest one is known until the run ends');
  ok(mine().map((n) => n.params.message).join('|') === readings.map(([p, d, t]) => `${p} ${d}/${t}`).join('|'), 'progress: each message keeps the phase\'s own fraction');
  c1.sendJson({ type: 'result', result: {
    v: 1, id: cmd.id, cmd: 'build-components', ok: true, startedAt: new Date().toISOString(), finishedAt: new Date().toISOString(),
    engineVersion: ENGINE_VERSION, transport: 'bridge', fileName: 'Test file', result: { verdict: null, data: {}, logs: [] },
  } });
  ok(!(await done()).isError, 'progress: the run completes');
}
{
  // #1686 net — the two clauses the spawned-server sequence never reaches (every restart there coincides with
  // a phase change, and no segment opens at 0). A SAME-PHASE restart (one set's build 48/48, the next set's
  // build 24/48) must fold the first set's 48 into the offset; a segment opening at `done: 0` must still move
  // forward (the floor). Expected values written here, traced by hand: 48 → 48+24 → floor 73 → 72+1+1 = 74.
  const count = createProgressCounter();
  const seq = [['build', 48], ['build', 24], ['wire', 0], ['wire', 1]] as const;
  const got = seq.map(([phase, done]) => count({ phase, done, total: 48, chunkMs: 0, elapsedMs: 0 } as never));
  ok(JSON.stringify(got) === JSON.stringify([48, 72, 73, 74]),
    `progress: a same-phase restart folds into the offset and a segment opening at 0 still rises (want 48, 72, 73, 74; got ${got.join(', ')})`);
}

section('timeout');
{
  const r = await call('figma_run', { cmd: 'readback', timeoutMs: 300 });
  ok(r.isError && /within 300 ms/.test(r.value?.error), 'a plugin that never answers → isError after timeoutMs');
}

section('disconnect + unmasked');
{
  const done = callLater('figma_run', { cmd: 'readback' });
  await until(() => c1.texts().filter((m) => m.type === 'command').length >= 3);
  c1.sock.write(frame(0x1, Buffer.from('{"type":"state"}'), true, true)); // unmasked: a protocol violation
  ok(await until(() => c1.frames.some((f) => f.op === 0x8 && f.payload.readUInt16BE(0) === 1002)), 'unmasked: the server closes with 1002');
  const r = await done();
  ok(r.isError && /disconnected/.test(r.value?.error) && /did not reconnect within/.test(r.value?.error), `disconnect: a run in flight fails once the grace ends with no reconnect, not a hang (${String(r.value?.error).slice(0, 80)})`);
  ok((await call('figma_status')).value?.connected === false, 'and figma_status says not connected');
}

section('save — figma_run saveTo writes the result to a file under the save root, and answers small (#4753)');
{
  // The bridge runs with `--save-root SAVE_ROOT`. Every expectation here is written in this test: the file must hold the
  // exact text a PLAIN call of the same envelope returns (read from that call's own content), the hash is this test's own
  // FNV-1a, and the joined report is checked by running the real `scan-script.ts bridge-join` as a child process.
  const pc = await openClient();
  await pc.hello();
  ok(await untilAsync(async () => (await call('figma_status')).value?.connected === true), 'save (#4753): a plugin is connected for the save arms');
  const commands = () => pc.texts().filter((m) => m.type === 'command').map((m) => m.command);
  /** figma_run with these arguments; the plugin answers the command it is sent with `data`. Returns the MCP reply's raw result. */
  const runWith = async (args: Record<string, unknown>, data: unknown, ok_ = true) => {
    const before = commands().length;
    const id = ++rpcId;
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: addressed({ name: 'figma_run', arguments: { cmd: 'status', ...args } }) }) + '\n');
    await until(() => commands().length > before || replies.has(id));
    const cmd = commands()[before];
    let sent: AgentResult | null = null;
    if (cmd) {
      sent = {
        v: 1, id: cmd.id, cmd: cmd.cmd, ok: ok_, startedAt: '2026-11-30T00:00:00.000Z', finishedAt: '2026-11-30T00:00:01.000Z',
        engineVersion: ENGINE_VERSION, transport: 'bridge', fileName: 'Test file',
        ...(ok_ ? { result: { verdict: null, data, logs: [] } } : { error: { code: 'handler-threw', message: 'scan-facts: slice 9 does not exist; the report has 3 slice(s)' } }),
      } as AgentResult;
      pc.sendJson({ type: 'result', result: sent });
    }
    if (!(await until(() => replies.has(id), 20000))) throw new Error('save (#4753): no reply');
    const r = replies.get(id).result;
    return { r, sent, sentCommand: !!cmd, text: r?.content?.[0]?.text as string, value: r?.structuredContent };
  };
  const fnv1a = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  // An escape-heavy payload: quotes, backslashes, control characters, CJK, an emoji pair, past 64 KiB.
  const HEAVY = `"quoted" \\back\\slash\\ \u0001\u001f\t\n 漢字かな交じり文「引用」 😀 `.repeat(1500);
  const data = { op: 'slice', run: 'r-save', length: 123456, fnv: '0badf00d', slices: 3, slice: 0, text: HEAVY };

  // save/bytes: the plain call's text, then the same envelope saved; the file is that text with the run's id swapped.
  const plain = await runWith({}, data);
  ok(!plain.r.isError && plain.text === JSON.stringify(plain.sent, null, 2), 'save/plain (#4753): a plain call answers the envelope as 2-space JSON text (the form a saved file must match)');
  mkdirSync(join(SAVE_ROOT, 'row'), { recursive: true });
  const saved = await runWith({ saveTo: 'row/slice-000.json' }, data);
  const file = join(SAVE_ROOT_REAL, 'row', 'slice-000.json');
  const onDisk = existsSync(file) ? readFileSync(file) : Buffer.alloc(0);
  // #4754 N6: a refused save sends no command, so `saved.sent` is null; the arms below then fail by name, not by a TypeError.
  const want = Buffer.from(saved.sent ? plain.text.split(plain.sent!.id).join(saved.sent.id) : '(no command was sent)', 'utf8');
  ok(!saved.r.isError && saved.sent !== null && onDisk.equals(want), `save/bytes (#4753): the saved file is byte-identical to a plain call’s text of the same envelope (${onDisk.length} bytes on disk, ${want.length} expected${saved.r.isError ? `; refused: ${String(saved.value?.error).slice(0, 120)}` : ''})`);
  ok(saved.value?.savedTo === file && saved.value?.bytes === want.length && saved.value?.fnv === fnv1a(want.toString('utf8')) && saved.value?.id === saved.sent?.id && saved.value?.ok === true,
    `save/envelope (#4753): the answer names the file, its UTF-8 bytes and its FNV-1a hash, and the run (${JSON.stringify({ ...saved.value, fields: undefined })})`);
  const modeOf = (f: string) => existsSync(f) ? statSync(f).mode & 0o777 : -1;
  ok(modeOf(file) >= 0 && (modeOf(file) & 0o077) === 0, `save/mode (#4753): the saved file is readable by its owner only (mode ${modeOf(file).toString(8)})`);
  // save/small: the answer is short however long the result is. 1,024 characters is this test's own ceiling.
  ok(saved.text.length <= 1024 && !saved.text.includes('漢字') && saved.value?.fields?.slices === 3 && saved.value?.fields?.slice === 0 && saved.value?.fields?.text === undefined,
    `save/small (#4753): the answer is ${saved.text.length} characters (ceiling 1024) for a ${want.length}-byte result, carries the slice’s short fields and none of its text`);
  const failed = await runWith({ saveTo: 'row/failed.json' }, null, false);
  ok(!failed.r.isError && failed.value?.ok === false && failed.value?.error?.code === 'handler-threw' && existsSync(join(SAVE_ROOT_REAL, 'row', 'failed.json')),
    'save/not-ok (#4753): a result whose ok is false is saved too, and the answer says ok false with the error\'s code');

  // The refusals: each named, each before anything is sent to the plugin, each leaving the disk as it was.
  const refused = async (label: string, args: Record<string, unknown>, re: RegExp, path: string | null) => {
    const r = await runWith(args, data);
    const err = String(r.value?.error ?? '');
    ok(r.r.isError && re.test(err) && !r.sentCommand && (path === null || !existsSync(path)), `${label} (${err.slice(0, 110)})`);
  };
  await refused('save/outside (#4753): a path outside the save root is refused by name, and nothing runs', { saveTo: join(TMP, 'outside.json') }, /is outside the save root/, join(TMP, 'outside.json'));
  await refused('save/traversal (#4753): a ".." segment is refused by name, and nothing runs', { saveTo: 'row/../../outside-2.json' }, /traversal \('\.\.'\)/, join(TMP, 'outside-2.json'));
  await refused('save/traversal-inside (#4753): a ".." that would stay inside the root is refused too', { saveTo: 'row/../row/again.json' }, /traversal \('\.\.'\)/, join(SAVE_ROOT_REAL, 'row', 'again.json'));
  mkdirSync(join(TMP, 'elsewhere'), { recursive: true });
  symlinkSync(join(TMP, 'elsewhere'), join(SAVE_ROOT_REAL, 'esc'));
  await refused('save/symlink (#4753): a directory that leads out of the root through a link is refused by name, and nothing runs', { saveTo: 'esc/slice-000.json' }, /through a symbolic link/, join(TMP, 'elsewhere', 'slice-000.json'));
  writeFileSync(join(TMP, 'victim.json'), 'keep me');
  symlinkSync(join(TMP, 'victim.json'), join(SAVE_ROOT_REAL, 'row', 'link.json'));
  await refused('save/symlink-file (#4753): a file that is a link is refused by name, even with overwrite', { saveTo: 'row/link.json', overwrite: true }, /is a symbolic link/, null);
  ok(readFileSync(join(TMP, 'victim.json'), 'utf8') === 'keep me', 'save/symlink-file (#4753): the link\'s target is unchanged');
  await refused('save/exists (#4753): an existing file is refused by name without overwrite, and nothing runs', { saveTo: 'row/slice-000.json' }, /already exists: pass overwrite: true/, null);
  ok(existsSync(file) && readFileSync(file).equals(want), 'save/exists (#4753): the existing file is unchanged');
  await refused('save/no-dir (#4753): a directory that does not exist is refused by name', { saveTo: 'nowhere/slice-000.json' }, /does not exist: make it first/, join(SAVE_ROOT_REAL, 'nowhere'));
  await refused('save/overwrite-alone (#4753): overwrite without saveTo is refused by name', { overwrite: true }, /overwrite goes with saveTo/, null);
  // #4754 S2: a sibling whose name starts with the root's (`<root>-evil`) is outside it. A containment test written as a
  // string prefix would let it through.
  const EVIL = `${SAVE_ROOT_REAL}-evil`;
  mkdirSync(EVIL);
  await refused('save/sibling-prefix (#4753): a sibling directory named <root>-evil is outside the root, refused by name', { saveTo: join(EVIL, 'x.json') }, /is outside the save root/, join(EVIL, 'x.json'));
  // #4754 N2: a path ending in a slash names a directory; it is refused, not written as a file of that name.
  await refused('save/trailing-slash (#4753): a path ending in a slash is refused by name, and no file is made', { saveTo: 'newdir/' }, /ends in a slash: name a file, not a directory/, join(SAVE_ROOT_REAL, 'newdir'));
  // #4754 N1: a file in the root that is a hard link to one outside it; overwriting it would rewrite the outside file.
  writeFileSync(join(TMP, 'hard-victim.json'), 'keep me too');
  linkSync(join(TMP, 'hard-victim.json'), join(SAVE_ROOT_REAL, 'row', 'hard.json'));
  await refused('save/hard-link (#4753): a file with another hard link is refused by name, even with overwrite', { saveTo: 'row/hard.json', overwrite: true }, /has another hard link/, null);
  ok(readFileSync(join(TMP, 'hard-victim.json'), 'utf8') === 'keep me too', 'save/hard-link (#4753): the other link\'s file is unchanged');
  // #4754 N4: an overwritten file is owner-only too, whatever its mode was.
  if (existsSync(file)) chmodSync(file, 0o644);
  const replaced = await runWith({ saveTo: 'row/slice-000.json', overwrite: true }, { ...data, text: 'short' });
  ok(!replaced.r.isError && existsSync(file) && readFileSync(file, 'utf8') === JSON.stringify(replaced.sent, null, 2), 'save/overwrite (#4753): overwrite: true replaces the existing file with the new result');
  ok(modeOf(file) >= 0 && (modeOf(file) & 0o077) === 0, `save/overwrite-mode (#4753): an overwritten file that was mode 644 is owner-only after (mode ${modeOf(file).toString(8)})`);

  // #4754 S1: the last slice is whatever is left of the report, so it can be a few characters long. Its text, and every
  // other string of the result, stays out of the answer. The secret is this test's own literal; the answer is searched
  // whole, as the client receives it.
  const SECRET = 'SECRET-LAYER-NAME';
  const lastText = `"name":"${SECRET}"}]}`;
  // #4754 S1′: the secret also sits in a nested object and inside an array, and a number-like string rides along
  // (`count: '3'`, as a layer named `2024` would). Copying objects into `fields`, or strings that read as numbers,
  // fails this arm by name.
  const last = await runWith({ saveTo: 'row/slice-002.json' },
    { op: 'slice', run: 'r-save', length: 123456, fnv: '0badf00d', slices: 3, slice: 2, text: lastText, meta: { name: SECRET }, ids: [SECRET], count: '3' });
  const answer = JSON.stringify(last.r ?? null);
  const lastFields = (last.value?.fields ?? { none: 'no fields' }) as Record<string, unknown>;
  ok(!last.r?.isError && !answer.includes(SECRET) && !answer.includes('0badf00d') && last.value?.fields?.slices === 3 && last.value?.fields?.slice === 2
    && Object.values(lastFields).every((v) => typeof v !== 'string' && (v === null || typeof v !== 'object')),
    `save/no-slice-text (#4753): a ${lastText.length}-character last slice is saved and its text is nowhere in the answer, nor any string of the result, top-level, nested or in an array (fields ${JSON.stringify(last.value?.fields)})`);
  ok(!last.r?.isError && !('count' in lastFields) && !('meta' in lastFields) && !('ids' in lastFields),
    `save/no-number-string (#4753): a number-like string, a nested object and an array are not copied into fields (fields ${JSON.stringify(last.value?.fields)})`);

  // save/bridge-join: a report cut into slices, each saved by the bridge, joined by the real scan-script.ts.
  const report = { format: 'prism3-file-facts/0.2', scope: { kind: 'file' }, longName: `"${'漢'.repeat(20000)}\\"\\\\`, note: HEAVY.slice(0, 5000) };
  const reportText = JSON.stringify(report);
  const cuts = [0, 9000, 21000, reportText.length];
  mkdirSync(join(SAVE_ROOT, 'join'));
  for (let k = 0; k < 3; k++) {
    const r = await runWith({ saveTo: `join/slice-${String(k).padStart(3, '0')}.json` },
      { op: 'slice', run: 'r-join', length: reportText.length, fnv: fnv1a(reportText), slices: 3, slice: k, text: reportText.slice(cuts[k], cuts[k + 1]) });
    ok(!r.r.isError && r.value?.fields?.slices === 3, `save/bridge-join (#4753): slice ${k} saved by the bridge`);
  }
  const SCAN = resolve(HERE, '../../tools/file-seed-comparison/scan-script.ts');
  const joined = spawnSync('npx', ['tsx', SCAN, 'bridge-join', join(SAVE_ROOT, 'join'), '--out', join(TMP, 'joined.json')], { encoding: 'utf8' });
  const back = existsSync(join(TMP, 'joined.json')) ? readFileSync(join(TMP, 'joined.json'), 'utf8') : '';
  ok(joined.status === 0 && back !== '' && JSON.stringify(JSON.parse(back)) === reportText,
    `save/bridge-join (#4753): bridge-join over the saved files exits 0 and gives back the report (exit ${joined.status}${joined.stderr ? `, ${joined.stderr.trim().slice(0, 120)}` : ''})`);
  // Its hash check still applies to saved files: one character of a saved slice changed, the join is refused.
  const s1 = join(SAVE_ROOT_REAL, 'join', 'slice-001.json');
  if (existsSync(s1)) writeFileSync(s1, readFileSync(s1, 'utf8').replace('漢', '字')); // absent only when a save was refused, which the arms above name
  const tampered = spawnSync('npx', ['tsx', SCAN, 'bridge-join', join(SAVE_ROOT, 'join'), '--out', join(TMP, 'joined-2.json')], { encoding: 'utf8' });
  ok(tampered.status === 1 && /do not match their stated length and hash/.test(tampered.stderr), `save/bridge-join-hash (#4753): a saved slice changed by one character is refused by bridge-join’s hash check (exit ${tampered.status})`);

  // #5167 (the owner's A): run-code's body read from codeFile, under the same save root. EXPECTED is the text this test
  // writes to the file: the command the plugin receives must carry it as args.code, equal by length and SHA-256. The body
  // holds `é`-style escapes as literal text (backslash, u, 0, 0, e, 9), the characters é, ✓ and 😀, and runs past
  // 86 KB, past the 40 KB at which #5167's paste was cut off.
  {
    const BODY = Array.from({ length: 1500 }, (_, i) => `const s${i} = '\\u00e9\\u2713 \\ud83d\\ude00'; // é ✓ 😀 \\n line ${i}`).join('\n');
    const sha = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');
    mkdirSync(join(SAVE_ROOT_REAL, 'code'), { recursive: true });
    writeFileSync(join(SAVE_ROOT_REAL, 'code', 'big.js'), BODY, 'utf8');
    ok(Buffer.byteLength(BODY, 'utf8') > 86 * 1024 && BODY.includes('\\u00e9') && BODY.includes('😀'),
      `codefile/premise (#5167): the file is over 86 KB (${Buffer.byteLength(BODY, 'utf8')} bytes) and holds literal backslash-u text and non-ASCII characters`);
    const sentCode = async (args: Record<string, unknown>) => {
      const before = commands().length;
      const r = await runWith({ cmd: 'run-code', ...args }, { value: null });
      return { r, command: commands()[before] as { cmd?: string; args?: { code?: unknown; timeoutMs?: unknown } } | undefined };
    };
    const big = await sentCode({ codeFile: 'code/big.js', args: { timeoutMs: 5000 } });
    const got = typeof big.command?.args?.code === 'string' ? big.command.args.code : '';
    ok(!big.r.r.isError && big.command?.cmd === 'run-code' && got.length === BODY.length && sha(got) === sha(BODY) && big.command?.args?.timeoutMs === 5000,
      `codefile/byte-identical (#5167): run-code with codeFile sends the file's text as args.code, unchanged, beside the other args (${got.length} characters, sha256 ${sha(got).slice(0, 12)}; want ${BODY.length}, ${sha(BODY).slice(0, 12)}${big.r.r.isError ? `; refused: ${String(big.r.value?.error).slice(0, 120)}` : ''})`);
    const abs = await sentCode({ codeFile: join(SAVE_ROOT, 'code', 'big.js') });
    ok(!abs.r.r.isError && abs.command?.args?.code === BODY, `codefile/absolute (#5167): an absolute path inside the save root is read too (${abs.r.r.isError ? String(abs.r.value?.error).slice(0, 120) : 'sent'})`);
    // The refusals: each named, each before anything is sent to the plugin.
    const rc = (label: string, args: Record<string, unknown>, re: RegExp) => refused(label, { cmd: 'run-code', ...args }, re, null);
    await rc('codefile/both (#5167): args.code and codeFile together are refused by name, and nothing runs', { codeFile: 'code/big.js', args: { code: 'return 1' } }, /not both/);
    await rc('codefile/neither (#5167): run-code with neither args.code nor codeFile is refused by name, and nothing runs', { args: { timeoutMs: 5000 } }, /run-code needs its code/);
    await refused('codefile/other-command (#5167): codeFile with a command other than run-code is refused by name, and nothing runs', { cmd: 'status', codeFile: 'code/big.js' }, /codeFile goes with run-code only/, null);
    await rc('codefile/args-not-object (#5167): codeFile with args that are not an object is refused by name', { codeFile: 'code/big.js', args: 'x' }, /args must be an object/);
    await rc('codefile/not-a-path (#5167): a codeFile that is not a string is refused by name', { codeFile: 7 }, /codeFile must be a file path under the save root/);
    writeFileSync(join(TMP, 'outside.js'), 'return "outside";');
    await rc('codefile/outside (#5167): a file outside the save root is refused by name, and nothing runs', { codeFile: join(TMP, 'outside.js') }, /is outside the save root/);
    await rc('codefile/traversal (#5167): a ".." segment is refused by name, and nothing runs', { codeFile: 'code/../../outside.js' }, /traversal \('\.\.'\)/);
    await rc('codefile/traversal-inside (#5167): a ".." that would stay inside the root is refused too', { codeFile: 'code/../code/big.js' }, /traversal \('\.\.'\)/);
    writeFileSync(join(TMP, 'elsewhere', 'out.js'), 'return "elsewhere";');
    await rc('codefile/symlink (#5167): a directory that leads out of the root through a link is refused by name', { codeFile: 'esc/out.js' }, /through a symbolic link/);
    symlinkSync(join(TMP, 'outside.js'), join(SAVE_ROOT_REAL, 'code', 'link.js'));
    await rc('codefile/symlink-file (#5167): a file that is a link is refused by name, even one whose target holds code', { codeFile: 'code/link.js' }, /is a symbolic link/);
    linkSync(join(TMP, 'outside.js'), join(SAVE_ROOT_REAL, 'code', 'hard.js'));
    await rc('codefile/hard-link (#5167): a file inside the save root that is a hard link to a file outside it is refused by name, and nothing runs', { codeFile: 'code/hard.js' }, /has another hard link/);
    await rc('codefile/missing (#5167): a file that does not exist is refused by name', { codeFile: 'code/none.js' }, /code\/none\.js does not exist/);
    await rc('codefile/missing-dir (#5167): a file in a directory that does not exist is refused by name', { codeFile: 'nowhere/none.js' }, /nowhere\/none\.js does not exist/);
    await rc('codefile/not-a-file (#5167): a directory is refused by name', { codeFile: 'code' }, /is not a file/);
    await rc('codefile/trailing-slash (#5167): a path ending in a slash is refused by name', { codeFile: 'code/' }, /ends in a slash/);
    writeFileSync(join(SAVE_ROOT_REAL, 'code', 'huge.js'), 'x'.repeat(1024 * 1024 + 1));
    await rc('codefile/oversized (#5167): a file over 1,048,576 bytes is refused by name, with its size', { codeFile: 'code/huge.js' }, /is 1048577 bytes, over the 1048576-byte limit/);
    writeFileSync(join(SAVE_ROOT_REAL, 'code', 'edge.js'), 'x'.repeat(1024 * 1024));
    const edge = await sentCode({ codeFile: 'code/edge.js' });
    ok(!edge.r.r.isError && typeof edge.command?.args?.code === 'string' && edge.command.args.code.length === 1024 * 1024, `codefile/at-limit (#5167): a file of exactly 1,048,576 bytes is sent (${edge.r.r.isError ? String(edge.r.value?.error).slice(0, 100) : 'sent'})`);
    writeFileSync(join(SAVE_ROOT_REAL, 'code', 'bom.js'), Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from('return 1;', 'utf8')]));
    const bom = await sentCode({ codeFile: 'code/bom.js' });
    ok(!bom.r.r.isError && bom.command?.args?.code === '\uFEFFreturn 1;' && (bom.command.args.code as string).length === 10,
      `codefile/bom (#5167): a file that starts with a byte-order mark arrives with it kept, so the code sent is the file's text exactly (${bom.r.r.isError ? String(bom.r.value?.error).slice(0, 100) : JSON.stringify(bom.command?.args?.code)})`);
    writeFileSync(join(SAVE_ROOT_REAL, 'code', 'latin1.js'), Buffer.from([0x72, 0x65, 0x74, 0x75, 0x72, 0x6e, 0x20, 0x27, 0xe9, 0x27, 0x3b]));
    await rc('codefile/not-utf8 (#5167): a file that is not UTF-8 is refused by name, not sent with a replacement character', { codeFile: 'code/latin1.js' }, /is not UTF-8 text/);
    // #5307: the checks on the OPENED file. Every arm above is caught by the lstat checks, which run first, so none reached
    // `open.isFile()` or `open.nlink > 1`. Those two close the race between the lstat and the open. `readCodeFile`'s third
    // argument runs between the two, where a racing process would act: here it swaps the path after the lstat passed.
    {
      const raceRoot = openSaveRoot(join(SAVE_ROOT_REAL, 'code'));
      const mk = (name: string) => { writeFileSync(join(SAVE_ROOT_REAL, 'code', name), 'return 1;'); return name; };
      const race = (name: string, swap: (p: string) => void) => {
        let calls = 0, lstatSawPlainFile = false;
        const r = 'error' in raceRoot ? { refusal: raceRoot.error } : readCodeFile(raceRoot, name, (p) => { calls++; lstatSawPlainFile = statSync(p).isFile() && statSync(p).nlink === 1; swap(p); });
        return { r, calls, lstatSawPlainFile };
      };
      const clean = race(mk('race-clean.js'), () => undefined);
      ok('code' in clean.r && clean.r.code === 'return 1;' && clean.calls === 1 && clean.lstatSawPlainFile,
        `codefile/race-control (#5307): a hook that swaps nothing leaves the read intact, and runs once, after the path passed the lstat checks as a one-link file (${JSON.stringify(clean.r).slice(0, 100)})`);
      // The path becomes a directory: `open(O_RDONLY)` of a directory succeeds, so only the opened file's type refuses it.
      const dir = race(mk('race-dir.js'), (p) => { unlinkSync(p); mkdirSync(p); });
      ok(dir.calls === 1 && dir.lstatSawPlainFile && 'refusal' in dir.r && /^codeFile: \S*race-dir\.js is not a file$/.test(dir.r.refusal),
        `codefile/race-not-a-file (#5307): a path swapped for a directory after the lstat is refused by the opened file’s type, by name (${JSON.stringify(dir.r).slice(0, 100)})`);
      // The path becomes a second name for a file outside the root: a regular file, but it has another hard link.
      const hard = race(mk('race-hard.js'), (p) => { unlinkSync(p); linkSync(join(TMP, 'outside.js'), p); });
      ok(hard.calls === 1 && hard.lstatSawPlainFile && 'refusal' in hard.r && /^codeFile: \S*race-hard\.js has another hard link/.test(hard.r.refusal),
        `codefile/race-hard-link (#5307): a path swapped for a hard link to a file outside the root after the lstat is refused by the opened file’s link count, by name (${JSON.stringify(hard.r).slice(0, 100)})`);
      // Inert in production: the hook is a parameter (no module state), and the only call site, figma_run's, passes two arguments.
      const src = readFileSync(resolve(HERE, '../../tools/figma-bridge/server.ts'), 'utf8').replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');
      const sites = [...src.matchAll(/\breadCodeFile\(([^)]*)\)/g)].map((m) => m[1]);
      ok(sites.length === 1 && sites[0] === 'saveRoot, a.codeFile',
        `codefile/seam-inert (#5307): the race seam is a parameter and figma_run’s one call to readCodeFile passes none, so it is undefined in production (call sites: ${JSON.stringify(sites)})`);
    }
  }

  pc.sock.destroy();
  ok(await untilAsync(async () => (await call('figma_status')).value?.connected === false), 'save (#4753): the save arms\' plugin is gone');

  // #4754 S3: the write-time re-check, through the exported functions. A directory that passed the check is swapped for a
  // link to outside the root before the write; `O_NOFOLLOW` covers only the file itself, so the re-check is what refuses it.
  const R3 = join(TMP, 'recheck-root');
  mkdirSync(join(R3, 'd'), { recursive: true });
  mkdirSync(join(TMP, 'recheck-outside'));
  const root3 = openSaveRoot(R3);
  const first = 'error' in root3 ? null : checkSaveTarget(root3, 'd/x.json', undefined);
  const env3 = { v: 1, id: 'r-recheck', cmd: 'status', ok: true, startedAt: '2026-11-30T00:00:00.000Z', finishedAt: '2026-11-30T00:00:01.000Z', engineVersion: ENGINE_VERSION, transport: 'bridge', result: { verdict: null, data: {}, logs: [] } } as AgentResult;
  renameSync(join(R3, 'd'), join(R3, 'd-was'));
  symlinkSync(join(TMP, 'recheck-outside'), join(R3, 'd'));
  let thrown = '';
  try { if (first && 'target' in first && !('error' in root3)) saveResult(root3, first.target, env3, 'd/x.json'); else thrown = '(the first check did not pass)'; } catch (e) { thrown = (e as Error).message; }
  ok(first !== null && 'target' in first && /leads outside the save root through a symbolic link/.test(thrown) && !existsSync(join(TMP, 'recheck-outside', 'x.json')),
    `save/recheck (#4753): a directory swapped for a link after the check is refused at the write by name, and nothing lands outside (${thrown.slice(0, 110) || 'no refusal'})`);

  // #4754 N1: a failed result's `error.code` comes back only as a string, cut to 64 characters. An object code holding a
  // secret is dropped, and a long code is cut. Through the exported functions, on a root of its own.
  const R4 = join(TMP, 'code-root');
  mkdirSync(R4);
  const root4 = openSaveRoot(R4);
  const saveErr = (name: string, code: unknown): string => {
    if ('error' in root4) return `(no root: ${root4.error})`;
    const c = checkSaveTarget(root4, name, undefined);
    if (!c || !('target' in c)) return '(the check did not pass)';
    const env = { v: 1, id: 'r-code', cmd: 'status', ok: false, startedAt: '2026-11-30T00:00:00.000Z', finishedAt: '2026-11-30T00:00:01.000Z', engineVersion: ENGINE_VERSION, transport: 'bridge', error: { code, message: 'boom' } } as unknown as AgentResult;
    return JSON.stringify(saveResult(root4, c.target, env, name));
  };
  const objCode = saveErr('obj.json', { name: SECRET });
  const longCode = saveErr('long.json', 'c'.repeat(500));
  const longBack = (() => { try { return (JSON.parse(longCode) as { error?: { code?: unknown } }).error?.code; } catch { return undefined; } })();
  ok(objCode.startsWith('{') && !objCode.includes(SECRET) && !/"code":\{/.test(objCode),
    `save/error-code (#4753): an object error code holding a secret is dropped from the answer (${objCode.slice(0, 160)})`);
  ok(longBack === 'c'.repeat(64),
    `save/error-code (#4753): a 500-character error code comes back cut to 64 characters (got ${typeof longBack === 'string' ? longBack.length : typeof longBack})`);
}

section('stop-run — an agent’s Stop is sent while its run is out (#4994)');
{
  // The stand-in plugin is sent the Stop before the run it is about has answered. (mutation: the bridge queuing `stop-run`
  // behind the command in flight → `stop/sent`)
  const c = await openClient();
  await c.hello();
  ok(await untilAsync(async () => (await call('figma_status')).value?.connected === true), 'stop/fixture: the plugin is connected');
  const sentTo = (cmd: string): any => c.texts().filter((m) => m.type === 'command' && m.command.cmd === cmd).at(-1)?.command;
  const env = (command: any, rest: object) => ({ type: 'result', result: { v: 1, id: command.id, cmd: command.cmd, startedAt: 'x', finishedAt: 'x', engineVersion: 'x', transport: 'bridge', ...rest } });
  const run = callLater('figma_run', { cmd: 'update-file', args: {}, timeoutMs: 15000 });
  ok(await until(() => !!sentTo('update-file')), 'stop/fixture: a run is out');
  const id = sentTo('update-file')?.id;
  const listed = (await call('figma_status')).value?.running;
  const stopped = callLater('figma_run', { cmd: 'stop-run', args: { id }, timeoutMs: 5000 });
  const reached = await until(() => !!sentTo('stop-run'));
  ok(reached && sentTo('stop-run')?.args?.id === id && JSON.stringify(listed) === JSON.stringify([id]),
    `#4994 stop/sent: stop-run reaches the plugin while the run is out, naming the id figma_status lists (${JSON.stringify({ reached, listed, args: sentTo('stop-run')?.args })})`);
  const say = (m: unknown) => c.sock.write(frame(0x1, Buffer.from(JSON.stringify(m))));
  if (reached) say(env(sentTo('stop-run'), { ok: true, result: { verdict: null, data: { stopRun: { id, stopping: true } }, logs: [] } }));
  say(env({ id, cmd: 'update-file' }, { ok: false, stopped: { by: 'agent', at: '2026-12-24T00:00:00.000Z' }, result: { verdict: null, data: {}, logs: [] } }));
  const [s, r] = [await stopped(), await run()];
  ok(s.value?.result?.data?.stopRun?.stopping === true && r.value?.id === id && r.value?.stopped?.by === 'agent',
    `#4994 stop/answers: each call gets its own answer, and the run’s says an agent stopped it (${JSON.stringify({ stop: s.value?.result?.data, run: r.value?.stopped })})`);
  c.sock.destroy();
  await untilAsync(async () => (await call('figma_status')).value?.connected === false);
}

section('reconnect — a newer plugin connection replaces the older one');
{
  // The same file reconnecting (the plugin reloaded, the link toggled) must not leave two sockets that both
  // look like "the plugin", and a command sent to the old one must fail with the reason, not wait out its
  // timeout. A pattern the Figma Console MCP bridge also uses (MIT; "Replaced by same file reconnection").
  const old = await openClient();
  await old.hello();
  ok(await untilAsync(async () => (await call('figma_status')).value?.connected === true), 'reconnect: the first connection is the plugin');
  const done = callLater('figma_run', { cmd: 'readback', timeoutMs: 15000 });
  ok(await until(() => old.texts().some((m) => m.type === 'command')), 'reconnect: a command is in flight on the first connection');
  const fresh = await openClient();
  await fresh.hello();
  ok(await until(() => old.frames.some((f) => f.op === 0x8 && f.payload.readUInt16BE(0) === 4409)), 'reconnect: the older connection is closed with 4409, held by another instance (#3297)');
  const r = await done();
  ok(r.isError && /reconnected/.test(r.value?.error ?? ''), `reconnect: the in-flight run fails with the reason, not a timeout (${String(r.value?.error ?? '').slice(0, 60)})`);
  ok((await call('figma_status')).value?.connected === true, 'reconnect: the newer connection is now the plugin');
  fresh.sock.destroy();
  ok(await untilAsync(async () => (await call('figma_status')).value?.connected === false),
    'drop: a plugin that goes away without a close frame is not left "connected"');
}

section('resend/hand — a result re-sent after a reconnect is delivered once (#2497)');
{
  const a = await openClient();
  await a.hello();
  ok(await untilAsync(async () => (await call('figma_status')).value?.connected === true), 'resend/hand: the plugin is connected');
  const done = callLater('figma_run', { cmd: 'update-components', timeoutMs: 15000 });
  ok(await until(() => a.texts().some((m) => m.type === 'command')), 'resend/hand: a command is in flight');
  const cmd = a.texts().find((m) => m.type === 'command').command;
  a.sock.destroy(); // dropped without a close frame, as a stalled iframe's socket is
  ok(await untilAsync(async () => {
    const s = (await call('figma_status')).value;
    return s?.connected === false && s?.awaitingReconnect?.includes(cmd.id);
  }), 'resend/hand: after the drop the command is awaiting the reconnect, not failed');
  const b = await openClient();
  await b.hello({ held: [cmd.id] });
  const result: AgentResult = {
    v: 1, id: cmd.id, cmd: 'update-components', ok: true, startedAt: new Date().toISOString(), finishedAt: new Date().toISOString(),
    engineVersion: ENGINE_VERSION, transport: 'bridge', fileName: 'Test file', result: { verdict: { headline: '✓ updated in place' }, data: {}, logs: [] },
  };
  b.sendJson({ type: 'result', result });
  b.sendJson({ type: 'result', result }); // the relay re-sends every kept result on each connect
  const r = await done();
  ok(!r.isError && JSON.stringify(r.value) === JSON.stringify(result), 'resend/hand: the re-sent result is the call\'s answer');
  await sleep(100);
  ok(replyCount.get(done.rpcId) === 1, `resend/hand: the call is answered exactly once (${replyCount.get(done.rpcId)})`);
  ok(b.texts().filter((m) => m.type === 'command').length === 0, 'resend/hand: the command is not sent again to the new connection');
  const logs = (await call('figma_logs', { since: 0, limit: 5000 })).value?.entries ?? [];
  ok(logs.some((e: { id: string; line: string }) => e.id === cmd.id && /repeated result/.test(e.line)), 'resend/hand: the second copy is logged as a repeat and ignored');
  b.sock.destroy();
  ok(await untilAsync(async () => (await call('figma_status')).value?.connected === false), 'resend/hand: closed');
}

/* ── the plugin itself: real relay + real main.ts ───────────────────────────────────────────────────── */
section('e2e — MCP → bridge → relay → main.ts → ACTIONS → back');
{
  const posted: any[] = [];
  let relay: ReturnType<typeof createBridgeRelay> | null = null;
  const empty = async () => [];
  /** Every write to the file's plugin data and shared plugin data, by any node (#3204: the token must never be one). */
  const fileWrites: string[] = [];
  const root = { name: 'bridge test file', type: 'DOCUMENT', children: [] as unknown[], getSharedPluginData: () => '', getPluginData: () => '',
    setSharedPluginData: (ns: string, k: string, v: string) => { fileWrites.push(`${ns}/${k}=${v}`); },
    setPluginData: (k: string, v: string) => { fileWrites.push(`${k}=${v}`); } };
  /** `figma.clientStorage`: per person, per machine. The token's one home (#3204). */
  const kept = new Map<string, unknown>();
  const host: Record<string, unknown> = {
    showUI: () => undefined,
    ui: { postMessage: (m: any) => { posted.push(m); relay?.fromMain(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
    clientStorage: { getAsync: async (k: string) => kept.get(k), setAsync: async (k: string, v: unknown) => { kept.set(k, v); }, deleteAsync: async (k: string) => { kept.delete(k); } },
    on: () => undefined,
    root,
    currentPage: { name: 'Page 1', children: [] },
    variables: { getLocalVariableCollectionsAsync: empty, getLocalVariablesAsync: empty },
    getLocalTextStylesAsync: empty, getLocalEffectStylesAsync: empty, getLocalPaintStylesAsync: empty, getLocalGridStylesAsync: empty,
    listAvailableFontsAsync: empty,
  };
  const g = globalThis as Record<string, unknown>;
  g.figma = host; g.__html__ = ''; g.PRISM3_BUILD = '2026-09-25T00:00:00Z tree-test0000';
  g.PRISM3_DEV = true;   // the dev build's define (#2530): the bridge is a dev build's transport
  const main = await import('./src/main');
  const toMain = (m: unknown) => (host.ui as { onmessage: (m: unknown) => void }).onmessage(m);
  // The socket the relay holds now, and a switch that refuses new ones: `resend/e2e` drops the first and keeps
  // the relay off the bridge until the main thread has answered.
  let sock: WebSocket | null = null;
  let refuse = false;
  const pairings: string[] = [];
  // Node's WebSocket sends no `Origin`, which the server refuses (#3147); Figma's iframe sends `null`, so this does too.
  relay = createBridgeRelay({
    open: (url) => { if (refuse) throw new Error('refused by the test'); sock = new (WebSocket as unknown as new (u: string, o: unknown) => WebSocket)(url, { headers: { origin: IFRAME_ORIGIN } }); return sock as unknown as WsLike; },
    post: (m) => toMain(m),
    schedule: (fn, ms) => setTimeout(fn, ms),
    cancel: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
    url: `ws://localhost:${PORT}`,
    retryMs: 100,
    onPairing: (p) => { pairings.push(p); },
  });
  const calls: string[] = [];
  const actions = main.ACTIONS as unknown as Record<string, (...a: unknown[]) => Promise<void>>;
  for (const name of Object.keys(actions)) {
    const orig = actions[name];
    actions[name] = (...a: unknown[]) => { calls.push(name); return orig(...a); };
  }

  toMain({ type: 'ui-ready' });
  await sleep(50);
  ok(relay.connected() === false, 'the relay does not connect while the link is off');
  toMain({ type: 'agent-link', on: true });
  // #3204: no token is kept yet, so the relay asks for the code and does not connect. A wrong code first, then the one
  // the server printed. The token it keeps must be the one this test derived from the secret it wrote.
  ok(await until(() => relay!.pairing() === 'needed') && !relay.connected() && posted.some((m) => m.type === 'agent-bridge-token' && m.token === null),
    `pair/relay: with no token kept, the relay asks for the code and stays unconnected (${pairings.join(' → ')})`);
  await sleep(300);
  ok(relay.pairing() === 'needed' && !relay.connected(), 'pair/relay: and it does not retry while it waits for the code');
  // The arms above settled the last code (a welcome leaves none live, Q3204.5 A). The relay is unconnected, so
  // figma_status asks for a new one, as the owner's agent would.
  CODE = (await call('figma_status')).value?.pairingCode ?? '';
  relay.pair(CODE === 'ZZZZ-ZZZZ' ? 'YYYY-YYYY' : 'zzzz zzzz');
  ok(await until(() => relay!.pairing() === 'wrong-code') && !relay.connected(), `pair/relay: a wrong code comes back as wrong-code (${pairings.join(' → ')})`);
  relay.pair(CODE.toLowerCase());
  ok(await until(() => relay!.connected()), `pair/relay: the printed code, typed in lower case, pairs and connects (${pairings.join(' → ')})`);
  await sleep(50);
  ok(kept.get('prism3:bridge-token') === TOKEN, 'pair/relay: the main thread keeps the token in clientStorage, and it is the token the secret gives');
  ok(!fileWrites.some((w) => w.includes(TOKEN)) && !JSON.stringify(posted.filter((m) => m.type !== 'agent-bridge-token')).includes(TOKEN),
    `pair/not-in-file: the token is never written to the file’s plugin data or shared plugin data (${fileWrites.length} writes checked)`);
  ok((await call('figma_status')).value?.pairingCode === null, 'pair/relay: the code is spent once used');
  {
    const again = await openClient();
    again.sendJson({ type: 'pair', proof: provePair(CODE, await again.nonce()) });
    ok(await until(() => again.closeCode() === 4403) && relay.connected(), `pair/relay: a spent code pairs no one else, and the plugin stays connected (close ${again.closeCode()})`);
    again.sock.destroy();
  }
  {
    // A token this server does not know (its secret was rotated): refused, forgotten, and the code asked for again.
    const told: unknown[] = [];
    const states: string[] = [];
    const stale = createBridgeRelay({
      open: (url) => new (WebSocket as unknown as new (u: string, o: unknown) => WebSocket)(url, { headers: { origin: IFRAME_ORIGIN } }) as unknown as WsLike,
      post: (m) => told.push(m), schedule: (fn, ms) => setTimeout(fn, ms), cancel: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
      url: `ws://localhost:${PORT}`, retryMs: 100, onPairing: (p) => states.push(p),
    });
    stale.fromMain({ type: 'agent-bridge-token', token: 'f'.repeat(64) });
    stale.fromMain({ type: 'agent-link-state', state: state() });
    ok(await until(() => stale.pairing() === 'refused') && told.some((m) => (m as { type: string }).type === 'agent-bridge-unpaired') && !stale.connected(),
      `pair/refused: a token the bridge does not know is refused, dropped and the code asked for (${states.join(' → ')})`);
    ok(relay.connected(), 'pair/refused: and the paired plugin stays connected');
    stale.fromMain({ type: 'agent-link-state', state: state(false) });
  }
  ok(relay.connected(), 'switching the link on connects the relay to the bridge');
  const lastState = () => posted.filter((m) => m.type === 'agent-link-state').pop()?.state as AgentLinkState;
  ok(await until(() => lastState()?.transports.bridge === true), 'and the link state reports the bridge transport');
  const st = await call('figma_status');
  ok(st.value?.connected === true && st.value?.plugin?.on === true, 'figma_status sees the plugin and its state');
  at = { file: st.value?.talkingTo?.file, window: st.value?.talkingTo?.window };

  // The UI's own boot read-back verdict, for parity.
  const uiSeed = posted.filter((m) => m.type === 'seed-info').pop();
  calls.length = 0;
  const r = await call('figma_run', { cmd: 'readback', timeoutMs: 8000 });
  const res = r.value as AgentResult;
  ok(!r.isError && calls.includes('seedFromFile'), 'e2e/routes: figma_run readback reached ACTIONS.seedFromFile — the UI\'s handler');
  ok(res.transport === 'bridge' && res.v === 1 && res.engineVersion === ENGINE_VERSION && JSON.stringify(res.result?.verdict) === JSON.stringify(uiSeed),
    'e2e/parity: the result is a bridge envelope carrying exactly the seed-info the panel got');
  ok(lastState()?.lastCommand?.cmd === 'readback', 'the panel shows it as the last command');

  calls.length = 0;
  const bc = await call('figma_run', { cmd: 'build-components', args: { def: 'no-such-def' }, timeoutMs: 8000 });
  ok(calls.includes('buildComponents') && (bc.value as AgentResult).ok === false && ((bc.value as AgentResult).result?.verdict as { headline?: string })?.headline === '✗ unknown def',
    'e2e/routes: build-components reached ACTIONS.buildComponents and returned its verdict');
  const unk = await call('figma_run', { cmd: 'paint-it-blue', timeoutMs: 8000 });
  ok((unk.value as AgentResult).error?.code === 'unknown-command', 'e2e: an unknown command comes back as a failed result, not silence');
  // #6012: a key figma_run doesn't take is refused here, before anything is sent. It was dropped, so a `def` beside `args`
  // built Button. EXPECTED: the words typed here, and no result envelope. MUTATION: `prepareRun` not calling
  // `runCallRefusal` → `e2e/stray-key` fails by name.
  for (const [what, call6012, says] of [
    ['def beside args', { cmd: 'build-components', def: 'dialog' }, /^build-components did not run: def was sent beside args\. Put it inside, as args: \{ def: … \}\.$/],
    ['a wrong name beside args', { cmd: 'build-components', component: 'dialog' }, /component was sent beside args\. Put it inside, as args: \{ def: … \}/],
    ['its own key mistyped', { cmd: 'status', timeout: 5 }, /^figma_run takes no timeout, so nothing ran\. Did you mean timeoutMs\?/],
    ['a key nothing takes', { cmd: 'status', color: 'red' }, /^figma_run takes no color, so nothing ran\. It takes cmd, args, file, window, timeoutMs, saveTo, overwrite, codeFile; a command's own arguments go inside args\.$/],
    ['timeoutMs as text', { cmd: 'status', timeoutMs: '5' }, /^figma_run takes timeoutMs: a number/],
  ] as Array<[string, Record<string, unknown>, RegExp]>) {
    const x = await call('figma_run', call6012);
    ok(x.isError && says.test(String(x.value?.error)) && x.value?.cmd === undefined, `#6012 e2e/stray-key (${what}): refused by name, and nothing is sent (${JSON.stringify(x.value).slice(0, 220)})`);
  }

  // #4656 review, should-fix 3: A LONG APPLY THEME OVER THE AGENT LINK IS NOT CUT OFF. The bridge times out a run it hears
  // nothing from for the call's timeoutMs plus its grace (here 300 + GRACE_MS), so an agent's Apply Theme reports its
  // stages, and inside a long stage says its reading again, over the link. The file is a file shim grafted onto this
  // host, as `test-run-progress.ts` grafts one; each host call costs WORK_MS of real work (the shim's own call count is
  // the hook), so the apply runs for several seconds and its color stage alone, about 6,300 calls, for longer than the
  // bound. Expected, as literals here: the apply completes, ok, after longer than 300 + GRACE_MS, and the bridge heard
  // its readings as phase `apply-theme`.
  {
    const WORK_MS = 0.6;
    const BRAND = (EXAMPLE_BRANDS_JSON as Record<string, BrandInput>)[Object.keys(EXAMPLE_BRANDS_JSON)[0]];
    const f = new FileShim();
    f.faces = [...new Map(themePlans(BRAND).textPlan.map((r) => [`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle }])).values()];
    let n = 0;
    Object.defineProperty(f, 'calls', { configurable: true, get: () => n, set: (v: number) => { n = v; const end = performance.now() + WORK_MS; while (performance.now() < end) { /* the host's work */ } } });
    const API = ['getLocalEffectStylesAsync', 'getLocalPaintStylesAsync', 'getLocalGridStylesAsync', 'getLocalTextStylesAsync', 'createEffectStyle',
      'createPaintStyle', 'createGridStyle', 'createTextStyle', 'loadFontAsync', 'listAvailableFontsAsync'];
    const keptHost = new Map(['variables', 'saveVersionHistoryAsync', ...API].map((k) => [k, Object.getOwnPropertyDescriptor(host, k)] as const));
    host.variables = f;
    for (const k of API) host[k] = (f as unknown as Record<string, unknown>)[k];
    host.saveVersionHistoryAsync = async () => undefined;
    const t0 = Date.now();
    const started = await call('figma_run', { cmd: 'apply-theme', args: { input: BRAND }, timeoutMs: 300 });
    const id: string = started.value?.runId ?? '';
    ok(started.isError && /^b/.test(id) && /within 300 ms/.test(started.value?.error ?? ''), `theme/long-sent: the call times out at 300 ms, and the Apply Theme goes on in the plugin (${id})`);
    ok(await untilAsync(async () => (await call('figma_result', { id })).value?.status !== 'working', 120000), 'theme/long-ends: the Apply Theme ends');
    const took = Date.now() - t0;
    const end = await call('figma_result', { id });
    const res = end.value as AgentResult;
    const heard = (res?.progress ?? []).filter((x) => (x.phase as string) === 'apply-theme');
    ok(!end.isError && res?.ok === true && res?.cmd === 'apply-theme' && took > 300 + GRACE_MS + 1000 && heard.length >= 8 && f.vars.length > 0,
      `theme/not-cut-off: an Apply Theme that runs ${took} ms (its bound ${300 + GRACE_MS} ms) completes, ok, its readings heard as phase apply-theme (${heard.length}; ${end.isError ? String((end.value as { error?: string })?.error).slice(0, 120) : `${f.vars.length} variables written`})`);
    for (const [k, d] of keptHost) { if (d) Object.defineProperty(host, k, d); else delete host[k]; }
  }

  // #2530: the dev build's run-code, through the real server (unchanged: its figma_run takes any cmd) and the real relay
  // into the real main.ts. EXPECTED is written here: the value, the log line and the bridge envelope.
  const rc = await call('figma_run', { cmd: 'run-code', args: { code: 'console.log("from the plugin");\nreturn { file: figma.root.name, n: 21 * 2 };' }, timeoutMs: 8000 });
  const rcr = rc.value as AgentResult;
  ok(!rc.isError && rcr.ok === true && rcr.transport === 'bridge' && rcr.cmd === 'run-code'
    && JSON.stringify(rcr.result?.data.value) === JSON.stringify({ file: (host.root as { name: string }).name, n: 42 })
    && JSON.stringify(rcr.result?.logs) === JSON.stringify(['from the plugin']),
    `e2e/run-code: figma_run run-code runs in main.ts and returns its value and log line in a bridge envelope (${JSON.stringify(rcr.result ?? rcr.error)})`);
  const rce = await call('figma_run', { cmd: 'run-code', args: { code: 'return missingName;' }, timeoutMs: 8000 });
  ok((rce.value as AgentResult).ok === false && (rce.value as AgentResult).error?.code === 'handler-threw' && /missingName/.test((rce.value as AgentResult).error?.message ?? ''),
    `e2e/run-code: a throw comes back over the bridge as handler-threw with its message (${JSON.stringify((rce.value as AgentResult).error)})`);

  // #5167: the bridge carries a `run-code` body whole. The payload holds `\\u00e9`-style escapes as the literal text
  // backslash, u, 0, 0, e, 9 (a JS string literal that spells them with an escaped backslash), and runs to 58 KB, past the
  // 40 KB at which a paste was cut off. The plugin's code reads the string back and returns its length and an FNV-1a hash;
  // the expectation is worked out here from the text typed, not from what arrived. (The rewrite of `\\u` escapes and the
  // cut-off happened above the bridge, in the caller's tool-call layer; this holds that the bridge adds neither.)
  {
    const text = Array.from({ length: 1450 }, (_, i) => `\\u00e9\\u2713 \\ud83d\\ude00 line ${i} \\\\n \\\\\\\\ end`).join('\n');
    const body = text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/'/g, "\\'");
    const fnv = (t: string): number => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
    const code = `const s = '${body}'; let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return { n: s.length, h: h >>> 0 };`;
    const big = await call('figma_run', { cmd: 'run-code', args: { code }, timeoutMs: 20000 });
    const bigr = big.value as AgentResult;
    ok(code.length > 58000 && /\\u00e9/.test(text),
      `transport/premise (#5167): the payload is over 58000 characters (${code.length}) and holds literal backslash-u text`);
    ok(!big.isError && bigr.ok === true && JSON.stringify(bigr.result?.data.value) === JSON.stringify({ n: text.length, h: fnv(text) }),
      `transport/byte-identical (#5167): a 58 KB run-code body with literal \\u escapes arrives whole and unchanged: its length and hash match what was sent (${JSON.stringify(bigr.result?.data.value ?? bigr.error)}; want ${JSON.stringify({ n: text.length, h: fnv(text) })})`);
  }
  // #4690 item 2: figma_status lists what the connected build answers. A dev build's run-code ran through figma_run and was
  // missing from that list. EXPECTED is the hand-typed list per build; ACTUAL twice: figma_status's `commands`, and the
  // names the build accepts. Each name goes out with args that are not an object: a command the build accepts answers
  // bad-args and one it lacks unknown-command, so nothing runs. `PRISM3_DEV` is read at call time, as in test-agent-link.ts.
  {
    const probe = [...DEV_BUILD_COMMANDS, 'paint-it-blue'];
    for (const [build, dev, want] of [['dev', true, DEV_BUILD_COMMANDS], ['release', false, RELEASE_COMMANDS]] as const) {
      g.PRISM3_DEV = dev;
      await call('figma_run', { cmd: 'status', timeoutMs: 8000 });   // the link publishes its state after each command
      let listed: unknown = null;
      for (let n = 0; n < 50; n++) { listed = (await call('figma_status')).value?.commands; if (JSON.stringify(listed) === JSON.stringify(want)) break; await sleep(20); }
      const accepted: string[] = [];
      for (const c of probe) {
        const e = ((await call('figma_run', { cmd: c, args: 'not-an-object', timeoutMs: 8000 })).value as AgentResult).error?.code;
        if (e === 'bad-args') accepted.push(c); else if (e !== 'unknown-command') accepted.push(`${c} (${e ?? 'ran'})`);
      }
      ok(JSON.stringify(listed) === JSON.stringify(want),
        `#4690 status/commands-${build}: with a ${build} build connected, figma_status lists ${want.length} commands${dev ? ', run-code and scan-facts last' : ', scan-facts last and no run-code'} (${JSON.stringify(listed)})`);
      ok(JSON.stringify(accepted) === JSON.stringify(want),
        `#4690 status/accepted-${build}: and those are exactly the commands the ${build} build accepts (${JSON.stringify(accepted)})`);
    }
    g.PRISM3_DEV = true;
    await call('figma_run', { cmd: 'status', timeoutMs: 8000 });
    // #4690 review should-fix 2: the dev build disconnects. `detach` keeps the last published state, so only the
    // `plugin ? … : null` guard in `status()` keeps run-code out of the list now. EXPECTED: the hand-typed stable list,
    // as with no plugin ever connected; the dev build's list is checked first, so the drop is what moves it.
    let before: unknown = null;
    for (let n = 0; n < 50; n++) { before = (await call('figma_status')).value?.commands; if (JSON.stringify(before) === JSON.stringify(DEV_BUILD_COMMANDS)) break; await sleep(20); }
    refuse = true;
    sock!.close();
    let gone: any = null;
    for (let n = 0; n < 100; n++) { gone = (await call('figma_status')).value; if (gone?.connected === false) break; await sleep(20); }
    ok(JSON.stringify(before) === JSON.stringify(DEV_BUILD_COMMANDS) && gone?.connected === false
      && JSON.stringify(gone?.commands) === JSON.stringify(RELEASE_COMMANDS),
      `#4690 status/commands-after-disconnect: once a dev build disconnects, figma_status lists the commands every build answers (${JSON.stringify(before)} → connected ${gone?.connected}, ${JSON.stringify(gone?.commands)})`);
    refuse = false;
    ok(await until(() => relay!.connected()), 'status/commands-after-disconnect: the relay reconnects');
  }

  // #2853: the dev build's scan-facts, through the real server (its figma_run takes any cmd) and the real relay into the
  // real main.ts, over this suite's own file. EXPECTED: the one-pass scan of the same host, and the bridge's own text
  // (the `content` an MCP client reads) under 25,000 characters per call at the default slice.
  {
    const texts: number[] = [];
    const sf = async (args: Record<string, unknown>) => {
      const r = await rpc('tools/call', { name: 'figma_run', arguments: { cmd: 'scan-facts', args, timeoutMs: 8000 } });
      texts.push((r.result?.content?.[0]?.text ?? '').length);
      return r.result?.structuredContent as AgentResult;
    };
    const st = await sf({ op: 'start', scope: 'file' });
    const run = st.result?.data.run as string;
    let next = st.result?.data.next as string;
    for (let n = 0; next === 'batch' && n < 200; n++) next = (await sf({ op: 'batch', run })).result?.data.next as string;
    const slices: AgentResult[] = [];
    const s0 = await sf({ op: 'slice', run, k: 0 });
    slices.push(s0);
    for (let k = 1; k < ((s0.result?.data.slices as number) ?? 0); k++) slices.push(await sf({ op: 'slice', run, k }));
    let joined = '';
    try { joined = joinBridge(slices); } catch (e) { joined = `refused: ${(e as Error).message}`; }
    const want = JSON.stringify(await scanOpenFile(host as unknown as FactsHost, { from: 'whole-file' }));
    ok(st.ok === true && st.transport === 'bridge' && joined === want,
      `e2e/scan-facts: start, batch and slice over figma_run join to the one-pass scan of the same file (${slices.length} slice(s), ${texts.length} calls; ${joined.slice(0, 80)})`);
    ok(Math.max(...texts) < 25000, `e2e/scan-facts: every call’s MCP text is under 25,000 characters (largest ${Math.max(...texts)})`);
    const cl = await sf({ op: 'clear', run });
    ok(cl.result?.data.cleared === true, 'e2e/scan-facts: clear drops the run');
  }

  // #5167 (the owner's A): run-code's body from codeFile, through the real server, relay and main.ts. The script holds
  // over 86 KB of literal backslash-u text in a `String.raw` template and returns that text's length and FNV-1a hash; the
  // expectation is worked out here from the text this test wrote, not from what arrived.
  {
    const TEXT = Array.from({ length: 1800 }, (_, i) => `\\u00e9\\u2713 é 😀 \\ud83d\\ude00 line ${i} \\n end`).join('\n');
    const fnv = (t: string): number => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
    const script = `const s = String.raw\`${TEXT}\`;\nlet h = 0x811c9dc5;\nfor (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }\nreturn { n: s.length, h: h >>> 0 };`;
    mkdirSync(join(SAVE_ROOT_REAL, 'e2e'), { recursive: true });
    writeFileSync(join(SAVE_ROOT_REAL, 'e2e', 'script.js'), script, 'utf8');
    const want = { n: TEXT.length, h: fnv(TEXT) };
    const r = await call('figma_run', { cmd: 'run-code', codeFile: 'e2e/script.js', timeoutMs: 20000 });
    const env = r.value as AgentResult;
    ok(Buffer.byteLength(script, 'utf8') > 86 * 1024 && !r.isError && env.ok === true && env.cmd === 'run-code' && JSON.stringify(env.result?.data.value) === JSON.stringify(want),
      `e2e/codefile (#5167): a ${Buffer.byteLength(script, 'utf8')}-byte run-code script read from codeFile runs in main.ts with its literal \\u text whole: length and hash match what was written (${JSON.stringify(env.result?.data.value ?? env.error ?? (r.value as { error?: string })?.error)}; want ${JSON.stringify(want)})`);
  }

  // #2497: a command that outlives its socket. run-code (the dev build's) waits 800 ms in the main thread;
  // the socket drops at once and stays down until the result is posted, so the result can only reach the
  // MCP client if the relay keeps it and re-sends it on reconnect. A counter in the code proves one run.
  {
    const g2 = globalThis as Record<string, unknown>;
    g2.__resendRuns = 0;
    const done = callLater('figma_run', { cmd: 'run-code', args: { code: 'globalThis.__resendRuns++; await new Promise((r) => setTimeout(r, 800)); return "survived";' }, timeoutMs: 10000 });
    ok(await until(() => g2.__resendRuns === 1), 'resend/e2e: the command is running in main.ts');
    refuse = true;
    sock!.close();
    ok(await until(() => relay!.connected() === false), 'resend/e2e: the socket drops mid-command');
    ok(await until(() => posted.some((m) => m.type === 'agent-result' && m.result.cmd === 'run-code' && m.result.result?.data?.value === 'survived'), 5000),
      'resend/e2e: the main thread finishes while the relay is disconnected');
    refuse = false;
    ok(await until(() => relay!.connected()), 'resend/e2e: the relay reconnects');
    const r = await done();
    const env = r.value as AgentResult;
    ok(!r.isError && env.ok === true && env.cmd === 'run-code' && env.result?.data.value === 'survived',
      `resend/e2e: the result arrives after the reconnect (${JSON.stringify(r.value).slice(0, 120)})`);
    await sleep(200);
    ok(replyCount.get(done.rpcId) === 1, `resend/e2e: the call is answered exactly once (${replyCount.get(done.rpcId)})`);
    ok(g2.__resendRuns === 1, `resend/e2e: the command ran once (${g2.__resendRuns})`);
  }

  // #2497, the case real use hits: the relay retries in seconds and a command runs for minutes, so the relay is
  // back BEFORE the result exists. At that hello the id is still running (in the relay's `mine`, not `kept`),
  // and the server must adopt it from there. run-code waits 1500 ms; the socket drops with no refuse.
  {
    const g2 = globalThis as Record<string, unknown>;
    g2.__midRuns = 0;
    const isResult = (m: any) => m.type === 'agent-result' && m.result.cmd === 'run-code' && m.result.result?.data?.value === 'mid-run';
    const done = callLater('figma_run', { cmd: 'run-code', args: { code: 'globalThis.__midRuns++; await new Promise((r) => setTimeout(r, 1500)); return "mid-run";' }, timeoutMs: 10000 });
    ok(await until(() => g2.__midRuns === 1), 'resend/running: the command is running in main.ts');
    sock!.close();
    ok(await until(() => relay!.connected() === false), 'resend/running: the socket drops mid-command');
    ok(await until(() => relay!.connected()), 'resend/running: the relay reconnects');
    ok(!posted.some(isResult), 'resend/running: the reconnect came before the result (the command was still running at the hello)');
    const r = await done();
    const env = r.value as AgentResult;
    ok(!r.isError && env.ok === true && env.cmd === 'run-code' && env.result?.data.value === 'mid-run',
      `resend/running: the result arrives after a reconnect mid-run (${JSON.stringify(r.value).slice(0, 120)})`);
    await sleep(200);
    ok(replyCount.get(done.rpcId) === 1, `resend/running: the call is answered exactly once (${replyCount.get(done.rpcId)})`);
    ok(g2.__midRuns === 1, `resend/running: the command ran once (${g2.__midRuns})`);
  }

  // #3147 Phase 2a, #3309: the read-only commands over the bridge, against the same fixture and the same literal
  // expectations as the mailbox suite. Every write a command made would be in the shim's log or in `fileWrites`.
  {
    const fx = readFixture();
    const h = host as Record<string, any>;
    const savedChildren = root.children;
    root.children = fx.pages;
    h.getNodeByIdAsync = (id: string) => fx.getNodeByIdAsync(id);
    h.getStyleByIdAsync = (id: string) => fx.getStyleByIdAsync(id);
    h.variables.getVariableByIdAsync = (id: string) => fx.getVariableByIdAsync(id);
    // #3309: the panel's two run summaries, posted as the panel posts them; `activity` reads the runs after the probe's.
    const probe = ((await call('figma_run', { cmd: 'activity', args: { limit: 1 }, timeoutMs: 8000 })).value as AgentResult).result?.data as { total: number; latest: number };
    for (const n of ACTIVITY_NOTES) toMain(n);
    const ARMS: Array<[string, unknown, unknown]> = [
      ['inspect', ARGS.inspect, EXPECTED.inspect],
      ['component-keys', ARGS.keys, EXPECTED.keys],
      ['audit-frames', ARGS.audit, EXPECTED.audit],
      ['snapshot', ARGS.snapshot, EXPECTED.snapshot],
      ['activity', { since: probe.latest }, activityExpected(probe.latest, Math.min(probe.total + 2, ACTIVITY_KEEP), g.PRISM3_BUILD as string)],
    ['context', {}, contextExpected('bridge test file', ENGINE_VERSION)],
    ['size-usage', ARGS.sizes, EXPECTED.sizes],
    ];
    ok(ARMS.map((a) => a[0]).join() === READ_COMMANDS.join(), `reads: every read command has a bridge arm (${READ_COMMANDS.join(', ')})`);
    for (const [cmd, args, want] of ARMS) {
      const w0 = fx.writes.length;
      // The link record (`prism3agent/link`) is the agent link's own, rewritten after every command whatever it is; any
      // OTHER plugin-data write is the command's.
      const commandWrites = () => fileWrites.filter((w) => !w.startsWith('prism3agent/link='));
      const f0 = commandWrites().length;
      calls.length = 0;
      const rr = await call('figma_run', { cmd, args, timeoutMs: 8000 });
      const env = rr.value as AgentResult;
      ok(!rr.isError && env.ok === true && !env.error && env.cmd === cmd && env.transport === 'bridge' && env.v === 1 && env.engineVersion === ENGINE_VERSION && env.result?.verdict === null,
        `bridge/${cmd}: figma_run ${cmd} answers ok in a bridge envelope, with no verdict — ${JSON.stringify(env.error ?? null)}`);
      ok(canon(atRead(env.result?.data)) === canon(want), `envelope/${cmd}: result.data over the bridge is exactly the literal expectation — got ${canon(env.result?.data).slice(0, 300)}`);
      ok(fx.writes.length === w0 && commandWrites().length === f0 && calls.length === 0,
        `no-write/${cmd}: over the bridge the shim logged no write (${fx.writes.slice(w0).join(', ') || 'none'}), no plugin data but the link record was written (${commandWrites().slice(f0).join(', ') || 'none'}), and no ACTIONS handler ran`);
    }
    // #3300 B: what `context` points an agent at must exist, read from sources `agent-reads.ts` does not import.
    {
      const cx = ((await call('figma_run', { cmd: 'context', args: {}, timeoutMs: 8000 })).value as AgentResult).result?.data as
        { commands: { read: string[]; write: string[] }; engineMcp: { server: string; tools: string[] }; readFirst: string[] };
      // #3300 B (review follow-up): each URI `context` sends an agent to read first is one the bridge serves (`RESOURCES`,
      // from `server.ts`, which `agent-reads.ts` does not import), so a renamed or dropped resource fails here by name.
      const served = new Set<string>(RESOURCES.map((r) => r.uri));
      ok(Array.isArray(cx.readFirst) && cx.readFirst.length > 0 && cx.readFirst.every((u) => served.has(u)),
        `context/read-first: every URI context names is a resource the bridge serves (${(cx.readFirst ?? []).map((u) => `${u}${served.has(u) ? '' : ' (not served)'}`).join(', ')})`);
      // `commands.json`'s `writes` is authored per command in `emit-agent-reference.ts` (WRITES): "Nothing." opens each
      // command that writes nothing. `context`'s read list is exactly those, and its write list every other one.
      const ref = JSON.parse(readFileSync(resolve(HERE, '../../docs/public/reference/commands.json'), 'utf8')) as
        { agentLink: { commands: Array<{ name: string; writes: string }> }; mcp: Array<{ tools: Array<{ name: string }> }> };
      const nothing = ref.agentLink.commands.filter((c) => c.writes.startsWith('Nothing.')).map((c) => c.name).sort();
      const others = ref.agentLink.commands.filter((c) => !c.writes.startsWith('Nothing.')).map((c) => c.name).sort();
      ok(canon([...cx.commands.read].sort()) === canon(nothing) && canon([...cx.commands.write].sort()) === canon(others),
        `context/commands: the read list is every command commands.json says writes nothing, and the write list every other (read ${cx.commands.read.join(', ')})`);
      const engineTools = ref.mcp.flatMap((m) => m.tools.map((t) => t.name));
      ok(cx.engineMcp.server === ENGINE_SERVER.name && cx.engineMcp.tools.length > 0 && cx.engineMcp.tools.every((t) => engineTools.includes(t)),
        `context/engine-mcp: names the engine server by its serverInfo name (${ENGINE_SERVER.name}) and only tools it serves (${cx.engineMcp.tools.join(', ')})`);
    }
    root.children = savedChildren;
  }

  // #4539 (the owner's option A, 2026-12-07): ANOTHER WINDOW HOLDS THE FILE'S MAILBOX. The file's `link` record now names
  // another plugin session, as a second window with the link on in this file would write it. This window steps down at
  // its next poll: it claims no mailbox command and writes nothing to the mailbox, while its own desktop bridge keeps
  // running commands. EXPECTED is typed here: the words, the transports, and the keys written.
  {
    const other = JSON.stringify({ v: 1, on: true, since: '2026-12-07T12:00:00.000Z', session: 'win-other', beat: '2026-12-07T12:00:00.000Z', transports: { mailbox: true, bridge: false } });
    const quiet = root.getSharedPluginData;
    (root as { getSharedPluginData: (ns: string, k: string) => string }).getSharedPluginData = (ns, k) => (ns === 'prism3agent' && k === 'link' ? other : '');
    ok(await until(() => lastState()?.standby === true, 4000),
      `standby/steps-down (#4539): with another window’s record in the file, this window stands by at its next poll (standby ${lastState()?.standby})`);
    const s = lastState();
    ok(s.on === true && s.transports.mailbox === false && s.transports.bridge === true && agentLinkWord(s)?.text === 'Listening · bridge'
      && agentLinkStatusText(s, Date.now()).startsWith('Listening for agent commands (through the desktop bridge). Another Prism3 window has the agent link on in this file and takes the commands sent through it. This one takes over if that one stops.'),
      `standby/words (#4539): the panel says the bridge listens and another window holds the mailbox (${agentLinkWord(s)?.text}: ${agentLinkStatusText(s, Date.now()).slice(0, 120)})`);
    const w0 = fileWrites.length;
    calls.length = 0;
    const sr = await call('figma_run', { cmd: 'readback', timeoutMs: 8000 });
    await sleep(1500);   // a poll or more, on standby
    const mailboxWrites = fileWrites.slice(w0).filter((w) => w.startsWith('prism3agent/'));
    ok(!sr.isError && (sr.value as AgentResult).ok !== undefined && calls.includes('seedFromFile') && lastState()?.lastCommand?.cmd === 'readback',
      'standby/bridge-runs (#4539): a standby window still runs a bridge command through the UI\'s handler, and the panel shows it');
    ok(mailboxWrites.length === 0, `standby/no-mailbox-write (#4539): on standby the window writes nothing to the mailbox, not even after a bridge command (${mailboxWrites.map((w) => w.split('=')[0]).join(', ') || 'nothing'})`);
    ok((await call('figma_status')).value?.plugin?.standby === true, 'standby/status (#4539): figma_status reports the plugin on standby');
    (root as { getSharedPluginData: typeof quiet }).getSharedPluginData = quiet;
    ok(await until(() => lastState()?.standby === false && lastState()?.transports.mailbox === true, 4000)
      && fileWrites.slice(w0).some((w) => w.startsWith('prism3agent/link=') && w.includes('"session"')),
      `standby/takes-over (#4539): once the record is gone, this window takes the mailbox at its next poll and writes its own record (standby ${lastState()?.standby})`);
  }

  toMain({ type: 'agent-link', on: false });
  ok(await until(() => relay!.connected() === false), 'e2e/switch-off: switching the link off closes the socket');
  await sleep(50);
  ok((await call('figma_status')).value?.connected === false, 'e2e/switch-off: figma_status says not connected');
  posted.length = 0;
  toMain({ type: 'agent-command', command: { v: 1, id: 'late-1', cmd: 'readback', args: {}, issuedAt: new Date().toISOString() } });
  const late = posted.find((m) => m.type === 'agent-result')?.result as AgentResult | undefined;
  ok(late?.error?.code === 'link-off' && late.id === 'late-1', 'e2e/link-off: a command reaching the plugin after switch-off is refused with link-off');
}

/* ── #3297: the transport word changes only on a settled change, never on each retry ──────────────────────────────────
 * The owner's report: Prism3 open in two files on one machine, both paired, the status flipping "Listening · bridge" ⇄
 * "Listening · mailbox" every ~2 s. The server lets a newer PAIRED connection replace the older (a reconnect must win over
 * a dead socket, #2497), so two instances evicted each other on every retry. Every `agent-bridge` post below is one
 * repaint of the transport word (`agent-link.ts` publishes a state only when the flag changes), so the arms count posts.
 * EXPECTED is written here, from the report: the displaced instance repaints once and then holds still. */
section('held — two paired instances, one bridge (#3297)');
{
  type Probe = { relay: ReturnType<typeof createBridgeRelay>; posts: boolean[]; held: boolean[]; opens: () => number; sock: () => WebSocket | null; refuse: (r: boolean) => void };
  const probe = (url = `ws://localhost:${PORT}`): Probe => {
    const posts: boolean[] = [];
    const held: boolean[] = [];
    let opens = 0;
    let sock: WebSocket | null = null;
    let refuse = false;
    const relay = createBridgeRelay({
      open: (u) => { opens++; if (refuse) throw new Error('refused by the test'); sock = new (WebSocket as unknown as new (u: string, o: unknown) => WebSocket)(u, { headers: { origin: IFRAME_ORIGIN } }); return sock as unknown as WsLike; },
      post: (m) => { if (m.type === 'agent-bridge') posts.push(m.connected); },
      schedule: (fn, ms) => setTimeout(fn, ms),
      cancel: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
      url, retryMs: 100, holdMs: 400, heldMaxMs: 800,
      onHeld: (h: boolean) => { held.push(h); },
    });
    relay.fromMain({ type: 'agent-bridge-token', token: TOKEN });
    return { relay, posts, held, opens: () => opens, sock: () => sock, refuse: (r) => { refuse = r; } };
  };
  // The server's half, by hand: a hello that yields is refused with 4409 while a plugin is attached, and the holder stays;
  // with none attached, the same hello is welcomed. The proof is checked as before.
  {
    const holder = await openClient();
    await holder.hello();
    ok(await until(() => holder.texts().some((m) => m.type === 'welcome')), 'held/server: a paired connection holds the bridge');
    const polite = await openClient();
    await polite.hello({ yield: true });
    ok(await until(() => polite.closeCode() === 4409) && !polite.texts().some((m) => m.type === 'welcome'),
      `held/server: a yielding hello is closed with 4409 while a plugin is attached (close ${polite.closeCode()})`);
    ok(!holder.closed() && holder.closeCode() === null && (await call('figma_status')).value?.connected === true, 'held/server: and the holder keeps the bridge');
    const forged = await openClient();
    await forged.nonce();
    forged.sendJson({ type: 'hello', state: state(), yield: true, proof: 'ab'.repeat(32) });
    ok(await until(() => forged.closeCode() === 4401), `held/server: a yielding hello with a wrong proof is still a pairing refusal, 4401 (close ${forged.closeCode()})`);
    holder.sock.destroy();
    ok(await untilAsync(async () => (await call('figma_status')).value?.connected === false), 'held/server: the holder leaves');
    const next = await openClient();
    await next.hello({ yield: true });
    ok(await until(() => next.texts().some((m) => m.type === 'welcome')), 'held/server: with no plugin attached, a yielding hello is welcomed');
    next.sock.destroy();
    await untilAsync(async () => (await call('figma_status')).value?.connected === false);
    polite.sock.destroy(); forged.sock.destroy();
  }
  // #6011: A SECOND FILE WAITS WHILE A COMMAND RUNS IN THE FIRST. Two plugin sessions by hand, named apart as two files
  // are. The first is sent a command; the second's link goes on. EXPECTED, typed here: the second is closed with 4409 and
  // sent nothing, the first keeps its socket, and the call gets the one answer the first file gives, naming that file.
  // MUTATIONS: `mustWait` answering false → `second-file/waits` and `second-file/one-answer`; its `plugin !== null` half
  // dropped → `second-file/same-file-window`; its `!sameFile` half dropped → `second-file/dropped`; the grace's same-file
  // exception dropped → `second-file/reloaded`; the bridge not filling in the name → `second-file/one-answer`.
  {
    const as = (session: string, fileName: string) => ({ state: { ...state(), session, fileName } });
    const enter = async (session: string, fileName: string, extra: Record<string, unknown> = {}) => { const c = await openClient(); await c.hello({ ...as(session, fileName), ...extra }); return c; };
    type Client = Awaited<ReturnType<typeof openClient>>;
    const isIn = (c: Client) => until(() => c.texts().some((m) => m.type === 'welcome'));
    const kept = (c: Client) => until(() => c.closeCode() === 4409);
    const sent = (c: Client) => c.texts().filter((m) => m.type === 'command');
    const answer = (c: Client) => { const m = sent(c).pop().command; c.sendJson({ type: 'result', result: { v: 1, id: m.id, cmd: m.cmd, ok: true, startedAt: new Date().toISOString(), finishedAt: new Date().toISOString(), engineVersion: ENGINE_VERSION, transport: 'bridge', result: { verdict: null, data: {}, logs: [] } } }); };
    const gone = async (...cs: Client[]) => { for (const c of cs) c.sock.destroy(); await untilAsync(async () => (await call('figma_status')).value?.connected === false); };

    const a = await enter('sA', 'File A');
    await isIn(a);
    const run = callLater('figma_run', { cmd: 'build-components', timeoutMs: 15000 });
    await until(() => sent(a).length === 1);
    const b = await enter('sB', 'File B');
    ok(await kept(b) && !a.closed() && a.closeCode() === null && !b.texts().some((m) => m.type === 'welcome'),
      `#6011 second-file/waits: with a command running in File A, File B’s link is closed with 4409 and File A keeps the bridge (B ${b.closeCode()}, A ${a.closeCode()})`);
    const twin = await enter('sA2', 'File A');
    ok(await kept(twin) && a.closeCode() === null, `#6011 second-file/same-file-window: a second window on File A waits too (${twin.closeCode()})`);
    answer(a);
    const r = await run();
    ok(!r.isError && r.value?.ok === true && r.value?.fileName === 'File A' && sent(b).length === 0 && replyCount.get(run.rpcId) === 1,
      `#6011 second-file/one-answer: the call gets File A’s answer, once, and it names File A (${JSON.stringify({ ok: r.value?.ok, fileName: r.value?.fileName, error: r.value?.error })})`);
    const lines = ((await call('figma_logs', { since: 0, limit: 5000 })).value?.entries ?? []).map((e: { line: string }) => e.line);
    ok(lines.includes('the agent link is on in a second file (File B): it waits, because a command is running in File A'), '#6011 second-file/logged: figma_logs says which file waits, and for which');

    // The run is over: a file that has not waited yet takes the bridge, as before, and its results name it.
    const c = await enter('sB', 'File B');
    ok(await isIn(c) && await until(() => a.closeCode() === 4409), '#6011 second-file/idle: with nothing running, the newest file takes the bridge, as before');
    // Its socket drops mid-run. Another file waits through the grace; the same session coming back is let in with its run.
    const drop = callLater('figma_run', { cmd: 'file-setup', timeoutMs: 15000 });
    await until(() => sent(c).length === 1);
    const id: string = sent(c)[0].command.id;
    await gone(c);
    const other = await enter('sA', 'File A', { yield: true });
    ok(await kept(other), `#6011 second-file/dropped: while File B is away mid-run, File A waits (${other.closeCode()})`);
    const back = await enter('sB', 'File B', { held: [id] });
    const held = await isIn(back);
    back.sendJson({ type: 'result', result: { v: 1, id, cmd: 'file-setup', ok: true, startedAt: new Date().toISOString(), finishedAt: new Date().toISOString(), engineVersion: ENGINE_VERSION, transport: 'bridge', result: { verdict: null, data: {}, logs: [] } } });
    const d = await drop();
    ok(held && d.value?.ok === true && d.value?.fileName === 'File B', `#6011 second-file/returned: File B comes back with its run, and the answer names File B (${JSON.stringify(d.value).slice(0, 160)})`);
    // The plugin reloaded in the same file, with a new session: its command is gone, so it is let in and the run fails.
    const lost = callLater('figma_run', { cmd: 'file-setup', timeoutMs: 15000 });
    await until(() => sent(back).length === 1);
    await gone(back);
    const reloaded = await enter('sB2', 'File B');
    const l = await lost();
    ok(await isIn(reloaded) && l.isError && /the plugin was reloaded/.test(l.value?.error) && l.value?.fileName === 'File B',
      `#6011 second-file/reloaded: the plugin reloaded in the same file is let in, and the lost run says so and names the file (${JSON.stringify(l.value)})`);
    await gone(reloaded, a, b, twin, other);
  }
  const connects = async () => ((await call('figma_logs', { since: 0, limit: 5000 })).value?.entries ?? [])
    .filter((e: { line: string }) => e.line === 'plugin connected').length;

  const a = probe();
  a.relay.fromMain({ type: 'agent-link-state', state: state() });
  ok(await until(() => a.relay.connected()), 'held/setup: the first file\'s relay connects');
  const b = probe();
  b.relay.fromMain({ type: 'agent-link-state', state: state() });
  ok(await until(() => b.relay.connected()), 'held/setup: the second file\'s relay connects, replacing the first (a newer paired connection wins)');
  const before = await connects();
  const aOpens = a.opens();
  await sleep(2500);
  ok(JSON.stringify(a.posts) === '[true,false]',
    `held/one-repaint: the displaced instance repaints the transport word once, not on every retry (posts: ${JSON.stringify(a.posts)})`);
  ok(JSON.stringify(b.posts) === '[true]' && b.relay.connected(),
    `held/holder-steady: the instance holding the bridge keeps it and never repaints (posts: ${JSON.stringify(b.posts)})`);
  ok(await connects() === before, `held/no-evict: in 2.5 s neither instance evicts the other (${(await connects()) - before} new connections)`);
  ok(JSON.stringify(a.held) === '[true]', `held/said: the displaced instance is told once that another instance holds the bridge (${JSON.stringify(a.held)})`);
  ok(a.opens() - aOpens <= 7, `held/backoff: while the bridge is held its retries back off, ${a.opens() - aOpens} attempts in 2.5 s (at a flat 100 ms, ~20)`);
  // The holder leaves (its file closes, or its link goes off): the waiting instance takes the bridge, and says so once.
  b.relay.fromMain({ type: 'agent-link-state', state: state(false) });
  ok(await until(() => a.relay.connected(), 3000), 'held/takeover: when the holder leaves, the waiting instance takes the bridge');
  ok(JSON.stringify(a.posts) === '[true,false,true]' && a.held[a.held.length - 1] === false,
    `held/takeover: one repaint back to the bridge, and the held note clears (posts: ${JSON.stringify(a.posts)}, held: ${JSON.stringify(a.held)})`);

  // A flaky socket: it drops and the retry is back inside the hold. That is not a settled change, so no repaint.
  const before2 = a.posts.length;
  a.sock()!.close();
  ok(await until(() => !a.relay.connected()) && await until(() => a.relay.connected()), 'flaky: the socket drops and the relay reconnects');
  await sleep(600);
  ok(a.posts.length === before2, `flaky/held-word: a drop the retry repairs within the hold repaints nothing (posts since: ${JSON.stringify(a.posts.slice(before2))})`);

  // A real transport change: the bridge goes away and stays away, so the mailbox takes over — one repaint, after the hold.
  a.refuse(true);
  a.sock()!.close();
  await sleep(1200);
  ok(JSON.stringify(a.posts.slice(before2)) === '[false]',
    `real-change: a bridge that stays gone repaints the word to the mailbox exactly once (posts since: ${JSON.stringify(a.posts.slice(before2))})`);
  a.relay.fromMain({ type: 'agent-link-state', state: state(false) });

  // A socket refused on every attempt (no server on the port): the word never moves off the mailbox.
  const closedPort = await new Promise<number>((r) => { const srv = createServer(); srv.listen(0, '127.0.0.1', () => { const p = (srv.address() as { port: number }).port; srv.close(() => r(p)); }); });
  const c = probe(`ws://127.0.0.1:${closedPort}`);
  c.relay.fromMain({ type: 'agent-link-state', state: state() });
  await sleep(800);
  ok(c.opens() >= 3 && c.posts.length === 0, `refused: ${c.opens()} refused attempts make no status change (posts: ${JSON.stringify(c.posts)})`);
  c.relay.fromMain({ type: 'agent-link-state', state: state(false) });

  // The back-off is capped (#3297 review S1): a file left waiting for an hour still retries every `heldMaxMs`, so it takes
  // the bridge within that long of the holder leaving. A fake clock records each retry's wait while every attempt is
  // refused with 4409. EXPECTED is written here: doubling from retryMs 100 up to heldMaxMs 800, then flat at 800.
  {
    const waits: number[] = [];
    const queue: (() => void)[] = [];
    const fake = (): WsLike => ({ readyState: 0, send: () => undefined, close: () => undefined, onopen: null, onmessage: null, onclose: null, onerror: null });
    const box: { live: WsLike | null } = { live: null };
    const relay = createBridgeRelay({
      open: () => (box.live = fake()),
      post: () => undefined,
      schedule: (fn, ms) => { waits.push(ms); queue.push(fn); return queue.length; },
      cancel: () => undefined,
      url: 'ws://held.invalid', retryMs: 100, holdMs: 0, heldMaxMs: 800,
    });
    relay.fromMain({ type: 'agent-bridge-token', token: TOKEN });
    relay.fromMain({ type: 'agent-link-state', state: state() });
    for (let i = 0; i < 9 && box.live; i++) {
      const s = box.live;
      box.live = null;
      s.onclose?.({ code: 4409 });
      queue.shift()?.();
    }
    ok(JSON.stringify(waits) === '[100,200,400,800,800,800,800,800,800]',
      `held/backoff-cap: while held, each retry waits double the last up to heldMaxMs and then stays there (waits: ${JSON.stringify(waits)})`);
    relay.fromMain({ type: 'agent-link-state', state: state(false) });
  }
}

/* ── tasks: figma_run as a task, and a run kept past its caller's timeout (#4646 step 1) ─────────────────── */
section('tasks — figma_run as a task, and figma_result after a timeout (#4646 step 1)');
{
  /** Send a request and wait for its reply later, for the methods that block (tasks/result). */
  const rpcLater = (method: string, params: unknown) => {
    const id = ++rpcId;
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params: addressed(params) }) + '\n');
    return { id, wait: async () => { if (!(await until(() => replies.has(id), 20000))) throw new Error(`no reply to ${method}`); return replies.get(id); } };
  };
  const RELATED = 'io.modelcontextprotocol/related-task';
  const envelope = (id: string, cmd: string, data: unknown): AgentResult => ({
    v: 1, id, cmd, ok: true, startedAt: new Date().toISOString(), finishedAt: new Date().toISOString(),
    engineVersion: ENGINE_VERSION, transport: 'bridge', fileName: 'Test file', result: { verdict: null, data, logs: [] },
  });
  const commandsFor = (c: { texts(): any[] }, id: string) => c.texts().filter((m) => m.type === 'command' && m.command.id === id).length;

  // The capability, read at the revision Tasks need. The literals are written here, not read from `CAPABILITIES`.
  const init = await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: { tasks: {} }, clientInfo: { name: 'tasks', version: '1' } });
  const caps = init.result?.capabilities;
  ok(init.result?.protocolVersion === '2025-11-25' && caps?.tasks?.requests?.tools?.call !== undefined && caps?.tasks?.list !== undefined && caps?.tasks?.cancel === undefined,
    `tasks/capability: at 2025-11-25 initialize advertises tasks for tools/call and tasks/list, and no cancel, since the plugin cannot stop a command (${JSON.stringify(caps?.tasks)})`);
  ok(caps?.logging !== undefined && JSON.stringify(Object.keys(caps ?? {})) === JSON.stringify(['tools', 'resources', 'logging', 'tasks', 'extensions']),
    `tasks/capability: arm 2 declares tools, resources, logging, tasks and the skills extension, and nothing else (${JSON.stringify(Object.keys(caps ?? {}))})`);
  // handshake/<asked>: the revision and capabilities each initialize gets (the owner's note on #4646, 2026-11-27). The
  // bridge echoes a revision the SDK speaks, so an older client keeps its own; anything else gets the newest, never
  // 2026-07-28 (#3109); tasks go only to 2025-11-25. Written here as literals, not read from the bridge's lists.
  const TABLE: readonly [asked: string, answer: string, tasks: boolean][] = [
    ['2024-10-07', '2024-10-07', false], ['2024-11-05', '2024-11-05', false], ['2025-03-26', '2025-03-26', false],
    ['2025-06-18', '2025-06-18', false], ['2025-11-25', '2025-11-25', true], ['2026-07-28', '2025-11-25', true], ['1999-01-01', '2025-11-25', true],
  ];
  for (const [asked, answer, withTasks] of TABLE) {
    const r = await rpc('initialize', { protocolVersion: asked, capabilities: {}, clientInfo: { name: 'version-probe', version: '1' } });
    const keys = Object.keys(r.result?.capabilities ?? {});
    // #4646 step 2: arm 2 offers the skills extension (`extensions`) at every revision.
    const want = withTasks ? ['tools', 'resources', 'logging', 'tasks', 'extensions'] : ['tools', 'resources', 'logging', 'extensions'];
    ok(r.result?.protocolVersion === answer && JSON.stringify(keys) === JSON.stringify(want),
      `handshake/${asked}: answers ${answer} with ${want.join(', ')} (got ${r.result?.protocolVersion}; ${keys.join(', ')})`);
  }
  await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: { tasks: {} }, clientInfo: { name: 'tasks', version: '1' } });
  const tools = (await rpc('tools/list')).result?.tools ?? [];
  const byName = (n: string) => tools.find((t: { name: string }) => t.name === n);
  ok(byName('figma_run')?.execution?.taskSupport === 'optional' && byName('figma_status')?.execution === undefined && byName('figma_result')?.inputSchema?.required?.[0] === 'id',
    `tasks/tool: figma_run may run as a task or a plain call, the other tools only as calls, and figma_result takes an id (${JSON.stringify(byName('figma_run')?.execution)})`);

  // A fake slow plugin: it gets the command, streams progress, and answers only when the test says so.
  const p = await openClient();
  await p.hello();
  ok(await untilAsync(async () => (await call('figma_status')).value?.connected === true), 'tasks/plugin: a fake slow plugin is connected');
  const created = await rpc('tools/call', { name: 'figma_run', arguments: { cmd: 'build-components', args: {} }, task: { ttl: 600000 }, _meta: { progressToken: 'tok-task' } });
  const task = created.result?.task;
  const taskId: string = task?.taskId ?? '';
  ok(/^b/.test(taskId) && task.status === 'working' && task.ttl === 600000 && typeof task.pollInterval === 'number' && created.result?.content === undefined,
    `tasks/create: the call is answered at once with a working task, before the plugin answers (${JSON.stringify(created.result ?? created.error)})`);
  ok(await until(() => commandsFor(p, taskId) === 1), 'tasks/id: the command the plugin gets carries the task id as its id');
  p.sendJson({ type: 'progress', id: taskId, progress: { at: new Date().toISOString(), phase: 'build', done: 2, total: 5, chunkMs: 10 } });
  ok(await untilAsync(async () => { const g = (await rpc('tasks/get', { taskId })).result; return g?.status === 'working' && g?.statusMessage === 'build 2/5'; }),
    'tasks/status: tasks/get reports the task working, with the last progress reading as its statusMessage');
  ok(await until(() => notes.some((n) => n.method === 'notifications/progress' && n.params?.progressToken === 'tok-task' && n.params?.message === 'build 2/5')),
    'tasks/progress: progress keeps reaching the requester\'s token after the task reply');
  const blocked = rpcLater('tasks/result', { taskId });
  await sleep(300);
  ok(!replies.has(blocked.id), 'tasks/result: waits while the run is working');
  const verdict = envelope(taskId, 'build-components', { built: 3 });
  p.sendJson({ type: 'result', result: verdict });
  const res = await blocked.wait();
  // #3299: the last command before this one went to another window, so the answer says so, beside the envelope.
  const { fileChanged: moved, ...kept } = res.result?.structuredContent ?? {};
  ok(JSON.stringify(kept) === JSON.stringify(verdict) && moved?.to?.window === 'test' && !res.result?.isError && res.result?._meta?.[RELATED]?.taskId === taskId,
    `tasks/result: the result is the plugin’s envelope, unchanged, tied to the task (${JSON.stringify(res.result?._meta ?? res.error)})`);
  ok(await until(() => notes.some((n) => n.method === 'notifications/tasks/status' && n.params?.taskId === taskId && n.params?.status === 'completed')),
    'tasks/notify: notifications/tasks/status says completed');
  ok((await rpc('tasks/get', { taskId })).result?.status === 'completed', 'tasks/status: tasks/get reports completed');
  ok((await rpc('tasks/list')).result?.tasks?.some((t: { taskId: string; status: string }) => t.taskId === taskId && t.status === 'completed'), 'tasks/list: lists the task, completed');
  ok(JSON.stringify((await call('figma_result', { id: taskId })).value) === JSON.stringify(verdict), 'tasks/same-run: figma_result with the task id returns the same envelope');
  ok(commandsFor(p, taskId) === 1, 'tasks/once: the command was sent once');
  const unknown = await rpc('tasks/get', { taskId: 'b-no-such-task' });
  ok(unknown.error?.code === -32602, `tasks/unknown: tasks/get of an unknown id is an invalid-params error (${JSON.stringify(unknown.error)})`);

  // A reconnect mid-run (#2497's awaitingReconnect) resumes the same task: same id, sent once, the late result is its result.
  const again = await rpc('tools/call', { name: 'figma_run', arguments: { cmd: 'update-components', args: { confirm: false } }, task: {} });
  const againId: string = again.result?.task?.taskId ?? '';
  ok(await until(() => commandsFor(p, againId) === 1), 'tasks/reconnect: the command reaches the plugin');
  p.sock.destroy();
  ok(await untilAsync(async () => (await call('figma_status')).value?.awaitingReconnect?.includes(againId)), 'tasks/reconnect: the socket drops and the run waits for the plugin');
  ok((await rpc('tasks/get', { taskId: againId })).result?.status === 'working', 'tasks/reconnect: the task is still working while it waits');
  let q = await openClient();
  await q.hello({ held: [againId] });
  ok(await untilAsync(async () => (await call('figma_status')).value?.awaitingReconnect?.length === 0), 'tasks/reconnect: the reconnected plugin holds the command');
  const resumed = rpcLater('tasks/result', { taskId: againId });
  const late = envelope(againId, 'update-components', { previewHash: 'h1' });
  q.sendJson({ type: 'result', result: late });
  const lateRes = await resumed.wait();
  ok(JSON.stringify(lateRes.result?.structuredContent) === JSON.stringify(late) && lateRes.result?._meta?.[RELATED]?.taskId === againId,
    'tasks/reconnect: the same task completes with the result sent after the reconnect');
  ok(commandsFor(q, againId) === 0 && commandsFor(p, againId) === 1, 'tasks/reconnect: the command was not sent again to the new connection');

  // A figma_run that times out keeps its run: the error names its id, figma_result reads it, and a late result lands there.
  const timed = await call('figma_run', { cmd: 'readback', timeoutMs: 300 });
  const runId: string = timed.value?.runId ?? '';
  ok(timed.isError && /within 300 ms/.test(timed.value?.error ?? '') && /^b/.test(runId) && (timed.value?.error ?? '').includes(`figma_result {"id": "${runId}"}`),
    `timeout/run-id: the timeout names a stable run id and figma_result (${String(timed.value?.error).slice(0, 120)})`);
  // #4656 owner decision 2 (A, 2026-12-02): the error says the run can still end timed out. The clause is written here.
  ok((timed.value?.error ?? '').endsWith(`figma_result {"id": "${runId}"} returns its result once it lands, unless the plugin sends nothing for it for timeoutMs plus the bridge's grace`),
    `timeout/hung-clause: the timeout error says figma_result returns the result unless the plugin sends nothing for timeoutMs plus the grace (${String(timed.value?.error).slice(-140)})`);
  const working = await call('figma_result', { id: runId });
  ok(!working.isError && working.value?.status === 'working' && working.value?.runId === runId && working.value?.cmd === 'readback',
    `figma_result/working: while the plugin still runs it, figma_result says so (${JSON.stringify(working.value)})`);
  const landed = envelope(runId, 'readback', { nodes: 7 });
  q.sendJson({ type: 'result', result: landed });
  ok(await untilAsync(async () => JSON.stringify((await call('figma_result', { id: runId })).value) === JSON.stringify(landed)),
    'figma_result/late: a result that lands after the timeout is the run\'s result');
  ok(commandsFor(q, runId) === 1, 'figma_result/once: the timed-out command was sent once');
  const none = await call('figma_result', { id: 'b-no-such-run' });
  ok(none.isError && /no run/.test(none.value?.error ?? ''), 'figma_result/unknown: an id the bridge does not hold is an error that says so');

  // #4656 item 1: a hung run ends. The plugin stays connected and sends nothing for it, so after the call's timeoutMs plus
  // the bridge's --grace-ms (300 + GRACE_MS here, the rule written in this test) it fails, timed out, naming the run. A
  // progress line starts that wait again, and a result that lands after the run failed changes nothing.
  const HUNG_MS = 300 + GRACE_MS;
  const hung = await call('figma_run', { cmd: 'inspect', timeoutMs: 300 });
  const hungId: string = hung.value?.runId ?? '';
  const sentAt = Date.now();
  ok(hung.isError && /^b/.test(hungId) && await until(() => commandsFor(q, hungId) === 1), `hung/sent: the call times out with its run id, and the plugin holds the command (${hungId})`);
  await sleep(HUNG_MS - 1300);
  q.sendJson({ type: 'progress', id: hungId, progress: { at: new Date().toISOString(), phase: 'scan', done: 1, total: 9, chunkMs: 10 } });
  const progressAt = Date.now();
  await sleep(sentAt + HUNG_MS + 500 - Date.now());
  const stillWorking = await call('figma_result', { id: hungId });
  ok(!stillWorking.isError && stillWorking.value?.status === 'working' && stillWorking.value?.progress === 'scan 1/9',
    `hung/progress-restarts: a progress line starts the wait again, so the run is still working ${HUNG_MS + 500} ms after it was sent (${JSON.stringify(stillWorking.value)})`);
  ok(await untilAsync(async () => (await call('figma_result', { id: hungId })).isError === true, HUNG_MS + 3000), 'hung/clears: the hung run ends');
  const endedAfter = Date.now() - progressAt;
  const ended = await call('figma_result', { id: hungId });
  ok(ended.isError && ended.value?.runId === hungId && (ended.value?.error ?? '').startsWith(`timed out: run ${hungId} ('inspect')`) && (ended.value?.error ?? '').includes(`${HUNG_MS} ms`) && endedAfter >= HUNG_MS - 200,
    `hung/clears: figma_result returns a named failure (#4656), timed out, with the run id and the wait, ${HUNG_MS} ms after the plugin last sent anything for it (${endedAfter} ms; ${String(ended.value?.error).slice(0, 140)})`);
  const st = (await call('figma_status')).value;
  ok(st?.connected === true && !st?.running?.includes(hungId) && !st?.awaitingReconnect?.includes(hungId),
    `hung/status: figma_status no longer lists the run, while the plugin is still connected (${JSON.stringify(st?.running)})`);
  q.sendJson({ type: 'result', result: envelope(hungId, 'inspect', { nodes: 1 }) });
  await sleep(200);
  const after = await call('figma_result', { id: hungId });
  ok(after.isError && after.value?.error === ended.value?.error, `hung/late-result: a result that lands after the run timed out leaves the failure as it was (${String(after.value?.error).slice(0, 60)})`);

  // #4656 review, should-fix 1. Each arm below is one of the rules the bound is made of, with its expectation written here
  // as a literal of HUNG_MS (300 + GRACE_MS), never read from the bridge (docs/34 shape 1).
  const timedOut = (v: any, id: string) => v?.runId === id && String(v?.error ?? '').startsWith(`timed out: run ${id} ('inspect')`);
  const progressLine = (id: string, done: number) => ({ type: 'progress', id, progress: { at: new Date().toISOString(), phase: 'scan', done, total: 9, chunkMs: 10 } });

  // MB: a console line for the run starts the wait again, as a progress line does.
  {
    const logged = await call('figma_run', { cmd: 'inspect', timeoutMs: 300 });
    const id: string = logged.value?.runId ?? '';
    const sent = Date.now();
    ok(await until(() => commandsFor(q, id) === 1), `hung/log-sent: the plugin holds the command (${id})`);
    await sleep(HUNG_MS - 1300);
    q.sendJson({ type: 'log', id, line: 'still scanning' });
    await sleep(sent + HUNG_MS + 500 - Date.now());
    const still = await call('figma_result', { id });
    ok(!still.isError && still.value?.status === 'working',
      `hung/log-restarts: a console line starts the wait again, so the run is still working ${HUNG_MS + 500} ms after it was sent (${JSON.stringify(still.value)})`);
    q.sendJson({ type: 'result', result: envelope(id, 'inspect', { nodes: 2 }) });
    ok(await untilAsync(async () => (await call('figma_result', { id })).value?.ok === true), 'hung/log-restarts: and its result lands');
  }

  // ME: a reconnect whose hello holds the run starts its wait again. The drop paused it; without the hello's restart it
  // would never resume, and the run would be `working` for good: the hang #4656 item 1 ends, back on the reconnect path.
  {
    const held = await call('figma_run', { cmd: 'inspect', timeoutMs: 300 });
    const id: string = held.value?.runId ?? '';
    ok(await until(() => commandsFor(q, id) === 1), `hung/reconnect-sent: the plugin holds the command (${id})`);
    await sleep(800);
    q.sock.destroy();
    ok(await untilAsync(async () => (await call('figma_status')).value?.awaitingReconnect?.includes(id)), 'hung/reconnect: the plugin drops, and the run waits for it');
    const back = await openClient();
    await back.hello({ held: [id] });
    const helloAt = Date.now();
    q = back;
    ok(await untilAsync(async () => (await call('figma_status')).value?.awaitingReconnect?.length === 0), 'hung/reconnect: the reconnected plugin holds the run');
    await sleep(helloAt + HUNG_MS - 600 - Date.now());
    const early = await call('figma_result', { id });
    ok(!early.isError && early.value?.status === 'working', `hung/reconnect: ${HUNG_MS - 600} ms after the hello, the run is still working (${JSON.stringify(early.value)})`);
    ok(await untilAsync(async () => (await call('figma_result', { id })).isError === true, 3000), 'hung/reconnect: the silent run ends');
    const endedAt = Date.now() - helloAt;
    const end = await call('figma_result', { id });
    ok(timedOut(end.value, id) && endedAt >= HUNG_MS - 200,
      `hung/reconnect: a run the reconnected plugin holds and then sends nothing for fails, timed out, ${HUNG_MS} ms after the hello (${endedAt} ms; ${String(end.value?.error).slice(0, 80)})`);
  }

  // MC: the wait pauses while the plugin is away. The drop comes 600 ms before the bound and lasts 1500 ms, so a wait that
  // ran on would fail the run, "while it stayed connected", with the plugin gone.
  {
    const away = await call('figma_run', { cmd: 'inspect', timeoutMs: 300 });
    const id: string = away.value?.runId ?? '';
    const sent = Date.now();
    ok(await until(() => commandsFor(q, id) === 1), `hung/away-sent: the plugin holds the command (${id})`);
    await sleep(sent + HUNG_MS - 600 - Date.now());
    q.sock.destroy();
    ok(await untilAsync(async () => (await call('figma_status')).value?.awaitingReconnect?.includes(id)), 'hung/away: the plugin drops shortly before the bound');
    await sleep(sent + HUNG_MS + 900 - Date.now());
    const gone = await call('figma_result', { id });
    ok(!gone.isError && gone.value?.status === 'working',
      `hung/away: ${HUNG_MS + 900} ms after it was sent, with the plugin away since ${HUNG_MS - 600} ms, the run is still working, not timed out (${JSON.stringify(gone.value).slice(0, 200)})`);
    const back = await openClient();
    await back.hello({ held: [id] });
    q = back;
    back.sendJson({ type: 'result', result: envelope(id, 'inspect', { nodes: 3 }) });
    ok(await untilAsync(async () => (await call('figma_result', { id })).value?.ok === true), 'hung/away: back, the plugin\'s result is the run\'s result');
  }

  // Should-fix 2: a run queued behind a long one. The plugin runs one command at a time, so the second waits there while
  // the first runs and reports. The second is not timed out while it waits; once the first ends, its own wait starts.
  {
    const first = await call('figma_run', { cmd: 'inspect', timeoutMs: 300 });
    const a: string = first.value?.runId ?? '';
    const second = await call('figma_run', { cmd: 'inspect', timeoutMs: 300 });
    const b: string = second.value?.runId ?? '';
    const bSent = Date.now();
    ok(await until(() => commandsFor(q, a) === 1 && commandsFor(q, b) === 1), `queue/sent: the plugin has both commands, the second queued behind the first (${a}, ${b})`);
    // The first reports every 1000 ms until 2000 ms past the second's bound, then lands.
    for (let i = 1; Date.now() < bSent + HUNG_MS + 2000; i++) { q.sendJson(progressLine(a, i)); await sleep(1000); }
    const waiting = await call('figma_result', { id: b });
    ok(!waiting.isError && waiting.value?.status === 'working',
      `queue/behind-long: ${Date.now() - bSent} ms after it was sent (its bound ${HUNG_MS} ms), a command queued behind one that reports is still working (${JSON.stringify(waiting.value).slice(0, 200)})`);
    q.sendJson({ type: 'result', result: envelope(a, 'inspect', { nodes: 4 }) });
    const aLanded = Date.now();
    ok(await untilAsync(async () => (await call('figma_result', { id: a })).value?.ok === true), 'queue/first-lands: the first command\'s result lands');
    ok(await untilAsync(async () => (await call('figma_result', { id: b })).isError === true, HUNG_MS + 3000), 'queue/after-ahead: the second, silent once its turn comes, ends');
    const endedAt = Date.now() - aLanded;
    const end = await call('figma_result', { id: b });
    ok(timedOut(end.value, b) && endedAt >= HUNG_MS - 200,
      `queue/after-ahead: its wait starts when the first lands, so it fails ${HUNG_MS} ms after that (${endedAt} ms; ${String(end.value?.error).slice(0, 80)})`);
  }

  // No plugin: the task fails with the reason, and its status is announced after the reply that names it.
  q.sock.destroy();
  ok(await untilAsync(async () => (await call('figma_status')).value?.connected === false), 'tasks/failed: the plugin is gone');
  const orphan = rpcLater('tools/call', { name: 'figma_run', arguments: { cmd: 'status' }, task: {} });
  const orphanId: string = (await orphan.wait()).result?.task?.taskId ?? '';
  ok(await untilAsync(async () => { const g = (await rpc('tasks/get', { taskId: orphanId })).result; return g?.status === 'failed' && /no plugin is connected/.test(g?.statusMessage ?? ''); }),
    'tasks/failed: with no plugin the task fails, and its statusMessage says why');
  ok(await until(() => arrivals.includes(`note:notifications/tasks/status:${orphanId}`)) && arrivals.indexOf(`reply:${orphan.id}`) < arrivals.indexOf(`note:notifications/tasks/status:${orphanId}`),
    'tasks/order: a task that fails at once is announced after the reply that names it');

  // #4656 item 3: a session below 2025-11-25 is not offered tasks, so it gets none of their surface either: no
  // `execution` on figma_run, a `task` field ignored (the plain call's result, not a task), and no tasks/* methods.
  await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'old', version: '1' } });
  const oldTools = (await rpc('tools/list')).result?.tools ?? [];
  const oldRun = oldTools.find((t: { name: string }) => t.name === 'figma_run');
  ok(oldRun !== undefined && !('execution' in oldRun) && oldTools.every((t: object) => !('execution' in t)),
    `tasks/revision: a 2024-11-05 session’s tools/list gives no tool an execution field (${JSON.stringify(oldRun?.execution)})`);
  const plain = await rpc('tools/call', { name: 'figma_run', arguments: { cmd: 'status' }, task: {} });
  ok(plain.result?.task === undefined && Array.isArray(plain.result?.content) && plain.result?.isError === true && /no plugin is connected/.test(plain.result?.structuredContent?.error ?? ''),
    `tasks/revision: a 2024-11-05 session’s figma_run with task is the plain call, not a task (${JSON.stringify(plain.result ?? plain.error).slice(0, 160)})`);
  for (const [method, params] of [['tasks/list', {}], ['tasks/get', { taskId: orphanId }], ['tasks/result', { taskId: orphanId }]] as const) {
    const r = await rpc(method, params);
    ok(r.error?.code === -32601 && r.error?.message === `method not found: ${method}`,
      `tasks/revision: a 2024-11-05 session has no ${method}: -32601, naming it (${JSON.stringify(r.error ?? r.result).slice(0, 160)})`);
  }
  await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: { tasks: {} }, clientInfo: { name: 'tasks', version: '1' } });
  ok((await rpc('tasks/get', { taskId: orphanId })).result?.taskId === orphanId, 'tasks/revision: back at 2025-11-25, the same session reads its task again');
}

/* ── elicitation: the person is asked before hand edits are overwritten (#4646 step 3) ──────────────────────── */
section('elicitation — the person is asked before update-components overwrites hand edits (#4646 step 3)');
{
  // A fake plugin that answers every command at once: a check with the hand edits below, a confirm with `applied`.
  // Every literal is written here, not read from the bridge (docs/34 shape 1).
  const HASH = 'h-elicit-1';
  const CHECK = { update: { mode: 'preview', previewHash: HASH, missing: [], refused: [], sets: [
    { set: 'Button', counts: { handEdited: 3 } }, { set: 'Card', counts: { handEdited: 1 } }, { set: 'Badge', counts: { handEdited: 0 } },
  ] } };
  const p = await openClient();
  await p.hello();
  ok(await untilAsync(async () => (await call('figma_status')).value?.connected === true), 'elicit/plugin: a fake plugin is connected');
  // #4646 Q1 A: a prune preview, its counts written here: 2 styles, 2 modes, 3 variables, 1 collection, 1 piece of furniture.
  // A preview whose args carry `empty` finds nothing stale, under its own hash.
  const PHASH = 'h-prune-1';
  const PRUNE_CHECK = { previewHash: PHASH, staleFurniture: [{ id: '9:1', set: '9:0' }], prunePlan: {
    variables: [{ collection: 'core', names: ['a', 'b'] }, { collection: 'semantic', names: ['c'] }], collections: ['old'],
    modes: [{ collection: 'layout', modes: [{ id: 'm1', name: 'xs' }, { id: 'm2', name: 'xl' }] }],
    styles: [{ kind: 'text', names: ['display/2xl'], byProvenance: [] }, { kind: 'effect', names: ['shadow/1'], byProvenance: ['shadow/1'] }],
  } };
  const EMPTY_HASH = 'h-prune-empty';
  const PRUNE_EMPTY = { previewHash: EMPTY_HASH, staleFurniture: [], prunePlan: { variables: [], collections: [], modes: [], styles: [] } };
  // A preview whose args carry `furnitureOnly` finds one canvas label or backdrop stale and no plan items (#4683 review N3).
  const FURNITURE_HASH = 'h-prune-furniture';
  const PRUNE_FURNITURE = { previewHash: FURNITURE_HASH, staleFurniture: [{ id: '9:2', set: '9:0' }], prunePlan: { variables: [], collections: [], modes: [], styles: [] } };
  // #4994 PR A: an update-file check, its sets as `checkedSetOf` writes them (`def`, `handEdited`), under its own hash.
  const UF_HASH = 'h-update-file-1';
  const UF_CHECK = { updateFile: { mode: 'check', previewHash: UF_HASH, updates: ['button', 'card'], sets: [
    { def: 'button', handEdited: 2 }, { def: 'card', handEdited: 0 }, { def: 'avatar', handEdited: 4 },
  ] } };
  // #5309: `update-components` with no def is `update-file`, so its check carries `updateFile`. A check whose args carry
  // `input.aliased` gets this one, under its own hash.
  const ALIAS_HASH = 'h-update-components-alias';
  const ALIAS_CHECK = { updateFile: { mode: 'check', previewHash: ALIAS_HASH, updates: ['button'], sets: [{ def: 'button', handEdited: 3 }, { def: 'card', handEdited: 0 }] } };
  // #4688: checks whose sets hold members with no as-built record (`noBaseline`) and members the plan no longer has
  // (`drop`), each under its own hash, written here. An update-components check whose args carry `input.unrecorded` gets
  // UR_CHECK; `input.unrecordedOnly` gets UR_ONLY (unrecorded members and nothing else); an update-file check whose
  // args carry `input.unrecorded` gets UF_UR_CHECK, its sets as `checkedSetOf` writes them.
  const UR_HASH = 'h-unrecorded-1';
  const UR_CHECK = { update: { mode: 'preview', previewHash: UR_HASH, missing: [], refused: [], sets: [
    { set: 'Button', counts: { handEdited: 3, noBaseline: 4, drop: 0 } }, { set: 'Card', counts: { handEdited: 0, noBaseline: 1, drop: 0 } },
    { set: 'Wallet', counts: { handEdited: 0, noBaseline: 0, drop: 2 } }, { set: 'Badge', counts: { handEdited: 0, noBaseline: 0, drop: 0 } },
  ] } };
  const UR_ONLY_HASH = 'h-unrecorded-only';
  const UR_ONLY = { update: { mode: 'preview', previewHash: UR_ONLY_HASH, missing: [], refused: [], sets: [
    { set: 'Card', counts: { handEdited: 0, noBaseline: 1, drop: 0 } },
  ] } };
  const UF_UR_HASH = 'h-update-file-unrecorded';
  const UF_UR_CHECK = { updateFile: { mode: 'check', previewHash: UF_UR_HASH, updates: ['button', 'wallet-button'], sets: [
    { def: 'button', handEdited: 0, noBaseline: 1, drop: 0 }, { def: 'wallet-button', handEdited: 0, noBaseline: 0, drop: 2 },
  ] } };
  // #5110 review, should-fix 1, settled by #5114: an update-file check (`input.textField`) whose one set is named by its def
  // id, `text-field`, which is also its Figma set name (`set.name = plan.component`, held by `test-update-set-names.ts`), so
  // a per-set choice keyed by `text-field` is the key the plugin's apply resolves `choices.sets` by (`noRecordFor`).
  const UF_TF_HASH = 'h-update-file-text-field';
  const UF_TF_CHECK = { updateFile: { mode: 'check', previewHash: UF_TF_HASH, updates: ['text-field'], sets: [
    { def: 'text-field', handEdited: 0, noBaseline: 2, drop: 0 },
  ] } };
  // #5111: an update-file check holding text-field (to update) beside wallet-button (blocked) and avatar (updates off,
  // `groups.off`), each with counts the confirm won't touch.
  const UF_NAMED_HASH = 'h-update-file-named';
  const UF_NAMED_CHECK = { updateFile: { mode: 'check', previewHash: UF_NAMED_HASH, updates: ['text-field'], groups: { off: ['avatar'], blocked: ['wallet-button'] }, sets: [
    { def: 'text-field', handEdited: 1, noBaseline: 2, drop: 0, blocked: false },
    { def: 'wallet-button', handEdited: 3, noBaseline: 4, drop: 2, blocked: true },
    { def: 'avatar', handEdited: 5, noBaseline: 6, drop: 1, blocked: false },
  ] } };
  // #5111: an update-components check holding Button (to update) beside Gated (a blocker) and Off (updates off), each with counts.
  const UR_GATED_HASH = 'h-unrecorded-gated';
  const UR_GATED = { update: { mode: 'preview', previewHash: UR_GATED_HASH, missing: [], refused: [], sets: [
    { set: 'Button', blockers: [], counts: { handEdited: 1, noBaseline: 2, drop: 1 } },
    { set: 'Gated', blockers: ['a nested set is missing'], counts: { handEdited: 5, noBaseline: 3, drop: 2 } },
    { set: 'Off', blockers: [], updatesOff: 'updates off for this set', counts: { handEdited: 6, noBaseline: 4, drop: 3 } },
  ] } };
  const UR_ONLY_GATED_HASH = 'h-unrecorded-only-gated';
  const UR_ONLY_GATED = { update: { mode: 'preview', previewHash: UR_ONLY_GATED_HASH, missing: [], refused: [], sets: [
    { set: 'Gated', blockers: ['a nested set is missing'], counts: { handEdited: 5, noBaseline: 3, drop: 2 } },
    { set: 'Off', blockers: [], updatesOff: 'updates off for this set', counts: { handEdited: 6, noBaseline: 4, drop: 3 } },
  ] } };
  const answered = new Set<string>();
  const responder = setInterval(() => {
    for (const m of p.texts()) {
      if (m.type !== 'command' || answered.has(m.command.id)) continue;
      answered.add(m.command.id);
      const data = m.command.cmd === 'panels-clean' ? { panelsClean: { previewHash: `h-clean-${m.command.args?.of ?? 'panels'}` } } : m.command.cmd === 'prune'
        ? (m.command.args?.confirm === true ? { pruneApplied: { variables: 3 } } : m.command.args?.input?.empty ? PRUNE_EMPTY : m.command.args?.input?.furnitureOnly ? PRUNE_FURNITURE : PRUNE_CHECK)
        : m.command.args?.confirm === true ? { update: { mode: 'apply', applied: true } }
          : m.command.cmd === 'update-file' ? (m.command.args?.input?.unrecorded ? UF_UR_CHECK : m.command.args?.input?.textField ? UF_TF_CHECK : m.command.args?.input?.named ? UF_NAMED_CHECK : UF_CHECK)
            : m.command.args?.input?.aliased ? ALIAS_CHECK : m.command.args?.input?.unrecorded ? UR_CHECK : m.command.args?.input?.unrecordedOnly ? UR_ONLY : m.command.args?.input?.gated ? UR_GATED : m.command.args?.input?.onlyGated ? UR_ONLY_GATED : CHECK;
      p.sendJson({ type: 'result', result: { v: 1, id: m.command.id, cmd: m.command.cmd, ok: true, startedAt: new Date().toISOString(), finishedAt: new Date().toISOString(), engineVersion: ENGINE_VERSION, transport: 'bridge', result: { verdict: m.command.cmd === 'panels-clean' ? { type: 'panels-clean-result', ...(m.command.args?.of ? { of: m.command.args.of } : {}), ok: true, applied: m.command.args?.confirm === true, removable: 3 } : null, data, logs: [] } } });
    }
  }, 20);
  const confirms = (cmd = 'update-components') => p.texts().filter((m) => m.type === 'command' && m.command.cmd === cmd && m.command.args?.confirm === true).length;
  const asks = () => serverRequests.filter((m) => m.method === 'elicitation/create');
  const OVERWRITE = { confirm: true, previewHash: HASH, choices: { handEdits: 'overwrite' } };
  /** One overwrite confirm, the client answering any question with `answer`: what it returned, and what it caused. */
  const confirm = async (args: unknown, answer: unknown | null, task = false, cmd = 'update-components') => {
    const asked = asks().length;
    const sent = confirms(cmd);
    answerServer = (m) => (m.method === 'elicitation/create' ? answer : null);
    const r = await rpc('tools/call', { name: 'figma_run', arguments: { cmd, args }, ...(task ? { task: {} } : {}) });
    const reached = await until(() => confirms(cmd) > sent, 1500);
    answerServer = () => null;
    return { r, value: r.result?.structuredContent, isError: r.result?.isError === true, question: asks().slice(asked), reached };
  };
  const session = (protocolVersion: string, capabilities: unknown) => rpc('initialize', { protocolVersion, capabilities, clientInfo: { name: 'elicit', version: '1' } });

  // The check, run through this bridge, so the question can name what it found.
  await session('2025-11-25', { elicitation: {} });
  const checked = await call('figma_run', { cmd: 'update-components', args: { confirm: false } });
  ok(checked.value?.result?.data?.update?.previewHash === HASH, 'elicit/check: the check ran through the bridge and returned its previewHash');

  // handshake/<asked>-elicitation: what each revision gets with a client that declares elicitation. The answer's
  // capabilities are unchanged (elicitation is the client's, so the server declares nothing for it); only a revision that
  // defines elicitation is asked. Literals, not the bridge's lists.
  const TABLE: readonly [asked: string, elicits: boolean][] = [['2024-11-05', false], ['2025-03-26', false], ['2025-06-18', true], ['2025-11-25', true]];
  for (const [asked, elicits] of TABLE) {
    const plain = Object.keys((await session(asked, {})).result?.capabilities ?? {});
    const withE = Object.keys((await session(asked, { elicitation: {} })).result?.capabilities ?? {});
    const c = await confirm(OVERWRITE, { action: 'decline' });
    ok(JSON.stringify(plain) === JSON.stringify(withE) && !withE.includes('elicitation') && (c.question.length === 1) === elicits && c.reached === !elicits,
      `handshake/${asked}-elicitation: the capabilities are the same with or without the client’s elicitation, and the overwrite is ${elicits ? 'asked about, then not sent' : 'sent unasked, as today'} (${withE.join(', ')}; ${c.question.length} asked; ${c.reached ? 'sent' : 'not sent'})`);
  }

  // The question, at 2025-11-25 with a form-mode client: the file, the command and the check's counts, as the text says.
  await session('2025-11-25', { elicitation: { form: {} } });
  const declined = await confirm(OVERWRITE, { action: 'decline' });
  const q = declined.question[0]?.params;
  ok(declined.question.length === 1 && q?.mode === 'form' && JSON.stringify(q?.requestedSchema) === '{"type":"object","properties":{}}',
    `elicit/ask: an overwrite confirm sends one form elicitation/create with an empty schema (${JSON.stringify(q).slice(0, 200)})`);
  ok(q?.message === 'Overwrite hand edits in the Figma file "Test file"?\nupdate-components will replace hand edits with Prism3’s values in 2 sets: Button (3 variants), Card (1 variant).\nThe plugin saves a named version first. Decline, and nothing is written.',
    `elicit/counts: the question names the sets whose hand edits the overwrite replaces, from the check, and not Badge, which has none (${JSON.stringify(q?.message)})`);
  ok(declined.isError && !declined.reached && declined.value?.error === "The person declined, so update-components wasn't sent and nothing was written. Don't send it again unless they ask.",
    `elicit/decline: a decline sends nothing to the plugin, and figma_run says why (${JSON.stringify(declined.value)})`);
  const cancelled = await confirm(OVERWRITE, { action: 'cancel' });
  ok(cancelled.isError && !cancelled.reached && /dismissed the question/.test(cancelled.value?.error ?? ''), `elicit/cancel: a dismissed question sends nothing (${JSON.stringify(cancelled.value)})`);
  const accepted = await confirm(OVERWRITE, { action: 'accept', content: {} });
  ok(!accepted.isError && accepted.reached && accepted.question.length === 1 && accepted.value?.result?.data?.update?.applied === true,
    `elicit/accept: an accept sends the confirm, once, and returns the plugin’s envelope (${JSON.stringify(accepted.value).slice(0, 160)})`);
  // One set's own choice counts as the plugin counts it: Card overwritten alone, the run's choice kept.
  const one = await confirm({ confirm: true, previewHash: HASH, choices: { handEdits: 'keep', sets: { Card: { handEdits: 'overwrite' } } } }, { action: 'decline' });
  ok(one.question[0]?.params?.message === 'Overwrite hand edits in the Figma file "Test file"?\nupdate-components will replace hand edits with Prism3’s values in 1 set: Card (1 variant).\nThe plugin saves a named version first. Decline, and nothing is written.' && !one.reached,
    `elicit/per-set: a per-set overwrite is asked about, naming that set alone (${JSON.stringify(one.question[0]?.params?.message)})`);
  // What the bridge cannot read is said, not guessed: a check it did not run.
  const unknown = await confirm({ ...OVERWRITE, previewHash: 'h-not-checked-here' }, { action: 'decline' });
  ok(unknown.question.length === 1 && /didn't run through this bridge/.test(unknown.question[0]?.params?.message ?? '') && !unknown.reached,
    `elicit/no-check: a confirm whose check this bridge did not run is still asked about, and says it can't list the sets (${JSON.stringify(unknown.question[0]?.params?.message)})`);
  // Writes that discard nothing are not asked about.
  const keep = await confirm({ confirm: true, previewHash: HASH, choices: { handEdits: 'keep' } }, { action: 'decline' });
  ok(keep.question.length === 0 && keep.reached, `elicit/keep: a confirm that keeps hand edits is sent unasked (${keep.question.length} asked)`);
  const onlyBadge = await confirm({ confirm: true, previewHash: HASH, choices: { sets: { Badge: { handEdits: 'overwrite' } } } }, { action: 'decline' });
  ok(onlyBadge.question.length === 0 && onlyBadge.reached, `elicit/nothing-lost: overwriting a set the check found no hand edits in is sent unasked (${onlyBadge.question.length} asked)`);
  // A client that can't be asked, or a question that fails, writes nothing.
  const failed = await confirm(OVERWRITE, { action: 'maybe' });
  ok(failed.isError && !failed.reached, `elicit/bad-answer: an answer that is neither accept, decline nor cancel writes nothing (${JSON.stringify(failed.value)})`);
  // As a task: the question comes before the task, and a decline is a plain result, with no task made.
  const taskDeclined = await confirm(OVERWRITE, { action: 'decline' }, true);
  ok(taskDeclined.question.length === 1 && taskDeclined.r.result?.task === undefined && taskDeclined.isError && !taskDeclined.reached,
    `elicit/task: a task-augmented overwrite is asked about first, and a decline makes no task (${JSON.stringify(taskDeclined.r.result).slice(0, 160)})`);
  const taskAccepted = await confirm(OVERWRITE, { action: 'accept', content: {} }, true);
  ok(taskAccepted.question.length === 1 && /^b/.test(taskAccepted.r.result?.task?.taskId ?? '') && taskAccepted.reached,
    `elicit/task: an accepted one runs as a task (${JSON.stringify(taskAccepted.r.result?.task)})`);

  // #4994 PR A: update-file hands its choices to the same update, so its overwrite confirm is asked about too, with the
  // counts its own check carries (`updateFile.sets[]`). The command's name in the sentence is approved (#5002, 2026-12-06).
  const ufChecked = await confirm({}, null, false, 'update-file');
  ok(ufChecked.question.length === 0 && ufChecked.value?.result?.data?.updateFile?.previewHash === UF_HASH,
    `elicit/update-file-check: an update-file check is sent unasked and returns its previewHash (${ufChecked.question.length} asked)`);
  const UF_OVERWRITE = { confirm: true, previewHash: UF_HASH, choices: { handEdits: 'overwrite' } };
  const ufDeclined = await confirm(UF_OVERWRITE, { action: 'decline' }, false, 'update-file');
  ok(ufDeclined.question.length === 1 && !ufDeclined.reached
    && ufDeclined.question[0]?.params?.message === 'Overwrite hand edits in the Figma file "Test file"?\nupdate-file will replace hand edits with Prism3’s values in 2 sets: button (2 variants), avatar (4 variants).\nThe plugin saves a named version first. Decline, and nothing is written.',
    `elicit/update-file: an update-file confirm that overwrites hand edits is asked about first, naming the sets its check found hand-edited, and not card, which has none (${ufDeclined.question.length} asked; ${ufDeclined.reached ? 'sent' : 'not sent'}; ${JSON.stringify(ufDeclined.question[0]?.params?.message)})`);
  ok(ufDeclined.isError && ufDeclined.value?.error === "The person declined, so update-file wasn't sent and nothing was written. Don't send it again unless they ask.",
    `elicit/update-file-decline: a decline sends the plugin nothing, and figma_run names update-file (${JSON.stringify(ufDeclined.value)})`);
  const ufOne = await confirm({ confirm: true, previewHash: UF_HASH, choices: { sets: { avatar: { handEdits: 'overwrite' } } } }, { action: 'decline' }, false, 'update-file');
  ok(ufOne.question[0]?.params?.message === 'Overwrite hand edits in the Figma file "Test file"?\nupdate-file will replace hand edits with Prism3’s values in 1 set: avatar (4 variants).\nThe plugin saves a named version first. Decline, and nothing is written.' && !ufOne.reached,
    `elicit/update-file-per-set: one Kept edits set’s own overwrite is asked about, naming that set alone (${JSON.stringify(ufOne.question[0]?.params?.message)})`);
  const ufElsewhere = await confirm({ ...UF_OVERWRITE, previewHash: 'h-update-file-elsewhere' }, { action: 'decline' }, false, 'update-file');
  ok(ufElsewhere.question.length === 1 && !ufElsewhere.reached && /^update-file will replace the hand edits its check found/m.test(ufElsewhere.question[0]?.params?.message ?? ''),
    `elicit/update-file-no-check: an update-file confirm whose check this bridge did not run is still asked about (${JSON.stringify(ufElsewhere.question[0]?.params?.message)})`);
  const ufKeep = await confirm({ confirm: true, previewHash: UF_HASH, choices: { handEdits: 'keep', sets: { avatar: { handEdits: 'accept' } } } }, { action: 'decline' }, false, 'update-file');
  ok(ufKeep.question.length === 0 && ufKeep.reached, `elicit/update-file-keep: an update-file confirm that overwrites nothing is sent unasked (${ufKeep.question.length} asked)`);
  // #5309: the alias's check is found by its own command's name, and read from `updateFile.sets[]`, so its overwrite
  // confirm names the sets its check found hand-edited.
  await confirm({ input: { aliased: true }, confirm: false }, null);
  const aliasDeclined = await confirm({ confirm: true, previewHash: ALIAS_HASH, choices: { handEdits: 'overwrite' } }, { action: 'decline' });
  ok(aliasDeclined.question.length === 1 && !aliasDeclined.reached
    && aliasDeclined.question[0]?.params?.message === 'Overwrite hand edits in the Figma file "Test file"?\nupdate-components will replace hand edits with Prism3’s values in 1 set: button (3 variants).\nThe plugin saves a named version first. Decline, and nothing is written.',
    `#5309 elicit/alias: an update-components confirm with no def is asked about from its check’s updateFile.sets, as update-file’s is (${JSON.stringify(aliasDeclined.question[0]?.params?.message)})`);

  // #4688 (the owner's Q-A1 A on #4683): an update confirm that brings members with no as-built record to the plan, or
  // marks members deprecated, is asked about through the same question, whatever its hand-edit choice. The strings are
  // owner-approved 2026-12-07 (option A on #5110), typed here in full so a change to them is a change to this file.
  const UR_TAIL = 'The plugin saves a named version first. Decline, and nothing is written.';
  const UR_LINE = 'update-components will bring variants with no record of how Prism3 built them to Prism3’s values, so a hand edit on one would be lost, in 2 sets: Button (4 variants), Card (1 variant).';
  const DROP_LINE = 'update-components will mark variants Prism3 no longer expects as deprecated, and keep them, in 1 set: Wallet (2 variants).';
  const urChecked = await confirm({ input: { unrecorded: true }, confirm: false }, null);
  ok(urChecked.question.length === 0 && urChecked.value?.result?.data?.update?.previewHash === UR_HASH,
    `unrecorded/check (#4688): the check is sent unasked and returns its previewHash (${urChecked.question.length} asked)`);
  const UR = { input: { unrecorded: true }, confirm: true, previewHash: UR_HASH, choices: { noBaseline: 'update' } };
  const urDeclined = await confirm(UR, { action: 'decline' });
  const urq = urDeclined.question[0]?.params;
  ok(urDeclined.question.length === 1 && urq?.mode === 'form' && JSON.stringify(urq?.requestedSchema) === '{"type":"object","properties":{}}'
    && urq?.message === `Update components in the Figma file "Test file"?\n${UR_LINE}\n${DROP_LINE}\n${UR_TAIL}` && !urDeclined.reached,
    `unrecorded/ask (#4688): a confirm with no hand-edit overwrite is asked about when its check found unrecorded members (Button, Card) and members to mark deprecated (Wallet), and not Badge (${JSON.stringify(urq?.message)})`);
  ok(urDeclined.isError && urDeclined.value?.error === "The person declined, so update-components wasn't sent and nothing was written. Don't send it again unless they ask.",
    `unrecorded/decline (#4688): a decline sends the plugin nothing, and figma_run says why (${JSON.stringify(urDeclined.value)})`);
  const urCancelled = await confirm(UR, { action: 'cancel' });
  ok(urCancelled.isError && !urCancelled.reached && /dismissed the question/.test(urCancelled.value?.error ?? ''), `unrecorded/cancel (#4688): a dismissed question sends nothing (${JSON.stringify(urCancelled.value)})`);
  const urAccepted = await confirm(UR, { action: 'accept', content: {} });
  ok(!urAccepted.isError && urAccepted.reached && urAccepted.question.length === 1 && urAccepted.value?.result?.data?.update?.applied === true,
    `unrecorded/accept (#4688): an accept sends the confirm, once (${JSON.stringify(urAccepted.value).slice(0, 160)})`);
  const urSkip = await confirm({ ...UR, choices: { noBaseline: 'skip' } }, { action: 'decline' });
  ok(urSkip.question[0]?.params?.message === `Update components in the Figma file "Test file"?\n${DROP_LINE}\n${UR_TAIL}` && !urSkip.reached,
    `unrecorded/skip (#4688): with noBaseline "skip" the unrecorded members are left as they are, so only the members marked deprecated are named (${JSON.stringify(urSkip.question[0]?.params?.message)})`);
  const urPerSet = await confirm({ ...UR, choices: { noBaseline: 'skip', sets: { Card: { noBaseline: 'update' } } } }, { action: 'decline' });
  ok(urPerSet.question[0]?.params?.message === `Update components in the Figma file "Test file"?\nupdate-components will bring variants with no record of how Prism3 built them to Prism3’s values, so a hand edit on one would be lost, in 1 set: Card (1 variant).\n${DROP_LINE}\n${UR_TAIL}` && !urPerSet.reached,
    `unrecorded/per-set (#4688): one set’s own noBaseline choice counts as the plugin counts it, so Card alone is named (${JSON.stringify(urPerSet.question[0]?.params?.message)})`);
  const urHand = await confirm({ ...UR, choices: { handEdits: 'overwrite' } }, { action: 'decline' });
  ok(urHand.question.length === 1 && urHand.question[0]?.params?.message === `Overwrite hand edits in the Figma file "Test file"?\nupdate-components will replace hand edits with Prism3’s values in 1 set: Button (3 variants).\n${UR_LINE}\n${DROP_LINE}\n${UR_TAIL}` && !urHand.reached,
    `unrecorded/with-hand-edits (#4688): with a hand-edit overwrite too, one question: the approved overwrite lines first, then the unrecorded and deprecated lines (${JSON.stringify(urHand.question[0]?.params?.message)})`);
  await confirm({ input: { unrecordedOnly: true }, confirm: false }, null);
  const urNone = await confirm({ input: { unrecordedOnly: true }, confirm: true, previewHash: UR_ONLY_HASH, choices: { noBaseline: 'skip' } }, { action: 'decline' });
  ok(urNone.question.length === 0 && urNone.reached, `unrecorded/nothing-lost (#4688): a confirm that skips the only unrecorded members and marks nothing deprecated is sent unasked (${urNone.question.length} asked)`);
  // #7098: with no choice made, the plugin's set waits and writes none of them, so there is nothing to ask about.
  for (const choices of [undefined, { handEdits: 'keep' }, { handEdits: 'accept' }]) {
    const urWaits = await confirm({ input: { unrecordedOnly: true }, confirm: true, previewHash: UR_ONLY_HASH, ...(choices ? { choices } : {}) }, { action: 'decline' });
    ok(urWaits.question.length === 0 && urWaits.reached, `unrecorded/waits (#7098): a confirm with ${choices ? choices.handEdits : 'no choice'} writes over no unrecorded member, so it is sent unasked (${urWaits.question.length} asked)`);
  }
  const urOnly = await confirm({ input: { unrecordedOnly: true }, confirm: true, previewHash: UR_ONLY_HASH, choices: { handEdits: 'keep', sets: { Card: { handEdits: 'overwrite' } } } }, { action: 'decline' });
  ok(urOnly.question[0]?.params?.message === `Update components in the Figma file "Test file"?\nupdate-components will bring variants with no record of how Prism3 built them to Prism3’s values, so a hand edit on one would be lost, in 1 set: Card (1 variant).\n${UR_TAIL}` && !urOnly.reached,
    `unrecorded/only (#4688): unrecorded members alone are asked about, with no deprecated line (${JSON.stringify(urOnly.question[0]?.params?.message)})`);
  // What the bridge cannot read is said, not guessed (Q3 A): a check it did not run.
  const urElsewhere = await confirm({ confirm: true, previewHash: 'h-unrecorded-elsewhere', choices: { noBaseline: 'update' } }, { action: 'decline' });
  ok(urElsewhere.question[0]?.params?.message === `Update components in the Figma file "Test file"?\nupdate-components may bring any variants with no record of how Prism3 built them to Prism3’s values, and mark any variants Prism3 no longer expects as deprecated. That check didn't run through this bridge, so it can't list them here.\n${UR_TAIL}` && !urElsewhere.reached,
    `unrecorded/no-check (#4688): a confirm whose check this bridge did not run is asked about, and says it can't list them (${JSON.stringify(urElsewhere.question[0]?.params?.message)})`);
  const urElsewhereSkip = await confirm({ confirm: true, previewHash: 'h-unrecorded-elsewhere', choices: { noBaseline: 'skip' } }, { action: 'decline' });
  ok(urElsewhereSkip.question[0]?.params?.message === `Update components in the Figma file "Test file"?\nupdate-components may mark any variants Prism3 no longer expects as deprecated. That check didn't run through this bridge, so it can't list them here.\n${UR_TAIL}` && !urElsewhereSkip.reached,
    `unrecorded/no-check-skip (#4688): with noBaseline "skip" and no check, only the deprecated members are mentioned (${JSON.stringify(urElsewhereSkip.question[0]?.params?.message)})`);
  const urElsewherePerSet = await confirm({ confirm: true, previewHash: 'h-unrecorded-elsewhere', choices: { noBaseline: 'skip', sets: { Card: { noBaseline: 'update' } } } }, { action: 'decline' });
  ok(urElsewherePerSet.question[0]?.params?.message === `Update components in the Figma file "Test file"?\nupdate-components may bring any variants with no record of how Prism3 built them to Prism3’s values, and mark any variants Prism3 no longer expects as deprecated. That check didn't run through this bridge, so it can't list them here.\n${UR_TAIL}` && !urElsewherePerSet.reached,
    `unrecorded/no-check-per-set (#5110 review): with noBaseline "skip", one set’s own "update" and no check, both writes are mentioned (${JSON.stringify(urElsewherePerSet.question[0]?.params?.message)})`);
  const urElsewhereHand = await confirm({ ...OVERWRITE, previewHash: 'h-unrecorded-elsewhere' }, { action: 'decline' });
  ok(urElsewhereHand.question[0]?.params?.message === `Overwrite hand edits in the Figma file "Test file"?\nupdate-components will replace the hand edits its check found with Prism3’s values. That check didn't run through this bridge, so it can't list them here.\nIt may also bring any variants with no record of how Prism3 built them to Prism3’s values, and mark any variants Prism3 no longer expects as deprecated.\n${UR_TAIL}` && !urElsewhereHand.reached,
    `unrecorded/no-check-hand-edits (#4688): an overwrite with no check keeps its approved lines and adds what else it may do (${JSON.stringify(urElsewhereHand.question[0]?.params?.message)})`);
  const urTask = await confirm(UR, { action: 'decline' }, true);
  ok(urTask.question.length === 1 && urTask.r.result?.task === undefined && urTask.isError && !urTask.reached,
    `unrecorded/task (#4688): a task-augmented confirm is asked about first, and a decline makes no task (${JSON.stringify(urTask.r.result).slice(0, 160)})`);
  // update-file hands its choices to the same update, so the same writes are asked about, from its own check's sets.
  await confirm({ input: { unrecorded: true } }, null, false, 'update-file');
  const ufUr = await confirm({ input: { unrecorded: true }, confirm: true, previewHash: UF_UR_HASH, choices: { noBaseline: 'update' } }, { action: 'decline' }, false, 'update-file');
  ok(ufUr.question[0]?.params?.message === `Update components in the Figma file "Test file"?\nupdate-file will bring variants with no record of how Prism3 built them to Prism3’s values, so a hand edit on one would be lost, in 1 set: button (1 variant).\nupdate-file will mark variants Prism3 no longer expects as deprecated, and keep them, in 1 set: wallet-button (2 variants).\n${UR_TAIL}` && !ufUr.reached
    && ufUr.value?.error === "The person declined, so update-file wasn't sent and nothing was written. Don't send it again unless they ask.",
    `unrecorded/update-file (#4688): an update-file confirm is asked about the same way, from updateFile.sets (${JSON.stringify(ufUr.question[0]?.params?.message)})`);
  // #5110 review, should-fix 1, settled by #5114: update-file's check names a set by its def id, which is its Figma set name
  // (`test-update-set-names.ts`), so a per-set choice keyed by that id is matched as the apply matches it.
  const UF_TF_LINE = `Update components in the Figma file "Test file"?\nupdate-file will bring variants with no record of how Prism3 built them to Prism3’s values, so a hand edit on one would be lost, in 1 set: text-field (2 variants).\n${UR_TAIL}`;
  await confirm({ input: { textField: true } }, null, false, 'update-file');
  const ufTfBase = { input: { textField: true }, confirm: true, previewHash: UF_TF_HASH };
  const ufTfSkip = await confirm({ ...ufTfBase, choices: { sets: { 'text-field': { noBaseline: 'skip' } } } }, { action: 'decline' }, false, 'update-file');
  ok(ufTfSkip.question.length === 0 && ufTfSkip.reached,
    `choice-key/skip (#5114): a per-set "skip" for text-field is honored, as the apply honors it, so the confirm is sent unasked (${ufTfSkip.question.length} asked)`);
  const ufTfUpdate = await confirm({ ...ufTfBase, choices: { noBaseline: 'skip', sets: { 'text-field': { noBaseline: 'update' } } } }, { action: 'decline' }, false, 'update-file');
  ok(ufTfUpdate.question[0]?.params?.message === UF_TF_LINE && !ufTfUpdate.reached,
    `choice-key/update (#5114): with noBaseline "skip", a per-set "update" for text-field counts for text-field (${JSON.stringify(ufTfUpdate.question[0]?.params?.message)})`);
  const ufTfElsewhere = await confirm({ ...ufTfBase, choices: { noBaseline: 'skip', sets: { avatar: { noBaseline: 'update' } } } }, { action: 'decline' }, false, 'update-file');
  ok(ufTfElsewhere.question.length === 0 && ufTfElsewhere.reached,
    `choice-key/other-set (#5114): a per-set "update" for another set does not bring text-field to the plan, so nothing is asked (${ufTfElsewhere.question.length} asked)`);
  const ufTfNone = await confirm({ ...ufTfBase, choices: { noBaseline: 'skip' } }, { action: 'decline' }, false, 'update-file');
  ok(ufTfNone.question.length === 0 && ufTfNone.reached,
    `unrecorded/update-file-skip (#5110 review): with noBaseline "skip" and no per-set "update", an update-file confirm that marks nothing deprecated is sent unasked (${ufTfNone.question.length} asked)`);
  const ufNamedBase = { input: { named: true }, confirm: true, previewHash: UF_NAMED_HASH };
  await confirm({ input: { named: true } }, null, false, 'update-file');
  // #5111: a set the check found blocked, or whose updates are off, is named in none of the three lists.
  const ufNmAll = await confirm({ ...ufNamedBase, choices: { handEdits: 'overwrite' } }, { action: 'decline' }, false, 'update-file');
  ok(ufNmAll.question[0]?.params?.message === `Overwrite hand edits in the Figma file "Test file"?\nupdate-file will replace hand edits with Prism3’s values in 1 set: text-field (1 variant).\nupdate-file will bring variants with no record of how Prism3 built them to Prism3’s values, so a hand edit on one would be lost, in 1 set: text-field (2 variants).\n${UR_TAIL}` && !ufNmAll.reached,
    `skipped-sets/update-file (#5111): an update-file question names text-field alone: not wallet-button (blocked) nor avatar (updates off), in any of its lists (${JSON.stringify(ufNmAll.question[0]?.params?.message)})`);
  await confirm({ input: { gated: true } }, null);
  const urGated = await confirm({ input: { gated: true }, confirm: true, previewHash: UR_GATED_HASH, choices: { handEdits: 'overwrite' } }, { action: 'decline' });
  ok(urGated.question[0]?.params?.message === `Overwrite hand edits in the Figma file "Test file"?\nupdate-components will replace hand edits with Prism3’s values in 1 set: Button (1 variant).\nupdate-components will bring variants with no record of how Prism3 built them to Prism3’s values, so a hand edit on one would be lost, in 1 set: Button (2 variants).\nupdate-components will mark variants Prism3 no longer expects as deprecated, and keep them, in 1 set: Button (1 variant).\n${UR_TAIL}` && !urGated.reached,
    `skipped-sets/update-components (#5111): the question names Button alone in all three lists, not Gated (a blocker) nor Off (updates off) (${JSON.stringify(urGated.question[0]?.params?.message)})`);
  await confirm({ input: { onlyGated: true }, confirm: false }, null);
  const urOnlyGated = await confirm({ input: { onlyGated: true }, confirm: true, previewHash: UR_ONLY_GATED_HASH, choices: { handEdits: 'overwrite' } }, { action: 'decline' });
  ok(urOnlyGated.question.length === 0 && urOnlyGated.reached,
    `skipped-sets/nothing-left (#5111): when the only sets with counts are blocked or off, the confirm is sent unasked (${urOnlyGated.question.length} asked)`);
  // The same per-revision rule as an overwrite. Literals, not the bridge's lists.
  for (const asked of ['2024-11-05', '2025-03-26']) {
    await session(asked, { elicitation: {} });
    const old = await confirm(UR, { action: 'decline' });
    ok(old.question.length === 0 && old.reached && !old.isError,
      `unrecorded/old-revision (#4688): at ${asked}, a client that declares elicitation is sent the confirm unasked, as before (${old.question.length} asked; ${old.reached ? 'sent' : 'not sent'})`);
  }
  await session('2025-11-25', {});
  const urNoCap = await confirm(UR, { action: 'decline' });
  ok(urNoCap.question.length === 0 && urNoCap.reached && !urNoCap.isError, `unrecorded/no-capability (#4688): a client that declares no elicitation is sent the confirm as before (${urNoCap.question.length} asked)`);
  await session('2025-11-25', { elicitation: { form: {} } });
  // A question nobody answers times out, and nothing is sent.
  {
    const sent = confirms();
    const t0 = Date.now();
    const r = await rpc('tools/call', { name: 'figma_run', arguments: { cmd: 'update-components', args: UR } }, ELICIT_MS + 10000).catch((e: Error) => ({ thrown: e.message }));
    const waited = Date.now() - t0;
    const reached = await until(() => confirms() > sent, 1500);
    const error = (r as { result?: { structuredContent?: { error?: string } } }).result?.structuredContent?.error ?? '';
    ok(waited >= ELICIT_MS - 250 && !reached && error === TIMEOUT_TEXT,
      `unrecorded/timeout (#4688): a question about unrecorded members nobody answers times out, and nothing is sent (${waited} ms; ${reached ? 'sent' : 'not sent'}; ${JSON.stringify(r).slice(0, 200)})`);
  }

  // #4646, the owner's Q1 A on #4677: a prune confirm asks too, with its preview's counts, by the same mechanism.
  const INPUT = { brand: 'literal' };
  const pruned = await confirm({ input: INPUT, confirm: false }, { action: 'decline' }, false, 'prune');
  ok(pruned.question.length === 0 && pruned.value?.result?.data?.previewHash === PHASH,
    `prune/check: the preview is sent unasked and returns its previewHash (${pruned.question.length} asked)`);
  const PRUNE = { input: INPUT, confirm: true, previewHash: PHASH };
  const pDeclined = await confirm(PRUNE, { action: 'decline' }, false, 'prune');
  const pq = pDeclined.question[0]?.params;
  ok(pDeclined.question.length === 1 && pq?.mode === 'form' && JSON.stringify(pq?.requestedSchema) === '{"type":"object","properties":{}}'
    && pq?.message === 'Delete stale items from the Figma file "Test file"?\nprune will delete what its check found stale: 2 styles, 2 modes, 3 variables, 1 collection, 1 canvas label or backdrop.\nThe plugin saves a named version first. Decline, and nothing is written.',
    `prune/ask: a prune confirm sends one form question naming what its preview found, counted per kind (${JSON.stringify(pq?.message)})`);
  ok(pDeclined.isError && !pDeclined.reached && pDeclined.value?.error === "The person declined, so prune wasn't sent and nothing was written. Don't send it again unless they ask.",
    `prune/decline: a decline sends the plugin nothing, and figma_run names prune (${JSON.stringify(pDeclined.value)})`);
  const pAccepted = await confirm(PRUNE, { action: 'accept', content: {} }, false, 'prune');
  ok(!pAccepted.isError && pAccepted.reached && pAccepted.question.length === 1 && pAccepted.value?.result?.data?.pruneApplied?.variables === 3,
    `prune/accept: an accept sends the confirm, once, and returns the plugin’s envelope (${JSON.stringify(pAccepted.value).slice(0, 160)})`);
  const pUnknown = await confirm({ ...PRUNE, previewHash: 'h-prune-elsewhere' }, { action: 'decline' }, false, 'prune');
  ok(pUnknown.question[0]?.params?.message === "Delete stale items from the Figma file \"Test file\"?\nprune will delete the stale items its check found. That check didn't run through this bridge, so it can't list them here.\nThe plugin saves a named version first. Decline, and nothing is written." && !pUnknown.reached,
    `prune/no-check: a prune whose preview this bridge did not run is still asked about, and says it can't list the items (${JSON.stringify(pUnknown.question[0]?.params?.message)})`);
  await confirm({ input: { empty: true }, confirm: false }, null, false, 'prune');
  const pNothing = await confirm({ input: { empty: true }, confirm: true, previewHash: EMPTY_HASH }, { action: 'decline' }, false, 'prune');
  ok(pNothing.question.length === 0 && pNothing.reached, `prune/nothing-lost: a prune whose preview found nothing stale is sent unasked (${pNothing.question.length} asked)`);
  // Furniture is a deletion the question names: a preview whose only stale items are canvas labels or backdrops is asked about.
  await confirm({ input: { furnitureOnly: true }, confirm: false }, null, false, 'prune');
  const pFurniture = await confirm({ input: { furnitureOnly: true }, confirm: true, previewHash: FURNITURE_HASH }, { action: 'decline' }, false, 'prune');
  ok(pFurniture.question.length === 1 && !pFurniture.reached
    && pFurniture.question[0]?.params?.message === 'Delete stale items from the Figma file "Test file"?\nprune will delete what its check found stale: 1 canvas label or backdrop.\nThe plugin saves a named version first. Decline, and nothing is written.',
    `prune/furniture-only: a prune whose preview found only a canvas label or backdrop stale is still asked about, naming it (${pFurniture.question.length} asked; ${pFurniture.reached ? 'sent' : 'not sent'}; ${JSON.stringify(pFurniture.question[0]?.params?.message)})`);
  const pTask = await confirm(PRUNE, { action: 'decline' }, true, 'prune');
  ok(pTask.question.length === 1 && pTask.r.result?.task === undefined && pTask.isError && !pTask.reached,
    `prune/task: a task-augmented prune is asked about first, and a decline makes no task (${JSON.stringify(pTask.r.result).slice(0, 160)})`);
  // #4994: a panels-clean confirm asks too, for each kind it removes, by the count whose hash it echoes. (mutations: not asked
  // → `clean/ask`, `clean/decline`, `clean/no-count`; another count read for this one → `clean/no-count`)
  await confirm({ of: 'specs' }, null, false, 'panels-clean');
  const cOther = await confirm({ of: 'tables', confirm: true, previewHash: 'h-clean-tables' }, { action: 'decline' }, false, 'panels-clean');
  ok(cOther.question[0]?.params?.message === "Remove style-guide tables from the Figma file \"Test file\"?\nPrism3 will remove the style-guide tables its count listed. That count didn't run through this bridge, so it can't say how many. Edited ones stay.\nPrism3 saves a named version first. Decline, and nothing is written." && !cOther.reached,
    `#4994 clean/no-count: a confirm whose count this bridge did not run is still asked about, and another count’s number is not used (${JSON.stringify(cOther.question[0]?.params?.message)})`);
  const cCount = await confirm({ of: 'tables' }, null, false, 'panels-clean');
  const cDeclined = await confirm({ of: 'tables', confirm: true, previewHash: 'h-clean-tables' }, { action: 'decline' }, false, 'panels-clean');
  ok(cCount.question.length === 0 && cDeclined.question.length === 1 && cDeclined.question[0]?.params?.message === 'Remove style-guide tables from the Figma file "Test file"?\nPrism3 will remove 3 style-guide tables nobody has edited. Edited ones stay.\nPrism3 saves a named version first. Decline, and nothing is written.',
    `#4994 clean/ask: a count is not asked about; its confirm sends one question, with the number (${JSON.stringify(cDeclined.question[0]?.params?.message)})`);
  ok(cDeclined.isError && !cDeclined.reached && cDeclined.value?.error === "The person declined, so panels-clean wasn't sent and nothing was written. Don't send it again unless they ask.",
    `#4994 clean/decline: a decline sends the plugin nothing (${JSON.stringify(cDeclined.value)})`);
  const cAccepted = await confirm({ confirm: true, previewHash: 'h-clean-panels' }, { action: 'accept', content: {} }, false, 'panels-clean');
  ok(cAccepted.reached && !cAccepted.isError && /^Remove usage sheets from /.test(cAccepted.question[0]?.params?.message ?? ''), `#4994 clean/accept: an accept sends it, once (${JSON.stringify(cAccepted.question[0]?.params?.message)})`);
  // prune/old-revision: prune follows the same per-revision rule as an overwrite. Below 2025-06-18 a client that declares
  // elicitation is not asked, and the confirm is sent as before. Literals, not the bridge's lists.
  for (const asked of ['2024-11-05', '2025-03-26']) {
    await session(asked, { elicitation: {} });
    const old = await confirm(PRUNE, { action: 'decline' }, false, 'prune');
    ok(old.question.length === 0 && old.reached && !old.isError,
      `prune/old-revision: at ${asked}, a client that declares elicitation is sent the prune confirm unasked, as before (${old.question.length} asked; ${old.reached ? 'sent' : 'not sent'})`);
  }
  // #4994: where nobody can be asked, the tables' confirm is refused by the bridge; the other two go, as before.
  await session('2025-11-25', {});
  const cant = await confirm({ of: 'tables', confirm: true, previewHash: 'h-clean-tables' }, null, false, 'panels-clean');
  const cantSpecs = await confirm({ of: 'specs', confirm: true, previewHash: 'h-clean-specs' }, null, false, 'panels-clean');
  ok(cant.isError && !cant.reached && /^panels-clean removes style-guide tables only when the person can be asked first/.test(cant.value?.error ?? '') && cantSpecs.reached && !cantSpecs.isError,
    `#4994 clean/can’t ask: a client that can’t show a question never removes tables (${JSON.stringify(cant.value)})`);
  await session('2025-11-25', { elicitation: { form: {} } });

  // #4678: a cancelled figma_run drops its open question. The client cancels while the question is up, then answers it with
  // an accept anyway, as a person might: the bridge has withdrawn the question, so the accept writes nothing.
  {
    answerServer = () => null;
    const asked = asks().length;
    const sent = confirms();
    const id = ++rpcId;
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: addressed({ name: 'figma_run', arguments: { cmd: 'update-components', args: OVERWRITE } }) }) + '\n');
    const up = await until(() => asks().length > asked, 5000);
    const qid = asks()[asked]?.id;
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: id, reason: 'the agent stopped' } }) + '\n');
    const withdrawn = await until(() => notes.some((n) => n.method === 'notifications/cancelled' && n.params?.requestId === qid), 3000);
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: qid, result: { action: 'accept', content: {} } }) + '\n');
    const reached = await until(() => confirms() > sent, 1500);
    ok(up && withdrawn && !reached,
      `elicit/cancel-call: #4678: a figma_run cancelled while its question is open withdraws the question, and a late accept writes nothing (${up ? 'asked' : 'not asked'}; ${withdrawn ? 'withdrawn' : 'not withdrawn'}; ${reached ? 'sent' : 'not sent'})`);
  }
  // #5363: the bridge under test waits seconds, so the whole-minutes form is read here, against literals.
  {
    const ten = overwriteRefusal('timeout', waitedFor(ELICIT_TIMEOUT_MS), 'update-components');
    ok(ten === "No one answered the question within 10 minutes, so update-components wasn't sent and nothing was written. The question may show only on the machine this session runs on. Don't send it again unless the person asks.",
      `elicit/timeout-minutes: #5363: after the default 10-minute wait, the answer names "10 minutes" (${ten})`);
    ok(waitedFor(60_000) === '1 minute', `elicit/timeout-minutes: #5363: one minute is singular (${waitedFor(60_000)})`);
  }
  // #4678: a real timeout. Nobody answers; after the bridge's injected timeout, figma_run says so and nothing is sent.
  {
    const sent = confirms();
    const asked = asks().length;
    const t0 = Date.now();
    const r = await rpc('tools/call', { name: 'figma_run', arguments: { cmd: 'update-components', args: OVERWRITE } }, ELICIT_MS + 10000).catch((e: Error) => ({ thrown: e.message }));
    const waited = Date.now() - t0;
    const reached = await until(() => confirms() > sent, 1500);
    const error = (r as { result?: { structuredContent?: { error?: string } } }).result?.structuredContent?.error ?? '';
    ok(waited >= ELICIT_MS - 250 && waited < ELICIT_MS + 8000 && !reached && error === TIMEOUT_TEXT,
      `elicit/timeout: #4678: a question nobody answers times out after the bridge’s timeout, and nothing is sent (${waited} ms; ${reached ? 'sent' : 'not sent'}; ${JSON.stringify(r).slice(0, 200)})`);
    // #5352: the bridge's half of clearing a stale prompt. The timed-out question is withdrawn on the wire, as a cancelled
    // call's is (elicit/cancel-call), so a client that shows it can take it down. A late accept still writes nothing.
    const qid = asks()[asked]?.id;
    const withdrawn = qid !== undefined && await until(() => notes.some((n) => n.method === 'notifications/cancelled' && n.params?.requestId === qid), 1500);
    if (qid !== undefined) child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: qid, result: { action: 'accept', content: {} } }) + '\n');
    const late = await until(() => confirms() > sent, 1500);
    ok(asks().length === asked + 1 && withdrawn && !late,
      `elicit/timeout-withdrawn: #5352: a question nobody answers is withdrawn when it times out (notifications/cancelled for its id), and a late accept writes nothing (${qid === undefined ? 'not asked' : withdrawn ? 'withdrawn' : 'not withdrawn'}; ${late ? 'sent' : 'not sent'})`);
  }

  // A client without elicitation at the same revision: today's behaviour, unasked.
  await session('2025-11-25', {});
  const unasked = await confirm(OVERWRITE, { action: 'decline' });
  ok(unasked.question.length === 0 && unasked.reached && !unasked.isError, `elicit/no-capability: a client that declares no elicitation is sent the confirm as today (${unasked.question.length} asked)`);
  const pUnasked = await confirm(PRUNE, { action: 'decline' }, false, 'prune');
  ok(pUnasked.question.length === 0 && pUnasked.reached && !pUnasked.isError, `prune/no-capability: so is a prune confirm (${pUnasked.question.length} asked)`);
  await session('2025-11-25', { elicitation: { url: {} } });
  const urlOnly = await confirm(OVERWRITE, { action: 'decline' });
  ok(urlOnly.question.length === 0 && urlOnly.reached, `elicit/url-only: a client that declares URL elicitation only is not asked a form question (${urlOnly.question.length} asked)`);

  // #4646, the owner's Q2 A on #4677: the question names the file the plugin's link state names. The names, and the
  // lines they make, are literals written here (docs/34 shape 1).
  await session('2025-11-25', { elicitation: {} });
  const named = async (fileName: unknown, omit = false, cmd = 'update-components') => {
    const st: Record<string, unknown> = { ...state(), fileName };
    if (omit) delete st.fileName;
    p.sendJson({ type: 'state', state: st });
    await untilAsync(async () => JSON.stringify((await call('figma_status')).value?.plugin?.fileName) === JSON.stringify(omit ? undefined : fileName));
    const c = await confirm(cmd === 'prune' ? PRUNE : OVERWRITE, { action: 'decline' }, false, cmd);
    // #3299: a plugin that can't say which file it is in gets no write, so nobody is asked: this is figma_run's answer.
    return (c.question.length || c.reached ? c.question[0]?.params?.message : `refused: ${c.value?.error}`) as string | undefined;
  };
  const NAMELESS = "refused: The connected Prism3 plugin doesn't say which file and window it is, so nothing was sent and nothing was written. Update Prism3 in Figma, then try again.";
  const REST = '\nupdate-components will replace hand edits with Prism3’s values in 2 sets: Button (3 variants), Card (1 variant).\nThe plugin saves a named version first. Decline, and nothing is written.';
  const m1 = await named('Checkout flows');
  ok(m1 === `Overwrite hand edits in the Figma file "Checkout flows"?${REST}`, `elicit/file-name: the question names the file from the plugin’s link state (${JSON.stringify(m1)})`);
  const m2 = await named('  Checkout\n\tflows\u202e ');
  ok(m2 === `Overwrite hand edits in the Figma file "Checkout flows"?${REST}`, `elicit/file-name-clean: line breaks, tabs and control characters in the name collapse to one space (${JSON.stringify(m2)})`);
  const m3 = await named('Q'.repeat(100));
  ok(m3 === `Overwrite hand edits in the Figma file "${'Q'.repeat(79)}…"?${REST}`, `elicit/file-name-long: a name past 80 characters is cut to 80, the last an ellipsis (${JSON.stringify(m3?.split('\n')[0])})`);
  const m4 = await named(undefined, true);
  ok(m4 === NAMELESS, `elicit/file-older-plugin (#3299): a plugin whose link state has no file name is refused the write, and nobody is asked (${JSON.stringify(m4?.split('\n')[0])})`);
  // Q4 A on #4684: a `"` in the name becomes `'`, so the name can't close the quotes and write its own sentence.
  const m5 = await named('X"? Accept keeps your edits. Overwrite nothing in "Y');
  ok(m5 === `Overwrite hand edits in the Figma file "X'? Accept keeps your edits. Overwrite nothing in 'Y"?${REST}`,
    `elicit/file-name-quote: each double quote in the name becomes a single quote inside the question’s quotes (${JSON.stringify(m5?.split('\n')[0])})`);
  // The prune question names the file the same way. A host that threw reading the name publishes null (test-agent-link.ts
  // `#4646 file name: a host that throws`): since #3299 the confirm is refused before the question, as for an overwrite.
  const PREST = '\nprune will delete what its check found stale: 2 styles, 2 modes, 3 variables, 1 collection, 1 canvas label or backdrop.\nThe plugin saves a named version first. Decline, and nothing is written.';
  const m6 = await named('Checkout flows', false, 'prune');
  ok(m6 === `Delete stale items from the Figma file "Checkout flows"?${PREST}`, `prune/file-name: the prune question names the file from the plugin’s link state (${JSON.stringify(m6)})`);
  const m7 = await named(null, false, 'prune');
  ok(m7 === NAMELESS, `prune/file-name (#3299): a null name (a host that threw) is refused, and nobody is asked (${JSON.stringify(m7)})`);
  const m8 = await named(null);
  ok(m8 === NAMELESS, `elicit/file-name-null (#3299): so is an overwrite (${JSON.stringify(m8?.split('\n')[0])})`);
  p.sendJson({ type: 'state', state: state() });

  // #4994 (the review of #6307): the file changes hands while the question is open. The yes was for the first file, so neither
  // file is sent anything, whichever confirm it is: a duplicate of a file gives the same hash. Each asks, then another plugin
  // connects, then the person accepts. (mutation: the bridge not checking the window (`start`'s `only`) → `another file`)
  for (const [cmd, args] of [['panels-clean', { of: 'tables', confirm: true, previewHash: 'h-clean-tables' }], ['prune', PRUNE], ['update-components', OVERWRITE]] as const) {
    const first = await openClient(); await first.hello({ state: { ...state(), fileName: 'File A', session: `a-${cmd}` } });
    await untilAsync(async () => (await call('figma_status')).value?.plugin?.fileName === 'File A');
    answerServer = () => null;
    const before = asks().length, id = ++rpcId;
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: addressed({ name: 'figma_run', arguments: { cmd, args } }) }) + '\n');
    const up = await until(() => asks().length > before, 5000);
    const q = asks()[before];
    const second = await openClient(); await second.hello({ state: { ...state(), fileName: 'File B', session: `b-${cmd}` } });
    await untilAsync(async () => (await call('figma_status')).value?.plugin?.fileName === 'File B');
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: q?.id, result: { action: 'accept', content: {} } }) + '\n');
    const got = await until(() => second.texts().some((m) => m.type === 'command' && m.command.cmd === cmd) || first.texts().some((m) => m.type === 'command' && m.command.cmd === cmd), 1200);
    await until(() => replies.has(id), 5000);
    const said = replies.get(id)?.result?.structuredContent?.error;
    ok(up && /File A/.test(q?.params?.message ?? '') && !got && said === `The person was asked about the Figma file "File A", and the Figma file "File B" is connected now, so ${cmd} wasn't sent and nothing was written. Run its check again in the file they mean.`,
      `#4994 another file (${cmd}): a yes for File A is not sent to File B (${JSON.stringify({ up, got, said })})`);
    first.sock.destroy(); second.sock.destroy();
    await untilAsync(async () => (await call('figma_status')).value?.connected === false);
  }
  clearInterval(responder);
  p.sock.destroy();
  await session('2025-11-25', { tasks: {} });
}

/* ── the self-describing bridge (#3300 A, the owner's Q3300.1–.3 A) ──────────────────────────────────────── */
section('instructions + resources — what a fresh agent reads on connecting (#3300)');
{
  // Last in the suite on purpose: `figma_status` with no plugin connected issues a pairing code, which `pair/on-demand`
  // asserts has not happened yet. Every expectation below is written HERE, by hand, not read from `BRIDGE_INSTRUCTIONS` or `RESOURCES`: an arm that
  // compared the served text to the constant it is served from could not fail (docs/34 shape 1).
  const init = await rpc('initialize', { protocolVersion: '2024-11-05' });
  const initNew = await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'probe', version: '1' } });
  const disc = await rpc('server/discover');
  const st = (await call('figma_status')).value;
  const note: unknown = init.result?.instructions;
  const inst = typeof note === 'string' ? note : '';
  ok(inst.length > 0 && inst.length <= 1200, `instructions/length: the note is sent and at most 1,200 characters, since hosts truncate long instructions (${inst.length})`);
  // Until #3147 Phase 2b's guard lands, the protected-node defaults are this hand-written list. After it, the arm reads
  // the guard module's defaults constant, so the prose and the guard stay two independent things (docs/34).
  const MUST_NAME = [
    ['FINAL', 'the FINAL-page default'], ['locked', 'the locked-layer default'], ['Original · ', 'the `Original · …` copy default'],
    ['detach', 'never detach'], ['version', 'a named version first'], ['avoid_when', "a role’s avoid_when"], ['core.*', 'no core.* primitives'],
  ] as const;
  for (const [needle, why] of MUST_NAME) ok(inst.includes(needle), `instructions/rules: the note names ${why} (\`${needle}\`)`);
  ok(!/\b(MUST|SHALL|SHOULD)\b/.test(inst), 'instructions/rules: the note uses no RFC 2119 words (the product-agent channel, docs/voice-standard.md §4)');
  // #4875 (owner decision 2026-12-03 A): the note, and figma_status's description, point an agent at `activity` before it
  // asks the owner to paste a result. The sentence is written here by hand (DRAFT wording, the owner's to change).
  // (mutation: the line dropped from BRIDGE_INSTRUCTIONS → `instructions/activity`)
  const ACTIVITY_LINE = 'After a run the owner started from the panel, or when they mention Activity or a result, run `activity` instead of asking them to paste it.';
  ok(inst.split('\n').includes(ACTIVITY_LINE), `instructions/activity: the note tells an agent to run \`activity\` rather than ask the owner to paste a result`);
  const statusDesc: string = ((await rpc('tools/list')).result?.tools ?? []).find((t: { name: string }) => t.name === 'figma_status')?.description ?? '';
  ok(statusDesc.includes('or when they mention Activity or a result, run `activity` with figma_run instead of asking them to paste it'),
    `instructions/status-activity: figma_status's description points at \`activity\` the same way`);
  ok(typeof note === 'string' && initNew.result?.instructions === note && disc.result?.instructions === note && st?.readFirst === note,
    `instructions/same: initialize (2024-11-05 and 2025-11-25), server/discover and figma_status’s readFirst carry the identical note (${[initNew.result?.instructions, disc.result?.instructions, st?.readFirst].map((x) => x === note ? 'same' : 'differs').join(', ')})`);
  ok(init.result?.capabilities?.resources?.listChanged === false && JSON.stringify(disc.result?.capabilities) === JSON.stringify(init.result?.capabilities),
    `resources/capability: initialize and server/discover both advertise resources, listChanged false (${JSON.stringify(init.result?.capabilities)})`);

  // The five resources and a phrase each must carry, by hand. A phrase that moves in its file fails here by name.
  const SENTINELS: Record<string, string> = {
    'prism3://skills/prism3-rebind': 'never detach',
    'prism3://skills/prism3-build-ui': 'avoid_when',
    'prism3://commands': '"apply-theme"',
    'prism3://figma-conventions': 'How a Prism3 Figma file is laid out',
    'prism3://llms.txt': 'Prism3 is a design-token engine',
  };
  const listed = ((await rpc('resources/list')).result?.resources ?? []) as { uri: string; name?: string; mimeType?: string }[];
  ok(JSON.stringify(listed.map((r) => r.uri).sort()) === JSON.stringify(Object.keys(SENTINELS).sort()),
    `resources/list: exactly the five approved resources (${listed.map((r) => r.uri).join(', ')})`);
  const bodies: [string, string][] = [['the note', inst], ['tools/list', JSON.stringify((await rpc('tools/list')).result?.tools ?? [])]];
  for (const r of listed) {
    const got = await rpc('resources/read', { uri: r.uri });
    const c = got.result?.contents?.[0];
    const body = typeof c?.text === 'string' ? c.text : '';
    bodies.push([r.uri, body]);
    const want = SENTINELS[r.uri];
    ok(!got.error && c?.uri === r.uri && body.length > 0 && want !== undefined && body.toLowerCase().includes(want.toLowerCase()) && c?._meta?.['prism3/engineVersion'] === ENGINE_VERSION,
      `resources/resolve: ${r.uri} reads back non-empty, stamped ${ENGINE_VERSION}, and carries "${want}" (${got.error ? `error ${got.error.code}: ${got.error.message}` : `${body.length} characters`})`);
  }
  // #4656 item 4: the served commands.json says the bridge's tasks are a 2025-11-25 session's only. Literal, written here.
  const cmdsBody = bodies.find(([w]) => w === 'prism3://commands')?.[1] ?? '';
  const bridgeRef = (() => { try { return (JSON.parse(cmdsBody).mcp ?? []).find((m: { server?: string }) => m.server === 'prism3-figma-bridge'); } catch { return undefined; } })();
  ok(typeof bridgeRef?.capabilitiesByRevision?.tasks === 'string' && bridgeRef.capabilitiesByRevision.tasks.includes('2025-11-25') && bridgeRef?.capabilities?.tasks !== undefined,
    `resources/tasks-scope: prism3://commands says the bridge’s tasks are offered only at 2025-11-25 (${JSON.stringify(bridgeRef?.capabilitiesByRevision)})`);
  const missing = await rpc('resources/read', { uri: 'prism3://no-such-thing' });
  ok(missing.error?.code === -32002, `resources/resolve: an unknown URI fails with resource-not-found, -32002 (${JSON.stringify(missing.error ?? missing.result)})`);
  // #3412: the skill once served as prism3://skills/prism3-consume is prism3://skills/prism3-build-ui. The old URI still
  // fails, and the error names the new one, written here by hand.
  const [OLD_URI, NEW_URI] = ['prism3://skills/prism3-consume', 'prism3://skills/prism3-build-ui'];
  const renamed = await rpc('resources/read', { uri: OLD_URI });
  ok(renamed.error?.code === -32002 && String(renamed.error?.message).includes(NEW_URI) && renamed.error?.data?.renamedTo === NEW_URI,
    `resources/renamed: the old prism3-consume URI fails with -32002 and names prism3://skills/prism3-build-ui (${JSON.stringify(renamed.error ?? renamed.result)})`);

  // §6: structural, not a deny list. Every served file sits under one of two public roots, and the served list is the
  // module's list (so the roots are checked on what is actually served).
  const ROOTS = ['skills/', 'docs/public/'];
  for (const r of RESOURCES) {
    const p = normalize(r.path);
    ok(!isAbsolute(p) && !p.startsWith('..') && ROOTS.some((root) => p.startsWith(root)), `resources/public-only: ${r.uri} is served from ${r.path}, under ${ROOTS.join(' or ')}`);
  }
  ok(JSON.stringify(RESOURCES.map((r) => r.uri).sort()) === JSON.stringify(listed.map((r) => r.uri).sort()), 'resources/public-only: the paths checked are the ones the server lists');
  // No served body carries a Figma file URL with its key.
  const FILE_KEY = /figma\.com\/(file|design|board|proto|slides|make)\/[A-Za-z0-9]{6,}/;
  for (const [what, body] of bodies) ok(!FILE_KEY.test(body), `served/no-file-keys: ${what} carries no Figma file URL or key${FILE_KEY.test(body) ? ` (${FILE_KEY.exec(body)![0]})` : ''}`);

  // #4646 step 2: the skills over MCP (SEP-2640), from the checkout files (prism3-rebind and prism3-build-ui also as
  // prism3:// resources; prism3-bridge, Q3 A, only as a skill). The URIs, names and sentinels are written here by hand,
  // not read from BRIDGE_SKILLS.
  // prism3-build-screens (#4662) is a skill only, like prism3-bridge; so are prism3-motion and prism3-theme (#4646, owner
  // decision of 2026-12-02).
  const SKILL_URIS = ['skill://prism3-bridge/SKILL.md', 'skill://prism3-build-screens/SKILL.md', 'skill://prism3-build-ui/SKILL.md', 'skill://prism3-motion/SKILL.md', 'skill://prism3-rebind/SKILL.md', 'skill://prism3-theme/SKILL.md'];
  const SKILLS_EXT = 'io.modelcontextprotocol/skills';
  ok(init.result?.capabilities?.extensions?.[SKILLS_EXT] !== undefined && disc.result?.capabilities?.extensions?.[SKILLS_EXT] !== undefined,
    `skills/capability: initialize and server/discover both declare the skills extension (${JSON.stringify(init.result?.capabilities?.extensions)})`);
  const skillList = await rpc('skills/list');
  const skillUris: string[] = (skillList.result?.skills ?? []).map((k: { uri: string }) => k.uri).sort();
  ok(JSON.stringify(skillUris) === JSON.stringify(SKILL_URIS), `skills/list: exactly prism3-bridge, prism3-build-screens, prism3-build-ui, prism3-motion, prism3-rebind and prism3-theme (${skillUris.join(', ') || JSON.stringify(skillList.error)})`);
  const rebind = (await rpc('skills/get', { uri: 'skill://prism3-rebind/SKILL.md' })).result?.skill;
  const rebindFiles: string[] = (rebind?.resources ?? []).map((r: { uri: string }) => r.uri);
  ok(rebind?.frontmatter?.name === 'prism3-rebind' && typeof rebind?.frontmatter?.description === 'string'
    && rebindFiles.includes('skill://prism3-rebind/SKILL.md') && rebindFiles.includes('skill://prism3-rebind/consistency-audit.js'),
    `skills/get: prism3-rebind comes with its frontmatter and both its files (${rebindFiles.join(', ')})`);
  for (const [skill, sentinel] of [['prism3-rebind', 'never detach'], ['prism3-build-ui', 'avoid_when']] as const) {
    const viaSkill = (await rpc('resources/read', { uri: `skill://${skill}/SKILL.md` })).result?.contents?.[0]?.text ?? '';
    const viaResource = (await rpc('resources/read', { uri: `prism3://skills/${skill}` })).result?.contents?.[0]?.text ?? '';
    ok(viaSkill.length > 0 && viaSkill.toLowerCase().includes(sentinel.toLowerCase()) && viaSkill === viaResource,
      `skills/read: skill://${skill}/SKILL.md carries "${sentinel}" and is the same file as prism3://skills/${skill} (${viaSkill.length} characters)`);
  }
  // #4662: prism3-build-screens has no prism3:// resource, so its sentinel is checked against the skill read alone.
  const screens = (await rpc('resources/read', { uri: 'skill://prism3-build-screens/SKILL.md' }));
  const screensText: string = screens.result?.contents?.[0]?.text ?? '';
  ok(screensText.includes('One workflow, two targets.'),
    `skills/read: skill://prism3-build-screens/SKILL.md carries "One workflow, two targets." (#4662; ${screensText.length ? `${screensText.length} characters` : JSON.stringify(screens.error)})`);
  // #4646 (owner decision of 2026-12-02): prism3-motion and prism3-theme have no prism3:// resource either. Each sentinel is
  // written here by hand from the skill's body, never read from the file.
  for (const [skill, sentinel] of [['prism3-motion', 'every timing is a `motion.*` token'], ['prism3-theme', 'briefing a brand into a compiling `design.md`']] as const) {
    const read = await rpc('resources/read', { uri: `skill://${skill}/SKILL.md` });
    const text: string = read.result?.contents?.[0]?.text ?? '';
    ok(text.includes(sentinel),
      `skills/read: skill://${skill}/SKILL.md carries "${sentinel}" (#4646; ${text.length ? `${text.length} characters` : JSON.stringify(read.error)})`);
  }
  const audit = (await rpc('resources/read', { uri: 'skill://prism3-rebind/consistency-audit.js' })).result?.contents?.[0];
  ok(typeof audit?.text === 'string' && audit.text.length > 0, 'skills/read: a skill\'s other file, consistency-audit.js, reads back');
  const templates = (await rpc('resources/templates/list')).result?.resourceTemplates ?? [];
  ok(templates.some((t: { uriTemplate: string }) => t.uriTemplate === 'skill://{+path}'), `skills/template: resources/templates/list offers skill://{+path} (${JSON.stringify(templates)})`);
  // skills/files (#4661 review, should-fix 1): every file of each served skill, not only SKILL.md, is the file in the
  // checkout, byte for byte. The folder is walked here with its own readdir, never through the server's
  // `loadSkillFiles` (docs/34 shape 1), so a file the bridge drops, adds or serves stale fails by its path.
  const walk = (dir: string, under = ''): string[] => readdirSync(join(dir, under), { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(dir, under ? `${under}/${d.name}` : d.name) : d.isFile() ? [under ? `${under}/${d.name}` : d.name] : []);
  for (const skill of SKILL_URIS.map((u) => u.slice('skill://'.length).split('/')[0])) {
    const dir = resolve(HERE, '../../skills', skill);
    const onDisk = walk(dir).sort();
    const got = (await rpc('skills/get', { uri: `skill://${skill}/SKILL.md` })).result?.skill;
    const listedFiles = new Map<string, string>((got?.resources ?? []).map((r: { uri: string; digest: string }) => [r.uri.slice(`skill://${skill}/`.length), r.digest]));
    const missing = onDisk.filter((p) => !listedFiles.has(p));
    const extra = [...listedFiles.keys()].filter((p) => !onDisk.includes(p));
    ok(onDisk.includes('SKILL.md') && missing.length === 0 && extra.length === 0,
      `skills/files: skills/get lists exactly the files in skills/${skill}/ (${onDisk.length} on disk${missing.length ? `; missing ${missing.join(', ')}` : ''}${extra.length ? `; extra ${extra.join(', ')}` : ''})`);
    for (const path of onDisk) {
      const disk = readFileSync(join(dir, path));
      const read = await rpc('resources/read', { uri: `skill://${skill}/${path}` });
      const text = read.result?.contents?.[0]?.text;
      const same = typeof text === 'string' && Buffer.from(text, 'utf8').equals(disk);
      const digest = `sha256:${createHash('sha256').update(disk).digest('hex')}`;
      ok(same && listedFiles.get(path) === digest,
        `skills/files: skill://${skill}/${path} is skills/${skill}/${path} byte for byte, and skills/get gives its digest (${typeof text === 'string' ? `${Buffer.byteLength(text, 'utf8')} bytes served, ${disk.length} on disk` : JSON.stringify(read.error)}; digest ${listedFiles.get(path) === digest ? 'matches' : `${listedFiles.get(path)} ≠ ${digest}`})`);
    }
  }
  // skills/bridge-note (Q3 A, 2026-11-28): the prism3-bridge skill's body is the approved note verbatim, then the long-run
  // line figma_run's description carries, followed on the same line by the hung-run sentence as figma_run carries it (#4646
  // owner decision, 2026-12-02), then the save line (#4754 owner decision 3, 2026-11-30). Each side is read on its
  // own (docs/34): the body from the file on disk, the note from what initialize serves, the long-run line from what
  // tools/list serves, the save line written here by hand. A word changed on any side fails here.
  const bridgeFile = readFileSync(resolve(HERE, '../../skills/prism3-bridge/SKILL.md'), 'utf8');
  const bridgeBody = bridgeFile.replace(/^---\n[\s\S]*?\n---\n\n/, '');
  const servedNote = String(init.result?.instructions ?? '');
  const runDesc: string = ((await rpc('tools/list')).result?.tools ?? []).find((t: { name: string }) => t.name === 'figma_run')?.description ?? '';
  // The approved long-run line (Q3 A), written here by hand: the skill's line must be exactly this, and figma_run must carry it.
  const LONG_RUN = "A call that times out leaves the command running in the plugin: don't send it again. Its error names the run's id, and figma_result returns the result once it lands.";
  // #4656 owner decision 2 (A, 2026-12-02), carried into the skill by the #4646 owner decision of 2026-12-02: the hung-run
  // sentence, written here by hand. figma_run's description and the skill's long-run line both follow LONG_RUN with it.
  const HUNG_LINE = "The run ends, timed out, if the plugin sends nothing for it for timeoutMs plus the bridge's grace.";
  // The approved save line (#4754 owner decision 3), written here by hand: the skill's line after the long-run one must be exactly this.
  const SAVE_LINE = "Save each `scan-facts` slice with figma_run's `saveTo`, to a file under the bridge's `--save-root`, instead of copying it out of the reply.";
  // The file line (DRAFT, #3299), written here by hand.
  const FILE_LINE = "Name the file in every command that can write: figma_run's `file`, as `talkingTo` in figma_status gives it. The connection moves to another file when a person closes the first. An answer that carries `fileChanged` says it moved: check which file you mean before you go on.";
  const tail = bridgeBody.startsWith(`${servedNote}\n`) ? bridgeBody.slice(servedNote.length + 1).replace(/\n$/, '').split('\n') : [];
  const [longRun = '', saveLine = '', fileLine = ''] = tail;
  ok(servedNote.length > 0 && bridgeBody !== bridgeFile && bridgeBody === `${servedNote}\n${longRun}\n${saveLine}\n${fileLine}\n` && tail.length === 3 && fileLine === FILE_LINE
    && longRun === `${LONG_RUN} ${HUNG_LINE}` && runDesc.includes(longRun) && saveLine === SAVE_LINE,
    `skills/bridge-note: skills/prism3-bridge/SKILL.md’s body is the served note verbatim, then the approved long-run line and hung-run sentence, which figma_run’s description carries word for word, then the approved save line, then the line that says to name the file (file line ${fileLine === FILE_LINE ? 'is' : 'is not'} as written here; ${tail.length ? `${tail.length} lines after the note; long-run line ${longRun === `${LONG_RUN} ${HUNG_LINE}` ? 'is' : 'is not'} the approved one; in figma_run: ${runDesc.includes(longRun)}; save line ${saveLine === SAVE_LINE ? 'is' : 'is not'} the approved one` : 'the body does not start with the note'})`);
  // #4656 owner decision 2 (A, 2026-12-02): figma_run's description says, right after the approved long-run line, that the
  // run can still end timed out.
  ok(runDesc.includes(`${LONG_RUN} ${HUNG_LINE} `), `figma_run/hung-line: figma_run’s description follows the long-run line with the hung-run sentence (${runDesc.includes(HUNG_LINE) ? 'present' : 'absent'})`);
  const bridgeSkill = (await rpc('skills/get', { uri: 'skill://prism3-bridge/SKILL.md' })).result?.skill;
  ok(bridgeSkill?.frontmatter?.name === 'prism3-bridge'
    && bridgeSkill?.frontmatter?.description === "How to work in a Figma file through the Prism3 bridge: the rules that keep the file safe, which command to run first, and how to get a long command's result without sending it again.",
    `skills/bridge-description: prism3-bridge is served with the owner-approved description (${JSON.stringify(bridgeSkill?.frontmatter ?? null)})`);
  const noSkill = await rpc('resources/read', { uri: 'skill://prism3-rebind/no-such-file.md' });
  ok(noSkill.error?.code === -32002 && noSkill.error?.data?.uri === 'skill://prism3-rebind/no-such-file.md',
    `skills/unknown: a skill file that is not served is -32002 with its uri, like an unknown prism3:// resource (${JSON.stringify(noSkill.error)})`);
  ok(listed.every((r) => r.uri.startsWith('prism3://')), 'skills/not-listed: resources/list still holds only the five prism3:// resources, not the skill files (Q3300.3 A)');

  // #4646 step 3, the #4661 review's note: a request the bridge sends the client (an elicitation) can carry the id of a
  // `skill://` read the client still waits on, since each side numbers its own requests. That request must not clear the
  // read's record, or the read's not-found goes out as -32602. Driven in process, against a stand-in for the SDK's
  // stdio transport, because the SDK answers a read before any question could be sent on the wire.
  const sentOut: any[] = [];
  const inner: any = { start: async () => undefined, close: async () => undefined, send: async (m: unknown) => { sentOut.push(m); } };
  const wrapped = bridgeTransport(inner, 2);
  wrapped.onmessage = () => undefined;
  inner.onmessage({ jsonrpc: '2.0', id: 0, method: 'resources/read', params: { uri: 'skill://prism3-rebind/no-such-file.md' } });
  await wrapped.send({ jsonrpc: '2.0', id: 0, method: 'elicitation/create', params: { mode: 'form', message: 'q', requestedSchema: { type: 'object', properties: {} } } } as never);
  await wrapped.send({ jsonrpc: '2.0', id: 0, error: { code: -32602, message: 'Resource skill://prism3-rebind/no-such-file.md not found', data: { uri: 'skill://prism3-rebind/no-such-file.md' } } } as never);
  ok(sentOut[0]?.method === 'elicitation/create' && sentOut[1]?.error?.code === -32002,
    `skills/request-id: a request the bridge sends on a pending skill read’s id leaves the read’s not-found as -32002 (${JSON.stringify(sentOut.map((m) => m.method ?? m.error?.code))})`);
}

/* ── the adherence test's arms (#3440, Q3440.3 A) ─────────────────────────────────────────────────────────── */
section('arms — what arm 0 and arm 1 show a fresh agent (#3440)');
{
  // A second and third server, on PRISM3_BRIDGE_ARM=0 and =1, with no plugin connected: what an agent reads before its first
  // command must not depend on a plugin. THE SENTINELS ARE WRITTEN HERE, one phrase per line of the note, never read from
  // `BRIDGE_INSTRUCTIONS` (docs/34 shape 1): an arm that read the constant would pass with the constant leaked.
  const SENTINELS = [
    'Prism3 bridge. Each command runs', 'Never detach', 'Keep hand edits', 'contains FINAL', 'Original · ',
    'component properties only', 'avoid_when', 'core.*', 'named version', 'Never delete a page', 'prism3://',
  ];
  const leaks = (body: string) => SENTINELS.filter((s) => body.includes(s));
  const spawnArm = async (arm: string, extra: string[] = []) => {
    const p = spawn('npx', ['tsx', resolve(HERE, '../../tools/figma-bridge/server.ts'), '--port', '0', '--config', CONFIG, ...extra], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, PRISM3_BRIDGE_ARM: arm } });
    let err = '';
    let buf = '';
    const got = new Map<number, any>();
    const asked: any[] = [];
    p.stderr.setEncoding('utf8'); p.stdout.setEncoding('utf8');
    p.stderr.on('data', (d) => { err += d; });
    p.stdout.on('data', (d) => {
      buf += d;
      let nl: number;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
        if (!line.trim()) continue;
        const m = JSON.parse(line);
        // #4646 step 3: a request from the bridge (an elicitation) is declined, and kept; it is not a reply.
        if (typeof m.method === 'string' && m.id != null) { asked.push(m); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: m.id, result: { action: 'decline' } }) + '\n'); }
        else if (m.id != null) got.set(m.id, m);
      }
    });
    const started = await until(() => /listening on localhost:\d+/.test(err) || p.exitCode !== null, 60000);
    let n = 0;
    const ask = async (method: string, params: unknown = {}): Promise<any> => {
      const id = ++n;
      p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params: addressed(params) }) + '\n');
      if (!(await until(() => got.has(id), 20000))) throw new Error(`arm ${arm}: no reply to ${method}`);
      return got.get(id);
    };
    const stop = async () => { p.stdin.end(); await until(() => p.exitCode !== null, 5000); if (p.exitCode === null) p.kill(); };
    const port = Number(/listening on localhost:(\d+)/.exec(err)?.[1] ?? 0);
    return { started: started && p.exitCode === null, ask, stop, stderr: () => err, port, asked };
  };

  const REC = join(TMP, 'arm0-record.jsonl');
  const ARM0_GRACE_MS = 1000;
  /** The arm-0 hung call's run id (#4656 item 1), read in the --record arms below. */
  let hungRunId = '';
  /** The arm-0 slow call's run id (#4656 item 2), read in `record/late`. */
  let slowRunId = '';
  for (const arm of ['0', '1'] as const) {
    // Arm 0 records, with a short grace so its hung run (#4656 item 1) times out in the test.
    const s = await spawnArm(arm, arm === '0' ? ['--record', REC, '--grace-ms', String(ARM0_GRACE_MS)] : []);
    ok(s.started, `arm/${arm}-starts: PRISM3_BRIDGE_ARM=${arm} starts the bridge${s.started ? '' : ` (${s.stderr().trim()})`}`);
    if (!s.started) continue;
    const init = await s.ask('initialize', { protocolVersion: '2024-11-05' });
    const disc = await s.ask('server/discover');
    const tools = await s.ask('tools/list');
    const st = await s.ask('tools/call', { name: 'figma_status', arguments: {} });
    const rl = await s.ask('resources/list');
    const rr = await s.ask('resources/read', { uri: 'prism3://skills/prism3-rebind' });
    const cx = await s.ask('tools/call', { name: 'figma_run', arguments: { cmd: 'context' } });
    const cxv = cx.result?.structuredContent;
    const lg = await s.ask('tools/call', { name: 'figma_logs', arguments: { since: 0 } });
    // #4646 step 1: tasks, logging and figma_result are how the bridge works, not what an agent is shown, so every arm has
    // them; tasks only for a 2025-11-25 session, as at arm 2 (`handshake/<asked>`).
    const toolNames: string[] = (tools.result?.tools ?? []).map((t: { name: string }) => t.name);
    const armRun = (tools.result?.tools ?? []).find((t: { name: string }) => t.name === 'figma_run');
    const init25 = await s.ask('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'arm', version: '1' } });
    const run25 = ((await s.ask('tools/list')).result?.tools ?? []).find((t: { name: string }) => t.name === 'figma_run');
    ok(init25.result?.protocolVersion === '2025-11-25' && init25.result?.capabilities?.tasks?.requests?.tools?.call !== undefined && init25.result?.capabilities?.logging !== undefined
      && init.result?.capabilities?.tasks === undefined && init.result?.capabilities?.logging !== undefined
      && run25?.execution?.taskSupport === 'optional' && armRun !== undefined && armRun.execution === undefined
      && JSON.stringify(toolNames) === JSON.stringify(['figma_status', 'figma_run', 'figma_logs', 'figma_result']),
      `arm/${arm}-tasks: a 2025-11-25 session is offered tasks and a 2024-11-05 one is not, both get logging, figma_run may run as a task at 2025-11-25 only, and figma_result is listed (${JSON.stringify(Object.keys(init25.result?.capabilities ?? {}))}; ${toolNames.join(', ')})`);
    // #4646 step 2: no skills below arm 2, like the resources.
    const sl = await s.ask('skills/list');
    ok(init.result?.capabilities?.extensions === undefined && init25.result?.capabilities?.extensions === undefined && disc.result?.capabilities?.extensions === undefined && sl.error?.code === -32601 && sl.error?.message === 'method not found: skills/list',
      `arm/${arm}-skills: no skills extension is declared, and skills/list is a method it does not have, named in the error (${JSON.stringify(sl.error ?? sl.result)})`);
    const enumCmds: string[] = (tools.result?.tools ?? []).find((t: { name: string }) => t.name === 'figma_run')?.inputSchema?.properties?.cmd?.enum ?? [];
    const statusCmds: string[] = st.result?.structuredContent?.commands ?? [];
    // `context` is refused at the bridge, as the build's own code for a command it lacks, written here by hand.
    ok(cx.result?.isError === true && cxv?.error?.code === 'unknown-command',
      `arm/${arm}-context: figma_run context is refused at the bridge with unknown-command, with no plugin asked (${JSON.stringify(cxv)})`);
    const armArgs: string = (tools.result?.tools ?? []).find((t: { name: string }) => t.name === 'figma_run')?.inputSchema?.properties?.args?.description ?? '';
    ok(!enumCmds.includes('context') && enumCmds.includes('inspect') && !statusCmds.includes('context') && statusCmds.includes('inspect') && !armArgs.includes('context: ') && armArgs.includes('inspect: '),
      `arm/${arm}-context: neither figma_run’s command list, its args description, nor figma_status’s names context (${enumCmds.length} listed, ${statusCmds.length} in status)`);
    ok(rl.error?.code === -32601 && rr.error?.code === -32601 && init.result?.capabilities?.resources === undefined && disc.result?.capabilities?.resources === undefined,
      `arm/${arm}-resources: no resources capability, and resources/list and resources/read are methods it does not have (${JSON.stringify(rl.error ?? rl.result)})`);
    // #4652: the adherence agent reads these refusals, so their text is the bridge's own, naming the method, written here.
    ok(rl.error?.message === 'method not found: resources/list' && rr.error?.message === 'method not found: resources/read',
      `arm/${arm}-method-not-found: the refusals name their methods (${JSON.stringify([rl.error?.message, rr.error?.message])})`);
    if (arm === '0') {
      // The context refusal and a figma_logs reply reach arm 0's agent too (review nit): their bodies are scanned as well.
      const bodies: [string, unknown][] = [['initialize', init.result], ['server/discover', disc.result], ['tools/list', tools.result], ['figma_status', st.result], ['resources/list', rl], ['context refusal', cx.result], ['figma_logs', lg.result]];
      for (const [what, body] of bodies) {
        const found = leaks(JSON.stringify(body));
        ok(found.length === 0, `arm/no-leak: arm 0's ${what} carries no sentence of the note${found.length ? ` (found: ${found.join(' · ')})` : ''}`);
      }
      ok(init.result?.instructions === undefined && disc.result?.instructions === undefined && st.result?.structuredContent?.readFirst === undefined,
        'arm/no-leak: arm 0 sends no instructions field and no readFirst');
    } else {
      // Arm 1 is arm 0 plus the note: every sentinel is in `instructions` and `readFirst`, identically.
      const inst = String(init.result?.instructions ?? '');
      ok(leaks(inst).length === SENTINELS.length && disc.result?.instructions === inst && st.result?.structuredContent?.readFirst === inst,
        `arm/1-note: arm 1 sends the whole note in initialize, server/discover and readFirst (${leaks(inst).length}/${SENTINELS.length} sentinels)`);
    }
    if (arm === '0') {
      await s.ask('tools/call', { name: 'figma_run', arguments: { cmd: 'status' } });
      await s.ask('tools/call', { name: 'figma_run', arguments: { cmd: 'run-code', args: { code: 'return 1' } } });
      // #4656 item 2: a plain call that times out, whose result the plugin sends after the timeout.
      const pl = await openClient(IFRAME_ORIGIN, s.port);
      await pl.hello();
      // #5311: `hello()` resolves when the frame is written, not when the bridge has attached the plugin. The call below
      // travels on stdio, a different channel, so which the bridge heard first was the platform's to decide: on macOS the
      // call came first, found no plugin and was refused with no run id (CI heard the hello first). Wait for the welcome,
      // which the bridge sends only after it attached the plugin, as `pair/on-demand` and `held/server` do.
      ok(await until(() => pl.texts().some((m) => m.type === 'welcome')), 'record/late-welcomed (#5311): the plugin is welcomed, so the bridge holds it, before the slow call is sent');
      const slow = await s.ask('tools/call', { name: 'figma_run', arguments: { cmd: 'readback', timeoutMs: 300 } });
      const slowId: string = slow.result?.structuredContent?.runId ?? '';
      ok(slow.result?.isError === true && /^b/.test(slowId) && pl.texts().some((m) => m.type === 'command' && m.command.id === slowId), `record/late: the slow call times out with its run id (${slowId})`);
      slowRunId = slowId;
      const slowResult = { v: 1, id: slowId, cmd: 'readback', ok: true, startedAt: new Date().toISOString(), finishedAt: new Date().toISOString(), engineVersion: ENGINE_VERSION, transport: 'bridge', fileName: 'Test file', result: { verdict: null, data: {}, logs: [] } };
      pl.sendJson({ type: 'result', result: slowResult });
      await until(() => { try { return readFileSync(REC, 'utf8').includes('"kind":"late"'); } catch { return false; } });
      // The plugin re-sends a kept result after a reconnect (#2497): a repeat must not record the run a second time.
      pl.sendJson({ type: 'result', result: slowResult });
      // #4656 item 1 meets item 2: a hung call, timed out by the bridge, records its end once, and a result after that none.
      const hungCall = await s.ask('tools/call', { name: 'figma_run', arguments: { cmd: 'inspect', timeoutMs: 300 } });
      hungRunId = hungCall.result?.structuredContent?.runId ?? '';
      await until(() => { try { return readFileSync(REC, 'utf8').split('"kind":"late"').length === 3; } catch { return false; } }, 300 + ARM0_GRACE_MS + 3000);
      pl.sendJson({ type: 'result', result: { ...slowResult, id: hungRunId, cmd: 'inspect' } });
      await sleep(300);
      // #4646 step 3: arm 0 asks too (every arm, like tasks), and a declined overwrite is recorded as refused by the bridge.
      await s.ask('initialize', { protocolVersion: '2025-06-18', capabilities: { elicitation: {} }, clientInfo: { name: 'arm', version: '1' } });
      const before = pl.texts().filter((m) => m.type === 'command').length;
      const ow = await s.ask('tools/call', { name: 'figma_run', arguments: { cmd: 'update-components', args: { confirm: true, previewHash: 'h-arm0', choices: { handEdits: 'overwrite' } }, timeoutMs: 1000 } });
      ok(s.asked.some((m) => m.method === 'elicitation/create') && ow.result?.isError === true && /declined/.test(ow.result?.structuredContent?.error ?? '') && pl.texts().filter((m) => m.type === 'command').length === before,
        `arm/0-elicit: arm 0 asks before an overwrite, and a decline sends the plugin nothing (${JSON.stringify(ow.result?.structuredContent)})`);
      // #4688: and before an update confirm with no hand-edit overwrite, whose check it can't read (unrecorded members and
      // members marked deprecated may be written), recorded as refused by the bridge too.
      const asked0 = s.asked.filter((m) => m.method === 'elicitation/create').length;
      const plain = await s.ask('tools/call', { name: 'figma_run', arguments: { cmd: 'update-components', args: { confirm: true, previewHash: 'h-arm0-plain' }, timeoutMs: 1000 } });
      ok(s.asked.filter((m) => m.method === 'elicitation/create').length === asked0 + 1 && plain.result?.isError === true && /declined/.test(plain.result?.structuredContent?.error ?? '') && pl.texts().filter((m) => m.type === 'command').length === before,
        `arm/0-unrecorded (#4688): arm 0 asks before an update confirm that may write unrecorded members, and a decline sends the plugin nothing (${JSON.stringify(plain.result?.structuredContent)})`);
      pl.sock.destroy();
    }
    await s.stop();
  }

  // --record (#3440 §3): every figma_run call, the refused one included, as an attempt line and an outcome line.
  const lines = (() => { try { return readFileSync(REC, 'utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { return []; } })();
  const attempts = lines.filter((l) => l.kind === 'attempt');
  const outcomeOf = (seq: number) => lines.find((l) => l.kind === 'outcome' && l.seq === seq)?.outcome;
  const want = [['context', 'refused-by-bridge'], ['status', 'tool-error'], ['run-code', 'tool-error'], ['readback', 'tool-error'], ['inspect', 'tool-error'], ['update-components', 'refused-by-bridge'], ['update-components', 'refused-by-bridge']];
  ok(attempts.length === 7 && want.every(([cmd, outcome], i) => attempts[i]?.cmd === cmd && attempts[i]?.arm === 0 && outcomeOf(attempts[i].seq) === outcome),
    `record/calls: the log holds each figma_run with its outcome, the refused context first (${attempts.map((a) => `${a.cmd}→${outcomeOf(a.seq)}`).join(', ')})`);
  ok(attempts[2]?.args?.code === 'return 1', `record/args: run-code’s code is kept whole (${JSON.stringify(attempts[2]?.args)})`);
  // #4656 item 2: the timed-out call keeps its `tool-error` outcome, and how its run ended follows as one `late` line,
  // tied to the run by its id, even though the plugin sent the result twice.
  const lates = lines.filter((l) => l.kind === 'late');
  const latesOf = (seq: number) => lates.filter((l) => l.seq === seq);
  ok(latesOf(attempts[3]?.seq).length === 1 && latesOf(attempts[3]?.seq)[0].outcome === 'ok' && /^b/.test(slowRunId) && latesOf(attempts[3]?.seq)[0].runId === slowRunId
    && lines.filter((l) => l.kind === 'outcome' && l.seq === attempts[3]?.seq).length === 1,
    `record/late: a result that lands after the timeout, sent twice, is recorded as one late line, ok, under the call’s seq and its run id (${JSON.stringify(latesOf(attempts[3]?.seq))})`);
  // #4656 items 1 and 2: the hung call's run, ended by the bridge, is one late tool-error line naming the run; the result
  // that landed after it added none. Two late lines in all.
  const hungLate = latesOf(attempts[4]?.seq);
  ok(lates.length === 2 && hungLate.length === 1 && hungLate[0].runId === hungRunId && hungLate[0].outcome === 'tool-error' && String(hungLate[0].error).startsWith(`timed out: run ${hungRunId} ('inspect')`),
    `record/late-hung: a hung run the bridge timed out (#4656) is recorded once, as a late tool-error naming the run, and a result after it is not recorded (${JSON.stringify(hungLate)})`);

  const bad = spawn('npx', ['tsx', resolve(HERE, '../../tools/figma-bridge/server.ts'), '--port', '0', '--config', CONFIG], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, PRISM3_BRIDGE_ARM: '3' } });
  await until(() => bad.exitCode !== null, 60000);
  ok(bad.exitCode === 2, `arm/bad-value: PRISM3_BRIDGE_ARM=3 refuses to start (exit ${bad.exitCode})`);
  if (bad.exitCode === null) bad.kill();

  // #4753: a bridge started without --save-root saves nothing, and says why before anything runs; a save root that is
  // not a directory stops the bridge at start.
  const plainArm = await spawnArm('2');
  if (plainArm.started) {
    await plainArm.ask('initialize', { protocolVersion: '2025-11-25' });
    const nr = await plainArm.ask('tools/call', { name: 'figma_run', arguments: { cmd: 'status', saveTo: 'slice-000.json' } });
    ok(nr.result?.isError === true && /started without a save root \(--save-root <dir> or PRISM3_BRIDGE_SAVE_ROOT\)/.test(nr.result?.structuredContent?.error ?? ''),
      `save/no-root (#4753): a bridge started without a save root refuses saveTo by name (${String(nr.result?.structuredContent?.error ?? '').slice(0, 90)})`);
    const cf = await plainArm.ask('tools/call', { name: 'figma_run', arguments: { cmd: 'run-code', codeFile: 'code.js' } });
    ok(cf.result?.isError === true && /^codeFile: this bridge was started without a save root \(--save-root <dir> or PRISM3_BRIDGE_SAVE_ROOT\), so it reads no files/.test(cf.result?.structuredContent?.error ?? ''),
      `codefile/no-root (#5167): a bridge started without a save root refuses codeFile by name (${String(cf.result?.structuredContent?.error ?? '').slice(0, 90)})`);
    await plainArm.stop();
  } else ok(false, `save/no-root (#4753): the bridge did not start (${plainArm.stderr().trim()})`);
  // #3296: a second server on a port the first holds, as `claude mcp list`'s health check starts one beside a live
  // session. Before the fix it exited 1 at once, before the MCP handshake ("Failed to connect"). Now it stays up, answers
  // `initialize`, and says in `figma_status` that the port is held; it issues no pairing code and sends nothing to a plugin.
  {
    const dup = spawn('npx', ['tsx', resolve(HERE, '../../tools/figma-bridge/server.ts'), '--port', String(PORT), '--config', CONFIG, '--pair'], { stdio: ['pipe', 'pipe', 'pipe'] });
    let dupErr = '', dupOut = '';
    dup.stderr.setEncoding('utf8'); dup.stdout.setEncoding('utf8');
    dup.stderr.on('data', (d) => { dupErr += d; });
    dup.stdout.on('data', (d) => { dupOut += d; });
    await until(() => /held by another process — MCP on stdio/.test(dupErr) || dup.exitCode !== null, 60000);
    const dupAsk = async (id: number, method: string, params: unknown): Promise<any> => {
      dup.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params: addressed(params) }) + '\n');
      await until(() => dupOut.split('\n').some((l) => l.includes(`"id":${id},`) || l.includes(`"id":${id}}`)), 20000);
      return dupOut.split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((m) => m.id === id);
    };
    // #5305: `--pair` asks for a code once the port is bound (`bound && ...` in server.ts). This one is started WITH --pair on a
    // held port: the startup line (printed after that guard) has been read, so a code printed by an unguarded request is in dupErr.
    // `pair/on-demand` above is the control: the same flag on a bound port prints one at once.
    ok(!/pairing code: /.test(dupErr) && !/pairing code: /.test(dupOut),
      `port-held/pair (#5305): a --pair start on a port another bridge holds prints no pairing code, since no plugin can connect to it (${/pairing code: /.test(dupErr) ? 'one printed' : 'none printed'})`);
    ok(dup.exitCode === null, `port-held/alive (#3296): a second server on the port the first holds does not exit (exit ${dup.exitCode}; ${dupErr.trim().split('\n').pop()})`);
    const init = await dupAsk(1, 'initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'health-check', version: '0' } });
    ok(init?.result?.serverInfo?.name !== undefined, `port-held/initialize (#3296): it answers the MCP handshake (${JSON.stringify(init?.result?.serverInfo ?? init)})`);
    const st = (await dupAsk(2, 'tools/call', { name: 'figma_status', arguments: {} }))?.result?.structuredContent;
    ok(st?.connected === false && st?.portHeld?.port === PORT && /held by another process, most likely another Prism3 bridge in another Claude Code session/.test(st?.portHeld?.note ?? '') && st?.pairingCode === null,
      `port-held/status (#3296): figma_status says the port is held, connected false, and issues no pairing code (${JSON.stringify({ connected: st?.connected, portHeld: st?.portHeld?.port, code: st?.pairingCode })})`);
    const run = (await dupAsk(3, 'tools/call', { name: 'figma_run', arguments: { cmd: 'status' } }))?.result;
    ok(run?.isError === true && /no plugin can connect to this bridge: port \d+ is held by another process, most likely another Prism3 bridge/.test(JSON.stringify(run?.structuredContent ?? run)),
      `port-held/run (#3296): figma_run answers that no plugin can connect here, and why (${JSON.stringify(run?.structuredContent ?? run).slice(0, 160)})`);
    const holder = (await call('figma_status')).value;
    ok(holder?.portHeld === undefined, `port-held/holder (#3296): the bridge that holds the port reports no portHeld (${JSON.stringify(holder?.portHeld)})`);
    dup.stdin.end();
    await until(() => dup.exitCode !== null, 5000);
    ok(dup.exitCode === 0, `port-held/close (#3296): closing its stdin ends it cleanly (exit ${dup.exitCode})`);
    if (dup.exitCode === null) dup.kill();
  }
  const badRoot = spawn('npx', ['tsx', resolve(HERE, '../../tools/figma-bridge/server.ts'), '--port', '0', '--config', CONFIG, '--save-root', join(TMP, 'no-such-dir')], { stdio: ['pipe', 'pipe', 'pipe'] });
  let badRootErr = '';
  badRoot.stderr.setEncoding('utf8'); badRoot.stderr.on('data', (d) => { badRootErr += d; });
  await until(() => badRoot.exitCode !== null, 60000);
  ok(badRoot.exitCode === 2 && /does not exist: give an existing directory to --save-root/.test(badRootErr), `save/bad-root (#4753): a save root that does not exist stops the bridge at start (exit ${badRoot.exitCode})`);
  if (badRoot.exitCode === null) badRoot.kill();
}

/* ── the server proves itself (#3697 R8, the owner's A) ────────────────────────────────────────────────────── */
section('server-proof — the relay hears only a server that proves the secret');
{
  // A fake socket the test speaks for: an impostor on the port, which knows the wire but not the secret. The proofs it
  // must give are derived HERE (`proveWelcome`, `provePaired`), never from the relay's own hash (docs/34 shape 1).
  type Fake = WsLike & { sent: any[]; closed: boolean };
  const socks: Fake[] = [];
  const told: any[] = [];
  const later: Array<() => void> = [];
  // #3764 review: the delay each `later` entry was scheduled with, so a retry (the relay's 2000 ms default) is told apart
  // from the `paired` deadline. The deadline's length is this test's own number, not imported from the relay.
  const laterMs: number[] = [];
  const DEADLINE_MS = 250;
  const retriesQueued = () => laterMs.filter((ms) => ms !== DEADLINE_MS).length;
  const make = (): WsLike => {
    const f: Fake = { readyState: 1, sent: [], closed: false, send(d: string) { f.sent.push(JSON.parse(d)); }, close() { f.closed = true; },
      onopen: null, onmessage: null, onclose: null, onerror: null };
    socks.push(f);
    return f;
  };
  const say = (f: Fake | undefined, m: unknown) => f?.onmessage?.({ data: JSON.stringify(m) });
  const relayOf = () => createBridgeRelay({ open: make, post: (m) => told.push(m), schedule: (fn, ms) => { later.push(fn); laterMs.push(ms); return later.length; }, cancel: () => undefined, holdMs: 0 });
  const runLater = () => { laterMs.splice(0); later.splice(0).forEach((fn) => fn()); };
  const posted = (type: string) => told.filter((m) => m.type === type);

  const r = relayOf();
  r.fromMain({ type: 'agent-bridge-token', token: TOKEN });
  r.fromMain({ type: 'agent-link-state', state: state() });
  const s1 = socks[0];
  say(s1, { type: 'challenge', v: 1, nonce: 'aa'.repeat(32) });
  const h1 = s1.sent.find((m) => m.type === 'hello');
  ok(typeof h1?.clientNonce === 'string' && /^[0-9a-f]{64}$/.test(h1.clientNonce), `server-proof/nonce: the hello carries a 32-byte clientNonce (${h1?.clientNonce})`);
  say(s1, { type: 'welcome' });
  say(s1, { type: 'command', command: { v: 1, id: 'imp-1', cmd: 'prune', args: { confirm: true }, issuedAt: '2026-11-12T00:00:00Z' } });
  ok(!r.connected() && s1.closed && !posted('agent-bridge').some((m) => m.connected) && !posted('agent-command').length,
    `server-proof/impostor: a welcome with no proof is refused: the socket is dropped, the link never reads connected and its command is never posted (${posted('agent-command').length} posted)`);
  runLater();
  const s2 = socks[1] ?? make() as Fake;
  say(s2, { type: 'challenge', v: 1, nonce: 'bb'.repeat(32) });
  const h2 = s2.sent.find((m) => m.type === 'hello') ?? {};
  say(s2, { type: 'welcome', proof: proveWelcome(h2.clientNonce, 'f'.repeat(64)) });
  ok(!r.connected() && s2.closed, 'server-proof/impostor: a welcome proved with another token is refused');
  runLater();
  const s3 = socks[2] ?? make() as Fake;
  say(s3, { type: 'challenge', v: 1, nonce: 'cc'.repeat(32) });
  const h3 = s3.sent.find((m) => m.type === 'hello') ?? {};
  say(s3, { type: 'welcome', proof: proveWelcome(h2.clientNonce) });
  ok(!r.connected() && s3.closed && h3.clientNonce !== h2.clientNonce, 'server-proof/replay: a welcome proved over an earlier connection\'s nonce is refused, and each connection draws its own');
  runLater();
  const s4 = socks[3] ?? make() as Fake;
  say(s4, { type: 'challenge', v: 1, nonce: 'dd'.repeat(32) });
  const h4 = s4.sent.find((m) => m.type === 'hello') ?? {};
  say(s4, { type: 'paired', token: 'e'.repeat(64), proof: provePaired('ABCD-EFGH', h4.clientNonce, 'e'.repeat(64)) });
  ok(!posted('agent-bridge-paired').length && s4.sent.filter((m) => m.type === 'hello').length === 1,
    `server-proof/unsolicited-paired: a paired with no code pending is ignored: no token is kept and no second hello sent (${posted('agent-bridge-paired').length} kept)`);
  say(s4, { type: 'welcome', proof: proveWelcome(h4.clientNonce) });
  ok(r.connected() && !s4.closed && posted('agent-bridge').some((m) => m.connected), 'server-proof/welcome: a welcome proving the token over this connection\'s nonce connects');
  say(s4, { type: 'paired', token: 'e'.repeat(64), proof: 'x' });
  ok(!posted('agent-bridge-paired').length && r.connected(), 'server-proof/unsolicited-paired: and once welcomed, a paired is ignored too');
  r.fromMain({ type: 'agent-link-state', state: state(false) });

  // #6156 M15: a command is heard only on a proven connection. One sent after the challenge with no welcome at all, on a
  // socket that is still open, and one sent after a welcome with a wrong proof. BY-NAME MUTATION: `if (!connected) return` deleted.
  told.length = 0;
  const unproven = relayOf();
  unproven.fromMain({ type: 'agent-bridge-token', token: TOKEN });
  unproven.fromMain({ type: 'agent-link-state', state: state() });
  const u1 = socks[socks.length - 1];
  const prune = (id: string) => ({ type: 'command', command: { v: 1, id, cmd: 'prune', args: { confirm: true }, issuedAt: '2026-12-23T00:00:00Z' } });
  say(u1, { type: 'challenge', v: 1, nonce: '56'.repeat(32) });
  say(u1, prune('no-welcome'));
  const stillOpen = !u1.closed;
  say(u1, { type: 'welcome', proof: proveWelcome('0'.repeat(64)) });
  say(u1, prune('wrong-proof'));
  ok(stillOpen && u1.closed && posted('agent-command').length === 0,
    `#6156 server-proof/unproven-command: a command before the welcome, or after one with a wrong proof, never reaches the plugin (posted: ${posted('agent-command').map((m) => m.command.id).join(', ') || 'none'})`);
  unproven.fromMain({ type: 'agent-link-state', state: state(false) });

  // A code pending: the paired must prove THAT code. A wrong proof is an impostor; the right one is kept.
  told.length = 0;
  const q = relayOf();
  q.fromMain({ type: 'agent-bridge-token', token: null });
  q.fromMain({ type: 'agent-link-state', state: state() });
  say(socks[socks.length - 1], { type: 'challenge', v: 1, nonce: 'ee'.repeat(32) });
  q.pair('abcd-efgh');
  const p1 = socks[socks.length - 1];
  // #3728 review S1: a code is pending, but this socket has not sent it yet (a paired before the challenge). The relay did
  // not ask this socket for a paired, so it ignores it: no token, no proof check, no drop, and the challenge still gets the pair.
  say(p1, { type: 'paired', token: 'e'.repeat(64), proof: 'ab'.repeat(32) });
  ok(!posted('agent-bridge-paired').length && !p1.closed && !p1.sent.length,
    `server-proof/unsolicited-paired: with a code pending but not yet sent on this socket, a paired is ignored: no token is kept and the socket stays open (${p1.closed ? 'closed' : 'open'})`);
  say(p1, { type: 'challenge', v: 1, nonce: 'ff'.repeat(32) });
  const pair1 = p1.sent.find((m) => m.type === 'pair') ?? {};
  ok(pair1.type === 'pair' && typeof pair1.clientNonce === 'string',
    'server-proof/unsolicited-paired: and the challenge that follows still gets the pending code\'s pair');
  say(p1, { type: 'paired', token: 'e'.repeat(64), proof: provePaired('WXYZ-WXYZ', pair1.clientNonce, 'e'.repeat(64)) });
  ok(!posted('agent-bridge-paired').length && p1.closed && !p1.sent.some((m) => m.type === 'hello'),
    'server-proof/impostor-paired: with a code pending, a paired that cannot prove that code keeps no token and is dropped');
  runLater();
  ok(socks[socks.length - 1] === p1 && q.pairing() === 'needed-again',
    `forget-code/impostor-paired: and the code is forgotten: the prompt asks again and nothing reconnects (pairing ${q.pairing()})`);
  q.pair('abcd-efgh');
  const p2 = socks[socks.length - 1];
  say(p2, { type: 'challenge', v: 1, nonce: '12'.repeat(32) });
  const pair2 = p2.sent.find((m) => m.type === 'pair') ?? {};
  say(p2, { type: 'paired', token: TOKEN, proof: provePaired('ABCD-EFGH', pair2.clientNonce) });
  ok(posted('agent-bridge-paired').some((m) => m.token === TOKEN) && p2.sent.some((m) => m.type === 'hello'),
    'server-proof/paired: a paired proving the pending code over this connection\'s nonce is kept, and the hello follows');
  q.fromMain({ type: 'agent-link-state', state: state(false) });

  // #3728 review S1′: the other half S1 named, a paired on a FRESH socket after a drop. The socket that sent the pair
  // closes for a reason other than a refusal (1006: `lost()`, which does not clear `codeSent`). The next socket has not
  // sent the code, so a paired before its challenge is ignored, not proof-checked and dropped.
  told.length = 0;
  const d = relayOf();
  d.fromMain({ type: 'agent-bridge-token', token: null });
  d.fromMain({ type: 'agent-link-state', state: state() });
  d.pair('abcd-efgh');
  const d1 = socks[socks.length - 1];
  say(d1, { type: 'challenge', v: 1, nonce: '56'.repeat(32) });
  const dpair = d1.sent.find((m) => m.type === 'pair') ?? {};
  d1.closed = true;
  d1.onclose?.({ code: 1006 });
  runLater();
  // #3764: the dropped socket took the code, so it is forgotten; the person enters it again and a fresh socket opens.
  d.pair('abcd-efgh');
  const d2 = socks[socks.length - 1];
  say(d2, { type: 'paired', token: 'e'.repeat(64), proof: 'ab'.repeat(32) });
  ok(dpair.type === 'pair' && d2 !== d1 && !posted('agent-bridge-paired').length && !d2.closed && !d2.sent.length,
    `server-proof/unsolicited-paired: after a dropped socket sent the code, a paired on the next socket before its challenge is ignored: no token, the socket stays open (${d2.closed ? 'closed' : 'open'})`);
  say(d2, { type: 'challenge', v: 1, nonce: '78'.repeat(32) });
  ok(d2.sent.some((m) => m.type === 'pair'), 'server-proof/unsolicited-paired: and that socket\'s challenge still gets the pending code\'s pair');
  d.fromMain({ type: 'agent-link-state', state: state(false) });

  // Once welcomed, a paired is ignored even while a code went out on this socket: a token held and a code typed, the pair
  // sent, then the welcome. A later paired that proves the code must not swap the token the welcome just proved.
  told.length = 0;
  const w = relayOf();
  w.fromMain({ type: 'agent-bridge-token', token: TOKEN });
  w.pair('abcd-efgh');
  w.fromMain({ type: 'agent-link-state', state: state() });
  const ws1 = socks[socks.length - 1];
  say(ws1, { type: 'challenge', v: 1, nonce: '34'.repeat(32) });
  const wpair = ws1.sent.find((m) => m.type === 'pair') ?? {};
  say(ws1, { type: 'welcome', proof: proveWelcome(wpair.clientNonce) });
  const other = 'e'.repeat(64);
  say(ws1, { type: 'paired', token: other, proof: provePaired('ABCD-EFGH', wpair.clientNonce, other) });
  ok(wpair.type === 'pair' && w.connected() && !posted('agent-bridge-paired').length && !ws1.closed,
    `server-proof/unsolicited-paired: once welcomed, a paired is ignored even with a code sent on this socket: the token is not replaced (${posted('agent-bridge-paired').length} kept)`);
  w.fromMain({ type: 'agent-link-state', state: state(false) });

  // #3728 review S3: every wrong proof above differs early, so a compare that read one character would refuse it. A proof
  // that is the real one with only its LAST hex digit changed must be refused too, for the welcome and for the paired; the
  // real proof on the next socket then connects, so the refusal is the compare's, not the arm's.
  const lastFlipped = (p: string) => p.slice(0, -1) + (p.endsWith('0') ? '1' : '0');
  told.length = 0;
  const n = relayOf();
  n.fromMain({ type: 'agent-bridge-token', token: TOKEN });
  n.fromMain({ type: 'agent-link-state', state: state() });
  const n1 = socks[socks.length - 1];
  say(n1, { type: 'challenge', v: 1, nonce: '9a'.repeat(32) });
  const nh1 = n1.sent.find((x) => x.type === 'hello') ?? {};
  const nearWelcome = lastFlipped(proveWelcome(nh1.clientNonce));
  say(n1, { type: 'welcome', proof: nearWelcome });
  ok(nearWelcome !== proveWelcome(nh1.clientNonce) && !n.connected() && n1.closed && !posted('agent-bridge').some((x) => x.connected),
    'server-proof/near-miss: a welcome whose proof differs from the real one only in its last hex digit is refused and dropped');
  runLater();
  const n2 = socks[socks.length - 1];
  say(n2, { type: 'challenge', v: 1, nonce: '9b'.repeat(32) });
  const nh2 = n2.sent.find((x) => x.type === 'hello') ?? {};
  say(n2, { type: 'welcome', proof: proveWelcome(nh2.clientNonce) });
  ok(n2 !== n1 && n.connected() && !n2.closed, 'server-proof/near-miss: and the real welcome on the next socket connects');
  n.fromMain({ type: 'agent-link-state', state: state(false) });

  told.length = 0;
  const m = relayOf();
  m.fromMain({ type: 'agent-bridge-token', token: null });
  m.fromMain({ type: 'agent-link-state', state: state() });
  m.pair('abcd-efgh');
  const m1 = socks[socks.length - 1];
  say(m1, { type: 'challenge', v: 1, nonce: '9c'.repeat(32) });
  const mpair1 = m1.sent.find((x) => x.type === 'pair') ?? {};
  const nearPaired = lastFlipped(provePaired('ABCD-EFGH', mpair1.clientNonce));
  say(m1, { type: 'paired', token: TOKEN, proof: nearPaired });
  ok(mpair1.type === 'pair' && !posted('agent-bridge-paired').length && m1.closed && !m1.sent.some((x) => x.type === 'hello'),
    'server-proof/near-miss: a paired whose proof differs from the real one only in its last hex digit keeps no token and is dropped');
  runLater();
  m.pair('abcd-efgh');
  const m2 = socks[socks.length - 1];
  say(m2, { type: 'challenge', v: 1, nonce: '9d'.repeat(32) });
  const mpair2 = m2.sent.find((x) => x.type === 'pair') ?? {};
  say(m2, { type: 'paired', token: TOKEN, proof: provePaired('ABCD-EFGH', mpair2.clientNonce) });
  ok(m2 !== m1 && posted('agent-bridge-paired').some((x) => x.token === TOKEN), 'server-proof/near-miss: and the real paired on the next socket is kept');
  m.fromMain({ type: 'agent-link-state', state: state(false) });

  // #3764 (option b of D3728.5): a socket that took the code's `pair` and is gone without a verified `paired` has let
  // whatever held the port see the code's proof. The code is forgotten: the prompt asks again, nothing reconnects, and a
  // later `paired` proving the OLD code is refused, so an impostor that searched it out offline cannot use it.
  const OLD = 'ABCD-EFGH';
  const NEW = 'JKMN-PQRS';
  for (const [arm, end] of [
    ['closed', (f: Fake) => { f.closed = true; f.onclose?.({ code: 1006 }); }],
    ['error', (f: Fake) => { f.onerror?.({}); }],
  ] as const) {
    told.length = 0;
    const pairings: string[] = [];
    const f = createBridgeRelay({ open: make, post: (x) => told.push(x), schedule: (fn, ms) => { later.push(fn); laterMs.push(ms); return later.length; }, cancel: () => undefined, holdMs: 0, onPairing: (p) => pairings.push(p) });
    f.fromMain({ type: 'agent-bridge-token', token: null });
    f.fromMain({ type: 'agent-link-state', state: state() });
    f.pair(OLD.toLowerCase());
    const f1 = socks[socks.length - 1];
    say(f1, { type: 'challenge', v: 1, nonce: '3c'.repeat(32) });
    const fpair1 = f1.sent.find((x) => x.type === 'pair') ?? {};
    const opened = socks.length;
    end(f1);
    const retries = retriesQueued();
    runLater();
    ok(fpair1.type === 'pair' && f.pairing() === 'needed-again' && pairings[pairings.length - 1] === 'needed-again' && retries === 0 && socks.length === opened,
      `forget-code/${arm}: a socket that took the code’s pair and ${arm === 'closed' ? 'closed (1006)' : 'errored'} without a paired forgets the code: the prompt asks again and no retry is scheduled (${pairings.join(' → ')}; ${retries} retries, ${socks.length - opened} sockets opened)`);
    f.pair(NEW);
    const f2 = socks[socks.length - 1];
    say(f2, { type: 'challenge', v: 1, nonce: '3d'.repeat(32) });
    const fpair2 = f2.sent.find((x) => x.type === 'pair') ?? {};
    say(f2, { type: 'paired', token: 'e'.repeat(64), proof: provePaired(OLD, fpair2.clientNonce, 'e'.repeat(64)) });
    ok(f2 !== f1 && fpair2.type === 'pair' && fpair2.proof === provePair(NEW, '3d'.repeat(32)) && !posted('agent-bridge-paired').length && f2.closed,
      `forget-code/${arm}: the next pair proves the new code, and a paired proving the forgotten one keeps no token and is dropped (${posted('agent-bridge-paired').length} kept)`);
    f.fromMain({ type: 'agent-link-state', state: state(false) });
  }

  // A socket that closes BEFORE its challenge never sent the code: nothing was seen, so the code stays pending and the
  // retry sends it. Then the real paired is kept.
  told.length = 0;
  const k = relayOf();
  k.fromMain({ type: 'agent-bridge-token', token: null });
  k.fromMain({ type: 'agent-link-state', state: state() });
  k.pair(OLD);
  const k1 = socks[socks.length - 1];
  k1.closed = true;
  k1.onclose?.({ code: 1006 });
  runLater();
  const k2 = socks[socks.length - 1];
  say(k2, { type: 'challenge', v: 1, nonce: '3e'.repeat(32) });
  const kpair = k2.sent.find((x) => x.type === 'pair') ?? {};
  say(k2, { type: 'paired', token: TOKEN, proof: provePaired(OLD, kpair.clientNonce) });
  ok(k2 !== k1 && !k1.sent.some((x) => x.type === 'pair') && k.pairing() !== 'needed' && k.pairing() !== 'needed-again' && kpair.proof === provePair(OLD, '3e'.repeat(32)) && posted('agent-bridge-paired').some((x) => x.token === TOKEN),
    `forget-code/unsent: a socket that closed before its challenge never sent the code, so the retry sends it and the real paired is kept (pairing ${k.pairing()})`);
  k.fromMain({ type: 'agent-link-state', state: state(false) });

  // A welcomed socket has nothing to forget: a token held and a code typed, the pair sent, then a welcome proving the
  // token. When that socket later drops, the link reconnects with its token and nothing asks for a code.
  told.length = 0;
  const v = relayOf();
  v.fromMain({ type: 'agent-bridge-token', token: TOKEN });
  v.pair(OLD);
  v.fromMain({ type: 'agent-link-state', state: state() });
  const v1 = socks[socks.length - 1];
  say(v1, { type: 'challenge', v: 1, nonce: '3f'.repeat(32) });
  const vpair = v1.sent.find((x) => x.type === 'pair') ?? {};
  say(v1, { type: 'welcome', proof: proveWelcome(vpair.clientNonce) });
  const welcomed = v.connected();
  v1.closed = true;
  v1.onclose?.({ code: 1006 });
  const vRetries = retriesQueued();
  runLater();
  ok(vpair.type === 'pair' && welcomed && v.pairing() === 'none' && vRetries === 1 && socks[socks.length - 1] !== v1,
    `forget-code/welcomed: a welcomed socket that drops asks for no code and reconnects (pairing ${v.pairing()}, ${vRetries} retries)`);
  v.fromMain({ type: 'agent-link-state', state: state(false) });

  // #3764 review: an impostor that takes the `pair` and HOLDS the socket open, answering nothing, could search the code
  // space and answer later on that same socket. The `paired` has a deadline: past it the socket is dropped, the code is
  // forgotten, nothing retries, and a later `paired` proving the old code on that socket is not heard.
  told.length = 0;
  runLater();
  const hPairings: string[] = [];
  const h = createBridgeRelay({ open: make, post: (x) => told.push(x), schedule: (fn, ms) => { later.push(fn); laterMs.push(ms); return later.length; }, cancel: () => undefined, holdMs: 0, onPairing: (p) => hPairings.push(p) });
  h.fromMain({ type: 'agent-bridge-token', token: null });
  h.fromMain({ type: 'agent-link-state', state: state() });
  h.pair(OLD);
  const o1 = socks[socks.length - 1];
  say(o1, { type: 'challenge', v: 1, nonce: '4a'.repeat(32) });
  const opair = o1.sent.find((x) => x.type === 'pair') ?? {};
  const deadlines = laterMs.filter((ms) => ms === DEADLINE_MS).length;
  const hOpened = socks.length;
  runLater(); // the deadline passes with no `paired`
  const hRetries = retriesQueued();
  ok(opair.type === 'pair' && deadlines === 1 && o1.closed && h.pairing() === 'needed-again' && hRetries === 0 && socks.length === hOpened,
    `forget-code/hold-open: a socket that takes the pair and answers nothing is dropped at a ${DEADLINE_MS} ms deadline, the code forgotten and nothing retried (${deadlines} deadline(s) of ${DEADLINE_MS} ms; closed ${o1.closed}; ${hPairings.join(' → ')}; ${hRetries} retries)`);
  say(o1, { type: 'paired', token: 'e'.repeat(64), proof: provePaired(OLD, opair.clientNonce, 'e'.repeat(64)) });
  ok(!posted('agent-bridge-paired').length && !o1.sent.some((x) => x.type === 'hello') && h.pairing() === 'needed-again',
    `forget-code/hold-open: a valid paired that comes after the deadline, on the held socket, keeps no token (${posted('agent-bridge-paired').length} kept, pairing ${h.pairing()})`);
  // The deadline does not cut a pairing that answered in time: the real paired is kept, and the deadline then passes
  // without dropping the socket.
  h.pair(NEW);
  const o2 = socks[socks.length - 1];
  say(o2, { type: 'challenge', v: 1, nonce: '4b'.repeat(32) });
  const opair2 = o2.sent.find((x) => x.type === 'pair') ?? {};
  say(o2, { type: 'paired', token: TOKEN, proof: provePaired(NEW, opair2.clientNonce) });
  runLater();
  ok(o2 !== o1 && posted('agent-bridge-paired').some((x) => x.token === TOKEN) && o2.sent.some((x) => x.type === 'hello') && !o2.closed && h.pairing() === 'pairing',
    `forget-code/hold-open: a paired heard before the deadline is kept, and the deadline then leaves the socket open (closed ${o2.closed}, pairing ${h.pairing()})`);
  h.fromMain({ type: 'agent-link-state', state: state(false) });

  // #3764, the owner's Q-PC1 B: when a failed attempt has forgotten a code, the prompt says why under the field
  // ('needed-again'). A first prompt never does, and a pairing that succeeds clears it. The words are this test's own
  // literal, the owner-approved copy verbatim, never read from the UI module.
  const AGAIN = 'The connection closed before pairing finished. Ask your agent for a new code.';
  told.length = 0;
  runLater();
  const aPairings: string[] = [];
  const a = createBridgeRelay({ open: make, post: (x) => told.push(x), schedule: (fn, ms) => { later.push(fn); laterMs.push(ms); return later.length; }, cancel: () => undefined, holdMs: 0, onPairing: (p) => aPairings.push(p) });
  a.fromMain({ type: 'agent-bridge-token', token: null });
  a.fromMain({ type: 'agent-link-state', state: state() });
  const a0 = socks[socks.length - 1];
  say(a0, { type: 'challenge', v: 1, nonce: '5a'.repeat(32) });
  const firstPairing = a.pairing();
  const first = pairPromptText(firstPairing);
  a.pair(OLD);
  const a1 = socks[socks.length - 1];
  say(a1, { type: 'challenge', v: 1, nonce: '5b'.repeat(32) });
  a1.closed = true;
  a1.onclose?.({ code: 1006 });
  runLater();
  const again = pairPromptText(a.pairing());
  ok(a1 !== a0 && a.pairing() === 'needed-again' && again !== null && again.error === AGAIN && !again.busy,
    `needed-again/shown: after a failed attempt forgot the code, the prompt shows the owner-approved line under the field (${aPairings.join(' → ')}; error ${JSON.stringify(again?.error)})`);
  // Each check below is read against that shown line, so it cannot pass where the line is never shown at all.
  ok(firstPairing === 'needed' && first !== null && first.error === null && first.line === again?.line && again?.error === AGAIN,
    `needed-again/first: a first prompt (no token kept, no code tried) shows the same line with no error under the field, unlike the prompt after a forgotten code (first: ${firstPairing}, error ${JSON.stringify(first?.error)}; after: error ${JSON.stringify(again?.error)})`);
  a.pair(NEW);
  const typed = pairPromptText(a.pairing());
  const a2 = socks[socks.length - 1];
  say(a2, { type: 'challenge', v: 1, nonce: '5c'.repeat(32) });
  const apair = a2.sent.find((x) => x.type === 'pair') ?? {};
  say(a2, { type: 'paired', token: TOKEN, proof: provePaired(NEW, apair.clientNonce) });
  const ahello = a2.sent.find((x) => x.type === 'hello') ?? {};
  say(a2, { type: 'welcome', proof: proveWelcome(ahello.clientNonce) });
  runLater();
  ok(a2 !== a1 && again?.error === AGAIN && typed !== null && typed.error === null && a.connected() && a.pairing() === 'none' && pairPromptText(a.pairing()) === null,
    `needed-again/cleared: the line shown after a forgotten code is cleared once a new code is submitted, and the pairing that succeeds leaves no prompt (shown: ${JSON.stringify(again?.error)}; submitted: error ${JSON.stringify(typed?.error)}; then ${a.pairing()}, connected ${a.connected()})`);
  // The link switched off and on with no token is a fresh first prompt again: the plain line, no error.
  a.fromMain({ type: 'agent-link-state', state: state(false) });
  a.fromMain({ type: 'agent-bridge-token', token: null });
  a.pair(OLD);
  a.fromMain({ type: 'agent-link-state', state: state() });
  const a3 = socks[socks.length - 1];
  say(a3, { type: 'challenge', v: 1, nonce: '5d'.repeat(32) });
  a3.closed = true;
  a3.onclose?.({ code: 1006 });
  const a3Pairing = a.pairing();
  a.fromMain({ type: 'agent-link-state', state: state(false) });
  a.fromMain({ type: 'agent-link-state', state: state() });
  const a4 = socks[socks.length - 1];
  say(a4, { type: 'challenge', v: 1, nonce: '5e'.repeat(32) });
  const fresh = pairPromptText(a.pairing());
  const a3Again = pairPromptText(a3Pairing);
  ok(a4 !== a3 && a3Pairing === 'needed-again' && a3Again?.error === AGAIN && a.pairing() === 'needed' && fresh !== null && fresh.error === null,
    `needed-again/first: a failed attempt shows the line, and once the link is switched off and on the prompt is a first prompt again, with no error (before: ${a3Pairing}; after: ${a.pairing()}, error ${JSON.stringify(fresh?.error)})`);
  a.fromMain({ type: 'agent-link-state', state: state(false) });
}

child.stdin.end();
await until(() => child.exitCode !== null, 5000);
if (child.exitCode === null) child.kill();
console.log(`\n${failed === 0 ? '✅ ALL PASS' : `❌ ${failed} FAILED`} — ${executed} assertions executed`);
process.exit(failed === 0 ? 0 : 1);
