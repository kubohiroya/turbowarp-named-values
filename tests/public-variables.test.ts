import {describe, expect, it, vi} from 'vitest';
import {createExtension, PUBLIC_VARIABLES, setVariablePublic, type PublicVariablesPort} from '../src/bundle-module.js';
import {host, ID, runtime, target} from './helpers.js';

function project() {
  const sprite = {};
  const actor = (id: string, isOriginal: boolean, value: unknown) => ({
    ...target([], {targetId: id, isOriginal}), sprite,
    variables: {hp: {type: '', name: 'HP', value}, list: {type: 'list', name: 'list', value: []},
      cloud: {type: '', name: 'cloud', isCloud: true, value: 8}},
    extensionStorage: {} as Record<string, unknown>
  });
  const owner = actor('owner', true, 100);
  const clone = actor('clone', false, {items: [50]});
  const other = {...actor('other', true, 999), sprite: {}};
  const stage = {...actor('stage', true, 0), isStage: true};
  const vm = Object.assign(runtime(stage, owner, clone, other), {emitProjectChanged: () => vm.changed()});
  createExtension(host(vm).scratch);
  const port: PublicVariablesPort = Reflect.get(vm, PUBLIC_VARIABLES);
  return {vm, port, owner, clone, other};
}

describe('public variables', () => {
  it('reads a chosen instance, copies nested values and respects revocation immediately', () => {
    const {vm, port, owner} = project();
    const changed = vi.fn();
    const unsubscribe = port.onChange(changed);
    expect(port.read('stage', 'clone', 'hp')).toEqual({ok: false, code: 'PRIVATE'});
    expect(setVariablePublic(vm, 'owner', 'hp', true)).toBe(true);
    expect(port.read('stage', 'owner', 'hp')).toEqual({ok: true, value: 100});
    const result = port.read('stage', 'clone', 'hp');
    if (!result.ok) throw Error(result.code);
    (result.value as {items: number[]}).items.push(1);
    expect(port.read('stage', 'clone', 'hp')).toEqual({ok: true, value: {items: [50]}});
    owner.variables.hp.name = 'Life';
    expect(port.list('stage', 'owner')).toEqual([{variableId: 'hp', name: 'Life'}]);
    expect(port.read('stage', 'other', 'hp')).toMatchObject({ok: false});
    expect(port.list('removed', 'owner')).toEqual([]);
    expect(port.read('removed', 'clone', 'hp')).toMatchObject({ok: false});
    unsubscribe();
    setVariablePublic(vm, 'owner', 'hp', false);
    expect(changed).toHaveBeenCalledTimes(1);
    expect(port.list('stage', 'owner')).toEqual([]);
    expect(port.read('stage', 'clone', 'hp')).toMatchObject({code: 'PRIVATE'});
  });

  it('rejects nonlocals and ignores invalid or stale declarations', () => {
    const {vm, port, owner, clone} = project();
    for (const id of ['clone', 'stage', 'gone']) expect(setVariablePublic(vm, id, 'hp', true)).toBe(false);
    for (const id of ['list', 'cloud', 'missing', '__proto__']) {
      expect(setVariablePublic(vm, 'owner', id, true)).toBe(false);
    }
    owner.extensionStorage[ID] = {version: 1, publicVariables: [
      {variableId: 'cloud', access: 'read'}, {variableId: 'hp', access: 'write'}, null
    ]};
    expect(port.list('stage', 'owner')).toEqual([]);
    setVariablePublic(vm, 'owner', 'hp', true);
    Reflect.deleteProperty(owner.variables, 'hp');
    Object.assign(owner.variables, {hp2: {name: 'HP', type: '', value: 20}});
    expect(port.read('stage', 'clone', 'hp')).toMatchObject({ok: false});
    expect(port.list('stage', 'owner')).toEqual([]);
    vm.targets.splice(vm.targets.indexOf(clone), 1);
    expect(port.read('stage', 'clone', 'hp')).toMatchObject({code: 'NO_TARGET'});
  });

  it('preserves other storage, including unknown entries, and rejects unknown versions', () => {
    const {vm, port, owner} = project();
    const saved = {version: 1, definitions: [{id: 'a'}], extra: 7, publicVariables: [{future: true}]};
    owner.extensionStorage[ID] = structuredClone(saved);
    setVariablePublic(vm, 'owner', 'hp', true);
    setVariablePublic(vm, 'owner', 'hp', false);
    expect(owner.extensionStorage[ID]).toEqual(saved);
    owner.extensionStorage[ID] = {version: 2, publicVariables: [{variableId: 'hp', access: 'read'}]};
    expect(setVariablePublic(vm, 'owner', 'hp', true)).toBe(false);
    expect(port.list('stage', 'owner')).toEqual([]);
  });
});
