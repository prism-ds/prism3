/**
 * `test:plays-the-data` — the motion previews play the engine's data, and nothing else (#4571, the motion editor's PR 3;
 * `docs/superpowers/motion-editor-proposal.md` §3 and §5 row 3).
 *
 *   npm run -w @prism3/studio build
 *   npm run -w @prism3/studio test:plays-the-data
 *
 * ── the rule, stated ──────────────────────────────────────────────────────────────────────────────
 *
 * On Theme › Motion, every element the stage moves is moving on its track's preset: for each pattern the brand emits,
 * each track, and each CSS property that track's group moves, the element's COMPUTED transition duration, timing
 * function and delay equal what `motion.preset.<path>.{duration,easing,delay}` resolves to in the emitted token tree,
 * in the mode in view. The same for the plain specimens of the presets no pattern names (§3.1 item 2): every property
 * the specimen moves is on that preset. Each failure names the brand, the mode, the pattern and the track.
 *
 * WHEN it is read: at rest, and again after the stage plays, because `play()` rewrites every mover's transition and
 * that rewrite is what a person sees move. Each pattern is read after Play or Replay is pressed; once per mode, on its
 * first pattern, after a Motion edit (the tempo moved and moved back, so the brand is unchanged and the stage plays by
 * itself, D9 A), and then after Replay. A timing typed in the Play path alone fails the `after Play` / `after Replay`
 * arms by name (#4665 review, mutation c).
 *
 * It also holds, from the same emitted data:
 *   · REPRESENTED: every pattern the agent file lists is reached through the stage (its preset chosen, its "Used by" chip
 *     clicked), every track has its element and its CSS property in that element's transition list, and every track
 *     has a timeline bar naming its preset. A count floor per brand and mode, so a stage that drew nothing fails.
 *   · USED BY: each preset's chips are exactly the patterns whose tracks name it or its exit half.
 *   · LABELS (#4676 item 2): every chip's text is exactly its pattern's owner-approved label, from `CHIP_LABELS`, typed
 *     here and never read from the stage's `patternLabel`; a pattern with no row fails. Each pattern's caption under the
 *     stage starts with that label. One label changed fails `Used by <preset>'s chip '<pattern>' reads …`; the caption
 *     back on the engine name fails `pattern '<p>': the caption starts with its chip label`.
 *   · ONE TIME AXIS (§3.2): every timeline lane starts at the same x and is as wide, and two tracks whose emitted
 *     duration and delay are equal draw bars of equal start and length, within 1px. A row sized to its own text fails
 *     `the timeline's lanes share one time axis` and `tracks … draw equal bars`.
 *   · BARS TELL THE TIME (#4676 item 1): each bar starts at its emitted delay and is as long as its emitted duration, as a
 *     share of the pattern's longest delay + duration, within 1px of its lane. Every bar drawn at `left: 0; width: 100%`
 *     fails `bar '<track>' starts at its delay and is as long as its duration`.
 *
 * REDUCED MOTION (#4571 PR 4, §3.3): with the stage's Reduced motion switch on, each track plays as its reduced kind says,
 * the kind read from the agent file's `motion_patterns` (`reduced`), never from `reducedKindOf`:
 *   · keep: each CSS property the track moves is on `motion.preset.<path>.duration-reduced`, with no delay, and on a
 *     preset that plays a spring the curve of its default role (Q-MH6 A, #1756);
 *   · fade: the element's opacity is on that timing, and the track's own properties don't transition;
 *   · off: the track's properties don't transition (absent from the list, or 0s);
 * and the timeline shows it: each row's `data-reduced` is its kind, an off row draws no bar and reads "off", a fade row
 * reads "fades instead", and the bars tell the reduced time. At rest and after Play, in every brand and mode. The specimens too:
 * every property a specimen moves is on its preset's `duration-reduced`.
 *
 * COMPARE (§3.4; Q-MO5 A, #5484): with a Compare choice made, the stage draws two sides, the baseline then this brand, from
 * one Play. "Default" plays a SECOND emission: the brand's design.md with every motion lever dropped but its tempo
 * (`defaultInputOf`, the gate's own reading), compiled by the same CLI. "Before" plays the brand as it was when Motion
 * opened: the fixture's tempo is moved on the page, the emission it opened on is what the baseline must play, and a third
 * emission, the fixture's brief at the new tempo, is what the brand must. Each side's transitions are its own
 * emission's; one Play sets both running; a brand row is marked exactly where its preset or its timing differs from the
 * baseline's, by the two emissions, and against Before it says the time it had; with Compare off again the one timeline
 * still says it; and leaving Motion and coming back starts from the brand as it then is. The bars of both sides share one
 * time axis. With Reduced motion on too (the fixture's first mode), each side plays its own emission's reduced timings
 * and kinds. Mutations: Before built on the default → `… Compare Before: base side …`; the mark read against the
 * default with Compare off → `… Compare off, after the edit …`; the snapshot kept across visits → `… Motion opened again …`.
 *
 * THE WALL (#5484): every preset's tile on the settings draws the stage's own scene, so each of its elements is held to the same
 * emitted timing, in every brand and mode. Mutation: a tile's timing typed (`tileScene` handed another theme's motion) →
 * `<brand> <mode>: tile '<preset>' …: duration …`.
 *
 * SHAPES YOU CAN SEE (#5816): each surface the stage draws (the Dialog panel, Toast, Tooltip, Popover, the step specimen's
 * cards) differs from what is behind it, or has a border that does, in every mode Studio offers of all five example brands
 * (the reference brand's brief declares Light alone): a white shape on a white page passes every timing above and shows nothing. Both sides are what Chromium computed, composited
 * here with this file's own contrast math; no role, token or paint helper is read, so moving a color cannot move the
 * expectation. A shadow never counts: it is drawn black, and says nothing on a dark page. Toast filled with the panel's white
 * again fails `#5816 prism3 light: 'toast/enter' toast can be seen …`. In high contrast dark the page
 * and the scrim are black, and the Dialog's neutral 850 panel is what can be seen (#5792, #4689); black again fails there.
 *
 * ── independence (docs/34) ────────────────────────────────────────────────────────────────────────
 *
 * SUBJECT: the built `dist/main.js`, driven in Chromium the way a person reaches it (the start screen, then Motion), read
 * as the browser computed it (`getComputedStyle`), so it is the transition the stage plays, whatever helper set it.
 *
 * EXPECTED: the emitted token tree and agent file, written by the engine's Node CLI (`cli.ts`), never by Studio code:
 *   · for the example brands, the committed `out/<id>.tokens.json` and `out/<id>.ai.json`, read off disk;
 *   · for the FIXTURE, a brand this gate builds (aurora's brief plus motion edits the examples never make: a spring-eased
 *     preset, a preset fixed to a curve, a delay, a longer exit, a mode at another tempo with its own easing role, and a
 *     track override), compiled by the same CLI into a temporary directory, and pasted into the start screen as design.md.
 * The tree is resolved here, alias by alias, through `$extensions.prism3.modes.<mode>` where a mode carries its own value.
 * The preview's own helper (`trackTiming`, which reads `theme.motion`) is never imported. Both sides are put through the
 * browser's own serialization (a probe element given the expected values) so `0.24s` and `240ms` compare equal and a
 * keyword curve compares as its numbers, with no tolerance.
 *
 * Mutations PR 4 adds, each failing by name (in the PR's Ready post): the reduced duration ignored (`trackTiming` keeping the
 * full duration under the switch) → `… track '<k>' reduced at rest (<css>): duration …`; every reduced kind played as keep
 * → `… track '<k>' reduced …: off, it does not transition`; Compare's default built at Standard tempo → the
 * fixture's `dark: Compare Default: … base side …` arms.
 *
 * THE LOOPS (#4693, owner decision A): the stage's Loops row draws the spinner's turn and the progress sweep, each beside
 * its reduced-motion substitute. In every mode of every brand: at rest, and after a Motion edit's play, none of the four
 * runs; after Play each runs on `motion.duration.<role>` or `motion.duration-reduced.<role>` and its curve
 * (`motion.easing.linear` for the turn, `motion.easing.calm` for the sweep, the gate's own reading of the Spinner's and
 * Progress's motion notes), resolved from the emitted tree, for a finite count of passes. Mutations, each failing by
 * name: the loops started at draw → `<brand> <mode>: loop 'spin' full at rest: still until Play …`; started by the
 * stage's `play`, which a Motion edit calls → `… loop 'spin' full after a Motion edit: still until Play …`; the reduced
 * cell dropped → `<brand> <mode>: loop 'spin': its reduced substitute is drawn …`; the substitute on the full period →
 * `… loop 'spin' reduced after Play: duration …`.
 *
 * Mutation this fails by name: a duration hard-coded in the stage (`trackTiming` returning 300 for one preset, or one
 * element's transition written as a literal) → `<brand> <mode>: pattern '<p>' track '<element.property>' (<css>):
 * duration …`. A mode's tempo or easing role not reaching the stage → the fixture's dark arms. A track override not
 * reaching it → the fixture's `toast/enter` transform arm.
 *
 * ── what this does NOT cover ───────────────────────────────────────────────────────────────────────
 *   · what a reduced or off element LOOKS like at its end (where it rests): the transitions are held, the looks are drawn
 *     (that a surface can be seen at rest is held, above);
 *   · the plugin: it runs Studio's UI whole (`apps/plugin/src/ui/entry.ts`), and `test:export-parity` holds the two
 *     bundles to one source; this gate drives the web bundle;
 *   · what an element moves (its distance, its start scale): the track's own properties, drawn, not timed;
 *   · the Slow motion divisor, which is view state: the gate reads at its default, Off.
 */
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from 'playwright';
import { parseDesignMd, toDesignMd, type BrandInput } from '@prism3/engine';
import { boundEvaluates } from './test-bounded.mjs';
import { launchWithoutWebFonts } from './test-web-fonts-stub.mjs';
import { firstLineAndWhy, hookGuard, openPaste } from './test-hooks.mjs';
import { assertBundleFresh, STUDIO_SOURCE_ROOTS } from './test-bundle-freshness.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..');
const OUT = join(REPO, 'packages/engine/out');
const EXAMPLES = join(REPO, 'packages/engine/examples');
const hooks = hookGuard(import.meta.url);

