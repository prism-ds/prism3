/**
 * prism3 #1489 — a text style's `fontStyle` bound to a STRING variable ("Light Condensed") exported as the bare weight
 * 300. The binding was never read, so the width was lost, and the weight came out as an alias to whichever local
 * variable last held 300, often another style's.
 *
 * Now the style's `$extensions.figma.fontStyle` holds the exact style name and the reference it is bound to, its
 * `fontWeight` follows the bound variable when that variable exports as a weight, and a bound variable's own token keeps
 * its exact name per mode beside the weight.
 *
 * THE EXPECTED VALUES ARE NOT DERIVED FROM THE CODE UNDER TEST (docs/34): every style name, weight and reference is
 * typed by hand from the fixture. `BEFORE_1489` is what TokenPress wrote for a file with no bound style on `main` at
 * 38b1d878c, before the reader existed, transcribed from that run and passing there. `reimport` reads the JSON alone and never sees the fixture.
 */

import JSZip from 'jszip';
import { describe, test, expect } from '../../test-harness';
import { TokenExporter } from '../../src/plugin/exporter';

const A = 'm:a';
const B = 'm:b';
const LOCAL = 'VariableCollectionId:local';
declare const __PLUGIN_VERSION__: string;
const LIB = 'VariableCollectionId:lib/1:0';
const alias = (id: string) => ({ type: 'VARIABLE_ALIAS', id });

const variable = (id: string, name: string, valuesByMode: Record<string, unknown>, more: object = {}): Variable =>
  Object.assign(
    { id, name, valuesByMode, key: id, remote: false, resolvedType: 'STRING', scopes: ['FONT_STYLE'], description: '', variableCollectionId: LOCAL },
    more
  ) as unknown as Variable;
const both = (value: unknown) => ({ [A]: value, [B]: value });

const style = (name: string, drawn: string, boundVariables: object = {}) => ({
  id: `S:${name}`,
  name,
  description: '',
  fontName: { family: 'Inter', style: drawn },
  fontSize: 16,
  letterSpacing: { value: 0, unit: 'PIXELS' },
  lineHeight: { value: 24, unit: 'PIXELS' },
  textDecoration: 'NONE',
  boundVariables,
});

async function exportText(variables: Variable[], styles: object[], library: Variable[] = [], options: object = {}, defaultModeId = A): Promise<Record<string, string>> {
  const modes = [{ modeId: A, name: 'A' }, { modeId: B, name: 'B' }];
  (globalThis as Record<string, unknown>).figma = {
    variables: {
      getVariableByIdAsync: (id: string) => Promise.resolve(library.find(v => v.id === id) || null),
      getVariableCollectionByIdAsync: (id: string) =>
        Promise.resolve(id === LIB ? { id, name: 'Type library', remote: true, defaultModeId: 'lib' } : null),
      getLocalVariableCollectionsAsync: () => Promise.resolve([{ id: LOCAL, name: 'core', defaultModeId, modes }]),
      getLocalVariablesAsync: () => Promise.resolve(variables),
    },
    getLocalTextStylesAsync: () => Promise.resolve(styles),
    getLocalEffectStylesAsync: () => Promise.resolve([]),
    getLocalPaintStylesAsync: () => Promise.resolve([]),
  };
  const zip = await JSZip.loadAsync(await new TokenExporter(Object.assign({ tokenNameCase: 'preserve' }, options) as never).exportToZip());
  const files: Record<string, string> = {};
  for (const name of Object.keys(zip.files).sort()) if (!zip.files[name].dir) files[name] = await zip.files[name].async('string');
  return files;
}

const at = (root: any, path: string): any => path.split(/[./]/).reduce((node, key) => (node ? node[key] : undefined), root);
const textToken = (files: Record<string, string>, path: string): any =>
  at(JSON.parse(files['shared/typography.json']).typography, path);
