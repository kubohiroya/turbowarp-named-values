export interface ScopeBlock {
    id: string;
    opcode: string;
    parent?: string | null;
    inputs: Record<string, {
        block: string | null;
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
export declare class Scopes {
    private readonly opcode;
    private readonly undeclared;
    private readonly threads;
    private readonly chains;
    constructor(opcode: string, undeclared: (name: string) => void);
    /** The `scope` block: it runs once before its blocks, and once after them. */
    run(args: Record<string, unknown>, util: ScopeUtility): void;
    get(name: string, util: ScopeUtility): unknown;
    update(name: string, util: ScopeUtility, next: (value: unknown) => unknown): void;
    private find;
    private entriesOf;
    /** The scopes around the block that runs, from the inside out. The first values of a scope are outside it. */
    private chainOf;
}
export {};
