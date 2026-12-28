import {afterEach, expect, it, vi} from 'vitest';
import definitions from '../src/block-definitions.json' with {type: 'json'};
import {NamedValuesExtension} from '../src/extension.js';
import {japaneseLabels} from '../src/japanese-labels.js';
import {host, runtime, target, type Script} from './helpers.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

const scripts: Script[] = [
  ['defineConstant', {NAME: 'size', VALUE: '5'}],
  ['defineChoices', {NAME: 'direction', TEXT: 'North,east,south', SEPARATOR: ','}],
  ['defineChoices', {NAME: 'switch', TEXT: 'on,off', SEPARATOR: ','}]
];
const extension = (language?: string) => new NamedValuesExtension(host(runtime(target(scripts)), language).scratch);

it('returns constants and choices, and empty values without a definition', () => {
  const values = extension();
  expect(values.constant({NAME: 'size'})).toBe('5');
  expect(values.constant({NAME: 'gone'})).toBe('');
  expect(values.choice({CHOICE: 'direction: east'})).toBe('east');
  expect(values.choice({CHOICE: 'direction: up'})).toBe('');
  expect(values.choiceCount({CHOICES: 'direction'})).toBe(3);
  expect(values.choiceCount({CHOICES: 'gone'})).toBe(0);
  expect([0, 1, 3, 3.7, 4, 'x'].map((INDEX) => values.choiceAt({INDEX, CHOICES: 'direction'})))
    .toEqual(['', 'North', 'south', 'south', '', '']);
  expect(['north', 'NORTH', 'up', ''].map((VALUE) => values.isChoice({VALUE, CHOICES: 'direction'})))
    .toEqual([true, true, false, false]);
});

it('lists what is defined in the menus', () => {
  const values = extension();
  const texts = (items: {text: string}[]) => items.map((item) => item.text);
  expect(texts(values.constantMenu())).toEqual(['size']);
  expect(texts(values.choiceSetMenu())).toEqual(['direction', 'switch']);
  expect(texts(values.choiceMenu())).toEqual(['direction: North', 'direction: east', 'direction: south', 'switch: on', 'switch: off']);
  expect(extension('ja').choiceMenu()[1]).toEqual({text: 'direction：east', value: 'direction: east'});
  const empty = new NamedValuesExtension(host(runtime()).scratch);
  expect(empty.constantMenu()).toEqual([{text: '(nothing defined)', value: ''}]);
});

it('labels every block in English and Japanese with the same arguments', () => {
  const names = (text: string) => (text.match(/\[\w+\]/g) ?? []).sort();
  const info = (language: string) => extension(language).getInfo() as {blocks: (string | {opcode: string; text: string})[]};
  const english = info('en').blocks.filter((block) => typeof block !== 'string');
  const japanese = info('ja').blocks.filter((block) => typeof block !== 'string');
  expect(english.map((block) => block.text)).toEqual(definitions.blocks.map((block) => block.text));
  expect(japanese.map((block) => block.text)).toEqual(definitions.blocks.map((block) => japaneseLabels[block.opcode]));
  english.forEach((block, index) => expect(names(japanese[index]!.text)).toEqual(names(block.text)));
});

it('finds its blocks under the opcodes a bundle gives them', () => {
  const project = runtime(target([['defineConstant', {NAME: 'size', VALUE: '5'}]], {id: 'bundle_values'}));
  const values = new NamedValuesExtension(host(project, 'en', (opcode) => `bundle_values_${opcode}`).scratch);
  expect(values.constant({NAME: 'size'})).toBe('5');
});

it('registers once, and refuses to run sandboxed', async () => {
  const {scratch, registered} = host(runtime());
  vi.stubGlobal('Scratch', scratch);
  vi.resetModules();
  await import('../src/index.js');
  expect(registered).toHaveLength(1);
  scratch.extensions.unsandboxed = false;
  vi.resetModules();
  await expect(import('../src/index.js')).rejects.toThrow('must run unsandboxed');
});

it('publishes itself on the runtime for the Properties panel of the editor', () => {
  const project = runtime(target(scripts));
  const values = new NamedValuesExtension(host(project).scratch);
  expect((project as unknown as Record<string, unknown>).ext_kubohiroyanamedvalues).toBe(values);
  expect(values.getInspectorConstants()).toEqual([{name: 'size', value: '5', targetId: 'cat', blockId: '2', read: 0}]);
});
