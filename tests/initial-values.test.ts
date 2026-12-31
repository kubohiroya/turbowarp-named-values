import {expect, it, vi} from 'vitest';
import {describeValues, typedValue} from '../src/initial-value-dialog.js';
import {initialValueTexts} from '../src/initial-value-texts.js';
import {
  InitialValues, placeAbove, readValues, upToDate, writeValues, type InitialValue, type MarkerBlock, type Variable, type VariablesTarget
} from '../src/initial-values.js';

const OPCODE = 'v_initialValues';
const variable = (id: string, name: string, value: unknown, isCloud = false): Variable =>
  ({id, name, type: Array.isArray(value) ? 'list' : '', value, isCloud});
const entry = (id: string, name: string, value: unknown): InitialValue => ({id, name, type: Array.isArray(value) ? 'list' : '', value});
const marker = (id: string, ...entries: InitialValue[]): MarkerBlock =>
  ({id, opcode: OPCODE, mutation: {tagName: 'mutation', children: [], values: writeValues(entries)}});

function target(id: string, variables: Variable[], ...blocks: MarkerBlock[]): VariablesTarget {
  const container: VariablesTarget['blocks'] = {
    _blocks: Object.fromEntries(blocks.map((block) => [block.id, block])),
    _cache: {inputs: {}},
    getScripts: () => Object.keys(container._blocks),
    createBlock: (block) => void (container._blocks[(block as MarkerBlock).id] = block as MarkerBlock),
    deleteBlock: (gone) => void delete container._blocks[gone],
    resetCache: () => void (container._cache = {inputs: {}})
  };
  return {id, isOriginal: !id.includes('#'), isStage: id === 'Stage', getName: () => id, blocks: container,
    variables: Object.fromEntries(variables.map((each) => [each.id, each]))};
}
function project(...targets: VariablesTarget[]) {
  const listeners: Record<string, (() => void)[]> = {};
  const emit = (event: string) => listeners[event]?.forEach((listener) => listener());
  const runtime = {targets, on: (event: string, listener: () => void) => void (listeners[event] ??= []).push(listener),
    emitProjectChanged: vi.fn(() => emit('PROJECT_CHANGED'))};
  return {values: new InitialValues(runtime, OPCODE), runtime, emit};
}
const valuesOf = ({variables}: VariablesTarget) => Object.values(variables).map((each) => each!.value);

it('puts only the chosen variables of the sprites and the stage back with the green flag', () => {
  const stage = target('Stage', [variable('g', 'score', 70), variable('b', 'best', 120), variable('c', '☁ world', 5, true)],
    marker('m', entry('g', 'score', 0), entry('c', '☁ world', 0)));
  const cat = target('Cat', [variable('hp', 'life', 1), variable('bag', 'bag', ['x'])], marker('m', entry('hp', 'life', 3), entry('bag', 'bag', ['a', {n: [1]}])));
  const {emit} = project(stage, cat);
  emit('PROJECT_START');
  expect(valuesOf(stage)).toEqual([0, 120, 5]);
  expect(valuesOf(cat)).toEqual([3, ['a', {n: [1]}]]);
  // Values in a list are held as the rest of the extension holds them.
  expect(String((valuesOf(cat)[1] as unknown[])[1])).toBe('{"n":[1]}');
  // What a script does to the list is not kept.
  (valuesOf(cat)[1] as unknown[]).push('later');
  emit('PROJECT_START');
  expect(valuesOf(cat)[1]).toHaveLength(2);
  expect(cat.variables.bag!._monitorUpToDate).toBe(false);
});

it('resets a clone alone, those for all sprites, or everything', () => {
  const stage = target('Stage', [variable('g', 'score', 70)], marker('m', entry('g', 'score', 0)));
  const cat = target('Cat', [variable('hp', 'life', 1)], marker('m', entry('hp', 'life', 3)));
  const clone = {...target('Cat#2', [variable('hp', 'life', 2)]), blocks: cat.blocks};
  const {values} = project(stage, cat, clone);
  values.resetIn('sprite', clone);
  expect([stage, cat, clone].flatMap(valuesOf)).toEqual([70, 1, 3]);
  values.resetIn('stage', clone);
  expect([stage, cat].flatMap(valuesOf)).toEqual([0, 1]);
  values.resetIn('all', clone);
  expect(valuesOf(cat)).toEqual([3]);
});

