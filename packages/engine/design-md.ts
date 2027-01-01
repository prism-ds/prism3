/**
 * Prism3 engine — `design.md` parser (pure, dependency-free).
 *
 * `design.md` is the authoring front door (docs/07 §6): a brand brief whose YAML
 * frontmatter compiles 1:1 to a `BrandInput` (the engine's validated IR), and
 * whose trailing prose is latitude an agent reads to make the judgment calls the
 * frontmatter can't encode. This module owns the frontmatter half.
 *
 * WHY a hand-rolled parser. The engine is dependency-free by design (no npm
 * install — the colour math is self-contained), and Node ships no YAML parser.
 * So, in the same spirit as owning `color.ts`, the CLI owns a minimal YAML-SUBSET
 * parser scoped to the `BrandInput` shape rather than pulling `js-yaml`. It is
 * pure (no `node:*`, no I/O): the file read lives in the I/O shell (cli.ts /
 * emit-dtcg.ts), keeping this on the portable core side of the fence (docs/07 §3).
 *
 * The supported subset (everything `BrandInput` uses, nothing it doesn't):
 *  - block mappings (indentation-nested `key: value`)
 *  - block sequences (`- item`, including sequences of mappings)
 *  - flow mappings  `{ l: 0.5, c: 0.18, h: 285 }`   (compact leaves)
 *  - flow sequences `[0, 480, 768, 1024]`
 *  - scalars: numbers, booleans, null, quoted + bare strings
 *  - `#` line comments (whole-line and quote/bracket-aware trailing)
 * Anchors, multi-doc, block scalars (`|`/`>`), merge keys — deliberately absent.
 *
 * `parseDesignMd(text)` returns the parsed frontmatter as a `BrandInput` plus the
 * raw prose. It does NOT validate against the schema — that is the caller's job
 * (cli.ts runs the shared `validateBrandInput`), keeping parse and validate as
 * separable steps.
 */
import { BrandInput } from './theme';
import { copyBaseSurfaces, withOwnSurfaces } from './custom-surfaces';
import { currentRadioDot } from './scale';
import { motionRepairLooks, motionRepairWords, repairSavedExits, repairStartScales, repairTypedDistances } from './motion-patterns';
import { currentRtlComponents } from './rtl-components';

export type DesignMd = { input: BrandInput; prose: string; /** What was changed to read the brief, one line each; absent when nothing was. */ notes?: string[]; /** One of those changes how something looks or moves. */ look?: true };

