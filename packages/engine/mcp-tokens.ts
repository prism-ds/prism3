/**
 * Prism3 engine — the MCP's token lookup (#6007): `get_tokens`, one token's entry or a group's list, so an agent asks for
 * the fact it needs instead of the whole tree and its metadata (about 1,000,000 characters for a four-mode brand).
 *
 * PURE — no `node:*`, no I/O. Every sentence is the brand's own metadata (`buildAiMetadata`, the `.ai.json` the CLI and
 * `export_theme` write) and every value its own token tree. Nothing here restates either.
 *
 *   a token   (`color.text.secondary`, `--acme-color-text-secondary`)  → its CSS name, value and whole entry
 *   a group   (`radius`, `color.text`)  → each token in it, with its value and one line of when to use it
 *   a big group (`color`)  → its groups, with how many tokens each holds
 *   anything else  → an error naming the real token or tokens it may stand for (`scoreConsumption`'s own answer)
 */
import type { Theme } from './theme';
import { buildAiMetadata } from './ai-metadata';
import { cssNames, cssPaths, cssRefName, normalizeRef, scoreConsumption, tokenPaths } from './eval';
import { colorValues, valueOf } from './mcp-components';
import { at, deref } from './tree';

/** The most tokens a group's list holds. A bigger group lists its own groups instead. */
export const TOKEN_GROUP_MAX = 40;

type Entry = Record<string, unknown>;
export type TokenAnswer = Record<string, unknown> & { name: string };

/** The first sentence of the text that says when to use a token. */
const useOf = (e: Entry | undefined): string => {
  const s = String(e?.when_to_use ?? e?.consume ?? e?.meaning ?? '');
  // `e.g.` and `i.e.` end no sentence.
  return /^.*?(?<!\b(?:e\.g|i\.e))[.](?=\s|$)/.exec(s)?.[0] ?? s;
};

/** A lookup over one brand. Built once per call: the metadata of the whole brand is the slow part. */
export const tokenLookup = (theme: Theme, tree: unknown): ((name: string) => TokenAnswer) => {
  const root = theme.root, paths = tokenPaths(tree, root), css = cssNames(cssPaths(tree, root), root), inCss = new Set(css.values());
  const ai = buildAiMetadata(theme, tree) as unknown as Record<string, Record<string, Entry>>;
  const entryOf = (p: string): Entry | undefined => (p.startsWith('color.') ? ai.color?.[p.slice(6)] : undefined) ?? ai.typography?.[p] ?? ai.layout?.[p] ?? ai.motion?.[p] ?? ai.primitives?.[p];
  const colors = colorValues(theme, tree);
  /** A value with its references followed: a type style gives the font, size and weight themselves. */
  const value = (p: string): unknown => {
    const v = valueOf(p, tree, root, colors);
    if (!v || typeof v !== 'object' || Array.isArray(v) || p.startsWith('color.')) return v;
    return Object.fromEntries(Object.entries(v).map(([k, x]) => {
      const ref = typeof x === 'string' ? /^\{(.+)\}$/.exec(x) : null;
      const node = ref ? at(tree as never, ref[1]!) : undefined;
      return [k, node ? deref(tree as never, node)?.$value ?? x : x];
    }));
  };
  const cssOf = (p: string): string | undefined => (inCss.has(p) ? `--${root}-${p.replace(/\./g, '-')}` : undefined);

  return (name) => {
    const cssName = cssRefName(name);
    const ref = cssName === undefined ? normalizeRef(name, root) : css.get(cssName) ?? cssName.replace(new RegExp(`^${root}-`), '');
    if (paths.has(ref)) {
      // The palette step behind each mode is what `value` already gives as a color, and a raw step's users can run to dozens.
      const { mode_overrides: _modes, aliased_by: _by, ...entry }: Entry = entryOf(ref) ?? {};
      // The sidecar's "MUST clear 4.5:1 …" is its own normative channel (docs/voice-standard.md); an answer says what the
      // requirement is under the key that names it, without the keyword.
      if (Array.isArray(entry.contrast_with)) entry.contrast_with = (entry.contrast_with as Entry[]).map((c) => (typeof c.requirement === 'string' ? { ...c, requirement: c.requirement.replace(/^MUST /, '') } : c));
      return { name: ref, ...(cssOf(ref) ? { css: cssOf(ref) } : {}), value: value(ref), ...entry };
    }
    // A group, in either spelling: `color.text`, or the CSS name's `color-text`.
    const under = [...paths].filter((p) => (cssName === undefined ? p.startsWith(`${ref}.`) : p.replace(/\./g, '-').startsWith(`${ref}-`)));
    if (under.length) {
      const group = cssName === undefined ? ref : under[0]!.split('.').reduce((g, s) => (g.replace(/\./g, '-') === ref ? g : g ? `${g}.${s}` : s), '');
      if (under.length > TOKEN_GROUP_MAX) {
        const groups: Record<string, number> = {};
        for (const p of under) { const g = p.split('.').slice(0, group.split('.').length + 1).join('.'); groups[g] = (groups[g] ?? 0) + 1; }
        return { name: group, total: under.length, groups };
      }
      // One line for the whole group: a CSS name's prefix is the brand's root, which isn't always its id.
      const css = under.every((p) => inCss.has(p)) ? { css: `--${root}-${group.replace(/\./g, '-')}-*` } : {};
      const uses = under.map((p) => useOf(entryOf(p))), shared = under.length > 1 && new Set(uses).size === 1;
      return { name: group, total: under.length, ...css, ...(shared ? { use: uses[0] } : {}), tokens: under.map((p, i) => ({ name: p, value: value(p), ...(shared ? {} : { use: uses[i] }) })) };
    }
    const { suggestions, alternatives } = scoreConsumption([name], tree, root) as ReturnType<typeof scoreConsumption> & { alternatives?: Record<string, string[]> };
    // A real group with a wrong last part (`color.text.link.default`): what the group does hold, so none is picked by spelling.
    const parent = ref.slice(0, ref.lastIndexOf('.')), siblings = parent.includes('.') ? [...paths].filter((p) => p.startsWith(`${parent}.`)) : [];
    const near = siblings.length && siblings.length <= TOKEN_GROUP_MAX ? siblings : [...Object.values(suggestions), ...Object.values(alternatives ?? {}).flat()];
    return { name, error: `no token or group is named ${name}`, ...(near.length ? { nearest: near } : { groups: [...new Set([...paths].map((p) => p.split('.')[0]!))] }) };
  };
};
