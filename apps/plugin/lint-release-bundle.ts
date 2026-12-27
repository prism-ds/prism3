/**
 * THE RELEASE BUNDLE CARRIES NO DEV-ONLY CODE (#2530, owner Q239 A).
 *
 *   npx tsx apps/plugin/lint-release-bundle.ts      (after `build` AND `build:release`, which builds both releases)
 *
 * The plugin has two builds. `dist/` is the DEV build every lane imports: `PRISM3_DEV` true, the agent link's
 * desktop bridge relay (`ws://localhost:17331`) and the manifest's `devAllowedDomains`. `release/` is the RELEASE
 * build (`node build.mjs --release`): `PRISM3_DEV` false, every `if (PRISM3_DEV)` branch dropped, and a manifest with
 * no dev domains. Figma honours `devAllowedDomains` only for a development import, so nothing in Figma itself keeps
 * dev code out of a release. This gate does.
 *
 * ── HOW IT COMPARES TWO INDEPENDENT THINGS (docs/34) ───────────────────────────────────────────────
 *
 * SUBJECT: the built `release/main.js`, `release/ui.html` and `release/manifest.json`, the bytes a release hands Figma.
 *
 * EXPECTED: `DEV_ONLY` and `NETWORK_ONLY` below, authored here from what that code IS (`run-code`; the relay's URL and factory), never
 * read from either bundle. A list derived from the bundle could not fail (docs/34 shape 2).
 *
 * ── THE MARKERS ARE NOT VACUOUS ───────────────────────────────────────────────────────────────────
 *
 * A marker that names nothing passes on every release bundle. So each marker must also be FOUND in the dev build
 * (`dist/`) it came from. When the dev code is renamed or removed, that check fails and names the marker, rather than
 * leaving a gate that checks for code nobody writes any more. And `selfCheck()` runs each pattern on a positive
 * control (which must match) and a negative one (which must not).
 *
 * ── THE MANIFEST ──────────────────────────────────────────────────────────────────────────────────
 *
 * `release/manifest.json` must be the plugin's own `manifest.json` with exactly two differences: the bundle paths
 * point beside it (`main.js`, `ui.html`), and `networkAccess.devAllowedDomains` is gone. Anything else that differs
 * fails by name.
 *
 * ── TWO RELEASES (#3138) ──────────────────────────────────────────────────────────────────────────
 *
 * `build:release` builds "Prism3 Studio" (`release/`) and "Prism3 Studio Offline" (`release-offline/`). Both are held
 * to the dev-only markers above. The offline manifest is the release one plus `manifest-offline.json` (its name, id
 * and networkAccess), and its `allowedDomains` is `["none"]`, written here as a literal: the literal that held
 * `release/` until the network build listed its domains. Those domains are `lint-network-reach.ts`'s.
 *
 * ── THE RELAY IS NETWORK-ONLY (#3147) ─────────────────────────────────────────────────────────────
 *
 * Since #3147 Phase 1 the desktop bridge relay is not dev-only: it sits behind `PRISM3_NETWORK`, so it ships in
 * "Prism3 Studio" (`release/`) and its origin is in that manifest's `allowedDomains`. Its two markers moved from
 * `DEV_ONLY` to `NETWORK_ONLY`: present in `dist/` and `release/`, absent from `release-offline/`. `run-code` stays
 * in `DEV_ONLY`, absent from both releases (Q3147.4 A: no arbitrary code in a release).
 *
 * ── THE FILE SCAN SHIPS (#2075 S2) ────────────────────────────────────────────────────────────────
 *
 * The file facts scan was dev-only (#2853, #4718's Q1 A). The owner's Q-SA11 A replaced that when Start's review screen
 * shipped: `scan-facts` and the scan behind it ship in both released plugins, and Start's "From this Figma file" posts
 * `scan-file`. So `SHIPPED`'s markers must be present in `dist/`, `release/` and `release-offline/`. Two of them were
 * `DEV_ONLY` markers before (`dev-command-scan-facts`, `dev-facts-format`); they flipped from absent to present.
 * BY-NAME MUTATION (#2075 S2's PR): the scan's branch in `agent-dispatch.ts` put back behind `PRISM3_DEV &&` →
 * `[scan-facts-command]` fails as absent from both releases.
 *
 * Since #3218 the main thread's side of it is network-only too: the pairing token's clientStorage key and its readers sit
 * behind `PRISM3_NETWORK` in `main.ts`, so `[bridge-token]` checks `main.js` the same way.
 *
 * BY-NAME MUTATIONS (each proven red, then restored; #3147's are in its PR's table): `main.ts`'s `PRISM3_DEV` guard on
 * the `ui-ready` read of the kept Agent link switch replaced with `true` → `[dev-agent-link-kept]` and `[dev-agent-link-kept-notice]` fail on both releases (#4994); `main.ts`'s three
 * `PRISM3_NETWORK` guards on the token replaced with `true` → `[bridge-token]` fails on `release-offline/main.js` (#3218);
 * `PRISM3_NETWORK` dropped from `build.mjs`'s main-entry define → the same (the harness fallback reads it as the network
 * build); the relay's `if (PRISM3_NETWORK)`
 * changed to `if (true)` → `[bridge-relay-url]` and `[bridge-relay]` fail on `release-offline/ui.html`; changed back to
 * `if (PRISM3_DEV)` → both fail as absent from `release/ui.html`; the dispatcher's `PRISM3_DEV &&` guard on `run-code`
 * removed → `[dev-command-name]` fails on both releases. Before #3147: the dispatcher's `PRISM3_DEV &&` guards removed (#2530 PR 2) →
 * `[dev-command-name]` and `[dev-command-eval]` fail on `release/main.js`; `dev-commands.ts` back to a DIRECT eval →
 * the same two (a direct eval stops esbuild dropping the module); the relay's `if (PRISM3_DEV)` guard removed in
 * `agent-link-ui.ts` → `[bridge-relay-url]` and `[bridge-relay]` failed on `release/ui.html` (they are network-only
 * now); `minifySyntax` dropped from the release build → the dead branch kept as text keeps the module; the manifest's
 * `delete … devAllowedDomains` removed in `build.mjs` → `release/manifest.json carries no devAllowedDomains` fails.
 *
 * ── LEDGER IN THE PANEL (review of #6656) ─────────────────────────────────────────────────────────
 *
 * The rename ledger (`component-renames.ts`) is the main thread's: an update reads it, and the panel never does. It is not
 * tree-shaken (its rows are built with `.map`), so ONE import from it into the panel's graph carries all of it, about
 * 10 KB of `ui.html`'s ceiling. `LEDGER_ROW` is one name only a ledger row holds, typed here: it must be in each
 * build's `main.js` (so its absence means something) and in none's `ui.html`. BY-NAME MUTATION: `index.ts` taking
 * `sourceIdOf` through `component-renames.ts` again → `[rename-ledger]` fails on all three `ui.html`.
 *
 * ── NO PASTE SHELL IN ANY PLUGIN BUILD (#5000) ────────────────────────────────────────────────────
 *
 * The CLI and MCP paste turn a plan into plugin JS (`packages/engine/anatomy-paste.ts`, `@prism3/engine/paste`). The
 * plugin runs its own executor, so none of that text is code a plugin build runs, and before #5000 tens of KB of it
 * shipped in every build anyway (#4995 measured 54 KB of `release/main.js`): a template that interpolates a call is not
 * provably pure, so tree-shaking kept it beside the projector. `PASTE_ONLY` below names one line of each payload
 * template, typed here from what each template IS; `PASTE IN BUNDLE` fails when any of them is in `dist/`, `release/`
 * or `release-offline/`, `main.js` or `ui.html`. Dev builds count too: the dev build is the one every lane imports.
 *
 * NOT VACUOUS: each marker must be FOUND in the paste shell's own output, the chunked payload it builds for
 * `PASTE_CONTROL` (the one def whose set carries all five templates), so a renamed line fails here by name rather than
 * leaving a check for text nobody emits. The import half of the same promise, a bundled root importing the paste
 * entry, is `lint-engine-facade.ts`'s `PASTE ONLY`.
 *
 * BY-NAME MUTATIONS (#5000's PR): `apps/plugin/src/write-components.ts` importing `planToPluginJs` from
 * `@prism3/engine/paste` and calling it → `[paste-preamble]`, `[paste-build]`, `[paste-declare-props]` and
 * `[paste-icon-swaps]` fail on the three `main.js` (the executor is main-thread code; `[paste-chunk]` stays green, the
 * single-member payload carries no chunk body), and the facade's `PASTE ONLY` names the import; `PAYLOAD_PREAMBLE`
 * moved back into `anatomy-figma.ts` without an annotation (exported for the paste shell) → `[paste-preamble]` fails on
 * all six bundles, the facade green.
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { componentDefs, figmaAnatomySet } from '@prism3/engine/components';
import { planSetChunks } from '@prism3/engine/paste';

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST = resolve(HERE, 'dist');
const RELEASE = resolve(HERE, 'release');
/** The offline variant (#3138): `build.mjs --release --offline`, built by `build:release` beside `release/`. */
const RELEASE_OFFLINE = resolve(HERE, 'release-offline');

