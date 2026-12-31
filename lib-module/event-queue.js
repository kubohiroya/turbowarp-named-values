/**
 * The queue of one receiver of events. It handles up to `limit` events at once, in the order they came. An event that
 * has no place yet waits together with the script that sent it.
 */
/** Events that wait for one receiver before senders have to wait, too. */
export const QUEUE_SIZE = 256;
/** Only reached by scripts that send to themselves for ever. Such senders cannot wait, as nothing would go on. */
export const QUEUE_MAX = 10000;
export class EventQueue {
    constructor(limit) {
        this.limit = limit;
        this.workers = new Set();
        this.waiting = [];
        this.senders = [];
    }
    get length() {
        return this.waiting.length;
    }
    get idle() {
        return !this.workers.size && !this.waiting.length && !this.senders.length;
    }
    /** Whether a sender has to wait for a place. */
    get full() {
        return this.senders.length > 0 || this.waiting.length >= QUEUE_SIZE;
    }
    /** With `now`, the event goes in although the queue is full. Otherwise a promise tells when it is in. */
    add(delivery, now) {
        if (this.full && !now)
            return new Promise((entered) => this.senders.push({ delivery, entered }));
        this.waiting.push(delivery);
        this.fill();
        return undefined;
    }
    /** Drops all events that nothing handles yet. */
    clear() {
        for (const { finish } of this.waiting.splice(0))
            finish();
        for (const { delivery, entered } of this.senders.splice(0)) {
            delivery.finish();
            entered();
        }
    }
    take() {
        const delivery = this.waiting.shift();
        while (this.senders.length && this.waiting.length < QUEUE_SIZE) {
            const next = this.senders.shift();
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
export function stuckQueues(sender, needed, waits) {
    const waitsOf = ({ thread }) => thread === sender ? needed : thread && waits.get(thread);
    // The loop also visits what is added on the way.
    const reached = new Set(needed);
    for (const queue of reached)
        for (const worker of queue.workers)
            for (const next of waitsOf(worker) ?? [])
                reached.add(next);
    const going = new Set();
    for (let found = true; found;) {
        found = false;
        for (const queue of reached) {
            if (going.has(queue))
                continue;
            const goesOn = (worker) => [...waitsOf(worker) ?? []].every((next) => going.has(next));
            if (queue.workers.size >= queue.limit && ![...queue.workers].some(goesOn))
                continue;
            going.add(queue);
            found = true;
        }
    }
    return new Set([...needed].filter((queue) => !going.has(queue)));
}