let failed = 0;
let executed = 0;
let lastCheck = '';
const ok = (cond: boolean, label: string): void => {
  executed++;
  lastCheck = label;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

/** The CSS properties each track property group moves. Typed here, the gate's own reading of Q-MS7 A, never read from
 *  the stage. */
const CSS_OF: Record<string, string[]> = { opacity: ['opacity'], transform: ['transform'], size: ['height'], color: ['background-color', 'color'] };
/** A reduced track's words on the timeline (#4571 PR 4; approved on #4680, 2026-11-29: the fade row is the owner's B),
 *  and Compare's two sides. */
const KIND_WORD = { fade: 'fades instead', off: 'off' } as const;
const SIDE_CAPS = { default: ['Default', 'This brand'], before: ['Before', 'Now'] } as const;
/** The floor on patterns per brand: the starter set is 22 (Q-PT16 A). */
const MIN_PATTERNS = 27;
/** The chip labels: 22 as the owner approved them (#4665, 2026-11-28; three changed on #4676, 2026-11-28). Typed by
 *  hand, the expected side (docs/34): never derived from `patternLabel` or any rule that composes it. */
const CHIP_LABELS: Record<string, string> = {
  'dialog/enter': 'Dialog enter', 'dialog/exit': 'Dialog exit',
  'dialog/bottom/enter': 'Bottom sheet enter', 'dialog/bottom/exit': 'Bottom sheet exit',
  'dialog/end/enter': 'End panel enter', 'dialog/end/exit': 'End panel exit',
  'toast/enter': 'Toast enter', 'toast/exit': 'Toast exit',
  'tooltip/show': 'Tooltip show', 'tooltip/hide': 'Tooltip hide',
  'popover/open': 'Popover open', 'popover/close': 'Popover close',
  'accordion/expand': 'Accordion expand', 'accordion/collapse': 'Accordion collapse',
  'fade/in': 'Fade in', 'fade/out': 'Fade out',
  hover: 'Hover', pressed: 'Press', 'pressed/release': 'Release',
  'tabs/select': 'Tabs select', 'switch/toggle': 'Switch toggle', 'segmented/select': 'Segmented control select',
  // #1756: DRAFT labels, composed as the rest are from the pattern names the owner approved.
  step: 'Step', reveal: 'Reveal', 'draw/in': 'Draw in', 'draw/out': 'Draw out', settle: 'Settle',
};

// ── the emitted data, resolved here ─────────────────────────────────────────────────────────────
type Node = { $value?: unknown; $extensions?: { prism3?: { modes?: Record<string, { $value: unknown }> } }; [k: string]: unknown };
type Track = { element: string; property: string; preset: string; reduced?: 'keep' | 'fade' | 'off'; after?: string };
type Emitted = { id: string; tree: Record<string, Node>; root: string; patterns: Record<string, { half: string; tracks: Track[] }> };
const at = (tree: Record<string, Node>, path: string): Node | undefined => path.split('.').reduce<Node | undefined>((n, s) => (n ? (n[s] as Node | undefined) : undefined), tree as Node);
/** A leaf's value in `mode`: the mode's own where it has one, else its value; aliases followed, each hop in that mode. */
const resolve = (tree: Record<string, Node>, path: string, mode: string, hops = 0): unknown => {
  if (hops > 20) throw new Error(`alias chain too long at ${path}`);
  const n = at(tree, path);
  if (!n || !('$value' in n)) throw new Error(`no token ${path}`);
  const v = n.$extensions?.prism3?.modes?.[mode]?.$value ?? n.$value;
  if (typeof v === 'string' && /^\{.+\}$/.test(v)) return resolve(tree, v.slice(1, -1), mode, hops + 1);
  return v;
};
const css = (v: unknown, what: string): string => {
  if (typeof v === 'string') return v;
  if (Array.isArray(v) && v.length === 4) return `cubic-bezier(${v.join(', ')})`;
  throw new Error(`${what}: not a CSS value (${JSON.stringify(v)})`);
};
/** What `motion.preset.<path>` resolves to in `mode`, as CSS. */
const expectedOf = (e: Emitted, presetToken: string, mode: string, after?: string): { duration: string; easing: string; delay: string } => {
  const base = `${e.root}.${presetToken}`;
  return {
    duration: css(resolve(e.tree, `${base}.duration`, mode), `${base}.duration`),
    easing: css(resolve(e.tree, `${base}.easing`, mode), `${base}.easing`),
    // A track with a start waits for it, in the mode in view, in place of its preset's delay (#1756).
    delay: css(resolve(e.tree, after ? `${e.root}.${after}` : `${base}.delay`, mode), after ?? `${base}.delay`),
  };
};
/** The default role each preset plays on, typed: what takes a spring's place under reduced motion (Q-MH6 A). */
const DEFAULT_ROLE: Record<string, string> = { state: 'default', fade: 'enter', crossfade: 'default', move: 'default', reveal: 'enter', draw: 'default', surface: 'enter', expand: 'default', step: 'default', settle: 'enter', pop: 'enter', press: 'default' };
/** The same, under reduced motion: `duration-reduced`, no delay, and a curve in place of a spring. */
const reducedOf = (e: Emitted, presetToken: string, mode: string): { duration: string; easing: string; delay: string } => {
  const base = `${e.root}.${presetToken}`;
  const full = expectedOf(e, presetToken, mode);
  const parts = presetToken.split('.'), name = parts[2]!, exit = parts[3] === 'exit';
  const sprung = String(at(e.tree, `${base}.easing`)?.$value ?? '').includes('.spring-easing.');
  return {
    duration: css(resolve(e.tree, `${base}.duration-reduced`, mode), `${base}.duration-reduced`),
    easing: sprung ? css(resolve(e.tree, `${e.root}.motion.easing-role.${exit ? 'exit' : DEFAULT_ROLE[name]!}`, mode), 'reduced curve') : full.easing,
    delay: css(resolve(e.tree, `${e.root}.motion.duration-ms.0`, mode), 'no delay'),
  };
};
/** A computed time in ms (`0.3s`, `300ms`). */
const msOf = (t: string): number => (t.endsWith('ms') ? parseFloat(t) : parseFloat(t) * 1000);
const load = (id: string, dir: string): Emitted => {
  const tree = JSON.parse(readFileSync(join(dir, `${id}.tokens.json`), 'utf8')) as Record<string, Node>;
  const root = Object.keys(tree).find((k) => !k.startsWith('$'))!;
  const ai = JSON.parse(readFileSync(join(dir, `${id}.ai.json`), 'utf8')) as { motion_patterns: Emitted['patterns'] };
  return { id, tree, root, patterns: ai.motion_patterns };
};

// ── the fixture: aurora's brief with motion edits no example makes, compiled by the engine's CLI ──
const FIXTURE_ID = 'aurora';
const fixtureInput = (): BrandInput => {
  const { input } = parseDesignMd(readFileSync(join(EXAMPLES, 'aurora.design.md'), 'utf8'));
  const mp = (input.motionPersonality ?? {}) as NonNullable<BrandInput['motionPersonality']>;
  input.motionPersonality = {
    ...mp,
    presets: {
      ...(mp.presets ?? {}),
      state: { easing: 'spring.snappy', duration: 'spring-duration.snappy' },   // a spring: hover, release
      pop: { easing: 'easing.calm', exit: { duration: 'duration.slow' } },     // fixed to a curve; a longer exit
      crossfade: { delay: 'delay.hide' },                                       // a delay: the tabs panel
      move: { duration: 'duration.slower' },
    },
    // #1756: `step`'s one track moved off it, so one preset still has no pattern and plays on its specimen.
    patterns: { ...(mp.patterns ?? {}), 'toast/enter': { 'toast.transform': { preset: 'preset.pop' } }, step: { 'slide.transform': { preset: 'preset.move' } },
      // #1756: a start on each of the dialog panel's tracks, a stagger and a step, which the dark mode's tempo moves.
      'dialog/enter': { 'panel.opacity': { after: 'stagger' }, 'panel.transform': { after: 'duration.normal' } } },
  } as BrandInput['motionPersonality'];
  const ml = (input.modeLevers ?? {}) as Record<string, Record<string, unknown>>;
  input.modeLevers = { ...ml, dark: { ...(ml.dark ?? {}), tempo: 'relaxed', easings: { enter: 'expressive' } } } as BrandInput['modeLevers'];
  return input;
};
/** Compare's default (the gate's own reading): the brand with every motion lever dropped but its tempo, the
 *  brand's and each mode's. Compiled by the CLI below, so the default side is held to an emission, not to Studio code. */
const defaultInputOf = (input: BrandInput): BrandInput => {
  const out = JSON.parse(JSON.stringify(input)) as BrandInput & { modeLevers?: Record<string, Record<string, unknown>> };
  const tempo = input.motionPersonality?.tempo;
  if (tempo) out.motionPersonality = { tempo } as BrandInput['motionPersonality'];
  else delete out.motionPersonality;
  for (const lev of Object.values(out.modeLevers ?? {})) if (lev && typeof lev === 'object') delete lev.easings;
  return out;
};
const fixtureDir = mkdtempSync(join(realpathSync(tmpdir()), 'p3-plays-data-'));
const fixtureMd = toDesignMd(fixtureInput());
writeFileSync(join(fixtureDir, 'fixture.design.md'), fixtureMd);
const compile = (md: string, dir: string) => spawnSync(process.execPath, ['--import', 'tsx', join(REPO, 'packages/engine/cli.ts'), md, '--out', dir, '--committed'], { encoding: 'utf8' });
const cli = compile(join(fixtureDir, 'fixture.design.md'), fixtureDir);
/** Each brand's default, compiled into its own directory (a default keeps the brand's name, so its files would collide). */
const defaultEmission = (label: string, input: BrandInput, id: string): Emitted => {
  const dir = join(fixtureDir, `default-${label}`);
  mkdirSync(dir);
  writeFileSync(join(dir, 'default.design.md'), toDesignMd(defaultInputOf(input)));
  const r = compile(join(dir, 'default.design.md'), dir);
  ok(r.status === 0, `${label}: the engine CLI compiles Compare's default (exit ${r.status}${r.status ? `: ${(r.stderr || r.stdout).slice(-400)}` : ''})`);
  return load(id, dir);
};

console.log(`Plays the data (#4571): the motion stage's transitions are the emitted presets\n${'='.repeat(78)}`);
ok(cli.status === 0, `fixture: the engine CLI compiles the fixture brief (exit ${cli.status}${cli.status ? `: ${(cli.stderr || cli.stdout).slice(-400)}` : ''})`);
if (cli.status !== 0) process.exit(1);

/** The brands: the start screen's example chips, against the committed emission, and the fixture, pasted. Each with its
 *  Compare default, compiled here. */
const exampleInput = (id: string): BrandInput => parseDesignMd(readFileSync(join(EXAMPLES, `${id}.design.md`), 'utf8')).input;
/** The tempo the Before arm moves the fixture to, and the fixture at it, compiled. */
const MOVED_TEMPO = 'relaxed';
const movedEmission = (): Emitted => {
  const dir = join(fixtureDir, 'moved');
  mkdirSync(dir);
  const input = fixtureInput();
  ok(input.motionPersonality?.tempo !== MOVED_TEMPO, `fixture: its own tempo isn't ${MOVED_TEMPO}, so moving it changes it`);
  input.motionPersonality = { ...input.motionPersonality, tempo: MOVED_TEMPO } as BrandInput['motionPersonality'];
  writeFileSync(join(dir, 'moved.design.md'), toDesignMd(input));
  const r = compile(join(dir, 'moved.design.md'), dir);
  ok(r.status === 0, `fixture: the engine CLI compiles it at ${MOVED_TEMPO} (exit ${r.status})`);
  return load(FIXTURE_ID, dir);
};
const BRANDS: { label: string; chip?: string; paste?: string; emitted: Emitted; base: Emitted; moved?: Emitted }[] = [
  ...['prism3', 'aurora', 'harbor'].map((id) => ({ label: id, chip: id, emitted: load(id, OUT), base: defaultEmission(id, exampleInput(id), id) })),
  { label: 'fixture', paste: fixtureMd, emitted: load(FIXTURE_ID, fixtureDir), base: defaultEmission('fixture', fixtureInput(), FIXTURE_ID), moved: movedEmission() },
];
// The fixture differs where it means to: a guard that its edits reached the emission at all.
{
  const f = BRANDS.at(-1)!.emitted;
  ok(String(resolve(f.tree, `${f.root}.motion.preset.state.easing`, 'light')).startsWith('linear('), 'fixture: state is eased by a spring in the emission');
  ok(resolve(f.tree, `${f.root}.motion.preset.surface.duration`, 'dark') !== resolve(f.tree, `${f.root}.motion.preset.surface.duration`, 'light'), 'fixture: dark runs at another tempo in the emission');
  ok(f.patterns['toast/enter']?.tracks.find((t) => t.element === 'toast' && t.property === 'transform')?.preset === 'motion.preset.pop', 'fixture: the toast/enter transform track names pop in the agent file');
  // Its default differs where Compare must show it: no spring, the toast's own preset, and dark still at its own tempo.
  const d = BRANDS.at(-1)!.base;
  ok(!String(resolve(d.tree, `${d.root}.motion.preset.state.easing`, 'light')).startsWith('linear('), "fixture: Compare's default drops the spring");
  ok(d.patterns['toast/enter']?.tracks.find((t) => t.element === 'toast' && t.property === 'transform')?.preset === 'motion.preset.fade', "fixture: Compare's default drops the track override");
  ok(resolve(d.tree, `${d.root}.motion.preset.surface.duration`, 'dark') === resolve(f.tree, `${f.root}.motion.preset.surface.duration`, 'dark'), "fixture: Compare's default keeps dark's own tempo");
  // Every track carries a reduced kind in the agent file: the reduced arm's oracle.
  ok(BRANDS.every((x) => Object.values(x.emitted.patterns).every((p) => p.tracks.every((t) => ['keep', 'fade', 'off'].includes(t.reduced ?? '')))), 'every brand: each track names its reduced kind in the agent file');
}

assertBundleFresh({ repo: REPO, bundle: 'apps/studio/dist/main.js', roots: STUDIO_SOURCE_ROOTS, label: 'main.js freshness',
  effect: 'the gate would read the old stage', build: 'npm run -w @prism3/studio build' });

const MIME: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.map': 'application/json', '.css': 'text/css' };
const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  try {
    const p = join(HERE, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname));
    const body = readFileSync(p);
    res.writeHead(200, { 'content-type': MIME[extname(p)] ?? 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
const ORIGIN = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
const browser = await launchWithoutWebFonts(chromium);
/** #4647: every evaluate on every page this suite opens is bounded, so a busy page fails by name in 60 s. Installed
 *  before any page; `lint-chrome-bounds` holds it there. */
const evalBounds = await boundEvaluates(browser, { ms: 60000, where: () => (lastCheck ? `after "${lastCheck.slice(0, 80)}"` : 'before the first check') });

/** The browser's own serialization of a transition's three longhands, for the expected side. */
const normalize = (page: Page, v: { duration: string; easing: string; delay: string }) => page.evaluate((x) => {
  const d = document.createElement('div');
  d.style.transitionProperty = 'opacity';
  d.style.transitionDuration = x.duration;
  d.style.transitionTimingFunction = x.easing;
  d.style.transitionDelay = x.delay;
  document.body.append(d);
  const cs = getComputedStyle(d);
  const out = { duration: cs.transitionDuration, easing: cs.transitionTimingFunction, delay: cs.transitionDelay };
  d.remove();
  return out;
}, v);

/** Each moving element of a pattern on the stage: its computed transition, one entry per property. */
type Moved = { element: string; entries: Record<string, { duration: string; easing: string; delay: string }> };
const movedOn = (page: Page, pattern: string, side = 'brand') => page.evaluate(([p, sd]) => {
  // Splits a computed list on its top-level commas (a `linear()` or `cubic-bezier()` has commas of its own).
  const split = (s: string): string[] => { const out: string[] = []; let depth = 0, cur = ''; for (const ch of s) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; } out.push(cur.trim()); return out; };
  const sideOf = (e: HTMLElement): string => e.closest<HTMLElement>('[data-motion-side]')?.dataset.motionSide ?? '';
  return [...document.querySelectorAll<HTMLElement>('[data-motion-pattern]')].filter((e) => e.dataset.motionPattern === p && sideOf(e) === sd).map((e) => {
    const cs = getComputedStyle(e);
    const props = split(cs.transitionProperty), dur = split(cs.transitionDuration), ease = split(cs.transitionTimingFunction), del = split(cs.transitionDelay);
    // CSS repeats a shorter list to the property count.
    const entries = Object.fromEntries(props.map((pr, i) => [pr, { duration: dur[i % dur.length]!, easing: ease[i % ease.length]!, delay: del[i % del.length]! }]));
    return { element: e.dataset.motionElement ?? '', entries };
  });
}, [pattern, side] as const) as Promise<Moved[]>;

/** Each timeline bar: its track, its preset, and where it and its lane sit on screen, in px. */
type Bar = { track: string; preset: string; left: number; width: number; laneLeft: number; laneWidth: number };
const timelineOf = (page: Page, side = 'brand') => page.evaluate((sd) => [...document.querySelectorAll<HTMLElement>('[data-p3="motion-timeline-bar"]')]
  .filter((b) => b.closest<HTMLElement>('[data-motion-side]')?.dataset.motionSide === sd)
  .map((b) => {
    const r = b.getBoundingClientRect();
    const l = (b.parentElement ?? b).getBoundingClientRect();
    return { track: b.dataset.motionTrack ?? '', preset: b.dataset.preset ?? '', left: r.left, width: r.width, laneLeft: l.left, laneWidth: l.width };
  }), side) as Promise<Bar[]>;
/** Each timeline row of a side: its track, its reduced kind, whether it is marked changed, its label, and whether it has
 *  a bar. */
type Row = { track: string; reduced: string | null; changed: boolean; label: string; mark: string | null; bar: boolean };
const rowsOf = (page: Page, side = 'brand') => page.evaluate((sd) => [...document.querySelectorAll<HTMLElement>('[data-p3="motion-timeline-row"]')]
  .filter((r) => r.closest<HTMLElement>('[data-motion-side]')?.dataset.motionSide === sd)
  .map((r) => ({ track: r.dataset.motionTrack ?? '', reduced: r.dataset.reduced ?? null, changed: r.dataset.changed === 'true',
    label: (r.querySelector('.mo-tl-ms')?.textContent ?? '').trim(), mark: r.querySelector('[data-p3="motion-timeline-changed"]')?.textContent ?? null, bar: !!r.querySelector('[data-p3="motion-timeline-bar"]') })), side) as Promise<Row[]>;
/** Turn one of the stage's view switches on or off, and wait for the repaint to show it. */
const setSwitch = async (page: Page, role: string, on: boolean): Promise<void> => {
  const sel = `[data-p3="${role}"]`;
  if ((await page.locator(sel).getAttribute('aria-checked')) !== String(on)) await hooks.click(page.locator(sel));
  await page.waitForFunction(([q, v]) => document.querySelector(q)?.getAttribute('aria-checked') === v, [sel, String(on)] as const, { timeout: 5000 });
};
/** Choose what the stage compares with, and wait for the repaint to show it (two sides, or one for off). */
const chooseCompare = async (page: Page, v: 'off' | 'before' | 'default'): Promise<void> => {
  await hooks.selectOption(page.locator('[data-p3="motion-stage-compare"]'), v);
  await page.waitForFunction((x) => (document.querySelector('[data-p3="motion-stage-compare"]') as HTMLSelectElement | null)?.value === x
    && document.querySelectorAll('[data-p3="motion-side-cap"]').length === (x === 'off' ? 0 : 2), v, { timeout: 5000 });
};
/** The pattern on the stage: its preset chosen, its Used by chip clicked. */
const showPattern = async (page: Page, e: Emitted, pattern: string): Promise<void> => {
  await choosePreset(page, e.patterns[pattern]!.tracks[0]!.preset.replace(/^motion\.preset\./, '').replace(/\.exit$/, ''));
  await hooks.click(page.locator(`[data-p3="motion-used-by-chip"][data-pattern="${pattern}"]`));
  await page.waitForFunction((p) => document.querySelector('[data-p3="motion-scene"]')?.getAttribute('data-pattern') === p, pattern, { timeout: 5000 });
};
const usedByChips = (page: Page) => page.locator('[data-p3="motion-used-by-chip"]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.pattern ?? ''));

const choosePreset = async (page: Page, preset: string): Promise<void> => {
  const tile = page.locator(`[data-p3="motion-tile"][data-preset="${preset}"]`);
  if (!(await tile.count())) await hooks.click(page.locator('[data-p3="motion-wall-more"]'));
  await hooks.click(tile, { timeout: 15000 });
  await page.waitForFunction((p) => (document.querySelector('[data-p3="motion-stage-preset"]') as HTMLElement | null)?.dataset.preset === p, preset, { timeout: 5000 });
};
const chooseMode = async (page: Page, mode: string): Promise<void> => {
  const sel = page.locator('[data-p3="mode-select"]');
  if (await sel.isVisible()) await hooks.selectOption(sel, mode);
  else {
    // #5291, #5345 step 4: with an added brand the segments are the picked brand's appearances; pick the brand that has the mode
    // first, in the top bar's menu (the head holds no brand select).
    const seg = page.locator(`[data-p3="mode-option"][data-mode="${mode}"]`);
    if (!(await seg.count()) && await page.locator('[data-p3="brand-switcher"]').count()) {
      await hooks.click(page.locator('[data-p3="brand-switcher"]'));
      await hooks.click(page.locator(`[data-p3="brand-menu-brand"][data-brand="${mode.startsWith('brand-b-') ? 'Brand B' : 'Prism3'}"]`));
      await seg.waitFor({ timeout: 5000 });
    }
    await hooks.click(seg);
  }
  await page.waitForFunction((m) => document.querySelector(`[data-p3="mode-option"][data-mode="${m}"]`)?.getAttribute('aria-checked') === 'true'
    || (document.querySelector('[data-p3="mode-select"]') as HTMLSelectElement | null)?.value === m, mode, { timeout: 5000 });
};

/** Compare one element's entry for a CSS property with what its preset resolves to. */
const compare = async (page: Page, where: string, got: Moved | undefined, cssProp: string, want: { duration: string; easing: string; delay: string }): Promise<void> => {
  const entry = got?.entries[cssProp];
  ok(!!entry, `${where} (${cssProp}): the element is drawn and transitions ${cssProp}${got ? ` (has ${Object.keys(got.entries).join(', ')})` : ' (no element)'}`);
  if (!entry) return;
  const w = await normalize(page, want);
  ok(entry.duration === w.duration, `${where} (${cssProp}): duration ${w.duration}${entry.duration === w.duration ? '' : `, got ${entry.duration}`}`);
  ok(entry.easing === w.easing, `${where} (${cssProp}): easing ${w.easing.length > 60 ? `${w.easing.slice(0, 60)}…` : w.easing}${entry.easing === w.easing ? '' : `, got ${entry.easing.slice(0, 80)}`}`);
  ok(entry.delay === w.delay, `${where} (${cssProp}): delay ${w.delay}${entry.delay === w.delay ? '' : `, got ${entry.delay}`}`);
};

type Want = { duration: string; easing: string; delay: string };
/** Every track of `pattern` against its preset, as the stage's elements compute it now. */
const checkPattern = async (page: Page, at: string, pattern: string, tracks: { element: string; property: string }[], wants: Map<string, Want>, when: string, side = 'brand'): Promise<void> => {
  const moved = await movedOn(page, pattern, side);
  for (const t of tracks) {
    const key = `${t.element}.${t.property}`;
    const el = moved.find((m) => m.element === t.element);
    for (const cssProp of CSS_OF[t.property] ?? []) await compare(page, `${at}: pattern '${pattern}' track '${key}' ${when}`, el, cssProp, wants.get(key)!);
  }
};
/** Press the stage's Play or Replay, and say which it was. `play()` rewrites each mover's transition as it runs. */
const press = async (page: Page): Promise<string> => {
  const btn = page.locator('[data-p3="motion-stage-play"]');
  const label = ((await btn.textContent()) ?? '').trim();
  await hooks.click(btn);
  return label;
};
/** #4816: from now on, log every CSS transition that starts playing on the page (`transitionstart`: its active phase
 *  began, so one cancelled before it began is not logged). A read of what runs right after a press was a race on a
 *  loaded machine: a short transition could start and finish before the read, and both sides read 0. Read with
 *  `playedOn` instead. Each call starts a fresh log. With `redrawn`, only elements drawn after this call count (#5372):
 *  a Motion edit redraws the stage, so a transition still to start on the elements drawn before it is the last press's,
 *  and counting it passed an edit that played nothing. */
const logTransitions = (page: Page, redrawn = false) => page.evaluate((re) => {
  const w = window as unknown as { __p3Tx: { t: EventTarget | null; prop: string }[]; __p3TxOld: Set<EventTarget | null>; __p3TxOn?: boolean };
  w.__p3Tx = [];
  w.__p3TxOld = new Set(re ? document.querySelectorAll('[data-motion-pattern]') : []);
  if (w.__p3TxOn) return;
  w.__p3TxOn = true;
  document.addEventListener('transitionstart', (e) => { if (!w.__p3TxOld.has(e.target)) w.__p3Tx.push({ t: e.target, prop: e.propertyName }); }, true);
}, redrawn);
/** #4816: how many CSS transitions on the stage's elements of `pattern` (on each side asked, `null` for either; with
 *  `element` and `prop`, only that element's transitions of that property) have started playing since the last
 *  `logTransitions`. Waits, bounded (5 s), for every side asked to have one, then reads. */
const playedOn = async (page: Page, pattern: string, sides: (string | null)[], element: string | null = null, prop: string | null = null): Promise<number[]> => {
  const count = ([p, sds, elm, pr]: readonly [string, (string | null)[], string | null, string | null]) => {
    const log = (window as unknown as { __p3Tx?: { t: EventTarget | null; prop: string }[] }).__p3Tx ?? [];
    return sds.map((sd) => log.filter((r) => {
      const x = r.t as HTMLElement | null;
      return !!x?.dataset && x.dataset.motionPattern === p && (sd === null || x.closest<HTMLElement>('[data-motion-side]')?.dataset.motionSide === sd)
        && (elm === null || x.dataset.motionElement === elm) && (pr === null || r.prop === pr);
    }).length);
  };
  const args = [pattern, sides, element, prop] as const;
  // The same count, as a predicate: a page function cannot close over `count`, so it travels as its source.
  await page.waitForFunction(`(${count.toString()})(${JSON.stringify(args)}).every((n) => n > 0)`, null, { timeout: 5000 }).catch(() => {});
  return page.evaluate(count, args);
};
/** The Loops row (#4693): each loop's role, the curve its component names, typed here (docs/34). */
const LOOP_CURVES: Record<string, string> = { spin: 'linear', sweep: 'calm' };
/** Each loop element on the stage: its role and kind, its computed animation, and how many animations run on it. */
type Looped = { role: string; kind: string; name: string; duration: string; easing: string; count: string; running: number };
const loopsOf = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-p3="motion-loops"] [data-motion-loop-el]')].map((e) => {
  const cs = getComputedStyle(e);
  return { role: e.closest<HTMLElement>('[data-motion-loop]')?.dataset.motionLoop ?? '', kind: e.dataset.motionLoopEl ?? '', name: cs.animationName,
    duration: cs.animationDuration, easing: cs.animationTimingFunction, count: cs.animationIterationCount,
    running: e.getAnimations().filter((a) => a.playState === 'running').length };
})) as Promise<Looped[]>;
/** The browser's own serialization of an animation's duration and curve, for the expected side. */
const normalizeAnim = (page: Page, v: { duration: string; easing: string }) => page.evaluate((x) => {
  const d = document.createElement('div');
  d.style.animationDuration = x.duration;
  d.style.animationTimingFunction = x.easing;
  document.body.append(d);
  const cs = getComputedStyle(d);
  const out = { duration: cs.animationDuration, easing: cs.animationTimingFunction };
  d.remove();
  return out;
}, v);
/** Every loop, both kinds: drawn, and still (`when` is at rest, or after a Motion edit) or running on its emitted timing. */
const checkLoops = async (page: Page, e: Emitted, at: string, mode: string, when: string, playing: boolean): Promise<void> => {
  const got = await loopsOf(page);
  for (const [role, curve] of Object.entries(LOOP_CURVES)) {
    const kinds = got.filter((x) => x.role === role).map((x) => x.kind);
    ok(kinds.includes('full'), `${at}: loop '${role}' is drawn on the Loops row (kinds ${JSON.stringify(kinds)})`);
    ok(kinds.includes('reduced'), `${at}: loop '${role}': its reduced substitute is drawn beside it (kinds ${JSON.stringify(kinds)})`);
    for (const kind of ['full', 'reduced']) {
      const x = got.find((y) => y.role === role && y.kind === kind);
      if (!x) continue;
      const where = `${at}: loop '${role}' ${kind} ${when}`;
      if (!playing) { ok(x.running === 0 && x.name === 'none', `${where}: still until Play, nothing loops on its own (R8; ${x.running} running, animation ${x.name})`); continue; }
      const want = await normalizeAnim(page, {
        duration: css(resolve(e.tree, `${e.root}.motion.${kind === 'full' ? 'duration' : 'duration-reduced'}.${role}`, mode), role),
        easing: css(resolve(e.tree, `${e.root}.motion.easing.${curve}`, mode), curve),
      });
      ok(x.running > 0, `${where}: it runs (${x.running} running)`);
      ok(x.duration === want.duration, `${where}: duration ${want.duration}${x.duration === want.duration ? '' : `, got ${x.duration}`}`);
      ok(x.easing === want.easing, `${where}: easing ${want.easing}${x.easing === want.easing ? '' : `, got ${x.easing}`}`);
      ok(x.count !== 'infinite' && Number(x.count) >= 1, `${where}: a set number of passes, then it stops (R8; ${x.count})`);
    }
  }
};
/** SHAPES YOU CAN SEE (#5816). Each surface by its component, typed here: the element, and whether the component has a
 *  shadow (`components/{dialog,toast,tooltip,popover}.ts`). */
