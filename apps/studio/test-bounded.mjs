/**
 * INPUT THAT CAN NEVER WAIT FOREVER (#2547, #2550), shared by the browser suites (`test-smoke.mjs`, `test-chrome.mjs`).
 *
 * A Playwright click, key press or `selectOption` on a ready control waits for the renderer to take the input. A key
 * press has no bound at all; a click or `selectOption` throws after 30 s, uncaught unless the caller catches it. Each
 * was seen: Escape at smoke S4d waiting two hours, a step click at smoke S4c and the Interactive picker throwing at
 * 30 s, and test:chrome S6.3's `lh-swap` `selectOption` timing out in a cloud run. An input run through `bounded`
 * is held to INPUT_MS: a stall fails ONE check by name and says what the page was doing, so the cause is read off
 * the failure instead of guessed.
 *   · If the page still renders a frame, it was BUSY (a long task, a loaded machine). When the input THREW it is
 *     over, and the caller carries on. When it did not return it is STILL IN FLIGHT and would land later, on whatever
 *     the caller does next (a late step click drifts the picker, a late Escape closes the next one), so the page goes
 *     to the caller's `onDead` as a dead one does, which must retire it: closing its context cancels the input
 *     (#2557 review, a busy stall once ran on into an uncaught throw that ended the suite).
 *   · If it renders none, the debugger PAUSES the renderer and the failure names the JavaScript stack it was in, or
 *     says it was not running JavaScript (layout, paint, GC, or no frames being produced at all). The page then goes
 *     to `onDead` too.
 * Every action passed in carries its own `{ timeout: INPUT_MS }` where Playwright takes one, so nothing inside it
 * outlives the bound on its own clock.
 *
 * The debugger must be on before the page stops answering. `Debugger.enable` runs on the page's main thread, so asked
 * for only once the page is stuck it never completes and the pause never lands (measured: an attach-after-the-stall
 * version reported "no JavaScript was running" for a page stuck in a JavaScript loop). Enabled early, `Debugger.pause`
 * is an interrupt that stops even a busy loop. A suite turns it on when it opens a page that will take bounded input
 * (`watchStalls`, #2585), so a freeze started by an EARLIER step is still located; `bounded` turns it on at the
 * page's first input otherwise, which locates a freeze the input itself starts.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { open as openAsync } from 'node:fs/promises';

/** The bound on one input. */
export const INPUT_MS = 15000;

/** The line a timed-out action adds to Playwright's error (#4679), which a suite's case report reads by these words. */
export const WHY = 'why it never became actionable:';
/** An error as one line for a catch that reports it briefly (#4698): its first line, then its WHY line when it carries
 *  one, whole. A catch that printed the first line alone dropped the WHY line #4679 added, so a timed-out click or scroll
 *  caught there failed as a bare actionability timeout. test-chrome's `stopped()` keeps more (the call log's reason);
 *  this keeps the two lines every catch owes. Colors are stripped and each line trimmed, as `stopped()` reads them.
 *  `headMax` caps the first line only, never the WHY line. Defined here, not in test-hooks.mjs, because `bounded()`
 *  below formats a thrown input with it and test-hooks.mjs imports this file (#4733); test-hooks.mjs re-exports it. */
