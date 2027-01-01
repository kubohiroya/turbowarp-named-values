import { type MenuItem } from './definition-menu.js';
import { DefinitionStore, type Lookup, type OwnedDefinition, type StoreRuntime } from './definition-store.js';
import { type SymbolProblem } from './definitions-port.js';
import type { ScratchApi } from './runtime-api.js';
import { CONSTANT_KIND } from './constants.js';
import { SYMBOL_KIND } from './symbols.js';
export interface EditedRuntime extends StoreRuntime {
    getEditingTarget?(): {
        id: string;
    } | null | undefined;
    extensionManager?: {
        refreshBlocks?(id?: string): Promise<unknown> | undefined;
    };
}
type Kind = typeof SYMBOL_KIND | typeof CONSTANT_KIND;
/** What the extension and the editor need for the definitions that are made in dialogs: their menus, values and dialogs. */
export declare class DefinitionTools {
    private readonly scratch;
    private readonly runtime;
    private readonly extensionId;
    private readonly isJapanese;
    readonly store: DefinitionStore;
    private blockly;
    /** The one that the palette offers, since the last one made is likely the next one used. */
    private readonly latest;
    private editing;
    private shown;
    private check;
    private refresh;
    private refreshPalette;
    constructor(scratch: ScratchApi, runtime: EditedRuntime, extensionId: string, isJapanese: () => boolean);
    /** Declares a menu of this extension's own blocks. */
    registerMenu(kind: Kind, opcode: string, field: string, use?: string): void;
    menu(kind: Kind, use?: string): MenuItem[];
    /** What a new block from the palette has. Undefined when the edited sprite has none to offer. */
    paletteValue(kind: Kind, use?: string): string | undefined;
    /** The value of the constant that a menu has. Undefined without a definition. */
    constant(menuValue: unknown): string | undefined;
    /** The constants, with the number of blocks that read each. */
    constants(): {
        name: string;
        value: string;
        targetId: string;
        read: number;
    }[];
    /** The value in scripts of the symbol that a menu has. It is the same with and without a definition. */
    valueOf(menuValue: unknown): string;
    nameOf(value: unknown): string;
    /** With a use, the dialog has it chosen. */
    openMake(kind: Kind, use?: string): void;
    openManage(kind: Kind): void;
    buttonTexts(kind: Kind): {
        make: string;
        manage: string;
    };
    /** The id in the value of a menu or of a script, with and without a definition. */
    symbolId(value: unknown): string | undefined;
    symbol(value: unknown): OwnedDefinition | undefined;
    /** The one place that decides whether a script may use a symbol: for the event blocks here and for other extensions. */
    symbolFor(value: unknown, callerTargetId: string, use?: string): Lookup<SymbolProblem>;
    /** For when only what the palette tells has changed. */
    showPaletteAgain(): void;
    /** Has the blocks made again, for when their shape changed. */
    showAgain(): void;
    private texts;
    /** The VM shows the blocks of another sprite before it tells the runtime, so its own answer comes first. */
    private editedId;
    private withOptions;
    private attach;
    private step;
}
export {};
