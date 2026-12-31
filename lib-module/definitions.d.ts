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
        variables?: Record<string, {
            type?: string;
            value?: unknown;
        } | undefined>;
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
    /** The schema declared for the items of a list. Undefined without a declaration. */
    schemaOfList(targetId: string, listId: string): ListDeclaration | undefined;
    /** How the project says a list holds objects and arrays. */
    storageOfList(targetId: string, listId: string): ListStorage | undefined;
    /** Whether a block of the project makes or keeps objects and arrays as they are. */
    usesValues(): boolean;
}
/** As JSON text, or as the objects and arrays themselves. */
export type ListStorage = 'json-text' | 'native';
/** What a project declares for the items of one list. */
export interface ListDeclaration {
    /** The schema as the block names it: a `define schema` name or JSON text. Empty when it is known only when running. */
    readonly text: string;
    readonly targetId: string;
    readonly blockId: string;
    readonly schema?: Readonly<Record<string, unknown>>;
    /** Why there is no schema. Without either, the Named Functions extension that reads schemas is missing. */
    readonly error?: string;
}
/** The choices in a text: trimmed, without empty or repeated ones. */
export declare function splitChoices(text: string, separator: string): string[];
/**
 * Where the Named Functions extension offers the value of the function that its `function` block names, so
 * that a constant can hold it. The block itself only works while the project runs.
 */
export declare const FUNCTION_VALUES_PORT: unique symbol;
/** Where the Named Functions extension offers the JSON Schema that a name or JSON text stands for. */
export declare const SCHEMAS_PORT: unique symbol;
/** `opcodeOf` turns an opcode of this extension into the one its blocks have in the project. */
export declare function readDefinitions(runtime: ProjectRuntime, opcodeOf: (opcode: string) => string, 
/** The value of a constant made in the editor, by what the menu of its block has. */
constantOf?: (menuValue: unknown) => string | undefined): Definitions;