// --- scalar typing: bare YAML scalar string → typed JS value ------------------
// A double-quoted scalar takes the YAML escapes the serializer writes: `\\` and `\"` (#3876), `\n` and `\r` (#3984),
// and for any other control character `\t` or `\uXXXX` (#4213). Without decoding them, each export → import added a
// backslash before every quote in a brand name, and a line break in one ended the frontmatter line. Any other
// backslash is kept as written. A single-quoted scalar has no escapes here.
const ESCAPES: Record<string, string> = { '"': '"', '\\': '\\', n: '\n', r: '\r', t: '\t' };
const unquote = (s: string): string => {
  const t = s.trim();
  if (t.length >= 2 && t[0] === '"' && t[t.length - 1] === '"') {
    return t.slice(1, -1).replace(/\\(["\\nrt]|u[0-9a-fA-F]{4})/g, (_, e: string) => e[0] === 'u' ? String.fromCharCode(parseInt(e.slice(1), 16)) : ESCAPES[e]!);
  }
  if (t.length >= 2 && t[0] === "'" && t[t.length - 1] === "'") return t.slice(1, -1);
  return t;
};
const isQuoted = (s: string): boolean => {
  const t = s.trim();
  return t.length >= 2 && ((t[0] === '"' && t[t.length - 1] === '"') || (t[0] === "'" && t[t.length - 1] === "'"));
};
const typeScalar = (raw: string): unknown => {
  const t = raw.trim();
  if (isQuoted(t)) return unquote(t);                       // quoted → always a string ("3:1")
  if (t === '' || t === 'null' || t === '~') return null;
  if (t === 'true') return true;
  if (t === 'false') return false;
  // A JSON number (int/float/exponent/sign). Bare strings like `snappy`, `compact`,
  // `primary` fall through to string — this is the only place we widen to string.
  if (/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(t)) return Number(t);
  return t;
};

/** #5321: a front-matter refusal that names a line carries the line as data, so a reader (the Studio's import, which
 *  points at the file's own line) takes it from here and never parses it out of the words. `frontmatterLine` counts
 *  from the file's first line (#5358; the opening `---` is line 1), as the message does; `unlocated` is the same message with its line
 *  left out, for a reader that shows the line its own way. */
export class DesignMdError extends Error {
  readonly frontmatterLine: number | undefined;
  readonly unlocated: string;
  constructor(message: string, frontmatterLine: number | undefined, unlocated: string) {
    super(message);
    this.name = 'DesignMdError';
    this.frontmatterLine = frontmatterLine;
    this.unlocated = unlocated;
  }
}

// #4119: a mapping key that names an object's prototype machinery. Stored with `o[key] = …`, `__proto__` runs the
// prototype setter instead of making a key, so its values vanish from the schema check and from what the designer
// wrote, with no error. Refused loudly, the same way L-08 refuses a duplicate key. Wording is DRAFT.
const PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const refuseProtoKey = (key: string, src?: number): void => {
  if (PROTO_KEYS.has(key)) {
    const why = 'is not allowed: it names a JavaScript object\'s prototype, so its values would be dropped without a word. Rename or remove it.';
    throw new DesignMdError(`design.md: key '${key}'${src ? ` at line ${src}` : ''} ${why}`, src, `design.md: key '${key}' ${why}`);
  }
};

const refuse = (why: string, src?: number): never => {
  throw new DesignMdError(`design.md: ${src ? `line ${src}: ` : ''}${why}`, src, `design.md: ${why}`);
};
/** L-08: a repeated key silently overwrote the earlier one, in a block and inside `{ }` (#6101) alike. */
const refuseRepeat = (key: string, src?: number): never => {
  const why = '— a repeated key silently overwrites the earlier one; remove one.';
  throw new DesignMdError(`design.md: duplicate key '${key}' at line ${src ?? '?'} ${why}`, src, `design.md: duplicate key '${key}' ${why}`);
};

// --- where a quote is a quote (#6101) -----------------------------------------
/** Walks one line, calling `visit` for each character outside a quoted value, with how many `{` or `[` it is inside.
 *  Returning true stops the walk there. As in YAML, a `'` or `"` opens a quoted value only where a key or value STARTS,
 *  so the apostrophe in `Tom's Serif` is a letter. It used to open one, and everything to the end of the line joined the
 *  value: the next key, the closing brace or the comment. A `{` or `[` opens a collection only there too. */
const walkLine = (s: string, visit: (c: string, i: number, depth: number) => boolean): number => {
  let depth = 0, start = true, keyed = false;
  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    if (start && (c === '"' || c === "'")) { i = quoteEnd(s, i); start = false; continue; }
    if (visit(c, i, depth)) return i;
    if (/\s/.test(c)) continue;
    if ((c === '{' || c === '[') && (start || depth > 0)) { depth++; start = true; }
    else if ((c === '}' || c === ']') && depth > 0) { depth--; start = false; }
    else if (depth > 0) start = c === ',' || c === ':';
    else if (c === ':' && !keyed) keyed = start = true;                      // the line's own `key:`
    else start = start && c === '-' && /^\s/.test(s.slice(i + 1));           // a `- ` list marker, then its value
  }
  return -1;
};
/** The index of the quote that closes the one at `i`, or the string's length when none does. `\"` stays inside. */
const quoteEnd = (s: string, i: number): number => {
  const q = s.charAt(i);
  for (let j = i + 1; j < s.length; j++) {
    if (q === '"' && s.charAt(j) === '\\') j++;
    else if (s.charAt(j) === q) return j;
  }
  return s.length;
};

// --- flow parser: `{ ... }` / `[ ... ]` one-liner leaves ----------------------
// A small recursive-descent parser for inline flow collections with unquoted keys
// and unquoted scalar values (the natural, compact YAML leaf form). What it can't read to the end it refuses by line
// (#6101): a `}` too early used to end the brand there, and the settings after it took their defaults with nothing said.
// DRAFT wording.
const parseFlow = (src: string, line?: number): unknown => {
  let i = 0;
  const ws = () => { while (i < src.length && /\s/.test(src.charAt(i))) i++; };
  const scalar = (isKey: boolean): string => {            // a key or a value, until a structural char
    ws();
    const start = i;
    if (src[i] === '"' || src[i] === "'") {
      i = quoteEnd(src, i) + 1;
      if (i > src.length) refuse(`the quote that opens ${src.slice(start, start + 24)} is never closed. Close it, or remove it.`, line);
      return src.slice(start, i);
    }
    for (let depth = 0; i < src.length; i++) {
      const c = src.charAt(i);
      if (c === '{' || c === '[') depth++;
      else if (c === '}' || c === ']') { if (depth === 0) break; depth--; }
      else if (depth === 0 && (c === ',' || (c === ':' && (isKey || /^\s/.test(src.slice(i + 1)))))) break;
    }
    return src.slice(start, i);
  };
  /** The items of a collection, from its opening bracket to the one that closes it. */
  const items = (item: () => void): void => {
    const open = src.charAt(i), close = open === '{' ? '}' : ']';
    i++;
    // Asked before each item too: a value spread over lines ends its first one after the `{` or a comma, and the end of
    // the line read as a key with no name.
    const stillOpen = (): void => { if (i >= src.length) refuse(`the ${open} is never closed. Add the missing ${close}, and keep the whole value on one line.`, line); };
    for (ws(); src[i] !== close; ws()) {
      stillOpen();
      if (src[i] === ',') refuse(`"${src.slice(i)}" starts with a comma that has nothing before it. Remove the extra comma.`, line);
      item();
      ws();
      stillOpen();
      if (src[i] === ',') i++;
      else if (src[i] !== close) refuse(`"${src.slice(i)}" is where a comma or ${close} belongs. Check the commas and brackets before it.`, line);
    }
    i++;
  };
  const value = (): unknown => {
    ws();
    if (src[i] === '{') return map();
    if (src[i] === '[') return seq();
    return typeScalar(scalar(false));
  };
  const map = (): Record<string, unknown> => {
    const o: Record<string, unknown> = {};
    const seen = new Set<string>();
    items(() => {
      const key = unquote(scalar(true));                 // unquote trims the raw text; a quoted key keeps its own spaces (#3984)
      ws();
      if (src[i] !== ':') refuse(`'${key}' has no value. Write it as ${key || 'name'}: value.`, line);
      refuseProtoKey(key, line);
      if (seen.has(key)) refuseRepeat(key, line);
      seen.add(key);
      i++;                                                 // skip ':'
      o[key] = value();
    });
    return o;
  };
  const seq = (): unknown[] => {
    const a: unknown[] = [];
    items(() => a.push(value()));
    return a;
  };
  const v = value();
  ws();
  if (i < src.length) refuse(`"${src.slice(i)}" comes after the value has closed, so it would be dropped. Check for a } or ] too early.`, line);
  return v;
};

const parseScalarOrFlow = (s: string, line?: number): unknown => {
  const t = s.trim();
  return t[0] === '{' || t[0] === '[' ? parseFlow(t, line) : typeScalar(t);
};

// --- comment stripping: drop `#` comments outside quotes and flow brackets -----
const stripComment = (line: string): string => {
  // A `#` starts a comment only at line start or after whitespace (YAML rule),
  // and only outside quotes / flow collections.
  const at = walkLine(line, (c, i, depth) => c === '#' && depth === 0 && (i === 0 || /\s/.test(line.charAt(i - 1))));
  return at < 0 ? line : line.slice(0, at);
};

// --- block parser: indentation-driven recursive descent -----------------------
type Line = { indent: number; content: string; src?: number };  // src = 1-based source line (for errors)
/** The top-level `key:` colon (outside quotes/flow), or -1. */
const colonSplit = (s: string): number => walkLine(s, (c, _i, depth) => c === ':' && depth === 0);

const parseBlock = (lines: Line[]): Record<string, unknown> => {
  let pos = 0;
  // Called only with a line at `pos` (each caller checks `next` first).
  const block = (indent: number): unknown => {
    const cur = lines[pos];
    if (!cur) throw new Error(`design.md: a nested block was expected at line ${pos + 1} and the frontmatter ended`);
    return cur.content.startsWith('- ') || cur.content === '-' ? seq(indent) : map(indent);
  };

  const map = (indent: number): Record<string, unknown> => {
    const o: Record<string, unknown> = {};
    const seen = new Set<string>();
    for (let cur = lines[pos]; cur && cur.indent === indent && !cur.content.startsWith('- '); cur = lines[pos]) {
      const line = cur.content;
      const ci = colonSplit(line);
      if (ci < 0) break;                                   // not a mapping line at this level
      const key = unquote(line.slice(0, ci));           // unquote trims the raw text; a quoted key keeps its own spaces (#3984)
      const rest = line.slice(ci + 1).trim();
      // L-08: a duplicate key at the same level silently last-wins in plain object
      // assignment — a designer who pastes two `primary:` blocks would lose one without
      // warning. Fail loud instead (mirrors the misindent guard below).
      refuseProtoKey(key, cur.src);
      if (seen.has(key)) refuseRepeat(key, cur.src);
      seen.add(key);
      pos++;
      if (rest !== '') { o[key] = parseScalarOrFlow(rest, cur.src); continue; }
      // Empty value → nested block on the following deeper lines. A block sequence
      // may sit at the key's own indent (common YAML) or deeper; a nested mapping
      // must be strictly deeper.
      const next = lines[pos];
      const nextIsSeq = next && (next.content.startsWith('- ') || next.content === '-');
      if (next && (next.indent > indent || (nextIsSeq && next.indent === indent))) o[key] = block(next.indent);
      else o[key] = null;
    }
    return o;
  };

  const seq = (indent: number): unknown[] => {
    const a: unknown[] = [];
    for (let cur = lines[pos]; cur && cur.indent === indent && (cur.content.startsWith('- ') || cur.content === '-'); cur = lines[pos]) {
      const after = cur.content === '-' ? '' : cur.content.slice(2);
      if (after !== '' && colonSplit(after) >= 0) {
        // Sequence of mappings: the item's first key is inline after `- `; its
        // remaining keys are deeper lines. Re-home the current line as the first
        // line of a mapping at a virtual indent, then let map() consume the rest.
        const virtual = indent + 2;
        lines[pos] = { indent: virtual, content: after, src: cur.src };
        a.push(map(virtual));
      } else if (after === '') {
        // `-` on its own line → the item is the nested block beneath it.
        pos++;
        const next = lines[pos];
        if (next && next.indent > indent) a.push(block(next.indent));
        else a.push(null);
      } else {
        a.push(parseScalarOrFlow(after, cur.src));
        pos++;
      }
    }
    return a;
  };

  const result = map(lines[0]?.indent ?? 0);
  // CR-05: every line must be consumed. A misindented line (or a stray no-colon/prose line)
  // ends the map/seq loop early — leaving it AND everything after it unparsed. Silently
  // dropping a designer's lever is the worst failure here, so fail LOUD at the first orphan.
  const bad = lines[pos];
  if (bad) {
    // #5321: the line, what is wrong with it and what to do, in one sentence.
    const what = `"${bad.content}" is indented ${bad.indent} ${bad.indent === 1 ? 'space' : 'spaces'}, which fits no block above it; align it with its siblings.`;
    throw new DesignMdError(`design.md: line ${bad.src ?? '?'}: ${what}`, bad.src, `design.md: ${what}`);
  }
  return result;
};

/** Parse YAML-frontmatter source (no fences) into a plain object. A refusal counts lines from the source's first line
 *  plus `lineOffset`: `parseDesignMd` and `parseStandardDesignMd` pass 1, the opening fence, so the number is the line
 *  a reader opens in the file (#5358). */
export const parseYamlSubset = (src: string, lineOffset = 0): Record<string, unknown> => {
  const lines: Line[] = [];
  const rawLines = src.split('\n');
  for (const [i, raw] of rawLines.entries()) {
    const stripped = stripComment(raw);
    if (stripped.trim() === '') continue;                  // blank / comment-only
    const indent = stripped.length - stripped.trimStart().length;
    lines.push({ indent, content: stripped.slice(indent).trimEnd(), src: i + 1 + lineOffset });
  }
  return lines.length ? parseBlock(lines) : {};
};

/**
 * Parse a `design.md` file: split the `---`-fenced YAML frontmatter from the
 * trailing prose, compile the frontmatter to a `BrandInput`. Throws with a clear
 * message if the frontmatter fence is missing (an unfenced file is a mistake, not
 * an empty brand). The returned `input` is NOT yet schema-validated.
 *
 * #1946 5b C: a custom mode with no `surfaces.<name>` is from a file written before #1946 (the export always writes
 * the key), so it is given a copy of its base's surfaces, as a saved v2 brand is (`copyBaseSurfaces`). A key that is
 * present is taken as it is.
 */
export const parseDesignMd = (text: string): DesignMd => {
  const nl = text.indexOf('\n');
  const firstLine = (nl < 0 ? text : text.slice(0, nl)).trim();
  if (firstLine !== '---') {
    throw new Error("design.md must open with a '---' YAML frontmatter fence on the first line");
  }
  // L-08: the closing fence must be a line that is EXACTLY `---` (trailing space aside), not any
  // line that merely STARTS with `---`. The old `indexOf('\n---')` prefix match let a
  // frontmatter line like `--- levers ---` (or `----`) close the block early, silently
  // truncating everything after it. Scan for the first exact `---` line instead. Only trailing space is
  // trimmed (a `\r` included): an indented `---` stays in the block, where the YAML reader refuses it by its line (#5782).
  const restLines = text.slice(nl + 1).split('\n');
  const closeIdx = restLines.findIndex((l) => l.trimEnd() === '---');
  if (closeIdx < 0) throw new Error("design.md frontmatter is not closed with a '---' line");
  const fm = restLines.slice(0, closeIdx).join('\n');
  const prose = restLines.slice(closeIdx + 1).join('\n').trim();
  const input = copyBaseSurfaces(parseYamlSubset(fm, 1) as unknown as BrandInput);
  const dot = currentRadioDot(input.radioDot);   // #6677: a design.md written while 80 was a choice still opens
  // #1756 (Q-6866-3), #7066 and #6777: so does one with an exit on `draw` or `expand`, a typed motion distance, or a
  // start size outside the list. Unlike the radio dot, what moved is said (`notes`): an import, the CLI and the agent
  // tool each show it.
  const repairs = [...repairSavedExits(input.motionPersonality), ...repairTypedDistances(input.motionPersonality), ...repairStartScales(input.motionPersonality)];
  const notes = repairs.map(motionRepairWords);
  return { input: dot === null ? input : { ...input, radioDot: dot }, prose, ...(notes.length ? { notes } : {}), ...(repairs.some(motionRepairLooks) ? { look: true as const } : {}) };
};

// --- serialize: BrandInput → design.md (the inverse of parseDesignMd) ----------
// Emits each DEFINED top-level key as a one-line flow value, so the existing flow
// parser reads it straight back — `parseDesignMd(toDesignMd(x)).input` deep-equals
// `x` (gated in test.ts). Only own defined keys are emitted: an omitted optional
// (e.g. no `root`) stays omitted, preserving the exact round-trip. Prose, if given,
// follows the closing fence. Pairs with `parseDesignMd` for the E2E export leg.
const bareOk = (s: string): boolean =>
  s.length > 0 && s.trim() === s && !/[,{}[\]:#"'\u0000-\u001f\u007f]/.test(s) &&
  !/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s) && !['true', 'false', 'null', '~'].includes(s);
// Double-quoted with the escapes `unquote` decodes, backslash first (#3876), so a typed `\n` stays text. A line break
// is written as `\n` and a carriage return as `\r`, so the value stays on its one frontmatter line (#3984); any other
// control character is escaped too, as `\t` or `\uXXXX` (#4213).
const CTRL: Record<string, string> = { '\n': '\\n', '\r': '\\r', '\t': '\\t' };
const dq = (s: string): string =>
  `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\u0000-\u001f\u007f]/g, (c) => CTRL[c] ?? `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)}"`;