const modeToken = (files: Record<string, string>, mode: 'a' | 'b', path: string): any => {
  const name = Object.keys(files).find(f => f.split('/').indexOf(mode) !== -1);
  return at(JSON.parse(files[name as string]), path);
};

/** A reader of the export alone: the style's name in a mode, and the token it is bound to. */
const reimport = (files: Record<string, string>, path: string, mode: 'a' | 'b'): { boundTo: string; cut: string } => {
  const boundTo = textToken(files, path).$extensions.figma.fontStyle.reference as string;
  let token = modeToken(files, mode, boundTo.slice(1, -1));
  while (typeof token.$value === 'string' && token.$value.charAt(0) === '{') token = modeToken(files, mode, token.$value.slice(1, -1));
  const kept = token.$extensions && token.$extensions.figma && token.$extensions.figma.fontStyle;
  return { boundTo, cut: kept ? kept.value : token.$value };
};

// Two styles of weight 300, so a lookup by weight alone cannot tell them apart. `body` is last, so it wins that lookup.
const condensed = variable('V:1', 'font/style/display/subtle', { [A]: 'Light Condensed', [B]: 'Condensed Bold Italic' });
const light = variable('V:2', 'font/style/body/subtle', both('Light'));
const pair = [
  style('display/lg', 'Light Condensed', { fontStyle: alias('V:1') }),
  style('body/md', 'Light', { fontStyle: alias('V:2') }),
];

// The exporter writes each file as `JSON.stringify(tree, null, 2)`, so a tree in this key order is the same bytes.
const generator = { name: 'Token Press', version: __PLUGIN_VERSION__ };
const collection = { id: LOCAL, name: 'core', defaultModeId: A };
const variablesBefore = (mode: string, display: number) => ({
  font: { style: { display: { subtle: { $type: 'fontWeight', $value: display } }, body: { subtle: { $type: 'fontWeight', $value: 300 } } } },
  $extensions: { generator, figma: { collection, mode } },
});
const px = (value: number) => ({ value, unit: 'px' });
const BEFORE_1489: Record<string, object> = {
  'a/core.json': variablesBefore('A', 300),
  'b/core.json': variablesBefore('B', 700),
  'shared/typography.json': {
    typography: {
      display: { lg: { $type: 'typography', $value: { fontFamily: 'Inter', fontSize: px(16), fontWeight: 700, letterSpacing: px(0), lineHeight: 1.5, fontStyle: 'italic' } } },
      body: { md: { $type: 'typography', $value: { fontFamily: 'Inter', fontSize: px(16), fontWeight: '{font.style.body.subtle}', letterSpacing: px(0), lineHeight: 1.5 } } },
    },
    $extensions: { generator },
  },
};

