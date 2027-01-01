import {expect, it, vi} from 'vitest';
import {DefinitionStore, menuValue, type StoreTarget} from '../src/definition-store.js';
import {menuGroups, menuItems} from '../src/definition-menu.js';
import {SYMBOLS_PORT, type SymbolsPort} from '../src/definitions-port.js';
import {NamedValuesExtension} from '../src/extension.js';
import {symbolTexts} from '../src/definition-texts.js';
import {EVENT_USE, GENERAL_USE, readSymbol, symbolText} from '../src/symbols.js';
import {host, ID} from './helpers.js';

const OPCODE = `${ID}_symbol`;
const kind = 'symbol';
const sprite = (id: string, name = id, values: string[] = []): StoreTarget & {resetCache: ReturnType<typeof vi.fn>} => {
  const resetCache = vi.fn();
  return {
    id, isOriginal: true, isStage: id === 'stage', getName: () => name, extensionStorage: {}, resetCache, ...{sprite: {}, variables: {}},
    blocks: {resetCache, _blocks: Object.fromEntries(values.map((value, index) => [`b${index}`, {opcode: OPCODE, fields: {SYMBOL: {value}}}]))}
  };
};
function project(...targets: StoreTarget[]) {
  const listeners: Record<string, ((target?: StoreTarget) => void)[]> = {};
  const runtime = {
    targets,
    on: (event: string, listener: () => void) => void (listeners[event] ??= []).push(listener),
    emit: (event: string, target?: StoreTarget) => listeners[event]?.forEach((listener) => listener(target)),
    emitProjectChanged: () => runtime.emit('PROJECT_CHANGED')
  };
  let count = 0;
  const store = new DefinitionStore(runtime, ID, GENERAL_USE, new Set(['constant']), () => `id${count += 1}`);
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
  store.update(made.id, {name: 'bump'});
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
  expect(port.resolveFor(symbol, {callerTargetId: 'cat'})).toMatchObject({ok: true, value: {name: 'hit', use: 'event', ownerId: 'cat'}});
  expect(port.valueOf('q')).toBe(symbol);
  expect(port.menuItems('cat', 'general')).toEqual([]);
  const {blocks} = values.getInfo() as {blocks: {func?: string; opcode?: string; arguments: Record<string, {defaultValue?: string}>}[]};
  expect(blocks.flatMap(({func}) => func ?? [])).toEqual(['makeConstant', 'manageConstants', 'makeSymbol', 'manageSymbols', 'makeState', 'manageStates', 'chooseTransient', 'makeRecord', 'makeEvent']);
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
  expect(port.resolveFor(`${made.id}:hit`, {callerTargetId: 'cat'})).toEqual({ok: false, code: 'NOT_FOUND'});
});

