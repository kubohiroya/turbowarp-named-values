// Scope blocks in the real VM and Scratch Blocks, with the built extension.
/* eslint-disable @typescript-eslint/no-explicit-any */
declare const EditorRuntime: any;

const ID = 'kubohiroyanamedvalues';
const costume = {name: 'blank', assetId: '00000000000000000000000000000000', md5ext: '00000000000000000000000000000000.svg',
  dataFormat: 'svg', rotationCenterX: 0, rotationCenterY: 0};
const project = {
  targets: [{name: 'Stage', isStage: true, variables: {log: ['log', '']}, lists: {}, broadcasts: {}, blocks: {}, comments: {}, sounds: [],
    currentCostume: 0, volume: 100, layerOrder: 0, costumes: [costume], tempo: 60, videoTransparency: 50, videoState: 'off'}],
  monitors: [], extensions: [], meta: {semver: '3.0.0', vm: '0.2.0', agent: 'test'}
};
const wait = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));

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
  await wait();
  const blockly = (globalThis as any).Blockly;
  const saved = () => vm.editingTarget.blocks._blocks as Record<string, any>;
  const block = (id: string) => workspace.getBlockById(id);
  const names = (scope: any) => scope.scopeVariables.map(({name}: any) => name).join();
  const inputs = (scope: any) => scope.inputList.filter(({name}: any) => /^v\d/.test(name));
  const point = (element: Element) => {
    const {x, y, width, height} = element.getBoundingClientRect();
    return {x: x + width / 2, y: y + height / 2};
  };
  // The shape of the anonymous function of Named Functions is all that the editor side looks at.
  blockly.Blocks.x_anonymousFunction = {
    init(this: any) {
      this.appendStatementInput('SUBSTACK');
      this.setOutput(true);
    }
  };
  (globalThis as any).scopes = {
    /** Named Functions is there, in a version that keeps variables. */
    offerClosures: () => {
      vm.runtime[Symbol.for('@kubohiroya/turbowarp-named-functions/closures/v1')] = {scopeVariables: () => undefined};
    },
    problem: (id: string) => block(id).scopeProblem,
    rename: async (id: string, index: number, name: string) => {
      inputs(block(id))[index].fieldRow[0].setText(name);
      await wait();
    },
    show: async (xml: string) => {
      workspace.clear();
      blockly.Xml.domToWorkspace(blockly.Xml.textToDom(`<xml>${xml}</xml>`), workspace);
      await wait();
    },
    /** As dragging a block out of the palette: it is made on its own, and connected later. */
    drop: async (xml: string, scopeId: string) => {
      const made = blockly.Xml.domToBlock(blockly.Xml.textToDom(`<xml>${xml}</xml>`).firstChild, workspace);
      await wait();
      block(scopeId).getInput('SUBSTACK').connection.connect(made.previousConnection);
      await wait();
      return [made.getFieldValue('NAME'), saved()[made.id].fields.NAME.value, made.scopeProblem !== null];
    },
    button: (id: string, sign: string) => point(block(id).getSvgRoot().querySelector(`[data-scope-button="${sign}"]`)),
    name: (id: string, index: number) => point(inputs(block(id))[index].fieldRow[0].fieldGroup_),
    /** The word at the start of a scope, where nothing else takes the press. */
    label: (id: string) => point(block(id).getSvgRoot().querySelector(':scope > .blocklyText')),
    menu: (id: string) => point(block(id).getField('NAME').fieldGroup_),
    /** What the editor shows, and what the VM would save. */
    scope: (id: string) => {
      const scope = block(id);
      const {mutation, inputs: kept} = saved()[id];
      return {
        names: names(scope), shown: inputs(scope).map((input: any) => input.fieldRow[0].getText()).join(),
        saved: JSON.parse(mutation.names).join(),
        values: JSON.parse(mutation.ids).map((input: string) => {
          const value = saved()[kept[input]?.block];
          return value?.fields.TEXT?.value ?? value?.opcode;
        }),
        inEditor: inputs(scope).map((input: any) => input.connection.targetBlock()?.getFieldValue('TEXT') ?? input.connection.targetBlock()?.type)
      };
    },
    use: (id: string) => [block(id).getFieldValue('NAME'), block(id).getField('NAME').getText(), saved()[id].fields.NAME.value, block(id).scopeProblem !== null],
    options: (id: string) => {
      const options: any[] = [];
      block(id).customContextMenu(options);
      return options.map(({text}) => text);
    },
    choose: async (id: string, index: number) => {
      const options: any[] = [];
      block(id).customContextMenu(options);
      options[index].callback();
      await wait();
    },
    undo: async (redo: boolean) => {
      workspace.undo(redo);
      await wait();
    },
    log: async (compiled: boolean) => {
      vm.setCompilerOptions({enabled: compiled});
      vm.runtime.greenFlag();
      for (let step = 0; step < 40; step++) vm.runtime._step();
      return vm.runtime.getTargetForStage().variables.log.value;
    },
    reload: async () => {
      await host.loadProject(vm.toJSON());
      await wait();
      return workspace.getAllBlocks().filter(({type}: any) => type === `${ID}_scope`).map(names);
    },
    /** As dropping blocks on another sprite, or taking them out of the backpack. */
    share: async (id: string) => {
      // The editor tells the VM about its changes a moment later.
      await wait();
      const {blocks} = vm.editingTarget;
      const copied: any[] = [];
      const collect = (from: string | null) => {
        if (!from) return;
        const found = JSON.parse(JSON.stringify(blocks.getBlock(from)));
        copied.push(found);
        for (const input of Object.values<any>(found.inputs)) {
          collect(input.block);
          if (input.shadow !== input.block) collect(input.shadow);
        }
        collect(found.next);
      };
      collect(id);
      const stage = vm.runtime.getTargetForStage();
      const before = new Set(Object.keys(stage.blocks._blocks));
      await vm.shareBlocksToTarget(copied, stage.id);
      vm.refreshWorkspace();
      await wait();
      return workspace.getAllBlocks().filter((made: any) => !before.has(made.id) && made.scopeVariables)
        .map((scope: any) => [names(scope), inputs(scope).map((input: any) => input.connection.targetBlock()?.getFieldValue('TEXT')).join()]);
    },
    /** As after a change of language or colours. */
    redefine: async (xml: string) => {
      const type = `${ID}_scope`;
      const definition = blockly.Blocks[type];
      blockly.Blocks[type] = definition;
      const made = blockly.Xml.domToBlock(blockly.Xml.textToDom(`<xml>${xml}</xml>`).firstChild, workspace);
      const buttons = made.getSvgRoot().querySelectorAll('[data-scope-button]').length;
      made.dispose();
      await wait();
      return buttons;
    },
    palette: () => vm.runtime.getBlocksXML(vm.editingTarget).find(({id}: any) => id === ID).xml as string
  };
};

export {};
