/**
 * A PERSON STOPS AN AGENT'S RUN (#4992 S5, board B9; the owner's decision on #4932, 2026-12-05). A person can stop an
 * agent's run from the Updates drawer, and the agent gets a "stopped by a person" result: its result envelope carries
 * `stopped: { by: 'person', at }` (`AgentResult.stopped`, `agent-protocol.ts`).
 *
 * WHICH RUNS. A run that has a safe place to stop: an applied update (`update-file` or `update-components` with
 * `confirm: true`) stops at its next set boundary, as the panel's own "Stop after <set>" does (#3170 Q3170.4 A), and a
 * style guide stops after the table it is drawing (S11.2, P7). `STOPPABLE` lists them; the drawer offers Stop only on
 * those. Every other write is one write with no boundary to stop at, so it runs to its end.
 *
 * AN AGENT STOPS ITS OWN KIND (#4994): `stop-run` asks the same Stop of the same runs, at the same boundaries, and the
 * result says `by: 'agent'`. Only an agent's run has an id here, so a person's run from the panel can never be named.
 *
 * WHEN THE RESULT SAYS SO. Only when the run did stop short: the person asked while it ran (`ask`, for the run out now,
 * by its id, so a Stop that arrives after its run ended never stops the next one), and the run then reached a boundary
 * and stopped there (`took`). A Stop that came after the run's last boundary leaves a run that finished, and its result
 * says nothing about a stop. The record of a run is kept past its end (`finish`) until the next run starts, because the
 * dispatcher builds the result envelope after the run's `onFinish`.
 *
 * Pure: no `figma`, no DOM. `main.ts` owns one, and `test-agent-link.ts` drives it through the real `main.ts`.
 */

/** The commands a person's Stop can stop partway, each at its own boundary. */
export const STOPPABLE: ReadonlySet<string> = new Set(['update-file', 'update-components', 'style-guide']);

/** What the result envelope carries when a person, or an agent's `stop-run`, stopped the run. */
export type StoppedBy = { readonly by: 'person' | 'agent'; readonly at: string };

export const createAgentStop = () => {
  /** The agent's run out now, by id, or null. */
  let running: string | null = null;
  /** The Stop asked for on that run, by whom and when. */
  let asked: StoppedBy & { readonly id: string } | null = null;
  /** The Stop the run acted on: it stopped at a boundary. Kept until the next run starts. */
  let stopped: StoppedBy & { readonly id: string } | null = null;
  return {
    /** An agent's run starts: any earlier Stop is forgotten. */
    start(id: string): void { running = id; asked = null; stopped = null; },
    /** The run ended. Its Stop, if it took, stays readable for its result. */
    finish(id: string): void { if (running === id) { running = null; asked = null; } },
    /** A Stop on run `id`, at `at` (ISO). True when that run is out now and the Stop is recorded. The first to ask is kept. */
    ask(id: string, at: string, by: StoppedBy['by'] = 'person'): boolean {
      if (running === null || running !== id) return false;
      asked ??= { id, by, at };
      return true;
    },
    /** The run out now, by id. */
    running: (): string | null => running,
    /** Whether the run out now was asked to stop: what the run reads at each boundary. */
    asked: (): boolean => asked !== null && asked.id === running,
    /** The run out now stopped at a boundary because it was asked. */
    took(): void { if (asked && asked.id === running) stopped = asked; },
    /** The `stopped` field for run `id`'s result, or null when nobody stopped it. */
    result: (id: string): StoppedBy | null => (stopped && stopped.id === id ? { by: stopped.by, at: stopped.at } : null),
  };
};
export type AgentStop = ReturnType<typeof createAgentStop>;
