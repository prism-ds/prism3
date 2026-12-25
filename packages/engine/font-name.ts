/**
 * FONT NAMES: which text can be one, and how one is written in CSS. Pure, no imports: the plugin and studio bundle it.
 *
 * A brand's font names reach every export: as a token value, inside a description (which Style Dictionary writes as a CSS
 * comment) and in the web themes. So two things hold them. `fontNameError` refuses the few characters no font name uses
 * and CSS gives a meaning to, in `brandTheme`, which every route calls. `cssFontName` writes any name as itself, and
 * doesn't rely on the first.
 *
 * REAL NAMES USE MORE THAN LETTERS: "Söhne", "Exo 2", "3270", "D'Nealian", "Jost*", "Hoefler & Frere-Jones", "微软雅黑".
 * All of them build. `mcp-test.ts` holds the list, through the stock CSS build and a real CSS parser.
 */

/** Never in a font name: a control character or a line break, `"`, `\`, `{`, `}`, `;`, `<`, `>`, and the two comment marks.
 *  `schema/theme-schema.json`'s `fontName` pattern refuses the same ones; `test.ts` holds the two equal. */
// eslint-disable-next-line no-control-regex
const NOT_IN_A_FONT_NAME = /[\u0000-\u001f\u007f-\u009f\u2028\u2029"\\{};<>]|\/\*|\*\//;

/** Why `name` can't be a font name, or null when it can. DRAFT wording. */
export const fontNameError = (name: string): string | null => {
  const hit = NOT_IN_A_FONT_NAME.exec(name)?.[0];
  if (hit === undefined) return null;
  const what = /^["\\{};<>]$|^..$/.test(hit) ? hit : 'a control character or a line break';
  return `${JSON.stringify(name)} can't be a font name, because it holds ${what}. Use the name your font menu shows.`;
};

/** `s` as a double-quoted CSS string that reads back as `s`, whatever it holds. */
const cssString = (s: string): string =>
  `"${s.replace(/["\\]/g, '\\$&').replace(/[\u0000-\u001f\u007f]/g, (c) => `\\${c.charCodeAt(0).toString(16)} `)}"`;

/** A font name in a CSS `font-family` list: bare when it is a plain word, else quoted. */
export const cssFontName = (name: string): string => (/^[A-Za-z-]+$/.test(name) ? name : cssString(name));

/**
 * A name as the web token file holds it (`buildWebBase`). Stock Style Dictionary quotes a name with a space and writes any
 * other one bare, so "3270", "Jost*" or "Foo+Bar" came out as something that isn't a font name. It passes a name that is
 * already quoted through as it is, so those are quoted here. A plain word and a plain name with spaces are unchanged.
 */
export const webFontName = (name: string): string =>
  /^-?[\p{L}_][\p{L}\p{N}_-]*$/u.test(name) || (/\s/.test(name) && !/^\s*['"]|['"]\s*$|["\\\u0000-\u001f]/.test(name)) ? name : cssString(name);