export const firstLineAndWhy = (e, headMax = Infinity) => {
  const lines = String(e?.message ?? e).replace(/\u001b\[[0-9;]*m/g, '').split('\n').map((l) => l.trim());
  const why = lines.slice(1).find((l) => l.startsWith(WHY));
  const head = lines[0].slice(0, headMax);
  return why ? `${head} · ${why}` : head;
};

/** The original, unbounded methods `boundEvaluates` replaced, on each prototype it patched. Only the probes in this file
 *  read them: a probe that asks whether a stuck page renders must not itself be bounded, or its own bound's diagnosis
 *  would probe again. `lint-chrome-bounds` (section 20 of test-chrome) fails by name on any use outside this file. */
const RAW = Symbol('p3.unbounded');
/** `page.evaluate` without the bound, for this file's probes. A page from a browser `boundEvaluates` never patched has
 *  no originals stored, so its own method is the raw one. */
const rawEvaluate = (page, fn) => {
  const f = page.mainFrame();
  return (Object.getPrototypeOf(f)[RAW]?.evaluate ?? f.evaluate).call(f, fn);
};
/** A CDP session's `send` without the bound (#4647), for this file's debugger: `Debugger.enable` and `Debugger.pause`
 *  are raced against their own 3 s here, and a probe of a stuck page must not itself be bounded. */
const rawSend = (cdp, method, params) => (Object.getPrototypeOf(cdp)[RAW]?.send ?? cdp.send).call(cdp, method, params);

/** Whether the page renders a frame within 3 s, bounded on this side. */
export const rendersFrame = (page) => Promise.race([
  rawEvaluate(page, () => new Promise((r) => requestAnimationFrame(() => r(true)))).catch(() => false),
  new Promise((r) => setTimeout(() => r(false), 3000)),
]);

const debuggers = new WeakMap();
const debuggerOf = async (page) => {
  if (debuggers.has(page)) return debuggers.get(page);
  const pending = (async () => {
    // #4465: the browser processes' kinds, read while the page answers (`nativeReading`).
    try { noteKinds(); } catch { /* the reading says "process" */ }
    try {
      const cdp = await page.context().newCDPSession(page);
      const on = await Promise.race([rawSend(cdp, 'Debugger.enable').then(() => true, () => false), new Promise((r) => setTimeout(() => r(false), 3000))]);
      return on ? cdp : null;
    } catch { return null; }
  })();
  debuggers.set(page, pending);
  return pending;
};

/** Pages whose debugger `watchStalls` turned on. A reporter made with `requireWatched` refuses input on any other. */
const watched = new WeakSet();
/** Set on a page left unwatched ON PURPOSE, to the reason (#5082): a self-check that must see the unwatched message, or
 *  must hold the page's frames before it watches it. `boundEvaluates`' `onUnwatched` passes over such a page. The test
 *  sets it on a page it made for itself; the app under test never can. */
export const UNWATCHED = Symbol('p3.unwatchedOnPurpose');

/** Turn the debugger on now, while the page answers (#2585). Call it once the page has loaded, on any page that will
 *  take bounded input; returns whether it is on. A page is marked watched only when it is on, so a failed attach is
 *  reported by the page's first bounded input, the same as a missing call. */
export const watchStalls = async (page) => {
  const on = !!await debuggerOf(page);
  if (on) watched.add(page);
  return on;
};

/**
 * WHAT EVERY BROWSER PROCESS IS DOING, FROM THE KERNEL (#4465). The debugger names a JavaScript stack, and on CI the
 * Type-path stall had none: "it was not running JavaScript". That leaves a main thread spinning in native code (style,
 * layout, paint, GC), one asleep waiting on a lock or a reply from another thread or process (the compositor, a worker,
 * the GPU process, the browser), and one in disk wait, which all read the same from the page. The kernel tells them
 * apart without a debugger or a symbol, so this reads `/proc` twice, `NATIVE_MS` apart, for every browser process under
 * this one: each process's main thread (its state, what it sleeps in when asleep, and the CPU it used between the two
 * reads), its busiest other thread, any thread in disk wait, then the host's load, pressure and free memory.
 *   · "running +950ms" on a renderer's main thread is native work there.
 *   · A wait is found by ELIMINATION: no renderer's main thread running and no thread in disk wait. Every idle renderer
 *     also reads "asleep in futex… +0ms", and Playwright gives no pid for a page, so the stalled renderer's line looks
 *     like the others; the `busiest` threads say who is working while it waits.
 *   · "in disk wait" is I/O. Untested: a thread in disk wait can't be planted without root.
 * Linux only, and only for browsers this process launched; otherwise ''. At most `NATIVE_MAX` processes are listed (any
 * with a thread in disk wait first, then the busiest), the rest counted. This summary reads `stat`, `comm`, `wchan`,
 * `status` and `task/`, which take no lock of the target's mmap; the per-thread part below (`threadReading`) adds each
 * thread's `syscall`, then `maps`, `mem` and the binary's build id, whose bounds its own header gives. A process's kind
 * comes from its `cmdline`, which takes the target's mmap lock and could block behind a page fault in disk wait, so it
 * is read once while the page still answers (`noteKinds`, from `debuggerOf`), and a process first met at stall time
 * reads as "process".
 */
export const NATIVE_MS = 1000;
export const NATIVE_MAX = 12;
const STATE = { R: 'running', S: 'asleep', D: 'in disk wait', T: 'stopped', t: 'stopped', Z: 'a zombie', I: 'idle' };
const readProc = (p) => { try { return readFileSync(p, 'utf8'); } catch { return null; } };
/** A `/proc/<id>/stat` line: its state, parent, CPU ticks (utime + stime) and start time, read after the `(comm)` field. */
const statOf = (txt) => {
  if (!txt) return null;
  const f = txt.slice(txt.lastIndexOf(')') + 2).split(' ');
  return { state: f[0], ppid: Number(f[1]), ticks: Number(f[11]) + Number(f[12]), start: f[19] };
};
/** A thread's voluntary and involuntary context switches so far, from its `status` (which takes only the task's own
 *  spinlock, never the mmap lock), or null where it is unreadable. */
const switchesOf = (txt) => {
  const vol = /^voluntary_ctxt_switches:\s+(\d+)/m.exec(txt ?? '');
  const inv = /^nonvoluntary_ctxt_switches:\s+(\d+)/m.exec(txt ?? '');
  return vol && inv ? { vol: Number(vol[1]), inv: Number(inv[1]) } : null;
};
const threadsOf = (pid) => {
  let tids = [];
  try { tids = readdirSync(`/proc/${pid}/task`); } catch { return new Map(); }
  const out = new Map();
  for (const tid of tids) {
    const s = statOf(readProc(`/proc/${pid}/task/${tid}/stat`));
    if (s) out.set(tid, { ...s, comm: (readProc(`/proc/${pid}/task/${tid}/comm`) ?? '?').trim(), wchan: (readProc(`/proc/${pid}/task/${tid}/wchan`) ?? '').trim(), cs: switchesOf(readProc(`/proc/${pid}/task/${tid}/status`)) });
  }
  return out;
};
/** The given pid and every process under it, by each process's parent in `/proc/<id>/stat`. */
const treeOf = (root) => {
  const kids = new Map();
  let ids = [];
  try { ids = readdirSync('/proc').filter((n) => /^\d+$/.test(n)); } catch { return [root]; }
  for (const id of ids) {
    const s = statOf(readProc(`/proc/${id}/stat`));
    if (s) kids.set(s.ppid, [...(kids.get(s.ppid) ?? []), Number(id)]);
  }
  const out = [];
  for (const queue = [root]; queue.length;) { const id = queue.shift(); out.push(id); queue.push(...(kids.get(id) ?? [])); }
  return out;
};
/** A browser process, by its `comm` (no lock taken): Chromium's binaries are named chrome, chromium or chrome-headless…. */
const isBrowser = (pid) => /^chrom/i.test((readProc(`/proc/${pid}/comm`) ?? '').trim());
const browserPids = () => treeOf(process.pid).filter((p) => p !== process.pid && isBrowser(p));
/** #4465 arm split, TEMPORARY (goes with `.github/scripts/stall-stress.mjs`): every `<prefix>…` switch on the command
 *  line of each browser process under this one that is no child (no `--type=`), as the kernel holds it, so a check reads
 *  what the browser was really started with, not what the launch call asked for. Null off Linux, where there is no
 *  `/proc` to read. Read while the browser answers: `cmdline` takes the target's mmap lock. */
export const browserSwitches = (prefix) => {
  if (process.platform !== 'linux') return null;
  return browserPids().flatMap((p) => {
    const cmd = (readProc(`/proc/${p}/cmdline`) ?? '').split('\0');
    return cmd.some((a) => a.startsWith('--type=')) ? [] : cmd.filter((a) => a.startsWith(prefix));
  });
};
/** Each process's kind, keyed by pid and start time so a reused pid is not misnamed. */
const KINDS = new Map();
const keyOf = (pid) => `${pid}:${statOf(readProc(`/proc/${pid}/stat`))?.start ?? '?'}`;
const kindFromCmdline = (pid) => {
  const cmd = (readProc(`/proc/${pid}/cmdline`) ?? '').split(/[\0 ]/);   // a child's title is rewritten, one string with spaces
  const type = cmd.find((a) => a.startsWith('--type='))?.slice(7);
  const sub = cmd.find((a) => a.startsWith('--utility-sub-type='))?.slice(19);
  return !type ? 'browser' : type === 'utility' ? (sub?.split('.')[0] ?? 'utility') : type === 'gpu-process' ? 'gpu' : type;
};
/** Read each browser process's kind from its `cmdline` now, while the pages answer. */
const noteKinds = () => {
  if (process.platform !== 'linux') return;
  for (const p of browserPids()) { const k = keyOf(p); if (!KINDS.has(k)) KINDS.set(k, kindFromCmdline(p)); }
};
const kindOf = (pid) => KINDS.get(keyOf(pid)) ?? 'process';
/** The renderer processes under this one, by the kinds `noteKinds` read. For a self-check that must tell its own page's
 *  renderer from the others: the pids before and after it opens the page (watched, so its kind is noted). */
export const rendererPids = () => (process.platform === 'linux' ? browserPids().filter((p) => kindOf(p) === 'renderer') : []);
/** The kernel reading, then (with a page) whether a fresh CDP session on it still answers (`cdpProbe`). */
export const nativeReading = async (page, ms = NATIVE_MS) => (page ? kernelReading(ms, page) : '');

/**
 * EVERY THREAD, AND WHERE EACH MAIN THREAD WAITS (#4465, PR 1 of the analysis on #4465, comment 7469288322). CI's first
 * caught stall read every browser process asleep and using no CPU, which an idle browser reads too. Two classes stay
 * open there: a main thread BLOCKED in a wait never answered, and one idle in its message pump that nothing reaches
 * (DEAF). The kernel tells them apart without root or a debugger, so after the summary above `kernelReading` adds:
 *   · `main threads (build <id>):` each process's main thread, classed by its `/proc/<pid>/task/<tid>/syscall` line:
 *       "running"; "idle pump (timed futex 0x89)": FUTEX_WAIT_BITSET|PRIVATE with a timeout, the message pump waiting
 *       for its next task or delayed task; "untimed wait (0x189)": the same with CLOCK_REALTIME and no timeout, which
 *       is ANY untimed wait, not only a blocked one (#5109): glibc sets CLOCK_REALTIME on every untimed
 *       `pthread_cond_wait`, so a WaitableEvent (a synchronous call, a compositor commit) reads it, and so do Node's
 *       idle libuv workers and a message pump with no delayed task. The stack's label in brackets is what says which
 *       (an idle renderer read the timed 0x89 in 300 of 300 samples, so an untimed pump is rare, not impossible);
 *       "blocked on mutex (0x80)": FUTEX_WAIT|PRIVATE, a lock (from the analysis's memory, not planted); else
 *       "other (<the decoded call>)". In brackets, the FINGERPRINT its stack matches, when the build has a table
 *       (`FINGERPRINTS`): what was planted or decoded to make that stack, not a symbol.
 *   · `threads of <kind> <pid>:` every thread: its name, state, wait channel, the decoded syscall (for a futex its op,
 *       PRIVATE and CLOCK_REALTIME flags, and whether a timeout is set), its voluntary/involuntary context switches over
 *       the window, and, for the renderer and gpu main threads and any thread in an untimed futex wait, its stack as
 *       offsets into the browser binary (`lib` for a frame outside it, JavaScript's own frames among them), at most
 *       `THREAD_FRAMES` deep, or `MAIN_FRAMES` for a process's main thread. Threads alike in all of that, with no
 *       switches and no stack, are folded into one entry with a count.
 *       MAIN_FRAMES (#4465): every fingerprinted CI stall so far stopped at THREAD_FRAMES, exactly one frame above the
 *       JavaScript that called into the wait, so it could not say what ran that script: a frame callback or an event.
 *       A main thread's stack is walked deep enough to reach Blink's caller, which is what the script-scroll
 *       fingerprints below read.
 *   · With a page, `a fresh CDP session on the page:` "alive" when a session attached now evaluates `1` within
 *       `CDP_PROBE_MS`, else "no answer" (experiment 2: an answer means the renderer still serves CDP).
 * The stack is walked by frame pointer (the binary keeps them) from `/proc/<pid>/mem`, starting at the stack pointer the
 * `syscall` line gives: the first word above it that heads a chain of at least four return addresses into executable
 * mappings. Offsets are from the binary's first mapping, so they are stable for one build and mean nothing in another,
 * which is why the table is keyed by the binary's GNU build id, read from its ELF notes.
 *
 * Bounds: `syscall`, `status`, `stat`, `comm` and `wchan` are read synchronously and take no lock a stuck thread can hold
 * (`syscall` waits only on an exec in progress). They are NOT inside the race below, since a synchronous read can't be
 * raced; they took about 36 ms on a CI reading (#5109). `maps`, `mem` and the build id take the target's mmap lock or
 * the disk, so they are read off the event loop (`fs/promises`), never in a process with a thread in disk wait, and all
 * of them together are raced against `THREAD_READ_MS`: a read that does not come back leaves its field "unreadable
 * (out of time)" and the run goes on. At
 * most `THREAD_STACKS` stacks are walked, and the per-thread part is cut at `THREAD_CHARS` characters, saying what was
 * left out. A refused read (Yama, or another uid) says "unreadable (EACCES)" in its own field and nothing else changes.
 * `cmdline` and `environ` are never read here (`noteKinds` reads `cmdline` while the pages answer). Nothing here runs
 * on a passing path: only a stall's message, and the watchdog's, call it.
 */
export const THREAD_FRAMES = 16;
export const MAIN_FRAMES = 64;
export const THREAD_STACKS = 12;
export const THREAD_CHARS = 8000;
export const THREAD_READ_MS = 1500;
export const CDP_PROBE_MS = 3000;
/** x86-64 syscall numbers a browser thread sleeps in (the runners and this container are x86-64). */
const SYSCALLS = { 0: 'read', 1: 'write', 7: 'poll', 23: 'select', 35: 'nanosleep', 45: 'recvfrom', 47: 'recvmsg', 61: 'wait4', 202: 'futex', 230: 'clock_nanosleep', 232: 'epoll_wait', 270: 'pselect6', 271: 'ppoll', 281: 'epoll_pwait', 441: 'epoll_pwait2', 449: 'futex_waitv' };
/** `<linux/futex.h>`: the command is the op with the two flag bits masked off. */
const FUTEX_CMDS = ['WAIT', 'WAKE', 'FD', 'REQUEUE', 'CMP_REQUEUE', 'WAKE_OP', 'LOCK_PI', 'UNLOCK_PI', 'TRYLOCK_PI', 'WAIT_BITSET', 'WAKE_BITSET', 'WAIT_REQUEUE_PI', 'CMP_REQUEUE_PI', 'LOCK_PI2'];
const FUTEX_PRIVATE_FLAG = 128;
const FUTEX_CLOCK_REALTIME = 256;
/** One `/proc/<pid>/task/<tid>/syscall` line, decoded: "running", "-1 <sp> <pc>" (blocked outside a syscall), or the
 *  number, six arguments, the stack pointer and the program counter. For a futex: `futex(<CMD>|PRIVATE|CLOCK_REALTIME,
 *  timed|untimed)`, the timeout being its fourth argument. */
export const decodeSyscall = (line) => {
  const t = String(line ?? '').trim();
  if (t === 'running') return { text: 'running', running: true };
  const a = t.split(' ');
  if (a[0] === '-1' && a.length === 3) return { text: 'not in a syscall', sp: a[1] };
  if (a.length !== 9 || !/^\d+$/.test(a[0]) || process.arch !== 'x64') return { text: `syscall ${t ? `not decoded (${t.slice(0, 24)})` : 'unreadable'}` };
  const nr = Number(a[0]);
  const name = SYSCALLS[nr] ?? `syscall ${nr}`;
  const out = { nr, name, sp: a[7], text: name };
  if (nr === 202) {
    const op = parseInt(a[2], 16);
    const cmd = op & ~(FUTEX_PRIVATE_FLAG | FUTEX_CLOCK_REALTIME);
    const timed = BigInt(a[4]) !== 0n;
    out.futex = { cmd: FUTEX_CMDS[cmd] ?? `op ${cmd}`, priv: !!(op & FUTEX_PRIVATE_FLAG), realtime: !!(op & FUTEX_CLOCK_REALTIME), timed };
    out.text = `futex(${[out.futex.cmd, out.futex.priv && 'PRIVATE', out.futex.realtime && 'CLOCK_REALTIME'].filter(Boolean).join('|')}, ${timed ? 'timed' : 'untimed'})`;
  } else if (nr === 7 || nr === 232 || nr === 281) {
    out.text = `${name}(timeout ${parseInt(a[3], 16) | 0}ms)`;   // an int: -1 is "no timeout"
  }
  return out;
};
/** The words a main thread is classed by (this block's header), typed once: the summary and section 21 read them. */
export const MAIN_WAITS = { running: 'running', idle: 'idle pump (timed futex 0x89)', event: 'untimed wait (0x189)', mutex: 'blocked on mutex (0x80)' };
export const mainWaitOf = (state, dec) => {
  if (state === 'R' || dec.running) return MAIN_WAITS.running;
  const f = dec.futex;
  if (f?.cmd === 'WAIT_BITSET' && f.priv && !f.realtime && f.timed) return MAIN_WAITS.idle;
  if (f?.cmd === 'WAIT_BITSET' && f.priv && f.realtime && !f.timed) return MAIN_WAITS.event;
  if (f?.cmd === 'WAIT' && f.priv && !f.realtime && !f.timed) return MAIN_WAITS.mutex;
  return `other (${dec.text})`;
};
/**
 * KNOWN STACKS, BY BUILD. Each entry: a label for what was planted on the renderer's main thread, and its first frames
 * as offsets into that build's binary; `…` lets frames between two runs differ. A stack matches when the first run opens
 * its own-binary frames and each later run follows, in order. Seeded from the analysis's planted waits (#4465, comment
 * 7469288322: Chromium 151.0.7922.34, headless shell revision 1234, Playwright 1.62.1, the build CI runs). Keyed by the
 * binary's build id, so another build reads "no fingerprint table" and is never labeled from this one's offsets. To
 * seed a new build: plant each wait (probes in the analysis) and copy the `threads of renderer` stack a reading prints.
 * THE SCRIPT-SCROLL COMMIT WAIT (#4465, batch #5029). Three CI stalls in a row (12-08 §46, 12-10 #112, 12-11 S6.3)
 * read the same 16 frames: a script's `Element.scrollTo` (`+0x41d3f06`, the V8 binding) changing a scroll offset
 * (`+0x3c099d9`, `ScrollableArea::scrollOffsetChanged`), then `LayerTreeHost::WaitForCommitCompletion` (`+0x2f0e71f`)
 * on a commit that never completed. Decoded from the strings each function loads; the callers were read from the same
 * binary under gdb in a healthy run of section 20b under load, where all 93 of these scrolls came from a frame callback
 * (`+0x2999da8`, FrameRequestCallback's invoke; `+0x2e60f55`, ExecuteFrameCallbacks): the eased reveal's per-frame step
 * (`preview/follow-edit.ts`), and none had to wait. The longer entry names that caller once a main thread is walked
 * `MAIN_FRAMES` deep; the shorter is the 16-frame prefix CI has read so far, so a stack cut where theirs was still says
 * what it is, and one from another caller reads as the shorter.
 */
export const FINGERPRINTS = {
  f82c39f61b945c01b61f7d38af6f556977779661: [
    ['commit wait: a script scroll from a frame callback', '+0x1affbe4 +0x1aff54a +0x2f0e71f +0x302f044 … +0x3c099d9 … +0x41d3f06 … +0x2999da8 … +0x2e60f55'],
    ['commit wait: a script scroll', '+0x1affbe4 +0x1aff54a +0x2f0e71f +0x302f044 … +0x3c099d9 … +0x41d3f06'],
    ['compositor commit wait', '+0x1affbe4 +0x1aff54a +0x2f0e71f +0x46c7ff8 +0x415f954'],
    ['font match sync call', '+0x3f95bc8 +0x3f93fdb … +0x3118c99 +0x402853a +0x1d62be3'],
    ['fallback font', '+0x1affbe4 +0x1aff54a +0x323a8f5 +0x3241dee'],
    ['localStorage', '+0x3f95bc8 … +0x3118c99 +0x446d1ee'],
    ['sync XHR', '+0x1affbe4 +0x1aff54a +0x31ab1d8 +0x44b97f8'],
    ['idle pump', '+0x1affa48 +0x1e6b267 +0x31cbfe9'],
  ],
};
/** The label of the first `FINGERPRINTS[build]` entry the frames match, or ''. */
export const fingerprintOf = (build, frames) => {
  const own = (frames ?? []).filter((f) => f.startsWith('+'));
  const runAt = (run, i) => run.every((f, k) => own[i + k] === f);
  for (const [label, spec] of FINGERPRINTS[build] ?? []) {
    const runs = spec.split('…').map((r) => r.trim().split(/\s+/).filter(Boolean));
    let at = runs[0].length;
    let hit = runAt(runs[0], 0);
    for (const run of runs.slice(1)) {
      if (!hit) break;
      let i = at;
      while (i + run.length <= own.length && !runAt(run, i)) i++;
      hit = i + run.length <= own.length;
      at = i + run.length;
    }
    if (hit) return label;
  }
  return '';
};
const mapsOf = (text) => text.split('\n').map((l) => {
  const m = /^([0-9a-f]+)-([0-9a-f]+) (\S+) ([0-9a-f]+) \S+ \S+\s*(.*)$/.exec(l);
  return m && { lo: BigInt(`0x${m[1]}`), hi: BigInt(`0x${m[2]}`), x: m[3][2] === 'x', off: BigInt(`0x${m[4]}`), name: m[5] };
}).filter(Boolean);
const isChromeBinary = (name) => /\/(chrome-headless-shell|headless_shell|chrome|chromium)$/.test(name);
/** A refused or failed read, by its code. */
const refused = (e) => `unreadable (${e?.code ?? String(e?.message ?? e).slice(0, 40)})`;
/** The whole of a small `/proc` file, read off the event loop. */
const readAsync = async (path, max = 1 << 20) => {
  const fh = await openAsync(path, 'r');
  try {
    const chunks = [];
    let total = 0;
    for (;;) {
      const b = Buffer.alloc(65536);
      const { bytesRead } = await fh.read(b, 0, b.length, null);
      if (!bytesRead) break;
      chunks.push(b.subarray(0, bytesRead));
      if ((total += bytesRead) >= max) break;
    }
    return Buffer.concat(chunks).toString('utf8');
  } finally { await fh.close().catch(() => {}); }
};
/** The GNU build id from an ELF64 file's PT_NOTE segments, or 'unknown'. Read from the binary on disk, once per path. */
const BUILD_IDS = new Map();
const buildIdOf = async (path) => {
  if (BUILD_IDS.has(path)) return BUILD_IDS.get(path);
  let id = 'unknown';
  let fh = null;
  try {
    fh = await openAsync(path, 'r');
    const h = Buffer.alloc(64);
    await fh.read(h, 0, 64, 0);
    if (h.readUInt32BE(0) === 0x7f454c46 && h[4] === 2 && h[5] === 1) {   // ELF, 64-bit, little-endian
      const phoff = Number(h.readBigUInt64LE(32));
      const size = h.readUInt16LE(54);
      const count = Math.min(h.readUInt16LE(56), 64);
      const ph = Buffer.alloc(size * count);
      await fh.read(ph, 0, ph.length, phoff);
      for (let i = 0; i < count && id === 'unknown'; i++) {
        const p = ph.subarray(i * size);
        if (p.readUInt32LE(0) !== 4) continue;   // PT_NOTE
        const n = Buffer.alloc(Math.min(Number(p.readBigUInt64LE(32)), 4096));
        await fh.read(n, 0, n.length, Number(p.readBigUInt64LE(8)));
        for (let o = 0; o + 12 <= n.length;) {
          const nsz = n.readUInt32LE(o), dsz = n.readUInt32LE(o + 4), type = n.readUInt32LE(o + 8);
          const d = o + 12 + ((nsz + 3) & ~3);
          if (type === 3 && n.toString('latin1', o + 12, o + 12 + nsz).replace(/\0+$/, '') === 'GNU') { id = n.toString('hex', d, d + dsz); break; }   // NT_GNU_BUILD_ID
          o = d + ((dsz + 3) & ~3);
        }
      }
    }
  } catch { /* unknown */ } finally { await fh?.close().catch(() => {}); }
  BUILD_IDS.set(path, id);
  return id;
};
/** The frame-pointer chain of one thread asleep in a syscall, from `/proc/<pid>/mem`, starting at `sp`. Frames are
 *  `+0x<offset>` into the browser binary or `lib`. Throws nothing: a failure is `{ err }`. */
const stackOf = async (pid, sp, maps, depth = THREAD_FRAMES) => {
  const SP = BigInt(sp);
  const stack = maps.find((m) => SP >= m.lo && SP < m.hi);
  if (!stack) return { err: 'unreadable (the stack pointer is in no mapping)' };
  const own = maps.filter((m) => isChromeBinary(m.name));
  const base = (own.find((m) => m.off === 0n) ?? own[0])?.lo;
  const top = own.reduce((h, m) => (m.hi > h ? m.hi : h), 0n);
  const isText = (a) => maps.some((m) => m.x && a >= m.lo && a < m.hi);
  let fh;
  try { fh = await openAsync(`/proc/${pid}/mem`, 'r'); } catch (e) { return { err: refused(e) }; }
  try {
    const len = Number(stack.hi - SP > 262144n ? 262144n : stack.hi - SP);
    const buf = Buffer.alloc(len);
    const { bytesRead } = await fh.read(buf, 0, len, SP);
    const word = (a) => { const o = Number(a - SP); return o >= 0 && o + 8 <= bytesRead ? buf.readBigUInt64LE(o) : null; };
    const chain = (fp) => {
      const out = [];
      for (let i = 0; i < depth; i++) {
        const ret = word(fp + 8n), next = word(fp);
        if (ret === null || !isText(ret)) break;
        out.push(ret);
        if (next === null || next <= fp || next >= stack.hi) break;
        fp = next;
      }
      return out;
    };
    // The innermost frames are libc's syscall wrappers, which keep no frame pointer: the walk starts at the first word
    // above the stack pointer that points further up the stack and heads a chain of four or more.
    for (let o = 0; o + 8 <= Math.min(bytesRead, 4096); o += 8) {
      const v = buf.readBigUInt64LE(o);
      if (v > SP + BigInt(o) && v < stack.hi && v % 8n === 0n) {
        const c = chain(v);
        if (c.length >= 4) return { frames: c.map((a) => (base !== undefined && a >= base && a < top ? `+0x${(a - base).toString(16)}` : 'lib')) };
      }
    }
    return { err: 'unreadable (no frame-pointer chain found)' };
  } catch (e) { return { err: refused(e) }; } finally { await fh.close().catch(() => {}); }
};
/** Experiment 2 (#4465): a CDP session attached now, asked to evaluate `1`, bounded at `CDP_PROBE_MS` all told. The
 *  session is detached after, without waiting on it. */
export const cdpProbe = async (page) => {
  const t0 = Date.now();
  let timer;
  let session = null;
  const said = await Promise.race([
    (async () => {
      session = await page.context().newCDPSession(page);
      const r = await rawSend(session, 'Runtime.evaluate', { expression: '1', returnByValue: true });
      return r?.result?.value === 1 ? `alive (evaluated 1 in ${Date.now() - t0}ms)` : 'no answer (the evaluate returned no 1)';
    })().catch((e) => `no answer (${String(e?.message ?? e).split('\n')[0].slice(0, 60)})`),
    new Promise((r) => { timer = setTimeout(() => r(`no answer in ${CDP_PROBE_MS / 1000}s`), CDP_PROBE_MS); }),
  ]);
  clearTimeout(timer);
  const s = session;
  if (s) s.detach().catch(() => {});
  else setTimeout(() => { if (session) session.detach().catch(() => {}); }, CDP_PROBE_MS).unref?.();
  return said;
};
/** The per-thread part of the reading, for the processes `kernelReading` listed. */
const threadReading = async (procs) => {
  const deadline = Date.now() + THREAD_READ_MS;
  const left = () => Math.max(0, deadline - Date.now());
  const raced = (p) => { let t; return Promise.race([p, new Promise((r) => { t = setTimeout(() => r(null), left()); })]).finally(() => clearTimeout(t)); };
  // Syscall lines first, all at once, so the snapshot is one moment and nothing below (the stack reads) has moved it.
  for (const p of procs) {
    for (const [tid, t] of p.now) {
      const raw = (() => { try { return readFileSync(`/proc/${p.pid}/task/${tid}/syscall`, 'utf8'); } catch (e) { return { err: refused(e) }; } })();
      t.sys = typeof raw === 'string' ? decodeSyscall(raw) : { text: `syscall ${raw.err}` };
    }
  }
  // Which threads get a stack: the renderer and gpu main threads first, then every thread in an untimed futex wait.
  const want = [];
  const order = (k) => (k === 'renderer' ? 0 : k === 'gpu' ? 1 : 2);
  for (const p of [...procs].sort((a, b) => order(a.kind) - order(b.kind))) {
    const main = p.now.get(String(p.pid));
    if (main && (p.kind === 'renderer' || p.kind === 'gpu' || p.kind === 'process')) want.push([p, String(p.pid)]);
  }
  for (const p of [...procs].sort((a, b) => order(a.kind) - order(b.kind))) {
    for (const [tid, t] of p.now) if (t.sys.futex && !t.sys.futex.timed && !want.some(([q, w]) => q === p && w === tid)) want.push([p, tid]);
  }
  const walked = want.slice(0, THREAD_STACKS);
  const skipped = want.length - walked.length;
  const maps = new Map();
  let build = 'unknown';
  for (const [p, tid] of walked) {
    const t = p.now.get(tid);
    if (!t.sys.sp || t.sys.running || t.state === 'R') continue;
    if ([...p.now.values()].some((x) => x.state === 'D')) { t.stack = { err: 'unreadable (a thread is in disk wait, and mem takes the mmap lock)' }; continue; }
    if (!left()) { t.stack = { err: 'unreadable (out of time)' }; continue; }
    if (!maps.has(p.pid)) {
      const text = await raced(readAsync(`/proc/${p.pid}/maps`).catch((e) => ({ err: refused(e) })));
      maps.set(p.pid, text === null ? { err: 'unreadable (out of time)' } : typeof text === 'string' ? mapsOf(text) : text);
      const bin = Array.isArray(maps.get(p.pid)) ? maps.get(p.pid).find((m) => isChromeBinary(m.name)) : null;
      if (bin && build === 'unknown') build = (await raced(buildIdOf(bin.name))) ?? 'unknown';
    }
    const m = maps.get(p.pid);
    const depth = tid === String(p.pid) ? MAIN_FRAMES : THREAD_FRAMES;
    t.stack = !Array.isArray(m) ? { err: `maps ${m.err}` } : (await raced(stackOf(p.pid, t.sys.sp, m, depth))) ?? { err: 'unreadable (out of time)' };
  }
  const table = FINGERPRINTS[build] ? '' : ', no fingerprint table';
  const label = (t) => { if (!t.stack) return ''; if (t.stack.err) return ' [no stack]'; const f = fingerprintOf(build, t.stack.frames); return f ? ` [${f}]` : (table ? '' : ' [unknown stack]'); };
  const mains = procs.map((p) => { const t = p.now.get(String(p.pid)); return t ? `${p.kind} ${p.pid} ${mainWaitOf(t.state, t.sys)}${label(t)}` : `${p.kind} ${p.pid} gone`; });
  // Every thread, the main first; threads alike in all but their tid, with no switches and no stack, fold into one.
  const seg = (p) => {
    const entries = new Map();
    for (const [tid, t] of [...p.now].sort(([a], [b]) => (a === String(p.pid) ? -1 : b === String(p.pid) ? 1 : 0))) {
      const cs = t.cs && t.was ? `cs +${t.cs.vol - t.was.vol}/+${t.cs.inv - t.was.inv}` : 'cs unreadable';
      const where = `${STATE[t.state] ?? t.state}${t.state !== 'R' && t.wchan && t.wchan !== '0' ? ` in ${t.wchan}` : ''}`;
      const body = `${where}, ${t.sys.text}, ${cs}${t.stack ? `, stack ${t.stack.err ?? t.stack.frames.join(' ')}` : ''}`;
      const name = tid === String(p.pid) ? 'main' : t.comm;
      const quiet = !t.stack && cs === 'cs +0/+0';
      const key = quiet ? `${name}\n${body}` : `${tid}`;
      const e = entries.get(key);
      if (e) e.n++; else entries.set(key, { name, body, n: 1 });
    }
    return `threads of ${p.kind} ${p.pid}: ${[...entries.values()].map((e) => `${e.name}${e.n > 1 ? ` ×${e.n}` : ''} ${e.body}`).join(' | ')}`;
  };
  const segs = [];
  let room = THREAD_CHARS;
  const ranked = [...procs].sort((a, b) => order(a.kind) - order(b.kind));
  for (const [i, p] of ranked.entries()) {
    const s = seg(p);
    if (s.length > room) { segs.push(`threads of ${ranked.length - i} more process(es) not listed (over ${THREAD_CHARS} characters)`); break; }
    segs.push(s);
    room -= s.length;
  }
  return `main threads (build ${build}${table}): ${mains.join(' | ')}${skipped ? `; ${skipped} more thread(s) in an untimed wait not walked (at most ${THREAD_STACKS} stacks)` : ''}; ${segs.join('; ')}`;
};
/** The same reading with no page (#5066): it reads every browser process under this one, so a caller that has no page
 *  to hand, test-chrome's section watchdog, takes it too. '' off Linux or with no browser process. With a page, the
 *  CDP probe follows the kernel's part. */
export const kernelReading = async (ms = NATIVE_MS, page = null) => {
  if (process.platform !== 'linux') return '';
  const tick = 1000 / 100;   // USER_HZ, 100 on every Linux the suites run on
  const pids = browserPids().filter((p) => kindOf(p) !== 'zygote');
  if (!pids.length) return '';
  const before = new Map(pids.map((p) => [p, threadsOf(p)]));
  await new Promise((r) => setTimeout(r, ms));
  const rows = [];
  const procs = [];
  for (const pid of pids) {
    const now = threadsOf(pid);
    if (!now.size) continue;
    const was = before.get(pid) ?? new Map();
    for (const [tid, t] of now) t.was = was.get(tid)?.cs ?? null;
    procs.push({ pid, kind: kindOf(pid), now });
    const used = (tid) => Math.round((now.get(tid).ticks - (was.get(tid)?.ticks ?? now.get(tid).ticks)) * tick);
    const say = (tid) => { const t = now.get(tid); return `${t.comm} ${STATE[t.state] ?? t.state}${t.state !== 'R' && t.wchan && t.wchan !== '0' ? ` in ${t.wchan}` : ''} +${used(tid)}ms`; };
    const main = String(pid);
    const others = [...now.keys()].filter((t) => t !== main);
    const busiest = others.filter((t) => used(t) > 0).sort((a, b) => used(b) - used(a))[0];
    const disk = others.filter((t) => now.get(t).state === 'D' && t !== busiest);
    rows.push({
      cpu: [...now.keys()].reduce((n, t) => n + used(t), 0),
      disk: [...now.values()].some((t) => t.state === 'D'),
      text: `${kindOf(pid)} ${pid}: main ${now.has(main) ? say(main) : 'gone'}${busiest ? `, busiest ${say(busiest)}` : ''}${disk.map((t) => `, ${say(t)}`).join('')}`,
    });
  }
  const kept = new Set([...rows].sort((a, b) => Number(b.disk) - Number(a.disk) || b.cpu - a.cpu).slice(0, NATIVE_MAX));
  const left = rows.length - kept.size;
  const listed = rows.filter((r) => kept.has(r)).map((r) => r.text).join('; ');
  const psi = ['cpu', 'io', 'memory'].map((r) => `${r} ${/some avg10=([\d.]+)/.exec(readProc(`/proc/pressure/${r}`) ?? '')?.[1] ?? '?'}%`).join(' ');
  const mem = /MemAvailable:\s+(\d+)/.exec(readProc('/proc/meminfo') ?? '')?.[1];
  const load = (readProc('/proc/loadavg') ?? '?').split(' ')[0];
  const summary = `the kernel, over ${ms / 1000}s: ${listed || 'no browser process could be read'}${left ? `; ${left} more using less CPU, not listed` : ''}; host load ${load}, pressure (some, 10s) ${psi}, ${mem ? Math.round(Number(mem) / 1024) : '?'} MB free`;
  // The thread part, then the CDP probe: the probe wakes the page's main thread, so it comes after every stack is read.
  const threads = procs.length ? await threadReading(procs).catch((e) => `the thread reading failed (${String(e?.message ?? e).slice(0, 80)})`) : '';
  const cdp = page ? `a fresh CDP session on the page: ${await cdpProbe(page).catch(() => 'no answer (the probe threw)')}` : '';
  return [summary, cdp, threads].filter(Boolean).join('; ');
};

/** Pause the page and say where it was, after what the kernel says every browser process is doing (#4465). The kernel
 *  reading comes first, while nothing of the debugger's is pending on the page. */
const stallStack = async (page) => {
  const native = await nativeReading(page).catch((e) => `the kernel reading failed (${String(e?.message ?? e).slice(0, 80)})`);
  const js = await jsStack(page);
  return native ? `${js}; ${native}` : js;
};
/** Pause the page and say where it was. */
const jsStack = async (page) => {
  const cdp = await Promise.race([debuggerOf(page), new Promise((r) => setTimeout(() => r(null), 3000))]);
  if (!cdp) return 'no debugger session could be opened on the page, so where it stopped is unknown';
  try {
    const paused = new Promise((r) => cdp.once('Debugger.paused', (e) => r(e)));
    await Promise.race([rawSend(cdp, 'Debugger.pause').catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
    const e = await Promise.race([paused, new Promise((r) => setTimeout(() => r(null), 5000))]);
    if (!e) return 'the debugger could not pause it within 5s: it was not running JavaScript (layout, paint, GC, or no frames being produced at all)';
    const frames = (e.callFrames ?? []).slice(0, 6).map((f) => `${f.functionName || '(anonymous)'} ${String(f.url).split('/').pop() || '(page)'}:${f.location.lineNumber + 1}`);
    await Promise.race([rawSend(cdp, 'Debugger.resume').catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
    return `it was running JavaScript: ${frames.join(' < ') || '(no frames)'}`;
  } catch (err) {
    return `the debugger failed (${String(err?.message ?? err).slice(0, 80)})`;
  }
};

/** Where a page that stopped is (#4342, #4465), for a caller that has just seen it render no frame. Only on a page
 *  `watchStalls` already watches, since a debugger turned on once the page is stuck never lands (this file's header);
 *  on any other page it says nothing rather than guess. Three readings, in this order:
 *   1. whether the main thread still runs a script: a page that runs one at once but draws no frame is idle, waiting on
 *      frame production; one that runs none is busy;
 *   2. whether it draws again within `backMs` (30s unless the caller's own wait was shorter): a long busy spell, or a hang;
 *   3. still stopped: the debugger pauses it and names the JavaScript stack, or says it was running none (style,
 *      layout, paint, GC, or a synchronous call). Last, because a pause that does not land stays pending and would
 *      stop the next script these readings run.
 *  #4465's first capture on CI (PR #4505) read "not running JavaScript", which (1) and (2) split. */
export const stallWhere = async (page, backMs = 30000) => {
  if (!watched.has(page)) return '';
  const answers = await Promise.race([rawEvaluate(page, () => true).catch(() => false), new Promise((r) => setTimeout(() => r(false), 3000))]);
  const runs = answers ? 'the main thread still runs a script, so it is idle and no frame is being produced' : 'the main thread runs no script, so it is busy';
  const t0 = Date.now();
  while (Date.now() - t0 < backMs) {
    if (await rendersFrame(page)) return `${runs}; it drew a frame again ${Math.round((Date.now() - t0) / 1000)}s later`;
  }
  return `${runs}; no frame in ${Math.round(backMs / 1000)}s more; ${await stallStack(page)}`;
};

/**
 * A suite's `bounded(page, label, act)`, which returns whether the input went through.
 *   · `ok(cond, label)` — the suite's assertion;
 *   · `isDead(page)` — a page the suite already gave up on is not touched again;
 *   · `onDead(page, label, why?)` — what the suite does with a page that renders no frame, or a busy one whose input
 *     is still in flight. It must report the failure and retire the page. `why` is set on the busy path and says
 *     what happened; on the dead path it is left out and `label` already carries the input and the stack, so the
 *     suite's own words for a dead page follow (test-smoke's `closeDead` signature).
 * Returns whether the input went through; false with `onDead` not called only when the input threw and nothing is
 * left in flight. `stats` is the slowest input that went through, for a suite to print as its margin. `inputMs` is the
 * bound, INPUT_MS unless a suite's self-check wants a short one.
 *   · `requireWatched` — every page that takes bounded input must first have been given `watchStalls` with its
 *     debugger on. An input on any other page fails one check by name and is not sent: without the early debugger a
 *     freeze an earlier step started is reported as "where it stopped is unknown", which is the #2585 shape, and
 *     nothing else would notice the missing call until a real stall (#2631 review). Both suites' reporters set it.
 */
export const makeBounded = ({ ok, isDead = () => false, onDead, inputMs = INPUT_MS, requireWatched = false }) => {
  const stats = { inputs: 0, slowestMs: 0, slowestLabel: '' };
  const bounded = async (page, label, act) => {
    if (isDead(page)) return false;
    if (requireWatched && !watched.has(page)) {
      ok(false, `${label}: the page was never given watchStalls, or its debugger did not turn on, so a freeze an earlier step started could not be located (#2585)`);
      return false;
    }
    await debuggerOf(page);
    let timer;
    const t0 = Date.now();
    const out = await Promise.race([
      act().then(() => 'ok', (e) => e),
      new Promise((r) => { timer = setTimeout(() => r('timeout'), inputMs); }),
    ]);
    clearTimeout(timer);
    if (out === 'ok') {
      stats.inputs++;
      const ms = Date.now() - t0;
      if (ms > stats.slowestMs) { stats.slowestMs = ms; stats.slowestLabel = label; }
      return true;
    }
    const what = out === 'timeout' ? `did not return within ${inputMs}ms` : `threw after ${Date.now() - t0}ms: ${firstLineAndWhy(out, 120)}`;
    if (await rendersFrame(page)) {
      if (out === 'timeout') await onDead(page, label, `the input ${what}; the page still renders frames, so it was busy, not stuck, but the input is still in flight`);
      else ok(false, `${label}: the input ${what}; the page still renders frames, so it was busy, not stuck`);
      return false;
    }
    await onDead(page, `${label}: the input ${what}; ${await stallStack(page)}`);
    return false;
  };
  return { bounded, stats };
};

/** '' when the page renders a frame within 3 s; otherwise why not: closed, or no frame, with `stallWhere`'s reading on a
 *  watched page. For a wait that gave up, so it can tell a page that stopped from the thing it waited for (#4679).
 *  `stallWhere` waits up to 30 s for a frame to come back, or a page's own `BOUND_MS` when a self-check set a short one. */
export const framelessReading = async (page) => {
  if (page.isClosed()) return 'the page was closed';
  if (await rendersFrame(page)) return '';
  const at = await stallWhere(page, Math.min(30000, page[BOUND_MS] ?? 30000));
  return `the page renders no frame${at ? `; ${at}` : ''}`;
};

/**
 * WHY AN ACTION ON A LOCATOR NEVER BECAME ACTIONABLE (#4679, #4514). A Playwright `click` or `scrollIntoViewIfNeeded`
 * waits for its element to be visible, enabled, stable (the same box across two animation frames) and not covered, with
 * its own 30 s timeout, and on that timeout says only which states it was waiting for. Two very different pages read the
 * same there: one where the element really is moving, covered or hidden (a defect, or a race in the test), and one that
 * renders no frame at all, where no stability check can ever finish (#4342's stall). So the hook guard's `click`,
 * `scrollIntoView` and `need` ask this on a timeout, and the error carries the answer:
 *   · the page renders no frame: said, with `stallWhere`'s reading on a watched page (busy or idle, where it stopped);
 *   · otherwise the element as it is now, read in the page across two frames: detached, hidden (its box and
 *     visibility), disabled, moving (its box before and after), covered at its center (by what, named by tag, hook and
 *     class), and every running animation on it or an ancestor (what it animates, and whether it ever ends); or that
 *     it is none of these now, so the state that blocked the action has passed.
 * Bounded on this side: a reading that does not come back in 5 s says so.
 */
export const actionReading = async (locator) => {
  const page = locator.page();
  const frameless = await framelessReading(page);
  if (frameless) return `${frameless}, so no actionability check could finish (stable waits on two frames)`;
  const loc = locator.first();
  const evaluate = Object.getPrototypeOf(loc)[RAW]?.evaluate ?? loc.evaluate;
  const read = evaluate.call(loc, (el) => new Promise((done) => {
    const box = () => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10); };
    const name = (n) => `<${n.tagName.toLowerCase()}${n.dataset?.p3 ? ` data-p3="${n.dataset.p3}"` : ''}${n.classList?.length ? ` class="${[...n.classList].slice(0, 3).join(' ')}"` : ''}>`;
    const b0 = box();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const b1 = box();
      const cs = getComputedStyle(el);
      const out = [];
      if (!el.isConnected) out.push('it is detached from the DOM');
      if (b1[2] === 0 || b1[3] === 0 || cs.visibility !== 'visible') out.push(`it is hidden (box ${b1.join(',')}, visibility ${cs.visibility})`);
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') out.push('it is disabled');
      if (b0.join() !== b1.join()) out.push(`it is moving (box ${b0.join(',')} → ${b1.join(',')} across two frames)`);
      const [x, y] = [b1[0] + b1[2] / 2, b1[1] + b1[3] / 2];
      if (x >= 0 && y >= 0 && x < innerWidth && y < innerHeight) {
        const hit = document.elementFromPoint(x, y);
        if (hit && hit !== el && !el.contains(hit)) out.push(`it is covered at its center by ${name(hit)}`);
      }
      const anims = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.target instanceof Element && a.effect.target.contains(el));
      if (anims.length) {
        out.push(`${anims.length} animation(s) run on it or an ancestor: ${anims.slice(0, 3).map((a) => {
          const t = a.effect.getTiming();
          const what = a.animationName ?? a.transitionProperty ?? (a.id || 'script');
          return `${what} on ${name(a.effect.target)} (${t.iterations === Infinity ? 'never ends' : `${t.duration}ms × ${t.iterations}`})`;
        }).join(', ')}`);
      }
      done(out.length ? out.join('; ') : 'it is attached, visible, enabled, still across two frames and uncovered now, so what blocked the action has passed');
    }));
  }));
  const said = await Promise.race([read.catch((e) => `the element could not be read (${String(e?.message ?? e).split('\n')[0].slice(0, 100)})`), new Promise((r) => setTimeout(() => r(null), 5000))]);
  return `the page still renders frames; ${said ?? 'the element could not be read within 5s'}`;
};

