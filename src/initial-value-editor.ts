/** The block with the initial values in the editor, the menus of variables, and the dialog that changes them. */
import {extendBlock} from './extend-block.js';
import {describeValues, openInitialValues} from './initial-value-dialog.js';
import type {InitialValueTexts} from './initial-value-texts.js';
import {canReset, placeAbove, readValues, upToDate, writeValues, type InitialValue, type InitialValues, type VariablesTarget} from './initial-values.js';

interface Field {
  EDITABLE: boolean;
  SERIALIZABLE: boolean;
  CURSOR: string;
  fieldGroup_?: Element | null;
  mouseDownWrapper_?: unknown;
  init(): void;
  getValue(): string;
  setText(text: string): void;
  showEditor_(): void;
  updateEditable(): void;
  onMouseDown_(event: unknown): void;
}
interface Input {appendField(field: Field, name?: string): Input}
interface MenuOption {
  text: string;
  enabled: boolean;
  callback(): void;
}
interface Block {
  type: string;
  isInFlyout: boolean;
  /** What the mutation saves. */
  initialValues?: string;
  setPreviousStatement(has: boolean): void;
  appendDummyInput(name: string): Input;
  getField(name: string): Field | null;
  getRelativeToSurfaceXY(): {x: number; y: number};
  moveBy(x: number, y: number): void;
  mutationToDom(): Element;
  dispose(): void;
  customContextMenu?(options: MenuOption[]): void;
}
interface Workspace {
  getAllBlocks(ordered: boolean): Block[];
  getTopBlocks(ordered: boolean): Block[];
  getBlockById(id: string): Block | null;
  addChangeListener(listener: (event: {type: string}) => void): void;
}
type Definition = Record<string, unknown> & {init(this: Block): void};
interface BlocklyLike {
  Blocks: Record<string, Definition | undefined>;
  FieldLabel: new (text: string) => Field;
  FieldImage: new (source: string, width: number, height: number, alt: string) => Field;
  Events: {
    BlockChange: new (block: Block, element: string, name: null, before: string, after: string) => unknown;
    fire(event: unknown): void;
    enable(): void;
    disable(): void;
    setGroup(group: boolean): void;
  };
  Xml: {domToText(dom: Element): string; textToDom(text: string): Element; domToBlock(dom: Element, workspace: Workspace): Block};
  bindEventWithChecks_(node: Element, name: string, owner: unknown, listener: (event: unknown) => void): unknown;
  getMainWorkspace?(): Workspace | null | undefined;
}
interface EditorVm {
  editingTarget?: {id: string} | null;
  on?(event: string, listener: () => void): unknown;
}

