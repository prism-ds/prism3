/**
 * prism3 #6155 — the messages between the panel and the sandbox had no test: saved settings that never loaded, a panel
 * that ignored them, a format flag that wrote another format and a scan with no alias edges all passed.
 *
 * Both halves run for real, as in `skipped-gradient-summary.test.ts`: `src/code.ts` over a stubbed `figma`, answering a
 * message with a message, and `src/ui.html`'s own script in `node:vm`, over stand-in elements that keep their values.
 *
 * EVERY EXPECTED VALUE IS TYPED BY HAND (docs/34), the default settings included.
 */

import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import JSZip from 'jszip';
import { describe, test, expect } from '../../test-harness';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const alias = (id: string) => ({ type: 'VARIABLE_ALIAS', id });
const collection = (id: string, name: string) => ({
  id,
  name,
  defaultModeId: 'm1',
  modes: [{ modeId: 'm1', name: 'Base' }],
  variableIds: [],
});
const color = (id: string, name: string, variableCollectionId: string, value: unknown) => ({
  id,
  name,
  resolvedType: 'COLOR',
  scopes: ['ALL_SCOPES'],
  description: '',
  variableCollectionId,
  valuesByMode: { m1: value },
});

let stored: unknown;
/** Variables a test adds to the file, and the collections that hold them. */
let added: { collections: unknown[]; variables: unknown[] } = { collections: [], variables: [] };
const posted: Array<{ type: string; data: any }> = [];
const ui: { postMessage: (m: { type: string; data: any }) => void; onmessage?: (m: unknown) => Promise<void> } = {
  postMessage: m => {
    posted.push(m);
  },
};

function installFigma(): void {
  (globalThis as Record<string, unknown>).__html__ = '';
  (globalThis as Record<string, unknown>).figma = {
    showUI: () => {},
    root: { name: 'fixture' },
    ui,
    clientStorage: { getAsync: () => Promise.resolve(stored), setAsync: () => Promise.resolve() },
    variables: {
      getVariableByIdAsync: () => Promise.resolve(null),
      getVariableCollectionByIdAsync: () => Promise.resolve(null),
      getLocalVariableCollectionsAsync: () =>
        Promise.resolve([collection('C:core', 'Core'), collection('C:theme', 'Theme')].concat(added.collections as any)),
      getLocalVariablesAsync: () =>
        Promise.resolve([
          color('V:blue', 'blue', 'C:core', { r: 0, g: 0, b: 1 }),
          color('V:link', 'link', 'C:core', alias('V:blue')),
          color('V:accent', 'accent', 'C:theme', alias('V:blue')),
        ].concat(added.variables as any)),
    },
    getLocalTextStylesAsync: () => Promise.resolve([]),
    getLocalEffectStylesAsync: () => Promise.resolve([]),
    getLocalPaintStylesAsync: () => Promise.resolve([]),
  };
}

/** Sends one message to the sandbox and returns the data of its reply of the given type. */
async function reply(message: { type: string; data?: unknown }, type: string): Promise<any> {
  installFigma();
  if (!ui.onmessage) {
    // The query makes this file's own instance of the module: `code.ts` sets its handler once, on load, and
    // `skipped-gradient-summary.test.ts` loads it in the same process over its own `figma`.
    const own = '../../src/code.ts?message-handlers';
    await import(own);
  }
  posted.length = 0;
  await ui.onmessage!(message);
  const found = posted.filter(m => m.type === type);
  expect(found).toHaveLength(1);
  return found[0].data;
}

/** Runs the panel's script, delivers one message, and returns the `value` each element then holds. */
function panelValuesAfter(message: unknown): Record<string, unknown> {
  const html = readFileSync(resolve(root, 'src/ui.html'), 'utf8');
  const code = (html.match(/<script>([\s\S]*?)<\/script>/g) || [])
    .map(s => s.replace(/^<script>/, '').replace(/<\/script>$/, ''))
    .join('\n');
  const elements: Record<string, any> = {};
  const element = (id: string): any =>
    elements[id] ||
    (elements[id] = new Proxy(
      { style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } } as Record<
        string | symbol,
        unknown
      >,
      {
        get(t, k) {
          if (k in t) return t[k];
          if (k === 'children' || k === 'childNodes') return [];
          if (k === 'value') return '';
          return () => element('anon');
        },
      }
    ));
  const context: Record<string, any> = {
    document: {
      getElementById: element,
      querySelectorAll: () => [],
      querySelector: () => element('anon'),
      createElement: () => element('anon'),
      addEventListener() {},
    },
    console: { log() {}, warn() {}, error() {}, info() {} },
    setTimeout: () => 0,
    clearTimeout() {},
    parent: { postMessage() {} },
    localStorage: { getItem: () => null, setItem() {} },
  };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(code, context);
  context.window.onmessage({ data: { pluginMessage: message } });
  const values: Record<string, unknown> = {};
  Object.keys(elements).forEach(id => (values[id] = elements[id].value));
  return values;
}

