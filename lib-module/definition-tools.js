import { installCascadingMenus } from '@kubohiroya/turbowarp-runtime-adapter/block-editor';
import { openMakeDialog, openManageDialog } from './definition-dialogs.js';
import { menuGroups, menuItems } from './definition-menu.js';
import { DefinitionStore, readMenuValue } from './definition-store.js';
import { offerSymbols } from './definitions-port.js';
import { CONSTANT_KIND } from './constants.js';
import { constantTexts, symbolTexts } from './definition-texts.js';
import { STATE_KIND } from './states.js';
import { EVENT_USE, GENERAL_USE, readSymbol, SYMBOL_KIND, symbolText } from './symbols.js';
const KINDS = {
    [SYMBOL_KIND]: { texts: symbolTexts, hasValue: false, uses: (texts) => [
            { value: GENERAL_USE, label: texts.general, icon: 'general' }, { value: EVENT_USE, label: texts.event, icon: 'event' }
        ] },
    [CONSTANT_KIND]: { texts: constantTexts, hasValue: true, uses: () => [] }
};
const latestKey = (kind, use = '') => `${kind}/${use}`;
const isKind = (kind) => Object.hasOwn(KINDS, kind);
/** What the extension and the editor need for the definitions that are made in dialogs: their menus, values and dialogs. */
export class DefinitionTools {
    constructor(scratch, runtime, extensionId, isJapanese) {
        this.scratch = scratch;
        this.runtime = runtime;
        this.extensionId = extensionId;
        this.isJapanese = isJapanese;
        /** The one that the palette offers, since the last one made is likely the next one used. */
        this.latest = new Map();
        this.shown = new Map();
        this.check = true;
        this.refresh = false;
        this.refreshPalette = false;
        this.store = new DefinitionStore(runtime, extensionId, GENERAL_USE, new Set([STATE_KIND, ...Object.entries(KINDS).filter(([, { hasValue }]) => hasValue).map(([kind]) => kind)]));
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
            resolve: (value) => this.symbol(value),
            resolveFor: (value, { callerTargetId, use }) => this.symbolFor(value, callerTargetId, use)
        });
        const { gui } = scratch;
        gui?.getBlockly?.().then((blockly) => this.attach(blockly)).catch(() => undefined);
    }
    /** Declares a menu of this extension's own blocks. */
    registerMenu(kind, opcode, field, use) {
        this.store.registerField({ opcode, field, kind, use });
    }
    menu(kind, use) {
        const id = this.editedId();
        return id === undefined ? [] : menuItems(this.store, id, kind, use, this.texts(kind));
    }
    /** What a new block from the palette has. Undefined when the edited sprite has none to offer. */
    paletteValue(kind, use) {
        const items = this.menu(kind, use).filter(({ value }) => this.store.find(readMenuValue(value).id));
        return (items.find(({ value }) => readMenuValue(value).id === this.latest.get(latestKey(kind, use))) ?? items[0])?.value;
    }
    /** The value of the constant that a menu has. Undefined without a definition. */
    constant(menuValue) {
        const id = readMenuValue(menuValue)?.id;
        const found = id === undefined ? undefined : this.store.find(id);
        return found?.kind === CONSTANT_KIND ? found.value ?? '' : undefined;
    }
    /** The constants, with the number of blocks that read each. */
    constants() {
        return this.store.all().filter(({ kind }) => kind === CONSTANT_KIND).map(({ id, name, value, ownerId }) => ({ name, value: value ?? '', targetId: ownerId, read: this.store.placesOf(id).length }));
    }
    /** The value in scripts of the symbol that a menu has. It is the same with and without a definition. */
    valueOf(menuValue) {
        const found = readMenuValue(menuValue);
        return found ? symbolText(found.id) : '';
    }
    nameOf(value) {
        const id = readSymbol(value);
        return (id && this.store.find(id)?.name) || '';
    }
    /** With a use, the dialog has it chosen. */
    openMake(kind, use) {
        this.withOptions(kind, (options) => openMakeDialog(options, (made) => {
            this.latest.set(latestKey(kind), made.id).set(latestKey(kind, made.use), made.id);
        }, use));
    }
    openManage(kind) {
        this.withOptions(kind, (options) => openManageDialog(options));
    }
    buttonTexts(kind) {
        return this.texts(kind);
    }
    /** The id in the value of a menu or of a script, with and without a definition. */
    symbolId(value) {
        const id = readSymbol(value) ?? readMenuValue(value)?.id;
        // Broken JSON can have a colon in it, as the value of a menu has.
        return id?.trimStart().startsWith('{') ? undefined : id;
    }
    symbol(value) {
        const id = this.symbolId(value);
        const found = id === undefined ? undefined : this.store.find(id);
        return found?.kind === SYMBOL_KIND ? found : undefined;
    }
    /** The one place that decides whether a script may use a symbol: for the event blocks here and for other extensions. */
    symbolFor(value, callerTargetId, use) {
        const id = this.symbolId(value);
        return id ? this.store.usableBy(callerTargetId, id, SYMBOL_KIND, use) : { ok: false, code: 'INVALID_SYMBOL' };
    }
    /** For when only what the palette tells has changed. */
    showPaletteAgain() {
        this.refreshPalette = true;
    }
    /** Has the blocks made again, for when their shape changed. */
    showAgain() {
        this.refresh = this.refreshPalette = true;
    }
    texts(kind) {
        return KINDS[kind].texts(this.isJapanese());
    }
    /** The VM shows the blocks of another sprite before it tells the runtime, so its own answer comes first. */
    editedId() {
        return (this.scratch.vm?.editingTarget ?? this.runtime.getEditingTarget?.())?.id;
    }
    withOptions(kind, open) {
        const target = this.runtime.targets.find(({ id }) => id === this.editedId());
        if (!target || typeof document === 'undefined')
            return;
        const texts = this.texts(kind);
        open({
            store: this.store, kind, texts, document, hasValue: KINDS[kind].hasValue, uses: KINDS[kind].uses(texts),
            owner: { id: target.id, isStage: target.isStage === true, name: target.getName?.() ?? '' }
        });
    }
    attach(blockly) {
        this.blockly = blockly;
        installCascadingMenus(blockly, (opcode, field) => {
            const known = this.store.fieldFor(opcode, field);
            const id = this.editedId();
            if (!known || !isKind(known.kind) || id === undefined)
                return undefined;
            const texts = this.texts(known.kind);
            const uses = KINDS[known.kind].uses(texts);
            return menuGroups(this.store, id, known.kind, known.use, texts, (use) => uses.find(({ value }) => value === use)?.icon);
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