const SURFACES: Record<string, { element: string; shadow: boolean }> = {
  dialog: { element: 'panel', shadow: true }, toast: { element: 'toast', shadow: true },
  tooltip: { element: 'tooltip', shadow: false }, popover: { element: 'popover', shadow: true },
};
/** The least a fill or a border differs from what is behind it. 1.1 sits over the panel's gray on a white page (1.07) and
 *  under the faintest pair the brands mean to show, the Dialog on its scrim in dark (1.14); a hairline is thin, so more. */
const FILL_FLOOR = 1.1, BORDER_FLOOR = 1.5;
type Rgba = [number, number, number, number];
const rgbaOf = (v: string): Rgba => {
  const m = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/.exec(v);
  if (!m) throw new Error(`not an rgb() color: ${v}`);
  return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
};
const over = (top: Rgba, under: Rgba): Rgba => [0, 1, 2].map((i) => top[i]! * top[3] + under[i]! * (1 - top[3])).concat(1) as Rgba;
const contrastOf = (a: Rgba, b: Rgba): number => {
  const lum = (c: Rgba): number => [0.2126, 0.7152, 0.0722].reduce((n, w, i) => { const x = c[i]! / 255; return n + w * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); }, 0);
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};
type Shape = { fill: string; borders: { width: number; color: string }[]; shadow: string; behind: string[] };
/** Each element `sel` finds on the scene: its computed fill, borders and shadow, and the fill of everything drawn before it
 *  that covers it whole, bottom first (the page, a scrim; never the page's lines, which only cross it). */
