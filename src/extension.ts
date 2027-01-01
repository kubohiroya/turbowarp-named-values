import {isJapanese, projectOpcode} from '@kubohiroya/turbowarp-runtime-adapter/extension';
import definitions from './block-definitions.json' with {type: 'json'};
import {extensionConfig} from './config.js';
import {
  readDefinitions, type Definitions, type InspectorConstant, type ListDeclaration, type ListStorage, type ProjectRuntime
} from './definitions.js';
import {keepHeld, readValue} from './held-values.js';
import {japaneseDefaults, japaneseLabels} from './japanese-labels.js';
import type {ScratchApi, TurboWarpExtension} from './runtime-api.js';
import {CONSTANT_KIND} from './constants.js';
import {DefinitionTools, type EditedRuntime} from './definition-tools.js';
import {installScopeBlocks, scopeTexts, scopeXml} from './scope-editor.js';
import {Events, type EventRuntime, type EventUtility} from './events.js';
import {installReceiverShape, RECEIVER_SHAPE} from './event-shape.js';
import {extendBlock} from '@kubohiroya/turbowarp-runtime-adapter/block-editor';
import {menuItems} from './definition-menu.js';
import {readMenuValue} from './definition-store.js';
import {installTransientMenu, openMakeRecord, openMakeState, openManageStates, openTransient, whoItems} from './state-dialogs.js';
import {stateTexts} from './state-texts.js';
import {RECORD_USE, STATE_KIND, States, type StateRuntime} from './states.js';
import {closuresOf, offerScopes} from './scopes-port.js';
import {Scopes, type ScopeUtility} from './scopes.js';
import {EVENT_USE, SYMBOL_KIND} from './symbols.js';

interface BlockArgument {
  type: 'STRING' | 'NUMBER';
  defaultValue?: string | number;
  menu?: string;
}
interface BlockDefinition {
  opcode: string;
  blockType: 'COMMAND' | 'REPORTER' | 'BOOLEAN' | 'LOOP' | 'EVENT';
  text: string;
  arguments: Record<string, BlockArgument>;
}
type Args = Record<string, unknown>;
type MenuItem = {text: string; value: string};

const blockDefinitions = definitions.blocks as readonly BlockDefinition[];

const SECTION_STARTS: ReadonlySet<string> = new Set(['scope', 'sendEvent', 'addEventHandler', 'defineChoices']);

/** One choice as the block saves it, the same in every language. */
const choiceKey = (name: string, value: string) => `${name}: ${value}`;

export class NamedValuesExtension implements TurboWarpExtension {
  private readonly definitions: Definitions;
  private readonly made: DefinitionTools;
  private readonly scopes: Scopes;
  private readonly events: Events;
  private readonly states: States;
  private shapesReceivers = false;
  private readonly opcodeOf: (opcode: string) => string;

