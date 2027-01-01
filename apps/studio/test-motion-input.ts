/**
 * The Motion page's preset writes (#4571, the motion editor's PR 2), in Node, against the real store and the real engine.
 *
 *   npx tsx apps/studio/test-motion-input.ts
 *
 * `src/state/motion-input.ts` writes one preset slot at a time into `motionPersonality.presets.<preset>[.exit].<slot>`,
 * holds the spring rule in the write (a spring easing clears the duration; leaving a spring clears its settle time), and
 * resets a slot or a whole preset with the brand pruned back to its loaded bytes.
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). Every expected write is a JSON literal typed here. "The engine takes it" is
 * the engine's own `brandTheme`, and "it resolves to the edit" reads the engine's resolved preset, never the module's
 * own reader. A reset is held against the brand as loaded, serialized, so pruning is checked byte for byte.
 *
 * #4571 PR 4 adds Compare's baseline (`src/state/motion-default.ts`, Q-ME5 A): the brand with every motion lever dropped
 * but its tempo. Its expected input is a literal typed here, and "it plays the default" is the engine's resolved motion
 * of a brand that never set a lever, compared whole.
 *
 * Mutations this fails by name (each run after a commit): the exit half written at the preset's own path →
 * `#4571 an exit slot writes under .exit`; the spring clear dropped → `#4571 a spring easing over a step clears the
 * duration, and the engine takes it`; the "everywhere" count taken where the preset plays (`patternsReachedBy`) →
 * `#4705 fade everywhere as move changes only the easing …`; the exit default read from the engine's step, not the
 * entrance as resolved → `#4705 an exit half's duration default is the step under its entrance as resolved …`; the
refusal fallback returning no pattern → `#4723 a brand the engine refuses counts every pattern fade plays in …`.
 */
import { brandTheme, type BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import * as store from './src/state/store';
import * as M from './src/state/motion-input';
import { motionBeforeInput, motionDefaultInput } from './src/state/motion-default';
import * as T from './src/state/track-input';
import * as C from './src/state/curve-input';
import * as F from './src/state/feel-input';
import { readFileSync } from 'node:fs';
import { validateDesignMd } from './src/state/start-input';
import { toDesignMd } from '@prism3/engine';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};

const load = (id: string): void => {
  store.initSession(structuredClone((exampleBrands as unknown as Record<string, BrandInput>)[id]!), { kind: 'example', id });
};
const presets = (): unknown => (store.brandState as BrandInput).motionPersonality?.presets;
const resolved = (name: string) => brandTheme(structuredClone(store.brandState) as BrandInput).motion.presets.find((p) => p.preset === name)!;
/** A brand as canonical JSON, keys sorted at every depth: "the same brand" whatever order a parser builds keys in. */
const canon = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : x));
const compiles = (): string => { try { brandTheme(structuredClone(store.brandState) as BrandInput); return ''; } catch (e) { return (e as Error).message; } };

console.log('\n#4571 1. One slot at a time, at its path');
load('harbor');
const loaded = JSON.stringify(store.brandState);
M.setPresetSlot('surface', 'own', 'duration', 'duration.slow');
ok(JSON.stringify(presets()) === '{"surface":{"duration":"duration.slow"}}' && compiles() === '' && JSON.stringify(resolved('surface').duration) === '{"step":"slow"}',
  `#4571 a duration writes motionPersonality.presets.surface.duration, and the engine plays it (${JSON.stringify(presets())})`);
M.setPresetSlot('surface', 'exit', 'easing', 'easing.calm');
ok(JSON.stringify(presets()) === '{"surface":{"duration":"duration.slow","exit":{"easing":"easing.calm"}}}' && JSON.stringify(resolved('surface').exit?.easing) === '{"curve":"calm"}',
  `#4571 an exit slot writes under .exit (${JSON.stringify(presets())})`);
// The exit's default duration follows the entrance as resolved: one step under slow is moderate.
ok(JSON.stringify(resolved('surface').exit?.duration) === '{"step":"moderate"}', '#4571 an unset exit duration follows the lengthened entrance, one step shorter');
M.setPresetSlot('fade', 'own', 'delay', 'delay.show');
ok(resolved('fade').delay === 'show' && M.presetSlotSet('fade', 'own', 'delay') === 'delay.show', '#4571 a delay writes and the engine waits on it');

console.log('\n#4571 2. The spring rule, held in the write');
M.setPresetSlot('press', 'own', 'duration', 'duration.fast');
M.setPresetSlot('press', 'own', 'easing', 'spring.snappy');
ok(JSON.stringify((presets() as Record<string, unknown>).press) === '{"easing":"spring.snappy"}' && compiles() === '' && JSON.stringify(resolved('press').duration) === '{"spring":"snappy"}',
  `#4571 a spring easing over a step clears the duration, and the engine takes it (${JSON.stringify((presets() as Record<string, unknown>).press)}; ${compiles() || 'compiles'})`);
