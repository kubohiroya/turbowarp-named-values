/**
 * Sends events from one script to others. An event is an object that all its receivers share, and what kind it is follows
 * from a symbol. The receivers are the `when event` blocks of all sprites and clones, and functions that scripts added.
 */
import type {Lookup, OwnedDefinition} from './definition-store.js';
import type {SymbolProblem} from './definitions-port.js';
import {EventQueue, QUEUE_MAX, stuckQueues, type Delivery, type EventObject, type Worker} from './event-queue.js';
import {dataOf, functionsOf, offerEvents} from './events-port.js';
import {eventTexts, type EventTexts} from './event-texts.js';
import {holdValue} from './held-values.js';

interface EventBlock {opcode: string; fields: Record<string, {value?: unknown} | undefined>}
export interface EventTarget {
  id: string;
  getName(): string;
  blocks: {
    getScripts(): string[];
    getBlock(id: string): EventBlock | undefined;
    /** The VM makes this object again whenever a block changes. */
    _cache?: {inputs?: object};
  };
}
interface Thread {status?: number; isKilled?: boolean}
export interface EventRuntime {
  targets: readonly EventTarget[];
  on(event: string, listener: () => void): unknown;
  _pushThread(blockId: string, target: EventTarget): Thread;
}
export interface EventUtility {
  thread: object;
  target: EventTarget;
  startBranch(branch: number, isLoop: boolean): void;
}
export interface EventsHost {
  /** The project's opcode of the `when event` block. */
  receiver: string;
  /** The symbol that a value of a menu or a script stands for. Only to name it in an error. */
  symbol(value: unknown): OwnedDefinition | undefined;
  /** The event that the value stands for, when a script of the sprite, clone or stage may use it. */
  eventFor(value: unknown, targetId: string): Lookup<SymbolProblem>;
  /** The id in the value of a menu, also without a definition. */
  symbolId(menuValue: unknown): string | undefined;
  inJapanese(): boolean;
}

/** `Thread.STATUS_DONE` of the VM. */
const DONE = 4;

/** A `when event` block of one sprite or clone. Its threads go on to the next event, and end when there is none. */
class BlockQueue extends EventQueue {
  /** Threads that have yet to take their first event. */
  private starting = 0;
  private readonly current = new Map<Worker, Delivery | undefined>();

  public constructor(
    public readonly target: EventTarget, public readonly blockId: string,
    private readonly start: (queue: BlockQueue) => Worker
  ) {
    // The block tells its limit each time it runs.
    super(1);
  }

  public fill(): void {
    while (this.workers.size < this.limit && this.length > this.starting) {
      const worker = this.start(this);
      this.workers.add(worker);
      this.current.set(worker, undefined);
      this.starting += 1;
    }
  }

  /** The worker is done with its event and gets another. Undefined when it has to end. */
  public next(worker: Worker): Delivery | undefined {
    this.done(worker);
    const delivery = this.workers.size < this.limit ? this.take() : undefined;
    if (!delivery) return undefined;
    this.workers.add(worker);
    this.current.set(worker, delivery);
    return delivery;
  }

  /** The thread of the worker ended, whatever it was doing. */
  public done(worker: Worker): void {
    if (!this.workers.delete(worker)) return;
    const delivery = this.current.get(worker);
    this.current.delete(worker);
    if (delivery) delivery.finish();
    else this.starting -= 1;
  }
}

/** A function that a script added. Each event is a call. */
class FunctionQueue extends EventQueue {
  /** The project stopped or the clone is gone, so that a call that ends early is no failure. */
  public over = false;

  public constructor(
    limit: number, public readonly target: EventTarget,
    private readonly call: (delivery: Delivery, worker: Worker) => Promise<unknown>,
    private readonly ended: (worker: Worker, error?: unknown) => void
  ) {
    super(limit);
  }

