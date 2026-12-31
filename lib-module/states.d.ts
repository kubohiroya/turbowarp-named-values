/**
 * The state of the stage or of a sprite, as text: its variables and lists, position and looks, and all its clones.
 * It is like an object whose fields are saved: a variable that is marked as transient is left out, and stays as it is
 * when a state is put back. Scope variables are never part of it, so they are the place for the text itself.
 */
import { type DefinitionStore, type OwnedDefinition } from './definition-store.js';
import type { StateTexts } from './state-texts.js';
export declare const STATE_KIND = "state";
export declare const PROJECT = "_project_";
export declare const STAGE = "_stage_";
/** The use of a name for a state that scripts record while the project runs. It has no value in the project. */
export declare const RECORD_USE = "_record_";
export interface Variable {
    id: string;
    name: string;
    type: string;
    value: unknown;
    isCloud?: boolean;
    _monitorUpToDate?: boolean;
}
interface StateBlock {
    opcode: string;
    fields?: Record<string, {
        value: unknown;
    } | undefined>;
}
export interface StateTarget {
    id: string;
    isOriginal?: boolean;
    isStage?: boolean;
    sprite: object;
    getName(): string;
    variables: Record<string, Variable | undefined>;
    extensionStorage?: Record<string, unknown>;
    blocks: {
        _blocks: Record<string, StateBlock | undefined>;
        resetCache?(): void;
    };
    x: number;
    y: number;
    direction: number;
    size: number;
    visible: boolean;
    draggable: boolean;
    rotationStyle: string;
    currentCostume: number;
    volume: number;
    tempo?: number;
    effects: Record<string, number>;
    getCostumes(): {
        name: string;
        assetId?: string;
    }[];
    getLayerOrder(): number | null;
    setCostume(index: number): void;
    setRotationStyle(style: string): void;
    setDirection(direction: number): void;
    setSize(size: number): void;
    setXY(x: number, y: number, force: boolean): void;
    setVisible(visible: boolean): void;
    setDraggable(draggable: boolean): void;
    setEffect(name: string, value: number): void;
    goToFront(): void;
    makeClone(): StateTarget | null;
    updateAllDrawableProperties?(): void;
    dispose?(): void;
}
export interface StateRuntime {
    targets: StateTarget[];
    runtimeOptions?: {
        maxClones?: number;
    };
    changeCloneCounter?(by: number): void;
    on(event: string, listener: () => void): unknown;
    addTarget(target: StateTarget): void;
    disposeTarget(target: StateTarget): void;
    stopForTarget(target: StateTarget): void;
    startHats(opcode: string, fields: null, target: StateTarget): unknown;
    requestTargetsUpdate?(target: StateTarget): void;
    emitProjectChanged?(): void;
    ext_scratch3_sound?: {
        _syncEffectsForTarget?(target: StateTarget): void;
    };
}
type Values = Record<string, unknown>;
type Part = 'variables' | 'lists';
/** What a clone has of its own, as the sprite has. Numbers are as `encode` makes them. */
interface SavedBody extends Record<Part, Values> {
    x?: unknown;
    y?: unknown;
    direction?: unknown;
    size?: unknown;
    volume?: unknown;
    tempo?: unknown;
    visible?: boolean;
    draggable?: boolean;
    rotationStyle?: string;
    effects?: Values;
    costume?: string;
    /** Of its picture, to find a costume that was renamed. */
    costumeId?: string;
    /** Where it is among all sprites and clones, counted from the back. */
    order?: number;
}
interface SavedTarget extends SavedBody {
    name: string;
    isStage: boolean;
    /** By name, as the values are. */
    ids: Record<Part, Values>;
    clones?: SavedBody[];
}
/** `newer` when a later version of this extension wrote it. */
export declare function readState(text: unknown): SavedTarget[] | 'newer' | undefined;
export declare function countState(text: unknown): {
    variables: number;
    sprites: number;
    clones: number;
};
export interface StateOptions {
    store: DefinitionStore;
    storageKey: string;
    /** The opcodes in the project. */
    atFlag: string;
    whenCloneRestored: string;
    /** The opcodes of blocks whose field WHO names a sprite. */
    who: ReadonlySet<string>;
    texts(): StateTexts;
    /** Called when blocks show something that changed: a name in a menu, or only the marks in the palette. */
    onChange(what: 'names' | 'marks'): void;
}
export declare class States {
    private readonly runtime;
    private readonly options;
    /** Why the last state was not taken or put back, or what of it did not match. */
    lastProblem: string;
    /** False when nothing was taken or put back. What did not match is a problem, but the rest was done. */
    lastWorked: boolean;
    private names;
    /** The clones of these sprites have yet to come back. */
    private readonly pending;
    /** To undo it all when something fails, until the clones are back. */
    private before;
    private layersBefore;
    private problems;
    /** By the id of their names. They end with the run, and are never saved. */
    private readonly records;
    constructor(runtime: StateRuntime, options: StateOptions);
    originals(): StateTarget[];
    /** What `who` in a menu stands for. */
    private chosen;
    variables(target: StateTarget): Variable[];
    /** The names of all marked ones, to show them. */
    transientNames(): string[];
    isTransient(target: StateTarget, id: string): boolean;
    /** The mark is with the sprite, so it goes along when the sprite is saved in a file. */
    setTransient(target: StateTarget, ids: readonly string[], on: boolean): void;
    private marks;
    /** From the back. */
    private layers;
    /** Empty when there is no such sprite. */
    capture(who: string): string;
    private clonesOf;
    /** Which target is which saved one: by the ids of its variables, as sprites can be renamed, and then by name. */
    private match;
    /** `value` is what a menu of prepared states has. */
    restorePrepared(value: unknown): void;
    /** Reads and checks all before it changes any. Undefined stands for a state that is not defined. */
    restore(text: string | undefined): void;
    private preparedText;
    private definition;
    /** Keeps the present state under a name. One that cannot be taken leaves the earlier one. */
    record(who: string, menuValue: unknown): void;
    isRecorded(menuValue: unknown): boolean;
    private begin;
    /** The stage and sprites themselves. Of two states with the same sprite, the later one counts. False when it failed and all was undone. */
    private putBack;
    private remember;
    /** All or nothing: when something fails, also in another extension that is told of a new clone, everything is as it was. */
    private attempt;
    private undo;
    /** The clones, and what is in front of what. */
    private finish;
    private tell;
    private apply;
    /** The sprite that a state of one sprite is of. */
    spriteOf(text: unknown): string | undefined;
    /** What to tell about a prepared state: the names of what differs from now, and of sprites whose clones would do nothing. */
    review({ use, value }: Pick<OwnedDefinition, 'use' | 'value'>): {
        different: string[];
        still: string[];
    };
    prepared(): OwnedDefinition[];
    /** The names for states that scripts record. */
    recordNames(): OwnedDefinition[];
    /**
     * The VM renames sprites only in the menus of its own blocks, and duplicates them without what extensions store.
     * It has no event for a duplicate, so this is called with every frame.
     */
    private followSprites;
    /** A copy has other ids, and the name of its sprite with another number. */
    private copyMarks;
}
export {};
