/**
 * Prism3 engine — A TOKEN'S CSS CUSTOM PROPERTY, spelled as the stylesheet spells it (#6102). Pure, no imports, so the
 * tree, Figma's code syntax, the token check and the stored-brand repair all read one rule.
 *
 * Stock Style Dictionary's `name/kebab` joins the path's segments with hyphens, writes a doubled hyphen once and drops a
 * last one. A brand may name its namespace or a color `my--ds` or `a-`.
 */

/** The property's name without its `--`, from the token's path. */
export const cssNameOf = (path: readonly string[]): string => path.join('-').replace(/-+/g, '-').replace(/-$/, '');
