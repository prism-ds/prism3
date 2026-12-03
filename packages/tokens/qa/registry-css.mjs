/**
 * A shadcn registry item's `css` object as CSS text, written the way `shadcn add` merges it into `globals.css` (#4785).
 * Read by `render-qa.mjs`; kept in its own module so `registry-css.test.mjs` can pin it without a browser.
 *
 * Each key's value takes one of three shapes:
 *   a string            → a declaration, `key: value;`       e.g. `"--tw-ring-color": "var(--ring) !important"`
 *   an empty object     → a bodiless rule, `key;`            e.g. `"@apply outline-ring": {}`
 *   a non-empty object  → a block, `key { … }`, nested        e.g. `"@layer base": { "*": { … } }`
 * Anything else throws, naming the key, so a shape the registry item starts to carry fails the run instead of being
 * written as something else. Before #4785 a string became `key;`, dropping the value, and Tailwind refused the file.
 */
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export const cssText = (o, ind = '') => Object.entries(o).map(([k, v]) => {
  if (typeof v === 'string') return `${ind}${k}: ${v};\n`;
  if (isObj(v)) return Object.keys(v).length ? `${ind}${k} {\n${cssText(v, `${ind}  `)}${ind}}\n` : `${ind}${k};\n`;
  throw new Error(`registry-css: unwritable value for ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
}).join('');
