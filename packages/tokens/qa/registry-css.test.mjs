// The registry item's `css` as `render-qa.mjs` writes it (#4785). Runs in CI inside `check:shadcn`; also `qa:test`.
// The expectations are typed by hand from how `shadcn add` merges a registry item's css (docs/34), never from the
// serializer: a string is a declaration, an empty object a bodiless rule, a non-empty object a block.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { cssText } from './registry-css.mjs';

const shadcnOut = join(dirname(fileURLToPath(import.meta.url)), '../../engine/out/shadcn');

test('cssText: a string value is a declaration, value kept', () => {
  assert.equal(cssText({ '.x': { '--tw-ring-color': 'var(--ring) !important' } }),
    '.x {\n  --tw-ring-color: var(--ring) !important;\n}\n');
});
test('cssText: an empty object is a bodiless rule', () => {
  assert.equal(cssText({ '*': { '@apply outline-ring': {} } }), '* {\n  @apply outline-ring;\n}\n');
});
test('cssText: a non-empty object is a block, nested and indented', () => {
  assert.equal(cssText({ '@layer base': { '*': { '@apply outline-ring': {} }, '.y': { color: 'red', 'z-index': '1' } } }),
    '@layer base {\n  * {\n    @apply outline-ring;\n  }\n  .y {\n    color: red;\n    z-index: 1;\n  }\n}\n');
});
test('cssText: any other shape throws, naming the key', () => {
  assert.throws(() => cssText({ '.a': { 'z-index': 1 } }), /unwritable value for "z-index": 1/);
  assert.throws(() => cssText({ '.a': { color: ['red'] } }), /unwritable value for "color": \["red"\]/);
  assert.throws(() => cssText({ '.a': null }), /unwritable value for "\.a": null/);
});

// Every committed registry item, so a value shape an item starts to carry that the serializer cannot write fails here.
const items = readdirSync(shadcnOut).filter((f) => f.endsWith('.registry-item.json')).sort();
test('every committed registry item is represented', () => {
  for (const brand of ['prism3', 'aurora', 'harbor']) assert.ok(items.includes(`${brand}.registry-item.json`), `${brand} missing`);
});
for (const f of items) {
  test(`cssText writes ${f}'s css, the ring declaration with its value`, () => {
    const out = cssText(JSON.parse(readFileSync(join(shadcnOut, f), 'utf8')).css ?? {});
    assert.match(out, /^ {4}--tw-ring-color: var\(--ring\) !important;$/m);
    assert.match(out, /^ {4}@apply outline-ring;$/m);
    assert.doesNotMatch(out, /^\s*--[\w-]+;$/m, 'a custom property written with no value');
  });
}
