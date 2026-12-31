/**
 * prism3 #6155 — ten small faults in what the exporter writes passed every test. One test per fault, named by it, each
 * run through the shipped code over a stubbed `figma`.
 *
 * EVERY EXPECTED VALUE IS TYPED BY HAND from the fixture and the README, never read back from the exporter (docs/34).
 *
 * They sit in this new file, not in the ported files they extend, because the port's census in `test.ts` is frozen.
 */

import JSZip from 'jszip';
import { describe, test, expect } from '../../test-harness';
import { TokenExporter } from '../../src/plugin/exporter';
import { MultiFormatTokenExporter } from '../../src/plugin/multi-format-exporter';
import { CSSFormatExporter } from '../../src/plugin/format-exporters/css-exporter';
import { TokenValidator } from '../../src/plugin/validator';
import { sanitizeTokenName } from '../../src/utils/token-name-utils';

interface FigmaFile {
  collections?: unknown[];
  variables?: unknown[];
  textStyles?: unknown[];
  effectStyles?: unknown[];
  paintStyles?: unknown[];
}

const collection = (id: string, name: string, modes: string[]) => ({
  id,
  name,
  defaultModeId: modes[0],
  modes: modes.map(modeId => ({ modeId, name: modeId })),
  variableIds: [],
});

const variable = (
  id: string,
  name: string,
  resolvedType: string,
  variableCollectionId: string,
  valuesByMode: Record<string, unknown>
) => ({
  id,
  key: `key-of-${id}`,
  name,
  resolvedType,
  variableCollectionId,
  valuesByMode,
  scopes: ['ALL_SCOPES'],
  description: '',
});

function installFigma(file: FigmaFile): void {
  (globalThis as Record<string, unknown>).figma = {
    variables: {
      getVariableByIdAsync: () => Promise.resolve(null),
      getVariableCollectionByIdAsync: () => Promise.resolve(null),
      getLocalVariableCollectionsAsync: () => Promise.resolve(file.collections || []),
      getLocalVariablesAsync: () => Promise.resolve(file.variables || []),
    },
    getLocalTextStylesAsync: () => Promise.resolve(file.textStyles || []),
    getLocalEffectStylesAsync: () => Promise.resolve(file.effectStyles || []),
    getLocalPaintStylesAsync: () => Promise.resolve(file.paintStyles || []),
  };
}

const fileNames = (zip: JSZip): string[] => Object.keys(zip.files).filter(n => !zip.files[n].dir).sort();

async function exported(file: FigmaFile, options: Record<string, unknown> = {}): Promise<JSZip> {
  installFigma(file);
  const exporter = new TokenExporter(Object.assign({ tokenNameCase: 'preserve' }, options) as never);
  return JSZip.loadAsync(await exporter.exportToZip());
}

async function exportedJson(file: FigmaFile, name: string, options?: Record<string, unknown>): Promise<any> {
  return JSON.parse(await (await exported(file, options)).files[name].async('string'));
}

const core = collection('C:core', 'Core', ['base']);
const theme = collection('C:theme', 'Theme', ['light', 'dark']);
const gap = variable('V:gap', 'gap', 'FLOAT', 'C:core', { base: 4 });
const surface = variable('V:surface', 'surface', 'COLOR', 'C:theme', {
  light: { r: 1, g: 1, b: 1 },
  dark: { r: 0, g: 0, b: 0 },
});
const twoModeFile: FigmaFile = { collections: [core, theme], variables: [gap, surface] };

