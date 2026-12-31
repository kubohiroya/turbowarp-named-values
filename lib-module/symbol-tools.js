import { installCascadingMenus } from './cascading-menu.js';
import { openMakeDialog, openManageDialog } from './definition-dialogs.js';
import { menuGroups, menuItems } from './definition-menu.js';
import { DefinitionStore, readMenuValue } from './definition-store.js';
import { offerSymbols } from './definitions-port.js';
import { symbolTexts } from './symbol-texts.js';
import { EVENT_USE, GENERAL_USE, readSymbol, SYMBOL_KIND, symbolText } from './symbols.js';
/** Everything about symbols that the extension and the editor need: the definitions, their menus and dialogs. */
export class SymbolTools {
    constructor(scratch, runtime, extensionId, isJapanese) {
        this.scratch = scratch;
        this.runtime = runtime;
        this.extensionId = extensionId;
        this.isJapanese = isJapanese;
        this.shown = new Map();
        this.check = true;
        this.refresh = false;
        this.refreshPalette = false;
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
        const { gui } = scratch;
        gui?.getBlockly?.().then((blockly) => this.attach(blockly)).catch(() => undefined);
    }
    /** Declares a menu of this extension's own blocks. */
    registerMenu(opcode, field) {
        this.store.registerField({ opcode, field, kind: SYMBOL_KIND, use: undefined });
    }
    menu() {
        const id = this.editedId();
        return id === undefined ? [] : menuItems(this.store, id, SYMBOL_KIND, undefined, this.menuTexts());
    }
    /** What a new block from the palette has. Undefined when the edited sprite has none to offer. */
    paletteValue() {
        const items = this.menu().filter(({ value }) => this.resolve(value));
        return (items.find(({ value }) => readMenuValue(value).id === this.latest) ?? items[0])?.value;
    }
    /** The value in scripts of what a menu has. It is the same with and without a definition. */
    valueOf(menuValue) {
        const found = readMenuValue(menuValue);
        return found ? symbolText(found.id) : '';
    }
    nameOf(value) {
        const id = readSymbol(value);
        return (id && this.store.find(id)?.name) || '';
    }
    openMake() {
        this.withOptions((options) => openMakeDialog(options, ({ id }) => {
            this.latest = id;
        }));
    }
    openManage() {
        this.withOptions((options) => openManageDialog(options));
    }
    buttonTexts() {
        return this.texts();
    }
    resolve(value) {
        const id = readSymbol(value) ?? readMenuValue(value)?.id;
        const found = id === undefined ? undefined : this.store.find(id);
        return found?.kind === SYMBOL_KIND ? found : undefined;
    }
    texts() {
        return symbolTexts(this.isJapanese());
    }
    menuTexts() {
        return this.texts();
    }
    editedId() {
        return this.runtime.getEditingTarget?.()?.id;
    }
    withOptions(open) {
        const target = this.runtime.targets.find(({ id }) => id === this.editedId());
        if (!target || typeof document === 'undefined')
            return;
        const texts = this.texts();
        open({
            store: this.store, kind: SYMBOL_KIND, texts, document,
            uses: [{ value: GENERAL_USE, label: texts.general, icon: 'general' }, { value: EVENT_USE, label: texts.event, icon: 'event' }],
            owner: { id: target.id, isStage: target.isStage === true, name: target.getName?.() ?? '' }
        });
    }
    attach(blockly) {
        this.blockly = blockly;
        installCascadingMenus(blockly, (opcode, field) => {
            const known = this.store.fieldFor(opcode, field);
            const id = this.editedId();
            return known?.kind === SYMBOL_KIND && id !== undefined ?
                menuGroups(this.store, id, SYMBOL_KIND, known.use, this.menuTexts(), (use) => use === EVENT_USE ? 'event' : 'general') : undefined;
        });
    }
    step() {
        if (this.check || this.store.targetsChanged()) {
            this.check = false;
            if (this.store.reconcile())
                this.refresh = true;
            // Blocks show the names, and that a symbol is not defined, such as after its sprite was deleted.
            const shown = this.store.shownNames();
            for (const [id, name] of shown)
                if ((this.shown.get(id) ?? name) !== name)
                    this.refresh = true;
            this.shown = shown;
        }
        const editing = this.editedId();
        if (editing !== this.editing) {
            this.editing = editing;
            this.refreshPalette = true;
        }
        if (editing === undefined || (!this.refresh && !this.refreshPalette))
            return;
        // Blocks must not be replaced while one is held.
        if (this.blockly?.getMainWorkspace?.()?.isDragging?.())
            return;
        const { refresh } = this;
        this.refresh = this.refreshPalette = false;
        const show = () => {
            if (refresh)
                this.scratch.vm?.refreshWorkspace?.();
        };
        const palette = this.runtime.extensionManager?.refreshBlocks?.(this.extensionId);
        if (palette)
            palette.then(show, show);
        else
            show();
    }
}