M.setPresetSlot('press', 'own', 'duration', 'spring-duration.snappy');
M.setPresetSlot('press', 'own', 'easing', 'easing-role.default');
ok(JSON.stringify((presets() as Record<string, unknown>).press) === '{"easing":"easing-role.default"}' && compiles() === '' && JSON.stringify(resolved('press').duration) === '{"step":"instant"}',
  `#4571 leaving a spring clears its settle time, back to the default step (${JSON.stringify((presets() as Record<string, unknown>).press)})`);

console.log('\n#4571 3. Resets prune back to the loaded brand');
M.setPresetSlot('press', 'own', 'easing', undefined);
M.setPresetSlot('fade', 'own', 'delay', undefined);
ok(JSON.stringify(presets()) === '{"surface":{"duration":"duration.slow","exit":{"easing":"easing.calm"}}}', `#4571 a slot reset removes its key and an emptied preset (${JSON.stringify(presets())})`);
M.resetPreset('surface');
ok(JSON.stringify(store.brandState) === loaded, '#4571 resetting the last edited preset leaves the brand byte-identical to the one loaded');

console.log("\n#4571 4. Compare's default: every motion lever dropped but tempo (Q-ME5 A)");
{
  const edited = {
    name: 'Compare fixture', modes: ['light', 'dark'], anchors: { primary: 'oklch(0.55 0.2 260)' }, shadow: { softness: 0.4 },
    motionPersonality: { tempo: 'relaxed', easingRoles: { enter: 'expressive' }, presets: { surface: { duration: 'duration.slow' } },
      patterns: { 'toast/enter': { 'toast.transform': { preset: 'preset.pop' } } } },
    modeLevers: { dark: { tempo: 'snappy', easings: { enter: 'calm' } } },
  } as unknown as BrandInput;
  const before = JSON.stringify(edited);
  const d = motionDefaultInput(edited);
  ok(JSON.stringify(d) === JSON.stringify({ name: 'Compare fixture', modes: ['light', 'dark'], anchors: { primary: 'oklch(0.55 0.2 260)' }, shadow: { softness: 0.4 },
    motionPersonality: { tempo: 'relaxed' }, modeLevers: { dark: { tempo: 'snappy' } } }),
    `#4571 Compare's default keeps the brand's tempo and each mode's, and drops the roles, presets, tracks and each mode's easings (${JSON.stringify(d)})`);
  ok(JSON.stringify(edited) === before, "#4571 Compare's default never changes the brand it is given");
  // A brand with no tempo keeps none: the default then runs at the engine's own Standard.
  const plain = motionDefaultInput({ name: 'x', motionPersonality: { presets: { fade: { delay: 'delay.show' } } } } as unknown as BrandInput);
  ok(!('motionPersonality' in plain), `#4571 a brand that set no tempo has a default with no motion levers at all (${JSON.stringify(plain)})`);
  // It plays Prism3's default: the same resolved motion as harbor with its levers taken off by hand, at harbor's tempo.
  load('harbor');
  const h = structuredClone(store.brandState) as BrandInput;
  h.motionPersonality = { tempo: 'relaxed', presets: { surface: { easing: 'easing.calm' } } } as BrandInput['motionPersonality'];
  const bare = structuredClone(store.brandState) as BrandInput;
  bare.motionPersonality = { tempo: 'relaxed' } as BrandInput['motionPersonality'];
  ok(JSON.stringify(brandTheme(motionDefaultInput(h)).motion) === JSON.stringify(brandTheme(bare).motion),
    "#4571 Compare's default resolves to the motion of a brand that set only its tempo");
}

