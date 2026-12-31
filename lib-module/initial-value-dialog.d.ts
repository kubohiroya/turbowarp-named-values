import type { InitialValueTexts } from './initial-value-texts.js';
import { type InitialValue, type Variable, type VariablesTarget } from './initial-values.js';
/** What was typed. Only what a number looks like in Scratch is one, so `010` and `1e3` stay as they are. */
export declare const typedValue: (text: string) => string | number;
/** The values as the block shows them. */
export declare function describeValues(target: VariablesTarget, entries: readonly InitialValue[], texts: InitialValueTexts): string;
export interface InitialValueGroup {
    target: VariablesTarget;
    values: ReadonlyMap<Variable, unknown>;
}
export declare function openInitialValues({ document, texts, groups, chosen, onDone }: {
    document: Document;
    texts: InitialValueTexts;
    groups: readonly InitialValueGroup[];
    /** The id of the variable to start with. */
    chosen?: string | undefined;
    onDone(values: {
        target: VariablesTarget;
        entries: InitialValue[];
    }[]): void;
}): void;
