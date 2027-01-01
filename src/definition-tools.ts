import {installCascadingMenus} from '@kubohiroya/turbowarp-runtime-adapter/block-editor';
import {openMakeDialog, openManageDialog, type DialogOptions} from './definition-dialogs.js';
import {menuGroups, menuItems, type MenuItem} from './definition-menu.js';
import {DefinitionStore, readMenuValue, type StoreRuntime} from './definition-store.js';
import {offerSymbols, type SymbolProblem, type SymbolResult} from './definitions-port.js';
import type {ScratchApi} from './runtime-api.js';
import {CONSTANT_KIND} from './constants.js';
import {constantTexts, symbolTexts, type DefinitionTexts} from './definition-texts.js';
import {STATE_KIND} from './states.js';
import {EVENT_USE, GENERAL_USE, readSymbol, SYMBOL_KIND, symbolText} from './symbols.js';

export interface EditedRuntime extends StoreRuntime {
  getEditingTarget?(): {id: string} | null | undefined;
  extensionManager?: {refreshBlocks?(id?: string): Promise<unknown> | undefined};
}
interface EditorBlockly {getMainWorkspace?(): {isDragging?(): boolean} | null | undefined}

type Kind = typeof SYMBOL_KIND | typeof CONSTANT_KIND;
interface KindParts {
  texts(inJapanese: boolean): DefinitionTexts;
  hasValue: boolean;
  uses(texts: DefinitionTexts): DialogOptions['uses'];
}
const KINDS: Readonly<Record<Kind, KindParts>> = {
  [SYMBOL_KIND]: {texts: symbolTexts, hasValue: false, uses: (texts) => [
    {value: GENERAL_USE, label: texts.general, icon: 'general'}, {value: EVENT_USE, label: texts.event, icon: 'event'}
  ]},
  [CONSTANT_KIND]: {texts: constantTexts, hasValue: true, uses: () => []}
};
const latestKey = (kind: Kind, use = '') => `${kind}/${use}`;
const isKind = (kind: string): kind is Kind => Object.hasOwn(KINDS, kind);

/** What the extension and the editor need for the definitions that are made in dialogs: their menus, values and dialogs. */
export class DefinitionTools {
  public readonly store: DefinitionStore;
  private blockly: EditorBlockly | undefined;
  /** The one that the palette offers, since the last one made is likely the next one used. */
  private readonly latest = new Map<string, string>();
  private editing: string | undefined;
  private shown: ReadonlyMap<string, string> = new Map();
  private check = true;
  private refresh = false;
  private refreshPalette = false;