type Bundle = 'main.js' | 'ui.html';
type Marker = { name: string; re: RegExp; in: readonly Bundle[]; positive: string; negative: string; what: string };

// Authored from what the dev-only code is, NOT read from a bundle (docs/34). A new dev-only piece adds its marker here.
// Absent from BOTH releases.
const DEV_ONLY: readonly Marker[] = [
  {
    // #5563: Remap waits for its match and Apply steps (`shell/pages.ts` `REMAP_AREA`): no tile on a release's rail.
    name: 'dev-remap-tile',
    re: /label:\s*["']Remap["']/,
    in: ['ui.html'],
    positive: '{ id: "remap", label: "Remap" }',
    negative: '{ id: "remap", label: "Remaps" }',
    what: "Remap's place in the rail, held out of a release until it can match and apply (#5563)",
  },
  {
    name: 'dev-remap-page',
    re: /["']remap-page["']/,
    in: ['ui.html'],
    positive: 'hook(h("div", "p3-docs"), "remap-page")',
    negative: 'hook(h("div", "p3-docs"), "remap-pages")',
    what: "Remap's page (`shell/remap.ts`), held out of a release with its tile (#5563)",
  },
  {
    // The build leaves the page's rules out too (`DEV_ONLY`, `chrome/esbuild-plugin.mjs`), so no class of it is named at all.
    name: 'dev-remap-styles',
    re: /p3-remap/,
    in: ['ui.html'],
    positive: '.p3-remap-head{display:flex}',
    negative: '.p3-review-head{display:flex}',
    what: "Remap's styles, which nothing in a release can match (#5563)",
  },
  {
    name: 'dev-command-name',
    re: /\brun-code\b/,
    in: ['main.js'],
    positive: 'var RUN_CODE = "run-code";',
    negative: 'var RUN_CODE = "run-codes";',
    what: 'the dev-only `run-code` command (`dev-commands.ts`), its name, parse and messages',
  },
  {
    name: 'dev-command-eval',
    re: /\(0,\s*eval\)/,
    in: ['main.js'],
    positive: 'pending = (0, eval)(wrapped);',
    negative: 'pending = (0, evaluate)(wrapped);',
    what: "the dev-only command's evaluation (`dev-commands.ts`): no eval of any kind ships in a release",
  },
  {
    // #4994 (owner decision, 2026-12-06): a dev build remembers the Agent link's switch across launches; a release build
    // keeps it off at every launch, so it carries neither the clientStorage key nor its reader and writer (`main.ts`).
    name: 'dev-agent-link-kept',
    re: /prism3:agent-link-on/,
    in: ['main.js'],
    positive: 'AGENT_LINK_KEY = "prism3:agent-link-on"',
    negative: 'THEME_PREF_KEY = "prism3:agent-link"',
    what: "the dev build's remembered Agent link switch (`main.ts` `AGENT_LINK_KEY`): a release starts with the link off",
  },
  {
    // #4994 (owner decision C, 2026-12-06): the notice a dev build shows when it switches the link on by itself at launch
    // (`agent-run-notice.ts` `AGENT_KEPT_ON_LINE`). Only the dev-only restore uses it, so a release carries none of it.
    // Authored from the DRAFT wording: when the owner rewords it, this marker moves with it (the dist/ check says so).
    name: 'dev-agent-link-kept-notice',
    re: /left on last time/,
    in: ['main.js'],
    positive: 'AGENT_KEPT_ON_LINE = "Agent link on \u2014 left on last time."',
    negative: 'AGENT_KEPT_ON_LINE = "Agent link on \u2014 left off last time."',
    what: "the dev build's notice that the Agent link came on by itself (`agent-run-notice.ts` `AGENT_KEPT_ON_LINE`)",
  },
];

/** THE FILE SCAN SHIPS (#2075 S2, owner decision Q-SA11 A, which replaced #4718's Q1 A): the file facts scan left dev-only
 *  when Start's review screen shipped. So each marker must be PRESENT in the dev build and in BOTH releases. Until #2075 S2
 *  the first two were `DEV_ONLY` markers (`dev-command-scan-facts`, `dev-facts-format`), absent from both releases; they
 *  flipped from absent to present here. Authored from what the scan is, not read from a bundle. */
const SHIPPED: readonly Marker[] = [
  {
    // #2853: the agent link's `scan-facts` command (`scan-facts.ts`), a step at a time, read-only.
    name: 'scan-facts-command',
    re: /\bscan-facts\b/,
    in: ['main.js'],
    positive: 'var SCAN_FACTS = "scan-facts";',
    negative: 'var SCAN_FACTS = "scan-factsheet";',
    what: 'the `scan-facts` command (`scan-facts.ts`), its name, parse and messages',
  },
  {
    // The report the scan assembles (`file-facts.ts` through `file-facts-run.ts`), in the main thread.
    name: 'scan-facts-format',
    re: /prism3-file-facts\//,
    in: ['main.js', 'ui.html'],
    positive: 'var FILE_FACTS_FORMAT = "prism3-file-facts/0.2";',
    negative: 'var FILE_FACTS_FORMAT = "prism3-file-fact/0.2";',
    what: 'the file facts scan (`file-facts.ts` through `file-facts-run.ts`) in the main thread, and the format the review reads in the panel',
  },
  {
    // #2075 S2: Start's "From this Figma file" asks for it (`panel-scan.ts`), in both contexts.
    name: 'panel-scan-message',
    re: /["']scan-file["']/,
    in: ['main.js', 'ui.html'],
    positive: 'post({ type: "scan-file" });',
    negative: 'post({ type: "scan-files" });',
    what: "Start's scan message (`messages.ts` `scan-file`), posted by the panel and answered by `panel-scan.ts`",
  },
];

/** THE NETWORK-ONLY CODE (#3147, the owner's Q3147.1 A and Q3147.5 A): the desktop bridge relay left dev-only and ships in
 *  "Prism3 Studio", behind `PRISM3_NETWORK`. So each marker must be PRESENT in the dev build and in `release/`, and ABSENT
 *  from `release-offline/`, which offers the mailbox only. Authored from what the relay is, not read from a bundle. */
const NETWORK_ONLY: readonly Marker[] = [
  {
    name: 'bridge-relay-url',
    re: /localhost:17331|\b17331\b/,
    in: ['ui.html'],
    positive: 'var BRIDGE_PORT = 17331;',
    negative: 'var BRIDGE_PORT = 173310;',
    what: "the agent link's desktop bridge port (`agent-bridge-relay.ts`), listed in the network manifest's allowedDomains",
  },
  {
    name: 'bridge-relay',
    re: /\bcreateBridgeRelay\b/,
    in: ['ui.html'],
    positive: 'relay = createBridgeRelay({',
    negative: 'relay = createBridgeRelayed({',
    what: "the relay's factory (`agent-bridge-relay.ts`)",
  },
  {
    // #3218: the main thread keeps the relay's pairing token in clientStorage. The offline build has no relay, so it reads none.
    name: 'bridge-token',
    re: /prism3:bridge-token/,
    in: ['main.js'],
    positive: 'BRIDGE_TOKEN_KEY = "prism3:bridge-token"',
    negative: 'THEME_PREF_KEY = "prism3:theme-pref"',
    what: "the main thread's clientStorage key for the bridge's pairing token (`main.ts`, `sendBridgeToken` and the paired/unpaired handlers)",
  },
];

/** THE PASTE SHELL (#5000): one line of each payload template in `anatomy-paste.ts`, typed from the template, never read
 *  from a bundle or from the module. Code lines, not comments: `stripPayloadComments` drops a payload's comments, and
 *  the non-vacuity check reads the payload. Absent from every plugin build, dev and release. */
const PASTE_ONLY: readonly { name: string; text: string; what: string }[] = [
  { name: 'paste-preamble', text: 'const seenTail=new Map();', what: '`PAYLOAD_PREAMBLE`, the payload\'s variable, style and component lookup' },
  { name: 'paste-build', text: 'SET_BORDER={r:0x97/255', what: '`PAYLOAD_BUILD`, the payload\'s recursive node builder' },
  { name: 'paste-declare-props', text: "byBareName.set(k.split('#')[0],k)", what: '`PAYLOAD_DECLARE_PROPS`, the payload\'s component properties' },
  { name: 'paste-icon-swaps', text: 'const isw=PROPS.filter(', what: '`PAYLOAD_ICON_SWAPS`, the payload\'s preferred icons (#4164)' },
  { name: 'paste-chunk', text: 'const PROPS=readable?PROPS_ALL:[];', what: '`PAYLOAD_CHUNK_BODY`, the chunked set payload' },
];
/** The def whose chunked payload carries all five templates: an INSTANCE_SWAP that prefers the icons, so `PAYLOAD_ICON_SWAPS`. */
const PASTE_CONTROL = 'list-item';

/** LEDGER IN THE PANEL: the set name the #5629 combine row moves the old brand-toned flush icon button aside under. */
const LEDGER_ROW = 'flush-icon-button-primary';

let failed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  console.log(`  ${cond ? '✓' : '✗'} ${label}${!cond && detail ? `\n      ${detail}` : ''}`);
  if (!cond) failed++;
};
const read = (dir: string, f: string): string => {
  const p = resolve(dir, f);
  return existsSync(p) ? readFileSync(p, 'utf8') : '';
};
const near = (text: string, re: RegExp): string => {
  const m = re.exec(text);
  return m ? `…${text.slice(Math.max(0, m.index - 60), m.index + 60).replace(/\s+/g, ' ')}…` : '';
};

console.log('\nRelease bundle — no dev-only code (#2530)\n');

// The detector first: a pattern that cannot match, or matches everything, makes every other check meaningless.
for (const m of [...DEV_ONLY, ...NETWORK_ONLY, ...SHIPPED]) {
  ok(m.re.test(m.positive) && !m.re.test(m.negative), `detector [${m.name}]: matches its positive control and not its negative`);
}

const dev: Record<Bundle, string> = { 'main.js': read(DIST, 'main.js'), 'ui.html': read(DIST, 'ui.html') };
// Both release builds (#3138): "Prism3 Studio" in release/, "Prism3 Studio Offline" in release-offline/.
const RELEASES = [['release', RELEASE], ['release-offline', RELEASE_OFFLINE]] as const;
const rels = RELEASES.map(([name, dir]) => [name, { 'main.js': read(dir, 'main.js'), 'ui.html': read(dir, 'ui.html') }] as const);
for (const f of ['main.js', 'ui.html'] as const) {
  ok(dev[f].length > 100_000, `dist/${f} is a real bundle (${dev[f].length} bytes)`, 'run `npm run -w @prism3/plugin build` first');
  for (const [name, rel] of rels) {
    ok(rel[f].length > 100_000, `${name}/${f} is a real bundle (${rel[f].length} bytes)`, 'run `npm run -w @prism3/plugin build:release` first');
  }
}

for (const m of DEV_ONLY) {
  for (const f of m.in) {
    ok(m.re.test(dev[f]), `[${m.name}] is in the dev build's dist/${f}, so its absence from a release means something`,
      `the marker no longer names code the dev build carries (${m.what}): update DEV_ONLY with the code`);
    for (const [name, rel] of rels) ok(rel[f].length > 0 && !m.re.test(rel[f]), `[${m.name}] is absent from ${name}/${f}: ${m.what}`, near(rel[f], m.re));
  }
}

// The rename ledger (review of #6656): the main thread carries it, the panel does not.
for (const [name, built] of [['dist', dev] as const, ...rels]) {
  ok(built['main.js'].includes(LEDGER_ROW), `[rename-ledger] is in ${name}/main.js, so its absence from the panel means something`,
    `"${LEDGER_ROW}" is no longer a ledger row: give LEDGER_ROW another name only a row holds`);
  ok(built['ui.html'].length > 0 && !built['ui.html'].includes(LEDGER_ROW), `[rename-ledger] is absent from ${name}/ui.html: the panel reads no rename, so it carries none`,
    near(built['ui.html'], new RegExp(LEDGER_ROW)));
}

// The file scan (#2075 S2, Q-SA11 A): in the dev build and in both releases.
for (const m of SHIPPED) {
  for (const f of m.in) {
    ok(m.re.test(dev[f]), `[${m.name}] is in the dev build's dist/${f}`, `the marker no longer names code the dev build carries (${m.what}): update SHIPPED with the code`);
    for (const [name, rel] of rels) ok(m.re.test(rel[f]), `[${m.name}] is present in ${name}/${f}: both released plugins ship ${m.what} (Q-SA11 A)`,
      'the scan is gated out of a release: since #2075 S2 it ships in both, so no `PRISM3_DEV` guard may hold it');
  }
}

// The relay (#3147): in the dev build and "Prism3 Studio", never in "Prism3 Studio Offline".
const [, netRel] = rels[0];
const [, offRel] = rels[1];
for (const m of NETWORK_ONLY) {
  for (const f of m.in) {
    ok(m.re.test(dev[f]), `[${m.name}] is in the dev build's dist/${f}`, `the marker no longer names code the dev build carries (${m.what}): update NETWORK_ONLY with the code`);
    ok(m.re.test(netRel[f]), `[${m.name}] is present in release/${f}: the network build ships ${m.what}`,
      'the relay is gated out of the network release: it sits behind PRISM3_NETWORK since #3147, not PRISM3_DEV');
    ok(offRel[f].length > 0 && !m.re.test(offRel[f]), `[${m.name}] is absent from release-offline/${f}: the offline build offers the mailbox only`, near(offRel[f], m.re));
  }
}

// #4869: a release shortens internal names and keeps each function's own beside it, so an error's trace still says where it
// happened. The names are typed here, for each file: one for each part an error is read from. `dist/`, which shortens nothing,
// must still declare each. BY-NAME MUTATION: `keepNames` off in either entry of `build.mjs` → `[function-names]`, for each name in that file.
const TRACED: Record<Bundle, readonly string[]> = {
  'main.js': ['assertNever', 'applyTheme', 'figmaAnatomySet', 'resolveAllModes', 'brandTheme'],
  'ui.html': ['mountFrame', 'mountUpdateFile', 'figmaCommit', 'brandTheme', 'resolveAllModes'],
};
for (const f of ['main.js', 'ui.html'] as const) for (const n of TRACED[f]) {
  ok(new RegExp(`\\b(?:function|var|let|const)\\s+${n}\\b|\\b${n} = `).test(dev[f]), `[function-names] dist/${f} declares ${n}, so its name in a release means something`,
    'the function was renamed or left this file: name another in TRACED');
  for (const [name, rel] of rels) ok(rel[f].includes(`"${n}")`), `[function-names] ${name}/${f} keeps the name ${n}, so an error's trace still prints it`,
    'names are shortened without `keepNames` (`build.mjs`)');
}

// A function that hands out its own source gives shortened names in a release and works in `dist/`, so it would break only once
// published (`nestVariantMatchSrc` and the paste shell's others, which no plugin build carries). BY-NAME MUTATION: a function read
// with `.toString()` in a file a bundle reaches → `[function-text]`.
const SELF_TEXT = /\.toString\(\)/;
ok(SELF_TEXT.test('var src = nestVariantMatch.toString();') && !SELF_TEXT.test('n.toString(16)'), 'detector [function-text]: matches a function read as text, and not a number written in a base');
for (const f of ['main.js', 'ui.html'] as const) for (const [name, rel] of rels) {
  ok(rel[f].length > 0 && !SELF_TEXT.test(rel[f]), `[function-text] ${name}/${f} reads nothing as text with a bare \`.toString()\`, which would give a function's shortened source`, near(rel[f], SELF_TEXT));
}

// The paste shell (#5000): its own output carries every marker, and no plugin build carries any.
const controlDef = componentDefs.find((d) => d.id === PASTE_CONTROL);
ok(!!controlDef, `PASTE IN BUNDLE: the control def '${PASTE_CONTROL}' exists`, 'pick another def whose set prefers the icons (an INSTANCE_SWAP with preferIcons) and update PASTE_CONTROL');
const pasted = controlDef ? planSetChunks(figmaAnatomySet(controlDef, { swapTarget: 'placeholder' })).map((c) => c.js).join('\n') : '';
const BUILDS = [['dist', dev], ...rels] as const;
for (const m of PASTE_ONLY) {
  ok(pasted.includes(m.text), `PASTE IN BUNDLE [${m.name}] is in the paste shell's own payload for ${PASTE_CONTROL}, so its absence from a build means something`,
    `the marker no longer names a line the paste emits (${m.what}): update PASTE_ONLY with the template`);
  for (const [name, b] of BUILDS) for (const f of ['main.js', 'ui.html'] as const) {
    const at = b[f].indexOf(m.text);
    ok(b[f].length > 0 && at < 0, `PASTE IN BUNDLE [${m.name}] is absent from ${name}/${f}: ${m.what} is the CLI and MCP paste's, and the plugin runs its own executor`,
      at < 0 ? '' : `…${b[f].slice(Math.max(0, at - 60), at + 60).replace(/\s+/g, ' ')}… — a bundled file reaches \`anatomy-paste.ts\`, or a template moved back beside the projector`);
  }
}

// The manifests: the plugin's own, less the dev domains, with the bundle paths beside it; the offline one also takes
// `manifest-offline.json`'s name, id and networkAccess (#3138).
const devManifest = JSON.parse(read(HERE, 'manifest.json') || '{}');
const offlineOverlay = JSON.parse(read(HERE, 'manifest-offline.json') || '{}');
for (const [name, dir] of RELEASES) {
  const relText = read(dir, 'manifest.json');
  const relManifest = relText ? JSON.parse(relText) : null;
  ok(!!relManifest, `${name}/manifest.json exists`);
  ok(!!relManifest && !relText.includes('devAllowedDomains'), `${name}/manifest.json carries no devAllowedDomains`);
  // #2879 (Q613 1 A): the release asks Figma for the team-library list, the library home's one source for a library's name.
  // A literal, not read off `manifest.json`: the equality below is derived from the dev manifest, so it alone cannot see a
  // permission dropped from both.
  // #5176 (owner decision A): `currentuser` too, so a run kept in the file's History names who ran it.
  ok(!!relManifest && isDeepStrictEqual(relManifest.permissions, ['currentuser', 'teamlibrary']),
    `${name}/manifest.json asks for the currentuser and teamlibrary permissions and no other (got ${JSON.stringify(relManifest?.permissions)})`);
  if (relManifest) {
    const expected = structuredClone(devManifest);
    expected.main = 'main.js';
    expected.ui = 'ui.html';
    if (expected.networkAccess) delete expected.networkAccess.devAllowedDomains;
    if (name === 'release-offline') Object.assign(expected, offlineOverlay);
    ok(isDeepStrictEqual(relManifest, expected),
      `${name}/manifest.json is manifest.json with only the bundle paths and devAllowedDomains changed${name === 'release-offline' ? ', plus manifest-offline.json' : ''}`,
      `${name} ${JSON.stringify(relManifest)}`);
  }
}
// `["none"]`, as a literal, now holds the OFFLINE build (#3138): "Prism3 Studio" lists its domains, and
// `lint-network-reach.ts` holds that list. The equality above is derived from the source manifests, so it alone cannot
// see the offline build given a domain.
const offText = read(RELEASE_OFFLINE, 'manifest.json');
ok(!!offText && isDeepStrictEqual(JSON.parse(offText).networkAccess?.allowedDomains, ['none']),
  `release-offline/manifest.json allows no network (allowedDomains ["none"]; got ${offText ? JSON.stringify(JSON.parse(offText).networkAccess?.allowedDomains) : 'no manifest'})`);

console.log(failed ? `\n✗ lint-release-bundle — ${failed} check(s) failed` : '\n✓ lint-release-bundle — the release build carries no dev-only code, and no plugin build the paste shell');
process.exit(failed ? 1 : 0);
