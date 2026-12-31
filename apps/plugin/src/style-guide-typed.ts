/**
 * WHETHER SOMEBODY TYPED ON A SECTION'S ROWS (#6896, owner decision 2026-12-29, A). A run draws every row again, so words typed on
 * one would go with it. Each block records what every row in it said when it was drawn (`SAID_KEY`). A section where one says
 * something else is kept whole in Earlier docs, and a new one is drawn.
 *
 * WORDS ALONE. The section's own print also reads colors, sizes and a part's restyling, any of which can move with nobody typing,
 * and each time would leave a copy in Earlier docs. What a row says moves only when somebody types.
 *
 * BY LAYER, so typing one row's value on another is told. A layer the record doesn't name is a copy of a row, or a row of a
 * duplicated page: it is nobody's words while it says exactly what some row said.
 *
 * The section's heading is left out: it moves to the new section with its words.
 */
import { readRecord, writeRecord } from './file-record';
import type { SgNode } from './style-guide';

/** On a block: `{ <layer id>: <hash of what it said> }`, for each row and each shape on its stage. */
const SAID_KEY = 'prism3-style-guide-said';
const kids = (n: SgNode): SgNode[] => (n.children ?? []) as SgNode[];
/** What a layer's texts say, found by Figma's own search: asking each of a row's twenty layers for its type costs a call each. */
const says = (n: SgNode): string[] => (n.type === 'TEXT' ? [n] : ((n as { findAllWithCriteria?(c: { types: ['TEXT'] }): readonly SgNode[] }).findAllWithCriteria?.({ types: ['TEXT'] }) ?? n.findAll?.((t) => t.type === 'TEXT') ?? []) as SgNode[]).map((t) => String(t.characters));
const whole = (words: readonly string[]): string => JSON.stringify(words);
/** The rows of a block, and the shapes on its stage. */
const rowsIn = (block: SgNode, part: (n: SgNode) => string): SgNode[] => {
  const heading = kids(block).find((k) => part(k) === 'header');
  return kids(block).filter((k) => k !== heading).flatMap((k) => (part(k) === 'stage' ? kids(k) : [k]));
};

export type Said = Readonly<Record<string, string>>;
export const saidIn = (block: SgNode, part: (n: SgNode) => string, hash: (s: string) => string): Said =>
  Object.fromEntries(rowsIn(block, part).map((n) => [String(n.id), hash(whole(says(n)))]));
export const recordSaid = (block: SgNode, said: Said): void => writeRecord(block, SAID_KEY, JSON.stringify(said));
/** What a block's rows said when it was drawn; null on one an earlier build drew, or whose record doesn't read. */
export const readSaid = (block: SgNode): Said | null => {
  try { const v = JSON.parse(readRecord(block, SAID_KEY)) as unknown; return v && typeof v === 'object' ? v as Said : null; } catch { return null; }
};
/** Whether a row of `block` says something it didn't when `was` was read. */
export const typedOn = (block: SgNode, was: Said, part: (n: SgNode) => string, hash: (s: string) => string): boolean => {
  const all = new Set(Object.values(was));
  return rowsIn(block, part).some((n) => {
    const now = says(n), id = String(n.id);
    return id in was ? was[id] !== hash(whole(now)) : now.some(Boolean) && !all.has(hash(whole(now)));
  });
};
