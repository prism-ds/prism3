/**
 * prism3 #6251 — the scan left BOOLEAN variables out of the counts and the cross-collection aliases, and the export
 * writes them. `src/code.ts` runs for real over a stubbed `figma`. EVERY EXPECTED VALUE IS TYPED BY HAND (docs/34).
 */

import { describe, test, expect } from '../../test-harness';

const alias = (id: string) => ({ type: 'VARIABLE_ALIAS', id });
const collection = (id: string, name: string) => ({
  id,
  name,
  defaultModeId: 'm1',
  modes: [{ modeId: 'm1', name: 'Base' }],
  variableIds: [],
});
const variable = (id: string, name: string, resolvedType: string, variableCollectionId: string, value: unknown) => ({
  id,
  name,
  resolvedType,
  scopes: ['ALL_SCOPES'],
  description: '',
  variableCollectionId,
  valuesByMode: { m1: value },
});

const posted: Array<{ type: string; data: any }> = [];
const ui: { postMessage: (m: { type: string; data: any }) => void; onmessage?: (m: unknown) => Promise<void> } = {
  postMessage: m => {
    posted.push(m);
  },
};

async function scan(): Promise<any> {
  (globalThis as Record<string, unknown>).__html__ = '';
  (globalThis as Record<string, unknown>).figma = {
    showUI: () => {},
    root: { name: 'fixture' },
    ui,
    variables: {
      getVariableByIdAsync: () => Promise.resolve(null),
      getVariableCollectionByIdAsync: () => Promise.resolve(null),
      getLocalVariableCollectionsAsync: () =>
        Promise.resolve([collection('C:flags', 'Flags'), collection('C:layout', 'Layout')]),
      getLocalVariablesAsync: () =>
        Promise.resolve([
          variable('V:on', 'on', 'BOOLEAN', 'C:flags', true),
          variable('V:shown', 'shown', 'BOOLEAN', 'C:layout', alias('V:on')),
          variable('V:ink', 'ink', 'COLOR', 'C:layout', { r: 0, g: 0, b: 0 }),
        ]),
    },
    getLocalTextStylesAsync: () => Promise.resolve([]),
    getLocalEffectStylesAsync: () => Promise.resolve([]),
    getLocalPaintStylesAsync: () => Promise.resolve([]),
  };
  if (!ui.onmessage) {
    // The query gives this file its own instance of the module: `code.ts` sets its handler once, on load.
    const own = '../../src/code.ts?scan-boolean-counts';
    await import(own);
  }
  posted.length = 0;
  await ui.onmessage!({ type: 'scan' });
  return posted.filter(m => m.type === 'scan-result')[0].data;
}

describe('the scan counts BOOLEAN variables, which the export writes (#6251)', () => {
  test('#6251: a BOOLEAN is in the totals, and in none of the three type counts', async () => {
    const result = await scan();
    expect([result.variables, result.colorVariables, result.stringVariables, result.dimensionVariables]).toEqual([
      3, 1, 0, 0,
    ]);
    const flags = result.collectionDetails.filter((c: any) => c.name === 'Flags')[0];
    expect([flags.variableCount, flags.colorCount, flags.stringCount, flags.dimensionCount]).toEqual([1, 0, 0, 0]);
  });

  test('#6251: a BOOLEAN alias into another collection is an edge, so excluding its target warns', async () => {
    const result = await scan();
    expect(result.aliasEdges.map((e: any) => e.sourceVariableName + ' > ' + e.targetVariableName)).toEqual([
      'shown > on',
    ]);
  });
});
