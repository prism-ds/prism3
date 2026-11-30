/**
 * A group folds into a `transition` composite only when its token children are the transition members, by exact
 * name (prism3 #4593).
 *
 * The members are `duration`, `delay`, and `timingFunction` or `easing`. A group with any other token child is not a
 * transition: a prism3 motion preset holds `duration`, `duration-reduced`, `easing` and `delay`, and matching by
 * "contains" folded it, took the reduced duration as the duration, and dropped all four slots. The composite's curve
 * is read through the easing slot's alias chain to the EASING variable's curve; it fell back to linear before.
 * A transition also needs both a duration and an easing; `delay` is optional and defaults to 0 (owner decision C).
 *
 * Every expected value below is typed in by hand from the fixture, not read back from the exporter. Driven through
 * the real exporter.
 */

import { describe, test, expect } from '../../test-harness';
import { TokenExporter } from '../../src/plugin/exporter';

function mkVar(id: string, name: string, resolvedType: string, value: unknown): any {
  return {
    id,
    name,
    resolvedType,
    valuesByMode: { m1: value },
    scopes: ['ALL_SCOPES'],
    description: '',
    variableCollectionId: 'c1',
  };
}

const alias = (id: string) => ({ type: 'VARIABLE_ALIAS', id });

const collection: any = {
  id: 'c1',
  name: 'motion',
  defaultModeId: 'm1',
  modes: [{ modeId: 'm1', name: 'Default' }],
};

function build(vars: any[], options: Record<string, unknown> = {}) {
  const exporter = new TokenExporter(Object.assign({ tokenNameCase: 'preserve' }, options) as never);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (exporter as any).buildDTCGFile(collection, collection.modes[0], vars, vars) as any;
}

const vars = [
  mkVar('ms0', 'ds/motion/duration-ms/0', 'TIMING', 0),
  mkVar('ms100', 'ds/motion/duration-ms/100', 'TIMING', 0.1),
  mkVar('ms260', 'ds/motion/duration-ms/260', 'TIMING', 0.26),
  mkVar('dn', 'ds/motion/duration/normal', 'TIMING', alias('ms260')),
  mkVar('drn', 'ds/motion/duration-reduced/normal', 'TIMING', alias('ms100')),
  mkVar('es', 'ds/motion/easing/standard', 'EASING', {
    type: 'CUSTOM_CUBIC_BEZIER',
    easingFunctionCubicBezier: { x1: 0.2, y1: 0, x2: 0, y2: 1 },
  }),
  // An easing role: an alias to a curve, so a slot aliasing it is an alias two hops from the curve.
  mkVar('er', 'ds/motion/easing-role/default', 'EASING', alias('es')),

  // A prism3 motion preset: four slots, one of them `duration-reduced`.
  mkVar('p1', 'ds/motion/preset/expand/duration', 'TIMING', alias('dn')),
  mkVar('p2', 'ds/motion/preset/expand/duration-reduced', 'TIMING', alias('drn')),
  mkVar('p3', 'ds/motion/preset/expand/easing', 'EASING', alias('er')),
  mkVar('p4', 'ds/motion/preset/expand/delay', 'TIMING', alias('ms0')),

  // A true transition group: exactly the three members.
  mkVar('t1', 'ds/motion/transition/fade/duration', 'TIMING', alias('dn')),
  mkVar('t2', 'ds/motion/transition/fade/delay', 'TIMING', alias('ms0')),
  mkVar('t3', 'ds/motion/transition/fade/easing', 'EASING', alias('er')),
];

describe('a group folds into a transition only when its token children are the transition members', () => {
  test('a prism3 preset group with duration-reduced is not folded', () => {
    const file = build(vars);
    const expand = file.ds.motion.preset.expand;
    expect(expand.$type).toBe(undefined);
    expect(expand.$value).toBe(undefined);
  });

  test('all four preset slots export as tokens, each holding its own alias', () => {
    const file = build(vars);
    const expand = file.ds.motion.preset.expand;
    expect(expand.duration.$type).toBe('duration');
    expect(expand.duration.$value).toBe('{ds.motion.duration.normal}');
    expect(expand['duration-reduced'].$type).toBe('duration');
    expect(expand['duration-reduced'].$value).toBe('{ds.motion.duration-reduced.normal}');
    expect(expand.easing.$type).toBe('cubicBezier');
    expect(expand.easing.$value).toBe('{ds.motion.easing-role.default}');
    expect(expand.delay.$type).toBe('duration');
    expect(expand.delay.$value).toBe('{ds.motion.duration-ms.0}');
  });

  test('a true transition group folds to its own members, the curve read through the alias chain', () => {
    const file = build(vars);
    const fade = file.ds.motion.transition.fade;
    expect(fade.$type).toBe('transition');
    expect(fade.$value).toEqual({
      duration: '{ds.motion.duration.normal}',
      delay: '{ds.motion.duration-ms.0}',
      timingFunction: [0.2, 0, 0, 1],
    });
    expect(fade.duration).toBe(undefined);
    expect(fade.delay).toBe(undefined);
    expect(fade.easing).toBe(undefined);
  });

  test('timingFunction is a member in every name case: kebab writes timing-function, and it still folds', () => {
    const named = [
      vars[0],
      vars[2],
      vars[5],
      mkVar('k1', 'ds/motion/transition/slide/duration', 'TIMING', alias('ms260')),
      mkVar('k2', 'ds/motion/transition/slide/delay', 'TIMING', alias('ms0')),
      mkVar('k3', 'ds/motion/transition/slide/timingFunction', 'EASING', alias('es')),
    ];
    const file = build(named, { tokenNameCase: 'kebab' });
    const slide = file.ds.motion.transition.slide;
    expect(slide.$type).toBe('transition');
    expect(slide.$value).toEqual({
      duration: '{ds.motion.duration-ms.260}',
      delay: '{ds.motion.duration-ms.0}',
      timingFunction: [0.2, 0, 0, 1],
    });
  });

  test('a member named twice (easing and timingFunction both) is not a transition', () => {
    const named = [
      vars[0],
      vars[5],
      mkVar('d1', 'ds/motion/transition/both/delay', 'TIMING', alias('ms0')),
      mkVar('d2', 'ds/motion/transition/both/easing', 'EASING', alias('es')),
      mkVar('d3', 'ds/motion/transition/both/timingFunction', 'EASING', alias('es')),
    ];
    const both = build(named).ds.motion.transition.both;
    expect(both.$type).toBe(undefined);
    expect(both.delay.$value).toBe('{ds.motion.duration-ms.0}');
    expect(both.easing.$value).toBe('{ds.motion.easing.standard}');
    expect(both.timingFunction.$value).toBe('{ds.motion.easing.standard}');
  });
});

