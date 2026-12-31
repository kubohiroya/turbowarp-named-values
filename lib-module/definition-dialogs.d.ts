import type { DefinitionStore, OwnedDefinition } from './definition-store.js';
import type { SymbolTexts } from './symbol-texts.js';
export interface DialogOptions {
    store: DefinitionStore;
    kind: string;
    texts: SymbolTexts;
    /** The uses to choose from, and their labels. The first is chosen at the start. */
    uses: readonly {
        value: string;
        label: string;
    }[];
    /** The sprite or stage that is edited. */
    owner: {
        id: string;
        isStage: boolean;
        name: string;
    };
    document: Document;
}
export declare function openMakeDialog(options: DialogOptions, onMade: (definition: OwnedDefinition) => void): void;
export declare function openManageDialog(options: DialogOptions): void;
