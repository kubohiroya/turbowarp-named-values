/**
 * The queue of one receiver of events. It handles up to `limit` events at once, in the order they came. An event that
 * has no place yet waits together with the script that sent it.
 */

/** Events that wait for one receiver before senders have to wait, too. */
export const QUEUE_SIZE = 256;
/** Only reached by scripts that send to themselves for ever. Such senders cannot wait, as nothing would go on. */
export const QUEUE_MAX = 10_000;

export interface EventObject {
  /** The name of the event, to show. */
  readonly type: string;
  readonly detail: unknown;
  /** The sprite that sent it. */
  readonly sender: string;
  /** The sprite that defines the event. */
  readonly source: string;
  readonly id: string;
  readonly timestamp: number;
}
/** One event on its way to one receiver. */
export interface Delivery {
  readonly event: EventObject;
  /** The receiver is done with it, or never gets to it. Only the first call counts. */
  finish(): void;
}

/** What handles one event at a time. Its thread is not known while a function has yet to start. */
export interface Worker {thread?: object}

export abstract class EventQueue {
  public readonly workers = new Set<Worker>();
  private readonly waiting: Delivery[] = [];
  private readonly senders: {delivery: Delivery; entered(): void}[] = [];

  protected constructor(public limit: number) {}

  /** Starts handling what waits, as far as the limit allows. */
  public abstract fill(): void;

  public get length(): number {
    return this.waiting.length;
  }

  public get idle(): boolean {
    return !this.workers.size && !this.waiting.length && !this.senders.length;
  }

  /** Whether a sender has to wait for a place. */
  public get full(): boolean {
    return this.senders.length > 0 || this.waiting.length >= QUEUE_SIZE;
  }

  /** With `now`, the event goes in although the queue is full. Otherwise a promise tells when it is in. */
  public add(delivery: Delivery, now: boolean): Promise<void> | undefined {
    if (this.full && !now) return new Promise((entered) => this.senders.push({delivery, entered}));
    this.waiting.push(delivery);
    this.fill();
    return undefined;
  }

  /** Drops all events that nothing handles yet. */
  public clear(): void {
    for (const {finish} of this.waiting.splice(0)) finish();
    for (const {delivery, entered} of this.senders.splice(0)) {
      delivery.finish();
      entered();
    }
  }

  protected take(): Delivery | undefined {
    const delivery = this.waiting.shift();
    while (this.senders.length && this.waiting.length < QUEUE_SIZE) {
      const next = this.senders.shift()!;
      this.waiting.push(next.delivery);
      next.entered();
    }
    return delivery;
  }
}

/**
 * The queues among `needed` that would never go on if `sender` waited for them, because all that they do waits in turn
 * for the sender. `waits` has the queues that each waiting thread needs.
 */
export function stuckQueues(
  sender: object, needed: ReadonlySet<EventQueue>, waits: ReadonlyMap<object, ReadonlySet<EventQueue>>
): Set<EventQueue> {
  const waitsOf = ({thread}: Worker) => thread === sender ? needed : thread && waits.get(thread);
  // The loop also visits what is added on the way.
  const reached = new Set(needed);
  for (const queue of reached) for (const worker of queue.workers) for (const next of waitsOf(worker) ?? []) reached.add(next);
  const going = new Set<EventQueue>();
  for (let found = true; found;) {
    found = false;
    for (const queue of reached) {
      if (going.has(queue)) continue;
      const goesOn = (worker: Worker) => [...waitsOf(worker) ?? []].every((next) => going.has(next));
      if (queue.workers.size >= queue.limit && ![...queue.workers].some(goesOn)) continue;
      going.add(queue);
      found = true;
    }
  }
  return new Set([...needed].filter((queue) => !going.has(queue)));
}