describe('saved settings reach the panel (#6155)', () => {
  const saved = {
    units: 'rem',
    remMultiplier: 16,
    colorFormat: 'dtcg',
    colorSpace: 'srgb',
    lineHeightOutput: 'ratio',
    letterSpacingUnits: 'px',
    dimensionFormat: 'object',
    letterSpacingFormat: 'object',
    durationFormat: 'object',
    tokenNameCase: 'preserve',
    includeFigmaExtensions: true,
    formatCss: false,
    formatRawFigma: false,
    formatDotNotation: false,
    excludedCollections: [],
  };

  test('T13: a saved setting wins, and a default fills each gap', async () => {
    stored = { units: 'rem' };
    expect(await reply({ type: 'get-options' }, 'options')).toEqual(saved);
  });

  test('T14: the panel shows the settings it is sent', () => {
    expect(panelValuesAfter({ type: 'options', data: saved }).units).toBe('rem');
  });
});

describe('each format flag writes its own format (#6155)', () => {
  const folders = async (flags: Record<string, boolean>): Promise<string[]> => {
    const data = Object.assign({ tokenNameCase: 'preserve', colorFormat: 'dtcg', colorSpace: 'srgb' }, flags);
    const zip = await JSZip.loadAsync((await reply({ type: 'export', data }, 'export-result')).zipData);
    const names = Object.keys(zip.files).filter(n => !zip.files[n].dir);
    return Array.from(new Set(names.map(n => n.split('/')[0]))).sort();
  };

  test('T21: CSS', async () => {
    expect(await folders({ formatCss: true })).toEqual(['css', 'tokens']);
  });

  test('T21: Raw Figma', async () => {
    expect(await folders({ formatRawFigma: true })).toEqual(['raw-figma', 'tokens']);
  });

  test('T21: dot notation', async () => {
    expect(await folders({ formatDotNotation: true })).toEqual(['dot-notation', 'tokens']);
  });
});

describe('the scan reports aliases between collections (#6155)', () => {
  test('T22: one edge for the alias that crosses, none for the alias that stays inside', async () => {
    expect((await reply({ type: 'scan' }, 'scan-result')).aliasEdges).toEqual([
      {
        sourceVariableId: 'V:accent',
        sourceVariableName: 'accent',
        sourceCollectionId: 'C:theme',
        sourceCollectionName: 'Theme',
        targetVariableId: 'V:blue',
        targetVariableName: 'blue',
        targetCollectionId: 'C:core',
        targetCollectionName: 'Core',
      },
    ]);
  });
});

describe('the scan counts BOOLEAN variables, which the export writes (#6251)', () => {
  const flag = (id: string, name: string, variableCollectionId: string, value: unknown) =>
    Object.assign(color(id, name, variableCollectionId, value), { resolvedType: 'BOOLEAN' });

  const scan = async (): Promise<any> => {
    added = {
      collections: [collection('C:flags', 'Flags'), collection('C:layout', 'Layout')],
      variables: [
        flag('V:on', 'on', 'C:flags', true),
        flag('V:shown', 'shown', 'C:layout', alias('V:on')),
      ],
    };
    try {
      return await reply({ type: 'scan' }, 'scan-result');
    } finally {
      added = { collections: [], variables: [] };
    }
  };

  test('#6251: a BOOLEAN is in the totals, and in none of the three type counts', async () => {
    const result = await scan();
    expect([result.variables, result.colorVariables, result.stringVariables, result.dimensionVariables]).toEqual([
      5, 3, 0, 0,
    ]);
    const flags = result.collectionDetails.filter((c: any) => c.name === 'Flags')[0];
    expect([flags.variableCount, flags.colorCount, flags.stringCount, flags.dimensionCount]).toEqual([1, 0, 0, 0]);
  });

  test('#6251: a BOOLEAN alias into another collection is an edge, so excluding its target warns', async () => {
    const result = await scan();
    expect(result.aliasEdges.map((e: any) => e.sourceVariableName + ' > ' + e.targetVariableName)).toEqual([
      'accent > blue',
      'shown > on',
    ]);
  });
});
