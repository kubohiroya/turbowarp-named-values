import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {chromium, expect, type Browser, type Page} from '@playwright/test';
import {serveEditorRuntime} from '@kubohiroya/turbowarp-plus-editor-test-runtime';

const ID = 'kubohiroyanamedvalues';
type Call = <T = unknown>(name: string, ...args: unknown[]) => Promise<T>;
let server: Awaited<ReturnType<typeof serveEditorRuntime>>;
let browser: Browser;
before(async () => {
  server = await serveEditorRuntime({script: fileURLToPath(new URL('./browser/scopes.page.ts', import.meta.url))});
  browser = await chromium.launch({headless: true});
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function editor(run: (page: Page, call: Call, log: string[]) => Promise<void>, hasTouch = false) {
  const page = await browser.newPage({viewport: {width: 1000, height: 700}, hasTouch});
  page.setDefaultTimeout(5000);
  const errors: string[] = [];
  const log: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => log.push(message.text()));
  try {
    await page.goto(server.url);
    await page.evaluate(() => (globalThis as unknown as {setup(language: string): Promise<void>}).setup('ja'));
    await run(page, (name, ...args) => page.evaluate(
      ([key, rest]) => (globalThis as unknown as {scopes: Record<string, (...values: unknown[]) => never>}).scopes[key]!(...rest),
      [name, args] as const
    ), log);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

// Blocks as XML.
const text = (value: string | number) => `<shadow type="text"><field name="TEXT">${value}</field></shadow>`;
const next = ([first, ...rest]: string[]): string =>
  first === undefined ? '' : rest.length ? first.replace(/<\/block>$/, `<next>${next(rest)}</next></block>`) : first;
const get = (name: string) => `<block type="${ID}_scopeVariable"><field name="NAME">${name}</field></block>`;
const change = (name: string, by: number, id = '') =>
  `<block type="${ID}_changeScopeVariable" ${id && `id="${id}"`}><field name="NAME">${name}</field><value name="VALUE">${text(by)}</value></block>`;
const scope = (variables: Record<string, string>, body: string[], id = '') => {
  const names = Object.keys(variables);
  const quoted = (list: string[]) => JSON.stringify(list).replaceAll('"', '&quot;');
  return `<block type="${ID}_scope" ${id && `id="${id}"`} x="40" y="40"><mutation ids="${quoted(names.map((_, index) => `v${index + 1}`))}" names="${quoted(names)}"/>` +
    names.map((name, index) => `<value name="v${index + 1}">${text(0)}${variables[name]!.startsWith('<') ? variables[name] : ''}</value>`)
      .map((value, index) => variables[names[index]!]!.startsWith('<') ? value : value.replace('>0<', `>${variables[names[index]!]}<`)).join('') +
    `<statement name="SUBSTACK">${next(body)}</statement></block>`;
};
/** Adds a value to the log. */
const note = (value: string) => '<block type="data_setvariableto"><field name="VARIABLE" id="log">log</field><value name="VALUE">' +
  '<block type="operator_join"><value name="STRING1"><block type="data_variable"><field name="VARIABLE" id="log">log</field></block></value>' +
  `<value name="STRING2"><block type="operator_join"><value name="STRING1">${value}</value><value name="STRING2">${text(' ')}</value></block></value></block></value></block>`;
const flag = (body: string[]) => '<block type="event_whenflagclicked" x="40" y="40"><next>' + next([
  `<block type="data_setvariableto"><field name="VARIABLE" id="log">log</field><value name="VALUE">${text('')}</value></block>`, ...body]) + '</next></block>';
const mutation = (code: string, named: boolean) => `<mutation proccode="${code}" argumentids="[&quot;a&quot;]" warp="false" ` +
  `${named ? 'argumentnames="[&quot;n&quot;]" argumentdefaults="[&quot;&quot;]"' : ''}/>`;
const call = (code: string, value: string) => `<block type="procedures_call">${mutation(code, false)}<value name="a">${value}</value></block>`;
const define = (code: string, body: string[]) => '<block type="procedures_definition" x="500" y="40"><statement name="custom_block">' +
  `<shadow type="procedures_prototype">${mutation(code, true)}</shadow></statement><next>${next(body)}</next></block>`;
const argument = '<block type="argument_reporter_string_number"><field name="VALUE">n</field></block>';
const again = (code: string) => '<block type="control_if"><value name="CONDITION"><block type="operator_gt"><value name="OPERAND1">' +
  `${argument}</value><value name="OPERAND2">${text(0)}</value></block></value><statement name="SUBSTACK">` +
  `${call(code, `<block type="operator_subtract"><value name="NUM1">${argument}</value><value name="NUM2">${text(1)}</value></block>`)}</statement></block>`;
const stop = '<block type="control_stop"><mutation hasnext="false"/><field name="STOP_OPTION">this script</field></block>';
const repeat = (times: string, body: string[]) =>
  `<block type="control_repeat"><value name="TIMES">${times}</value><statement name="SUBSTACK">${next(body)}</statement></block>`;

test('a scope keeps its values from everything outside it, with and without the compiler', () => editor(async (_page, act, log) => {
  const runs: [string, string, string][] = [
    ['inner names come first, and first values are read outside',
      flag([scope({x: '1', y: '2'}, [scope({x: get('x'), w: '9'}, [change('x', 100), change('y', 10), note(get('x')), note(get('w'))]),
        note(get('x')), note(get('y'))])]), '101 9 1 12 '],
    ['every round of a loop starts again', flag([repeat(text(3), [scope({x: '0'}, [change('x', 1), note(get('x'))])])]), '1 1 1 '],
    ['a called custom block has its own', flag([scope({x: '1'}, [call('f %s', text(0)), note(get('x'))])]) +
      define('f %s', [scope({x: '5'}, [change('x', 1), note(get('x'))])]), '6 1 '],
    ['recursion keeps the values of each call', flag([call('f %s', text(2))]) +
      define('f %s', [scope({x: argument}, [again('f %s'), note(get('x'))])]), '0 1 2 '],
    ['also when a call stops inside its scope', flag([call('f %s', text(2)), note(text('end'))]) +
      define('f %s', [scope({x: argument}, [again('f %s'), note(get('x')), stop])]), '0 1 2 end '],
    ['also when the caller is in the scope from before', flag([scope({x: '7'}, [call('f %s', text(1)), note(get('x'))])]) +
      define('f %s', [scope({x: argument}, [again('f %s'), stop])]), '7 ']
  ];
  for (const [what, xml, expected] of runs) {
    await act('show', xml);
    for (const compiled of [true, false]) assert.equal(await act('log', compiled), expected, `${what}, compiled: ${compiled}`);
  }

  // Without a scope for it, only that script stops, and it says why.
  for (const blockFor of [change('x', 1), note(get('x'))]) {
    await act('show', flag([scope({x: '1'}, [note(text('in'))]), blockFor, note(text('after'))]) +
      `<block type="event_whenflagclicked" x="500" y="40"><next>${repeat(text(5), [note(text('-'))])}</next></block>`);
    for (const compiled of [true, false]) {
      log.length = 0;
      const answer = String(await act('log', compiled));
      assert.match(answer, /in/);
      assert.doesNotMatch(answer, /after/);
      assert.equal(answer.match(/-/g)?.length, 5);
      assert.ok(log.some((line) => line.includes('no scope around the block has the variable "x"')), log.join('\n'));
    }
  }
}));

test('variables are added, renamed and removed on the block, and undone', () => editor(async (page, act) => {
  const press = async (sign: string) => {
    const {x, y} = await act<{x: number; y: number}>('button', 's', sign);
    await page.mouse.click(x, y);
  };
  const rename = async (index: number, name: string) => {
    const {x, y} = await act<{x: number; y: number}>('name', 's', index);
    await page.mouse.click(x, y);
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type(name);
    await page.keyboard.press('Enter');
  };
  const now = () => act<{names: string; shown: string; saved: string; values: string[]; inEditor: string[]}>('scope', 's');
  const is = (names: string, values: string[]) =>
    expect.poll(now).toEqual({names, shown: names, saved: names, values, inEditor: values});

  await act('show', scope({x: '3'}, [change('x', 1, 'use'), scope({k: '0'}, [change('x', 1, 'deep')])], 's'));
  await press('+');
  await press('+');
  await is('x,y,z', ['3', '0', '0']);
  await rename(0, '合計');
  await is('合計,y,z', ['3', '0', '0']);
  for (const use of ['use', 'deep']) assert.deepEqual(await act('use', use), ['合計', '合計', '合計', false]);
  // One already there, and one that an inner scope would take over.
  await rename(0, 'y');
  await rename(0, 'k');
  await rename(1, ' ');
  await rename(1, '合計');
  await is('合計,y,z', ['3', '0', '0']);
  assert.deepEqual(await act('use', 'use'), ['合計', '合計', '合計', false]);
  await act('undo', false);
  await is('x,y,z', ['3', '0', '0']);
  assert.deepEqual(await act('use', 'deep'), ['x', 'x', 'x', false]);
  await act('undo', true);
  await is('合計,y,z', ['3', '0', '0']);

  // One in the middle, by the menu of the block.
  assert.deepEqual(await act('options', 's'), ['変数「合計」を削除する', '変数「y」を削除する', '変数「z」を削除する']);
  const label = await act<{x: number; y: number}>('label', 's');
  await page.mouse.click(label.x, label.y, {button: 'right'});
  if (process.env.SCREENSHOT) await page.screenshot({path: process.env.SCREENSHOT.replace('.png', '-remove.png')});
  await page.locator('.blocklyContextMenu .goog-menuitem').filter({hasText: '変数「y」を削除する'}).click();
  await is('合計,z', ['3', '0']);
  await act('undo', false);
  await is('合計,y,z', ['3', '0', '0']);
  await act('undo', true);
  await is('合計,z', ['3', '0']);
  await press('-');
  await is('合計', ['3']);
  await press('-');
  await is('合計', ['3']);
  await act('undo', false);
  await is('合計,z', ['3', '0']);

  // A variable that is used can go too. The blocks then say that it is missing.
  await act('choose', 's', 0);
  await is('z', ['0']);
  await expect.poll(() => act('use', 'use')).toEqual(['合計', '合計', '合計', true]);
  await act('undo', false);
  await expect.poll(() => act('use', 'use')).toEqual(['合計', '合計', '合計', false]);
  await is('合計,z', ['3', '0']);
  assert.deepEqual(await act('reload'), ['合計,z', 'k']);
}));

test('a removed first value that is a block stays in the code, and comes back with undo', () => editor(async (_page, act) => {
  const now = () => act<{names: string; values: string[]; inEditor: string[]}>('scope', 's');
  await act('show', scope({x: '1', y: '<block type="operator_add"/>'}, [], 's'));
  await act('choose', 's', 1);
  assert.deepEqual((await now()).names, 'x');
  await act('undo', false);
  const {names, values, inEditor} = await now();
  assert.deepEqual([names, values, inEditor], ['x,y', ['1', 'operator_add'], ['1', 'operator_add']]);
}));

test('blocks choose from the scopes around them', () => editor(async (page, act) => {
  await act('show', scope({合計: '0', x: '0'}, [scope({回数: '0', x: '0'}, [change('合計', 1, 'inside')], 'inner')], 'outer') + change('x', 1, 'alone'));
  await expect.poll(() => act('use', 'alone')).toEqual(['x', 'x', 'x', true]);
  assert.deepEqual(await act('use', 'inside'), ['合計', '合計', '合計', false]);
  const open = async (id: string) => {
    const {x, y} = await act<{x: number; y: number}>('menu', id);
    await page.mouse.click(x, y);
  };
  const items = page.locator('.blocklyDropDownDiv .goog-menuitem');
  await open('inside');
  await expect(items).toHaveText(['回数', 'x', '合計']);
  if (process.env.SCREENSHOT) await page.screenshot({path: process.env.SCREENSHOT.replace('.png', '-scope.png')});
  await items.filter({hasText: '回数'}).click();
  await expect.poll(() => act('use', 'inside')).toEqual(['回数', '回数', '回数', false]);

  // A new block takes the nearest variable, but one that already names a variable there keeps it.
  await act('show', scope({合計: '0', x: '0'}, [], 's'));
  assert.deepEqual(await act('drop', change('x', 1), 's'), ['x', 'x', false]);
  await act('show', scope({合計: '0'}, [], 's'));
  assert.deepEqual(await act('drop', change('x', 1), 's'), ['合計', '合計', false]);
  assert.equal(await act('redefine', scope({x: '0'}, [])), 2);
  assert.match(await act('palette'), new RegExp(`<block type="${ID}_scope"><mutation ids="[^"]*v1`));
}));

test('a finger can use the buttons, the name and the menu, and a copy keeps its variables', () => editor(async (page, act) => {
  const tap = async (name: string, ...args: unknown[]) => {
    const {x, y} = await act<{x: number; y: number}>(name, ...args);
    await page.touchscreen.tap(x, y);
  };
  const names = async () => (await act<{names: string}>('scope', 's')).names;
  await act('show', scope({x: '3'}, [change('x', 1, 'use')], 's'));
  await tap('button', 's', '+');
  await expect.poll(names).toBe('x,y');
  await tap('name', 's', 0);
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('合計');
  await page.keyboard.press('Enter');
  await expect.poll(names).toBe('合計,y');
  await tap('menu', 'use');
  await page.locator('.blocklyDropDownDiv .goog-menuitem').filter({hasText: 'y'}).tap();
  await expect.poll(() => act('use', 'use')).toEqual(['y', 'y', 'y', false]);
  // Holding a finger on the block opens its menu.
  const {x, y} = await act<{x: number; y: number}>('label', 's');
  const touch = await page.context().newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y}]});
  const removal = page.locator('.blocklyContextMenu .goog-menuitem').filter({hasText: '変数「合計」を削除する'});
  await expect(removal).toBeVisible();
  await touch.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  await removal.tap();
  await expect.poll(names).toBe('y');
  await tap('button', 's', '+');
  await expect.poll(names).toBe('y,x');
  // The copy lies on top of the first, so this comes last.
  assert.deepEqual(await act('share', 's'), [['y,x', '0,0']]);
}, true));

