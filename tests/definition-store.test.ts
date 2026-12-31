import {expect, it, vi} from 'vitest';
import {DefinitionStore, menuValue, type StoreTarget} from '../src/definition-store.js';
import {menuGroups, menuItems} from '../src/definition-menu.js';
import {SYMBOLS_PORT, type SymbolsPort} from '../src/definitions-port.js';
import {NamedValuesExtension} from '../src/extension.js';
import {symbolTexts} from '../src/symbol-texts.js';
import {EVENT_USE, GENERAL_USE, readSymbol, symbolText} from '../src/symbols.js';
import {host, ID} from './helpers.js';

const OPCODE = `${ID}_symbol`;
const kind = 'symbol';
const sprite = (id: string, name = id, values: string[] = []): StoreTarget & {resetCache: ReturnType<typeof vi.fn>} => {
  const resetCache = vi.fn();
  return {
    id, isOriginal: true, isStage: id === 'stage', getName: () => name, extensionStorage: {}, resetCache,
    blocks: {resetCache, _blocks: Object.fromEntries(values.map((value, index) => [`b${index}`, {opcode: OPCODE, fields: {SYMBOL: {value}}}]))}
  };
};
function project(...targets: StoreTarget[]) {
  const listeners: Record<string, (() => void)[]> = {};
  const runtime = {
    targets,
    on: (event: string, listener: () => void) => void (listeners[event] ??= []).push(listener),
    emit: (event: string) => listeners[event]?.forEach((listener) => listener()),
    emitProjectChanged: () => runtime.emit('PROJECT_CHANGED')
  };
  let count = 0;
  const store = new DefinitionStore(runtime, ID, GENERAL_USE, () => `id${count += 1}`);
  store.registerField({opcode: OPCODE, field: 'SYMBOL', kind, use: undefined});
  const define = (owner: string, name: string, scope: 'global' | 'sprite' = 'global', use = GENERAL_USE) =>
    store.create(owner, {kind, name, scope, use});
  return {runtime, store, define};
}
const value = (target: StoreTarget, block = 'b0') => target.blocks._blocks[block]!.fields!.SYMBOL!.value;
const use = (target: StoreTarget, text: string, block = 'b0') => {
  target.blocks._blocks[block] = {opcode: OPCODE, fields: {SYMBOL: {value: text}}};
};

it('keeps a definition with the sprite that it was made in, and refuses only names taken there', () => {
  const [stage, cat] = [sprite('stage'), sprite('cat')];
  const {store, define} = project(stage, cat);
  const made = define('cat', '  hit ', 'sprite');
  expect(made).toEqual({id: 'id1', kind, name: 'hit', scope: 'sprite', use: 'general', ownerId: 'cat', ownerName: 'cat'});
  expect(cat.extensionStorage).toEqual({[ID]: {version: 1, definitions: [{id: 'id1', kind, name: 'hit', scope: 'sprite', use: 'general'}]}});
  expect(() => define('cat', 'hit')).toThrow('already defined');
  expect(() => define('cat', ' ')).toThrow('needs a name');
  expect(define('stage', 'hit').ownerName).toBeUndefined();
  expect(store.nameProblem('cat', kind, 'hit', 'id1')).toBeUndefined();
  store.remove('id1');
  expect(cat.extensionStorage).toEqual({[ID]: undefined});
});

it('offers the ones of a sprite only there, and global ones by owner', () => {
  const {store, define} = project(sprite('stage'), sprite('cat', 'Cat'), sprite('dog', 'Dog'));
  define('dog', 'far');
  define('dog', 'own', 'sprite');
  define('cat', 'mine', 'sprite');
  define('cat', 'near', 'global', EVENT_USE);
  define('stage', 'start');
  const texts = symbolTexts(true);
  expect(menuGroups(store, 'cat', kind, undefined, texts).map((group) => [group.text, group.items.map(({text}) => text)])).toEqual([
    ['このスプライトのみ', ['mine']], ['ステージ', ['start']], ['Cat', ['near']], ['Dog', ['far']]
  ]);
  expect(menuItems(store, 'cat', kind, undefined, texts).map(({text}) => text)).toEqual(['mine', 'ステージ：start', 'near', 'Dog：far']);
  expect(menuItems(store, 'dog', kind, EVENT_USE, texts).map(({text}) => text)).toEqual(['Cat：near']);
});

