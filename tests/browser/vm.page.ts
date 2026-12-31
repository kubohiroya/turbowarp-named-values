// The built extension in the real VM and Scratch Blocks.
/* eslint-disable @typescript-eslint/no-explicit-any */
import sample from '../../samples/choose-direction/project.json' with {type: 'json'};
import saveSample from '../../samples/save-and-load/project.json' with {type: 'json'};

declare const EditorRuntime: any;

const ID = 'kubohiroyanamedvalues';
const text = (value: string) => [1, [10, value]];
const block = (opcode: string, rest = {}) => ({opcode, inputs: {}, fields: {}, next: null, parent: null, shadow: false, topLevel: false, ...rest});
const own = (opcode: string, rest = {}) => block(`${ID}_${opcode}`, rest);
const set = (parent: string, next: string | null, name: string, reporter: string) =>
  block('data_setvariableto', {parent, next, fields: {VARIABLE: [name, name]}, inputs: {VALUE: [3, reporter, [10, '']]}});
const menu = (name: string, value: string) => ({fields: {[name]: [value, null]}});
const results = ['constant', 'choice', 'inside', 'outside', 'item', 'count'];

const blocks: Record<string, object> = {
  defineConstant: own('defineConstant', {topLevel: true, x: 20, y: 20, next: 'defineChoices', inputs: {NAME: text('全方向'), VALUE: text('北,東,南,西')}}),
  defineChoices: own('defineChoices', {parent: 'defineConstant', next: 'declare',
    inputs: {NAME: text('方向'), TEXT: [3, 'all', [10, '']], SEPARATOR: text(',')}}),
  all: own('constant', {parent: 'defineChoices', ...menu('NAME', '全方向')}),
  declare: own('declareVariable', {parent: 'defineChoices', next: 'declareList', inputs: {VARIABLE: [3, [12, '向き', 'heading'], [10, '']]}, ...menu('CHOICES', '方向')}),
  declareList: own('declareList', {parent: 'declare', inputs: {LIST: [3, [13, '名簿', 'players'], [10, '']], SCHEMA: text('Player')}}),
  run: block('event_whenflagclicked', {topLevel: true, x: 20, y: 220, next: 'set-constant'}),
  constant: own('constant', {parent: 'set-constant', ...menu('NAME', '全方向')}),
  choice: own('choice', {parent: 'set-choice', ...menu('CHOICE', '方向: 東')}),
  inside: own('isChoice', {parent: 'set-inside', inputs: {VALUE: text('南')}, ...menu('CHOICES', '方向')}),
  outside: own('isChoice', {parent: 'set-outside', inputs: {VALUE: text('上')}, ...menu('CHOICES', '方向')}),
  item: own('choiceAt', {parent: 'set-item', inputs: {INDEX: [1, [4, '4']]}, ...menu('CHOICES', '方向')}),
  count: own('choiceCount', {parent: 'set-count', ...menu('CHOICES', '方向')})
};
results.forEach((name, index) => {
  blocks[`set-${name}`] = set(index ? `set-${results[index - 1]}` : 'run', results[index + 1] ? `set-${results[index + 1]}` : null, name, name);
});

const stage = {name: 'Stage', isStage: true, variables: {heading: ['向き', '北'], ...Object.fromEntries(results.map((name) => [name, [name, '']]))},
  lists: {players: ['名簿', []]}, broadcasts: {}, blocks, comments: {}, sounds: [], currentCostume: 0, volume: 100, layerOrder: 0, tempo: 60,
  videoTransparency: 50, videoState: 'off', costumes: [{name: 'blank', assetId: '00000000000000000000000000000000',
    md5ext: '00000000000000000000000000000000.svg', dataFormat: 'svg', rotationCenterX: 0, rotationCenterY: 0}]};