// Owner decision C (2026-11-30): a group is a transition only when it holds both a duration and an easing. `delay`
// is optional and defaults to 0. A group with only one of the two exports its tokens as they are.
describe('a transition needs both a duration and an easing; delay is optional', () => {
  const base = [vars[0], vars[1], vars[2], vars[5]];

  test('a group with only an easing is not folded', () => {
    const named = base.concat([mkVar('e1', 'ds/motion/transition/ease-only/easing', 'EASING', alias('es'))]);
    const group = build(named).ds.motion.transition['ease-only'];
    expect(group.$type).toBe(undefined);
    expect(group.$value).toBe(undefined);
    expect(group.easing.$type).toBe('cubicBezier');
    expect(group.easing.$value).toBe('{ds.motion.easing.standard}');
  });

  test('a group with only a duration is not folded', () => {
    const named = base.concat([mkVar('u1', 'ds/motion/transition/time-only/duration', 'TIMING', alias('ms260'))]);
    const group = build(named).ds.motion.transition['time-only'];
    expect(group.$type).toBe(undefined);
    expect(group.$value).toBe(undefined);
    expect(group.duration.$type).toBe('duration');
    expect(group.duration.$value).toBe('{ds.motion.duration-ms.260}');
  });

  test('a group with a delay and an easing, and no duration, is not folded', () => {
    const named = base.concat([
      mkVar('de1', 'ds/motion/transition/delay-ease/delay', 'TIMING', alias('ms100')),
      mkVar('de2', 'ds/motion/transition/delay-ease/easing', 'EASING', alias('es')),
    ]);
    const group = build(named).ds.motion.transition['delay-ease'];
    expect(group.$type).toBe(undefined);
    expect(group.$value).toBe(undefined);
    expect(group.delay.$type).toBe('duration');
    expect(group.delay.$value).toBe('{ds.motion.duration-ms.100}');
    expect(group.easing.$type).toBe('cubicBezier');
    expect(group.easing.$value).toBe('{ds.motion.easing.standard}');
  });

  test('a group with only a delay is not folded', () => {
    const named = base.concat([mkVar('do1', 'ds/motion/transition/delay-only/delay', 'TIMING', alias('ms100'))]);
    const group = build(named).ds.motion.transition['delay-only'];
    expect(group.$type).toBe(undefined);
    expect(group.$value).toBe(undefined);
    expect(group.delay.$type).toBe('duration');
    expect(group.delay.$value).toBe('{ds.motion.duration-ms.100}');
  });

  test('a duration and an easing fold, with the delay defaulted to 0', () => {
    const named = base.concat([
      mkVar('w1', 'ds/motion/transition/no-delay/duration', 'TIMING', alias('ms260')),
      mkVar('w2', 'ds/motion/transition/no-delay/easing', 'EASING', alias('es')),
    ]);
    const group = build(named).ds.motion.transition['no-delay'];
    expect(group.$type).toBe('transition');
    expect(group.$value).toEqual({
      duration: '{ds.motion.duration-ms.260}',
      delay: { value: 0, unit: 'ms' },
      timingFunction: [0.2, 0, 0, 1],
    });
    expect(group.duration).toBe(undefined);
    expect(group.easing).toBe(undefined);
  });

  test('a duration, a delay and an easing fold', () => {
    const named = base.concat([
      mkVar('a1', 'ds/motion/transition/all-three/duration', 'TIMING', alias('ms260')),
      mkVar('a2', 'ds/motion/transition/all-three/delay', 'TIMING', alias('ms100')),
      mkVar('a3', 'ds/motion/transition/all-three/easing', 'EASING', alias('es')),
    ]);
    const group = build(named).ds.motion.transition['all-three'];
    expect(group.$type).toBe('transition');
    expect(group.$value).toEqual({
      duration: '{ds.motion.duration-ms.260}',
      delay: '{ds.motion.duration-ms.100}',
      timingFunction: [0.2, 0, 0, 1],
    });
    expect(group.duration).toBe(undefined);
    expect(group.delay).toBe(undefined);
    expect(group.easing).toBe(undefined);
  });
});