it('tells other extensions why a value is no symbol for the script that uses it', () => {
  const [stage, cat, dog] = [sprite('stage'), sprite('cat'), sprite('dog')];
  const clone = {...sprite('clone', 'cat'), isOriginal: false, sprite: cat.sprite!};
  const {runtime, store, define} = project(stage, cat, dog);
  const targets = runtime.targets as StoreTarget[];
  targets.push(clone);
  const {scratch} = host(Object.assign(runtime, {getEditingTarget: () => cat}) as never);
  new NamedValuesExtension(scratch);
  const port = (runtime as unknown as Record<symbol, SymbolsPort>)[SYMBOLS_PORT]!;
  const ask = (value: unknown, callerTargetId: string, use: string | undefined = EVENT_USE) => {
    const result = port.resolveFor(value, {callerTargetId, ...(use === '' ? {} : {use})});
    return result.ok ? `${result.value.id} ${result.value.name}` : result.code;
  };
  const own = define('cat', 'hit', 'sprite', EVENT_USE);
  const all = define('dog', 'hit', 'global', EVENT_USE);
  const general = define('dog', 'color', 'global');
  const constant = store.create('stage', {kind: 'constant', name: 'hit', scope: 'global', use: GENERAL_USE, value: '5'});

  // From a menu, from a script as text, and as an object.
  for (const form of [menuValue(own), symbolText(own.id), {$symbol: own.id}]) {
    expect(['cat', 'clone', 'dog', 'stage', 'gone'].map((id) => ask(form, id)))
      .toEqual([`${own.id} hit`, `${own.id} hit`, 'OUT_OF_SCOPE', 'OUT_OF_SCOPE', 'NO_TARGET']);
  }
  expect(['cat', 'clone', 'stage'].map((id) => ask(symbolText(all.id), id))).toEqual(Array(3).fill(`${all.id} hit`));
  expect([ask(menuValue(general), 'cat'), ask(menuValue(general), 'cat', '')]).toEqual(['WRONG_USE', `${general.id} color`]);
  expect(['', 'hit', 5, null, undefined, {}, '{"$symbol":""}', '{"$symbol":', symbolText(constant.id)].map((value) => ask(value, 'cat')))
    .toEqual(Array(9).fill('INVALID_SYMBOL'));

  // The id decides after a rename, and a new definition of the name does not take the place of a deleted one.
  const before = menuValue(own);
  store.update(own.id, {name: 'struck'});
  expect(ask(before, 'cat')).toBe(`${own.id} struck`);
  store.remove(own.id);
  define('cat', 'hit', 'sprite', EVENT_USE);
  expect([ask(before, 'cat'), ask(symbolText(own.id), 'clone')]).toEqual(['NOT_FOUND', 'NOT_FOUND']);
  targets.pop();
  expect(ask(menuValue(all), 'clone')).toBe('NO_TARGET');
});

it('gives the value of a constant made in the editor, wherever a constant can be used', () => {
  const block = (opcode: string, fields = {}, inputs = {}) => ({opcode, fields, inputs});
  const cat = sprite('cat');
  const {runtime} = project(sprite('stage'), cat);
  const {scratch} = host(Object.assign(runtime, {getEditingTarget: () => cat}) as never);
  scratch.BlockType = {...scratch.BlockType, BUTTON: 'button', LABEL: 'label'};
  const values = new NamedValuesExtension(scratch);
  cat.extensionStorage = {[ID]: {version: 1, definitions: [{id: 'q', kind: 'constant', name: 'list', scope: 'global', use: 'general', value: 'a,b'}]}};
  Object.assign(cat.blocks._blocks, {
    choices: block(`${ID}_defineChoices`, {}, {NAME: {block: 'name'}, TEXT: {block: 'made'}, SEPARATOR: {block: 'comma'}}),
    named: block(`${ID}_defineConstant`, {}, {NAME: {block: 'name'}, VALUE: {block: 'made'}}),
    name: block('text', {TEXT: {value: 'letters'}}), comma: block('text', {TEXT: {value: ','}}),
    made: block(`${ID}_symbolConstant`, {CONSTANT: {value: 'q:list'}})
  });
  runtime.emitProjectChanged();
  expect(values.symbolConstant({CONSTANT: 'q:old'})).toBe('a,b');
  expect([values.symbolConstant({CONSTANT: 'gone:x'}), values.symbolConstant({CONSTANT: ''})]).toEqual(['', '']);
  expect(values.choiceMenu().map(({value}) => value)).toEqual(['letters: a', 'letters: b']);
  expect(values.constant({NAME: 'letters'})).toBe('a,b');
  expect(values.symbolConstantMenu()).toEqual([{text: 'list', value: 'q:list'}]);
  // A constant is no symbol, and neither menu has the other's.
  expect(values.symbolMenu()).toEqual([{text: '(nothing defined)', value: ''}]);
  expect(values.getInspectorConstants()).toEqual([
    {name: 'list', value: 'a,b', targetId: 'cat', blockId: '', read: 1},
    {name: 'letters', value: 'a,b', targetId: 'cat', blockId: 'named', read: 0}
  ]);
  // Named constants come last, after the note on when to use them.
  const {blocks} = values.getInfo() as {blocks: ({opcode?: string; blockType: string} | '---')[]};
  expect(blocks.slice(-4).map((item) => item === '---' ? item : item.opcode ?? item.blockType)).toEqual(['---', 'label', 'defineConstant', 'constant']);
  expect(blocks[2]).toMatchObject({opcode: 'symbolConstant'});
});

