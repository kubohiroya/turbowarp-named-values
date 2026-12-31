export interface InitialValueTexts {
    title: string;
    explain: string;
    everySprite: string;
    onlySprite(name: string): string;
    noVariables: string;
    cloud: string;
    list: string;
    emptyList: string;
    valueOf(name: string): string;
    current: string;
    useCurrent: string;
    notText: string;
    ok: string;
    cancel: string;
    /** In the menus of blocks. */
    edit: string;
    editOf(name: string): string;
    /** On the block. */
    pair(name: string, value: string): string;
    items(count: number): string;
    noItems: string;
    noText: string;
    and: string;
    more(count: number): string;
    none: string;
}
export declare const initialValueTexts: (inJapanese: boolean) => InitialValueTexts;