it('finds the variables of a duplicate by name, and follows a rename from then on', () => {
  const copy = target('Cat2', [variable('new', 'life', 1), variable('list', 'life', [])], marker('m', entry('hp', 'life', 3)));
  const {emit} = project(copy);
  emit('BEFORE_EXECUTE');
  copy.variables.new!.name = 'energy';
  emit('PROJECT_CHANGED');
  emit('BEFORE_EXECUTE');
  expect(readValues(copy.blocks._blocks.m!.mutation!.values)).toEqual([entry('new', 'energy', 3)]);
  emit('PROJECT_START');
  expect(valuesOf(copy)).toEqual([3, []]);
  // A deleted variable stays in the block, for undo.
  delete copy.variables.new;
  const text = copy.blocks._blocks.m!.mutation!.values;
  expect(upToDate(copy, text)).toBe(text);
});

it('uses the first of two blocks, and saves them as one', () => {
  const cat = target('Cat', [variable('a', 'a', 9), variable('b', 'b', 9)],
    {...marker('m', entry('a', 'a', 1)), x: 10, y: 50}, marker('n', entry('a', 'a', 2), entry('b', 'b', 2)));
  const {values, runtime} = project(cat);
  values.reset(cat);
  expect(valuesOf(cat)).toEqual([1, 2]);
  values.save(cat, [entry('b', 'b', 5)]);
  expect(Object.keys(cat.blocks._blocks)).toEqual(['m']);
  values.reset(cat);
  expect(valuesOf(cat)).toEqual([1, 5]);
  values.save(cat, []);
  expect(cat.blocks._blocks).toEqual({});
  values.save(cat, []);
  expect(runtime.emitProjectChanged).toHaveBeenCalledTimes(2);
  values.save(cat, [entry('a', 'a', 7)]);
  const [made] = Object.values(cat.blocks._blocks);
  expect(made).toMatchObject({opcode: OPCODE, topLevel: true, x: 40, y: 40});
  values.reset(cat);
  expect(valuesOf(cat)).toEqual([7, 5]);
  expect(placeAbove([{x: 10, y: 50}, {x: 5, y: 90}, undefined])).toEqual({x: 0, y: -120});
});

it('ignores what it cannot read, and keeps numbers that JSON does not have', () => {
  for (const text of [undefined, '', '{', '{}', '[null,1,{}]', '[{"id":"a","name":"a","type":"list","value":1}]', '[{"id":"a","name":"a","type":""}]']) {
    expect(readValues(text)).toEqual([]);
  }
  expect(readValues(writeValues([entry('a', 'a', Infinity), entry('b', 'b', [NaN, true])])).map(({value}) => value)).toEqual(['Infinity', ['NaN', true]]);
  expect(['10', '-2.5', '010', '1e3', '', ' 1', 'Infinity', '東'].map(typedValue)).toEqual([10, -2.5, '010', '1e3', '', ' 1', 'Infinity', '東']);
});

it('shows a few of the values in a few words', () => {
  const names = ['a', 'b', 'c', 'd', 'e', 'f'];
  const cat = target('Cat', [...names.map((name) => variable(name, name, 0)), variable('list', 'とても長い名前のリストの変数', [])]);
  const say = (entries: InitialValue[], japanese = true) => describeValues(cat, entries, initialValueTexts(japanese));
  expect(say([entry('a', 'a', 3), entry('list', '', []), entry('b', 'b', '')])).toBe('a＝3、とても長い名前のリストの…＝空、b＝（空）');
  expect(say(names.map((name) => entry(name, name, [name].length)))).toBe('a＝1、b＝1、c＝1、d＝1、ほか2つ');
  expect(say([entry('list', '', [1]), entry('a', 'a', {n: 1})], false)).toBe('とても長い名前のリストの… = 1 item, a = {"n":1}');
  expect(say([entry('gone', 'gone', 1)])).toBe('（変数がありません）');
});