it('copies the value with a constant, and does not make up a value that is lost', () => {
  const [stage, cat] = [sprite('stage'), sprite('cat')];
  const {runtime, store} = project(stage, cat);
  store.registerField({opcode: 'c', field: 'CONSTANT', kind: 'constant', use: undefined});
  const reads = (target: StoreTarget, text: string) => {
    target.blocks._blocks.c = {opcode: 'c', fields: {CONSTANT: {value: text}}};
  };
  const made = store.create('cat', {kind: 'constant', name: 'size', scope: 'sprite', use: GENERAL_USE, value: '5'});
  reads(cat, menuValue(made));
  store.reconcile();
  const copy = sprite('cat2');
  reads(copy, menuValue(made));
  const other = sprite('other');
  reads(other, 'far:speed');
  runtime.targets.push(copy, other);
  store.reconcile();
  expect(store.all().filter(({ownerId}) => ownerId === 'cat2')).toMatchObject([{name: 'size', value: '5', scope: 'sprite'}]);
  expect(store.missing().map(({name}) => name)).toEqual(['speed']);
  store.restore('far', {name: 'speed', value: '9'});
  expect(store.find('far')).toMatchObject({ownerId: 'stage', value: '9'});
  store.update(made.id, {name: 'size', value: '6'});
  expect(store.all().filter(({name}) => name === 'size').map(({value: content}) => content)).toEqual(['6', '5']);
});

it('reads only symbols as symbols', () => {
  expect([symbolText('a'), {$symbol: 'a'}, 'a', '{', '[1]', '{"$symbol":1}', null, 5].map(readSymbol))
    .toEqual(['a', 'a', undefined, undefined, undefined, undefined, undefined, undefined]);
});

it('does not read all targets again for each symbol, and sees the ones that come and go', () => {
  const cat = sprite('cat');
  const {runtime, define} = project(sprite('stage'), cat);
  const targets = runtime.targets as StoreTarget[];
  const clone = (id: string) => ({...sprite(id, 'cat'), isOriginal: false, sprite: cat.sprite!});
  for (let count = 0; count < 200; count += 1) targets.push(clone(`c${count}`));
  const own = define('cat', 'hit', 'sprite', EVENT_USE);
  const {scratch} = host(Object.assign(runtime, {getEditingTarget: () => cat}) as never);
  new NamedValuesExtension(scratch);
  const port = (runtime as unknown as Record<symbol, SymbolsPort>)[SYMBOLS_PORT]!;
  const ask = (id: string) => {
    const result = port.resolveFor(menuValue(own), {callerTargetId: id, use: EVENT_USE});
    return result.ok ? result.value.id : result.code;
  };
  let read: string[] = [];
  Object.assign(runtime, {targets: new Proxy(targets, {get: (list, key, self) => {
    if (/^\d+$/.test(String(key))) read.push(String(key));
    return Reflect.get(list, key, self) as unknown;
  }})});
  expect(ask('c199')).toBe(own.id);
  read = [];
  expect([ask('c199'), ask('c0')]).toEqual([own.id, own.id]);
  expect(read).toEqual([]);
  targets.push(clone('new'));
  expect(ask('new')).toBe(own.id);
  expect(read).toEqual([String(targets.length - 1)]);
  // disposeTarget emits inside Array.filter, while the old list is still visible to listeners.
  runtime.emit('targetWasRemoved', targets[2]);
  expect([ask('c0'), ask('c1')]).toEqual(['NO_TARGET', own.id]);
  // The VM removes a target by making a new list.
  const rest = targets.filter(({id}) => id !== 'c0');
  Object.assign(runtime, {targets: rest});
  expect([ask('c0'), ask('c1')]).toEqual(['NO_TARGET', own.id]);
  rest.push({...clone('c0'), sprite: {}});
  expect(ask('c0')).toBe('OUT_OF_SCOPE');
});