console.log("\n#5484 4b. Compare's Before: the brand as it is, with the motion it opened with (Q-MO5 A)");
{
  // Typed by hand: each side's motion, and a shadow and a mode lever that are not motion and must stay as they are now.
  const opened = { name: 'Before fixture', shadow: { softness: 0.4 }, motionPersonality: { tempo: 'relaxed', presets: { pop: { delay: 'delay.show' } } },
    modeLevers: { dark: { tempo: 'snappy', easings: { enter: 'calm' }, shadow: { softness: 0.1 } }, contrast: { tempo: 'relaxed' } } } as unknown as BrandInput;
  const now = { name: 'Before fixture', shadow: { softness: 0.9 }, motionPersonality: { tempo: 'snappy', easingRoles: { enter: 'expressive' } },
    modeLevers: { dark: { easings: { enter: 'standard', exit: 'calm' }, shadow: { softness: 0.2 } }, dim: { tempo: 'snappy' } } } as unknown as BrandInput;
  const was = JSON.stringify([opened, now]);
  const b = motionBeforeInput(now, opened);
  ok(canon(b) === canon({ name: 'Before fixture', shadow: { softness: 0.9 }, motionPersonality: { tempo: 'relaxed', presets: { pop: { delay: 'delay.show' } } },
    modeLevers: { dark: { tempo: 'snappy', easings: { enter: 'calm' }, shadow: { softness: 0.2 } }, contrast: { tempo: 'relaxed' } } }),
    `#5484 Before takes the tempo, roles, presets and each mode's tempo and easings the brand opened with, and nothing else (${JSON.stringify(b)})`);
  ok(JSON.stringify([opened, now]) === was, '#5484 Before never changes either brand it is given');
  const plain = motionBeforeInput(now, { name: 'Before fixture' } as unknown as BrandInput);
  ok(!('motionPersonality' in plain) && JSON.stringify(plain.modeLevers) === '{"dark":{"shadow":{"softness":0.2}}}',
    `#5484 a brand that opened with no motion levers has a Before with none (${JSON.stringify(plain)})`);
}

console.log('\n#5484 4c. Feel: a named set, and the brand\'s own mix kept one press away (Q-MO2 A)');
{
  const mp = () => (store.brandState as BrandInput).motionPersonality;
  const setMp = (v: unknown): void => store.setPath(store.brandState, 'motionPersonality', v);
  load('harbor');
  // Start from a brand with no motion of its own, whatever the example sets.
  setMp(undefined);
  const bare = JSON.stringify(store.brandState);
  ok(F.feelNow() === 'balanced' && !F.hasMix() && F.ownMotionValues() === 0, `#5484 a brand with no motion levers reads Balanced, with no Custom offered (${F.feelNow()})`);
  F.setFeel('lively');
  ok(JSON.stringify(mp()) === '{"easingRoles":{"default":"expressive"},"presets":{"move":{"easing":"spring.bouncy"}}}' && F.feelNow() === 'lively' && compiles() === '',
    `#5484 Lively writes one role curve and move's spring, and the engine takes it (${JSON.stringify(mp())})`);
  ok(!F.presetIsOwn('move') && F.ownMotionValues() === 0, '#5484 the move Lively writes is Lively\'s: it never counts as the brand\'s own value');
  F.setFeel('calm');
  ok(JSON.stringify(mp()) === '{"easingRoles":{"default":"calm","emphasized":"standard"}}' && !F.hasMix(), `#5484 Calm replaces it whole, and a feel left for a feel keeps no mix (${JSON.stringify(mp())})`);
  F.setFeel('balanced');
  ok(JSON.stringify(store.brandState) === bare, '#5484 back on Balanced the brand is the one it was, byte for byte');

  // A mix, with values of the brand's own beside it: a tempo, a preset, a curve and a track.
  const mix = { tempo: 'relaxed', easingRoles: { enter: 'glide', exit: 'calm' }, curves: { glide: [0.1, 0.6, 0.2, 1] }, presets: { pop: { delay: 'delay.show' }, move: { easing: 'spring.bouncy' } },
    patterns: { 'dialog/enter': { 'panel.transform': { scale: 0.9 } } } };
  setMp(structuredClone(mix));
  ok(F.feelNow() === 'custom' && F.hasMix() && F.ownMotionValues() === 3, `#5484 curves that match no named set read as Custom, beside 3 values of the brand's own (${F.feelNow()}, ${F.ownMotionValues()})`);
  F.setFeel('calm');
  ok(canon(mp()) === canon({ ...mix, easingRoles: { default: 'calm', emphasized: 'standard' }, presets: { pop: { delay: 'delay.show' } } }) && F.hasMix(),
    `#5484 a feel over a mix leaves the tempo, the brand's preset, curve and track as they are, and keeps the mix (${JSON.stringify(mp())})`);
  // A value edited while on the feel is not undone by going back to Custom.
  setMp({ ...mp(), tempo: 'snappy' });
  F.setFeel('lively');
  F.setFeel('custom');
  ok(canon(mp()) === canon({ ...mix, tempo: 'snappy' }), `#5484 Custom puts the mix back whole, after two feels, and keeps the speed set since (${JSON.stringify(mp())})`);
  ok(compiles() === '', '#5484 the engine takes the mix put back');

  // A move the brand set itself is never a feel's.
  setMp({ presets: { move: { easing: 'spring.gentle' } } });
  F.setFeel('lively');
  ok(JSON.stringify(mp()) === '{"presets":{"move":{"easing":"spring.gentle"}},"easingRoles":{"default":"expressive"}}' && F.presetIsOwn('move') && F.ownMotionValues() === 1,
    `#5484 a move the brand set itself stays its own under every feel (${JSON.stringify(mp())})`);
  // Lively's spring on `move` with none of Lively's curves (from the review of #6362): a mix, and the preset is the brand's to reset.
  setMp({ presets: { move: { easing: 'spring.bouncy' } } });
  const mixed = [F.feelNow(), F.presetIsOwn('move')];
  F.setFeel('lively');
  ok(JSON.stringify([mixed, F.feelNow(), F.presetIsOwn('move')]) === '[["custom",true],"lively",false]', `#5484 a bouncy move with no feel is the brand's own to reset, and is Lively's once Lively is picked (${JSON.stringify([mixed, F.feelNow(), F.presetIsOwn('move')])})`);
  // The mix belongs to the load it was made in.
  load('harbor');
  setMp(undefined);
  ok(!F.hasMix(), '#5484 a brand loaded afresh has no mix kept from the brand before it');
}

