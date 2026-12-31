import {installCascadingMenus} from './cascading-menu.js';
import {openMakeDialog, openManageDialog, type DialogOptions} from './definition-dialogs.js';
import {menuGroups, menuItems, type MenuItem, type MenuTexts} from './definition-menu.js';
import {DefinitionStore, readMenuValue, type OwnedDefinition, type StoreRuntime} from './definition-store.js';
import {offerSymbols} from './definitions-port.js';
import type {ScratchApi} from './runtime-api.js';
import {symbolTexts} from './symbol-texts.js';
import {EVENT_USE, GENERAL_USE, readSymbol, SYMBOL_KIND, symbolText} from './symbols.js';

export interface EditedRuntime extends StoreRuntime {
  getEditingTarget?(): {id: string} | null | undefined;
  extensionManager?: {refreshBlocks?(id?: string): Promise<unknown> | undefined};
}
interface EditorBlockly {getMainWorkspace?(): {isDragging?(): boolean} | null | undefined}

/** Everything about symbols that the extension and the editor need: the definitions, their menus and dialogs. */
export class SymbolTools {
  private readonly store: DefinitionStore;
  private blockly: EditorBlockly | undefined;
  /** The one that the palette offers, since the last one made is likely the next one used. */
  private latest: string | undefined;
  private editing: string | undefined;
  private shown: ReadonlyMap<string, string> = new Map();
  private check = true;
  private refresh = false;
  private refreshPalette = false;

  public constructor(
    private readonly scratch: ScratchApi, private readonly runtime: EditedRuntime,
    private readonly extensionId: string, private readonly isJapanese: () => boolean
  ) {
    this.store = new DefinitionStore(runtime, extensionId, GENERAL_USE);
    this.store.onChange(() => {
      this.check = this.refreshPalette = true;
    });
    for (const event of ['PROJECT_CHANGED', 'PROJECT_LOADED', 'targetWasRemoved']) {
      runtime.on(event, () => {
        this.check = true;
      });
    }
    // The VM has no event for a duplicated sprite. It steps also while no script runs.
    runtime.on('BEFORE_EXECUTE', () => this.step());
    offerSymbols(runtime, this.store, {
      menuItems: (targetId, use) => menuItems(this.store, targetId, SYMBOL_KIND, use, this.menuTexts()),
      resolve: (value) => this.resolve(value)
    });
    const {gui} = scratch;
    gui?.getBlockly?.().then((blockly) => this.attach(blockly)).catch(() => undefined);
  }

  /** Declares a menu of this extension's own blocks. */
  public registerMenu(opcode: string, field: string): void {
    this.store.registerField({opcode, field, kind: SYMBOL_KIND, use: undefined});
  }

  public menu(): MenuItem[] {
    const id = this.editedId();
    return id === undefined ? [] : menuItems(this.store, id, SYMBOL_KIND, undefined, this.menuTexts());
  }

  /** What a new block from the palette has. Undefined when the edited sprite has none to offer. */
  public paletteValue(): string | undefined {
    const items = this.menu().filter(({value}) => this.resolve(value));
    return (items.find(({value}) => readMenuValue(value)!.id === this.latest) ?? items[0])?.value;
  }

  /** The value in scripts of what a menu has. It is the same with and without a definition. */
  public valueOf(menuValue: unknown): string {
    const found = readMenuValue(menuValue);
    return found ? symbolText(found.id) : '';
  }

  public nameOf(value: unknown): string {
    const id = readSymbol(value);
    return (id && this.store.find(id)?.name) || '';
  }

  public openMake(): void {
    this.withOptions((options) => openMakeDialog(options, ({id}) => {
      this.latest = id;
    }));
  }

  public openManage(): void {
    this.withOptions((options) => openManageDialog(options));
  }

  public buttonTexts(): {make: string; manage: string} {
    return this.texts();
  }

  private resolve(value: unknown): OwnedDefinition | undefined {
    const id = readSymbol(value) ?? readMenuValue(value)?.id;
    const found = id === undefined ? undefined : this.store.find(id);
    return found?.kind === SYMBOL_KIND ? found : undefined;
  }

  private texts() {
    return symbolTexts(this.isJapanese());
  }

  private menuTexts(): MenuTexts {
    return this.texts();
  }

  private editedId(): string | undefined {
    return this.runtime.getEditingTarget?.()?.id;
  }

  private withOptions(open: (options: DialogOptions) => void): void {
    const target = this.runtime.targets.find(({id}) => id === this.editedId());
    if (!target || typeof document === 'undefined') return;
    const texts = this.texts();
    open({
      store: this.store, kind: SYMBOL_KIND, texts, document,
      uses: [{value: GENERAL_USE, label: texts.general, icon: 'general'}, {value: EVENT_USE, label: texts.event, icon: 'event'}],
      owner: {id: target.id, isStage: target.isStage === true, name: target.getName?.() ?? ''}
    });
  }

  private attach(blockly: unknown): void {
    this.blockly = blockly as EditorBlockly;
    installCascadingMenus(blockly, (opcode, field) => {
      const known = this.store.fieldFor(opcode, field);
      const id = this.editedId();
      return known?.kind === SYMBOL_KIND && id !== undefined ?
        menuGroups(this.store, id, SYMBOL_KIND, known.use, this.menuTexts(), (use) => use === EVENT_USE ? 'event' : 'general') : undefined;
    });
  }

  private step(): void {
    if (this.check || this.store.targetsChanged()) {
      this.check = false;
      if (this.store.reconcile()) this.refresh = true;
      // Blocks show the names, and that a symbol is not defined, such as after its sprite was deleted.
      const shown = this.store.shownNames();
      for (const [id, name] of shown) if ((this.shown.get(id) ?? name) !== name) this.refresh = true;
      this.shown = shown;
    }
    const editing = this.editedId();
    if (editing !== this.editing) {
      this.editing = editing;
      this.refreshPalette = true;
    }
    if (editing === undefined || (!this.refresh && !this.refreshPalette)) return;
    // Blocks must not be replaced while one is held.
    if (this.blockly?.getMainWorkspace?.()?.isDragging?.()) return;
    const {refresh} = this;
    this.refresh = this.refreshPalette = false;
    const show = () => {
      if (refresh) this.scratch.vm?.refreshWorkspace?.();
    };
    const palette = this.runtime.extensionManager?.refreshBlocks?.(this.extensionId);
    if (palette) palette.then(show, show);
    else show();
  }
}
