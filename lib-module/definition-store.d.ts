/**
 * Definitions that are made in the editor, not by blocks: each has an id of its own, a name to show, the sprite or
 * stage that it belongs to, and whether other sprites are offered it. They are data of the project, so they are there
 * before any script runs. A block refers to one by its id; the name goes along only to tell what a lost one was.
 *
 * What a definition stands for depends on its kind. This part knows nothing about that.
 */
export type DefinitionScope = 'global' | 'sprite';
export interface Definition {
    readonly id: string;
    readonly kind: string;
    readonly name: string;
    readonly scope: DefinitionScope;
    /** What it is for, when a kind has several uses. */
    readonly use: string;
    /** Only for a kind that has one. */
    readonly value?: string;
}
export interface OwnedDefinition extends Definition {
    readonly ownerId: string;
    /** Undefined for the stage. */
    readonly ownerName: string | undefined;
}
interface StoreBlock {
    opcode: string;
    fields?: Record<string, {
        value: unknown;
    } | undefined>;
}
export interface StoreTarget {
    id: string;
    isOriginal?: boolean;
    isStage?: boolean;
    getName?(): string;
    extensionStorage?: Record<string, unknown>;
    blocks: {
        _blocks: Record<string, StoreBlock | undefined>;
        resetCache?(): void;
    };
    /** Shared with the clones. The VM has the original first. */
    sprite?: object;
}
export interface StoreRuntime {
    targets: readonly StoreTarget[];
    on(event: string, listener: () => void): unknown;
    emitProjectChanged?(): void;
}
/** A menu of a block that holds a definition. `opcode` is the one in the project, with the extension id. */
export interface DefinitionField {
    readonly opcode: string;
    readonly field: string;
    readonly kind: string;
    /** Undefined when it holds definitions of any use. */
    readonly use: string | undefined;
}
/** The blocks that refer to one id. */
export interface DefinitionUse {
    readonly id: string;
    readonly name: string;
    readonly kind: string;
    /** What the blocks need it for; undefined when none tells. */
    readonly use: string | undefined;
    readonly places: readonly {
        readonly targetId: string;
        readonly blockId: string;
        readonly field: string;
    }[];
}
/** Why a script cannot use what a value stands for. */
export type LookupProblem = 'NO_TARGET' | 'NOT_FOUND' | 'OUT_OF_SCOPE' | 'WRONG_USE';
export type Lookup<Problem extends string = LookupProblem> = {
    readonly ok: true;
    readonly value: OwnedDefinition;
} | {
    readonly ok: false;
    readonly code: Problem;
};
export type NameProblem = 'empty' | 'taken';
export interface NewDefinition {
    kind: string;
    name: string;
    scope: DefinitionScope;
    use: string;
    value?: string;
}
/** The sprite or stage whose blocks a target runs. Undefined for a clone that the VM no longer has one for. */
/** What a menu saves: the id, and the name for when the definition is not there. */
export declare const menuValue: ({ id, name }: Pick<Definition, "id" | "name">) => string;
export declare function readMenuValue(value: unknown): {
    id: string;
    name: string;
} | undefined;
export declare class DefinitionStore {
    private readonly runtime;
    /** Where a target keeps them. The VM saves only what is under the id of an extension that the project uses. */
    private readonly storageKey;
    /** The use of a definition that is made again when no block tells it. */
    private readonly defaultUse;
    /** Kinds with a value. One that is missing cannot be made again without asking for its value. */
    private readonly valueKinds;
    private readonly newId;
    private readonly fields;
    private readonly listeners;
    private index;
    private uses;
    /** The sprites that were there at the last check. Undefined while a project is being loaded. */
    private known;
    /** The targets by id, and the list of the VM that they were read from. */
    private readonly byId;
    private listed;
    private listedCount;
    constructor(runtime: StoreRuntime, 
    /** Where a target keeps them. The VM saves only what is under the id of an extension that the project uses. */
    storageKey: string, 
    /** The use of a definition that is made again when no block tells it. */
    defaultUse: string, 
    /** Kinds with a value. One that is missing cannot be made again without asking for its value. */
    valueKinds?: ReadonlySet<string>, newId?: () => string);
    /** Tells the store which menus hold definitions, so that it can count, rename and repair what they refer to. */
    registerField(field: DefinitionField): void;
    fieldFor(opcode: string, field: string): DefinitionField | undefined;
    /** Called after a definition was made, changed or removed, also by a repair. */
    onChange(listener: () => void): () => void;
    /** All definitions: those of the stage, then sprite by sprite. */
    all(): OwnedDefinition[];
    find(id: string): OwnedDefinition | undefined;
    /** What the menus of a sprite or the stage offer: its own ones, and the global ones of the others. */
    visibleTo(targetId: string, kind: string, use?: string): OwnedDefinition[];
    /**
     * The definition with this id, when a script of the target may use it: by the same rules as the menus, but also for an
     * id from a variable or a function. A clone has those of its original. The id alone decides, never the name.
     */
    usableBy(targetId: string, id: string, kind: string, use?: string): Lookup;
    /** A name is unique among the definitions of one kind in one sprite or the stage. */
    nameProblem(ownerId: string, kind: string, name: string, exceptId?: string): NameProblem | undefined;
    create(ownerId: string, { kind, name, scope, use, value }: NewDefinition): OwnedDefinition;
    /** The id stays, so blocks and values that were kept still mean the same definition. */
    update(id: string, { name, value }: {
        name: string;
        value?: string | undefined;
    }): void;
    /** Blocks that refer to it stay, and do so without a definition. */
    remove(id: string): void;
    /** What blocks refer to without a definition, such as after its sprite was deleted. */
    missing(): DefinitionUse[];
    /** What blocks show for each definition that they refer to: its name and its owner's, or nothing when missing. */
    shownNames(): Map<string, string>;
    /** Defines a missing one again, on the stage, under the id that the blocks have. */
    restore(id: string, details?: {
        name?: string;
        value?: string | undefined;
    }): OwnedDefinition;
    stageId(): string | undefined;
    /** The values that menus have for one id: the name in them can differ while it is missing. */
    savedValues({ places }: DefinitionUse): string[];
    /** The blocks that refer to a definition. */
    placesOf(id: string): DefinitionUse['places'];
    /**
     * Puts the definitions right after sprites or blocks came from elsewhere, as the VM does for variables:
     *
     * - The VM duplicates a sprite without what extensions store in it, and blocks can be dragged to another sprite.
     *   A sprite whose blocks refer to a definition only for another sprite gets one of its own.
     * - The same sprite file can be added twice. The later sprite gets new ids for the definitions only for it. Of a
     *   global one there is only one, so the later sprite uses that of the earlier, as a duplicate does.
     * - A sprite that was added can refer to definitions of the project it comes from. They are made on the stage,
     *   except those with a value, which nobody here knows.
     * - Blocks that were kept elsewhere can have an old name.
     *
     * Returns whether blocks were changed.
     */
    reconcile(): boolean;
    /** Whether sprites were added or removed since the last `reconcile`. Cheap enough to ask at every frame. */
    targetsChanged(): boolean;
    private renewRepeated;
    private giveOwn;
    private restoreFor;
    private restoreOnStage;
    private read;
    private references;
    /** Makes blocks refer to a definition. Returns whether any did not already. */
    private point;
    /**
     * A clone too. Scripts ask for each event they send, so the list is not read again while it is the same: the VM makes
     * a new one to remove a target, and adds at the end.
     */
    private target;
    private originals;
    private original;
    /** Also what this version cannot read, so that it is not lost when the project is saved. */
    private stored;
    private write;
    private add;
    private freeName;
    private require;
    private requireName;
    private forget;
    private changed;
}
export {};