/** The words a wait that hit its bound ends with (#4127, #4612): whether the page still renders a frame (busy elsewhere)
 *  or none (stuck), and on a page `watchStalls` watches, where it stopped. `backMs` bounds how long `stallWhere` waits
 *  for a frame to come back. test-chrome's `within` and every bounded evaluate below say it the same way. */
export const stallMessage = async (page, label, ms, backMs = 30000) => {
  if (page?.isClosed()) return `${label} did not settle within ${ms / 1000}s; the page was closed`;
  const live = page ? await rendersFrame(page) : false;
  const at = page && !live ? await stallWhere(page, Math.min(ms, backMs)) : '';
  return `${label} did not settle within ${ms / 1000}s; the page ${!page ? 'is unknown' : live ? 'still renders frames, so the wait was on something else' : 'renders no frame'}${at ? `; ${at}` : ''}`;
};

/** A bounded evaluate's promise carries this; `within` calls it to take the bound over with its own label and limit. */
export const DISARM = Symbol('p3.disarm');
/** A page's own bound for its bounded evaluates, in ms, set by a self-check that wants a short one on a page of its own. */
export const BOUND_MS = Symbol('p3.boundMs');

/** The raw input methods `boundEvaluates` bounds (#4649): every method Playwright's Keyboard, Mouse and Touchscreen
 *  classes define. Playwright sends each with no timeout, as it does an evaluate, so a key press on a busy page waited
 *  for the 600 s watchdog. A Locator's `click`, `press` or `fill` is not here: it carries Playwright's own 30 s action
 *  timeout. `boundEvaluates` fails at install if Playwright adds a method to one of these classes that is not listed,
 *  so a new method cannot arrive unbounded. */
