import {expect, it, vi} from 'vitest';
import {readVariables, writeVariables} from '../src/scope-shape.js';
import {scopeXml} from '../src/scope-editor.js';
import {CLOSURES_PORT} from '../src/scopes-port.js';
import {Scopes, type ScopeBlock, type ScopeUtility} from '../src/scopes.js';

const scope = (id: string, parent: string | null, body: string, ...names: string[]): ScopeBlock => ({
  id, opcode: 'v_scope', parent, inputs: {SUBSTACK: {block: body}},
  mutation: writeVariables(names.map((name, index) => ({id: `v${index + 1}`, name})))
});
const use = (id: string, parent: string, name = 'x'): ScopeBlock => ({id, opcode: 'v_get', parent, inputs: {}, fields: {NAME: {value: name}}});

function project(...blocks: ScopeBlock[]) {
  const retireThread = vi.fn();
  const undeclared = vi.fn();
  const scopes = new Scopes('v_scope', new Set(['v_get']), undeclared);
  const runtime = {sequencer: {retireThread}};
  const known = new Map(blocks.map((block) => [block.id, block]));
  const target = {blocks: {_cache: {inputs: {}}, getBlock: (id: string) => known.get(id)}, runtime};
  /** A script without the compiler, with one frame for every block it is in. */
  const thread = () => {
    const stack: {id: string; executionContext: {scopeDepth?: number}}[] = [];
    const util = (): ScopeUtility => ({
      thread: {target, stackFrames: stack, peekStack: () => stack.at(-1)!.id},
      stackFrame: stack.at(-1)!.executionContext, startBranch: vi.fn()
    });
    const {thread: self} = {thread: {target, stackFrames: stack, peekStack: () => stack.at(-1)!.id}};
    const at = (): ScopeUtility => ({...util(), thread: self});
    return {
      enter: (id: string, args = {}) => {
        stack.push({id, executionContext: {}});
        scopes.run(args, at());
      },
      leave: () => {
        scopes.run({}, at());
        stack.pop();
      },
      cut: () => void stack.pop(),
      self,
      capture: (id: string) => scopes.capture(id, self),
      ask: (names: string[], id: string) => scopes.read(names, id, self),
      write: (id: string, name: string, value: unknown) => {
        stack.push({id, executionContext: {}});
        scopes.update(name, at(), () => value);
        stack.pop();
      },
      read: (id: string, name: string) => {
        stack.push({id, executionContext: {}});
        const value = scopes.get(name, at());
        stack.pop();
        return value;
      }
    };
  };
  return {thread, undeclared, retireThread, runtime};
}

it('saves variables as two lists, and reads broken ones as none', () => {
  const variables = [{id: 'v1', name: 'x'}, {id: 'v3', name: '"合計"'}];
  const {ids, names} = writeVariables(variables);
  expect(readVariables(ids, names)).toEqual(variables);
  expect(readVariables('["v1","v2"]', '["x"]')).toEqual([{id: 'v1', name: 'x'}]);
  for (const broken of [undefined, '{', '{}', '[1]']) expect(readVariables(broken, names)).toEqual([]);
  expect(scopeXml('v_scope')).toContain('type="v_scope"');
});

it('gives every script its own values, also when they run at the same time', () => {
  const {thread} = project(scope('s', null, 'a', 'x'), use('a', 's'));
  const [first, second] = [thread(), thread()];
  first.enter('s', {v1: 1});
  second.enter('s', {v1: 2});
  expect([first.read('a', 'x'), second.read('a', 'x')]).toEqual([1, 2]);
});

it('forgets a scope that a stopped custom block left', () => {
  const {thread} = project(scope('s', null, 'a', 'x'), use('a', 's'));
  const script = thread();
  script.enter('s', {v1: 'outer'});
  script.enter('s', {v1: 'inner'});
  expect(script.read('a', 'x')).toBe('inner');
  script.cut();
  expect(script.read('a', 'x')).toBe('outer');
});

it('stops a script that uses a variable outside its scope', () => {
  const {thread, undeclared, retireThread} = project(
    {...scope('s', null, 'f', 'x'), inputs: {SUBSTACK: {block: 'f'}, v1: {block: 'first'}}}, use('first', 's'),
    {id: 'f', opcode: 'functions_anonymousFunction', parent: 's', inputs: {SUBSTACK: {block: 'a'}}}, use('a', 'f')
  );
  // The first value of a variable is outside its scope, and an anonymous function runs by itself.
  for (const [count, id] of ['first', 'a'].entries()) {
    const script = thread();
    script.enter('s', {v1: 1});
    expect(script.read(id, 'x')).toBe('');
    expect(undeclared).toHaveBeenCalledTimes(count + 1);
    expect(retireThread).toHaveBeenCalledTimes(count + 1);
  }
});

it('gives an anonymous function a copy of the variables it uses, which it cannot change', () => {
  // scope x, y, z { f = function { use x; scope y = (y) { use y; g = function { use z; use w } } } }
  const f: ScopeBlock = {id: 'f', opcode: 'functions_anonymousFunction', parent: 's', inputs: {SUBSTACK: {block: 'a'}}};
  const inner = scope('t', 'a', 'b', 'y');
  const {thread, undeclared, retireThread, runtime} = project(
    scope('s', null, 'f', 'x', 'y', 'z'), f, {...use('a', 'f'), next: 't'},
    {...inner, inputs: {...inner.inputs, v1: {block: 'first'}}}, use('first', 't', 'y'), {...use('b', 't', 'y'), next: 'g'},
    {...f, id: 'g', parent: 'b', inputs: {SUBSTACK: {block: 'c'}}}, {...use('c', 'g', 'z'), next: 'd'}, use('d', 'c', 'w')
  );
  const script = thread();
  script.enter('s', {v1: 1, v2: {list: [2]}, v3: 3});
  const values = script.capture('f');
  expect(script.ask(['x', 'z', 'w'], 'f')).toEqual({x: 1, z: 3});
  // `w` is nowhere, and is reported when it is used.
  expect(values).toEqual({x: 1, y: {list: [2]}, z: 3});
  script.write('f', 'x', 100);

  const called = thread();
  Object.assign(runtime, {[CLOSURES_PORT]: {scopeVariables: (of: object) => (of === called.self ? values : undefined)}});
  expect(called.read('a', 'x')).toBe(1);
  expect(String(called.read('first', 'y'))).toBe('{"list":[2]}');
  called.enter('t', {v1: 'own'});
  expect(called.read('b', 'y')).toBe('own');
  // Inside a function, a block sees the own variables and the copies, and nothing that was not copied.
  expect(called.ask(['x', 'y', 'w'], 'b')).toMatchObject({x: 1});
  expect(called.ask(['y', 'w'], 'b')).toEqual({y: 'own'});
  // A function in the function gets them from both.
  expect(called.capture('g')).toEqual({z: 3});
  expect(undeclared).not.toHaveBeenCalled();
  called.write('a', 'x', 5);
  expect(undeclared).toHaveBeenLastCalledWith({name: 'x', readOnly: true});
  expect(retireThread).toHaveBeenLastCalledWith(called.self);
  expect(called.read('a', 'x')).toBe(1);
});
