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
  const variable = (owner: string, name: string): any =>
    Object.values<any>(named(owner).variables).find((each) => each.name === name);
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
    /** The edited sprite adds what it gets to a variable; the stage sends three events in one frame, and waits for the last. */
    eventScripts: async (event: string, sprite: string) => {
      const blockly = (globalThis as any).Blockly;
      const put = (xml: string) => blockly.Xml.domToWorkspace(blockly.Xml.textToDom(`<xml>${xml}</xml>`), workspace);
      const text = (value: string) => `<shadow type="text"><field name="TEXT">${value}</field></shadow>`;
      const join = (first: string, second: string) => `<block type="operator_join"><value name="STRING1">${first}</value><value name="STRING2">${second}</value></block>`;
      const add = (value: string, next = '') => `<block type="data_setvariableto"><field name="VARIABLE" id="value">value</field><value name="VALUE">${
        join('<block type="data_variable"><field name="VARIABLE" id="value">value</field></block>', value)}</value>${next && `<next>${next}</next>`}</block>`;
      vm.setEditingTarget(named(sprite).id);
      put(`<block type="${ID}_whenEvent" x="40" y="40"><field name="EVENT">${event}</field>
        <value name="LIMIT"><shadow type="math_number"><field name="NUM">1</field></shadow></value>
        <statement name="SUBSTACK">${add(`<block type="${ID}_eventData"><value name="PATH">${text('n')}</value></block>`)}</statement></block>`);
      // Scratch Blocks tells the VM a moment later.
      await new Promise((resolve) => setTimeout(resolve, 50));
      vm.setEditingTarget(vm.runtime.getTargetForStage().id);
      const send = (opcode: string, data: string, next: string) => `<block type="${ID}_${opcode}">
        <value name="EVENT"><shadow type="${ID}_menu_events"><field name="events">${event}</field></shadow></value>
        <value name="DATA">${text(data)}</value><next>${next}</next></block>`;
      put(`<block type="event_whenflagclicked" x="40" y="40"><next><block type="data_setvariableto"><field name="VARIABLE" id="value">value</field>
        <value name="VALUE">${text('')}</value><next>${
        send('sendEvent', '1', send('sendEvent', '2', send('sendEventAndWait', '3', add(text('end')))))}</next></block></next></block>`);
      // Structured Data is not here. This is what it offers.
      vm.runtime[Symbol.for('@kubohiroya/turbowarp-structured-data/data/v1')] = {read: (_target: unknown, name: string) => ({n: name})};
    },
    /** Variables for all sprites and for one, and a script that shows what the green flag starts with. */
    variables: (sprite: string) => {
      const stage = vm.runtime.getTargetForStage();
      const cat = named(sprite);
      stage.createVariable('best', '最高点', '');
      stage.createVariable('world', '☁ 世界', '');
      stage.variables.world.isCloud = true;
      cat.createVariable('life', '体力', '');
      cat.createVariable('bag', '持ち物', 'list');
      Object.assign(cat.variables.bag, {value: ['剣', '盾']});
      vm.setEditingTarget(cat.id);
      const blockly = (globalThis as any).Blockly;
      blockly.Xml.domToWorkspace(blockly.Xml.textToDom(`<xml><block type="event_whenflagclicked" x="60" y="260"><next>
        <block type="data_setvariableto"><field name="VARIABLE" id="value">value</field><value name="VALUE">
        <block type="data_variable" id="read"><field name="VARIABLE" id="life">体力</field></block></value></block></next></block></xml>`), workspace);
    },
    setVariable: (sprite: string, name: string, value: unknown) => {
      variable(sprite, name).value = value;
    },
    variable: (sprite: string, name: string) => variable(sprite, name).value,
    renameVariable: (sprite: string, from: string, to: string) => workspace.renameVariableById(variable(sprite, from).id, to),
    preparedStates: () => (vm.runtime.getTargetForStage().extensionStorage[ID]?.definitions ?? []).map(({id, name}: any) => `${id}:${name}`),
    marked: (sprite: string) => (named(sprite).extensionStorage?.[ID]?.transient ?? []).map((id: string) => named(sprite).variables[id].name),
    /** A block for the green flag, and one that takes the state of a sprite. */
    stateScripts: async (state: string, who: string) => {
      const blockly = (globalThis as any).Blockly;
      blockly.Xml.domToWorkspace(blockly.Xml.textToDom(`<xml><block type="${ID}_restoreAtFlag" x="60" y="60"><field name="STATE">${state}</field></block>
        <block type="${ID}_captureState" x="60" y="160"><field name="WHO">${who}</field></block></xml>`), workspace);
      // The workspace tells the VM of new blocks a moment later.
      const arrived = () => Object.values<any>(vm.editingTarget.blocks._blocks).some(({opcode}) => opcode === `${ID}_captureState`);
      while (!arrived()) await new Promise((resolve) => setTimeout(resolve));
    },
    statesShown: () => workspace.getAllBlocks().filter(({type}: any) => /_(restoreAtFlag|captureState)$/.test(type)).map((block: any) =>
      [(block.getField('STATE') ?? block.getField('WHO')).getText(), Boolean(block.previousConnection)]),
    clones: () => vm.runtime.targets.filter(({isOriginal}: any) => !isOriginal).length,
    /** The words that a right-click on a variable block adds, and what the first does. */
    variableMenu: (id: string) => {
      const options: {text: string; callback(): void}[] = [];
      workspace.getBlockById(id).customContextMenu(options);
      options.at(-1)!.callback();
      return options.at(-1)!.text;
    },
    primitive: (opcode: string, args: object, sprite: string) => vm.runtime._primitives[`${ID}_${opcode}`](args, {target: named(sprite), thread: {}}),
    renameSprite: (from: string, to: string) => vm.renameSprite(named(from).id, to),
    receiver: (sprite: string) => {
      vm.setEditingTarget(named(sprite).id);
      const block = workspace.getAllBlocks().find(({type}: any) => type === `${ID}_whenEvent`);
      return {shown: block.getField('EVENT').getText(), above: Boolean(block.previousConnection), below: Boolean(block.nextConnection)};
    },
    constantShown: () => workspace.getAllBlocks().find(({type}: any) => type === `${ID}_symbolConstant`)?.getField('CONSTANT').getText(),
    run: async (compiled: boolean) => {
      vm.setCompilerOptions({enabled: compiled});
      vm.runtime.greenFlag();
      for (let step = 0; step < 6; step++) {
        vm.runtime._step();
        // Scripts that wait for a promise go on in a later step.
        await new Promise((resolve) => setTimeout(resolve));
      }
      const {variables} = vm.runtime.getTargetForStage();
      return {value: variables.value.value, name: variables.name.value};
    },
    point: (index: number) => {
      const field = workspace.getAllBlocks().filter(({type}: any) => type === `${ID}_symbol`)[index].getField('SYMBOL');
      const {x, y, width, height} = field.fieldGroup_.getBoundingClientRect();
      return {x: x + width / 2, y: y + height / 2};
    },
    shown: () => workspace.getAllBlocks().filter(({type}: any) => type === `${ID}_symbol`).map((block: any) => block.getField('SYMBOL').getText()),
    /** A new block from the palette gets this event. */
    eventOffered: () => /name="events">([^<]*)</.exec(vm.runtime.getBlocksXML(vm.editingTarget).find(({id}: any) => id === ID).xml)?.[1],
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
