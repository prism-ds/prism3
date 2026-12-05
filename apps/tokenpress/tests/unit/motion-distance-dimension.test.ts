/**
 * A motion distance exports as a DTCG dimension (prism3 #4589).
 *
 * prism3 writes `motion/distance/<name>` as a FLOAT with no scope (no Figma scope names a motion), aliasing a space
 * step in another collection. With no scope, the scope rule typed it `number`, so the export said a slide distance
 * was unitless while the alias it carried pointed at a px dimension. Driven through the real exporter, so the type,
 * the value and the alias are checked together.
 */

import { describe, test, expect } from '../../test-harness';
import { TokenExporter } from '../../src/plugin/exporter';

function mkVar(id: string, name: string, value: unknown, collection = 'c1'): any {
  return {
    id,
    name,
    resolvedType: 'FLOAT',
    valuesByMode: { m1: value },
    scopes: [],
    description: '',
    variableCollectionId: collection,
  };
}

const collection: any = {
  id: 'c1',
  name: 'motion',
  defaultModeId: 'm1',
  modes: [{ modeId: 'm1', name: 'Default' }],
};

function build(vars: any[], all: any[]) {
  const exporter = new TokenExporter({ tokenNameCase: 'preserve' } as never);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (exporter as any).buildDTCGFile(collection, collection.modes[0], vars, all) as any;
}

const space = mkVar('s1', 'nbds/space/100', 8, 'c2');
const nudge = mkVar('v1', 'nbds/motion/distance/nudge', { type: 'VARIABLE_ALIAS', id: 's1' });
const literal = mkVar('v2', 'nbds/motion/distance/far', 24);
const other = mkVar('v3', 'nbds/layout/distance/far', 24);

describe('motion distance exports as a dimension', () => {
  test('the distance alias is a dimension pointing at its space step', () => {
    const file = build([nudge], [nudge, space]);
    expect(file.nbds.motion.distance.nudge.$type).toBe('dimension');
    expect(file.nbds.motion.distance.nudge.$value).toBe('{nbds.space.100}');
  });

  test('a literal distance is a dimension in px', () => {
    const file = build([literal], [literal]);
    expect(file.nbds.motion.distance.far.$type).toBe('dimension');
    expect(file.nbds.motion.distance.far.$value).toEqual({ value: 24, unit: 'px' });
  });

  test('a distance outside motion is typed as before', () => {
    const file = build([other], [other]);
    expect(file.nbds.layout.distance.far.$type).toBe('number');
  });
});