  public constructor(
    private readonly scratch: ScratchApi, private readonly runtime: EditedRuntime,
    private readonly extensionId: string, private readonly isJapanese: () => boolean
  ) {
    this.store = new DefinitionStore(runtime, extensionId, GENERAL_USE,
      new Set([STATE_KIND, ...Object.entries(KINDS).filter(([, {hasValue}]) => hasValue).map(([kind]) => kind)]));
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
      menuItems: (targetId, use) => menuItems(this.store, targetId, SYMBOL_KIND, use, this.texts(SYMBOL_KIND)),
      resolveFor: (value, {callerTargetId, use}) => this.symbolFor(value, callerTargetId, use)
    });
    const {gui} = scratch;
    gui?.getBlockly?.().then((blockly) => this.attach(blockly)).catch(() => undefined);
  }

  /** Declares a menu of this extension's own blocks. */
  public registerMenu(kind: Kind, opcode: string, field: string, use?: string): void {
    this.store.registerField({opcode, field, kind, use});
  }

  public menu(kind: Kind, use?: string): MenuItem[] {
    const id = this.editedId();
    return id === undefined ? [] : menuItems(this.store, id, kind, use, this.texts(kind));
  }

  /** What a new block from the palette has. Undefined when the edited sprite has none to offer. */
  public paletteValue(kind: Kind, use?: string): string | undefined {
    const items = this.menu(kind, use).filter(({value}) => this.store.find(readMenuValue(value)!.id));
    return (items.find(({value}) => readMenuValue(value)!.id === this.latest.get(latestKey(kind, use))) ?? items[0])?.value;
  }

  /** The value of the constant that a menu has. Undefined without a definition. */
  public constant(menuValue: unknown): string | undefined {
    const id = readMenuValue(menuValue)?.id;
    const found = id === undefined ? undefined : this.store.find(id);
    return found?.kind === CONSTANT_KIND ? found.value ?? '' : undefined;
  }

  /** The constants, with the number of blocks that read each. */
  public constants(): {name: string; value: string; targetId: string; read: number}[] {
    return this.store.all().filter(({kind}) => kind === CONSTANT_KIND).map(({id, name, value, ownerId}) =>
      ({name, value: value ?? '', targetId: ownerId, read: this.store.placesOf(id).length}));
  }

  /** The value in scripts of the symbol that a menu has. It is the same with and without a definition. */
  public valueOf(menuValue: unknown): string {
    const found = readMenuValue(menuValue);
    return found ? symbolText(found.id) : '';
  }

  public nameOf(value: unknown): string {
    const id = readSymbol(value);
    return (id && this.store.find(id)?.name) || '';
  }

  /** With a use, the dialog has it chosen. */
  public openMake(kind: Kind, use?: string): void {
    this.withOptions(kind, (options) => openMakeDialog(options, (made) => {
      this.latest.set(latestKey(kind), made.id).set(latestKey(kind, made.use), made.id);
    }, use));
  }

  public openManage(kind: Kind): void {
    this.withOptions(kind, (options) => openManageDialog(options));
  }

  public buttonTexts(kind: Kind): {make: string; manage: string} {
    return this.texts(kind);
  }

  /** The id in the value of a menu or of a script, with and without a definition. */
  public symbolId(value: unknown): string | undefined {
    return readSymbol(value) ?? readMenuValue(value)?.id;
  }

  /** The symbol, if a script of the caller can use it for this. */
  public symbolFor(value: unknown, callerId: string, use?: string): SymbolResult {
    const failed = (code: SymbolProblem) => ({ok: false, code} as const);
    const {targets} = this.runtime;
    const caller = targets.find(({id}) => id === callerId);
    if (!caller) return failed('NO_TARGET');
    // Text that starts with a brace is no value of a menu, even when it is not JSON.
    const id = typeof value === 'string' && value.trimStart().startsWith('{') ? readSymbol(value) : this.symbolId(value);
    if (!id) return failed('INVALID_SYMBOL');
    const found = this.store.find(id);
    if (!found) return failed('NOT_FOUND');
    if (found.kind !== SYMBOL_KIND) return failed('INVALID_SYMBOL');
    if (found.scope !== 'global' && found.ownerId !== callerId) {
      // A clone shares the definitions of its original.
      const owner = targets.find((target) => target.id === found.ownerId);
      if (!caller.sprite || owner?.sprite !== caller.sprite) return failed('OUT_OF_SCOPE');
    }
    return use === undefined || found.use === use ? {ok: true, value: found} : failed('WRONG_USE');
  }

  /** For when only what the palette tells has changed. */
  public showPaletteAgain(): void {
    this.refreshPalette = true;
  }

  /** Has the blocks made again, for when their shape changed. */
  public showAgain(): void {
    this.refresh = this.refreshPalette = true;
  }

  private texts(kind: Kind): DefinitionTexts {
    return KINDS[kind].texts(this.isJapanese());
  }

  /** The VM shows the blocks of another sprite before it tells the runtime, so its own answer comes first. */
  private editedId(): string | undefined {
    return (this.scratch.vm?.editingTarget ?? this.runtime.getEditingTarget?.())?.id;
  }

  private withOptions(kind: Kind, open: (options: DialogOptions) => void): void {
    const target = this.runtime.targets.find(({id}) => id === this.editedId());
    if (!target || typeof document === 'undefined') return;
    const texts = this.texts(kind);
    open({
      store: this.store, kind, texts, document, hasValue: KINDS[kind].hasValue, uses: KINDS[kind].uses(texts),
      owner: {id: target.id, isStage: target.isStage === true, name: target.getName?.() ?? ''}
    });
  }

  private attach(blockly: unknown): void {
    this.blockly = blockly as EditorBlockly;
    installCascadingMenus(blockly, (opcode, field) => {
      const known = this.store.fieldFor(opcode, field);
      const id = this.editedId();
      if (!known || !isKind(known.kind) || id === undefined) return undefined;
      const texts = this.texts(known.kind);
      const uses = KINDS[known.kind].uses(texts);
      return menuGroups(this.store, id, known.kind, known.use, texts, (use) => uses.find(({value}) => value === use)?.icon);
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