const SUMMARY = 'SUMMARY';
const PENCIL = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24">' +
  '<circle cx="12" cy="12" r="10.5" fill="#fff" fill-opacity=".25" stroke="#fff" stroke-width="1.5"/>' +
  '<path d="M8 16l.7-2.9 6-6 2.2 2.2-6 6z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>')}`;

export class InitialValueEditor {
  private blockly: BlocklyLike | undefined;
  private watched: Workspace | undefined;

  public constructor(
    private readonly values: InitialValues, private readonly targets: () => readonly VariablesTarget[],
    private readonly vm: EditorVm | undefined, private readonly texts: () => InitialValueTexts
  ) {}

  /** `chosen` is the id of the variable to start with. */
  public open(chosen?: string): void {
    const edited = this.edited();
    if (!edited || typeof document === 'undefined') return;
    const stage = this.targets().find(({isStage}) => isStage);
    const shown = stage && stage !== edited ? [stage, edited] : [edited];
    openInitialValues({
      document, texts: this.texts(), chosen, groups: shown.map((target) => ({target, values: this.values.of(target)})),
      onDone: (entered) => {
        this.blockly?.Events.setGroup(true);
        try {
          for (const {target, entries} of entered) this.save(target, entries);
        } finally {
          this.blockly?.Events.setGroup(false);
        }
      }
    });
  }

  /** Does nothing where ScratchBlocks does not have what this needs. */
  public attach(given: unknown): void {
    const blockly = given as BlocklyLike | undefined;
    if (!blockly?.Blocks || !blockly.FieldLabel || !blockly.FieldImage || !blockly.Events || !blockly.Xml) return;
    this.blockly = blockly;
    extendBlock(blockly.Blocks, this.values.opcode, (definition) => this.marker(definition));
    for (const [type, field] of [['data_variable', 'VARIABLE'], ['data_listcontents', 'LIST']] as const) {
      extendBlock(blockly.Blocks, type, (definition) => this.variable(definition, field));
    }
    this.watch();
    // The blocks of another sprite, or of a project that was loaded.
    this.vm?.on?.('workspaceUpdate', () => setTimeout(() => {
      this.watch();
      this.showAll();
    }));
  }

  private edited(): VariablesTarget | undefined {
    const id = this.vm?.editingTarget?.id;
    return this.targets().find((target) => target.id === id && target.isOriginal !== false);
  }

  private save(target: VariablesTarget, entries: readonly InitialValue[]): void {
    const workspace = this.blockly?.getMainWorkspace?.();
    if (!this.blockly || !workspace || target !== this.edited()) return this.values.save(target, entries);
    const {Events, Xml} = this.blockly;
    const [first, ...others] = this.values.markers(target).flatMap(({id}) => workspace.getBlockById(id) ?? []);
    for (const block of others) block.dispose();
    if (!entries.length) return first?.dispose();
    const text = writeValues(entries);
    if (first) {
      const before = Xml.domToText(first.mutationToDom());
      first.initialValues = text;
      this.show(first);
      const after = Xml.domToText(first.mutationToDom());
      if (before !== after) Events.fire(new Events.BlockChange(first, 'mutation', null, before, after));
      return;
    }
    const {x, y} = placeAbove(workspace.getTopBlocks(false).map((block) => block.getRelativeToSurfaceXY()));
    const dom = Xml.textToDom('<xml><block><mutation></mutation></block></xml>').firstElementChild!;
    dom.setAttribute('type', this.values.opcode);
    dom.firstElementChild!.setAttribute('values', text);
    Xml.domToBlock(dom, workspace).moveBy(x, y);
  }

  private show(block: Block): void {
    const target = this.edited();
    const field = block.getField(SUMMARY);
    if (!field || !target || !this.blockly || block.isInFlyout) return;
    block.initialValues = upToDate(target, block.initialValues);
    const {Events} = this.blockly;
    Events.disable();
    try {
      field.setText(describeValues(target, readValues(block.initialValues), this.texts()));
    } finally {
      Events.enable();
    }
  }

  private showAll(): void {
    for (const block of this.watched?.getAllBlocks(false) ?? []) if (block.type === this.values.opcode) this.show(block);
  }

  /** A block shows the present names of variables. The VM gets a new name from the same events. */
  private watch(): void {
    const workspace = this.blockly?.getMainWorkspace?.();
    if (!workspace || workspace === this.watched) return;
    this.watched = workspace;
    workspace.addChangeListener(({type}) => {
      if (type.startsWith('var_')) setTimeout(() => this.showAll());
    });
  }

  private pencil(block: Block): Field {
    const blockly = this.blockly!;
    const field = new blockly.FieldImage(PENCIL, 24, 24, '');
    const {init} = field;
    // ScratchBlocks takes a click on an editable field, and starts its editor.
    field.EDITABLE = true;
    field.SERIALIZABLE = false;
    field.CURSOR = 'pointer';
    field.init = function () {
      if (this.fieldGroup_) return;
      init.call(this);
      if (!this.fieldGroup_) return;
      (this.fieldGroup_ as Element).setAttribute('data-initial-values', 'edit');
      this.updateEditable();
      this.mouseDownWrapper_ = blockly.bindEventWithChecks_(this.fieldGroup_, 'mousedown', this, this.onMouseDown_);
    };
    field.showEditor_ = () => {
      if (!block.isInFlyout) this.open();
    };
    return field;
  }

  private marker(given: Definition): Definition {
    // Scratch Blocks calls the functions below on the block.
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const editor = this;
    return {
      ...given,
      init() {
        given.init.call(this);
        this.setPreviousStatement(false);
        this.initialValues = '[]';
        this.appendDummyInput('VALUES').appendField(new editor.blockly!.FieldLabel(''), SUMMARY).appendField(editor.pencil(this));
      },
      mutationToDom(this: Block) {
        const mutation = document.createElement('mutation');
        mutation.setAttribute('values', this.initialValues ?? '[]');
        return mutation;
      },
      domToMutation(this: Block, mutation: Element) {
        this.initialValues = mutation.getAttribute('values') ?? '[]';
        editor.show(this);
      },
      customContextMenu(this: Block, options: MenuOption[]) {
        if (!this.isInFlyout) options.push({text: editor.texts().edit, enabled: true, callback: () => editor.open()});
      }
    };
  }

  private variable(given: Definition, name: string): Definition {
    const find = (id: string | undefined) => id === undefined ? undefined : this.targets()
      .filter((target) => target.isStage || target === this.edited()).map(({variables}) => variables[id]).find(canReset);
    const offer = (block: Block, options: MenuOption[]) => {
      const variable = find(block.getField(name)?.getValue());
      if (variable) options.push({text: this.texts().editOf(variable.name), enabled: true, callback: () => this.open(variable.id)});
    };
    return {
      ...given,
      init() {
        given.init.call(this);
        // Scratch Blocks gives each block its menu only here.
        const {customContextMenu} = this;
        this.customContextMenu = function (options) {
          customContextMenu?.call(this, options);
          offer(this, options);
        };
      }
    };
  }
}
