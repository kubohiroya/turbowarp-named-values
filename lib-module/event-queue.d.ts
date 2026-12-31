/**
 * The queue of one receiver of events. It handles up to `limit` events at once, in the order they came. An event that
 * has no place yet waits together with the script that sent it.
 */
/** Events that wait for one receiver before senders have to wait, too. */
export declare const QUEUE_SIZE = 256;
/** Only reached by scripts that send to themselves for ever. Such senders cannot wait, as nothing would go on. */
export declare const QUEUE_MAX = 10000;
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
export interface Worker {
    thread?: object;
}
export declare abstract class EventQueue {
    limit: number;
    readonly workers: Set<Worker>;
    private readonly waiting;
    private readonly senders;
    protected constructor(limit: number);
    /** Starts handling what waits, as far as the limit allows. */
    abstract fill(): void;
    get length(): number;
    get idle(): boolean;
    /** Whether a sender has to wait for a place. */
    get full(): boolean;
    /** With `now`, the event goes in although the queue is full. Otherwise a promise tells when it is in. */
    add(delivery: Delivery, now: boolean): Promise<void> | undefined;
    /** Drops all events that nothing handles yet. */
    clear(): void;
    protected take(): Delivery | undefined;
}
/**
 * The queues among `needed` that would never go on if `sender` waited for them, because all that they do waits in turn
 * for the sender. `waits` has the queues that each waiting thread needs.
 */
export declare function stuckQueues(sender: object, needed: ReadonlySet<EventQueue>, waits: ReadonlyMap<object, ReadonlySet<EventQueue>>): Set<EventQueue>;
