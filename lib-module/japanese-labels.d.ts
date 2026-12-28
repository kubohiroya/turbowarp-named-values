/**
 * The Japanese labels, by opcode. They are chosen here rather than registered with `Scratch.translate.setup`, which
 * replaces every registered message: extensions bundled into one share that function, and would erase each other's.
 */
export declare const japaneseLabels: Readonly<Record<string, string>>;
/** The Japanese default of an argument, by opcode and name. */
export declare const japaneseDefaults: Readonly<Record<string, Readonly<Record<string, string>>>>;