export const INPUT_METHODS = {
  keyboard: ['down', 'up', 'insertText', 'type', 'press'],
  mouse: ['move', 'down', 'up', 'click', 'dblclick', 'wheel'],
  touchscreen: ['tap'],
};

/**
 * EVERY EVALUATE HAS A BOUND (#4342). Playwright sends `evaluate`, `evaluateAll`, `$eval` and `$$eval` with no timeout
 * at all (`kNoTimeout` in its client), so on a page whose main thread is busy, or that renders no frame while the
 * script awaits one, the call waits until the section watchdog (#3044) stops the run 600 s later, naming only the last
 * check that passed. #4127 and #4612 bounded the calls on the paths that stalled, one `within` at a time; the next
 * stall came at a plain read on another path (18-s4f's Gradients read, 2026-11-27). The suite holds about 1,500 such
 * calls, so they are bounded where they all go through, not one by one: this replaces the evaluate family on
 * Playwright's own client prototypes, read off a live page (Page, Frame, Locator, JSHandle, ElementHandle), so every
 * page any context of this process opens is bounded from its first call, however it was made. The page's raw input
 * goes the same way (#4649): Playwright sends a `keyboard`, `mouse` or `touchscreen` call with no timeout either, and the
 * suite made 184 of them, so every method in `INPUT_METHODS` is bounded on those three prototypes too, and a key press
 * on a busy page fails by name the same way. A stalled input is still in flight when it rejects; the rejection ends its
 * case, and the case's `finally` closes the context, which cancels it (this file's header).
 *
 *   · The bound is `ms`, or a page's own `BOUND_MS`. A `waitForFunction` already ends on Playwright's own timeout; its
 *     bound is that timeout plus `ms`, so Playwright's error still comes first, and a `timeout: 0` gets `ms`.
 *   · On the bound the call rejects with its LABEL: the method, the call site (the first two frames of the caller's
 *     stack outside this file and Playwright: function and line), and `where()` (test-chrome: the section and the
 *     last check reached), then `stallMessage`'s reading of the page. So a stall names the step and where it stopped.
 *   · One bound per call: a public method that calls another (Page.evaluate into Frame.evaluate, Locator.evaluate
 *     into JSHandle.evaluate after an await) is bounded at the outer call alone, which an AsyncLocalStorage marks.
 *   · `within(page, label, page.evaluate(…), ms)` passes the promise itself, and takes the bound over (`DISARM`), so
 *     an explicit label and limit always win over these.
 *   · Every CDP session's `send` goes the same way (#4647): a `DOM.getDocument`, an `Accessibility.getPartialAXTree`
 *     or an `Emulation.setEmulatedMedia` is answered on the renderer's main thread, and Playwright sends it with no
 *     timeout either. Its label names the CDP method; the page is the one the session was opened on, recorded by
 *     `newCDPSession`, which is wrapped for that alone.
 *   · The process-wide reach is the point, and the limit: a page of another browser binary, a CDP `Runtime.evaluate`
 *     or a CDP `Input.dispatch…` is not covered, which `lint-chrome-bounds` keeps out of the suite.
 *   · `onUnwatched(site)` (#5082), when a suite passes it, is called once for each page, at its first bounded call,
 *     on a page that `watchStalls` never watched and that carries no `UNWATCHED` reason. On such a page a stall says
 *     only "renders no frame", with no location and no kernel reading (`stallWhere` returns '' there), so a suite that
 *     passes it fails such a page by name before it ever stalls. test-chrome and test-smoke pass it; their pages were
 *     made by `open`, `openBrand` and a dozen other openers, and #5079 had watched `open`'s alone.
 *   · Every browser suite installs it (#4647: test-chrome, test-smoke, test-site-headers, test-export-parity,
 *     lint-live-css, and the plugin's test-start-screen, test-build-verdict, test-style-guides-page and
 *     test-agent-bridge), right after its launch and before any page; `lint-chrome-bounds` holds each to that. One
 *     install per process: the prototypes are shared, so a second call (a suite that launches twice) returns the
 *     first call's stats and patches nothing again.
 * Returns the stats `log` gathers: the slowest call that settled, by site, so the bound's margin can be measured.
 */
