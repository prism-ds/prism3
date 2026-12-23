/**
 * A token can have any name, one every JavaScript object already answers to included. Such a token, or its whole
 * collection, was left out and the export still read as a success: the nesting looked the name up on the object and found
 * something that was not a token group.
 *
 * Both halves of an export are run: the DTCG file `TokenExporter` builds, and the merge the CSS format reads it through.
 *
 * THE EXPECTED VALUES ARE NOT DERIVED FROM THE CODE UNDER TEST (docs/34): the names and the numbers are typed here, and
 * the file is read back from its JSON text, as a consumer reads it.
 *
 * Mutations this fails by name: `ownValue` reading `target[key]` → the first and third tests; `setOwn` assigning with
 * `target[key] = value` → the second, where the merge reads such a key back.
 */

import { describe, test, expect } from '../../test-harness';
import { TokenExporter } from '../../src/plugin/exporter';
import { MultiFormatTokenExporter } from '../../src/plugin/multi-format-exporter';

const NAMES = ['constructor/size', 'constructor/prototype/x', 'toString', 'hasOwnProperty/a', 'valueOf/b/c', 'space/md'];

const variable = (name: string, value: number): any => ({
  id: `V:${name}`,
  name,
  resolvedType: 'FLOAT',
  valuesByMode: { m1: value },
  scopes: ['WIDTH_HEIGHT'],
  description: '',
  variableCollectionId: 'c1',
});
const collection: any = { id: 'c1', name: 'sizes', defaultModeId: 'm1', modes: [{ modeId: 'm1', name: 'base' }] };
const OPTIONS = { tokenNameCase: 'preserve', colorSpace: 'srgb', colorFormat: 'dtcg' };

/** The file for `names`, each worth its place in the list plus one, read back from its JSON. */
function fileOf(names: string[]): any {
  const exporter = new TokenExporter(OPTIONS as never) as any;
  const vars = names.map((name, i) => variable(name, i + 1));
  return JSON.parse(JSON.stringify(exporter.buildDTCGFile(collection, collection.modes[0], vars, vars)));
}

/** Every token in `node` as `path=value`, own keys only. */
function tokensIn(node: any, path: string[] = []): string[] {
  if (Object.prototype.hasOwnProperty.call(node, '$value')) {
    return [`${path.join('/')}=${node.$value.value !== undefined ? node.$value.value : node.$value}`];
  }
  return Object.keys(node)
    .filter(key => key.charAt(0) !== '$')
    .reduce((all: string[], key) => all.concat(tokensIn(node[key], path.concat(key))), []);
}

describe('a token exports whatever its name is', () => {
  test('names every object already answers to are exported, each with its value', () => {
    expect(tokensIn(fileOf(NAMES)).sort()).toEqual(NAMES.map((name, i) => `${name}=${i + 1}`).sort());
  });

  test('a key that means an object\u2019s own prototype is a key like any other in the merge', () => {
    const exporter = new MultiFormatTokenExporter(OPTIONS as never) as any;
    const read = (json: string): any => JSON.parse(json);
    const merged = exporter.mergeDTCGFiles([read('{"__proto__":{"a":{"$value":1}}}'), read('{"__proto__":{"b":{"$value":2}}}')]);
    expect(tokensIn(read(JSON.stringify(merged))).sort()).toEqual(['__proto__/a=1', '__proto__/b=2']);
  });

  test('and the merge the CSS format reads keeps them all', () => {
    const exporter = new MultiFormatTokenExporter(OPTIONS as never) as any;
    const merged = exporter.mergeDTCGFiles([fileOf(['constructor/size', 'space/md']), fileOf(['constructor/gap'])]);
    expect(tokensIn(JSON.parse(JSON.stringify(merged))).sort()).toEqual(['constructor/gap=1', 'constructor/size=1', 'space/md=2']);
  });

  test('no other object is changed by an export', () => {
    fileOf(NAMES.concat('__proto__/polluted'));
    expect(({} as Record<string, unknown>).polluted).toBe(undefined);
    expect(({} as Record<string, unknown>).x).toBe(undefined);
  });
});
