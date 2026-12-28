import { type InspectorConstant } from './definitions.js';
import type { ScratchApi, TurboWarpExtension } from './runtime-api.js';
type Args = Record<string, unknown>;
type MenuItem = {
    text: string;
    value: string;
};
export declare class NamedValuesExtension implements TurboWarpExtension {
    private readonly scratch;
    private readonly definitions;
    constructor(scratch: ScratchApi);
    getInfo(): Record<string, unknown>;
    defineConstant(): void;
    defineChoices(): void;
    declareVariable(): void;
    constant(args: Args): string;
    choice(args: Args): string;
    isChoice(args: Args): boolean;
    choiceAt(args: Args): string;
    choiceCount(args: Args): number;
    /** TurboWarp Plus Editor lists these in its Properties panel. */
    getInspectorConstants(): InspectorConstant[];
    constantMenu(): MenuItem[];
    choiceSetMenu(): MenuItem[];
    choiceMenu(): MenuItem[];
    private choiceItems;
    private choicesOf;
    /** A menu must have an item, so one without definitions says so. */
    private menu;
    private text;
    private isJapanese;
    private toScratchBlock;
}
export {};
