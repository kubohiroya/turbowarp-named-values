import {menuValue, readMenuValue, type DefinitionStore, type OwnedDefinition} from './definition-store.js';
import type {IconName} from './icons.js';

export interface MenuItem {text: string; value: string}
/** The definitions of one owner, or those only for the edited sprite. */
export interface MenuGroup {text: string; icon: IconName; items: (MenuItem & {icon?: IconName | undefined})[]}
/** The picture for a use of a kind. */
export type UseIcon = (use: string) => IconName | undefined;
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
export function menuGroups(
  store: DefinitionStore, targetId: string, kind: string, use: string | undefined, texts: MenuTexts, useIcon?: UseIcon
): MenuGroup[] {
  const visible = store.visibleTo(targetId, kind, use);
  const item = (definition: OwnedDefinition) => ({
    text: definition.name, value: menuValue(definition), icon: useIcon?.(definition.use)
  });
  const groups: MenuGroup[] = [{text: texts.onlyThisSprite, icon: 'sprite', items: visible.filter(({scope}) => scope === 'sprite').map(item)}];
  const owners = new Map<string, MenuGroup>();
  for (const definition of visible) {
    if (definition.scope === 'sprite') continue;
    let group = owners.get(definition.ownerId);
    if (!group) {
      group = definition.ownerName === undefined ? {text: texts.stage, icon: 'stage', items: []} :
        {text: definition.ownerName, icon: 'all', items: []};
      owners.set(definition.ownerId, group);
      groups.push(group);
    }
    group.items.push(item(definition));
  }
  // Listed so that the block tells which one it is about, and keeps it.
  const missing = store.missing().filter((lost) =>
    lost.kind === kind && (use === undefined || lost.use === use) && lost.places.some((place) => place.targetId === targetId));
  groups.push({text: texts.missingGroup, icon: 'missing', items: missing.flatMap((lost) =>
    store.savedValues(lost).map((value) => ({text: texts.missing(readMenuValue(value)!.name), value})))});
  return groups.filter(({items}) => items.length > 0);
}

/** The same in one level: what a block shows, and the whole menu where the editor cannot show it by owner. */
export function menuItems(store: DefinitionStore, targetId: string, kind: string, use: string | undefined, texts: MenuTexts): MenuItem[] {
  return menuGroups(store, targetId, kind, use, texts).flatMap(({text: owner, items}) => items.map(({text, value}) => {
    const definition = store.find(readMenuValue(value)!.id);
    return {value, text: definition && definition.ownerId !== targetId ? texts.within(owner, text) : text};
  }));
}