  public constructor(private readonly scratch: ScratchApi) {
    const runtime = scratch.vm?.runtime as ProjectRuntime | undefined;
    if (!runtime) throw new Error(`${extensionConfig.name} needs the TurboWarp VM.`);
    // The TurboWarp Extension Loader accepts this handoff. Without it the editor cannot find an unsandboxed extension.
    Object.assign(runtime, {[`ext_${extensionConfig.id}`]: this});
    const opcodeOf = (opcode: string) => projectOpcode(scratch, extensionConfig.id, opcode);
    this.opcodeOf = opcodeOf;
    this.definitions = readDefinitions(runtime, opcodeOf, (menuValue) => this.made.constant(menuValue));
    this.made = new DefinitionTools(scratch, runtime as EditedRuntime, extensionConfig.id, () => this.isJapanese());
    this.made.registerMenu(SYMBOL_KIND, opcodeOf('symbol'), 'SYMBOL');
    this.made.registerMenu(CONSTANT_KIND, opcodeOf('symbolConstant'), 'CONSTANT');
    this.made.registerMenu(SYMBOL_KIND, opcodeOf('whenEvent'), 'EVENT', EVENT_USE);
    this.made.registerMenu(SYMBOL_KIND, opcodeOf('menu_events'), 'events', EVENT_USE);
    this.events = new Events(runtime as unknown as EventRuntime, {
      receiver: opcodeOf('whenEvent'),
      symbol: (value) => this.made.symbol(value),
      eventFor: (value, targetId) => this.made.symbolFor(value, targetId, EVENT_USE),
      symbolId: (menuValue) => this.made.symbolId(menuValue),
      inJapanese: () => this.isJapanese()
    });
    const uses = ['scopeVariable', 'setScopeVariable', 'changeScopeVariable'].map(opcodeOf);
    this.scopes = new Scopes(opcodeOf('scope'), new Set(uses), ({name, readOnly}) => console.error(
      `${extensionConfig.name}: a script stopped, as ${readOnly ? 'an anonymous function cannot change the variable' :
        'no scope around the block has the variable'} ${JSON.stringify(name)}${readOnly ? ' of a scope around it' : ''}.`));
    offerScopes(runtime, {
      capture: (blockId, thread) => this.scopes.capture(blockId, thread as ScopeUtility['thread']),
      read: (names, blockId, thread) => this.scopes.read(names, blockId, thread as ScopeUtility['thread'])
    });
    const {store} = this.made;
    this.states = new States(runtime as unknown as StateRuntime, {
      store, storageKey: extensionConfig.id, atFlag: opcodeOf('restoreAtFlag'), whenCloneRestored: opcodeOf('whenCloneRestored'),
      who: new Set(['captureState', 'recordState'].map(opcodeOf)), texts: () => stateTexts(this.isJapanese()),
      onChange: (what) => what === 'names' ? this.made.showAgain() : this.made.showPaletteAgain()
    });
    store.registerField({opcode: opcodeOf('restorePrepared'), field: 'STATE', kind: STATE_KIND, use: undefined});
    store.registerField({opcode: opcodeOf('restoreAtFlag'), field: 'STATE', kind: STATE_KIND, use: undefined});
    for (const opcode of ['recordState', 'isRecorded']) store.registerField({opcode: opcodeOf(opcode), field: 'STATE', kind: STATE_KIND, use: RECORD_USE});
    scratch.gui?.getBlockly?.().then((blockly) => {
      installScopeBlocks(blockly, {
        scope: opcodeOf('scope'), uses, reads: opcodeOf('scopeVariable'), reachesFunctions: () => closuresOf(runtime) !== undefined
      }, () => scopeTexts(this.isJapanese()));
      const {Blocks} = (blockly ?? {}) as {Blocks?: Record<string, {init(this: {setPreviousStatement(has: boolean): void}): void} | undefined>};
      if (Blocks) extendBlock(Blocks, opcodeOf('restoreAtFlag'), extensionConfig.id, (given) => ({...given, init() {
        given.init.call(this);
        this.setPreviousStatement(false);
      }}));
      if (Blocks) installTransientMenu(Blocks as never, this.states, () => stateTexts(this.isJapanese()));
      this.shapesReceivers = installReceiverShape(blockly);
      if (this.shapesReceivers) this.made.showAgain();
    }).catch(() => undefined);
    keepHeld(runtime, {
      usesValues: () => this.definitions.usesValues(),
      holdsValues: (targetId, listId) => this.definitions.storageOfList(targetId, listId) === 'native'
    });
  }

