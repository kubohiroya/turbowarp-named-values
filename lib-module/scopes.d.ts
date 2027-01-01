export interface ScopeBlock {
    id: string;
    opcode: string;
    next?: string | null;
    parent?: string | null;
    inputs: Record<string, {
        block: string | null;
    } | undefined>;
    fields?: Record<string, {
        value?: unknown;
    } | undefined>;
    mutation?: {
        ids?: unknown;
        names?: unknown;
    };
}
interface Blocks {
    getBlock(id: string): ScopeBlock | undefined;
    /** The VM makes this object again whenever a block changes. */
    _cache?: {
        inputs?: object;
    };
}
interface Thread {
    target: {
        blocks: Blocks;
        runtime?: {
            sequencer?: {
                retireThread(thread: Thread): void;
            };
        };
    };
    blockContainer?: Blocks | null;
    isCompiled?: boolean;
    /** The custom blocks of a compiled script, by name. Each call looks its function up here. */
    procedures?: Record<string, (...args: unknown[]) => unknown> | null;
    stackFrames?: readonly {
        executionContext?: unknown;
    }[];
    peekStack(): string;
}
/** The part of the VM's BlockUtility that is used. */
export interface ScopeUtility {
    thread: Thread;
    stackFrame: {
        scopeDepth?: number;
    };
    startBranch(branch: number, isLoop: boolean): void;
}
export interface ScopeProblem {
    name: string;
    /** The variable is outside an anonymous function, and the function wants to change it. */
    readOnly: boolean;
}
export declare class Scopes {
    private readonly opcode;
    private readonly uses;
    private readonly report;
    private readonly threads;
    private readonly chains;
    /** `uses` are the opcodes of the blocks that name a variable in their field `NAME`. */
    constructor(opcode: string, uses: ReadonlySet<string>, report: (problem: ScopeProblem) => void);
    /** The `scope` block: it runs once before its blocks, and once after them. */
    run(args: Record<string, unknown>, util: ScopeUtility): void;
    get(name: string, { thread }: ScopeUtility): unknown;
    update(name: string, { thread }: ScopeUtility, next: (value: unknown) => unknown): void;
    /** The variables around an anonymous function that the blocks in it use, with their values now. */
    capture(functionId: string, thread: Thread): Record<string, unknown> | undefined;
    /** What these names mean at a block, with their values now. A name that no scope around the block has is left out. */
    read(names: readonly string[], blockId: string, thread: Thread): Record<string, unknown>;
    /** The values that a name means at a block. A copy cannot be changed. */
    private find;
    /** Going on would work with a value that nobody set. Only this script stops. */
    private stop;
    private entriesOf;
    /** The first values of a scope are outside it. */
    private chainOf;
}
export {};
