import {expect, it} from 'vitest';
import {FUNCTION_VALUES_PORT, SCHEMAS_PORT, readDefinitions, splitChoices} from '../src/definitions.js';
import {ID, runtime, target} from './helpers.js';

const opcodeOf = (opcode: string) => `${ID}_${opcode}`;
const define = (NAME: string, VALUE: string | {constant: string} | {function: string} | {running: true}) =>
  ['defineConstant', {NAME, VALUE}] as const satisfies readonly unknown[];

it('reads a constant anywhere in the project, and uses the first of two', () => {
  const read = readDefinitions(runtime(
    target([[...define(' size ', '3')]]),
    target([[...define('size', '4')], [...define('empty', '')], [...define(' ', 'x')]]),
    target([[...define('clone', '1')]], {isOriginal: false})
  ), opcodeOf);
  expect(read.constantNames()).toEqual(['size', 'empty']);
  expect(read.constant('size')).toBe('3');
  expect(read.constant('empty')).toBe('');
  expect(read.constant('missing')).toBeUndefined();
});

it('lets a value be another constant, but not a circle or something known only when running', () => {
  const read = readDefinitions(runtime(target([
    [...define('a', {constant: 'b'})], [...define('b', 'x')],
    [...define('c', {constant: 'd'})], [...define('d', {constant: 'c'})], [...define('e', {running: true})]
  ])), opcodeOf);
  expect(read.constant('a')).toBe('x');
  for (const name of ['c', 'd', 'e']) expect(read.constant(name)).toBeUndefined();
});

it('lets a value be a function of Named Functions, also when that extension is loaded later', () => {
  const project = runtime(target([
    [...define('order', {function: 'ascending'})], [...define('same', {constant: 'order'})], [...define('lost', {function: 'gone'})]
  ], {targetId: 'dog'}));
  const read = readDefinitions(project, opcodeOf);
  expect(read.constant('same')).toBeUndefined();
  Object.assign(project, {[FUNCTION_VALUES_PORT]: {
    opcode: 'functions_functionReference',
    functionValue: (targetId: string, name: string) => (name === 'gone' ? undefined : `${targetId}:${name}`)
  }});
  expect(read.constant('same')).toBe('dog:ascending');
  expect(read.constant('lost')).toBeUndefined();
});

it('splits text or a constant into choices', () => {
  const read = readDefinitions(runtime(target([
    [...define('ways', 'n, e,,s,n')],
    ['defineChoices', {NAME: 'way', TEXT: {constant: 'ways'}, SEPARATOR: ','}],
    ['defineChoices', {NAME: 'late', TEXT: {running: true}, SEPARATOR: ','}],
    ['defineChoices', {NAME: 'switch', TEXT: 'on/off', SEPARATOR: '/'}]
  ])), opcodeOf);
  expect(read.choiceNames()).toEqual(['way', 'late', 'switch']);
  expect(read.choices('way')).toEqual(['n', 'e', 's']);
  expect(read.choices('late')).toBeUndefined();
  expect(read.choices('switch')).toEqual(['on', 'off']);
  expect(splitChoices('a,b', '')).toEqual(['a,b']);
});

it('gives a variable the choices declared for it', () => {
  const read = readDefinitions(runtime(target([
    ['defineChoices', {NAME: 'way', TEXT: 'n,s', SEPARATOR: ','}],
    ['declareVariable', {VARIABLE: {variable: 'heading'}}, {CHOICES: 'way'}],
    ['declareVariable', {VARIABLE: 'variable'}, {CHOICES: 'way'}],
    ['declareVariable', {VARIABLE: {variable: 'lost'}}, {CHOICES: 'gone'}]
  ])), opcodeOf);
  expect(read.choicesOfVariable('heading')).toEqual(['n', 's']);
  expect(read.choicesOfVariable('lost')).toBeUndefined();
  expect(read.choicesOfVariable('other')).toBeUndefined();
});

it('reads the project again after a change', () => {
  const project = runtime(target([[...define('a', '1')]]));
  const read = readDefinitions(project, opcodeOf);
  expect(read.constant('a')).toBe('1');
  project.targets[0] = target([[...define('a', '2')]]);
  project.changed();
  expect(read.constant('a')).toBe('2');
});

it('tells the editor where each constant is defined and how often it is read', () => {
  const read = readDefinitions(runtime(
    target([[...define('a', '1')], [...define('late', {running: true})]], {targetId: 'stage'}),
    target([[...define('b', {constant: 'a'})], [...define('c', {constant: 'a'})]], {targetId: 'cat'})
  ), opcodeOf);
  expect(read.inspectConstants()).toEqual([
    {name: 'a', value: '1', targetId: 'stage', blockId: '2', read: 2},
    {name: 'late', targetId: 'stage', blockId: '5', read: 0},
    {name: 'b', value: '1', targetId: 'cat', blockId: '2', read: 0},
    {name: 'c', value: '1', targetId: 'cat', blockId: '5', read: 0}
  ]);
});

it('gives a list the schema declared for its items', () => {
  const project = runtime(
    target([
      ['declareList', {LIST: {list: 'players'}, SCHEMA: 'Player'}],
      ['declareList', {LIST: {list: 'players'}, SCHEMA: 'Later'}],
      ['declareList', {LIST: 'list', SCHEMA: 'Player'}],
      ['declareList', {LIST: {list: 'grid'}, SCHEMA: {constant: 'row'}}],
      ['declareList', {LIST: {list: 'late'}, SCHEMA: {running: true}}],
      [...define('row', '{"type":"array"}')]
    ]),
    target([['declareList', {LIST: {list: 'players'}, SCHEMA: 'Gone'}]], {targetId: 'dog'})
  );
  const read = readDefinitions(project, opcodeOf);
  // Without Named Functions there is neither a schema nor an error.
  expect(read.schemaOfList('cat', 'players')).toEqual({text: 'Player', targetId: 'cat', blockId: '2'});
  const asked: string[] = [];
  Object.assign(project, {[SCHEMAS_PORT]: {schema: (text: string) => {
    asked.push(text);
    if (text === 'Gone') throw new Error('unknown');
    return {title: text};
  }}});
  const players = read.schemaOfList('cat', 'players');
  expect(players?.schema).toEqual({title: 'Player'});
  expect(read.schemaOfList('bird', 'players')).toBe(players);
  expect(read.schemaOfList('dog', 'players')).toMatchObject({text: 'Gone', targetId: 'dog', error: 'unknown'});
  expect(read.schemaOfList('dog', 'players')).toBe(read.schemaOfList('dog', 'players'));
  expect(asked).toEqual(['Player', 'Gone']);
  expect(read.schemaOfList('cat', 'grid')?.schema).toEqual({title: '{"type":"array"}'});
  expect(read.schemaOfList('cat', 'late')).toMatchObject({text: '', error: 'schema must be typed text or a constant'});
  expect(read.schemaOfList('cat', 'other')).toBeUndefined();
  project.changed();
  expect(read.schemaOfList('cat', 'players')).not.toBe(players);
});