describe('what the exporter writes (#6155)', () => {
  test('T01: mid grey as a CSS color rounds every channel', async () => {
    const grey = variable('V:grey', 'grey', 'COLOR', 'C:core', { base: { r: 0.5, g: 0.5, b: 0.5 } });
    const json = await exportedJson({ collections: [core], variables: [grey] }, 'core.json', { colorFormat: 'css' });
    expect(json.grey.$value).toBe('rgb(128, 128, 128)');
  });

  test('T06: a BOOLEAN variable exports as the number 1 or 0', async () => {
    const on = variable('V:on', 'on', 'BOOLEAN', 'C:core', { base: true });
    const off = variable('V:off', 'off', 'BOOLEAN', 'C:core', { base: false });
    const json = await exportedJson({ collections: [core], variables: [on, off] }, 'core.json');
    expect(json.on).toEqual({ $type: 'number', $value: 1 });
    expect(json.off).toEqual({ $type: 'number', $value: 0 });
  });

  test('T10: an underscore in a name becomes a hyphen', () => {
    expect(sanitizeTokenName('brand_color/mid_grey', 'preserve')).toBe('brand-color/mid-grey');
  });

  test("T11: variableId is the variable's id, not its key", async () => {
    const json = await exportedJson({ collections: [core], variables: [gap] }, 'core.json', {
      includeFigmaExtensions: true,
    });
    expect(json.gap.$extensions.figma.variableId).toBe('V:gap');
  });

  test('T12: in a multi-mode file, the style files are written under shared/', async () => {
    const file = Object.assign({}, twoModeFile, {
      effectStyles: [
        {
          id: 'S:card',
          name: 'card',
          description: '',
          effects: [
            { type: 'DROP_SHADOW', visible: true, color: { r: 0, g: 0, b: 0, a: 0.2 }, offset: { x: 0, y: 1 }, radius: 2, spread: 0 },
          ],
        },
      ],
      paintStyles: [
        {
          id: 'S:sunrise',
          name: 'sunrise',
          description: '',
          paints: [
            {
              type: 'GRADIENT_LINEAR',
              visible: true,
              gradientStops: [
                { color: { r: 1, g: 0, b: 0, a: 1 }, position: 0 },
                { color: { r: 0, g: 0, b: 1, a: 1 }, position: 1 },
              ],
              gradientTransform: [
                [1, 0, 0],
                [0, 1, 0],
              ],
            },
          ],
        },
      ],
    });
    expect(fileNames(await exported(file))).toEqual([
      'dark/theme.json',
      'light/theme.json',
      'shared/core.json',
      'shared/gradients.json',
      'shared/shadows.json',
    ]);
  });

  test('T15: an excluded collection, matched by its name, is not exported', async () => {
    expect(fileNames(await exported(twoModeFile, { excludedCollections: ['Theme'] }))).toEqual(['core.json']);
  });

  test('T19: an inner shadow keeps `inset` in the CSS file', async () => {
    const px = (value: number) => ({ value, unit: 'px' });
    const token = {
      $type: 'shadow',
      $value: {
        color: { colorSpace: 'srgb', components: [0, 0, 0], alpha: 0.25 },
        offsetX: px(1),
        offsetY: px(2),
        blur: px(3),
        spread: px(0),
        inset: true,
      },
    };
    const [css] = await new CSSFormatExporter().export({ s: token } as never, {
      format: 'css',
      config: { css: { useCustomProperties: true } },
    });
    const line = css.content.split('\n').map(l => l.trim()).filter(l => l.startsWith('--s:'));
    expect(line).toEqual(['--s: inset 1px 2px 3px 0px rgba(0, 0, 0, 0.25);']);
  });

  test('T20: each mode has its own CSS file', async () => {
    installFigma(twoModeFile);
    const exporter = new MultiFormatTokenExporter({
      tokenNameCase: 'preserve',
      includeDTCG: false,
      includeFigmaExtensions: true,
      additionalFormats: [{ format: 'css' }],
    } as never);
    const zip = await JSZip.loadAsync(await exporter.exportToZipWithFormats());
    expect(fileNames(zip)).toEqual(['css/tokens-dark.css', 'css/tokens-light.css']);
  });
});

describe('the alias cycle check (#6155)', () => {
  const alias = (id: string) => ({ type: 'VARIABLE_ALIAS', id });
  /** The cycles reported for a graph given as `{ from: [to, …] }`, each alias in a mode of its own. */
  const cycles = async (graph: Record<string, string[]>): Promise<string[]> => {
    const variables = Object.keys(graph).map(id => {
      const values: Record<string, unknown> = {};
      graph[id].forEach((to, i) => (values[`m${i}`] = alias(to)));
      return variable(id, id, 'FLOAT', 'C:core', graph[id].length ? values : { m0: 1 });
    });
    const issues = await new TokenValidator().validateAll({
      collections: [],
      variables: variables as never,
      textStyles: [],
      effectStyles: [],
    });
    return issues.filter(i => i.source === 'alias-cycle').map(i => i.message);
  };

  test('T16: two aliases that meet at one target are not a cycle', async () => {
    expect(await cycles({ a: ['b', 'c'], b: ['d'], c: ['d'], d: [] })).toEqual([]);
  });

  test('T16: a→b→a is reported once', async () => {
    expect(await cycles({ a: ['b'], b: ['a'] })).toEqual(['Circular alias dependency detected: a -> b -> a']);
  });

  test('T16: a variable that points into a cycle is not reported as one (#6250)', async () => {
    expect(await cycles({ a: ['b'], b: ['a'], c: ['a'] })).toEqual([
      'Circular alias dependency detected: a -> b -> a',
    ]);
  });

  test('T16: a cycle first reached from outside it names only its own variables (#6250)', async () => {
    expect(await cycles({ c: ['a'], a: ['b'], b: ['a'] })).toEqual([
      'Circular alias dependency detected: a -> b -> a',
    ]);
  });
});