  public getInfo(): Record<string, unknown> {
    return {
      id: extensionConfig.id,
      name: this.isJapanese() ? '名前付きの値' : this.scratch.translate(definitions.extensionName),
      color1: '#b5542c',
      color2: '#9c4725',
      color3: '#7f391d',
      docsURI: extensionConfig.docsURI,
      blockIconURI: extensionConfig.blockIconURI,
      blocks: blockDefinitions.flatMap((block) => [
        ...(block.opcode === 'symbolConstant' ? this.buttons(CONSTANT_KIND, 'makeConstant', 'manageConstants') : []),
        ...(block.opcode === 'symbol' ? ['---', ...this.buttons(SYMBOL_KIND, 'makeSymbol', 'manageSymbols')] : []),
        ...(block.opcode === 'restoreAtFlag' ? ['---', ...this.stateButtons()] : []),
        ...(block.opcode === 'recordState' ? ['---', ...this.recordButton()] : []),
        ...(block.opcode === 'whenEvent' ? ['---', ...this.eventButton()] : []),
        ...(SECTION_STARTS.has(block.opcode) ? ['---'] : []),
        ...(block.opcode === 'scope' ? this.scopeInPalette() : []),
        ...(block.opcode === 'defineConstant' ? ['---', ...this.namedConstantLabel()] : []),
        this.toScratchBlock(block)
      ]),
      menus: definitions.menus
    };
  }

  // Definitions are read from the project; the blocks do nothing when they run.
  public defineConstant(): void {}
  public defineChoices(): void {}
  public declareVariable(): void {}
  public declareList(): void {}
  public holdList(): void {}

  public symbolConstant(args: Args): string {
    return this.made.constant(this.text(args.CONSTANT)) ?? '';
  }

  public constant(args: Args): string {
    return this.definitions.constant(this.text(args.NAME)) ?? '';
  }

  public choice(args: Args): string {
    const key = this.text(args.CHOICE);
    return this.choiceItems().find((item) => choiceKey(item.name, item.value) === key)?.value ?? '';
  }

  public isChoice(args: Args): boolean {
    const value = this.text(args.VALUE).toLowerCase();
    return this.choicesOf(args).some((choice) => choice.toLowerCase() === value);
  }

  public choiceAt(args: Args): string {
    return this.choicesOf(args)[Math.floor(this.scratch.Cast.toNumber(args.INDEX)) - 1] ?? '';
  }

  public choiceCount(args: Args): number {
    return this.choicesOf(args).length;
  }

  public jsonValue(args: Args): unknown {
    const value = readValue(this.text(args.TEXT));
    return value === undefined ? '' : value;
  }

  public symbol(args: Args): string {
    return this.made.valueOf(this.text(args.SYMBOL));
  }

  public symbolName(args: Args): string {
    return this.made.nameOf(args.VALUE);
  }

  public scope(args: Args, util: ScopeUtility): void {
    this.scopes.run(args, util);
  }

  public scopeVariable(args: Args, util: ScopeUtility): unknown {
    return this.scopes.get(this.text(args.NAME), util);
  }

  public setScopeVariable(args: Args, util: ScopeUtility): void {
    this.scopes.update(this.text(args.NAME), util, () => args.VALUE);
  }

  public changeScopeVariable(args: Args, util: ScopeUtility): void {
    const {toNumber} = this.scratch.Cast;
    this.scopes.update(this.text(args.NAME), util, (value) => toNumber(value) + toNumber(args.VALUE));
  }

  public whenEvent(args: Args, util: EventUtility): void {
    this.events.receive(this.scratch.Cast.toNumber(args.LIMIT), util);
  }

  public eventData(args: Args, util: EventUtility): unknown {
    return this.events.read(this.text(args.PATH), util.thread);
  }

  public keepEvent(args: Args, util: EventUtility): void {
    this.events.keep(this.text(args.NAME), util);
  }

  public sendEvent(args: Args, util: EventUtility): Promise<void> | undefined {
    return this.events.send(args.EVENT, this.text(args.DATA), util);
  }

  public sendEventAndWait(args: Args, util: EventUtility): Promise<void> | undefined {
    return this.events.sendAndWait(args.EVENT, this.text(args.DATA), util);
  }