console.log('\n#4571 5. Track overrides, one element of one pattern (PR 5, §4.3)');
{
  load('harbor');
  const loaded = JSON.stringify(store.brandState);
  const tracks = (): unknown => (store.brandState as BrandInput).motionPersonality?.patterns;
  /** The track as the engine resolves the edited brand: `brandTheme`'s own patterns, never the module's reader. */
  const track = (pattern: string, key: string) => brandTheme(structuredClone(store.brandState) as BrandInput).motion.patterns!
    .find((p) => p.name === pattern)!.tracks.find((t) => `${t.element}.${t.property}` === key)!;
  T.setTrackField('toast/enter', 'toast.transform', 'preset', 'preset.pop');
  ok(JSON.stringify(tracks()) === '{"toast/enter":{"toast.transform":{"preset":"preset.pop"}}}' && compiles() === '' && track('toast/enter', 'toast.transform').preset === 'pop',
    `#4571 a track's preset writes motionPersonality.patterns['toast/enter']['toast.transform'].preset, the key whole, and the engine plays it (${JSON.stringify(tracks())})`);
  ok(track('toast/enter', 'toast.opacity').preset === 'fade' && resolved('fade').duration.step === 'normal',
    "#4571 a track override moves that one element: the toast's opacity and the fade preset itself keep the engine's");
  T.setTrackField('toast/enter', 'toast.transform', 'distance', 'space.400');
  ok(JSON.stringify(track('toast/enter', 'toast.transform').distance) === '{"token":"space.400"}', '#4571 a distance token writes, and the engine slides by it');
  T.setTrackField('dialog/enter', 'panel.transform', 'scale', 0.9);
  ok(track('dialog/enter', 'panel.transform').scale === 0.9 && compiles() === '', '#4571 a start scale writes, and the engine scales from it');
  T.setTrackField('toast/enter', 'toast.transform', 'reduced', 'keep');
  ok(track('toast/enter', 'toast.transform').reduced === 'keep', '#4571 a reduced kind writes, and the engine keeps the movement under reduced motion');

  // A track edit leaves Studio as design.md and comes back the same brand, through Studio's own import.
  const back = validateDesignMd(toDesignMd(structuredClone(store.brandState) as BrandInput));
  ok('input' in back && canon(back.input) === canon(store.brandState),
    `#4571 a track edit exported as design.md and imported back is the same brand (${'input' in back ? canon((back.input as BrandInput).motionPersonality) : back.error.text})`);
  ok('input' in back && JSON.stringify(brandTheme(back.input).motion) === JSON.stringify(brandTheme(structuredClone(store.brandState) as BrandInput).motion),
    '#4571 the imported brand plays the same motion as the edited one');

  // R7: the engine refuses a pattern whose every track goes off; Studio keeps the last good brand and says why.
  store.rebuild();
  T.setTrackField('fade/in', 'element.opacity', 'reduced', 'off');
  store.rebuild();
  ok(!!store.lastError && store.lastError.includes('R7') && store.lastError.includes("fade/in"), `#4571 every track of a pattern off is refused in the engine's words (${store.lastError})`);
  ok(!JSON.stringify(tracks()).includes('fade/in'), '#6053 the refused kind goes back by itself');
  store.rebuild();
  ok(store.lastError === null, '#4571 the next edit clears the refusal');

  T.resetTrack('toast/enter', 'toast.transform');
  ok(JSON.stringify(tracks()) === '{"dialog/enter":{"panel.transform":{"scale":0.9}}}', `#4571 a track reset removes its key and its emptied pattern (${JSON.stringify(tracks())})`);
  T.setTrackField('dialog/enter', 'panel.transform', 'scale', undefined);
  ok(JSON.stringify(store.brandState) === loaded, '#4571 resetting the last track override leaves the brand byte-identical to the one loaded');
}

