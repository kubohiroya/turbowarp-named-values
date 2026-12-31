/** The texts of the dialogs and menus of symbols. */
export interface SymbolTexts {
    make: string;
    manage: string;
    makeTitle(where: string): string;
    name: string;
    use: string;
    general: string;
    event: string;
    scope: string;
    everySprite: string;
    onlyThisSprite: string;
    stageScope: string;
    scopeOf(scope: string): string;
    scopeFixed: string;
    savedOnlyInUse: string;
    ok: string;
    cancel: string;
    close: string;
    empty: string;
    taken(name: string): string;
    stage: string;
    within(owner: string, name: string): string;
    none: string;
    uses(count: number): string;
    rename: string;
    renameTitle(name: string): string;
    remove: string;
    removeTitle(name: string): string;
    removeInUse(count: number): string;
    removeUnused: string;
    missing(name: string): string;
    missingGroup: string;
    missingNote: string;
    restore: string;
}
export declare const symbolTexts: (inJapanese: boolean) => SymbolTexts;
