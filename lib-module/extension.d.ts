import { type InspectorConstant, type ListDeclaration, type ListStorage } from './definitions.js';
import type { ScratchApi, TurboWarpExtension } from './runtime-api.js';
import { type EventUtility } from './events.js';
import { type ScopeUtility } from './scopes.js';
type Args = Record<string, unknown>;
type MenuItem = {
    text: string;
    value: string;
};
export declare class NamedValuesExtension implements TurboWarpExtension {
    private readonly scratch;
    private readonly definitions;
    private readonly made;
    private readonly scopes;
    private readonly events;
    private readonly states;
    private shapesReceivers;
    private readonly opcodeOf;
    constructor(scratch: ScratchApi);
    getInfo(): Record<string, unknown>;
    defineConstant(): void;
    defineChoices(): void;
    declareVariable(): void;
    declareList(): void;
    holdList(): void;
    symbolConstant(args: Args): string;
    constant(args: Args): string;
    choice(args: Args): string;
    isChoice(args: Args): boolean;
    choiceAt(args: Args): string;
    choiceCount(args: Args): number;
    jsonValue(args: Args): unknown;
    symbol(args: Args): string;
    symbolName(args: Args): string;
    scope(args: Args, util: ScopeUtility): void;
    scopeVariable(args: Args, util: ScopeUtility): unknown;
    setScopeVariable(args: Args, util: ScopeUtility): void;
    changeScopeVariable(args: Args, util: ScopeUtility): void;
    whenEvent(args: Args, util: EventUtility): void;
    eventData(args: Args, util: EventUtility): unknown;
    keepEvent(args: Args, util: EventUtility): void;
    sendEvent(args: Args, util: EventUtility): Promise<void> | undefined;
    sendEventAndWait(args: Args, util: EventUtility): Promise<void> | undefined;
    addEventHandler(args: Args, util: EventUtility): void;
    removeEventHandler(args: Args, util: EventUtility): void;
    lastEventError(): string;
    captureState(args: Args): string;
    restoreState(args: Args): void;
    restorePrepared(args: Args): void;
    /** The green flag does this. Here it is for a click on the block. */
    restoreAtFlag(args: Args): void;
    recordState(args: Args): void;
    isRecorded(args: Args): boolean;
    didLastState(): boolean;
    lastStateProblem(): string;
    /** For the button in the palette. */
    makeState(): void;
    /** For the button in the palette. */
    makeRecord(): void;
    /** For the button in the palette. */
    manageStates(): void;
    /** For the button in the palette. */
    chooseTransient(): void;
    /** For the button in the palette. */
    makeEvent(): void;
    /** For the button in the palette. */
    makeSymbol(): void;
    /** For the button in the palette. */
    manageSymbols(): void;
    /** For the button in the palette. */
    makeConstant(): void;
    /** For the button in the palette. */
    manageConstants(): void;
    /** TurboWarp Plus Editor lists these in its Properties panel. */
    getInspectorConstants(): InspectorConstant[];
    /** TurboWarp Plus Editor shows a list as a table with this. Asked often, so the answer is the same object until it changes. */
    getListDeclaration(targetId: string, listId: string): ListDeclaration | undefined;
    /** TurboWarp Plus Editor follows this when it edits a list. Undefined when the project does not say. */
    getListStorage(targetId: string, listId: string): ListStorage | undefined;
    storageMenu(): MenuItem[];
    constantMenu(): MenuItem[];
    choiceSetMenu(): MenuItem[];
    choiceMenu(): MenuItem[];
    symbolMenu(): MenuItem[];
    eventMenu(): MenuItem[];
    eventTimesMenu(): MenuItem[];
    stateMenu(): MenuItem[];
    /** Records end with the green flag, so its block has only what is in the project. */
    preparedMenu(): MenuItem[];
    recordMenu(): MenuItem[];
    whoMenu(): MenuItem[];
    /** The editor fills the menu from the scopes around each block. */
    scopeVariableMenu(): MenuItem[];
    symbolConstantMenu(): MenuItem[];
    private buttons;
    private stateItems;
    private stateOptions;
    /** The marks are on variables, which do not show them, so the palette tells which there are. */
    private stateButtons;
    private recordButton;
    private eventButton;
    /** The block needs its first variable, which only XML can give it. */
    private scopeInPalette;
    /** Tells when a named constant is the right one. The other kind is safer, and comes first. */
    private namedConstantLabel;
    private choiceItems;
    private choicesOf;
    /** A menu must have an item, so one without definitions says so. */
    private menu;
    private text;
    private isJapanese;
    private toScratchBlock;
}
export {};
