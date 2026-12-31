import {expect, it, vi} from 'vitest';
import {readVariables, writeVariables} from '../src/scope-shape.js';
import {scopeXml} from '../src/scope-editor.js';
import {Scopes, type ScopeBlock, type ScopeUtility} from '../src/scopes.js';

const scope = (id: string, parent: string | null, body: string, ...names: string[]): ScopeBlock => ({
  id, opcode: 'v_scope', parent, inputs: {SUBSTACK: {block: body}},
  mutation: writeVariables(names.map((name, index) => ({id: `v${index + 1}`, name})))
});
const use = (id: string, parent: string): ScopeBlock => ({id, opcode: 'v_get', parent, inputs: {}});

function project(...blocks: ScopeBlock[]) {
  const retireThread = vi.fn();
  const undeclared = vi.fn();
  const scopes = new Scopes('v_scope', undeclared);
  const known = new Map(blocks.map((block) => [block.id, block]));
  const target = {blocks: {_cache: {inputs: {}}, getBlock: (id: string) => known.get(id)}, runtime: {sequencer: {retireThread}}};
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
      read: (id: string, name: string) => {
        stack.push({id, executionContext: {}});
        const value = scopes.get(name, at());
        stack.pop();
        return value;
      }
    };
  };
  return {thread, undeclared, retireThread};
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
