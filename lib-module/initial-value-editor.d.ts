import type { InitialValueTexts } from './initial-value-texts.js';
import { type InitialValues, type VariablesTarget } from './initial-values.js';
interface EditorVm {
    editingTarget?: {
        id: string;
    } | null;
    on?(event: string, listener: () => void): unknown;
}
export declare class InitialValueEditor {
    private readonly values;
    private readonly targets;
    private readonly vm;
    private readonly texts;
    private blockly;
    private watched;
    constructor(values: InitialValues, targets: () => readonly VariablesTarget[], vm: EditorVm | undefined, texts: () => InitialValueTexts);
    /** `chosen` is the id of the variable to start with. */
    open(chosen?: string): void;
    /** Does nothing where ScratchBlocks does not have what this needs. */
    attach(given: unknown): void;
    private edited;
    private save;
    private show;
    private showAll;
    /** A block shows the present names of variables. The VM gets a new name from the same events. */
    private watch;
    private pencil;
    private marker;
    private variable;
}
export {};
