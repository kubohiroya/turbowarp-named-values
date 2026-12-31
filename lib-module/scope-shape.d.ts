/** What the editor and the running project share about a `scope` block. */
export interface ScopeVariable {
    /** The input that holds the first value. It stays the same when the variable is renamed. */
    id: string;
    name: string;
}
export declare const SCOPE_BODY = "SUBSTACK";
/** The end of the opcode of Named Functions' anonymous function, in a bundle as well. */
export declare const ANONYMOUS_FUNCTION = "_anonymousFunction";
export declare const isObject: (value: unknown) => value is Record<string, unknown>;
/** The variables that the mutation of a block saves, as two JSON lists. A broken one has none. */
export declare function readVariables(ids: unknown, names: unknown): ScopeVariable[];
export declare const writeVariables: (variables: readonly ScopeVariable[]) => {
    ids: string;
    names: string;
};