console.log('\n#4571 6. The preset everywhere it plays, a lever change (PR 5, §4.3)');
{
  load('harbor');
  const loaded = JSON.stringify(store.brandState);
  // The exit half follows the entrance as resolved: before the lever change, fade.exit plays one step under normal.
  const exitsOnFade = (): string[] => brandTheme(structuredClone(store.brandState) as BrandInput).motion.patterns!
    .filter((p) => p.tracks.some((t) => t.preset === 'fade.exit')).map((p) => p.name);
  ok(JSON.stringify(resolved('fade').exit?.duration) === '{"step":"fast"}', "#4571 before the lever change, fade's exit half plays fast, one step under the entrance");
  T.presetEverywhere(store.theme.motion, 'fade', 'pop');
  ok(JSON.stringify(presets()) === '{"fade":{"duration":"duration.fast"}}' && (store.brandState as BrandInput).motionPersonality?.patterns === undefined,
    `#4571 fade everywhere as pop writes fade's one real change, pop's duration (fast), not the enter role fade already plays, and no track override (${JSON.stringify(presets())})`);
  const pop = resolved('pop'), fade = resolved('fade');
  ok(JSON.stringify([fade.duration, fade.easing, fade.delay]) === JSON.stringify([pop.duration, pop.easing, pop.delay]), '#4571 the engine plays fade as it plays pop');
  const toast = brandTheme(structuredClone(store.brandState) as BrandInput).motion.patterns!.find((p) => p.name === 'toast/enter')!;
  ok(toast.tracks.every((t) => t.preset === 'fade'), "#4571 the toast's tracks still name fade: the lever moved, not the track");
  // M1 (review of #4701): the entering half's lever change re-times its exits too, which is why its reach counts them.
  ok(JSON.stringify(resolved('fade').exit?.duration) === '{"step":"instant"}' && JSON.stringify(exitsOnFade()) === '["dialog/exit","dialog/bottom/exit","toast/exit","fade/out"]',
    `#4571 fade everywhere as pop re-times fade's exit half too, fast to instant, in the four exit patterns that play it (${JSON.stringify(resolved('fade').exit?.duration)}, ${JSON.stringify(exitsOnFade())})`);
  M.resetPreset('fade');
  ok(JSON.stringify(store.brandState) === loaded, '#4571 the preset row\'s Reset undoes the lever change, byte for byte');
  // A slot the brand set, whose target is the default, is reset rather than written again.
  M.setPresetSlot('fade', 'own', 'easing', 'easing.calm');
  store.rebuild();
  T.presetEverywhere(store.theme.motion, 'fade', 'pop');
  ok(JSON.stringify(presets()) === '{"fade":{"duration":"duration.fast"}}',
    `#4571 fade everywhere as pop resets an easing the brand set, since pop's is fade's default, and writes no redundant slot (${JSON.stringify(presets())})`);
  M.resetPreset('fade');
  store.rebuild();
  T.presetEverywhere(store.theme.motion, 'fade.exit', 'pop.exit');
  ok(JSON.stringify(presets()) === '{"fade":{"exit":{"duration":"duration.instant"}}}',
    `#4571 an exit half everywhere writes under .exit, pop's exit half, only the slot that moves (${JSON.stringify(presets())})`);
  M.resetPreset('fade');
  store.rebuild();
  ok(JSON.stringify(store.brandState) === loaded, '#4571 the exit half\'s lever change resets byte for byte');
  // The spring rule, held: a spring-eased source leaves the duration to the engine.
  M.setPresetSlot('press', 'own', 'easing', 'spring.snappy');
  store.rebuild();
  T.presetEverywhere(store.theme.motion, 'state', 'press');
  ok(JSON.stringify((presets() as Record<string, unknown>).state) === '{"easing":"spring.snappy"}' && compiles() === '' && JSON.stringify(resolved('state').duration) === '{"spring":"snappy"}',
    `#4571 a spring-eased preset everywhere writes the spring alone, and the engine plays its settle time (${JSON.stringify((presets() as Record<string, unknown>).state)})`);
}