it('renames in every block without changing the id, and clears what was compiled', () => {
  const [stage, cat, dog] = [sprite('stage'), sprite('cat'), sprite('dog')];
  const {store, define} = project(stage, cat, dog);
  const made = define('cat', 'hit');
  use(cat, menuValue(made));
  use(dog, menuValue(made));
  store.reconcile();
  expect(store.placesOf(made.id)).toHaveLength(2);
  store.rename(made.id, 'bump');
  expect([value(cat), value(dog)]).toEqual(['id1:bump', 'id1:bump']);
  expect(dog.resetCache).toHaveBeenCalled();
  expect(store.find('id1')?.name).toBe('bump');
});

it('gives a duplicated sprite its own definitions, and shares global ones', () => {
  const [stage, cat] = [sprite('stage'), sprite('cat')];
  const {runtime, store, define} = project(stage, cat);
  const own = menuValue(define('cat', 'mine', 'sprite'));
  const shared = menuValue(define('cat', 'near'));
  use(cat, own);
  use(cat, shared, 'b1');
  store.reconcile();
  expect(store.targetsChanged()).toBe(false);
  // The VM copies the blocks, not what extensions store.
  const copy = sprite('cat2', 'cat2', [own, shared, own]);
  runtime.targets.push(copy);
  expect(store.targetsChanged()).toBe(true);
  expect(store.reconcile()).toBe(true);
  expect([value(copy), value(copy, 'b1'), value(copy, 'b2')]).toEqual(['id3:mine', shared, 'id3:mine']);
  expect(value(cat)).toBe(own);
  expect(store.find('id3')).toMatchObject({ownerId: 'cat2', scope: 'sprite', name: 'mine'});
  expect(store.reconcile()).toBe(false);
});

it('ignores clones', () => {
  const {runtime, store} = project(sprite('stage'), sprite('cat'));
  store.reconcile();
  runtime.targets.push({...sprite('clone'), isOriginal: false});
  expect(store.targetsChanged()).toBe(false);
});

it('gives new ids to the sprite of a file that is added twice', () => {
  const {runtime, store, define} = project(sprite('stage'), sprite('cat'));
  const [cat] = runtime.targets.slice(1) as [StoreTarget];
  use(cat, menuValue(define('cat', 'mine', 'sprite')));
  use(cat, menuValue(define('cat', 'near')), 'b1');
  store.reconcile();
  const copy = {...sprite('cat2'), extensionStorage: structuredClone(cat.extensionStorage!), blocks: structuredClone({_blocks: cat.blocks._blocks})};
  runtime.targets.push(copy);
  store.reconcile();
  expect([value(copy), value(copy, 'b1')]).toEqual(['id3:mine', 'id2:near']);
  expect(store.all().map(({id, ownerId}) => [id, ownerId])).toEqual([['id1', 'cat'], ['id2', 'cat'], ['id3', 'cat2']]);
});

it('uses the definition of the same name when blocks move to another sprite', () => {
  const [stage, cat, dog] = [sprite('stage'), sprite('cat'), sprite('dog')];
  const {store, define} = project(stage, cat, dog);
  store.reconcile();
  const mine = menuValue(define('cat', 'mine', 'sprite'));
  const theirs = menuValue(define('dog', 'mine', 'sprite'));
  use(dog, mine);
  expect(store.reconcile()).toBe(true);
  expect(value(dog)).toBe(theirs);
  use(stage, mine);
  store.reconcile();
  expect(store.find('id3')).toMatchObject({ownerId: 'stage', scope: 'global', name: 'mine'});
});

it('defines on the stage what an added sprite needs from another project, and not what was deleted here', () => {
  const [stage, cat] = [sprite('stage'), sprite('cat', 'cat', ['gone:deleted'])];
  const {runtime, store, define} = project(stage, cat);
  define('stage', 'start');
  expect(store.reconcile()).toBe(false);
  expect(store.missing().map(({name}) => name)).toEqual(['deleted']);
  const added = sprite('new', 'new', ['x1:start', 'gone:deleted']);
  runtime.targets.push(added);
  store.reconcile();
  expect(store.find('x1')).toMatchObject({name: 'start2', ownerId: 'stage', scope: 'global', use: 'general'});
  expect(value(added)).toBe('x1:start2');
  expect(store.find('gone')).toBeUndefined();
  expect(store.restore('gone')).toMatchObject({name: 'deleted', ownerId: 'stage'});
});

