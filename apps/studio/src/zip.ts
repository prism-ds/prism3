/**
 * ONE FILE STAYS A FILE, MORE THAN ONE IS ONE ZIP (#4303, owner decision #2425 A): how Export hands a set of files to the
 * browser, on the web and in the plugin.
 *
 * Our own writer, store only (no compression), so the export takes no dependency: an archive is each file behind a small
 * header, a directory of the same headers, and a closing record. `packaged` takes the files the export already made and
 * never makes any, so the bytes inside are the bytes a plain download would carry.
 *
 * SAME INPUT, SAME BYTES: every entry carries the format's first date (1980-01-01 00:00), never the clock.
 * Names are UTF-8 and say so (flag bit 11), so a brand named outside ASCII unpacks under its own name.
 *
 * Checked by `test-zip.ts` against Info-ZIP's `unzip` and Python's `zipfile`, neither ours, and in both built bundles by
 * `test-export-parity.mjs`, which reads the files inside.
 */
export interface NamedText { readonly name: string; readonly text: string }
export interface Packaged { readonly name: string; readonly body: string | Uint8Array<ArrayBuffer>; readonly mime: string }

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
const crc32 = (bytes: Uint8Array): number => {
  let c = -1;
  for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return ~c >>> 0;
};

/** `files` as one archive. A `/` in a name is a folder. No ZIP64, so under 65,536 files and 4 GB. */
export const zipStore = (files: readonly NamedText[]): Uint8Array<ArrayBuffer> => {
  const utf8 = new TextEncoder();
  const entries = files.map((f) => ({ name: utf8.encode(f.name), data: utf8.encode(f.text) }));
  const out = new Uint8Array(entries.reduce((n, e) => n + 76 + 2 * e.name.length + e.data.length, 22));
  const view = new DataView(out.buffer);
  let at = 0;
  const u16 = (...vs: number[]): void => { for (const v of vs) { view.setUint16(at, v, true); at += 2; } };
  const u32 = (...vs: number[]): void => { for (const v of vs) { view.setUint32(at, v, true); at += 4; } };
  const put = (b: Uint8Array): void => { out.set(b, at); at += b.length; };
  /** What a file's own header and its directory entry share: version 2.0, the UTF-8 flag, stored, the fixed date, the CRC and the sizes. */
  const shared = (e: (typeof entries)[number]): void => {
    u16(20, 0x800, 0, 0, 0x21);
    u32(crc32(e.data), e.data.length, e.data.length);
    u16(e.name.length, 0);
  };
  const starts = entries.map((e) => { const start = at; u32(0x04034b50); shared(e); put(e.name); put(e.data); return start; });
  const directory = at;
  entries.forEach((e, i) => { u32(0x02014b50); u16(20); shared(e); u16(0, 0, 0); u32(0, starts[i]); put(e.name); });
  const size = at - directory;
  u32(0x06054b50); u16(0, 0, entries.length, entries.length); u32(size, directory); u16(0);
  return out;
};

const MIME: Readonly<Record<string, string>> = { json: 'application/json', css: 'text/css' };

/** The one download for an export: the file itself when there is one, else `zipName` holding them all. A browser swaps a
 *  character Windows can't have in a file name for `_` as it saves; inside an archive nothing does, so it is done here. */
export const packaged = (files: readonly NamedText[], zipName: string): Packaged => {
  if (files.length === 1) return { name: files[0].name, body: files[0].text, mime: MIME[files[0].name.split('.').pop()!] ?? 'text/plain' };
  return { name: zipName, body: zipStore(files.map((f) => ({ name: f.name.replace(/[\\:*?"<>|]/g, '_'), text: f.text }))), mime: 'application/zip' };
};