let installed = null;
export const boundEvaluates = async (browser, opts) => {
  installed ??= install(browser, opts);
  return installed;
};
const install = async (browser, { ms, where = () => '', onUnwatched = null }) => {
  const { AsyncLocalStorage } = await import('node:async_hooks');
  const inner = new AsyncLocalStorage();
  const stats = { calls: 0, slowestMs: 0, slowestSite: '', bySite: new Map() };
  const unwatchedSeen = new WeakSet();
  const ctx = await browser.newContext();
  try {
    const page = await ctx.newPage();
    await page.setContent('<p>bounds</p>');
    const handle = await page.locator('p').elementHandle();
    const cdp = await ctx.newCDPSession(page);
    const protoOf = (o, name) => { for (let p = Object.getPrototypeOf(o); p; p = Object.getPrototypeOf(p)) if (Object.hasOwn(p, name)) return p; return null; };
    const targets = [
      [Object.getPrototypeOf(page), (o) => o, ['evaluate', 'evaluateHandle', '$eval', '$$eval', 'waitForFunction']],
      [Object.getPrototypeOf(page.mainFrame()), (o) => o.page(), ['evaluate', 'evaluateHandle', '$eval', '$$eval', 'waitForFunction']],
      [Object.getPrototypeOf(page.locator('p')), (o) => o.page(), ['evaluate', 'evaluateAll', 'evaluateHandle']],
      [protoOf(handle, 'evaluate'), (o) => o._parentOfType?.('Page') ?? null, ['evaluate', 'evaluateHandle']],
      [protoOf(handle, '$$eval'), (o) => o._parentOfType?.('Page') ?? null, ['$eval', '$$eval']],
      // #4649: the page's raw input, which Playwright sends with no timeout either (a key press, a mouse move).
      [Object.getPrototypeOf(page.keyboard), (o) => o._page ?? null, INPUT_METHODS.keyboard],
      [Object.getPrototypeOf(page.mouse), (o) => o._page ?? null, INPUT_METHODS.mouse],
      [Object.getPrototypeOf(page.touchscreen), (o) => o._page ?? null, INPUT_METHODS.touchscreen],
      // #4647: a CDP session's commands, answered on the renderer's main thread (DOM, Accessibility, Emulation, CSS).
      [protoOf(cdp, 'send'), (o) => sessionPage.get(o) ?? null, ['send']],
    ];
    // The page each CDP session was opened on, so a stalled `send` reads that page. `newCDPSession` takes a Page or a
    // Frame; it is wrapped to record that and nothing else, and it is not bounded: attaching is answered by the browser.
    const sessionPage = new WeakMap();
    const ctxProto = protoOf(ctx, 'newCDPSession');
    if (!ctxProto) throw new Error('boundEvaluates: BrowserContext.newCDPSession was not found, so CDP commands cannot be bounded');
    const newSession = ctxProto.newCDPSession;
    ctxProto.newCDPSession = async function newCDPSession(target, ...rest) {
      const s = await newSession.call(this, target, ...rest);
      sessionPage.set(s, typeof target?.mainFrame === 'function' ? target : target?.page?.() ?? null);
      return s;
    };
    const kinds = { Page: 'page', Frame: 'frame', Locator: 'locator', JSHandle: 'handle', ElementHandle: 'handle', Keyboard: 'keyboard', Mouse: 'mouse', Touchscreen: 'touchscreen', CDPSession: 'cdp' };
    for (const [proto, pageOf, names] of targets) {
      if (!proto) throw new Error('boundEvaluates: a Playwright prototype was not found, so the evaluates and input cannot be bounded');
      const kind = kinds[proto.constructor.name.replace(/^_/, '').replace(/\d+$/, '')] ?? proto.constructor.name;
      proto[RAW] = {};
      if (Object.values(INPUT_METHODS).includes(names)) {
        const unlisted = Object.getOwnPropertyNames(proto).filter((n) => n !== 'constructor' && typeof proto[n] === 'function' && !names.includes(n));
        if (unlisted.length) throw new Error(`boundEvaluates: ${proto.constructor.name} has input methods the bound does not list (${unlisted.join(', ')}); add them to INPUT_METHODS`);
      }
      for (const name of names) {
        const orig = proto[name];
        if (typeof orig !== 'function') throw new Error(`boundEvaluates: ${proto.constructor.name}.${name} is not a method`);
        proto[RAW][name] = orig;
        proto[name] = function bounded(...a) {
          if (inner.getStore()) return orig.apply(this, a);
          const site = {};
          const lim = Error.stackTraceLimit;
          Error.stackTraceLimit = 40;
          Error.captureStackTrace(site, bounded);
          Error.stackTraceLimit = lim;
          const page = pageOf(this);
          if (onUnwatched && page && !watched.has(page) && !page[UNWATCHED]) {
            if (!unwatchedSeen.has(page)) { unwatchedSeen.add(page); onUnwatched(siteOf(site)); }
          }
          const call = name === 'send' ? `${kind}.send('${a[0]}')` : `${kind}.${name}`;
          let bound = page?.[BOUND_MS] ?? ms;
          if (name === 'waitForFunction') {
            const t = a[2]?.timeout;
            if (t !== 0) bound += t ?? 30000;
          }
          const t0 = Date.now();
          const raw = inner.run(true, () => orig.apply(this, a));
          let timer = null, late = false;
          const out = new Promise((resolve, reject) => {
            // The slowest call that settled inside its bound, for the margin `ms` keeps (a stalled one is not a measure).
            const done = () => {
              clearTimeout(timer);
              if (late) return;
              const took = Date.now() - t0;
              stats.calls++;
              if (took > stats.slowestMs) { stats.slowestMs = took; stats.slowestSite = `${call} (${siteOf(site)})`; }
              if (took > 1000) { const k = `${call} (${siteOf(site)})`; stats.bySite.set(k, Math.max(took, stats.bySite.get(k) ?? 0)); }
            };
            raw.then((v) => { done(); resolve(v); }, (e) => { done(); reject(e); });
            timer = setTimeout(async () => {
              late = true;
              const w = where();
              reject(new Error(await stallMessage(page, `${call} (${siteOf(site)}${w ? `; ${w}` : ''})`, bound)));
            }, bound);
          });
          out[DISARM] = () => { clearTimeout(timer); late = true; };
          return out;
        };
      }
    }
  } finally { await ctx.close(); }
  return stats;
};

/** The caller's first two frames outside this file and Playwright, as `function file:line`, from a captured stack. A
 *  name is kept only when it is a plain identifier: V8 infers dotted names for an arrow in a literal from the keys around
 *  it (`bp.waitForFunction.timeout` for an arrow in an array), which name nothing a reader can find. */
const siteOf = (site) => {
  const here = import.meta.url.split('/').pop();
  const frames = String(site.stack ?? '').split('\n').slice(1)
    .map((l) => l.trim().replace(/^at (async )?/, ''))
    .filter((l) => !l.includes('node_modules') && !l.includes('node:') && !l.includes(here))
    .map((l) => { const m = /^(?:(.*?) \()?(?:file:\/\/)?[^()]*\/([^/():]+):(\d+):\d+\)?$/.exec(l); return m ? `${/^[\w$]+$/.test(m[1] ?? '') ? `${m[1]} ` : ''}${m[2]}:${m[3]}` : null; })
    .filter(Boolean);
  return frames.slice(0, 2).join(' < ') || 'no call site in the stack';
};
