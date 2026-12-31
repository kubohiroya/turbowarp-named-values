// Symbols in the real VM and Scratch Blocks, with the built extension.
/* eslint-disable @typescript-eslint/no-explicit-any */
declare const EditorRuntime: any;

const ID = 'kubohiroyanamedvalues';
const costume = {name: 'blank', assetId: '00000000000000000000000000000000', md5ext: '00000000000000000000000000000000.svg',
  dataFormat: 'svg', rotationCenterX: 0, rotationCenterY: 0};
const common = (name: string, layerOrder: number) => ({name, variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {}, sounds: [],
  currentCostume: 0, volume: 100, layerOrder, costumes: [costume]});
const sprite = (name: string, layerOrder: number) => ({...common(name, layerOrder), isStage: false, visible: true, x: 0, y: 0, size: 100,
  direction: 90, draggable: false, rotationStyle: 'all around'});
const project = {
  targets: [
    {...common('Stage', 0), isStage: true, tempo: 60, videoTransparency: 50, videoState: 'off', variables: {value: ['value', ''], name: ['name', '']}},
    sprite('ねこ', 1), sprite('得点板', 2)
  ],
  monitors: [], extensions: [], meta: {semver: '3.0.0', vm: '0.2.0', agent: 'test'}
};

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
    gui: {getBlockly: () => host.getBlockly()},
    vm
  };
  // @ts-expect-error The bundle is a classic script with no types; importing it runs it.
  await import('../../dist/turbowarp-named-values.js');
  host.registerExtension(registered[0]);
  await host.loadProject(project);
  const originals = () => vm.runtime.targets.filter((target: any) => target.isOriginal);
  const named = (name: string) => originals().find((target: any) => target.getName() === name);
  const symbolBlocks = (target: any): any[] => Object.values<any>(target.blocks._blocks).filter(({opcode}) => opcode === `${ID}_symbol`);
  (globalThis as any).symbols = {
    edit: (name: string) => vm.setEditingTarget(named(name).id),
    // As the palette does: the VM keeps what a button calls.
    press: (func: string) => vm.runtime.extensionButtons.get(`${ID}_${func}`)(),
    palette: () => vm.runtime.getBlocksXML(vm.editingTarget).find(({id}: any) => id === ID).xml as string,
    /** A script that puts a symbol and its name into variables. */
    script: (value?: string) => {
      const field = value === undefined ? '' : `<field name="SYMBOL">${value}</field>`;
      const symbol = (id: string) => `<block type="${ID}_symbol" id="${id}">${field}</block>`;
      const blockly = (globalThis as any).Blockly;
      blockly.Xml.domToWorkspace(blockly.Xml.textToDom(`<xml><block type="event_whenflagclicked" x="40" y="40"><next>
        <block type="data_setvariableto"><field name="VARIABLE" id="value">value</field><value name="VALUE">${symbol('first')}</value><next>
        <block type="data_setvariableto"><field name="VARIABLE" id="name">name</field><value name="VALUE"><block type="${ID}_symbolName">
        <value name="VALUE">${symbol('second')}</value></block></value></block></next></block></next></block></xml>`), workspace);
    },
    /** A script that puts a constant into a variable. */
    constantScript: (value: string) => {
      const blockly = (globalThis as any).Blockly;
      blockly.Xml.domToWorkspace(blockly.Xml.textToDom(`<xml><block type="event_whenflagclicked" x="40" y="40"><next>
        <block type="data_setvariableto"><field name="VARIABLE" id="value">value</field><value name="VALUE">
        <block type="${ID}_symbolConstant" id="read"><field name="CONSTANT">${value}</field></block></value></block></next></block></xml>`), workspace);
    },
    constantShown: () => workspace.getAllBlocks().find(({type}: any) => type === `${ID}_symbolConstant`)?.getField('CONSTANT').getText(),
    run: (compiled: boolean) => {
      vm.setCompilerOptions({enabled: compiled});
      vm.runtime.greenFlag();
      for (let step = 0; step < 3; step++) vm.runtime._step();
      const {variables} = vm.runtime.getTargetForStage();
      return {value: variables.value.value, name: variables.name.value};
    },
    point: (index: number) => {
      const field = workspace.getAllBlocks().filter(({type}: any) => type === `${ID}_symbol`)[index].getField('SYMBOL');
      const {x, y, width, height} = field.fieldGroup_.getBoundingClientRect();
      return {x: x + width / 2, y: y + height / 2};
    },
    shown: () => workspace.getAllBlocks().filter(({type}: any) => type === `${ID}_symbol`).map((block: any) => block.getField('SYMBOL').getText()),
    saved: (name: string) => symbolBlocks(named(name)).map(({fields}) => fields.SYMBOL.value),
    definitions: () => originals().map((target: any) => [target.getName(),
      ((target.extensionStorage[ID]?.definitions ?? []) as any[]).map(({id, name, scope, use}) => ({id, name, scope, use}))]),
    rename: (from: string, to: string) => vm.renameSprite(named(from).id, to),
    duplicate: (name: string) => vm.duplicateSprite(named(name).id),
    exported: async (name: string) => {
      (globalThis as any).file = await vm.exportSprite(named(name).id, 'arraybuffer');
    },
    imported: () => vm.addSprite((globalThis as any).file.slice(0)),
    remove: (name: string) => void vm.deleteSprite(named(name).id),
    drag: async (from: string, to: string) => {
      const blocks = symbolBlocks(named(from)).slice(0, 1).map((block) => ({...structuredClone(block), parent: null, topLevel: true, x: 0, y: 0}));
      await vm.shareBlocksToTarget(blocks, named(to).id, named(from).id);
    },
    clone: (name: string) => {
      const clone = named(name).makeClone();
      vm.runtime.addTarget(clone);
      return {stored: Object.keys(clone.extensionStorage).length};
    },
    reload: async () => {
      const saved = vm.toJSON();
      await host.loadProject(saved);
      return JSON.parse(saved).targets.map(({extensionStorage}: any) => extensionStorage?.[ID]?.definitions.length ?? 0);
    }
  };
};

export {};
