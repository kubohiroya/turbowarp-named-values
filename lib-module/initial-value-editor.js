/** The block with the initial values in the editor, the menus of variables, and the dialog that changes them. */
import { extendBlock } from './extend-block.js';
import { describeValues, openInitialValues } from './initial-value-dialog.js';
import { canReset, placeAbove, readValues, upToDate, writeValues } from './initial-values.js';
const SUMMARY = 'SUMMARY';
const PENCIL = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24">' +
    '<circle cx="12" cy="12" r="10.5" fill="#fff" fill-opacity=".25" stroke="#fff" stroke-width="1.5"/>' +
    '<path d="M8 16l.7-2.9 6-6 2.2 2.2-6 6z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>')}`;
export class InitialValueEditor {
    constructor(values, targets, vm, texts) {
        this.values = values;
        this.targets = targets;
        this.vm = vm;
        this.texts = texts;
    }
    /** `chosen` is the id of the variable to start with. */
    open(chosen) {
        const edited = this.edited();
        if (!edited || typeof document === 'undefined')
            return;
        const stage = this.targets().find(({ isStage }) => isStage);
        const shown = stage && stage !== edited ? [stage, edited] : [edited];
        openInitialValues({
            document, texts: this.texts(), chosen, groups: shown.map((target) => ({ target, values: this.values.of(target) })),
            onDone: (entered) => {
                this.blockly?.Events.setGroup(true);
                try {
                    for (const { target, entries } of entered)
                        this.save(target, entries);
                }
                finally {
                    this.blockly?.Events.setGroup(false);
                }
            }
        });
    }
    /** Does nothing where ScratchBlocks does not have what this needs. */
    attach(given) {
        const blockly = given;
        if (!blockly?.Blocks || !blockly.FieldLabel || !blockly.FieldImage || !blockly.Events || !blockly.Xml)
            return;
        this.blockly = blockly;
        extendBlock(blockly.Blocks, this.values.opcode, (definition) => this.marker(definition));
        for (const [type, field] of [['data_variable', 'VARIABLE'], ['data_listcontents', 'LIST']]) {
            extendBlock(blockly.Blocks, type, (definition) => this.variable(definition, field));
        }
        this.watch();
        // The blocks of another sprite, or of a project that was loaded.
        this.vm?.on?.('workspaceUpdate', () => setTimeout(() => {
            this.watch();
            this.showAll();
        }));
    }
    edited() {
        const id = this.vm?.editingTarget?.id;
        return this.targets().find((target) => target.id === id && target.isOriginal !== false);
    }
    save(target, entries) {
        const workspace = this.blockly?.getMainWorkspace?.();
        if (!this.blockly || !workspace || target !== this.edited())
            return this.values.save(target, entries);
        const { Events, Xml } = this.blockly;
        const [first, ...others] = this.values.markers(target).flatMap(({ id }) => workspace.getBlockById(id) ?? []);
        for (const block of others)
            block.dispose();
        if (!entries.length)
            return first?.dispose();
        const text = writeValues(entries);
        if (first) {
            const before = Xml.domToText(first.mutationToDom());
            first.initialValues = text;
            this.show(first);
            const after = Xml.domToText(first.mutationToDom());
            if (before !== after)
                Events.fire(new Events.BlockChange(first, 'mutation', null, before, after));
            return;
        }
        const { x, y } = placeAbove(workspace.getTopBlocks(false).map((block) => block.getRelativeToSurfaceXY()));
        const dom = Xml.textToDom('<xml><block><mutation></mutation></block></xml>').firstElementChild;
        dom.setAttribute('type', this.values.opcode);
        dom.firstElementChild.setAttribute('values', text);
        Xml.domToBlock(dom, workspace).moveBy(x, y);
    }
    show(block) {
        const target = this.edited();
        const field = block.getField(SUMMARY);
        if (!field || !target || !this.blockly || block.isInFlyout)
            return;
        block.initialValues = upToDate(target, block.initialValues);
        const { Events } = this.blockly;
        Events.disable();
        try {
            field.setText(describeValues(target, readValues(block.initialValues), this.texts()));
        }
        finally {
            Events.enable();
        }
    }
    showAll() {
        for (const block of this.watched?.getAllBlocks(false) ?? [])
            if (block.type === this.values.opcode)
                this.show(block);
    }
    /** A block shows the present names of variables. The VM gets a new name from the same events. */
    watch() {
        const workspace = this.blockly?.getMainWorkspace?.();
        if (!workspace || workspace === this.watched)
            return;
        this.watched = workspace;
        workspace.addChangeListener(({ type }) => {
            if (type.startsWith('var_'))
                setTimeout(() => this.showAll());
        });
    }
    pencil(block) {
        const blockly = this.blockly;
        const field = new blockly.FieldImage(PENCIL, 24, 24, '');
        const { init } = field;
        // ScratchBlocks takes a click on an editable field, and starts its editor.
        field.EDITABLE = true;
        field.SERIALIZABLE = false;
        field.CURSOR = 'pointer';
        field.init = function () {
            if (this.fieldGroup_)
                return;
            init.call(this);
            if (!this.fieldGroup_)
                return;
            this.fieldGroup_.setAttribute('data-initial-values', 'edit');
            this.updateEditable();
            this.mouseDownWrapper_ = blockly.bindEventWithChecks_(this.fieldGroup_, 'mousedown', this, this.onMouseDown_);
        };
        field.showEditor_ = () => {
            if (!block.isInFlyout)
                this.open();
        };
        return field;
    }
    marker(given) {
        // Scratch Blocks calls the functions below on the block.
        // eslint-disable-next-line @typescript-eslint/no-this-alias
        const editor = this;
        return {
            ...given,
            init() {
                given.init.call(this);
                this.setPreviousStatement(false);
                this.initialValues = '[]';
                this.appendDummyInput('VALUES').appendField(new editor.blockly.FieldLabel(''), SUMMARY).appendField(editor.pencil(this));
            },
            mutationToDom() {
                const mutation = document.createElement('mutation');
                mutation.setAttribute('values', this.initialValues ?? '[]');
                return mutation;
            },
            domToMutation(mutation) {
                this.initialValues = mutation.getAttribute('values') ?? '[]';
                editor.show(this);
            },
            customContextMenu(options) {
                if (!this.isInFlyout)
                    options.push({ text: editor.texts().edit, enabled: true, callback: () => editor.open() });
            }
        };
    }
    variable(given, name) {
        const find = (id) => id === undefined ? undefined : this.targets()
            .filter((target) => target.isStage || target === this.edited()).map(({ variables }) => variables[id]).find(canReset);
        const offer = (block, options) => {
            const variable = find(block.getField(name)?.getValue());
            if (variable)
                options.push({ text: this.texts().editOf(variable.name), enabled: true, callback: () => this.open(variable.id) });
        };
        return {
            ...given,
            init() {
                given.init.call(this);
                // Scratch Blocks gives each block its menu only here.
                const { customContextMenu } = this;
                this.customContextMenu = function (options) {
                    customContextMenu?.call(this, options);
                    offer(this, options);
                };
            }
        };
    }
}
