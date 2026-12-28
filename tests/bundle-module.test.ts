import {afterEach, expect, it, vi} from 'vitest';
import {host, ID, runtime, target} from './helpers.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('uses only the host it is given and does not register', async () => {
  vi.resetModules();
  for (const name of ['Scratch', 'window', 'document']) {
    vi.stubGlobal(name, undefined);
    Object.defineProperty(globalThis, name, {configurable: true, get() { throw new Error(`Unexpected global access: ${name}`); }});
  }
  const {bundleModuleMetadata, createExtension} = await import('../src/bundle-module.js');
  expect(bundleModuleMetadata).toEqual({formatVersion: 1, id: ID, unsandboxed: 'required'});
  const hosts = ['1', '2'].map((VALUE) => host(runtime(target([['defineConstant', {NAME: 'a', VALUE}]]))));
  const extensions = hosts.map(({scratch}) => createExtension(scratch));
  expect(extensions.map((extension) => extension.constant({NAME: 'a'}))).toEqual(['1', '2']);
  expect(hosts.flatMap(({registered}) => registered)).toEqual([]);
});