describe('a font style bound to a variable (#1489)', () => {
  test('a condensed cut keeps its exact name and its reference', async () => {
    const files = await exportText([condensed, light], pair);
    expect(textToken(files, 'display/lg').$extensions.figma.fontStyle).toEqual({
      value: 'Light Condensed',
      reference: '{font.style.display.subtle}',
    });
  });

  test('two cuts of one weight each follow their own variable', async () => {
    const files = await exportText([condensed, light], pair);
    expect(textToken(files, 'display/lg').$value.fontWeight).toBe('{font.style.display.subtle}');
    expect(textToken(files, 'body/md').$value.fontWeight).toBe('{font.style.body.subtle}');
  });

  test('a cut that differs by mode keeps each mode its own name and weight', async () => {
    const files = await exportText([condensed, light], pair);
    const [a, b] = [modeToken(files, 'a', 'font/style/display/subtle'), modeToken(files, 'b', 'font/style/display/subtle')];
    expect([a.$type, a.$value, a.$extensions.figma.fontStyle]).toEqual(['fontWeight', 300, { value: 'Light Condensed' }]);
    expect([b.$type, b.$value, b.$extensions.figma.fontStyle]).toEqual(['fontWeight', 700, { value: 'Condensed Bold Italic' }]);
  });

  test('round trip: the JSON alone gives back the bound variable and its cut in each mode', async () => {
    const files = await exportText([condensed, light], pair);
    expect(reimport(files, 'display/lg', 'a')).toEqual({ boundTo: '{font.style.display.subtle}', cut: 'Light Condensed' });
    expect(reimport(files, 'display/lg', 'b')).toEqual({ boundTo: '{font.style.display.subtle}', cut: 'Condensed Bold Italic' });
  });

  test('round trip through an alias: the name is kept on the variable that holds it', async () => {
    const role = variable('V:3', 'font/style/title/strong', both(alias('V:1')));
    const files = await exportText([condensed, light, role], [style('title/lg', 'Light Condensed', { fontStyle: alias('V:3') })]);
    expect(modeToken(files, 'a', 'font/style/title/strong').$value).toBe('{font.style.display.subtle}');
    expect(reimport(files, 'title/lg', 'b')).toEqual({ boundTo: '{font.style.title.strong}', cut: 'Condensed Bold Italic' });
  });

  test.each([
    ['Condensed Bold Italic', 700, 'italic'],
    ['Extra Condensed SemiBold', 600, undefined],
    ['Light Condensed Oblique', 300, 'oblique'],
    ['Wide', 400, undefined],
  ])('%s: weight %d, the slant beside it, the whole name kept', async (cut, weight, slant) => {
    const files = await exportText([variable('V:1', 'type/cut', both(cut))], [style('display/lg', String(cut), { fontStyle: alias('V:1') })]);
    const token = textToken(files, 'display/lg');
    expect(modeToken(files, 'a', 'type/cut').$value).toBe(weight);
    expect(token.$value.fontStyle).toBe(slant);
    expect(token.$extensions.figma.fontStyle.value).toBe(cut);
  });

  test("a name the font does not have is the variable's, not the face Figma fell back to", async () => {
    const files = await exportText([variable('V:1', 'type/cut', both('Bold Hairline Wide Italic'))], [style('display/lg', 'Regular', { fontStyle: alias('V:1') })]);
    const token = textToken(files, 'display/lg');
    expect(token.$extensions.figma.fontStyle.value).toBe('Bold Hairline Wide Italic');
    expect(token.$value.fontStyle).toBe('italic');
  });

  test('a cut variable with no scope exports as text, so the weight never points at it', async () => {
    const cut = variable('V:1', 'font/style/display/subtle', both('Light Condensed'), { scopes: [] });
    const files = await exportText([cut], pair.slice(0, 1));
    const own = modeToken(files, 'a', 'font/style/display/subtle');
    expect([own.$type, own.$value, own.$extensions]).toEqual(['string', 'Light Condensed', undefined]);
    expect(textToken(files, 'display/lg').$value.fontWeight).toBe(300);
    expect(reimport(files, 'display/lg', 'a')).toEqual({ boundTo: '{font.style.display.subtle}', cut: 'Light Condensed' });
  });

  test('a library cut is its weight, its name, and the library it came from, never a local look-alike', async () => {
    const lib = variable('VariableID:lib/7:1', 'font/style/brand', { lib: 'Light Condensed' }, { key: 'k1', remote: true, variableCollectionId: LIB });
    const files = await exportText([light], [style('display/lg', 'Light Condensed', { fontStyle: alias(lib.id) })], [lib]);
    const token = textToken(files, 'display/lg');
    expect(token.$value.fontWeight).toBe(300);
    expect(token.$extensions.figma).toEqual({
      fontStyle: { value: 'Light Condensed', reference: '{font.style.brand}' },
      externalAlias: {
        fontWeight: { reference: '{font.style.brand}', variableId: 'VariableID:lib/7:1', variableKey: 'k1', collection: 'Type library' },
      },
    });
  });

  test('a local variable that aliases a library cut keeps the name beside the resolved weight', async () => {
    const lib = variable('VariableID:lib/7:1', 'font/style/brand', { lib: 'Light Condensed' }, { key: 'k1', remote: true, variableCollectionId: LIB });
    const files = await exportText([variable('V:1', 'type/cut', both(alias(lib.id)))], [style('display/lg', 'Light Condensed', { fontStyle: alias('V:1') })], [lib]);
    expect(modeToken(files, 'a', 'type/cut').$value).toBe(300);
    expect(reimport(files, 'display/lg', 'a')).toEqual({ boundTo: '{type.cut}', cut: 'Light Condensed' });
  });

  test('a weight bound too stays the weight, and the cut is kept beside it', async () => {
    const weight = variable('V:9', 'font/weight/300', both(300), { resolvedType: 'FLOAT', scopes: ['FONT_WEIGHT'] });
    const files = await exportText([condensed, light, weight], [style('display/lg', 'Light Condensed', { fontStyle: alias('V:1'), fontWeight: alias('V:9') })]);
    const token = textToken(files, 'display/lg');
    expect(token.$value.fontWeight).toBe('{font.weight.300}');
    expect(token.$extensions.figma.fontStyle).toEqual({ value: 'Light Condensed', reference: '{font.style.display.subtle}' });
  });

  test('a library cut with a local weight bound beside it still names the library', async () => {
    const weight = variable('V:9', 'font/weight/300', both(300), { resolvedType: 'FLOAT', scopes: ['FONT_WEIGHT'] });
    const lib = variable('VariableID:lib/7:1', 'font/style/brand', { lib: 'Light Condensed' }, { key: 'k1', remote: true, variableCollectionId: LIB });
    const files = await exportText([weight], [style('display/lg', 'Light Condensed', { fontStyle: alias(lib.id), fontWeight: alias('V:9') })], [lib]);
    const token = textToken(files, 'display/lg');
    expect(token.$value.fontWeight).toBe('{font.weight.300}');
    expect(token.$extensions.figma.externalAlias).toEqual({
      fontStyle: { reference: '{font.style.brand}', variableId: 'VariableID:lib/7:1', variableKey: 'k1', collection: 'Type library' },
    });
  });

  test('a library cut with no scope is its resolved weight, never a local look-alike', async () => {
    const lib = variable('VariableID:lib/7:1', 'font/style/brand', { lib: 'Light Condensed' }, { key: 'k1', remote: true, scopes: [], variableCollectionId: LIB });
    const files = await exportText([light], [style('display/lg', 'Light Condensed', { fontStyle: alias(lib.id) })], [lib]);
    expect(textToken(files, 'display/lg').$value.fontWeight).toBe(300);
  });

  test("the text style has the default mode's cut, when that is not the first mode", async () => {
    const files = await exportText([condensed, light], pair, [], {}, B);
    const token = textToken(files, 'display/lg');
    expect([token.$extensions.figma.fontStyle.value, token.$value.fontStyle]).toEqual(['Condensed Bold Italic', 'italic']);
  });

  test('Figma extensions on: the cut joins the style metadata and replaces none of it', async () => {
    const files = await exportText([condensed, light], pair, [], { includeFigmaExtensions: true });
    const figma = textToken(files, 'display/lg').$extensions.figma;
    expect([figma.styleId, figma.textDecoration, figma.fontStyle.value]).toEqual(['S:display/lg', 'NONE', 'Light Condensed']);
    const own = modeToken(files, 'a', 'font/style/display/subtle').$extensions.figma;
    expect([own.variableId, own.fontStyle]).toEqual(['V:1', { value: 'Light Condensed' }]);
  });

  test('a file with no bound style exports the same bytes as before, cut variables and all', async () => {
    const files = await exportText([condensed, light], [style('display/lg', 'Condensed Bold Italic'), style('body/md', 'Light')]);
    expect(Object.keys(files)).toEqual(Object.keys(BEFORE_1489));
    Object.keys(BEFORE_1489).forEach(name => expect(files[name]).toBe(JSON.stringify(BEFORE_1489[name], null, 2)));
  });
});

