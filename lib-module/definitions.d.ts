/**
 * What the definition blocks of a project say. They are read, never run: a constant or a set of choices is the same
 * everywhere in the project and at every moment, wherever its definition is placed.
 */
export interface ProjectBlock {
    opcode: string;
    fields: Record<string, {
        id?: string | null;
        value: unknown;
    } | undefined>;
    inputs: Record<string, {
        block: string | null;
    } | undefined>;
}
export interface ProjectRuntime {
    targets: readonly {
        id: string;
        isOriginal: boolean;
        blocks: {
            _blocks: Record<string, ProjectBlock | undefined>;
        };
    }[];
    on(event: string, listener: () => void): unknown;
}
/**
 * A constant as TurboWarp Plus Editor lists it among the variables of a sprite or the stage. The editor finds the
 * extension by its `getInspectorConstants`, so the shape is shared with its sprite panes.
 */
export interface InspectorConstant {
    name: string;
    value?: string;
    targetId: string;
    blockId: string;
    read: number;
}
export interface Definitions {
    /** Every constant with the block that defines it and the number of blocks that read it. */
    inspectConstants(): InspectorConstant[];
    constantNames(): string[];
    /** The value of a constant. Undefined without a definition that can be read before the project runs. */
    constant(name: string): string | undefined;
    choiceNames(): string[];
    /** The values of a set of choices. Undefined without a definition that can be read. */
    choices(name: string): readonly string[] | undefined;
    /** The declared choices of a variable, by the variable's id. */
    choicesOfVariable(variableId: string): readonly string[] | undefined;
}
/** The choices in a text: trimmed, without empty or repeated ones. */
export declare function splitChoices(text: string, separator: string): string[];
/**
 * Where the Named Functions extension offers the value of the function that its `function` block names, so
 * that a constant can hold it. The block itself only works while the project runs.
 */
export declare const FUNCTION_VALUES_PORT: unique symbol;
/** `opcodeOf` turns an opcode of this extension into the one its blocks have in the project. */
export declare function readDefinitions(runtime: ProjectRuntime, opcodeOf: (opcode: string) => string): Definitions;
