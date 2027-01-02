/**
 * Sends events from one script to others. An event is an object that all its receivers share, and what kind it is follows
 * from a symbol. The receivers are the `when event` blocks of all sprites and clones, and functions that scripts added.
 */
import { catchesErrors, functionsOf } from '@kubohiroya/turbowarp-runtime-adapter/ports';
import { EventQueue, QUEUE_MAX, stuckQueues } from './event-queue.js';
import { dataOf, offerEvents } from './events-port.js';
import { eventTexts } from './event-texts.js';
import { holdValue } from './held-values.js';
import { EVENT_USE } from './symbols.js';
/** `Thread.STATUS_DONE` of the VM. */
const DONE = 4;
/** A `when event` block of one sprite or clone. Its threads go on to the next event, and end when there is none. */
class BlockQueue extends EventQueue {
    constructor(target, blockId, start) {
        // The block tells its limit each time it runs.
        super(1);
        this.target = target;
        this.blockId = blockId;
        this.start = start;
        /** Threads that have yet to take their first event. */
        this.starting = 0;
        this.current = new Map();
    }
    fill() {
        while (this.workers.size < this.limit && this.length > this.starting) {
            const worker = this.start(this);
            this.workers.add(worker);
            this.current.set(worker, undefined);
            this.starting += 1;
        }
    }
    /** The worker is done with its event and gets another. Undefined when it has to end. */
    next(worker) {
        this.done(worker);
        const delivery = this.workers.size < this.limit ? this.take() : undefined;
        if (!delivery)
            return undefined;
        this.workers.add(worker);
        this.current.set(worker, delivery);
        return delivery;
    }
    /** The thread of the worker ended, whatever it was doing. */
    done(worker) {
        if (!this.workers.delete(worker))
            return;
        const delivery = this.current.get(worker);
        this.current.delete(worker);
        if (delivery)
            delivery.finish();
        else
            this.starting -= 1;
    }
}
/** A function that a script added. Each event is a call. */
class FunctionQueue extends EventQueue {
    constructor(limit, target, 
    /** Never rejects. */
    call) {
        super(limit);
        this.target = target;
        this.call = call;
    }
    fill() {
        while (this.workers.size < this.limit) {
            const delivery = this.take();
            if (!delivery)
                return;
            const worker = {};
            this.workers.add(worker);
            void this.call(delivery, worker).then(() => {
                this.workers.delete(worker);
                delivery.finish();
                this.fill();
            });
        }
    }
}
export class Events {
    constructor(runtime, host) {
        this.runtime = runtime;
        this.host = host;
        this.blocks = new Map();
        this.handlers = new Map();
        /** Also those of handlers that were removed while they had something to do. */
        this.functions = new Set();
        this.workers = new WeakMap();
        this.events = new WeakMap();
        this.waits = new Map();
        this.found = new WeakMap();
        this.shown = new WeakMap();
        this.failure = '';
        this.lastId = 0;
        runtime.on('AFTER_EXECUTE', () => this.tidy());
        runtime.on('PROJECT_STOP_ALL', () => this.reset());
        offerEvents(runtime, { eventOf: (thread) => this.events.get(thread) });
    }
    get lastError() {
        return this.failure;
    }
    /** The `when event` block. Only a thread that an event started has something to do. */
    receive(limit, util) {
        const { thread } = util;
        const work = this.workers.get(thread);
        if (!work)
            return;
        const { queue, worker } = work;
        queue.limit = atLeastOne(limit);
        const delivery = queue.next(worker);
        if (delivery) {
            this.events.set(thread, delivery.event);
            util.startBranch(1, true);
        }
        else {
            this.workers.delete(thread);
            this.events.delete(thread);
        }
        queue.fill();
    }
    /** A part of the data that came with the event. Empty text for what is not there. */
    read(path, thread) {
        const value = valueAt(this.events.get(thread)?.detail, path);
        if (typeof value !== 'object' || value === null)
            return value ?? '';
        if (!this.shown.has(value))
            this.shown.set(value, holdValue(value));
        return this.shown.get(value);
    }
    keep(name, { thread, target }) {
        this.attempt(thread, (texts) => {
            const event = this.events.get(thread);
            if (!event)
                throw new Error(texts.noEvent);
            const data = dataOf(this.runtime);
            if (!data)
                throw new Error(texts.needsData);
            data.write(target, name, event);
        });
    }
    send(event, dataName, util) {
        return this.attempt(util.thread, (texts) => {
            const { symbol, object } = this.make(event, dataName, util, texts);
            const queues = this.receivers(symbol.id);
            const full = new Set(queues.filter((queue) => queue.full));
            const stuck = full.size ? stuckQueues(util.thread, full, this.waits) : full;
            // All receivers get the event, or none.
            if ([...stuck].some(({ length }) => length >= QUEUE_MAX))
                throw new Error(texts.tooMany(symbol.name, QUEUE_MAX));
            const places = queues.flatMap((queue) => queue.add(deliver(object), stuck.has(queue)) ?? []);
            return places.length ? this.wait(util.thread, Promise.all(places), full) : undefined;
        });
    }
    sendAndWait(event, dataName, util) {
        return this.attempt(util.thread, (texts) => {
            const { symbol, object } = this.make(event, dataName, util, texts);
            const queues = this.receivers(symbol.id, (found) => {
                if (stuckQueues(util.thread, new Set(found), this.waits).size)
                    throw new Error(texts.endless(symbol.name));
            });
            if (!queues.length)
                return undefined;
            const ends = queues.map((queue) => new Promise((finish) => void queue.add(deliver(object, finish), false)));
            return this.wait(util.thread, Promise.all(ends), new Set(queues));
        });
    }
    addHandler(event, name, callee, options, target, thread) {
        this.attempt(thread, (texts) => {
            const { id: symbolId } = this.eventSymbol(event, target, texts);
            const functions = functionsOf(this.runtime);
            if (!functions)
                throw new Error(texts.needsFunctions);
            if (!functions.resolve(callee, target.id))
                throw new Error(texts.noFunction(callee));
            const key = handlerKey(target, symbolId, name);
            this.drop(key);
            const queue = new FunctionQueue(atLeastOne(options.limit), target, ({ event: object }, worker) => this.call(callee, object, target, worker));
            this.functions.add(queue);
            this.handlers.set(key, { symbolId, once: options.once, queue });
        });
    }
    removeHandler(event, name, target, thread) {
        this.attempt(thread, (texts) => this.drop(handlerKey(target, this.eventSymbol(event, target, texts).id, name)));
    }
    /** The function gets the event as its first argument, whatever the name. It may also take none. */
    async call(callee, event, target, worker) {
        const texts = eventTexts(this.host.inJapanese());
        const functions = functionsOf(this.runtime);
        if (!functions)
            return this.fail(texts.needsFunctions);
        const takesEvent = Object.keys(functions.resolve(callee, target.id)?.parameters?.properties ?? {}).length > 0;
        const result = await functions.callResult(callee, takesEvent ? [event] : [], target.id, {
            onThread: (thread) => {
                worker.thread = thread;
                this.events.set(thread, event);
            }
        });
        if (worker.thread)
            this.waits.delete(worker.thread);
        // When the project stopped or the clone is gone, a call that ends early is no failure.
        if (result.ok || result.code === 'CANCELLED' || result.code === 'NO_TARGET')
            return;
        this.fail(result.code === 'NOT_FOUND' ? texts.noFunction(callee) : result.message);
    }
    eventSymbol(value, { id }, texts) {
        const result = this.host.symbolFor(value, id);
        if (!result.ok)
            throw new Error(result.code === 'OUT_OF_SCOPE' ? texts.notForThisSprite : texts.notDefined);
        if (result.value.use !== EVENT_USE)
            throw new Error(texts.notAnEvent(result.value.name));
        return result.value;
    }
    make(value, dataName, { thread, target: sender }, texts) {
        const symbol = this.eventSymbol(value, sender, texts);
        const name = dataName.trim();
        let detail = null;
        if (name) {
            const data = dataOf(this.runtime);
            if (!data)
                throw new Error(texts.needsData);
            // An event can be passed on, as it is data like any other.
            detail = name === '@event' ? this.events.get(thread) : data.read(sender, name);
            if (detail === undefined)
                throw new Error(name === '@event' ? texts.noEvent : texts.noData(name));
        }
        this.lastId += 1;
        return { symbol, object: Object.freeze({
                type: symbol.name, detail, sender: sender.getName(), source: symbol.ownerName ?? 'Stage', id: String(this.lastId), timestamp: Date.now()
            }) };
    }
    /** The queues that get an event sent now. `check` can refuse before a handler for one event is used up. */
    receivers(symbolId, check) {
        const queues = this.runtime.targets.flatMap((target) => (this.blocksFor(target).get(symbolId) ?? []).map((blockId) => {
            const key = `${target.id}/${blockId}`;
            let queue = this.blocks.get(key);
            if (!queue)
                this.blocks.set(key, queue = new BlockQueue(target, blockId, (own) => this.start(own)));
            return queue;
        }));
        const handlers = [...this.handlers].filter(([, handler]) => handler.symbolId === symbolId);
        queues.push(...handlers.map(([, { queue }]) => queue));
        check?.(queues);
        for (const [key, { once }] of handlers)
            if (once)
                this.handlers.delete(key);
        return queues;
    }
    /** The `when event` blocks of a sprite, by event. Clones have the blocks of their sprite. */
    blocksFor({ blocks }) {
        const key = blocks._cache?.inputs;
        const known = key && this.found.get(key);
        if (known)
            return known;
        const found = new Map();
        for (const blockId of blocks.getScripts()) {
            const block = blocks.getBlock(blockId);
            const symbolId = block?.opcode === this.host.receiver ? this.host.symbolId(block.fields.EVENT?.value) : undefined;
            if (symbolId !== undefined)
                found.set(symbolId, [...found.get(symbolId) ?? [], blockId]);
        }
        if (key)
            this.found.set(key, found);
        return found;
    }
    start(queue) {
        const thread = this.runtime._pushThread(queue.blockId, queue.target);
        const worker = { thread };
        this.workers.set(thread, { queue, worker });
        return worker;
    }
    wait(thread, promise, queues) {
        this.waits.set(thread, queues);
        return promise.then(() => {
            if (this.waits.get(thread) === queues)
                this.waits.delete(thread);
        });
    }
    drop(key) {
        this.handlers.get(key)?.queue.clear();
        this.handlers.delete(key);
    }
    /** A script can end in the middle of an event, such as with `stop this script`. Another then goes on with the queue. */
    tidy() {
        if (!this.blocks.size && !this.functions.size)
            return;
        const targets = new Set(this.runtime.targets);
        for (const [key, queue] of this.blocks) {
            for (const worker of [...queue.workers]) {
                const thread = worker.thread;
                if (thread.status !== DONE && !thread.isKilled)
                    continue;
                this.waits.delete(thread);
                queue.done(worker);
            }
            if (targets.has(queue.target) && queue.target.blocks.getBlock(queue.blockId))
                queue.fill();
            else {
                queue.clear();
                this.blocks.delete(key);
            }
        }
        for (const [key, { queue }] of this.handlers)
            if (!targets.has(queue.target))
                this.handlers.delete(key);
        for (const queue of this.functions) {
            if (!targets.has(queue.target))
                queue.clear();
        }
        const kept = new Set([...this.handlers.values()].map(({ queue }) => queue));
        for (const queue of this.functions)
            if (queue.idle && !kept.has(queue))
                this.functions.delete(queue);
    }
    reset() {
        for (const queue of [...this.blocks.values(), ...this.functions])
            queue.clear();
        this.blocks.clear();
        this.handlers.clear();
        this.functions.clear();
        this.waits.clear();
    }
    attempt(thread, run) {
        try {
            const result = run(eventTexts(this.host.inJapanese()));
            this.failure = '';
            return result;
        }
        catch (error) {
            // In the `try` of Named Functions the error goes there, and is not kept here.
            if (catchesErrors(this.runtime, thread))
                throw error;
            this.fail(error);
            return undefined;
        }
    }
    fail(error) {
        this.failure = error instanceof Error ? error.message : String(error);
        console.warn(`Named Values: ${this.failure}`);
    }
}
const atLeastOne = (limit) => Math.max(1, Math.floor(limit) || 1);
const handlerKey = (target, symbolId, name) => JSON.stringify([target.id, symbolId, name]);
function deliver(event, finished) {
    return { event, finish: () => finished?.() };
}
/** The part at a path such as `items[0].name`. A leading `$` stands for the whole. */
function valueAt(value, path) {
    let at = value;
    for (const [, key, index, quoted] of path.trim().replace(/^\$/, '').matchAll(/([^.[\]]+)|\[(\d+)\]|\["((?:[^"\\]|\\.)*)"\]/g)) {
        const name = quoted === undefined ? key ?? index : JSON.parse(`"${quoted}"`);
        if (typeof at !== 'object' || at === null || !Object.prototype.propertyIsEnumerable.call(at, name))
            return undefined;
        at = at[name];
    }
    return at;
}