console.log('\n#4705 7. The "everywhere" count: the patterns this edit actually re-times (owner decision A)');
{
  // Expected lists are typed here, in pattern order. "Re-times" is the engine's resolved brand before and after.
  load('prism3');
  const loaded = JSON.stringify(store.brandState);
  const reach = (from: string, to: string): string => JSON.stringify(T.everywhereReach(store.theme.motion, from, to));
  const enters = '["dialog/enter","dialog/bottom/enter","toast/enter","fade/in"]';
  const both = '["dialog/enter","dialog/exit","dialog/bottom/enter","dialog/bottom/exit","toast/enter","toast/exit","fade/in","fade/out"]';
  const exits = '["dialog/exit","dialog/bottom/exit","toast/exit","fade/out"]';
  ok(reach('fade', 'move') === enters,
    `#4705 fade everywhere as move changes only the easing, so it re-times fade's four entrances and none of its exits (${reach('fade', 'move')})`);
  ok(JSON.stringify(store.brandState) === loaded, '#4705 counting leaves the brand byte for byte as it was');
  ok(reach('fade', 'pop') === both,
    `#4705 fade everywhere as pop moves the duration step, so its four exits, which follow it, count too (${reach('fade', 'pop')})`);
  ok(reach('fade.exit', 'pop.exit') === exits, `#4705 an exit half's edit counts its own four exits alone (${reach('fade.exit', 'pop.exit')})`);
  // An exit whose duration the brand set does not follow the entrance, so the same edit re-times only the entrances.
  M.setPresetSlot('fade', 'exit', 'duration', 'duration.moderate');
  store.rebuild();
  const pinned = JSON.stringify(store.brandState);
  ok(reach('fade', 'pop') === enters, `#4705 an exit with its own duration is not re-timed by its entrance's (${reach('fade', 'pop')})`);
  ok(JSON.stringify(store.brandState) === pinned, '#4705 counting puts back a brand that set motion levers, byte for byte');
  M.resetPreset('fade');
  store.rebuild();
  ok(JSON.stringify(store.brandState) === loaded, '#4705 the brand resets to the one loaded');

  // The exit half's duration default (review nit, #4701): the step under the entrance AS RESOLVED. Fade's entrance at
  // moderate puts its exit default at normal, which is surface's exit too (one under surface's moderate), so pointing
  // fade's exit at surface's resets the brand's slow exit rather than writing normal.
  M.setPresetSlot('fade', 'own', 'duration', 'duration.moderate');
  M.setPresetSlot('fade', 'exit', 'duration', 'duration.slow');
  store.rebuild();
  T.presetEverywhere(store.theme.motion, 'fade.exit', 'surface.exit');
  ok(JSON.stringify(presets()) === '{"fade":{"duration":"duration.moderate"}}',
    `#4705 an exit half's duration default is the step under its entrance as resolved, so a target at it is a reset (${JSON.stringify(presets())})`);
  store.rebuild();
  ok(JSON.stringify(resolved('fade').exit?.duration) === '{"step":"normal"}', "#4705 the engine plays fade's exit at normal, one step under its moderate entrance");
  M.resetPreset('fade');
  store.rebuild();

  // #4723: the 0 case the button is disabled at. Move and crossfade resolve to the same slots on this brand, so the
  // edit re-times nothing; pop moves move's duration in its five patterns.
  ok(reach('move', 'crossfade') === '[]', `#4723 move everywhere as crossfade re-times no pattern (${reach('move', 'crossfade')})`);
  ok(reach('move', 'pop') === '["accordion/expand","accordion/collapse","tabs/select","switch/toggle","segmented/select"]',
    `#4723 move everywhere as pop re-times move's five patterns (${reach('move', 'pop')})`);

  // #4723: the refusal fallback. A brand the engine refuses (an invalid tempo, written past the store) cannot be
  // resolved either side, so the count falls back to every pattern the preset plays in, the safe side: fade as move,
  // four entrances when the brand compiles, counts all eight here. The brand is put back as it was, refusal and all.
  (store.brandState as BrandInput & Record<string, unknown>).motionPersonality = { tempo: 'bogus' };
  const refused = JSON.stringify(store.brandState);
  ok(compiles() !== '', `#4723 the engine refuses the brand the fallback is driven with (${compiles()})`);
  ok(reach('fade', 'move') === both,
    `#4723 a brand the engine refuses counts every pattern fade plays in, its exits included (${reach('fade', 'move')})`);
  ok(JSON.stringify(store.brandState) === refused, '#4723 counting a refused brand puts it back byte for byte');
  load('prism3');
}

