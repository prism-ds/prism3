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
 * duration, and the engine takes it`.
 */
import { brandTheme, type BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import * as store from './src/state/store';
import * as M from './src/state/motion-input';
import { motionDefaultInput } from './src/state/motion-default';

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

console.log(`\n${executed - failed}/${executed} motion preset-write assertions passed.`);
if (failed) process.exitCode = 1;