test('an anonymous function reads the variables around it, but changes only its own', () => editor(async (page, act) => {
  const body = [change('合計', 1, 'outside'), scope({n: '0'}, [change('n', 1, 'own')]),
    change('合計', 1).replace('changeScopeVariable"', 'setScopeVariable" id="set"').replace(text(1), text(0) + get('合計').replace('<block ', '<block id="read" '))];
  const xml = scope({合計: '0', x: '0'}, [note(`<block type="x_anonymousFunction"><statement name="SUBSTACK">${next(body)}</statement></block>`)], 's');
  const problems = () => Promise.all(['outside', 'own', 'set', 'read'].map((id) => act('problem', id)));
  await act('show', xml);
  // Without Named Functions, or with an older one, a function has none of them.
  assert.deepEqual(await problems(), ['missing', null, 'missing', 'missing']);
  await act('offerClosures');
  await act('show', xml);
  assert.deepEqual(await problems(), ['readOnly', null, 'readOnly', null]);
  const items = page.locator('.blocklyDropDownDiv .goog-menuitem');
  const {x, y} = await act<{x: number; y: number}>('menu', 'read');
  await page.mouse.click(x, y);
  await expect(items).toHaveText(['合計', 'x']);
  await items.first().click();
  // A rename reaches into the function.
  await act('rename', 's', 0, '総数');
  for (const id of ['read', 'set', 'outside']) assert.equal((await act<string[]>('use', id))[2], '総数');
}));
