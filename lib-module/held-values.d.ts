/**
 * Objects and arrays that a list or a variable holds as they are, instead of as JSON text.
 *
 * The blocks of Scratch turn a value into text to join, compare and look for it. For an object that is
 * `[object Object]`, so that all objects are equal. A value held here is its JSON instead. That is not saved with the
 * project, so it is added again after loading.
 */
type Json = null | boolean | number | string | Json[] | {
    [key: string]: Json;
};
/** The same value, as a list may hold it. It is frozen, because clones and other lists share it. */
export declare function holdValue(value: unknown): unknown;
/** The value that JSON text stands for. Undefined when it cannot be read as it is written. */
export declare function readValue(text: string): Json | undefined;
interface Variable {
    type?: string;
    value?: unknown;
}
export interface HoldingRuntime {
    targets: readonly {
        id: string;
        variables?: Record<string, Variable | undefined>;
    }[];
    on(event: string, listener: () => void): unknown;
}
/**
 * Keeps the values of a project held. The project is looked through before the scripts of a frame run, and only after
 * it changed. Right after loading, everything is held. Later that is only so for the lists that the project says hold
 * values, since anything else may belong to another extension. Such a list may also get other items without the project
 * changing, for example from the same project in another tab. That gives it another array, which is looked at each frame.
 */
export declare function keepHeld(runtime: HoldingRuntime, project: {
    usesValues(): boolean;
    holdsValues(targetId: string, listId: string): boolean;
}): void;
export {};