const shapesOf = (page: Page, sel: string) => page.evaluate((q) => {
  const scene = document.querySelector<HTMLElement>('[data-p3="motion-scene"]');
  if (!scene) return [];
  const all = [scene, ...scene.querySelectorAll<HTMLElement>('*')];
  return [...scene.querySelectorAll<HTMLElement>(q)].map((e) => {
    const cs = getComputedStyle(e), r = e.getBoundingClientRect(), s = scene.getBoundingClientRect();
    // Only the part inside the scene is drawn, so that is the part something behind has to cover.
    const [l, t, ri, bo] = [Math.max(r.left, s.left + 1), Math.max(r.top, s.top + 1), Math.min(r.right, s.right - 1), Math.min(r.bottom, s.bottom - 1)];
    const behind = all.slice(0, all.indexOf(e)).filter((x) => { const b = x.getBoundingClientRect(); return b.left <= l && b.top <= t && b.right >= ri && b.bottom >= bo; });
    return { fill: cs.backgroundColor, shadow: cs.boxShadow, behind: behind.map((x) => getComputedStyle(x).backgroundColor),
      borders: (['Top', 'Right', 'Bottom', 'Left'] as const).map((k) => ({ width: cs[`border${k}Style`] === 'none' ? 0 : parseFloat(cs[`border${k}Width`]), color: cs[`border${k}Color`] })) };
  });
}, sel) as Promise<Shape[]>;
/** One shape can be seen: its fill, or all four of its borders, against what is behind it. */
const checkShape = (at: string, x: Shape): void => {
  const under = x.behind.map(rgbaOf).reduce((below, layer) => over(layer, below), [255, 255, 255, 1]);
  const fill = over(rgbaOf(x.fill), under);
  const byFill = contrastOf(fill, under);
  const byBorder = Math.min(...x.borders.map((b) => (b.width > 0 ? contrastOf(over(rgbaOf(b.color), fill), under) : 1)));
  const seen = byFill >= FILL_FLOOR || byBorder >= BORDER_FLOOR;
  const said = `fill ${byFill.toFixed(2)}:1, border ${byBorder.toFixed(2)}:1 against what is behind it`;
  ok(seen, `#5816 ${at} can be seen: its fill differs from what is behind it, or its border does (${said})`);
};
/** Every surface the stage draws, at rest in the mode in view: each pattern of the four components, and the cards. */
const checkShapes = async (page: Page, e: Emitted, at: string, mode: string): Promise<void> => {
  const patterns = Object.keys(e.patterns).filter((p) => p.split('/')[0]! in SURFACES);
  const seen = new Set<string>();
  for (const pattern of patterns) {
    const component = pattern.split('/')[0]!, want = SURFACES[component]!;
    await showPattern(page, e, pattern);
    const got = await shapesOf(page, `[data-motion-pattern="${pattern}"][data-motion-element="${want.element}"]`);
    ok(got.length === 1, `${at}: '${pattern}' draws one ${want.element} (${got.length})`);
    for (const x of got) {
      seen.add(component);
      checkShape(`${at}: '${pattern}' ${want.element}`, x);
      ok((x.shadow !== 'none') === want.shadow, `${at}: '${pattern}' ${want.element} ${want.shadow ? 'has its component\'s shadow' : 'has no shadow, as its component'} (${x.shadow})`);
    }
  }
  ok(seen.size === Object.keys(SURFACES).length, `${at}: a shape was read for each of ${Object.keys(SURFACES).join(', ')} (${[...seen].join(', ') || 'none'})`);
  await choosePreset(page, 'step');
  const cards = await shapesOf(page, '.mo-card');
  ok(cards.length === 4, `${at}: the step specimen draws four cards (${cards.length})`);
  for (const [i, x] of cards.entries()) checkShape(`${at}: step card ${i + 1}`, x);
};
/** A reduced pattern's tracks against their reduced timings and kinds (the agent file's), as the stage computes them now. */
const checkReduced = async (page: Page, at: string, pattern: string, tracks: Track[], wants: Map<string, Want>, when: string, side = 'brand'): Promise<void> => {
  const moved = await movedOn(page, pattern, side);
  const still = (where: string, el: Moved | undefined, cssProp: string, kind: string): void => {
    const entry = el?.entries[cssProp];
    ok(!!el && (!entry || msOf(entry.duration) === 0), `${where} (${cssProp}): ${kind}, it does not transition${entry && msOf(entry.duration) !== 0 ? `, got ${entry.duration}` : el ? '' : ' (no element)'}`);
  };
  for (const t of tracks) {
    const key = `${t.element}.${t.property}`;
    const where = `${at}: pattern '${pattern}' track '${key}' reduced ${when}`;
    const el = moved.find((m) => m.element === t.element);
    if (t.reduced === 'keep') { for (const cssProp of CSS_OF[t.property] ?? []) await compare(page, where, el, cssProp, wants.get(key)!); continue; }
    // A fade swaps the movement for the element's opacity, unless the element's own opacity track already carries it.
    if (t.reduced === 'fade' && !tracks.some((o) => o.element === t.element && o.property === 'opacity')) await compare(page, `${where} as a fade`, el, 'opacity', wants.get(key)!);
    for (const cssProp of CSS_OF[t.property] ?? []) still(where, el, cssProp, t.reduced ?? '?');
  }
};
/** Each bar starts at its delay and is as long as its duration (#4676 item 1): shares of the longest delay + duration
 *  over every side drawn, both from the emitted tree, within 1px of its lane. */
