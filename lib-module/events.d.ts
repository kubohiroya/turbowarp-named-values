/**
 * Sends events from one script to others. An event is an object that all its receivers share, and what kind it is follows
 * from a symbol. The receivers are the `when event` blocks of all sprites and clones, and functions that scripts added.
 */
import type { Lookup, OwnedDefinition } from './definition-store.js';
import type { SymbolProblem } from './definitions-port.js';
interface EventBlock {
    opcode: string;
    fields: Record<string, {
        value?: unknown;
    } | undefined>;
}
export interface EventTarget {
    id: string;
    getName(): string;
    blocks: {
        getScripts(): string[];
        getBlock(id: string): EventBlock | undefined;
        /** The VM makes this object again whenever a block changes. */
        _cache?: {
            inputs?: object;
        };
    };
}
interface Thread {
    status?: number;
    isKilled?: boolean;
}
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
export declare class Events {
    private readonly runtime;
    private readonly host;
    private readonly blocks;
    private readonly handlers;
    /** Also those of handlers that were removed while they had something to do. */
    private readonly functions;
    private readonly workers;
    private readonly events;
    private readonly waits;
    private readonly found;
    private readonly shown;
    private failure;
    private lastId;
    constructor(runtime: EventRuntime, host: EventsHost);
    get lastError(): string;
    /** The `when event` block. Only a thread that an event started has something to do. */
    receive(limit: number, util: Pick<EventUtility, 'thread' | 'startBranch'>): void;
    /** A part of the data that came with the event. Empty text for what is not there. */
    read(path: string, thread: object): unknown;
    keep(name: string, { thread, target }: EventUtility): void;
    send(event: unknown, dataName: string, util: EventUtility): Promise<void> | undefined;
    sendAndWait(event: unknown, dataName: string, util: EventUtility): Promise<void> | undefined;
    addHandler(event: unknown, name: string, callee: string, options: {
        limit: number;
        once: boolean;
    }, target: EventTarget): void;
    removeHandler(event: unknown, name: string, target: EventTarget): void;
    /** The function gets the event as its first argument, whatever the name. It may also take none. */
    private call;
    private eventSymbol;
    private make;
    /** The queues that get an event sent now. `check` can refuse before a handler for one event is used up. */
    private receivers;
    /** The `when event` blocks of a sprite, by event. Clones have the blocks of their sprite. */
    private blocksFor;
    private start;
    private wait;
    private drop;
    /** A script can end in the middle of an event, such as with `stop this script`. Another then goes on with the queue. */
    private tidy;
    private reset;
    private attempt;
    private fail;
}
export {};
