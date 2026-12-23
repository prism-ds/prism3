/**
 * Every lever a personality word fills reads as the engine uses it (#6062), in Node, against the real store and engine.
 *
 *   npx tsx apps/studio/test-lever-in-use.ts
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). `leverInUse` reads the engine's resolver; the oracle here is the
 * RESOLVED THEME, the values the preview and every export draw from, each read off its own field by a path typed here.
 * So a reader that goes back to the working brand's empty field and falls to the default fails by the lever's name. The
 * levers are the ones the words fill, listed here by hand: a word that gains a lever this file does not name fails too.
 *
 * Mutations this fails by name: `leverInUse` reading `brandState` alone → `#6062 generous: density reads "spacious", as the
 * theme does`; `setTypeScale('default')` always unsetting → `#6062 choosing Default under bold stores it`.
 */
import { TRAITS, brandTheme, EXAMPLE_BRANDS_JSON, type BrandInput, type Theme } from '@prism3/engine';
import * as store from './src/state/store';
import { leverInUse } from './src/state/lever-in-use';
import { densityIn, radiusScaleIn } from './src/state/shape-input';
import { setTypeScale, shapeBlocked } from './src/state/type-input';
import { BLANK_BRAND } from './src/state/start-input';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

/** Each lever a word fills, and where the resolved theme holds it. */
const IN_THEME: Record<string, (t: Theme) => unknown> = {
  density: (t) => t.dims.density,
  radiusScale: (t) => t.dims.radiusScaleValue,
  neutralEmphasis: (t) => t.neutralEmphasis,
  'typography.typeScale': (t) => t.typography.typeScale,
  'typography.displayCeiling': (t) => t.typography.composites.filter((c) => c.group === 'display').at(-1)?.variant,   // the largest display size it makes
  'motionPersonality.tempo': (t) => t.motion.tempo,
  'shadow.softness': (t) => t.shadow.softness,
  'layout.containerMax': (t) => t.layout.containerMax,
  'layout.containerNarrow': (t) => t.layout.containerNarrow,
};
const filled = [...new Set(Object.values(TRAITS).flatMap((t) => Object.keys(t.levers)))].sort();
ok(JSON.stringify(filled) === JSON.stringify(Object.keys(IN_THEME).sort()), `#6062 this file names every lever a personality word fills (${filled.join(', ')})`);

const start = (more: object = {}): void => { store.initSession({ ...BLANK_BRAND(), ...more } as BrandInput, { kind: 'example', id: 'x' }); };
for (const word of [null, ...Object.keys(TRAITS)]) {
  start(word ? { personality: [word] } : {});
  const t = brandTheme(structuredClone(store.brandState));
  for (const [key, at] of Object.entries(IN_THEME)) {
    const { value, word: from } = leverInUse(key), sets = !!word && key in TRAITS[word]!.levers;
    ok(value === at(t) && from === (sets ? word : null), `#6062 ${word ?? 'no word'}: ${key} reads ${JSON.stringify(value)}, as the theme does (${JSON.stringify(at(t))}), ${from ? `from ${from}` : 'from no word'}`);
  }
}

start({ personality: ['generous'] });
ok(densityIn('light').value === 'spacious' && radiusScaleIn('light').value === 2 && densityIn('dark').value === 'spacious' && !densityIn('dark').own,
  `#6062 generous: Density shows spacious and Radius softness 2, and Dark's Auto follows them (${JSON.stringify([densityIn('light'), radiusScaleIn('light'), densityIn('dark')])})`);
start({ personality: ['generous', 'soft'], density: 'comfortable' });
ok(leverInUse('density').value === 'comfortable' && leverInUse('density').word === null, '#6062 a density the brand sets is its own, whatever the words say');
ok(leverInUse('radiusScale').word === 'generous', `#6062 where two words fill one lever, the first picked is named (${leverInUse('radiusScale').word})`);

// Default unsets the scale, which hands it back to the word: under one, choosing Default has to be stored.
start({ personality: ['bold'] });
setTypeScale('default');
ok(store.getPath(store.brandState, 'typography.typeScale') === 'default' && brandTheme(structuredClone(store.brandState)).typography.typeScale === 'default',
  `#6062 choosing Default under bold stores it, and the theme follows (${JSON.stringify(store.brandState.typography)})`);
start();
setTypeScale('compact'); setTypeScale('default');
ok(JSON.stringify(store.brandState) === JSON.stringify(BLANK_BRAND()), '#6062 with no word, Default still unsets the scale, byte for byte');
// The refusal is read at the scale the option names: pins that clash only at Default are refused there under a word too.
const pins = { ...structuredClone((EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3), personality: ['bold'] } as BrandInput;
store.initSession(pins, { kind: 'example', id: 'x' });
const plain = (() => { try { brandTheme({ ...structuredClone(store.brandState), typography: { ...store.brandState.typography, typeScale: 'default' } } as BrandInput); return true; } catch { return false; } })();
ok((shapeBlocked('default', 'expressive') === null) === plain, '#6062 Default is refused under a word exactly when the engine refuses Default');

console.log(`\n${executed - failed}/${executed} lever-in-use assertions passed.`);
if (failed) process.exit(1);
