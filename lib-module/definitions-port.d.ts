import type { DefinitionStore, OwnedDefinition } from './definition-store.js';
/** Where another extension finds, on the VM's runtime, the symbols of the project. */
export declare const SYMBOLS_PORT: unique symbol;
export interface SymbolsPort {
    /**
     * Declares a menu that holds a symbol, for one use such as `event` or for any. The menu then opens by sprite, and
     * its blocks follow a rename and count as uses. `opcode` is the one saved in the project.
     */
    registerMenu(menu: {
        opcode: string;
        field: string;
        use?: string;
    }): void;
    /** The items for such a menu. */
    menuItems(targetId: string, use?: string): {
        text: string;
        value: string;
    }[];
    /** The symbol that a value of a menu or of the `symbol` block stands for. */
    resolve(value: unknown): OwnedDefinition | undefined;
    /** The value of a symbol in scripts. */
    valueOf(id: string): string;
    onChange(listener: () => void): () => void;
}
export declare function offerSymbols(runtime: object, store: DefinitionStore, parts: {
    menuItems: SymbolsPort['menuItems'];
    resolve: SymbolsPort['resolve'];
}): void;