const serScalar = (v: unknown): string => {
  if (v === null) return 'null';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  const s = String(v);
  return bareOk(s) ? s : dq(s);
};
const serValue = (v: unknown): string => {
  if (Array.isArray(v)) return `[${v.map(serValue).join(', ')}]`;
  if (v && typeof v === 'object') {
    const body = Object.entries(v as Record<string, unknown>)
      .filter(([, x]) => x !== undefined)
      .map(([k, x]) => `${bareOk(k) ? k : dq(k)}: ${serValue(x)}`)
      .join(', ');
    return `{ ${body} }`;
  }
  return serScalar(v);
};

/** Serialize a `BrandInput` to `design.md` text (frontmatter + optional prose). #1946 5b C: every custom mode is
 *  written with its own `surfaces.<name>` (`{}` where it has none), so `parseDesignMd` can tell this file from one
 *  written before #1946, which has no such key. */
export const toDesignMd = (input: BrandInput, prose = ''): string => {
  // #6653: a renamed component in `rtlComponents` is written under its id today.
  const now = Array.isArray(input.rtlComponents) ? { ...input, rtlComponents: currentRtlComponents(input.rtlComponents) } : input;
  const fm = Object.entries(withOwnSurfaces(now) as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}: ${serValue(v)}`);
  const body = prose.trim();
  return `---\n${fm.join('\n')}\n---\n${body ? `\n${body}\n` : ''}`;
};