  public fill(): void {
    while (this.workers.size < this.limit) {
      const delivery = this.take();
      if (!delivery) return;
      const worker: Worker = {};
      this.workers.add(worker);
      const end = (error?: unknown) => {
        this.workers.delete(worker);
        delivery.finish();
        this.ended(worker, this.over ? undefined : error);
        this.fill();
      };
      this.call(delivery, worker).then(() => end(), (error: unknown) => end(error ?? new Error()));
    }
  }
}

interface Handler {symbolId: string; once: boolean; queue: FunctionQueue}

export class Events {
  private readonly blocks = new Map<string, BlockQueue>();
  private readonly handlers = new Map<string, Handler>();
  /** Also those of handlers that were removed while they had something to do. */
  private readonly functions = new Set<FunctionQueue>();
  private readonly workers = new WeakMap<object, {queue: BlockQueue; worker: Worker}>();
  private readonly events = new WeakMap<object, EventObject>();
  private readonly waits = new Map<object, ReadonlySet<EventQueue>>();
  private readonly found = new WeakMap<object, Map<string, string[]>>();
  private readonly shown = new WeakMap<object, unknown>();
  private failure = '';
  private lastId = 0;

  public constructor(private readonly runtime: EventRuntime, private readonly host: EventsHost) {
    runtime.on('AFTER_EXECUTE', () => this.tidy());
    runtime.on('PROJECT_STOP_ALL', () => this.reset());
    offerEvents(runtime, {eventOf: (thread) => this.events.get(thread)});
  }

  public get lastError(): string {
    return this.failure;
  }

  /** The `when event` block. Only a thread that an event started has something to do. */
  public receive(limit: number, util: Pick<EventUtility, 'thread' | 'startBranch'>): void {
    const {thread} = util;
    const work = this.workers.get(thread);
    if (!work) return;
    const {queue, worker} = work;
    queue.limit = atLeastOne(limit);
    const delivery = queue.next(worker);
    if (delivery) {
      this.events.set(thread, delivery.event);
      util.startBranch(1, true);
    } else {
      this.workers.delete(thread);
      this.events.delete(thread);
    }
    queue.fill();
  }

  /** A part of the data that came with the event. Empty text for what is not there. */
  public read(path: string, thread: object): unknown {
    const value = valueAt(this.events.get(thread)?.detail, path);
    if (typeof value !== 'object' || value === null) return value ?? '';
    if (!this.shown.has(value)) this.shown.set(value, holdValue(value));
    return this.shown.get(value);
  }

  public keep(name: string, {thread, target}: EventUtility): void {
    this.attempt((texts) => {
      const event = this.events.get(thread);
      if (!event) throw new Error(texts.noEvent);
      const data = dataOf(this.runtime);
      if (!data) throw new Error(texts.needsData);
      data.write(target, name, event);
    });
  }

  public send(event: unknown, dataName: string, util: EventUtility): Promise<void> | undefined {
    return this.attempt((texts) => {
      const {symbol, object} = this.make(event, dataName, util, texts);
      const queues = this.receivers(symbol.id);
      const full = new Set(queues.filter((queue) => queue.full));
      const stuck = full.size ? stuckQueues(util.thread, full, this.waits) : full;
      // All receivers get the event, or none.
      if ([...stuck].some(({length}) => length >= QUEUE_MAX)) throw new Error(texts.tooMany(symbol.name, QUEUE_MAX));
      const places = queues.flatMap((queue) => queue.add(deliver(object), stuck.has(queue)) ?? []);
      return places.length ? this.wait(util.thread, Promise.all(places), full) : undefined;
    });
  }

  public sendAndWait(event: unknown, dataName: string, util: EventUtility): Promise<void> | undefined {
    return this.attempt((texts) => {
      const {symbol, object} = this.make(event, dataName, util, texts);
      const queues = this.receivers(symbol.id, (found) => {
        if (stuckQueues(util.thread, new Set(found), this.waits).size) throw new Error(texts.endless(symbol.name));
      });
      if (!queues.length) return undefined;
      const ends = queues.map((queue) => new Promise<void>((finish) => void queue.add(deliver(object, finish), false)));
      return this.wait(util.thread, Promise.all(ends), new Set(queues));
    });
  }

