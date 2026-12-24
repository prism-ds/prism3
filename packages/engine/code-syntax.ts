/**
 * Prism3 engine — a Figma variable's WEB CODE SYNTAX (#4667).
 *
 * Figma lets a variable carry the name code knows it by (`Variable.setVariableCodeSyntax('WEB', …)`). Figma's own
 * MCP (`get_variable_defs`, `get_design_context`) hands that name to an agent; a variable without one is handed its
 * Figma path rendered as a CSS variable that no stylesheet defines. So every variable the engine emits carries, when
 * one exists, the custom property the shippable token CSS defines for the same token: `var(--pds3-color-…)`.
 *
 * ── WHERE THE NAME COMES FROM ───────────────────────────────────────────────────────────────────
 *
 * The shippable CSS (`packages/tokens/sd.ship.mjs`, #3408 S1) is stock Style Dictionary over the web projection: the
 * base (`buildWebBase`, whose leaves are `buildBase`'s) plus the CSS-only source (`buildCssOnly`). Stock Style
 * Dictionary names each leaf by its DTCG path, kebab-joined, with no prefix option (Q98 A). A Figma variable's name
 * is that same path with `/` for `.` (`figma-names.ts`). So a variable has a shipped name exactly when its path is a
 * leaf of that projection, and the name is the path joined by `-` (`cssNameOf`, which writes a doubled hyphen once).
 *
 * This is not a naming decision. A variable whose path is not a leaf of the projection (a Figma-only primitive, a
 * moded collection the CSS spells per breakpoint, a spring the CSS splits in two) gets NO code syntax: the name it
 * would need is not shipped, and inventing one is the owner's call (#4667).
 *
 * The join here is the engine's own; Style Dictionary's kebab transform is the other side. `packages/tokens/check-code-syntax.mjs`
 * reads the built CSS and compares, so the two are never derived from one another (docs/34).
 *
 * PURE — no `node:*`, no `figma.*`, no I/O. Bundles into the plugin main thread.
 */
import type { FigmaCollectionFile, FigmaVar } from './emit-figma-color';
import { buildBase, buildCssOnly } from './emit-dtcg-overlay';
import { cssNameOf } from './css-name';

/** The platform Prism3 writes. Figma's other two, `ANDROID` and `iOS`, ship no names yet. */
export const CODE_SYNTAX_PLATFORM = 'WEB' as const;
export type CodeSyntax = { [CODE_SYNTAX_PLATFORM]: string };

type Node = Record<string, unknown>;
const isLeaf = (n: unknown): boolean => !!n && typeof n === 'object' && '$value' in (n as Node);

/** Every leaf path (dotted) of a DTCG tree. */
const leafPaths = (tree: unknown, into: Set<string>, path = ''): Set<string> => {
  if (!tree || typeof tree !== 'object') return into;
  if (isLeaf(tree)) { into.add(path); return into; }
  for (const [k, v] of Object.entries(tree as Node)) if (!k.startsWith('$')) leafPaths(v, into, path ? `${path}.${k}` : k);
  return into;
};

/** Per tree, so the builders that share one tree (`withSharedTree`) project it once. */
const shippedByTree = new WeakMap<object, ReadonlySet<string>>();

/** The DTCG paths the shippable CSS defines a custom property for: the base projection's leaves and the CSS-only
 *  leaves. An overlay only re-values a base leaf, so it adds no path. */
export const shippedPaths = (tree: object): ReadonlySet<string> => {
  let s = shippedByTree.get(tree);
  if (!s) shippedByTree.set(tree, s = leafPaths(buildCssOnly(tree), leafPaths(buildBase(tree), new Set())));
  return s;
};

/** The code syntax for one emitted variable name, or `null` when its token is not shipped. */
export const codeSyntaxFor = (name: string, shipped: ReadonlySet<string>): CodeSyntax | null => {
  const path = name.split('/');
  return shipped.has(path.join('.')) ? { [CODE_SYNTAX_PLATFORM]: `var(--${cssNameOf(path)})` } : null;
};

/** The variable with its code syntax, or as it was when it has none. */
const stamp = (v: FigmaVar, shipped: ReadonlySet<string>): FigmaVar => {
  const codeSyntax = codeSyntaxFor(v.name, shipped);
  return codeSyntax ? { ...v, codeSyntax } : v;
};

/** One collection file with every shipped variable's code syntax. */
export const withCodeSyntax = (tree: object, file: FigmaCollectionFile): FigmaCollectionFile => {
  const shipped = shippedPaths(tree);
  return { ...file, variables: file.variables.map((v) => stamp(v, shipped)) };
};