  public addEventHandler(args: Args, util: EventUtility): void {
    // A function value is an object when a list or a variable holds it.
    this.events.addHandler(args.EVENT, this.text(args.NAME), this.text(args.FUNCTION),
      {limit: this.scratch.Cast.toNumber(args.LIMIT), once: args.TIMES === 'once'}, util.target);
  }

  public removeEventHandler(args: Args, util: EventUtility): void {
    this.events.removeHandler(args.EVENT, this.text(args.NAME), util.target);
  }

  public lastEventError(): string {
    return this.events.lastError;
  }

  public captureState(args: Args): string {
    return this.states.capture(this.text(args.WHO));
  }

  public restoreState(args: Args): void {
    this.states.restore(this.text(args.TEXT));
  }

  public restorePrepared(args: Args): void {
    this.states.restorePrepared(args.STATE);
  }

  /** The green flag does this. Here it is for a click on the block. */
  public restoreAtFlag(args: Args): void {
    this.states.restorePrepared(args.STATE);
  }

  public recordState(args: Args): void {
    this.states.record(this.text(args.WHO), args.STATE);
  }

  public isRecorded(args: Args): boolean {
    return this.states.isRecorded(args.STATE);
  }

  public didLastState(): boolean {
    return this.states.lastWorked;
  }

  public lastStateProblem(): string {
    return this.states.lastProblem;
  }

  /** For the button in the palette. */
  public makeState(): void {
    if (typeof document !== 'undefined') openMakeState(this.stateOptions());
  }

  /** For the button in the palette. */
  public makeRecord(): void {
    if (typeof document !== 'undefined') openMakeRecord(this.stateOptions());
  }

  /** For the button in the palette. */
  public manageStates(): void {
    if (typeof document !== 'undefined') openManageStates(this.stateOptions());
  }

  /** For the button in the palette. */
  public chooseTransient(): void {
    if (typeof document !== 'undefined') openTransient(this.stateOptions());
  }

  /** For the button in the palette. */
  public makeEvent(): void {
    this.made.openMake(SYMBOL_KIND, EVENT_USE);
  }

  /** For the button in the palette. */
  public makeSymbol(): void {
    this.made.openMake(SYMBOL_KIND);
  }

  /** For the button in the palette. */
  public manageSymbols(): void {
    this.made.openManage(SYMBOL_KIND);
  }

  /** For the button in the palette. */
  public makeConstant(): void {
    this.made.openMake(CONSTANT_KIND);
  }

  /** For the button in the palette. */
  public manageConstants(): void {
    this.made.openManage(CONSTANT_KIND);
  }

  /** TurboWarp Plus Editor lists these in its Properties panel. */
  public getInspectorConstants(): InspectorConstant[] {
    // No block defines those made in the editor.
    return [...this.made.constants().map((constant) => ({...constant, blockId: ''})), ...this.definitions.inspectConstants()];
  }

  /** TurboWarp Plus Editor shows a list as a table with this. Asked often, so the answer is the same object until it changes. */
  public getListDeclaration(targetId: string, listId: string): ListDeclaration | undefined {
    return this.definitions.schemaOfList(targetId, listId);
  }

  /** TurboWarp Plus Editor follows this when it edits a list. Undefined when the project does not say. */
  public getListStorage(targetId: string, listId: string): ListStorage | undefined {
    return this.definitions.storageOfList(targetId, listId);
  }

  public storageMenu(): MenuItem[] {
    return this.isJapanese()
      ? [{text: '値のまま', value: 'native'}, {text: 'JSONの文字列で', value: 'json-text'}]
      : [{text: this.scratch.translate('values'), value: 'native'}, {text: this.scratch.translate('JSON text'), value: 'json-text'}];
  }

  public constantMenu(): MenuItem[] {
    return this.menu(this.definitions.constantNames().map((name) => ({text: name, value: name})));
  }

