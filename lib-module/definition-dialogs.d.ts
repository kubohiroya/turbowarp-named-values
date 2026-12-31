import type { DefinitionStore, OwnedDefinition } from './definition-store.js';
import { type IconName } from './icons.js';
import type { SymbolTexts } from './symbol-texts.js';
export interface Choice {
    value: string;
    label: string;
    icon: IconName;
}
export interface DialogOptions {
    store: DefinitionStore;
    kind: string;
    texts: SymbolTexts;
    /** The uses to choose from, and their labels. The first is chosen at the start. */
    uses: readonly Choice[];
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
