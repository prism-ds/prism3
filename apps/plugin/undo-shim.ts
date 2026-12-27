/**
 * FIGMA'S UNDO HISTORY, as far as the plugin's writes and a person's edits share it (#6717). A host only: it imports
 * nothing of the plugin. A suite reports each write its file model takes (`change`), with how to take it back.
 *
 * What it models, and where each rule comes from:
 *   · a plugin's writes stay in one open step until `commitUndo` closes it (Figma's docs, `figma.commitUndo`);
 *   · a person's edit closes its own step as it ends, and takes whatever the plugin left open with it: seen live in 3 of 3
 *     runs on 2026-12-27, where one undo of one drag also took back the whole update (#6717);
 *   · undo takes back the newest step, the open one first.
 * NOT KNOWN, and chosen here as the case that asks more of the plugin: shared plugin data is undone as any write is.
 * Whether `commitUndo` with nothing open makes an empty step is not in the docs either: here it makes none, and `empty`
 * counts them.
 */
type Change = { readonly what: string; readonly back: () => void };

export class UndoShim {
  private steps: Change[][] = [];
  private open: Change[] = [];
  private undoing = false;
  commits = 0;
  /** `commitUndo` calls that found nothing open. */
  empty = 0;
  /** The plugin changed the file. */
  change(what: string, back: () => void): void { if (!this.undoing) this.open.push({ what, back }); }
  commitUndo(): void { this.commits++; if (!this.open.length) this.empty++; this.close(); }
  private close(): void { if (this.open.length) this.steps.push(this.open); this.open = []; }
  /** A person's own edit, finished. */
  edit(what: string, back: () => void): void { this.change(what, back); this.close(); }
  /** One Cmd+Z: what it took back, newest first. */
  undo(): string[] {
    this.close();
    const step = this.steps.pop() ?? [];
    this.undoing = true;
    try { for (const c of [...step].reverse()) c.back(); } finally { this.undoing = false; }
    return [...step].reverse().map((c) => c.what);
  }
  /** Shared plugin data over `data`, each write a change. */
  shared(data: Map<string, string>) {
    return {
      getSharedPluginData: (ns: string, k: string): string => data.get(`${ns}/${k}`) ?? '',
      getSharedPluginDataKeys: (ns: string): string[] => [...data.keys()].filter((x) => x.startsWith(`${ns}/`)).map((x) => x.slice(ns.length + 1)),
      setSharedPluginData: (ns: string, k: string, v: string): void => {
        const at = `${ns}/${k}`, was = data.get(at);
        if (v === '') data.delete(at); else data.set(at, v);
        this.change(`data ${at}`, () => { if (was === undefined) data.delete(at); else data.set(at, was); });
      },
    };
  }
}

/**
 * THE SAME HISTORY OVER THE WHOLE FILE (#6722). `UndoShim` knows only the writes a suite reports, so a kind of write nobody
 * reported could sit in a step of its own unseen. This one reads the file itself (`read`, all of it, as one string) as each step
 * closes: what an undo leaves is the file as it was, whatever wrote it. It takes nothing back, so a suite asks it last.
 */
export class UndoFile {
  private steps: string[];
  commits = 0;
  constructor(private readonly read: () => string) { this.steps = [read()]; }
  private close(): void { const now = this.read(); if (now !== this.steps.at(-1)) this.steps.push(now); }
  commitUndo(): void { this.commits++; this.close(); }
  /** A person's own edit: it closes its step as it ends, whatever the plugin left open in it. */
  edit(change: () => void): void { change(); this.close(); }
  /** The file after `n` presses of Cmd+Z from here. */
  after(n: number): string { this.close(); return this.steps.at(-1 - n) ?? this.steps[0]; }
}