  public choiceSetMenu(): MenuItem[] {
    return this.menu(this.definitions.choiceNames().map((name) => ({text: name, value: name})));
  }

  public choiceMenu(): MenuItem[] {
    return this.menu(this.choiceItems().map(({name, value}) => ({
      text: this.isJapanese() ? `${name}：${value}` : choiceKey(name, value),
      value: choiceKey(name, value)
    })));
  }

  public symbolMenu(): MenuItem[] {
    return this.menu(this.made.menu(SYMBOL_KIND));
  }

  public eventMenu(): MenuItem[] {
    return this.menu(this.made.menu(SYMBOL_KIND, EVENT_USE));
  }

  public eventTimesMenu(): MenuItem[] {
    return this.isJapanese() ? [{text: '毎回', value: 'always'}, {text: '一度だけ', value: 'once'}] :
      [{text: this.scratch.translate('each time'), value: 'always'}, {text: this.scratch.translate('once'), value: 'once'}];
  }

  public stateMenu(): MenuItem[] {
    return this.menu(this.stateItems());
  }

  /** Records end with the green flag, so its block has only what is in the project. */
  public preparedMenu(): MenuItem[] {
    const ids = new Set(this.states.recordNames().map(({id}) => id));
    return this.menu(this.stateItems().filter(({value}) => !ids.has(readMenuValue(value)?.id ?? '')));
  }

  public recordMenu(): MenuItem[] {
    return this.menu(this.stateItems(RECORD_USE));
  }

  public whoMenu(): MenuItem[] {
    return whoItems(this.states, stateTexts(this.isJapanese()));
  }

  /** The editor fills the menu from the scopes around each block. */
  public scopeVariableMenu(): MenuItem[] {
    return [{text: 'x', value: 'x'}];
  }

  public symbolConstantMenu(): MenuItem[] {
    return this.menu(this.made.menu(CONSTANT_KIND));
  }

  private buttons(kind: typeof SYMBOL_KIND | typeof CONSTANT_KIND, makeFunc: string, manageFunc: string): Record<string, unknown>[] {
    const {BUTTON} = this.scratch.BlockType;
    if (!BUTTON) return [];
    const {make, manage} = this.made.buttonTexts(kind);
    return [
      {blockType: BUTTON, text: make, func: makeFunc},
      {blockType: BUTTON, text: manage, func: manageFunc}
    ];
  }

  private stateItems(use?: string): MenuItem[] {
    const {store} = this.made;
    const texts = stateTexts(this.isJapanese());
    const id = this.scratch.vm?.editingTarget?.id ?? store.stageId();
    return id === undefined ? [] : menuItems(store, id, STATE_KIND, use, {
      stage: '', onlyThisSprite: '', missing: texts.missing, missingGroup: texts.missingGroup, within: (_owner, name) => name
    });
  }

  private stateOptions() {
    return {document, texts: stateTexts(this.isJapanese()), states: this.states, store: this.made.store};
  }

  /** The marks are on variables, which do not show them, so the palette tells which there are. */
  private stateButtons(): Record<string, unknown>[] {
    const {BUTTON, LABEL} = this.scratch.BlockType;
    const {make, manage, transient, marked} = stateTexts(this.isJapanese());
    const names = this.states.transientNames();
    return BUTTON ? [
      {blockType: BUTTON, text: make, func: 'makeState'}, {blockType: BUTTON, text: manage, func: 'manageStates'},
      {blockType: BUTTON, text: transient, func: 'chooseTransient'},
      ...(LABEL && names.length ? [{blockType: LABEL, text: marked(names)}] : [])
    ] : [];
  }

  private recordButton(): Record<string, unknown>[] {
    const {BUTTON} = this.scratch.BlockType;
    return BUTTON ? [{blockType: BUTTON, text: stateTexts(this.isJapanese()).makeRecord, func: 'makeRecord'}] : [];
  }

