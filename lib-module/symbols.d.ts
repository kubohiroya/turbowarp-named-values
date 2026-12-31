/** A symbol is a definition with nothing but its identity: two are equal only when they are the same one. */
export declare const SYMBOL_KIND = "symbol";
export declare const GENERAL_USE = "general";
export declare const EVENT_USE = "event";
/** The value of a symbol in scripts. It has no name in it: a kept value must stay equal after a rename. */
export declare const symbolText: (id: string) => string;
/** The id in a symbol's value; undefined for any other value. */
export declare function readSymbol(value: unknown): string | undefined;
