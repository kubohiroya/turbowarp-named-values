// The built extension in the real VM and Scratch Blocks.
/* eslint-disable @typescript-eslint/no-explicit-any */
import sample from '../../samples/choose-direction/project.json' with {type: 'json'};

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
    reload: async () => {
      const saved = vm.toJSON();
      await host.loadProject(saved);
      return JSON.parse(saved).extensions;
    }
  };
};