const barsTell = (at: string, bars: Bar[], times: Map<string, Want>, total: number): void => {
  for (const x of bars) {
    const w = times.get(x.track);
    if (!w) { ok(false, `${at}: bar '${x.track}' has a track in the emission`); continue; }
    const start = (msOf(w.delay) / total) * x.laneWidth, len = (msOf(w.duration) / total) * x.laneWidth;
    const good = Math.abs(x.left - x.laneLeft - start) <= 1 && Math.abs(x.width - len) <= 1;
    ok(good, `${at}: bar '${x.track}' starts at its delay and is as long as its duration (${w.delay} + ${w.duration} of ${total}ms${good ? '' : `: want ${start.toFixed(1)}+${len.toFixed(1)}px, got ${(x.left - x.laneLeft).toFixed(1)}+${x.width.toFixed(1)}px`})`);
  }
};
/** The longest delay + duration among `times`, in ms. */
const totalOf = (...times: Want[][]): number => Math.max(1, ...times.flat().map((w) => msOf(w.delay) + msOf(w.duration)));
/** A Motion edit that leaves the brand as it was: the tempo moved to another value, then back. The second edit changes
 *  the data the stage drew, so the stage plays once by itself (D9 A), on the brand's own timings again. False where the
 *  mode's controls are held (a derived mode, Q59). The transition log starts just before the second edit, on the elements
 *  that edit draws, so `playedOn` then reads that edit's own play and nothing left over (#5372). */
