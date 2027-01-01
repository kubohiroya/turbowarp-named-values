import type { DefinitionStore, OwnedDefinition } from './definition-store.js';
import { type IconName } from '@kubohiroya/turbowarp-runtime-adapter/block-editor';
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
type Child = Node | string;
export declare function make<K extends keyof HTMLElementTagNameMap>(document: Document, tag: K, set?: Partial<HTMLElementTagNameMap[K]>, ...children: Child[]): HTMLElementTagNameMap[K];
/** A dialog that takes its content again and again, so that steps do not lie over each other. */
export declare class Dialog {
    readonly document: Document;
    private readonly element;
    private readonly style;
    constructor(document: Document);
    show(title: string, ...children: Child[]): void;
    close(): void;
}
export declare function openMakeDialog(options: DialogOptions, onMade: (definition: OwnedDefinition) => void, firstUse?: string): void;
export declare function openManageDialog(options: DialogOptions): void;
export declare const note: (document: Document, text: string) => HTMLParagraphElement;
export {};
