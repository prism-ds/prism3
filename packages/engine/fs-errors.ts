/**
 * Prism3 engine — a filesystem error in words, with the next step (#5322, batch #5034; the house style #4200 and #5327
 * set: one line, what went wrong, what to do next, no stack, no errno text).
 *
 * Node's own message for a failed read or write is its errno line (`EEXIST: file already exists, mkdir '<file>'`),
 * which names the system call, not what the reader did wrong. The CLI (`cli.ts`) and the MCP `export_theme` tool
 * (`mcp.ts`) both put that line in front of a person or an agent, so both read it through here.
 *
 * WHICH CODES. The ones these paths really hit, measured with Node on a scratch tree (#5322): reading a design.md that
 * is missing (ENOENT), a directory (EISDIR), under a file (ENOTDIR) or unreadable (EACCES, EPERM); writing an output
 * where `--out` is a file (EEXIST, from `mkdir`), under a file (ENOTDIR), onto a directory (EISDIR), unwritable (EACCES,
 * EPERM), on a read-only volume (EROFS) or a full disk (ENOSPC). Any other error passes through as its message's first
 * line, so no stack and no second line reaches the reader.
 *
 * Every string here is DRAFT (#5322), for the owner. Pure: no imports, no I/O.
 */

/** The part of an error the reader sees when it is none of the codes below: its message's first line. */
export const oneLine = (e: unknown): string => {
  const m = (e as Error)?.message ?? String(e);
  return m.split('\n')[0].trim();
};

const codeOf = (e: unknown): string | undefined => (e as { code?: unknown })?.code as string | undefined;
const pathOf = (e: unknown, fallback: string): string => {
  const p = (e as { path?: unknown })?.path;
  return typeof p === 'string' && p ? p : fallback;
};

/** A read that failed: why, and the next step, after `cannot read <path>: `. `example` is a path the reader could pass
 *  instead; `again` is the retry ("run the CLI again"). */
export const readFailure = (e: unknown, path: string, o: { example: string; again: string }): string => {
  switch (codeOf(e)) {
    case 'ENOENT': return `cannot read ${path}: no such file. Pass the path to a design.md, such as ${o.example}`;
    // DRAFT (#5322)
    case 'EISDIR': return `cannot read ${path}: it is a directory. Pass the path to a design.md file, such as ${o.example}`;
    // DRAFT (#5322)
    case 'ENOTDIR': return `cannot read ${path}: part of the path is a file, not a directory. Check the path, then ${o.again}`;
    case 'EACCES': case 'EPERM':
      // DRAFT (#5322)
      return `cannot read ${path}: permission denied. Make the file readable, or pass a copy you can read`;
    default: return `cannot read ${path}: ${oneLine(e)}`;
  }
};

/** A write that failed: why, and the next step, as the clause after a caller's own head ("could not write 'harbor' to
 *  <out>: "). `flag` names the option that takes the directory (`--out`, `outDir`); `again` is the retry. A thrown error
 *  with no code (the write guard's own refusal, `fileInDir`) is already in words and passes through as its first line. */
export const writeFailure = (e: unknown, outDir: string, o: { flag: string; again: string }): string => {
  const at = pathOf(e, outDir);
  switch (codeOf(e)) {
    // DRAFT (#5322)
    case 'EEXIST': return `${at} is a file, and ${o.flag} takes a directory. Pass a directory, or a path that doesn't exist yet`;
    // DRAFT (#5322)
    case 'ENOTDIR': return `part of ${at} is a file, and ${o.flag} takes a directory. Pass a directory, or a path that doesn't exist yet`;
    // DRAFT (#5322)
    case 'EISDIR': return `${at} is a directory where a file goes. Move or rename it, then ${o.again}`;
    case 'EACCES': case 'EPERM':
      // DRAFT (#5322)
      return `permission denied at ${at}. Pass a directory you can write to`;
    // DRAFT (#5322)
    case 'EROFS': return `${at} is on a read-only file system. Pass a directory you can write to`;
    // DRAFT (#5322)
    case 'ENOSPC': return `the disk is full. Free some space, then ${o.again}`;
    default: return oneLine(e);
  }
};