const TEMPO_CHIPS: Record<string, string> = { snappy: '[data-p3="tempo-snappy"]', standard: '[data-p3="tempo-standard"]', relaxed: '[data-p3="tempo-relaxed"]' };
const motionEdit = async (page: Page): Promise<boolean> => {
  const now = await page.evaluate((chips) => Object.keys(chips).find((t) => {
    const c = document.querySelector<HTMLButtonElement>(chips[t]!);
    return c && !c.disabled && c.getAttribute('aria-checked') === 'true';
  }) ?? null, TEMPO_CHIPS);
  if (!now) return false;
  // A refused edit puts its chip back (#5734), so a wait that runs out goes on: nothing plays, and the caller's arm says so.
  const checked = (t: string) => page.waitForFunction((sel) => document.querySelector(sel)?.getAttribute('aria-checked') === 'true', TEMPO_CHIPS[t]!, { timeout: 5000 }).catch(() => {});
  const other = Object.keys(TEMPO_CHIPS).find((t) => t !== now)!;
  await hooks.click(page.locator(TEMPO_CHIPS[other]!));
  await checked(other);
  await logTransitions(page, true);
  await hooks.click(page.locator(TEMPO_CHIPS[now]!));
  await checked(now);
  return true;
};
/** One time axis (§3.2): every lane starts at the same x and is as wide, and two tracks on the same duration and delay
 *  (by the emitted tree, not by the stage) draw bars of the same start and length, within 1px. */
const timelineAxis = (at: string, bars: Bar[], wants: Map<string, Want>): void => {
  const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1;
  const lanes = bars.filter((x) => !near(x.laneLeft, bars[0]!.laneLeft) || !near(x.laneWidth, bars[0]!.laneWidth));
  ok(bars.length > 0 && lanes.length === 0, `${at}: the timeline's lanes share one time axis (${bars.map((x) => `${x.track} ${x.laneLeft.toFixed(1)}+${x.laneWidth.toFixed(1)}`).join(', ')})`);
  for (const [i, x] of bars.entries()) for (const y of bars.slice(i + 1)) {
    const wx = wants.get(x.track), wy = wants.get(y.track);
    if (!wx || !wy || wx.duration !== wy.duration || wx.delay !== wy.delay) continue;
    const same = near(x.left, y.left) && near(x.width, y.width);
    ok(same, `${at}: tracks '${x.track}' and '${y.track}' (${wx.duration}, delay ${wx.delay}) draw equal bars${same ? '' : `, got ${x.left.toFixed(1)}+${x.width.toFixed(1)} and ${y.left.toFixed(1)}+${y.width.toFixed(1)}`}`);
  }
};

/** Open a brand from the start screen (its example chip, or its design.md pasted) at Theme › Motion. */
const openMotion = async (page: Page, b: { chip?: string; paste?: string }): Promise<void> => {
  await page.goto(`${ORIGIN}/index.html`, { waitUntil: 'networkidle' });
  if (b.chip) await hooks.click(page.locator('[data-p3="start-example"]').filter({ hasText: b.chip }));
  else {
    await openPaste(hooks, page);
    await hooks.fill(page.locator('[data-p3="start-paste"]'), b.paste!);
    await hooks.click(page.locator('[data-p3="start-import"]'));
  }
  await hooks.need(page, '[data-p3="frame"]');
  await hooks.click(page.locator('[data-p3="tab-motion"]'));
  await hooks.need(page, '[data-p3="motion-stage-block"]');
};
/** The modes the preview offers. */
const modesOf = (page: Page) => page.evaluate(() => {
  const sel = document.querySelector<HTMLSelectElement>('[data-p3="mode-select"]');
  const fromSel = sel ? [...sel.options].map((o) => o.value) : [];
  const fromRadios = [...document.querySelectorAll<HTMLElement>('[data-p3="mode-option"]')].map((r) => r.dataset.mode ?? '');
  return [...new Set([...fromSel, ...fromRadios])].filter(Boolean);
});

