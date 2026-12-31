import type { DefinitionStore, OwnedDefinition } from './definition-store.js';
import { type IconName } from './icons.js';
import type { DefinitionTexts } from './definition-texts.js';
export interface Choice {
    value: string;
    label: string;
    icon: IconName;
}
export interface DialogOptions {
    store: DefinitionStore;
    kind: string;
    texts: DefinitionTexts;
    /** Whether this kind has a value. */
    hasValue: boolean;
    /** The uses to choose from. The first is chosen at the start. Empty for a kind that has one use only. */
    uses: readonly Choice[];
    /** The sprite or stage that is edited. */
    owner: {
        id: string;
        isStage: boolean;
        name: string;
    };
    document: Document;
}
export declare function openMakeDialog(options: DialogOptions, onMade: (definition: OwnedDefinition) => void, firstUse?: string): void;
export declare function openManageDialog(options: DialogOptions): void;
