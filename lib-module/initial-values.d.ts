export type VariableType = '' | 'list';
export interface InitialValue {
    id: string;
    name: string;
    type: VariableType;
    value: unknown;
}
export interface Variable {
    id: string;
    name: string;
    type: string;
    value: unknown;
    isCloud?: boolean;
    _monitorUpToDate?: boolean;
}
export interface MarkerBlock {
    id: string;
    opcode: string;
    x?: number;
    y?: number;
    mutation?: {
        tagName: string;
        children: unknown[];
        [name: string]: unknown;
    };
}
export interface VariablesTarget {
    id: string;
    isOriginal?: boolean;
    isStage?: boolean;
    getName(): string;
    variables: Record<string, Variable | undefined>;
    blocks: {
        _blocks: Record<string, MarkerBlock | undefined>;
        /** The VM makes these anew whenever the blocks change. */
        _cache?: {
            inputs?: object;
        };
        getScripts(): string[];
        createBlock(block: object): void;
        deleteBlock(id: string): void;
        resetCache(): void;
    };
}
export interface VariablesRuntime {
    targets: readonly VariablesTarget[];
    on(event: string, listener: () => void): unknown;
    emitProjectChanged?(): void;
}
export declare const readValues: (text: unknown) => InitialValue[];
export declare const writeValues: (entries: readonly InitialValue[]) => string;
/** Cloud variables are shared with others, so a green flag must not change them. */
export declare const canReset: (variable: Variable | undefined) => variable is Variable & {
    type: VariableType;
};
/** By id. The variables of a duplicated or imported sprite have new ids, so then by name. */
export declare function variableOf(target: VariablesTarget, { id, name, type }: InitialValue): Variable | undefined;
/** The same with the present ids and names. After a duplicate has its new ids, a rename does not lose the variable. */
export declare function upToDate(target: VariablesTarget, text: unknown): string;
export declare class InitialValues {
    private readonly runtime;
    readonly opcode: string;
    private changed;
    private readonly found;
    constructor(runtime: VariablesRuntime, opcode: string);
    /** The blocks of a target that have initial values. The dialog makes one, but blocks can be copied. */
    markers({ blocks }: VariablesTarget): MarkerBlock[];
    /** The first block that has a variable counts. */
    of(target: VariablesTarget): Map<Variable, unknown>;
    /** A clone has the blocks of its sprite and variables of its own. */
    reset(target: VariablesTarget): void;
    resetIn(scope: string, target: VariablesTarget): void;
    /** Saves the values for a target that the editor does not show. */
    save(target: VariablesTarget, entries: readonly InitialValue[]): void;
}
/** Where a new block does not lie over a script. */
export declare function placeAbove(places: readonly ({
    x?: number;
    y?: number;
} | undefined)[]): {
    x: number;
    y: number;
};
