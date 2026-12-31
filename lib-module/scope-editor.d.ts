export interface ScopeTexts {
    noScope: string;
    missing: string;
    readOnly: string;
    remove(name: string): string;
}
export declare const scopeTexts: (inJapanese: boolean) => ScopeTexts;
export interface ScopeOpcodes {
    scope: string;
    /** The blocks that name a variable in their field `NAME`. */
    uses: readonly string[];
    /** The one of them that does not change the variable. */
    reads: string;
    /** Whether an anonymous function gets the variables around it. */
    reachesFunctions(): boolean;
}
/** The `scope` block in the palette. */
export declare function scopeXml(opcode: string): string;
/** Extends the blocks in this editor. Does nothing where ScratchBlocks does not have what this needs. */
export declare function installScopeBlocks(blockly: unknown, opcodes: ScopeOpcodes, texts: () => ScopeTexts): void;