it('shows a missing definition on its block, and does not take a project being loaded for added sprites', () => {
  const {runtime, store, define} = project(sprite('stage'), sprite('cat'));
  const near = define('cat', 'near');
  use(runtime.targets[0]!, menuValue(near));
  store.reconcile();
  runtime.targets.splice(1, 1);
  runtime.emit('targetWasRemoved');
  expect(menuItems(store, 'stage', kind, undefined, symbolTexts(false))).toEqual([{text: '⚠ near (not defined)', value: 'id1:near'}]);
  runtime.emit('RUNTIME_DISPOSED');
  runtime.targets.length = 0;
  expect(store.reconcile()).toBe(false);
  runtime.targets.push(sprite('stage', 'Stage', ['id1:near']));
  store.reconcile();
  expect(store.missing()).toHaveLength(1);
});

it('keeps what it cannot read', () => {
  const stage = sprite('stage');
  stage.extensionStorage = {[ID]: {version: 9, more: 1, definitions: [{id: 'a', strange: true}]}, other: 2};
  const {define} = project(stage);
  define('stage', 'x');
  expect(stage.extensionStorage).toMatchObject({[ID]: {version: 9, more: 1, definitions: [{id: 'a', strange: true}, {name: 'x'}]}, other: 2});
});

it('gives the value of a symbol, which only has the id, and its present name', () => {
  const cat = sprite('cat');
  const {runtime} = project(sprite('stage'), cat);
  const registered: unknown[] = [];
  const {scratch} = host(Object.assign(runtime, {getEditingTarget: () => cat}) as never);
  scratch.BlockType = {...scratch.BlockType, BUTTON: 'button'};
  const values = new NamedValuesExtension(scratch);
  const port = (runtime as unknown as Record<symbol, SymbolsPort>)[SYMBOLS_PORT]!;
  port.onChange(() => registered.push('changed'));
  cat.extensionStorage = {[ID]: {version: 1, definitions: [{id: 'q', kind, name: 'hit', scope: 'sprite', use: 'event'}]}};
  runtime.emit('PROJECT_LOADED');
  expect(values.symbolMenu()).toEqual([{text: 'hit', value: 'q:hit'}]);
  const symbol = values.symbol({SYMBOL: 'q:old name'});
  expect(symbol).toBe('{"$symbol":"q"}');
  expect([values.symbol({SYMBOL: ''}), values.symbolName({VALUE: symbol}), values.symbolName({VALUE: {$symbol: 'q'}}), values.symbolName({VALUE: 'hit'})]).toEqual(['', 'hit', 'hit', '']);
  expect(port.resolve(symbol)).toMatchObject({name: 'hit', use: 'event', ownerId: 'cat'});
  expect(port.valueOf('q')).toBe(symbol);
  expect(port.menuItems('cat', 'general')).toEqual([]);
  const {blocks} = values.getInfo() as {blocks: {func?: string; opcode?: string; arguments: Record<string, {defaultValue?: string}>}[]};
  expect(blocks.flatMap(({func}) => func ?? [])).toEqual(['makeSymbol', 'manageSymbols']);
  expect(blocks.find(({opcode}) => opcode === 'symbol')!.arguments.SYMBOL!.defaultValue).toBe('q:hit');
});

it('takes the menus of other extensions: their blocks count as uses and follow a rename', () => {
  const cat = sprite('cat');
  const {runtime, store, define} = project(sprite('stage'), cat);
  const {scratch} = host(Object.assign(runtime, {getEditingTarget: () => cat}) as never);
  new NamedValuesExtension(scratch);
  const port = (runtime as unknown as Record<symbol, SymbolsPort>)[SYMBOLS_PORT]!;
  port.registerMenu({opcode: 'other_send', field: 'EVENT', use: 'event'});
  const made = define('stage', 'hit', 'global', EVENT_USE);
  cat.blocks._blocks.send = {opcode: 'other_send', fields: {EVENT: {value: `${made.id}:old`}}};
  runtime.emitProjectChanged();
  runtime.emit('BEFORE_EXECUTE');
  expect(cat.blocks._blocks.send.fields!.EVENT!.value).toBe(`${made.id}:hit`);
  store.remove(made.id);
  expect(port.menuItems('cat', 'event')).toEqual([{text: '⚠ hit (not defined)', value: `${made.id}:hit`}]);
  expect(port.resolve(`${made.id}:hit`)).toBeUndefined();
});

it('reads only symbols as symbols', () => {
  expect([symbolText('a'), {$symbol: 'a'}, 'a', '{', '[1]', '{"$symbol":1}', null, 5].map(readSymbol))
    .toEqual(['a', 'a', undefined, undefined, undefined, undefined, undefined, undefined]);
});
