/**
 * `minifyCss()`: the one place the shipped stylesheets are minified (#4869). Both `styles.css` and the generated chrome
 * stylesheet reach the bundle as a JS string (the `.css` text loader and `p3:chrome-css`), so the bundles' own
 * minifiers never touch them: about 46 KB of whitespace and comments rode in every UI.
 *
 * WHITESPACE ONLY, ON PURPOSE. esbuild's `minifyWhitespace` drops comments and the space between tokens; it does not
 * merge, reorder or drop a rule, and does not shorten a value (that is `minifySyntax`, which saves under 1 KB more
 * here). So the minified sheet parses to the same rules, in the same order, as its source. `lint-live-css.mjs` leans on
 * that: its sweep recognizes the installed sheet by `styles.css`'s rule count and first and last rule. Held by
 * `test-shipped-css.mjs`, which parses both texts in Chromium and compares them rule by rule.
 *
 * WHAT CHROMIUM STILL SEES DIFFERENTLY, measured: a value Chromium keeps as written (a custom property, or one holding
 * a `var()`) loses the space after its commas and its trailing space, and a single-quoted string in one is
 * double-quoted. Fifteen rules of the 1,729, the same value either way once parsed; the test names that equivalence.
 *
 * ONE TOP-LEVEL RULE PER LINE. `installStyles` (`src/main.ts`) enforces the class-name law (#770) at boot on the shipped
 * text, and finds a top-level rule as one that starts a line. A sheet on one line has none, and the app throws before
 * it draws. So a newline follows every `}` that closes a top-level rule, and no other: a rule nested in an `@media`
 * still starts mid-line, as it started indented before, and the law reads the same rules it read from the source.
 * About 1.7 KB of the saving. `test-shipped-css.mjs` restates the law's matcher and holds the two readings equal.
 *
 * A WARNING IS A FAILURE. esbuild reports a CSS syntax problem as a warning and minifies on, so a caller fails the build
 * on any warning this returns, by name, rather than ship a sheet the minifier read differently from its author.
 */
import { transformSync } from 'esbuild';

/** Minified CSS with a newline after each `}` that closes a top-level block, outside strings. */
export const topLevelLines = (code) => {
  let out = '', depth = 0, quote = null;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    out += ch;
    if (quote) { if (ch === '\\') out += code[++i] ?? ''; else if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0 && i < code.length - 1) out += '\n';
  }
  return out;
};

/** `{ code, warnings }`: `css` minified, one top-level rule per line, and each esbuild warning as `<where>:<line>: <text>`. */
export const minifyCss = (css, where) => {
  const r = transformSync(css, { loader: 'css', minifyWhitespace: true, logLevel: 'silent' });
  return { code: topLevelLines(r.code.trimEnd()), warnings: r.warnings.map((w) => `${where}:${w.location?.line ?? '?'}: ${w.text}`) };
};

/** As `minifyCss`, but every comment is kept word for word, on its own lines between the minified runs of rules around it. For the
 *  generated chrome stylesheet, whose only comments are its header and the font and icon license notices the
 *  [license] check holds. A slash-star inside a string or `url()` would split wrongly; neither sheet carries one. */
export const minifyCssKeepingComments = (css, where) => {
  const warnings = [];
  const code = css.split(/(\/\*[\s\S]*?\*\/)/).map((part, i) => {
    if (i % 2 === 1) return part;
    if (!part.trim()) return '';
    const m = minifyCss(part, where);
    warnings.push(...m.warnings);
    return m.code;
  }).filter(Boolean).join('\n');
  return { code, warnings };
};
