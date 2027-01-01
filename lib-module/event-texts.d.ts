/** What the block `last event error` and the console say. */
export interface EventTexts {
    notDefined: string;
    notAnEvent(name: string): string;
    notForSprite(name: string): string;
    noEvent: string;
    noData(name: string): string;
    needsData: string;
    needsFunctions: string;
    noFunction(callee: string): string;
    tooMany(name: string, count: number): string;
    endless(name: string): string;
}
export declare const eventTexts: (inJapanese: boolean) => EventTexts;
