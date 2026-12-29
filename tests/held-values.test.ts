import {expect, it} from 'vitest';
import {NamedValuesExtension} from '../src/extension.js';
import {holdValue, readValue} from '../src/held-values.js';
import {host, runtime, target, type Script} from './helpers.js';

const native = (list: string): Script => ['holdList', {LIST: {list}}, {STORAGE: 'native'}];
/** A sprite with lists and variables, and the extension that reads its blocks. */
function project(scripts: Script[], variables: Record<string, {type: string; value: unknown}>) {
  const cat = Object.assign(target(scripts), {variables});
  const events = runtime(cat);
  return {events, variables, extension: new NamedValuesExtension(host(events).scratch)};
}

it('makes a value that is its JSON where text is needed, and is saved as it was', () => {
  const value = {toString: 'x', a: [1, {b: null}], when: true};
  const held = holdValue(value) as typeof value;
  expect(`${held as unknown as string}`).toBe(JSON.stringify(value));
  expect([held.a, 'x'].join(' ')).toBe('[1,{"b":null}] x');
  expect(JSON.stringify([held])).toBe(JSON.stringify([value]));
  expect([Object.isFrozen(held), Object.isFrozen(held.a), Object.isFrozen(value)]).toEqual([true, true, false]);
  expect(holdValue(held)).toBe(held);
  const date = new Date();
  class Own {}
  const own = new Own();
  expect([holdValue(date), holdValue(own), holdValue('{}'), holdValue(null)]).toEqual([date, own, '{}', null]);
  expect(Object.isFrozen(own)).toBe(false);
});

it('reads JSON text, and gives empty text for what cannot be read as it is written', () => {
  const {extension} = project([], {});
  const value = (TEXT: string) => extension.jsonValue({TEXT});
  expect(value('{"a":[1,2]}')).toEqual({a: [1, 2]});
  expect(['3', 'true', '"x"', 'null'].map(value)).toEqual([3, true, 'x', null]);
  expect(['', '{bad', '{"id":12345678901234567890}'].map(value)).toEqual(['', '', '']);
  expect(readValue('{"id":"12345678901234567890"}')).toEqual({id: '12345678901234567890'});
  expect(Object.keys(value('{"__proto__":1}') as object)).toEqual(['__proto__']);
});

it('tells how a list holds its items, by the block of its own sprite first', () => {
  const events = runtime(
    target([native('players'), ['holdList', {LIST: {list: 'grid'}}, {STORAGE: 'json-text'}], ['holdList', {LIST: 'grid'}, {STORAGE: 'native'}]]),
    target([['holdList', {LIST: {list: 'players'}}, {STORAGE: 'json-text'}]], {targetId: 'dog'})
  );
  const extension = new NamedValuesExtension(host(events).scratch);
  expect(['cat', 'dog', 'bird'].map((id) => extension.getListStorage(id, 'players'))).toEqual(['native', 'json-text', 'native']);
  expect([extension.getListStorage('cat', 'grid'), extension.getListStorage('cat', 'other')]).toEqual(['json-text', undefined]);
  expect(extension.storageMenu().map(({value}) => value)).toEqual(['native', 'json-text']);
});

it('holds everything after loading, and later only the lists that hold values', () => {
  const list = (...value: unknown[]) => ({type: 'list', value});
  const {events, variables} = project([native('players')], {
    players: list({a: 1}, '{"a":1}', 3), other: list([1]), best: {type: '', value: {a: 1}}, message: {type: 'broadcast_msg', value: 'x'}
  });
  const items = variables.players!.value as unknown[];
  events.loaded();
  expect(`${items[0] as string}`).toBe('[object Object]');
  events.frame();
  expect(variables.players!.value).toBe(items);
  expect(items.map(String)).toEqual(['{"a":1}', '{"a":1}', '3']);
  expect([typeof items[0], typeof items[1]]).toEqual(['object', 'string']);
  expect([String((variables.other!.value as unknown[])[0]), String(variables.best!.value)]).toEqual(['[1]', '{"a":1}']);

  const mine = {mine: true};
  const loop: unknown[] = [];
  loop.push(loop);
  items.push({b: 2}, loop);
  (variables.other!.value as unknown[]).push(mine);
  variables.best!.value = mine;
  events.frame();
  expect(String(items[3])).toBe('[object Object]');
  events.changed();
  events.frame();
  expect(String(items[3])).toBe('{"b":2}');
  expect(items[4]).toBe(loop);
  expect([(variables.other!.value as unknown[])[1], variables.best!.value, Object.isFrozen(mine)]).toEqual([mine, mine, false]);

  // Another tab with the same project gives the lists new arrays.
  variables.players!.value = [{c: 3}, 'x'];
  variables.other!.value = [mine];
  events.frame();
  expect((variables.players!.value as unknown[]).map(String)).toEqual(['{"c":3}', 'x']);
  expect((variables.other!.value as unknown[])[0]).toBe(mine);
});

it('leaves a project alone that does not use values', () => {
  const item = {a: 1};
  const {events, variables} = project([['holdList', {LIST: {list: 'l'}}, {STORAGE: 'json-text'}]], {l: {type: 'list', value: [item]}});
  events.loaded();
  events.frame();
  expect((variables.l!.value as unknown[])[0]).toBe(item);
});
