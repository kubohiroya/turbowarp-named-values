// Cross-extension tests with separately bundled classic scripts in the actual VM.
/* eslint-disable @typescript-eslint/no-explicit-any */
import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {chromium, type Browser, type Page} from '@playwright/test';
import {serveEditorRuntime} from '@kubohiroya/turbowarp-plus-editor-test-runtime';

const values = 'kubohiroyanamedvalues';
const functions = 'kubohiroyanamedfunctions';
const bundles = {
  values: fileURLToPath(new URL('../dist/turbowarp-named-values.js', import.meta.url)),
  functions: fileURLToPath(import.meta.resolve('@kubohiroya/turbowarp-named-functions/turbowarp-named-functions.js'))
};
let server: Awaited<ReturnType<typeof serveEditorRuntime>>;
let browser: Browser;
before(async () => {
  server = await serveEditorRuntime({script: fileURLToPath(new URL('./browser/consumer.page.ts', import.meta.url))});
  browser = await chromium.launch({headless: true});
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function editor(run: (page: Page, load: (bundle: keyof typeof bundles) => Promise<void>) => Promise<void>) {
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(server.url);
    await page.evaluate(async () => {
      const w = globalThis as any;
      const host = await w.EditorRuntime.start(document.getElementById('workspace'), {locale: 'en'});
      const {vm} = host;
      w.Scratch = {
        ...w.EditorRuntime.vmModules.ScratchCommon,
        translate: Object.assign((m: any) => typeof m === 'string' ? m : m.default, {language: 'en', setup: () => undefined}),
        extensions: {unsandboxed: true, register: (extension: unknown) => { w.extension = extension; }},
        gui: {getBlockly: () => host.getBlockly()}, vm
      };
      w.host = host;
      w.consumer = new w.Consumer(vm.runtime);
    });
    await run(page, async key => {
      await page.addScriptTag({path: bundles[key]});
      await page.evaluate(() => {
        const w = globalThis as any;
        w.host.registerExtension(w.extension);
      });
    });
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

const text = (value: string) => [1, [10, value]];
const block = (opcode: string, parent: string | null, extra = {}) =>
  ({opcode, parent, next: null, topLevel: !parent, shadow: false, inputs: {}, fields: {}, ...extra});
const costume = {name: 'blank', assetId: '00000000000000000000000000000000', md5ext: '00000000000000000000000000000000.svg',
  dataFormat: 'svg', rotationCenterX: 0, rotationCenterY: 0};
const base = {variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {}, sounds: [], currentCostume: 0, volume: 100, costumes: [costume]};
const project = (blocks: object) => ({
  targets: [
    {...base, name: 'Stage', isStage: true, layerOrder: 0, tempo: 60, videoTransparency: 50, videoState: 'off'},
    {...base, name: 'Shop', isStage: false, layerOrder: 1, visible: true, x: 0, y: 0, size: 100, direction: 90, draggable: false,
      rotationStyle: 'all around', variables: {fn: ['fn', ''], updated: ['updated', '']}, blocks}
  ],
  monitors: [], extensions: [values, functions], meta: {semver: '3.0.0', vm: '0.2.0', agent: 'test'}
});

const field = {NAME: ['minimum', null]};
const closure = {
  flag: block('event_whenflagclicked', null, {x: 20, y: 20, next: 'scope'}),
  scope: block(values + '_scope', 'flag', {mutation: {tagName: 'mutation', children: [], ids: '["v1"]', names: '["minimum"]'},
    inputs: {v1: text('100'), SUBSTACK: [2, 'keep']}}),
  keep: block('data_setvariableto', 'scope', {next: 'change', fields: {VARIABLE: ['fn', 'fn']}, inputs: {VALUE: [3, 'anonymous', [10, '']]}}),
  anonymous: block(functions + '_anonymousFunction', 'keep', {inputs: {PARAMETERS: text('price'), SUBSTACK: [2, 'give']}}),
  give: block(functions + '_returnValue', 'anonymous', {inputs: {VALUE: [2, 'compare']}}),
  compare: block('operator_gt', 'give', {inputs: {OPERAND1: [3, 'price', [10, '']], OPERAND2: [3, 'read', [10, '']]}}),
  price: block(functions + '_functionArgument', 'compare', {inputs: {PATH: text('price')}}),
  read: block(values + '_scopeVariable', 'compare', {fields: field}),
  change: block(values + '_setScopeVariable', 'keep', {fields: field, inputs: {VALUE: text('200')}})
};

const threshold = block(values + '_scopeVariable', 'record', {fields: field});
const remember = block('data_setvariableto', 'change', {
  fields: {VARIABLE: ['updated', 'updated']}, inputs: {VALUE: [3, 'threshold', [10, '']]}
});
const priceProject = project({
  ...closure, threshold, record: remember,
  change: {...closure.change, next: 'record'}
});

for (const order of [['values', 'functions'], ['functions', 'values']] as const) {
  test(`a consumer invokes a closure after its scope exits (${order.join(' then ')})`, {timeout: 30000}, () => editor(async (page, load) => {
    await load(order[0]);
    await load(order[1]);
    // Test Runtime 0.3.6 has no compiler hook for anonymous function bodies. Do not count
    // a compiler fallback in this host as a compiled run.
    const compiler = await page.evaluate(() => Boolean((globalThis as any).host.vm.getHostParts?.().compiler));
    for (const enabled of compiler ? [false, true] : [false]) {
      await page.evaluate(p => (globalThis as any).host.loadProject(p), priceProject);
      const report = await page.evaluate(async enabled => {
        const {host: {vm}, consumer} = globalThis as any;
        vm.setCompilerOptions({enabled});
        const {runtime} = vm;
        const compiled: boolean[] = [];
        const capture = () => {
          runtime.greenFlag();
          compiled.push(Boolean(runtime.threads[0]?.isCompiled));
          for (let i = 0; i < 10; i++) runtime._step();
        };
        const target = runtime.targets[1];
        target.variables.fn.value = '';
        target.variables.updated.value = '';
        capture();
        const fn = target.variables.fn.value;
        const clone = target.makeClone();
        runtime.addTarget(clone);
        const answers = await Promise.all([consumer.call(fn, {price: 150}, target.id), consumer.call(fn, {price: 75}, clone.id)]);
        const updated = String(target.variables.updated.value);
        const captured = String(JSON.parse(fn).with.scope.minimum);
        // Supply the blank SVG omitted by the in-memory fixture.
        const {storage} = runtime;
        const data = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>');
        const asset = storage.createAsset(storage.AssetType.ImageVector, 'svg', data, null, true);
        for (const {sprite} of runtime.targets) {
          delete sprite.costumes[0].broken;
          Object.assign(sprite.costumes[0], {asset, assetId: asset.assetId, md5: asset.assetId + '.svg'});
        }
        const blob = await vm.saveProjectSb3();
        await vm.loadProject(await blob.arrayBuffer());
        const restored = runtime.targets[1];
        // Function IDs survive SB3 block renumbering. Check both sides before recreating the closure.
        const saved = restored.variables.fn.value;
        const afterLoad = await Promise.all([150, 75].map(price => consumer.call(saved, {price}, restored.id)));
        capture();
        const recreated = await consumer.call(restored.variables.fn.value, {price: 150}, restored.id);
        return {captured, compiled, updated, answers, afterLoad, recreated};
      }, enabled);
      assert.deepEqual(report, {captured: '100', compiled: [enabled, enabled], updated: '200',
        answers: [{ok: true, value: true}, {ok: true, value: false}],
        afterLoad: [{ok: true, value: true}, {ok: true, value: false}], recreated: {ok: true, value: true}});
    }
  }));
}

test('a separate consumer tracks symbols by id and preserves both constant forms', () => editor(async (page, load) => {
  assert.deepEqual(await page.evaluate(() => {
    const {consumer} = globalThis as any;
    return [consumer.menu('stage'), consumer.resolve('name', 'stage'), consumer.call('f', {}, 'stage')];
  }), [[], undefined, undefined]);
  await load('values');
  const p = project({named: block(values + '_defineConstant', null, {x: 10, y: 10, inputs: {NAME: text('limit'), VALUE: text('42')}})});
  p.extensions = [values];
  await page.evaluate(p => (globalThis as any).host.loadProject(p), p);
  const report = await page.evaluate(() => {
    const {host: {vm: {runtime}}, Consumer, consumer, extension} = globalThis as any;
    const port = Symbol.for('@kubohiroya/turbowarp-named-values/symbols/v1');
    const v2 = Symbol.for('@kubohiroya/turbowarp-named-values/symbols/v2');
    const {store} = extension.made;
    const target = runtime.targets[1];
    const {id} = target;
    const empty = consumer.menu(id);
    const definition = {kind: 'symbol', name: 'ready', scope: 'sprite', use: 'event'};
    const hit = store.create(id, definition);
    const item = consumer.menu(id)[0];
    const saved = item.value;
    const outside = consumer.resolve(saved, runtime.targets[0].id).code;
    const alias = new Consumer(runtime, (opcode: string) => 'bundle_' + opcode);
    alias.connect();
    alias.connect();
    for (const opcode of ['example_send', 'bundle_receive']) {
      target.blocks._blocks[opcode] = {opcode, fields: {EVENT: {value: saved}}};
    }
    runtime.emitProjectChanged();
    const places = store.placesOf(hit.id).length;
    store.update(hit.id, {name: 'go'});
    const renamed = consumer.resolve(saved, id).value.name;
    const updated = ['example_send', 'bundle_receive'].every(opcode => target.blocks._blocks[opcode].fields.EVENT.value === hit.id + ':go');
    alias.disconnect();
    store.remove(hit.id);
    store.create(id, definition);
    const deleted = consumer.resolve(saved, id).code;
    const notifications = [consumer.changes, alias.changes];
    runtime[v2] = runtime[port];
    delete runtime[port];
    const missing = consumer.menu(id);
    const max = store.create(id, {kind: 'constant', name: 'limit', scope: 'global', use: 'general', value: '007'});
    runtime[port] = runtime[v2];
    consumer.connect();
    consumer.connect();
    store.update(max.id, {name: 'capacity'});
    notifications.push(consumer.changes);
    const constants = [extension.symbolConstant({CONSTANT: max.id + ':limit'}), extension.constant({NAME: 'limit'})];
    return {empty, places, renamed, updated, deleted, outside, notifications, missing, constants, accepts: consumer.getInfo().menus.events.acceptReporters};
  });
  assert.deepEqual(report, {empty: [], places: 2, renamed: 'go', updated: true, deleted: 'NOT_FOUND', outside: 'OUT_OF_SCOPE',
    notifications: [4, 1, 5], missing: [], constants: ['007', '42'], accepts: false});
}));

test('nested objects and arrays stay in the closure, and a different version cannot provide its scope', () =>
  editor(async (page, load) => {
    await load('functions');
    await load('values');
    const payload = [{key: 100}, ['item']];
    const p = project({
      ...closure,
      scope: {...closure.scope, inputs: {v1: [3, 'json', [10, '']], SUBSTACK: [2, 'keep']}},
      json: block(values + '_jsonValue', 'scope', {inputs: {TEXT: text(JSON.stringify(payload))}}),
      give: block(functions + '_returnValue', 'anonymous', {inputs: {VALUE: [3, 'read', [10, '']]}}),
      read: block(values + '_scopeVariable', 'give', {fields: field})
    });
    await page.evaluate(p => (globalThis as any).host.loadProject(p), p);
    const report = await page.evaluate(async () => {
      const {host: {vm: {runtime}}, consumer} = globalThis as any;
      runtime.setCompilerOptions({enabled: false});
      const value = () => {
        runtime.greenFlag();
        for (let i = 0; i < 10; i++) runtime._step();
        return runtime.targets[1].variables.fn.value;
      };
      const fn = value();
      const result = await consumer.call(fn, {price: 150}, runtime.targets[1].id);
      const key = '@kubohiroya/turbowarp-named-values/scopes/';
      runtime[Symbol.for(key + 'v2')] = runtime[Symbol.for(key + 'v1')];
      delete runtime[Symbol.for(key + 'v1')];
      return {result, captured: JSON.parse(fn).with.scope.minimum, absent: JSON.parse(value()).with};
    });
    assert.deepEqual(report, {result: {ok: true, value: payload}, captured: payload, absent: undefined});
  }));

test('a function cannot reassign a captured variable', () => editor(async (page, load) => {
  await load('values');
  await load('functions');
  let refused = 0;
  page.on('console', message => {
    if (message.type() === 'error' && message.text().includes('cannot change the variable "minimum"')) refused++;
  });
  const p = project({
    ...closure,
    anonymous: block(functions + '_anonymousFunction', 'keep', {inputs: {PARAMETERS: text('price'), SUBSTACK: [2, 'write']}}),
    write: block(values + '_setScopeVariable', 'anonymous', {next: 'give', fields: field, inputs: {VALUE: text('400')}}),
    give: {...closure.give, parent: 'write'}
  });
  await page.evaluate(p => (globalThis as any).host.loadProject(p), p);
  const report = await page.evaluate(async () => {
    const {host: {vm: {runtime}}, consumer} = globalThis as any;
    runtime.setCompilerOptions({enabled: false});
    runtime.greenFlag();
    for (let i = 0; i < 10; i++) runtime._step();
    const target = runtime.targets[1];
    const result = await consumer.call(target.variables.fn.value, {price: 150}, target.id);
    return {result, minimum: JSON.parse(target.variables.fn.value).with.scope.minimum};
  });
  // The function stopped itself, so its caller receives no value, as for 'stop this script'.
  assert.deepEqual(report, {result: {ok: true, value: null}, minimum: '100'});
  assert.equal(refused, 1);
}));
