import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {chromium, expect, type Browser} from '@playwright/test';
import manifest from '../samples/manifest.json' with {type: 'json'};
import {serveEditorRuntime} from '@kubohiroya/turbowarp-plus-editor-test-runtime';

let server: Awaited<ReturnType<typeof serveEditorRuntime>>;
let browser: Browser;
before(async () => {
  server = await serveEditorRuntime({script: fileURLToPath(new URL('./browser/vm.page.ts', import.meta.url))});
  browser = await chromium.launch({headless: true});
});
after(async () => {
  await browser?.close();
  await server?.close();
});

test('definitions reach running scripts and menus, follow edits, and survive saving', async () => {
  const page = await browser.newPage({viewport: {width: 1000, height: 700}});
  page.setDefaultTimeout(5000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const call = (name: string, ...args: unknown[]): Promise<unknown> => page.evaluate(
    ([key, rest]) => (globalThis as unknown as {values: Record<string, (...values: unknown[]) => unknown>}).values[key]!(...rest),
    [name, args] as const
  );
  try {
    await page.goto(server.url);
    await page.evaluate(() => (globalThis as unknown as {setup(language: string): Promise<void>}).setup('ja'));
    if (process.env.SCREENSHOT) await page.screenshot({path: process.env.SCREENSHOT});
    const first = {constant: '北,東,南,西', choice: '東', inside: true, outside: false, item: '西', count: 4};
    for (const compiled of [false, true]) assert.deepEqual(await call('run', compiled), first);
    assert.deepEqual(await call('inspected'), [{name: '全方向', value: '北,東,南,西', blockId: 'defineConstant', read: 2}]);
    assert.match(String(await call('label', 'declare')), /向き.*の値は.*方向.*から選ぶ/);
    assert.match(String(await call('label', 'declareList')), /名簿.*の各項目は Schema.*Player.*に従う/);
    assert.deepEqual(await call('listSchema'), {schema: {title: 'Player'}, blockId: 'declareList'});
    await call('edit', 'declareList', 'SCHEMA', 'Member');
    await expect.poll(() => call('listSchema')).toEqual({schema: {title: 'Member'}, blockId: 'declareList'});

    // An edited constant reaches the choices made from it; a choice that is gone reads as empty text.
    await call('edit', 'defineConstant', 'VALUE', '上,下');
    const edited = {constant: '上,下', choice: '', inside: false, outside: true, item: '', count: 2};
    for (const compiled of [false, true]) await expect.poll(() => call('run', compiled)).toEqual(edited);

    const {x, y} = await call('menuPoint', 'choice', 'CHOICE') as {x: number; y: number};
    await page.mouse.click(x, y);
    const items = page.locator('.blocklyDropDownDiv .goog-menuitem');
    await expect(items.filter({hasText: '方向：下'})).toBeVisible();
    if (process.env.SCREENSHOT) await page.screenshot({path: process.env.SCREENSHOT.replace('.png', '-menu.png')});
    await items.filter({hasText: '方向：下'}).click();
    for (const compiled of [false, true]) await expect.poll(() => call('run', compiled)).toEqual({...edited, choice: '下'});

    assert.deepEqual(await call('reload'), ['kubohiroyanamedvalues']);
    for (const compiled of [false, true]) assert.deepEqual(await call('run', compiled), {...edited, choice: '下'});
    // Saving gives the blocks shorter ids.
    assert.deepEqual((await call('listSchema') as {schema: unknown}).schema, {title: 'Member'});
    assert.deepEqual(await call('sample'), manifest.samples[0]!.expected);
    assert.deepEqual(await call('saveSample'), {...manifest.samples[1]!.expected, moving: true});
    const answer = {joined: '{"a":[2]}!', same: true, different: false, contains: true, best: '{"a":[1]}', items: [{a: [1]}, {a: [2]}, {a: [1]}]};
    assert.deepEqual(await call('held'), {answers: [answer, answer], reloaded: {...answer, storage: 'native'}});
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});