  public addHandler(event: unknown, name: string, callee: string, options: {limit: number; once: boolean}, target: EventTarget): void {
    this.attempt((texts) => {
      const {id: symbolId} = this.eventSymbol(event, target, texts);
      const functions = functionsOf(this.runtime);
      if (!functions) throw new Error(texts.needsFunctions);
      if (!functions.resolve(callee, target.id)) throw new Error(texts.noFunction(callee));
      const key = handlerKey(target, symbolId, name);
      this.drop(key);
      const queue = new FunctionQueue(atLeastOne(options.limit), target, ({event: object}, worker) =>
        this.call(callee, object, target, worker), (worker, error) => {
        if (worker.thread) this.waits.delete(worker.thread);
        if (error !== undefined) this.fail(error);
      });
      this.functions.add(queue);
      this.handlers.set(key, {symbolId, once: options.once, queue});
    });
  }

  public removeHandler(event: unknown, name: string, target: EventTarget): void {
    this.attempt((texts) => this.drop(handlerKey(target, this.eventSymbol(event, target, texts).id, name)));
  }

  /** The function gets the event as its first argument, whatever the name. It may also take none. */
  private async call(callee: string, event: EventObject, target: EventTarget, worker: Worker): Promise<unknown> {
    const functions = functionsOf(this.runtime);
    const found = functions?.resolve(callee, target.id);
    if (!functions || !found) throw new Error(eventTexts(this.host.inJapanese()).noFunction(callee));
    const takesEvent = Object.keys(found.parameters.properties ?? {}).length > 0;
    return functions.call(callee, takesEvent ? [event] : [], target.id, {
      onThread: (thread) => {
        worker.thread = thread;
        this.events.set(thread, event);
      }
    });
  }

  private eventSymbol(value: unknown, {id}: EventTarget, texts: EventTexts): OwnedDefinition {
    const found = this.host.eventFor(value, id);
    if (found.ok) return found.value;
    const name = this.host.symbol(value)?.name ?? '';
    throw new Error(found.code === 'WRONG_USE' ? texts.notAnEvent(name) :
      found.code === 'OUT_OF_SCOPE' ? texts.notForSprite(name) : texts.notDefined);
  }

  private make(
    value: unknown, dataName: string, {thread, target: sender}: EventUtility, texts: EventTexts
  ): {symbol: OwnedDefinition; object: EventObject} {
    const symbol = this.eventSymbol(value, sender, texts);
    const name = dataName.trim();
    let detail: unknown = null;
    if (name) {
      const data = dataOf(this.runtime);
      if (!data) throw new Error(texts.needsData);
      // An event can be passed on, as it is data like any other.
      detail = name === '@event' ? this.events.get(thread) : data.read(sender, name);
      if (detail === undefined) throw new Error(name === '@event' ? texts.noEvent : texts.noData(name));
    }
    this.lastId += 1;
    return {symbol, object: Object.freeze({
      type: symbol.name, detail, sender: sender.getName(), source: symbol.ownerName ?? 'Stage', id: String(this.lastId), timestamp: Date.now()
    })};
  }

  /** The queues that get an event sent now. `check` can refuse before a handler for one event is used up. */
  private receivers(symbolId: string, check?: (queues: EventQueue[]) => void): EventQueue[] {
    const queues: EventQueue[] = this.runtime.targets.flatMap((target) => (this.blocksFor(target).get(symbolId) ?? []).map((blockId) => {
      const key = `${target.id}/${blockId}`;
      let queue = this.blocks.get(key);
      if (!queue) this.blocks.set(key, queue = new BlockQueue(target, blockId, (own) => this.start(own)));
      return queue;
    }));
    const handlers = [...this.handlers].filter(([, handler]) => handler.symbolId === symbolId);
    queues.push(...handlers.map(([, {queue}]) => queue));
    check?.(queues);
    for (const [key, {once}] of handlers) if (once) this.handlers.delete(key);
    return queues;
  }

