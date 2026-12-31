import { type MenuItem } from './definition-menu.js';
import { type StoreRuntime } from './definition-store.js';
import type { ScratchApi } from './runtime-api.js';
export interface EditedRuntime extends StoreRuntime {
    getEditingTarget?(): {
        id: string;
    } | null | undefined;
    extensionManager?: {
        refreshBlocks?(id?: string): Promise<unknown> | undefined;
    };
}
/** Everything about symbols that the extension and the editor need: the definitions, their menus and dialogs. */
export declare class SymbolTools {
    private readonly scratch;
    private readonly runtime;
    private readonly extensionId;
    private readonly isJapanese;
    private readonly store;
    private blockly;
    /** The one that the palette offers, since the last one made is likely the next one used. */
    private latest;
    private editing;
    private shown;
    private check;
    private refresh;
    private refreshPalette;
    constructor(scratch: ScratchApi, runtime: EditedRuntime, extensionId: string, isJapanese: () => boolean);
    /** Declares a menu of this extension's own blocks. */
    registerMenu(opcode: string, field: string): void;
    menu(): MenuItem[];
    /** What a new block from the palette has. Undefined when the edited sprite has none to offer. */
    paletteValue(): string | undefined;
    /** The value in scripts of what a menu has. It is the same with and without a definition. */
    valueOf(menuValue: unknown): string;
    nameOf(value: unknown): string;
    openMake(): void;
    openManage(): void;
    buttonTexts(): {
        make: string;
        manage: string;
    };
    private resolve;
    private texts;
    private menuTexts;
    private editedId;
    private withOptions;
    private attach;
    private step;
}
