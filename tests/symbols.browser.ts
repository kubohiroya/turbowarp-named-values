import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {chromium, expect, type Browser, type Page} from '@playwright/test';
import {serveEditorRuntime} from '@kubohiroya/turbowarp-plus-editor-test-runtime';

type Definitions = [string, {id: string; name: string; scope: string; use: string}[]][];
let server: Awaited<ReturnType<typeof serveEditorRuntime>>;
let browser: Browser;
before(async () => {
  server = await serveEditorRuntime({script: fileURLToPath(new URL('./browser/symbols.page.ts', import.meta.url))});
  browser = await chromium.launch({headless: true});
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function editor(run: (page: Page, call: <T = unknown>(name: string, ...args: unknown[]) => Promise<T>) => Promise<void>) {
  const page = await browser.newPage({viewport: {width: 1000, height: 700}});
  page.setDefaultTimeout(5000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.goto(server.url);
    await page.evaluate(() => (globalThis as unknown as {setup(language: string): Promise<void>}).setup('ja'));
    await run(page, (name, ...args) => page.evaluate(
      ([key, rest]) => (globalThis as unknown as {symbols: Record<string, (...values: unknown[]) => never>}).symbols[key]!(...rest),
      [name, args] as const
    ));
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
const shoot = async (page: Page, name: string) => {
  if (process.env.SCREENSHOT) await page.screenshot({path: process.env.SCREENSHOT.replace('.png', `-${name}.png`)});
};

test('symbols are made in a dialog and chosen by their owner', () => editor(async (page, call) => {
  const dialog = page.locator('dialog');
  const make = async (owner: string, name: string, ...choices: string[]) => {
    await call('edit', owner);
    await call('press', 'makeSymbol');
    await dialog.getByRole('textbox').fill(name);
    for (const choice of choices) await dialog.getByLabel(choice).check();
    await dialog.getByRole('button', {name: 'OK'}).click();
  };

  // The stage has no choice of scope.
  await call('edit', 'Stage');
  await call('press', 'makeSymbol');
  await expect(dialog.getByRole('radio')).toHaveCount(2);
  await dialog.getByRole('button', {name: 'OK'}).click();
  await expect(dialog.getByRole('alert')).toHaveText('名前を入れてください。');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  await make('Stage', 'start');
  await make('得点板', 'scoreChanged', 'イベント');
  await expect(dialog).toHaveCount(0);
  await call('edit', '得点板');
  await call('press', 'makeSymbol');
  await expect(dialog.getByLabel('すべて')).toBeChecked();
  await dialog.getByRole('textbox').fill('scoreChanged');
  await dialog.getByRole('button', {name: 'OK'}).click();
  await expect(dialog.getByRole('alert')).toContainText('もう定義されています');
  const icons = (within: Page | typeof dialog, selector: string) =>
    within.locator(`${selector} svg`).evaluateAll((all) => all.map((icon) => icon.getAttribute('data-icon')));
  assert.deepEqual(await icons(dialog, 'fieldset'), ['general', 'event', 'all', 'sprite']);
  await shoot(page, 'dialog');
  await dialog.getByRole('button', {name: 'キャンセル'}).click();
  // The same name in another sprite is another symbol.
  await make('ねこ', 'scoreChanged', 'このスプライトのみ');
  const definitions = await call<Definitions>('definitions');
  assert.deepEqual(definitions.map(([owner, items]) => [owner, items.map(({name, scope, use}) => [name, scope, use])]), [
    ['Stage', [['start', 'global', 'general']]],
    ['ねこ', [['scoreChanged', 'sprite', 'general']]],
    ['得点板', [['scoreChanged', 'global', 'event']]]
  ]);
  const [stage, cat, board] = definitions.map(([, items]) => items[0]!.id);
  await expect.poll(() => call('palette')).toContain(`<field name="SYMBOL">${cat}:scoreChanged</field>`);
  assert.match(await call('palette'), /callbackData="kubohiroyanamedvalues_makeSymbol"/);

  await call('script', `${cat}:scoreChanged`);
  assert.deepEqual(await call('shown'), ['scoreChanged', 'scoreChanged']);
  for (const index of [0, 1]) {
    const {x, y} = await call<{x: number; y: number}>('point', index);
    await page.mouse.click(x, y);
    const owners = page.locator('.kubohiroya-cascade ul').first().locator('li');
    await expect(owners).toHaveText(['このスプライトのみ', 'ステージ', '得点板']);
    await owners.filter({hasText: '得点板'}).hover();
    const items = page.locator('.kubohiroya-cascade ul').last().locator('li');
    await expect(items).toHaveText(['scoreChanged']);
    assert.deepEqual(await icons(page, '.kubohiroya-cascade'), ['sprite', 'stage', 'all', 'event']);
    if (index === 0) {
      // Wait for the opening animation, for the picture.
      await page.waitForTimeout(400);
      await shoot(page, 'menu');
      await items.first().click();
    } else {
      // Focus starts on the owner of the present symbol; the keys do the same.
      await owners.filter({hasText: 'ステージ'}).focus();
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
    }
    // The closing menu lies over the next block.
    await expect(page.locator('.blocklyDropDownDiv')).toBeHidden();
  }
  await expect.poll(() => call('shown')).toEqual(['得点板：scoreChanged', '得点板：scoreChanged']);
  const value = `{"$symbol":"${board}"}`;
  for (const compiled of [false, true]) await expect.poll(() => call('run', compiled)).toEqual({value, name: 'scoreChanged'});

  // Renaming the symbol and the sprite changes what is shown, and no reference.
  await call('press', 'manageSymbols');
  await shoot(page, 'manage');
  await expect(dialog.getByRole('listitem').filter({hasText: 'イベント'})).toContainText('イベント範囲：すべて2個のブロックで使用');
  await dialog.getByRole('listitem').filter({hasText: 'イベント'}).getByRole('button', {name: '名前を変える'}).click();
  await dialog.getByRole('textbox').fill('changed');
  await dialog.getByRole('button', {name: 'OK'}).click();
  await dialog.getByRole('button', {name: '閉じる'}).click();
  await call('rename', '得点板', 'Board');
  await expect.poll(() => call('shown')).toEqual(['Board：changed', 'Board：changed']);
  for (const compiled of [false, true]) assert.deepEqual(await call('run', compiled), {value, name: 'changed'});

  assert.deepEqual(await call('reload'), [1, 1, 1]);
  assert.deepEqual((await call<Definitions>('definitions')).map(([, items]) => items[0]!.id), [stage, cat, board]);
  await expect.poll(() => call('shown')).toEqual(['Board：changed', 'Board：changed']);
  for (const compiled of [false, true]) assert.deepEqual(await call('run', compiled), {value, name: 'changed'});

  // Without its sprite the symbol is missing, and the blocks say so. It can be defined again under the same id.
  await call('remove', 'Board');
  await expect.poll(() => call('shown')).toEqual(['⚠ changed（定義なし）', '⚠ changed（定義なし）']);
  await call('press', 'manageSymbols');
  await dialog.getByRole('button', {name: 'ステージに定義する'}).click();
  await dialog.getByRole('button', {name: '閉じる'}).click();
  await expect.poll(() => call('shown')).toEqual(['ステージ：changed', 'ステージ：changed']);
  for (const compiled of [false, true]) assert.deepEqual(await call('run', compiled), {value, name: 'changed'});

  // Deleting asks first, and tells the number of uses.
  await call('press', 'manageSymbols');
  await dialog.getByRole('listitem').filter({hasText: '2個のブロック'}).getByRole('button', {name: '削除'}).click();
  await expect(dialog).toContainText('2個のブロックが');
  await dialog.getByRole('button', {name: '削除'}).click();
  await dialog.getByRole('button', {name: '閉じる'}).click();
  await expect.poll(() => call('shown')).toEqual(['⚠ changed（定義なし）', '⚠ changed（定義なし）']);
}));

test('events reach a block of another sprite, also after loading a project with no other blocks', () => editor(async (page, call) => {
  const dialog = page.locator('dialog');
  await call('edit', 'ねこ');
  await call('press', 'makeEvent');
  await expect(dialog.getByLabel('イベント')).toBeChecked();
  await dialog.getByRole('textbox').fill('scored');
  await dialog.getByRole('button', {name: 'OK'}).click();
  await expect.poll(() => call('eventOffered')).toMatch(/:scored$/);
  await call('eventScripts', await call('eventOffered'), '得点板');
  await expect.poll(() => call('receiver', '得点板')).toEqual({shown: 'ねこ：scored', above: false, below: false});
  await shoot(page, 'receiver');
  for (const compiled of [false, true]) assert.deepEqual(await call('run', compiled), {value: '123end', name: ''});

  // The event is saved, although it is used by blocks for events only.
  assert.deepEqual(await call('reload'), [0, 1, 0]);
  assert.deepEqual(await call('receiver', '得点板'), {shown: 'ねこ：scored', above: false, below: false});
  for (const compiled of [false, true]) assert.deepEqual(await call('run', compiled), {value: '123end', name: ''});
}));

test('blocks show short names right after a change of sprite and after loading', () => editor(async (page, call) => {
  const dialog = page.locator('dialog');
  await call('edit', 'ねこ');
  await call('press', 'makeSymbol');
  await dialog.getByRole('textbox').fill('mine');
  await dialog.getByLabel('このスプライトのみ').check();
  await dialog.getByRole('button', {name: 'OK'}).click();
  await call('press', 'makeConstant');
  await dialog.getByLabel('名前').fill('speed');
  await dialog.getByLabel('値').fill('5');
  await dialog.getByRole('button', {name: 'OK'}).click();
  const [mine, speed] = (await call<Definitions>('definitions'))[1]![1].map(({id}) => id);
  await call('script', `${mine}:mine`);
  await call('constantScript', `${speed}:speed`);
  // The VM shows the blocks before it tells the runtime which sprite is edited.
  const shown = async () => [await call('shown'), await call('constantShown')];
  await call('edit', '得点板');
  await call('edit', 'ねこ');
  assert.deepEqual(await shown(), [['mine', 'mine'], 'speed']);
  await call('edit', 'Stage');
  await call('reload');
  await call('edit', 'ねこ');
  await expect.poll(shown).toEqual([['mine', 'mine'], 'speed']);
  await call('reload');
  await expect.poll(shown).toEqual([['mine', 'mine'], 'speed']);
}));

test('sprites that are duplicated, added from a file or cloned keep symbols apart', () => editor(async (page, call) => {
  const dialog = page.locator('dialog');
  await call('edit', 'ねこ');
  for (const [name, scope] of [['mine', 'このスプライトのみ'], ['near', 'すべて']] as const) {
    await call('press', 'makeSymbol');
    await dialog.getByRole('textbox').fill(name);
    await dialog.getByLabel(scope).check();
    await dialog.getByRole('button', {name: 'OK'}).click();
  }
  const items = async (sprite: string) => (await call<Definitions>('definitions')).find(([name]) => name === sprite)?.[1] ?? [];
  const [mine, near] = (await items('ねこ')).map(({id}) => id);
  await call('script', `${mine}:mine`);
  await call('script', `${near}:near`);
  const own = [`${mine}:mine`, `${mine}:mine`, `${near}:near`, `${near}:near`].sort();
  const saved = async (sprite: string) => (await call<string[]>('saved', sprite)).sort();
  await expect.poll(() => saved('ねこ')).toEqual(own);
  assert.deepEqual(await call('clone', 'ねこ'), {stored: 0});
  await call('exported', 'ねこ');

  const check = async (sprite: string) => {
    await expect.poll(async () => (await items(sprite)).map(({name, scope}) => [name, scope])).toEqual([['mine', 'sprite']]);
    const {id} = (await items(sprite))[0]!;
    assert.notEqual(id, mine);
    await expect.poll(() => saved(sprite)).toEqual([`${id}:mine`, `${id}:mine`, `${near}:near`, `${near}:near`].sort());
    assert.deepEqual(await saved('ねこ'), own);
    return id;
  };
  await call('duplicate', 'ねこ');
  const duplicated = await check('ねこ2');
  await expect.poll(async () => (await call<string[]>('shown')).sort()).toEqual(['mine', 'mine', 'ねこ：near', 'ねこ：near']);
  await call('imported');
  const added = await check('ねこ3');
  assert.notEqual(added, duplicated);

  // Blocks dragged to another sprite get a symbol of that sprite.
  await call('drag', 'ねこ2', '得点板');
  await expect.poll(async () => (await items('得点板')).length).toBe(1);
  const [dragged] = await items('得点板');
  assert.ok(dragged && ![mine, duplicated, added].includes(dragged.id));
  await expect.poll(() => saved('得点板')).toEqual([`${dragged.id}:mine`]);

  // All of it is the same after saving.
  const before = await call('definitions');
  await call('reload');
  await page.waitForTimeout(200);
  assert.deepEqual(await call('definitions'), before);
}));

test('constants are made in a dialog with their value, and follow a change', () => editor(async (page, call) => {
  const dialog = page.locator('dialog');
  await call('edit', '得点板');
  await call('press', 'makeConstant');
  await dialog.getByLabel('名前').fill('最大人数');
  await dialog.getByLabel('値').fill('5');
  await shoot(page, 'constant');
  await dialog.getByRole('button', {name: 'OK'}).click();
  const id = (await call<Definitions>('definitions'))[2]![1][0]!.id;
  await call('edit', 'ねこ');
  await call('constantScript', `${id}:最大人数`);
  assert.equal(await call('constantShown'), '得点板：最大人数');
  for (const compiled of [false, true]) await expect.poll(async () => (await call<{value: unknown}>('run', compiled)).value).toBe('5');
  await call('press', 'manageConstants');
  await expect(dialog.getByRole('listitem')).toContainText('値：5');
  await expect(dialog.getByRole('listitem')).toContainText('1個のブロックで使用');
  await dialog.getByRole('button', {name: '名前と値を変える'}).click();
  await dialog.getByLabel('名前').fill('定員');
  await dialog.getByLabel('値').fill('8');
  await dialog.getByRole('button', {name: 'OK'}).click();
  await dialog.getByRole('button', {name: '閉じる'}).click();
  await expect.poll(() => call('constantShown')).toBe('得点板：定員');
  for (const compiled of [false, true]) assert.equal((await call<{value: unknown}>('run', compiled)).value, '8');
  await call('reload');
  for (const compiled of [false, true]) assert.equal((await call<{value: unknown}>('run', compiled)).value, '8');

  // A lost one is asked for its value.
  await call('remove', '得点板');
  await call('press', 'manageConstants');
  await dialog.getByRole('button', {name: 'ステージに定義する'}).click();
  await expect(dialog.getByLabel('名前')).toHaveValue('定員');
  await dialog.getByLabel('値').fill('9');
  await dialog.getByRole('button', {name: 'OK'}).click();
  await dialog.getByRole('button', {name: '閉じる'}).click();
  for (const compiled of [false, true]) await expect.poll(async () => (await call<{value: unknown}>('run', compiled)).value).toBe('9');
}));

test('variables go back to their initial values with the green flag', () => editor(async (page, call) => {
  const dialog = page.locator('dialog');
  const box = (name: RegExp) => dialog.getByRole('checkbox', {name});
  const ok = () => dialog.getByRole('button', {name: 'OK'}).click();
  const flag = async (compiled: boolean) => (await call<{value: unknown}>('run', compiled)).value;
  type Initial = {shown: string[]; above: boolean; saved: number};
  await call('variables', 'ねこ');
  await call('press', 'setInitialValues');
  await expect(dialog.getByText('クラウド変数は')).toBeVisible();
  await expect(dialog.getByRole('checkbox', {checked: true})).toHaveCount(0);
  await expect(dialog.getByLabel('体力の初期値')).toBeDisabled();
  await box(/^体力/).check();
  await dialog.getByLabel('体力の初期値').fill('3');
  await box(/^持ち物/).check();
  await expect(dialog.getByLabel('持ち物の初期値')).toHaveValue('剣\n盾');
  await dialog.getByLabel('持ち物の初期値').fill('剣');
  await box(/^value/).check();
  await shoot(page, 'initial-values');
  await ok();
  await expect.poll(() => call('initial', 'ねこ')).toEqual({shown: ['体力＝3、持ち物＝1項目'], above: false, saved: 1} satisfies Initial);
  assert.equal((await call<Initial>('initial', 'Stage')).saved, 1);
  await shoot(page, 'initial-block');
  for (const compiled of [false, true]) {
    await call('setVariable', 'ねこ', '体力', 1);
    await call('setVariable', 'ねこ', '持ち物', []);
    await call('setVariable', 'Stage', '最高点', 120);
    assert.equal(await flag(compiled), 3);
    assert.deepEqual([await call('variable', 'ねこ', '持ち物'), await call('variable', 'Stage', '最高点')], [['剣'], 120]);
  }

  // The pencil and the menu of a variable open it again. One step for undo.
  await page.locator('[data-initial-values=edit]').click();
  await expect(dialog.getByLabel('体力の初期値')).toHaveValue('3');
  await dialog.getByRole('button', {name: 'キャンセル'}).click();
  assert.equal(await call('variableMenu'), '「体力」の初期値…');
  await expect(dialog.getByLabel('体力の初期値')).toBeFocused();
  await page.keyboard.type('5');
  await page.keyboard.press('Enter');
  await expect(dialog).toHaveCount(0);
  await expect.poll(async () => (await call<Initial>('initial', 'ねこ')).shown).toEqual(['体力＝5、持ち物＝1項目']);
  await page.waitForTimeout(50);
  await call('undo', false);
  await expect.poll(() => flag(true)).toBe(3);
  await call('undo', true);
  await expect.poll(() => flag(true)).toBe(5);

  // It follows a rename, also in a duplicate, and a variable that comes back.
  await call('renameVariable', 'ねこ', '体力', 'ライフ');
  await expect.poll(async () => (await call<Initial>('initial', 'ねこ')).shown).toEqual(['ライフ＝5、持ち物＝1項目']);
  await call('run', false);
  await call('duplicate', 'ねこ');
  await call('edit', 'ねこ2');
  await call('run', false);
  await call('renameVariable', 'ねこ2', 'ライフ', '元気');
  await expect.poll(async () => (await call<Initial>('initial', 'ねこ2')).shown).toEqual(['元気＝5、持ち物＝1項目']);
  await call('deleteVariable', 'ねこ2', '持ち物');
  await expect.poll(async () => (await call<Initial>('initial', 'ねこ2')).shown).toEqual(['元気＝5']);
  await call('undo', false);
  await expect.poll(async () => (await call<Initial>('initial', 'ねこ2')).shown).toEqual(['元気＝5、持ち物＝1項目']);

  // All of it is there after saving, with no other block of this extension.
  await call('reload');
  for (const [sprite, name] of [['ねこ', 'ライフ'], ['ねこ2', '元気']]) await call('setVariable', sprite, name, 1);
  await call('run', true);
  assert.deepEqual([await call('variable', 'ねこ', 'ライフ'), await call('variable', 'ねこ2', '元気')], [5, 5]);

  // Without a tick, there is no block.
  await call('edit', 'ねこ');
  await call('press', 'setInitialValues');
  for (const each of await dialog.getByRole('checkbox').all()) await each.uncheck();
  await ok();
  await expect.poll(() => call('initial', 'ねこ')).toEqual({shown: [], above: false, saved: 0} satisfies Initial);
  assert.equal((await call<Initial>('initial', 'Stage')).saved, 0);
}));