console.log('\n#4571 8. Brand curves, the engine\'s guardrails before the write (PR 6, Q-ME6 A)');
{
  load('harbor');
  const loaded = JSON.stringify(store.brandState);
  const curves = (): unknown => (store.brandState as BrandInput).motionPersonality?.curves;
  /** The engine's own refusal of a brand: `brandTheme`, the whole engine, never the editor's guard. */
  const engineSays = (b: BrandInput): string | null => { try { brandTheme(b); return null; } catch (e) { return (e as Error).message; } };
  /** The brand as it would be with `edit` applied, for the engine to judge. */
  const candidate = (edit: (mp: Record<string, unknown>, b: BrandInput) => void): BrandInput => {
    const b = structuredClone(store.brandState) as BrandInput;
    const mp = (b.motionPersonality ?? {}) as Record<string, unknown>;
    edit(mp, b);
    b.motionPersonality = mp as BrandInput['motionPersonality'];
    return b;
  };
  /** One guardrail: the engine refuses the edit (brandTheme, matched against the case's own pattern), the editor's
   *  write refuses it first in exactly those words, and the brand is untouched. */
  const covered: string[] = [];
  const refusedFirst = (what: string, name: string, b: readonly number[] | undefined, edit: (mp: Record<string, unknown>, br: BrandInput) => void, want: RegExp): void => {
    const before = JSON.stringify(store.brandState);
    const engine = engineSays(candidate(edit));
    const ui = C.setCurve(name, b);
    covered.push(engine ?? '');
    ok(engine !== null && want.test(engine) && ui === engine && JSON.stringify(store.brandState) === before,
      `#4571 ${what}: the editor refuses it before the write, in the engine's own words, and writes nothing (engine: ${engine}; editor: ${ui})`);
  };
  const withCurve = (name: string, b: unknown) => (mp: Record<string, unknown>) => { mp.curves = { ...(mp.curves as object), [name]: b }; };
  refusedFirst('a name that is not lowercase letters, digits and hyphens', 'My Curve', [0.2, 0, 0, 1], withCurve('My Curve', [0.2, 0, 0, 1]), /a curve name is lowercase letters, digits and hyphens/);
  refusedFirst("a name of Prism3's own", 'calm', [0.2, 0, 0, 1], withCurve('calm', [0.2, 0, 0, 1]), /'calm' is one of Prism3's own curves/);
  refusedFirst('a number that is not a number', 'brisk', [0.2, Number.NaN, 0, 1], withCurve('brisk', [0.2, Number.NaN, 0, 1]), /a curve is four numbers/);
  refusedFirst('an x out of [0, 1]', 'brisk', [1.2, 0, 0, 1], withCurve('brisk', [1.2, 0, 0, 1]), /x1 and x2 must be between 0 and 1/);
  refusedFirst('a curve that overshoots', 'brisk', [0.2, 0, 0, 1.3], withCurve('brisk', [0.2, 0, 0, 1.3]), /y1 and y2 must be between 0 and 1; a curve that overshoots/);

  // A good curve writes at its path, and the engine plays it.
  ok(C.setCurve('brisk', [0.2, 0, 0, 1]) === null && JSON.stringify(curves()) === '{"brisk":[0.2,0,0,1]}' && compiles() === ''
    && JSON.stringify(brandTheme(structuredClone(store.brandState) as BrandInput).motion.easing.brisk) === '[0.2,0,0,1]',
    `#4571 a brand curve writes motionPersonality.curves.brisk, and the engine emits it (${JSON.stringify(curves())})`);

  // The role guardrail, wherever a role names the curve: brand-wide, and in a mode's re-point.
  store.setPath(store.brandState, 'motionPersonality.easingRoles.enter', 'brisk');
  refusedFirst('a curve on enter edited to accelerate', 'brisk', [0.6, 0, 1, 1], withCurve('brisk', [0.6, 0, 1, 1]), /easingRoles\.enter: the brand curve 'brisk' accelerates .*, and the enter role decelerates/);
  store.setPath(store.brandState, 'motionPersonality.easingRoles', undefined);
  store.setModeLever('dark', 'easings.exit', 'brisk');
  // brisk decelerates, so on exit the engine refuses the brand as it stands: the editor names that refusal too.
  ok(engineSays(structuredClone(store.brandState) as BrandInput)?.includes("modeLevers.dark.easings.exit: the brand curve 'brisk' decelerates") === true,
    "#4571 the engine refuses a decelerating brand curve on a mode's exit role");
  C.setCurve('brisk', [0.6, 0, 1, 1]);
  ok(JSON.stringify(curves()) === '{"brisk":[0.6,0,1,1]}' && compiles() === '', '#4571 editing it to accelerate makes the mode\'s exit role take it');
  refusedFirst("a curve on a mode's exit edited to decelerate", 'brisk', [0, 0, 0.2, 1], withCurve('brisk', [0, 0, 0.2, 1]), /modeLevers\.dark\.easings\.exit: the brand curve 'brisk' decelerates .*, and the exit role accelerates/);

  // Removing a curve something still names is refused, wherever it is named.
  refusedFirst("removing a curve a mode's role names", 'brisk', undefined, (mp) => { mp.curves = {}; }, /modeLevers\.dark\.easings\.exit: unknown easing curve 'brisk'/);
  store.setModeLever('dark', 'easings.exit', undefined);
  store.setPath(store.brandState, 'motionPersonality.easingRoles.exit', 'brisk');
  refusedFirst('removing a curve a role names', 'brisk', undefined, (mp) => { mp.curves = {}; }, /easingRoles\.exit: unknown easing curve 'brisk'/);
  store.setPath(store.brandState, 'motionPersonality.easingRoles', undefined);
  M.setPresetSlot('surface', 'exit', 'easing', 'easing.brisk');
  refusedFirst('removing a curve a preset slot names', 'brisk', undefined, (mp) => { mp.curves = {}; }, /presets\.surface\.exit\.easing: unknown easing 'easing\.brisk'/);
  M.resetPreset('surface');

  // EVERY guardrail the engine holds a brand curve to is one of the cases above (represented, not counted): each
  // `throw` in the engine's two curve checks, read from its source, matches the refusal of a case. A guardrail added to
  // the engine fails here by name until an arm covers it.
  const src = readFileSync(new URL('../../packages/engine/theme-motion.ts', import.meta.url), 'utf8');
  const body = (fn: string): string => { const i = src.indexOf(`const ${fn} = `); return src.slice(i, src.indexOf('\n};', i)); };
  const throws = ['checkBrandCurves', 'checkCurveForRole'].flatMap((fn) => [...body(fn).matchAll(/throw new Error\(`\$\{at\}: ([^`]*)`\)/g)].map((m) => m[1]!));
  const asRe = (t: string): RegExp => new RegExp(t.split(/\$\{[^}]*\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*'));
  const missed = throws.filter((t) => !covered.some((c) => asRe(t).test(c)));
  ok(throws.length >= 7 && missed.length === 0,
    `#4571 every guardrail the engine holds a brand curve to has an arm refusing it in the editor first (${throws.length} in the engine; uncovered: ${missed.join(' | ') || 'none'})`);

  // A brand with an added curve leaves Studio as design.md and comes back the same brand, through Studio's own import.
  store.setPath(store.brandState, 'motionPersonality.easingRoles.exit', 'brisk');
  const back = validateDesignMd(toDesignMd(structuredClone(store.brandState) as BrandInput));
  ok('input' in back && canon(back.input) === canon(store.brandState),
    `#4571 a brand with an added curve exported as design.md and imported back is the same brand (${'input' in back ? canon((back.input as BrandInput).motionPersonality) : back.error.text})`);
  ok('input' in back && JSON.stringify(brandTheme(back.input).motion) === JSON.stringify(brandTheme(structuredClone(store.brandState) as BrandInput).motion),
    '#4571 the imported brand plays the same motion, the brand curve on exit included');
  store.setPath(store.brandState, 'motionPersonality.easingRoles', undefined);

  // Removing the last curve prunes back to the brand as loaded.
  ok(C.setCurve('brisk', undefined) === null && JSON.stringify(store.brandState) === loaded,
    '#4571 removing the last brand curve leaves the brand byte-identical to the one loaded');
}

console.log('\n#1756 On phones: one slot at a time, and back');
{
  load('harbor');
  const was = JSON.stringify(store.brandState), phones = (): string => JSON.stringify((store.brandState as BrandInput).motionPersonality?.phonePresets);
  M.setPhoneSlot('surface', 'own', 'duration', 'duration.fast');
  M.setPhoneSlot('surface', 'exit', 'easing', 'easing.calm');
  ok(phones() === '{"surface":{"duration":"duration.fast","exit":{"easing":"easing.calm"}}}' && M.phoneIsSet('surface') && compiles() === '', `#1756 phone slots write under phonePresets, and the engine takes them (${phones()}; ${compiles() || 'compiles'})`);
  // Each half of the spring pair, over a preset on a spring: no phone write may leave a brand the engine refuses.
  M.setPresetSlot('move', 'own', 'easing', 'spring.bouncy');
  const said: string[] = [];
  for (const [slot, path] of [['duration', 'duration.slow'], ['easing', 'easing.linear']] as const) { M.resetPhone('move'); M.setPhoneSlot('move', 'own', slot, path); said.push(compiles()); }
  ok(said.join('') === '', `#1756 a phone step, or a phone curve, over a spring preset is a brand the engine takes (${said.join(' | ') || 'compiles'})`);
  ok(F.ownMotionValues() >= 2, `#1756 presets set for phones count among the brand's own motion values (${F.ownMotionValues()})`);
  M.resetPreset('move');
  M.resetPhone('move'); M.resetPhone('surface');
  ok(JSON.stringify(store.brandState) === was, '#1756 resetting every phone preset leaves the brand byte-identical to the one loaded');
}

console.log(`\n${executed - failed}/${executed} motion preset-write assertions passed.`);
if (failed) process.exitCode = 1;
