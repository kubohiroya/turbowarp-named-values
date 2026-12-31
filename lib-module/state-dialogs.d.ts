import { Dialog } from './definition-dialogs.js';
import type { DefinitionStore } from './definition-store.js';
import type { StateTexts } from './state-texts.js';
import { type States } from './states.js';
interface Options {
    document: Document;
    texts: StateTexts;
    states: States;
    store: DefinitionStore;
}
export declare const whoItems: (states: States, texts: StateTexts) => {
    text: string;
    value: string;
}[];
export declare function openMakeState({ document, texts, states, store }: Options): void;
export declare function openMakeRecord({ document, texts, store }: Options): void;
export declare function openManageStates(options: Options, dialog?: Dialog): void;
export declare function openTransient({ document, texts, states }: Options): void;
interface MenuOption {
    text: string;
    enabled: boolean;
    callback(): void;
}
interface VariableBlock {
    getFieldValue(name: string): string | null;
    customContextMenu?: (this: VariableBlock, options: MenuOption[]) => void;
}
interface BlockDefinition {
    init(this: VariableBlock): void;
}
/** Adds the mark to the menu that a right-click on a variable opens. */
export declare function installTransientMenu(blocks: Record<string, BlockDefinition | undefined>, states: States, texts: () => StateTexts): void;
export {};