(globalThis as any).setup = async (language: string) => {
  const mount = document.getElementById('workspace')!;
  mount.style.cssText = 'position:absolute;left:0;top:0;width:1000px;height:700px';
  const host = await EditorRuntime.start(mount, {locale: language});
  const {vm, workspace} = host;
  const registered: any[] = [];
  (globalThis as any).Scratch = {
    ...EditorRuntime.vmModules.ScratchCommon,
    translate: Object.assign((message: string) => message, {language, setup: () => undefined}),
    extensions: {unsandboxed: true, register: (extension: unknown) => registered.push(extension)},
    vm
  };
  // @ts-expect-error The bundle is a classic script with no types; importing it runs it.
  await import('../../dist/turbowarp-named-values.js');
  host.registerExtension(registered[0]);
  await host.loadProject({targets: [stage], monitors: [], extensions: [ID], meta: {semver: '3.0.0', vm: '0.2.0', agent: 'test'}});
  const run = (compiled: boolean) => {
    vm.setCompilerOptions({enabled: compiled});
    const {variables} = vm.runtime.getTargetForStage();
    for (const name of results) variables[name].value = 'not run';
    vm.runtime.greenFlag();
    for (let step = 0; step < 3; step++) vm.runtime._step();
    return Object.fromEntries(results.map((name) => [name, variables[name].value]));
  };
  (globalThis as any).values = {
    run,
    // The editor finds the extension on the runtime by this name.
    inspected: () => vm.runtime[`ext_${ID}`].getInspectorConstants().map(({name, value, blockId, read}: any) => ({name, value, blockId, read})),
    // Stands for Named Functions, which reads the schema.
    listSchema: () => {
      vm.runtime[Symbol.for('@kubohiroya/turbowarp-named-functions/schemas/v1')] ??= {schema: (title: string) => ({title})};
      const {schema, blockId} = vm.runtime[`ext_${ID}`].getListDeclaration(vm.runtime.getTargetForStage().id, 'players');
      return {schema, blockId};
    },
    label: (id: string) => workspace.getBlockById(id).toString(),
    menuPoint: (id: string, field: string) => {
      const {x, y, width, height} = workspace.getBlockById(id).getField(field).getSvgRoot().getBoundingClientRect();
      return {x: x + width / 2, y: y + height / 2};
    },
    edit: (id: string, input: string, value: string) =>
      workspace.getBlockById(id).getInputTargetBlock(input).getField('TEXT').setValue(value),
    sample: async () => {
      await host.loadProject({...sample, monitors: [], extensions: [ID],
        targets: sample.targets.map((target) => ({...target, costumes: stage.costumes}))});
      vm.runtime.greenFlag();
      for (let step = 0; step < 3; step++) vm.runtime._step();
      const {variables} = vm.runtime.getTargetForStage();
      return Object.fromEntries(Object.entries<any>(variables).map(([id, variable]) => [id, variable.value]));
    },
    /** TurboWarp-Browser-Storage is not here. This is what the sample needs of it. */
    saveSample: async () => {
      let saved: unknown = '';
      vm.extensionManager._loadedExtensions.set('kubohiroyabrowserstorage', '');
      Object.assign(vm.runtime._primitives, {
        kubohiroyabrowserstorage_useIndexedDb: () => undefined,
        kubohiroyabrowserstorage_saveValue: ({VALUE}: {VALUE: unknown}) => {
          saved = VALUE;
        },
        kubohiroyabrowserstorage_loadValue: () => saved
      });
      await host.loadProject({...saveSample, monitors: [], extensions: [ID],
        targets: saveSample.targets.map((target) => ({...target, costumes: stage.costumes}))});
      const step = () => {
        for (let count = 0; count < 4; count++) vm.runtime._step();
      };
      const press = (key: string) => {
        vm.runtime.startHats('event_whenkeypressed', {KEY_OPTION: key});
        step();
      };
      const clones = () => vm.runtime.targets.filter(({isOriginal}: {isOriginal: boolean}) => !isOriginal);
      const now = () => [...['score', 'items', 'best'].map((id) => structuredClone(vm.runtime.getTargetForStage().variables[id].value)), clones().length];
      vm.runtime.greenFlag();
      step();
      for (const key of ['space', 'space', 's', 'c', 'space', 'space', 'space']) press(key);
      press('b');
      const checkpoint = now();
      for (const key of ['space', 'space', 'space']) press(key);
      // Records end with the green flag, so B does nothing then.
      vm.runtime.greenFlag();
      step();
      press('b');
      const start = now();
      press('l');
      const loaded = now();
      const before = clones().map(({direction}: {direction: number}) => direction);
      step();
      return {start, loaded, checkpoint, moving: clones().every(({direction}: {direction: number}, index: number) => direction !== before[index])};
    },
    /** The blocks of Scratch with values in a list, as loaded from a file and as made by the block. */
    held: async () => {
      const list = [13, '名簿', 'players'];
      const item = (index: string) => block('data_itemoflist', {inputs: {INDEX: [1, [7, index]]}, fields: {LIST: ['名簿', 'players']}});
      const asks: Record<string, [string, object]> = {
        joined: ['operator_join', {STRING1: [3, 'j', [10, '']], STRING2: text('!')}],
        same: ['operator_equals', {OPERAND1: [3, 's1', [10, '']], OPERAND2: [3, 's2', [10, '']]}],
        different: ['operator_equals', {OPERAND1: [3, 'd1', [10, '']], OPERAND2: [3, 'd2', [10, '']]}],
        contains: ['data_listcontainsitem', {ITEM: text('{"a":[2]}')}]
      };
      const names = Object.keys(asks);
      const made: Record<string, object> = {
        hold: own('holdList', {topLevel: true, x: 0, y: 0, inputs: {LIST: [3, list, [10, '']]}, ...menu('STORAGE', 'native')}),
        run: block('event_whenflagclicked', {topLevel: true, x: 0, y: 200, next: 'add'}),
        add: block('data_addtolist', {parent: 'run', next: 'keep', inputs: {ITEM: [3, 'value', [10, '']]}, fields: {LIST: ['名簿', 'players']}}),
        value: own('jsonValue', {parent: 'add', inputs: {TEXT: text('{"a":[1]}')}}),
        keep: set('add', 'set-joined', 'best', 'k'),
        k: item('1'), j: item('2'), s1: item('1'), s2: item('3'), d1: item('1'), d2: item('2')
      };
      names.forEach((name, index) => {
        made[`set-${name}`] = set(index ? `set-${names[index - 1]}` : 'keep', names[index + 1] ? `set-${names[index + 1]}` : null, name, name);
        made[name] = block(asks[name]![0], {parent: `set-${name}`, inputs: asks[name]![1], ...(name === 'contains' ? {fields: {LIST: ['名簿', 'players']}} : {})});
      });
      const project = {...stage, blocks: made, lists: {players: ['名簿', [{a: [1]}, {a: [2]}]]},
        variables: Object.fromEntries(['best', ...names].map((name) => [name, [name, '']]))};
      await host.loadProject({targets: [project], monitors: [], extensions: [ID], meta: {semver: '3.0.0', vm: '0.2.0', agent: 'test'}});
      const state = (): any => {
        const {variables} = vm.runtime.getTargetForStage();
        return {...Object.fromEntries(names.map((name) => [name, variables[name].value])), best: String(variables.best.value), items: variables.players.value};
      };
      const answers: any[] = [];
      for (const compiled of [false, true]) {
        vm.setCompilerOptions({enabled: compiled});
        vm.runtime.getTargetForStage().variables.players.value.length = 2;
        vm.runtime.greenFlag();
        for (let step = 0; step < 3; step++) vm.runtime._step();
        answers.push(state());
      }
      await host.loadProject(vm.toJSON());
      vm.runtime._step();
      const {id} = vm.runtime.getTargetForStage();
      return {answers, reloaded: {...state(), storage: vm.runtime[`ext_${ID}`].getListStorage(id, Object.keys(vm.runtime.getTargetForStage().variables)
        .find((key) => vm.runtime.getTargetForStage().variables[key].type === 'list'))}};
    },
    reload: async () => {
      const saved = vm.toJSON();
      await host.loadProject(saved);
      return JSON.parse(saved).extensions;
    }
  };
};
