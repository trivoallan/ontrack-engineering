// What a check found: the points it read, those it could not, and the faults.
// The one place that prints them and turns them into an exit code.
import { HistoryError } from './branch-history.ts';
import { PipelineError } from './pipelines.ts';

/** Why a check, or a part of it, cannot go on. Its message is a fault, said as it is. */
export class CheckError extends Error {}

/**
 * - `fact`: a point that holds, or that has nothing to check.
 * - `gap`: a point not read here, which leaves the verdict to the others.
 * - `unread`: a point not read, without which the check does not pass: `unchecked`.
 * - `fault`: a point at fault. An empty text is a fault a tool has already printed.
 */
export type Point = { kind: 'fact' | 'gap' | 'unread' | 'fault'; text: string };

// What ontrack reads as "not checked", neither a pass nor a failure.
const UNCHECKED = 78;

const toTerminal = ({ kind, text }: Point) => (kind === 'fault' ? console.error(text) : console.log(text));

export class Verdict {
  readonly points: Point[] = [];
  #adr: string;
  #say: (point: Point) => void;
  #toolStatus = 1;

  /** `say` gets each point as it is found, so a check that stops halfway has said what it knew. */
  constructor(adr: string, say: (point: Point) => void = toTerminal) {
    this.#adr = adr;
    this.#say = say;
  }

  #add(kind: Point['kind'], text: string) {
    const point = { kind, text };
    this.points.push(point);
    if (text) this.#say(point);
  }

  fact(text: string) { this.#add('fact', text); }
  gap(text: string) { this.#add('gap', text); }
  unread(text: string) { this.#add('unread', text); }
  fault(text: string) { this.#add('fault', text); }

  /** The exit status of a tool that printed its own findings. Returns whether it passed. */
  tool(status: number): boolean {
    if (status === 0) return true;
    // A tool's own 78 is a failure, not ontrack's "not checked".
    if (!this.faults) this.#toolStatus = status === UNCHECKED ? 1 : status;
    this.#add('fault', '');
    return false;
  }

  /** How many faults so far: unchanged over a part, the part holds. */
  get faults(): number {
    return this.points.filter((p) => p.kind === 'fault').length;
  }

  /** Runs a part of a check. One that cannot go on is a fault, and null: the next parts still run. */
  attempt<T>(part: () => T): T | null {
    try {
      return part();
    } catch (e) {
      this.refused(e);
      return null;
    }
  }

  /** Records why a part could not go on. Any other error is a bug, thrown again. */
  refused(e: unknown) {
    if (e instanceof CheckError) this.fault(e.message);
    else if (e instanceof HistoryError || e instanceof PipelineError) this.fault(`${this.#adr}: ${e.message}`);
    else throw e;
  }

  get exitCode(): number {
    if (this.faults) return this.points.some((p) => p.kind === 'fault' && p.text) ? 1 : this.#toolStatus;
    return this.points.some((p) => p.kind === 'unread') ? UNCHECKED : 0;
  }
}