  /** The `when event` blocks of a sprite, by event. Clones have the blocks of their sprite. */
  private blocksFor({blocks}: EventTarget): Map<string, string[]> {
    const key = blocks._cache?.inputs;
    const known = key && this.found.get(key);
    if (known) return known;
    const found = new Map<string, string[]>();
    for (const blockId of blocks.getScripts()) {
      const block = blocks.getBlock(blockId);
      const symbolId = block?.opcode === this.host.receiver ? this.host.symbolId(block.fields.EVENT?.value) : undefined;
      if (symbolId !== undefined) found.set(symbolId, [...found.get(symbolId) ?? [], blockId]);
    }
    if (key) this.found.set(key, found);
    return found;
  }

  private start(queue: BlockQueue): Worker {
    const thread = this.runtime._pushThread(queue.blockId, queue.target);
    const worker = {thread};
    this.workers.set(thread, {queue, worker});
    return worker;
  }

  private wait(thread: object, promise: Promise<unknown>, queues: ReadonlySet<EventQueue>): Promise<void> {
    this.waits.set(thread, queues);
    return promise.then(() => {
      if (this.waits.get(thread) === queues) this.waits.delete(thread);
    });
  }

  private drop(key: string): void {
    this.handlers.get(key)?.queue.clear();
    this.handlers.delete(key);
  }

  /** A script can end in the middle of an event, such as with `stop this script`. Another then goes on with the queue. */
  private tidy(): void {
    if (!this.blocks.size && !this.functions.size) return;
    const targets = new Set(this.runtime.targets);
    for (const [key, queue] of this.blocks) {
      for (const worker of [...queue.workers]) {
        const thread = worker.thread as Thread;
        if (thread.status !== DONE && !thread.isKilled) continue;
        this.waits.delete(thread);
        queue.done(worker);
      }
      if (targets.has(queue.target) && queue.target.blocks.getBlock(queue.blockId)) queue.fill();
      else {
        queue.clear();
        this.blocks.delete(key);
      }
    }
    for (const [key, {queue}] of this.handlers) if (!targets.has(queue.target)) this.handlers.delete(key);
    for (const queue of this.functions) {
      if (targets.has(queue.target)) continue;
      queue.over = true;
      queue.clear();
    }
    const kept = new Set([...this.handlers.values()].map(({queue}) => queue));
    for (const queue of this.functions) if (queue.idle && !kept.has(queue)) this.functions.delete(queue);
  }

  private reset(): void {
    for (const queue of this.functions) queue.over = true;
    for (const queue of [...this.blocks.values(), ...this.functions]) queue.clear();
    this.blocks.clear();
    this.handlers.clear();
    this.functions.clear();
    this.waits.clear();
  }

  private attempt<T>(run: (texts: EventTexts) => T): T | undefined {
    try {
      const result = run(eventTexts(this.host.inJapanese()));
      this.failure = '';
      return result;
    } catch (error) {
      this.fail(error);
      return undefined;
    }
  }

  private fail(error: unknown): void {
    this.failure = error instanceof Error ? error.message : String(error);
    console.warn(`Named Values: ${this.failure}`);
  }
}

const atLeastOne = (limit: number) => Math.max(1, Math.floor(limit) || 1);
const handlerKey = (target: EventTarget, symbolId: string, name: string) => JSON.stringify([target.id, symbolId, name]);

function deliver(event: EventObject, finished?: () => void): Delivery {
  return {event, finish: () => finished?.()};
}

/** The part at a path such as `items[0].name`. A leading `$` stands for the whole. */
function valueAt(value: unknown, path: string): unknown {
  let at = value;
  for (const [, key, index, quoted] of path.trim().replace(/^\$/, '').matchAll(/([^.[\]]+)|\[(\d+)\]|\["((?:[^"\\]|\\.)*)"\]/g)) {
    const name = quoted === undefined ? key ?? index! : JSON.parse(`"${quoted}"`) as string;
    if (typeof at !== 'object' || at === null || !Object.prototype.propertyIsEnumerable.call(at, name)) return undefined;
    at = (at as Record<string, unknown>)[name];
  }
  return at;
}