try {
  for (const b of BRANDS) {
    const e = b.emitted;
    console.log(`\n${b.label} (${e.root})\n${'-'.repeat(78)}`);
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    // tsx compiles this file with esbuild's keepNames, which wraps a named function in `__name(…)`; a function this
    // suite hands the page carries that call, so the page gets the identity it stands for.
    await ctx.addInitScript('globalThis.__name = (f) => f;');
    const page = await ctx.newPage();
    await hooks.watch(page);
    const errors: string[] = [];
    page.on('pageerror', (x) => errors.push(`uncaught: ${x.message}`));
    try {
      await openMotion(page, b);
      // The stage as it opens, before a tile is pressed: pressing one plays it, and its button says Replay from then on.
      const first = await press(page);

      const presets = Object.keys((at(e.tree, `${e.root}.motion.preset`) ?? {}) as object).filter((k) => !k.startsWith('$'));
      const patternNames = Object.keys(e.patterns);
      ok(patternNames.length >= MIN_PATTERNS, `${b.label}: the agent file lists ${patternNames.length} patterns (floor ${MIN_PATTERNS})`);
      const usersOf = (preset: string): string[] => patternNames.filter((p) => e.patterns[p]!.tracks.some((t) => t.preset === `motion.preset.${preset}` || t.preset === `motion.preset.${preset}.exit`));

      // USED BY, once per brand: each preset's chips are the patterns that name it or its exit half.
      for (const preset of presets) {
        await choosePreset(page, preset);
        const chips = await usedByChips(page);
        const want = usersOf(preset);
        const shown = await page.locator('[data-p3="motion-used-by-chip"]').evaluateAll((els) => els.map((x) => (x.textContent ?? '').trim()));
        for (const [i, p] of chips.entries()) ok(CHIP_LABELS[p] !== undefined && shown[i] === CHIP_LABELS[p], `${b.label}: Used by ${preset}'s chip '${p}' reads ${JSON.stringify(CHIP_LABELS[p] ?? '(no approved label)')} (owner, #4665, #4676; reads ${JSON.stringify(shown[i])})`);
        ok(JSON.stringify([...chips].sort()) === JSON.stringify([...want].sort()), `${b.label}: Used by ${preset} is ${want.length ? want.join(', ') : 'nothing (a specimen)'}${JSON.stringify([...chips].sort()) === JSON.stringify([...want].sort()) ? '' : `, got ${chips.join(', ') || 'nothing'}`}`);
      }
      const unlabeled = patternNames.filter((p) => !(p in CHIP_LABELS));
      ok(unlabeled.length === 0, `${b.label}: every pattern the agent file lists has an approved chip label${unlabeled.length ? ` (none for ${unlabeled.join(', ')})` : ''}`);

      const modes = await modesOf(page);
      ok(modes.length >= 2, `${b.label}: the preview offers ${modes.length} modes (${modes.join(', ')})`);
      const pressed = new Set<string>([first]);
      let edits = 0;
      for (const mode of modes) {
        await chooseMode(page, mode);
        // THE LOOPS (#4693): still on a fresh paint, running on their emitted timings once Play is pressed.
        await checkLoops(page, e, `${b.label} ${mode}`, mode, 'at rest', false);
        pressed.add(await press(page));
        await checkLoops(page, e, `${b.label} ${mode}`, mode, 'after Play', true);
        let patternsSeen = 0;
        let tracksSeen = 0;
        for (const [pi, pattern] of patternNames.entries()) {
          const tracks = e.patterns[pattern]!.tracks;
          const preset = tracks[0]!.preset.replace(/^motion\.preset\./, '').replace(/\.exit$/, '');
          await choosePreset(page, preset);
          await hooks.click(page.locator(`[data-p3="motion-used-by-chip"][data-pattern="${pattern}"]`));
          await page.waitForFunction((p) => document.querySelector('[data-p3="motion-scene"]')?.getAttribute('data-pattern') === p, pattern, { timeout: 5000 });
          const cap = await page.evaluate(() => document.querySelector('[data-p3="motion-stage-block"] .mo-scene-cap')?.textContent ?? '');
          const capLabel = CHIP_LABELS[pattern];
          ok(!!capLabel && (cap === capLabel || cap.startsWith(`${capLabel} · `)), `${b.label} ${mode}: pattern '${pattern}': the caption starts with its chip label ${JSON.stringify(capLabel ?? '(no approved label)')} (owner, #4676; says ${JSON.stringify(cap)})`);
          const bars = await timelineOf(page);
          ok(bars.length === tracks.length, `${b.label} ${mode}: pattern '${pattern}': the timeline has one bar per track (${bars.length} of ${tracks.length})`);
          patternsSeen++;
          const wants = new Map<string, { duration: string; easing: string; delay: string }>();
          for (const t of tracks) wants.set(`${t.element}.${t.property}`, await normalize(page, expectedOf(e, t.preset, mode, t.after)));
          for (const t of tracks) {
            const key = `${t.element}.${t.property}`;
            const bar = bars.find((x) => x.track === key);
            ok(!!bar && `motion.preset.${bar.preset}` === t.preset, `${b.label} ${mode}: pattern '${pattern}' track '${key}': its timeline bar names ${t.preset.replace(/^motion\.preset\./, '')}${bar ? (`motion.preset.${bar.preset}` === t.preset ? '' : `, got ${bar.preset}`) : ', no bar'}`);
            tracksSeen++;
          }
          timelineAxis(`${b.label} ${mode}: pattern '${pattern}'`, bars, wants);
          barsTell(`${b.label} ${mode}: pattern '${pattern}'`, bars, wants, totalOf([...wants.values()]));
          // At rest, then after Play or Replay: `play()` rewrites every mover's transition, and that is what plays.
          await checkPattern(page, `${b.label} ${mode}`, pattern, tracks, wants, 'at rest');
          const label = await press(page);
          pressed.add(label);
          await checkPattern(page, `${b.label} ${mode}`, pattern, tracks, wants, `after ${label}`);
          // Once per mode, on its first pattern: a Motion edit plays the stage by itself (D9 A); then Replay.
          // In an added brand's mode too: the edit is written to all of that brand's modes, so the engine takes it (#5734).
          if (pi === 0 && await motionEdit(page)) {
            edits++;
            const [played] = await playedOn(page, pattern, ['brand']);
            ok(played > 0, `${b.label} ${mode}: pattern '${pattern}': a Motion edit plays the stage (${played} transitions played)`);
            await checkLoops(page, e, `${b.label} ${mode}`, mode, 'after a Motion edit', false);
            await checkPattern(page, `${b.label} ${mode}`, pattern, tracks, wants, 'after a Motion edit');
            const again = await press(page);
            ok(again === 'Replay', `${b.label} ${mode}: after a Motion edit the stage's button says Replay (says ${again})`);
            await checkPattern(page, `${b.label} ${mode}`, pattern, tracks, wants, `after ${again}, after a Motion edit`);
          }
        }
        ok(patternsSeen === patternNames.length && tracksSeen > 0, `${b.label} ${mode}: every pattern reached through the stage (${patternsSeen} of ${patternNames.length}, ${tracksSeen} tracks)`);

        // The specimens: the presets no pattern names, each on every property its specimen moves, at rest and played.
        for (const preset of presets.filter((p) => usersOf(p).length === 0)) {
          await choosePreset(page, preset);
          await hooks.need(page, '[data-p3="motion-used-by-none"]');
          const cap = await page.evaluate(() => document.querySelector('[data-p3="motion-stage-block"] .mo-scene-cap')?.textContent ?? null);
          ok(cap === preset, `${b.label} ${mode}: specimen '${preset}': the caption is the preset's name (owner, #4665; says ${JSON.stringify(cap)})`);
          const want = expectedOf(e, `motion.preset.${preset}`, mode);
          for (const when of ['at rest', 'played'] as const) {
            const label = when === 'played' ? await press(page) : '';
            const moved = await movedOn(page, `specimen:${preset}`);
            const props = moved.flatMap((m) => Object.keys(m.entries).map((p) => [m, p] as const));
            const tag = when === 'played' ? `after ${label}` : 'at rest';
            ok(props.length > 0, `${b.label} ${mode}: specimen '${preset}' ${tag}: moves something (${props.map(([m, p]) => `${m.element}.${p}`).join(', ') || 'nothing'})`);
            for (const [m, p] of props) await compare(page, `${b.label} ${mode}: specimen '${preset}' element '${m.element}' ${tag}`, m, p, want);
          }
        }

        // THE WALL (#5484): each tile plays its own preset's emitted timing, in this mode, on the elements it moves.
        let tilesSeen = 0;
        for (const preset of presets) {
          const name = await page.evaluate((p) => document.querySelector<HTMLElement>(`[data-p3="motion-tile"][data-preset="${p}"] [data-pattern]`)?.dataset.pattern ?? null, preset);
          if (name === null) { ok(false, `${b.label} ${mode}: tile '${preset}' is drawn on the wall`); continue; }
          const at = `${b.label} ${mode}: tile '${preset}'`;
          if (name.startsWith('specimen:')) {
            const want = expectedOf(e, `motion.preset.${preset}`, mode);
            const moved = await movedOn(page, name, 'tile');
            ok(name === `specimen:${preset}` && moved.length > 0, `${at}: a preset no component uses moves its own sample (${name})`);
            for (const m of moved) for (const p of Object.keys(m.entries)) await compare(page, `${at} element '${m.element}'`, m, p, want);
          } else {
            const tracks = e.patterns[name]?.tracks ?? [];
            ok(tracks.some((t) => t.preset === `motion.preset.${preset}`), `${at}: its scene, ${name}, moves something on ${preset}`);
            const wants = new Map<string, Want>();
            for (const t of tracks) wants.set(`${t.element}.${t.property}`, await normalize(page, expectedOf(e, t.preset, mode, t.after)));
            await checkPattern(page, `${at}`, name, tracks, wants, 'at rest', 'tile');
          }
          tilesSeen++;
        }
        ok(tilesSeen === presets.length, `${b.label} ${mode}: the wall draws a tile for every preset (${tilesSeen} of ${presets.length})`);

        await checkShapes(page, e, `${b.label} ${mode}`, mode);

        // REDUCED MOTION (§3.3): the switch on, every pattern and specimen again, each track as its kind says.
        await setSwitch(page, 'motion-stage-reduced-view', true);
        let reducedSeen = 0;
        const kinds = new Set<string>();
        for (const pattern of patternNames) {
          const tracks = e.patterns[pattern]!.tracks;
          await showPattern(page, e, pattern);
          const at = `${b.label} ${mode}: pattern '${pattern}'`;
          const rw = new Map<string, Want>();
          for (const t of tracks) rw.set(`${t.element}.${t.property}`, await normalize(page, reducedOf(e, t.preset, mode)));
          const rows = await rowsOf(page);
          for (const t of tracks) {
            const key = `${t.element}.${t.property}`;
            const r = rows.find((x) => x.track === key);
            kinds.add(t.reduced ?? '?');
            const shows = !!r && r.reduced === t.reduced && (t.reduced === 'off' ? !r.bar && r.label.endsWith(` · ${KIND_WORD.off}`)
              : r.bar && (t.reduced === 'fade') === r.label.includes(` · ${KIND_WORD.fade} · `) && !r.label.endsWith(` · ${KIND_WORD.off}`));
            ok(shows, `${at} reduced: the timeline row '${key}' shows ${t.reduced}${t.reduced === 'off' ? ', with no bar' : ''}${shows ? '' : ` (${JSON.stringify(r ?? 'no row')})`}`);
          }
          const on = tracks.filter((t) => t.reduced !== 'off').map((t) => rw.get(`${t.element}.${t.property}`)!);
          barsTell(`${at} reduced`, await timelineOf(page), rw, totalOf(on));
          await checkReduced(page, `${b.label} ${mode}`, pattern, tracks, rw, 'at rest');
          const label = await press(page);
          await checkReduced(page, `${b.label} ${mode}`, pattern, tracks, rw, `after ${label}`);
          // A fade really fades: the element's opacity is moving once Play is pressed.
          for (const t of tracks.filter((x) => x.reduced === 'fade')) await logTransitions(page).then(() => press(page)).then(async (l) =>
            ok((await playedOn(page, pattern, ['brand'], t.element, 'opacity'))[0] > 0, `${at} reduced: track '${t.element}.${t.property}' fades: its element's opacity moves after ${l}`));
          reducedSeen++;
        }
        ok(reducedSeen === patternNames.length && kinds.has('keep') && kinds.has('off'), `#4571 ${b.label} ${mode}: every pattern played reduced (${reducedSeen} of ${patternNames.length}; kinds ${[...kinds].join(', ')})`);
        for (const preset of presets.filter((p) => usersOf(p).length === 0)) {
          await choosePreset(page, preset);
          const want = reducedOf(e, `motion.preset.${preset}`, mode);
          for (const when of ['at rest', 'played'] as const) {
            const label = when === 'played' ? await press(page) : '';
            const moved = await movedOn(page, `specimen:${preset}`);
            const props = moved.flatMap((m) => Object.keys(m.entries).filter((p) => msOf(m.entries[p]!.duration) > 0 && p !== 'none').map((p) => [m, p] as const));
            const tag = when === 'played' ? `after ${label}` : 'at rest';
            ok(props.length > 0, `${b.label} ${mode}: specimen '${preset}' reduced ${tag}: still shows a cue (${props.map(([m, p]) => `${m.element}.${p}`).join(', ') || 'nothing'})`);
            for (const [m, p] of props) await compare(page, `${b.label} ${mode}: specimen '${preset}' element '${m.element}' reduced ${tag}`, m, p, want);
          }
        }
        await setSwitch(page, 'motion-stage-reduced-view', false);
      }

      // COMPARE (§3.4, Q-MO5 A): the fixture in every mode, each example in its first; with Reduced motion on too in the
      // fixture's first mode.
      let marks = 0;
      const compareSides = async (mode: string, which: 'before' | 'default', now: Emitted, base: Emitted, reduced: boolean): Promise<void> => {
        const tag = `Compare ${which === 'before' ? 'Before' : 'Default'}${reduced ? ', reduced' : ''}`;
        for (const [pi, pattern] of patternNames.entries()) {
          await showPattern(page, now, pattern);
          const at = `${b.label} ${mode}: ${tag}: pattern '${pattern}'`;
          const caps = await page.locator('[data-p3="motion-side-cap"]').allTextContents();
          ok(JSON.stringify(caps) === JSON.stringify(SIDE_CAPS[which]), `#5484 ${at}: two sides, ${SIDE_CAPS[which].join(' then ')} (${JSON.stringify(caps)})`);
          const of = (x: Emitted, t: Track) => (reduced ? reducedOf(x, t.preset, mode) : expectedOf(x, t.preset, mode, t.after));
          const bt = now.patterns[pattern]!.tracks, dt = base.patterns[pattern]!.tracks;
          const bw = new Map<string, Want>(), dw = new Map<string, Want>();
          for (const t of bt) bw.set(`${t.element}.${t.property}`, await normalize(page, of(now, t)));
          for (const t of dt) dw.set(`${t.element}.${t.property}`, await normalize(page, of(base, t)));
          // One time axis across the two sides: the longest of either.
          const live = (ts: Track[], w: Map<string, Want>) => ts.filter((t) => !reduced || t.reduced !== 'off').map((t) => w.get(`${t.element}.${t.property}`)!);
          const total = totalOf(live(bt, bw), live(dt, dw));
          barsTell(`${at}: brand side`, await timelineOf(page, 'brand'), bw, total);
          barsTell(`${at}: base side`, await timelineOf(page, 'base'), dw, total);
          marks += await checkMarks(at, bt, dt, bw, dw, reduced, which);
          ok((await rowsOf(page, 'base')).every((r) => !r.changed), `${at}: no base row is marked changed`);
          const check = reduced ? checkReduced : checkPattern;
          const pre = `${b.label} ${mode}: ${tag}`;
          await check(page, `${pre}: brand side`, pattern, bt, bw, 'at rest', 'brand');
          await check(page, `${pre}: base side`, pattern, dt, dw, 'at rest', 'base');
          await logTransitions(page);
          const label = await press(page);
          if (pi === 0 || !reduced) {
            const [rb, rd] = await playedOn(page, pattern, ['brand', 'base']);
            ok(rb > 0 && rd > 0, `${at}: one ${label} plays both sides (${rb} and ${rd} transitions played)`);
          }
          await check(page, `${pre}: brand side`, pattern, bt, bw, `after ${label}`, 'brand');
          await check(page, `${pre}: base side`, pattern, dt, dw, `after ${label}`, 'base');
        }
      };
      /** A brand row is marked exactly where its preset, timing or reduced kind differs from the baseline's. Against the
       *  brand as it was, a track whose time moved says the time it had; every other mark is "changed". */
      const checkMarks = async (at: string, bt: Track[], dt: Track[], bw: Map<string, Want>, dw: Map<string, Want>, reduced: boolean, which: 'before' | 'default'): Promise<number> => {
        const rows = await rowsOf(page, 'brand');
        let n = 0;
        for (const t of bt) {
          const key = `${t.element}.${t.property}`;
          const d = dt.find((x) => `${x.element}.${x.property}` === key);
          const want = !d || d.preset !== t.preset || JSON.stringify(bw.get(key)) !== JSON.stringify(dw.get(key)) || (reduced && d.reduced !== t.reduced);
          const got = rows.find((r) => r.track === key);
          if (want) n++;
          const was = d ? msOf(dw.get(key)!.duration) : 0;
          const moved = which === 'before' && !!d && msOf(bw.get(key)!.duration) !== was && !(reduced && (d.reduced === 'off' || t.reduced === 'off'));
          const words = !want ? null : moved ? `was ${Math.round(was)}ms` : 'changed';
          ok(got?.changed === want && got.mark === words, `${at}: track '${key}' is ${want ? `marked ${JSON.stringify(words)}` : 'not marked'}${got?.changed === want && got.mark === words ? '' : `, got ${JSON.stringify(got?.mark ?? null)}`}`);
        }
        return n;
      };
      for (const [mi, mode] of modes.entries()) {
        if (b.label !== 'fixture' && mi > 0) break;
        await chooseMode(page, mode);
        await chooseCompare(page, 'default');
        for (const reduced of b.label === 'fixture' && mi === 0 ? [false, true] : [false]) {
          await setSwitch(page, 'motion-stage-reduced-view', reduced);
          await compareSides(mode, 'default', e, b.base, reduced);
        }
        await setSwitch(page, 'motion-stage-reduced-view', false);
        await chooseCompare(page, 'off');
      }
      if (b.moved) {
        // BEFORE (#5484): the tempo moved on the page, in the brand's first mode.
        const mode = modes[0]!;
        await chooseMode(page, mode);
        await hooks.click(page.locator(TEMPO_CHIPS[MOVED_TEMPO]!));
        await page.waitForFunction((sel) => document.querySelector(sel)?.getAttribute('aria-checked') === 'true', TEMPO_CHIPS[MOVED_TEMPO]!, { timeout: 5000 });
        const marksWas = marks;
        await chooseCompare(page, 'before');
        for (const reduced of [false, true]) {
          await setSwitch(page, 'motion-stage-reduced-view', reduced);
          await compareSides(mode, 'before', b.moved, e, reduced);
        }
        await setSwitch(page, 'motion-stage-reduced-view', false);
        ok(marks > marksWas, `${b.label}: Compare Before marks the tracks a tempo change re-timed (${marks - marksWas})`);
        await chooseCompare(page, 'off');
        const pattern = 'dialog/enter';
        const offMarks = async (at: string, base: Emitted): Promise<number> => {
          await showPattern(page, b.moved!, pattern);
          const w = async (x: Emitted) => { const m = new Map<string, Want>(); for (const t of x.patterns[pattern]!.tracks) m.set(`${t.element}.${t.property}`, await normalize(page, expectedOf(x, t.preset, mode, t.after))); return m; };
          return checkMarks(at, b.moved!.patterns[pattern]!.tracks, base.patterns[pattern]!.tracks, await w(b.moved!), await w(base), false, 'before');
        };
        ok(await offMarks(`${b.label} ${mode}: Compare off, after the edit: pattern '${pattern}'`, e) > 0, `${b.label} ${mode}: with Compare off, the timeline says what the edit changed`);
        // A new visit starts from the brand as it is now.
        await hooks.click(page.locator('[data-p3="tab-layout"]'));
        await hooks.click(page.locator('[data-p3="tab-motion"]'));
        await hooks.need(page, '[data-p3="motion-stage-block"]');
        ok(await offMarks(`${b.label} ${mode}: Motion opened again: pattern '${pattern}'`, b.moved) === 0, `${b.label} ${mode}: Motion opened again marks nothing`);
      }
      // The fixture's motion edits differ from the default, so Compare marks some tracks; prism3 sets no motion lever.
      if (b.label === 'fixture') ok(marks > 0, `fixture: Compare marks the tracks its motion edits changed (${marks})`);
      if (b.label === 'prism3') ok(marks === 0, `prism3: Compare marks nothing, since prism3 sets no motion lever beyond tempo (${marks})`);
      ok(pressed.has('Play') && pressed.has('Replay'), `${b.label}: the stage was read after Play and after Replay (${[...pressed].join(', ') || 'neither'})`);
      ok(edits > 0, `${b.label}: the stage was read after a Motion edit in ${edits} mode(s)`);
      ok(errors.length === 0, `${b.label}: no page errors${errors.length ? ` (${errors.slice(0, 3).join(' | ')})` : ''}`);
    } catch (x) {
      ok(false, `${b.label}: the run reached its end (${firstLineAndWhy(x)})`);
    } finally { await ctx.close(); }
  }

  // SHAPES YOU CAN SEE (#5816), for the two example brands the timing runs above leave out, so all five are read. The
  // reference brand's brief declares Light alone; its pattern names are read from the committed `ref-legacy` agent file.
  for (const [label, id, count] of [['ref-standard', 'ref-standard', 4], ['ref-legacy-redesign', 'ref-legacy', 1]] as const) {
    console.log(`\n${label}, shapes only\n${'-'.repeat(78)}`);
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await ctx.addInitScript('globalThis.__name = (f) => f;');
    const page = await ctx.newPage();
    await hooks.watch(page);
    try {
      await openMotion(page, { paste: readFileSync(join(EXAMPLES, `${label}.design.md`), 'utf8') });
      const modes = await modesOf(page);
      ok(modes.length === count, `${label}: the preview offers its ${count} mode(s) (${modes.join(', ')})`);
      for (const mode of modes) {
        await chooseMode(page, mode);
        await checkShapes(page, load(id, OUT), `${label} ${mode}`, mode);
      }
    } catch (x) {
      ok(false, `${label}: the shapes were read to the end (${firstLineAndWhy(x)})`);
    } finally { await ctx.close(); }
  }
} finally {
  await browser.close();
  server.close();
  rmSync(fixtureDir, { recursive: true, force: true });
}

hooks.report(ok);
console.log(`bounded calls (#4647): ${evalBounds.calls} settled; the slowest took ${(evalBounds.slowestMs / 1000).toFixed(1)}s of the 60s bound`);
console.log(`\n${executed - failed}/${executed} passed`);
if (failed) { console.error(`✗ plays the data: ${failed} failed`); process.exit(1); }
console.log('✓ plays the data');
