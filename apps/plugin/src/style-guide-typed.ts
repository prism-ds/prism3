/**
 * WHETHER SOMEBODY TYPED ON A SECTION'S ROWS (#6896, owner decision 2026-12-29, A). A run draws every row again, so words typed on
 * one would go with it. Each block records what every row in it said when it was drawn (`SAID_KEY`). A section where one says
 * something else is kept whole in Earlier docs, and a new one is drawn.
 *
 * WORDS ALONE. The section's own print also reads colors, sizes and a part's restyling, any of which can move with nobody typing,
 * and each time would leave a copy in Earlier docs. What a row says moves only when somebody types.
 *
 * BY LAYER, so typing one row's value on another is told. A layer the record doesn't name is a copy of a row, or a row of a
 * duplicated page: it is nobody's words while it says exactly what some row said. One that says nothing is a shape or an image
 * somebody put there, and is theirs (#7050, #6494).
 *
 * A heading is left out: it moves to the new section with its words, and a copy of one is asked by what Prism3 wrote on it.
 */
import { readRecord, writeRecord } from './file-record';
import type { SgNode } from './style-guide';

/** On a block: `{ <layer id>: <hash of what it said> }`, for each row and each shape on its stage. */
const SAID_KEY = 'prism3-style-guide-said';
const kids = (n: SgNode): SgNode[] => (n.children ?? []) as SgNode[];
/** What a layer's texts say, found by Figma's own search: asking each of a row's twenty layers for its type costs a call each. */
const says = (n: SgNode): string[] => (n.type === 'TEXT' ? [n] : ((n as { findAllWithCriteria?(c: { types: ['TEXT'] }): readonly SgNode[] }).findAllWithCriteria?.({ types: ['TEXT'] }) ?? n.findAll?.((t) => t.type === 'TEXT') ?? []) as SgNode[]).map((t) => String(t.characters));
const whole = (words: readonly string[]): string => JSON.stringify(words);
/** The rows of a block, and the shapes on its stage, `shape` true. */
const rowsIn = (block: SgNode, part: (n: SgNode) => string): { n: SgNode; shape: boolean }[] =>
  kids(block).filter((k) => part(k) !== 'header').flatMap((k): { n: SgNode; shape: boolean }[] => (part(k) === 'stage' ? kids(k).map((n) => ({ n, shape: true })) : [{ n: k, shape: false }]));
/** How many layers a shape on the stage holds: it is a frame, so somebody can put one in it. What is in an instance is its
 *  component's, which an update can give another layer, and nobody can put one there. */
const held = (n: SgNode): number => kids(n).reduce((sum, k) => sum + 1 + (k.type === 'INSTANCE' ? 0 : held(k)), 0);
/** A shape's count is kept beside what it said, by its layer's id. One recorded before the counts were (#7050) has none. */
const countOf = (id: string): string => `${id} holds`;

export type Said = Readonly<Record<string, string>>;
export const saidIn = (block: SgNode, part: (n: SgNode) => string, hash: (s: string) => string): Said =>
  Object.fromEntries(rowsIn(block, part).flatMap(({ n, shape }) => { const id = String(n.id), k = shape ? held(n) : 0; return [[id, hash(whole(says(n)))], ...(k ? [[countOf(id), String(k)]] : [])]; }));
export const recordSaid = (block: SgNode, said: Said): void => writeRecord(block, SAID_KEY, JSON.stringify(said));
/** What a block's rows said when it was drawn; null on one an earlier build drew, or whose record doesn't read. */
export const readSaid = (block: SgNode): Said | null => {
  try { const v = JSON.parse(readRecord(block, SAID_KEY)) as unknown; return v && typeof v === 'object' ? v as Said : null; } catch { return null; }
};
/** Whether a row of `block` says something it didn't when `was` was read, or somebody put a layer among the rows or in a shape. */
export const typedOn = (block: SgNode, was: Said, part: (n: SgNode) => string, hash: (s: string) => string): boolean => {
  const all = new Set(Object.values(was));
  return rowsIn(block, part).some(({ n, shape }) => {
    const now = says(n), id = String(n.id);
    if (id in was) return was[id] !== hash(whole(now)) || (shape && countOf(id) in was && held(n) > Number(was[countOf(id)]));
    return !now.some(Boolean) || !all.has(hash(whole(now)));
  });
};