  private eventButton(): Record<string, unknown>[] {
    const {BUTTON} = this.scratch.BlockType;
    return BUTTON ? [{blockType: BUTTON, text: this.isJapanese() ? 'イベントを作る' : this.scratch.translate('Make an Event'), func: 'makeEvent'}] : [];
  }

  /** The block needs its first variable, which only XML can give it. */
  private scopeInPalette(): Record<string, unknown>[] {
    const {XML} = this.scratch.BlockType;
    return XML ? [{blockType: XML, xml: scopeXml(this.opcodeOf('scope'))}] : [];
  }

  /** Tells when a named constant is the right one. The other kind is safer, and comes first. */
  private namedConstantLabel(): Record<string, unknown>[] {
    const {LABEL} = this.scratch.BlockType;
    return LABEL ? [{blockType: LABEL, text: this.isJapanese() ?
      '名前付き定数（関数などを入れるときだけ）' : this.scratch.translate('Named constants (only for functions and the like)')}] : [];
  }

  private choiceItems(): {name: string; value: string}[] {
    return this.definitions.choiceNames().flatMap((name) =>
      (this.definitions.choices(name) ?? []).map((value) => ({name, value}))
    );
  }

  private choicesOf(args: Args): readonly string[] {
    return this.definitions.choices(this.text(args.CHOICES)) ?? [];
  }

  /** A menu must have an item, so one without definitions says so. */
  private menu(items: MenuItem[]): MenuItem[] {
    return items.length
      ? items
      : [{text: this.isJapanese() ? '（定義がありません）' : this.scratch.translate('(nothing defined)'), value: ''}];
  }

  private text(value: unknown): string {
    return this.scratch.Cast.toString(value);
  }

  private isJapanese(): boolean {
    return isJapanese(this.scratch);
  }

  private toScratchBlock(block: BlockDefinition): Record<string, unknown> {
    const japanese = this.isJapanese();
    return {
      opcode: block.opcode,
      blockType: this.scratch.BlockType[block.blockType],
      text: (japanese ? japaneseLabels[block.opcode] : undefined) ?? this.scratch.translate(block.text),
      ...(block.blockType === 'REPORTER' ? {disableMonitor: true} : {}),
      ...(block.opcode === 'scopeVariable' ? {allowDropAnywhere: true} : {}),
      ...(block.opcode === 'scope' ? {branchIconURI: '', hideFromPalette: this.scratch.BlockType.XML !== undefined} : {}),
      ...(block.opcode === 'restoreAtFlag' ? {isTerminal: true} : block.opcode === 'whenCloneRestored' ? {isEdgeActivated: false} : {}),
      ...(block.opcode === 'whenEvent' ?
        {branchIconURI: '', isTerminal: true, ...(this.shapesReceivers ? {extensions: [RECEIVER_SHAPE]} : {})} : {}),
      arguments: Object.fromEntries(
        Object.entries(block.arguments).map(([name, argument]) => {
          const defaultValue = (japanese ? japaneseDefaults[block.opcode]?.[name] : undefined) ??
            (argument.menu === 'states' ? this.stateItems()[0]?.value :
              argument.menu === 'preparedStates' ? this.preparedMenu()[0]?.value :
              argument.menu === 'records' ? this.recordMenu()[0]?.value :
              argument.menu === 'events' || argument.menu === 'eventNames' ? this.made.paletteValue(SYMBOL_KIND, EVENT_USE) :
              argument.menu === 'symbols' ? this.made.paletteValue(SYMBOL_KIND) :
              argument.menu === 'symbolConstants' ? this.made.paletteValue(CONSTANT_KIND) : argument.defaultValue);
          return [name, {
            type: this.scratch.ArgumentType[argument.type],
            ...(argument.menu === undefined ? {} : {menu: argument.menu}),
            ...(defaultValue === undefined ? {} : {defaultValue})
          }];
        })
      )
    };
  }
}
