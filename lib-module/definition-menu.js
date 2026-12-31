import { menuValue, readMenuValue } from './definition-store.js';
/**
 * What a menu offers in a sprite, by owner: first the ones only for this sprite, then the global ones of the stage and
 * of each sprite that has any. `text` is the short name; the menu shows it under that of its owner.
 */
export function menuGroups(store, targetId, kind, use, texts, useIcon) {
    const visible = store.visibleTo(targetId, kind, use);
    const item = (definition) => ({
        text: definition.name, value: menuValue(definition), icon: useIcon?.(definition.use)
    });
    const groups = [{ text: texts.onlyThisSprite, icon: 'sprite', items: visible.filter(({ scope }) => scope === 'sprite').map(item) }];
    const owners = new Map();
    for (const definition of visible) {
        if (definition.scope === 'sprite')
            continue;
        let group = owners.get(definition.ownerId);
        if (!group) {
            group = definition.ownerName === undefined ? { text: texts.stage, icon: 'stage', items: [] } :
                { text: definition.ownerName, icon: 'all', items: [] };
            owners.set(definition.ownerId, group);
            groups.push(group);
        }
        group.items.push(item(definition));
    }
    // Listed so that the block tells which one it is about, and keeps it.
    const missing = store.missing().filter((lost) => lost.kind === kind && (use === undefined || lost.use === use) && lost.places.some((place) => place.targetId === targetId));
    groups.push({ text: texts.missingGroup, icon: 'missing', items: missing.flatMap((lost) => store.savedValues(lost).map((value) => ({ text: texts.missing(readMenuValue(value).name), value }))) });
    return groups.filter(({ items }) => items.length > 0);
}
/** The same in one level: what a block shows, and the whole menu where the editor cannot show it by owner. */
export function menuItems(store, targetId, kind, use, texts) {
    return menuGroups(store, targetId, kind, use, texts).flatMap(({ text: owner, items }) => items.map(({ text, value }) => {
        const definition = store.find(readMenuValue(value).id);
        return { value, text: definition && definition.ownerId !== targetId ? texts.within(owner, text) : text };
    }));
}
