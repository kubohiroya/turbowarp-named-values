import { type DefinitionStore } from './definition-store.js';
export interface MenuItem {
    text: string;
    value: string;
}
/** The definitions of one owner, or those only for the edited sprite. */
export interface MenuGroup {
    text: string;
    items: MenuItem[];
}
export interface MenuTexts {
    stage: string;
    onlyThisSprite: string;
    missing(name: string): string;
    missingGroup: string;
    within(owner: string, name: string): string;
}
/**
 * What a menu offers in a sprite, by owner: first the ones only for this sprite, then the global ones of the stage and
 * of each sprite that has any. `text` is the short name; the menu shows it under that of its owner.
 */
export declare function menuGroups(store: DefinitionStore, targetId: string, kind: string, use: string | undefined, texts: MenuTexts): MenuGroup[];
/** The same in one level: what a block shows, and the whole menu where the editor cannot show it by owner. */
export declare function menuItems(store: DefinitionStore, targetId: string, kind: string, use: string | undefined, texts: MenuTexts): MenuItem[];
