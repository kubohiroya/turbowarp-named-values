import {describe, expect, it, vi} from 'vitest';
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
  const listeners: Record<string, (() => void)[]> = {};
  const runtime = {
    targets,
    on: (event: string, listener: () => void) => void (listeners[event] ??= []).push(listener),
    emit: (event: string) => listeners[event]?.forEach((listener) => listener()),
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
  expect(port.resolve(symbol)).toMatchObject({name: 'hit', use: 'event', ownerId: 'cat'});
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
  expect(port.resolve(`${made.id}:hit`)).toBeUndefined();
});

describe('resolveFor', () => {
  const clone = (of: StoreTarget, id: string): StoreTarget => {
    const made = {...of, id, isOriginal: false};
    (of.sprite as {clones: StoreTarget[]}).clones.push(made);
    return made;
  };
  const original = (id: string) => {
    const made = sprite(id);
    made.sprite = {clones: [made]};
    return made;
  };
  const setup = () => {
    const [stage, cat, dog] = [original('stage'), original('cat'), original('dog')];
    const {runtime, store, define} = project(stage, cat, dog);
    const targets: StoreTarget[] = runtime.targets;
    new NamedValuesExtension(host(Object.assign(runtime, {getEditingTarget: () => dog}) as never).scratch);
    const port = (runtime as unknown as Record<symbol, SymbolsPort>)[SYMBOLS_PORT]!;
    const ask = (value: unknown, callerTargetId: string, use?: string) => {
      const found = port.resolveFor(value, {callerTargetId, use});
      return found.ok ? found.value.id : found.code;
    };
    return {targets, cat, dog, runtime, store, define, port, ask};
  };

  it('tells why a script cannot use a value, from a menu or from a script', () => {
    const {define, ask, store} = setup();
    const global = define('stage', 'start', 'global', EVENT_USE);
    const own = define('cat', 'hit', 'sprite', EVENT_USE);
    const same = define('dog', 'hit', 'sprite', EVENT_USE);
    const plain = define('cat', 'plain', 'sprite');
    const number = store.create('stage', {kind: 'constant', name: 'max', scope: 'global', use: EVENT_USE, value: '4'});
    for (const given of [menuValue, ({id}: {id: string}) => symbolText(id), ({id}: {id: string}) => ({$symbol: id})]) {
      expect([global, own].map((item) => ask(given(item as never), 'cat', 'event'))).toEqual([global.id, own.id]);
      expect(ask(given(same), 'cat', 'event')).toBe('OUT_OF_SCOPE');
      expect(ask(given(own), 'stage', 'event')).toBe('OUT_OF_SCOPE');
      expect([ask(given(plain), 'cat', 'event'), ask(given(plain), 'cat', 'general'), ask(given(plain), 'cat')]).toEqual(['WRONG_USE', plain.id, plain.id]);
      // Another sprite is not told what it is for.
      expect(ask(given(plain), 'dog', 'event')).toBe('OUT_OF_SCOPE');
      expect([ask(given({id: 'gone', name: 'hit'} as never), 'cat', 'event'), ask(given(number), 'cat', 'event')]).toEqual(['NOT_FOUND', 'NOT_FOUND']);
      expect(ask(given(global), 'gone', 'event')).toBe('NO_TARGET');
    }
    for (const wrong of ['', 'hit', ':hit', '{', '{"$symbol":""}', '{"$symbol":1}', null, undefined, 3, [], {}]) {
      expect(ask(wrong, 'cat', 'event')).toBe('INVALID_SYMBOL');
    }
  });

  it('follows the id through a rename, and not the name to a new definition', () => {
    const {define, ask, store, port} = setup();
    const own = define('cat', 'hit', 'sprite', EVENT_USE);
    const saved = menuValue(own);
    store.update(own.id, {name: 'touch'});
    expect(port.resolveFor(saved, {callerTargetId: 'cat', use: 'event'})).toMatchObject({ok: true, value: {id: own.id, name: 'touch'}});
    store.remove(own.id);
    const again = define('cat', 'hit', 'sprite', EVENT_USE);
    expect([ask(saved, 'cat', 'event'), ask(menuValue(again), 'cat', 'event')]).toEqual(['NOT_FOUND', again.id]);
  });

  it('gives a clone what its original has, until the clone is gone', () => {
    const {targets, cat, dog, define, ask, runtime} = setup();
    const own = define('cat', 'hit', 'sprite', EVENT_USE);
    const [first, second, other] = [clone(cat, 'c1'), clone(cat, 'c2'), clone(dog, 'd1')];
    targets.push(first, second, other);
    expect(['c1', 'c2', 'd1'].map((id) => ask(menuValue(own), id, 'event'))).toEqual([own.id, own.id, 'OUT_OF_SCOPE']);
    // As the VM does it.
    runtime.targets = runtime.targets.filter((item) => item !== first);
    expect(['c1', 'c2', 'd1'].map((id) => ask(menuValue(own), id, 'event'))).toEqual(['NO_TARGET', own.id, 'OUT_OF_SCOPE']);
    // Other extensions may change the list itself.
    runtime.targets.reverse();
    runtime.targets.splice(runtime.targets.indexOf(second), 1);
    expect(['c2', 'cat', 'dog'].map((id) => ask(menuValue(own), id, 'event'))).toEqual(['NO_TARGET', own.id, 'OUT_OF_SCOPE']);
    runtime.targets.push(clone(cat, 'c3'));
    expect(['c3', 'c2'].map((id) => ask(menuValue(own), id, 'event'))).toEqual([own.id, 'NO_TARGET']);
  });

  it('offers in the menu what a script of that sprite may use', () => {
    const {define, port, ask} = setup();
    const made = ['stage', 'cat', 'dog'].flatMap((owner) => [EVENT_USE, GENERAL_USE].flatMap((kindOfUse) =>
      (['global', 'sprite'] as const).map((scope) => define(owner, `${kindOfUse} ${scope}`, scope, kindOfUse))));
    for (const id of ['stage', 'cat', 'dog']) {
      for (const wanted of [EVENT_USE, GENERAL_USE, undefined]) {
        const usable = made.filter((item) => ask(menuValue(item), id, wanted) === item.id).map(menuValue);
        expect(port.menuItems(id, wanted).map(({value: item}) => item).sort()).toEqual(usable.sort());
      }
    }
  });

  it('does not search the targets again while they stay', () => {
    const {targets, cat, define, runtime, ask} = setup();
    const own = define('cat', 'hit', 'sprite', EVENT_USE);
    for (let count = 0; count < 200; count += 1) targets.push(clone(cat, `c${count}`));
    let read: PropertyKey[] = [];
    runtime.targets = new Proxy(targets, {get: (list, key, self) => {
      if (/^\d+$/.test(String(key))) read.push(key);
      return Reflect.get(list, key, self) as unknown;
    }});
    expect(ask(menuValue(own), 'c199', 'event')).toBe(own.id);
    read = [];
    expect(ask(menuValue(own), 'c199', 'event')).toBe(own.id);
    expect(read).toEqual([]);
    targets.push(clone(cat, 'new'));
    expect(ask(menuValue(own), 'new', 'event')).toBe(own.id);
    expect(new Set(read)).toEqual(new Set([String(targets.length - 1)]));
  });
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
