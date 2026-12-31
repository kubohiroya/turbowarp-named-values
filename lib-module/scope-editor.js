/**
 * The `scope` block in the editor: a C block that takes any number of variables, and the menus of the blocks that
 * use them. The block definitions of the editor are extended here, so neither TurboWarp nor TurboWarp Plus Editor
 * has to know about them.
 */
import { ANONYMOUS_FUNCTION, readVariables, SCOPE_BODY, writeVariables } from './scope-shape.js';
export const scopeTexts = (inJapanese) => inJapanese ? {
    noScope: '（スコープの中で選べます）',
    missing: 'この場所を囲むスコープに、この名前の変数がありません。ここに来るとスクリプトが止まります。',
    readOnly: '無名関数の外側の変数は、読むだけで変えられません。ここに来るとスクリプトが止まります。',
    remove: (name) => `変数「${name}」を削除する`
} : {
    noScope: '(choose inside a scope)',
    missing: 'No scope around this block has a variable of this name. The script stops when it gets here.',
    readOnly: 'An anonymous function can read a variable from around it, but not change it. The script stops when it gets here.',
    remove: (name) => `Delete the variable "${name}"`
};
const BUTTONS = 'SCOPE_BUTTONS';
const FIELD = 'NAME';
const SHADOW = '<shadow type="text"><field name="TEXT">0</field></shadow>';
/** The definition that the editor gave, kept on the extended one. */
const GIVEN = Symbol.for('@kubohiroya/turbowarp-named-values/scope-definition');
const escapeXml = (text) => text.replace(/[&<>"']/g, (found) => `&#${found.charCodeAt(0)};`);
/** The `scope` block in the palette. */
export function scopeXml(opcode) {
    const { ids, names } = writeVariables([{ id: 'v1', name: 'x' }]);
    return `<block type="${escapeXml(opcode)}"><mutation ids="${escapeXml(ids)}" names="${escapeXml(names)}"></mutation>` +
        `<value name="v1">${SHADOW}</value></block>`;
}
const picture = (sign) => `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><circle cx="12" cy="12" r="10" fill="#fff" fill-opacity=".25" ' +
    `stroke="#fff" stroke-width="1.5"/><path d="M7 12h10${sign === '+' ? 'M12 7v10' : ''}" stroke="#fff" stroke-width="2.5" ` +
    'stroke-linecap="round"/></svg>')}`;
/** Extends the blocks in this editor. Does nothing where ScratchBlocks does not have what this needs. */
export function installScopeBlocks(blockly, opcodes, texts) {
    const editor = blockly;
    if (!editor?.Blocks || !editor.FieldTextInput || !editor.FieldImage || !editor.Events || !editor.Xml)
        return;
    const { Blocks, Events, Xml } = editor;
    const quietly = (run) => {
        Events.disable();
        try {
            run();
        }
        finally {
            Events.enable();
        }
    };
    /** One step for undo. */
    const together = (run, group = true) => {
        const outer = Events.getGroup();
        if (!outer)
            Events.setGroup(group);
        try {
            run();
        }
        finally {
            if (!outer)
                Events.setGroup(false);
        }
    };
    /** The scopes around a block from the inside out. With `own`, only as far as the anonymous function that it is in. */
    const scopesAround = (block, own = false) => {
        const scopes = [];
        let child = block;
        for (let parent = child.getParent(); parent; child = parent, parent = child.getParent()) {
            if (parent.getInput(SCOPE_BODY)?.connection.targetBlock() !== child)
                continue;
            if (own && parent.type.endsWith(ANONYMOUS_FUNCTION))
                break;
            if (parent.type === opcodes.scope)
                scopes.push(parent);
        }
        return scopes;
    };
    const has = (scope, name) => scope.scopeVariables.some((variable) => variable.name === name);
    const isUse = (block) => opcodes.uses.includes(block.type);
    /** The scopes whose variables a block can use for what it does. */
    const scopesFor = (block) => scopesAround(block, block.type !== opcodes.reads || !opcodes.reachesFunctions());
    const usesIn = (scope) => scope.getDescendants(false).filter(isUse);
    /** The blocks that use a variable, without those that mean an inner one of the same name. */
    const usesOf = (scope, name) => usesIn(scope).filter((block) => block.getFieldValue(FIELD) === name && scopesAround(block).find((around) => has(around, name)) === scope);
    /** Whether a new name would make a block mean another variable than before. */
    const confuses = (scope, variable, name) => {
        if (scope.scopeVariables.some((other) => other !== variable && other.name === name))
            return true;
        const inner = (block) => {
            const scopes = scopesAround(block);
            return scopes.slice(0, scopes.indexOf(scope));
        };
        return usesOf(scope, variable.name).some((block) => inner(block).some((other) => has(other, name))) ||
            usesIn(scope).some((block) => {
                const scopes = scopesAround(block);
                const at = scopes.indexOf(scope);
                return at >= 0 && block.getFieldValue(FIELD) === name && variable.name !== name &&
                    !scopes.slice(0, at).some((other) => has(other, name)) && scopes.slice(at + 1).some((other) => has(other, name));
            });
    };
    /** Changes the variables, and tells the VM and undo. */
    const change = (block, run) => {
        const before = Xml.domToText(block.mutationToDom());
        run();
        const after = Xml.domToText(block.mutationToDom());
        if (before !== after && Events.isEnabled())
            Events.fire(new Events.BlockChange(block, 'mutation', null, before, after));
    };
    const nameField = (block, variable) => {
        const field = new editor.FieldTextInput(variable.name);
        const { setText, showEditor_, widgetDispose_ } = field;
        let editing = false;
        // The name is saved in the mutation, so the field itself reports no change. While someone types, the field shows
        // the text before it is checked. So the variable gets its name only at the end, in one step for undo.
        field.setText = function (text) {
            if (text !== null)
                quietly(() => setText.call(this, text));
            if (text === null || editing || !this.sourceBlock_ || String(text) === variable.name)
                return;
            together(() => {
                const uses = usesOf(block, variable.name);
                change(block, () => {
                    variable.name = String(text);
                });
                for (const use of uses)
                    use.setFieldValue(variable.name, FIELD);
            });
        };
        field.setValidator((text) => {
            const name = String(text).trim();
            return name && (name === variable.name || !confuses(block, variable, name)) ? name : null;
        });
        field.showEditor_ = function (...args) {
            if (block.isInFlyout)
                return;
            editing = true;
            showEditor_.apply(this, args);
        };
        field.widgetDispose_ = function () {
            const dispose = widgetDispose_.call(this);
            return () => {
                editing = false;
                dispose();
            };
        };
        return field;
    };
    const button = (sign, press) => {
        const field = new editor.FieldImage(picture(sign), 24, 24, sign);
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
            this.fieldGroup_.setAttribute('data-scope-button', sign);
            this.updateEditable();
            this.mouseDownWrapper_ = editor.bindEventWithChecks_(this.fieldGroup_, 'mousedown', this, this.onMouseDown_);
        };
        field.showEditor_ = function () {
            const block = this.sourceBlock_;
            if (block && !block.isInFlyout)
                together(() => press(block));
        };
        return field;
    };
    /** Makes the inputs follow the variables. What is in the others stays. */
    const show = (block) => {
        const { rendered } = block;
        block.rendered = false;
        const wanted = block.scopeVariables.map(({ id }) => id);
        for (const id of block.scopeInputs)
            if (!wanted.includes(id))
                block.removeInput(id);
        for (const variable of block.scopeVariables) {
            if (block.scopeInputs.includes(variable.id)) {
                quietly(() => block.getInput(variable.id).fieldRow[0].setValue(variable.name));
            }
            else {
                block.appendValueInput(variable.id).appendField(nameField(block, variable)).appendField('=');
            }
            block.moveInputBefore(variable.id, BUTTONS);
        }
        block.scopeInputs = wanted;
        block.rendered = rendered;
        if (rendered && !block.isInsertionMarker()) {
            block.initSvg();
            block.render();
        }
    };
    const add = (block) => {
        // A name of a scope around or inside, or one that a block inside uses, could change what blocks mean.
        const inside = block.getDescendants(false);
        const taken = new Set([
            ...[block, ...scopesAround(block), ...inside.filter(({ type }) => type === opcodes.scope)]
                .flatMap(({ scopeVariables }) => scopeVariables.map(({ name }) => name)),
            ...inside.filter(isUse).map((use) => use.getFieldValue(FIELD))
        ]);
        let name = ['x', 'y', 'z'].find((candidate) => !taken.has(candidate));
        for (let number = 1; !name; number += 1)
            if (!taken.has(`v${number}`))
                name = `v${number}`;
        const id = `v${Math.max(0, ...block.scopeVariables.map((variable) => Number(variable.id.slice(1)) || 0)) + 1}`;
        const added = { id, name };
        change(block, () => {
            block.scopeVariables = [...block.scopeVariables, added];
            show(block);
        });
        const { connection } = block.getInput(id);
        connection.setShadowDom(Xml.textToDom(`<xml>${SHADOW}</xml>`).firstElementChild);
        connection.respawnShadow_();
    };
    const remove = (block, id) => {
        if (id === undefined || block.scopeVariables.length < 2)
            return;
        const { connection } = block.getInput(id);
        const child = connection.targetBlock();
        connection.setShadowDom(null);
        if (child?.isShadow())
            child.dispose();
        else if (child) {
            child.unplug();
            child.bumpNeighbours_?.();
        }
        // Undo goes backwards. The input must come back before what was in it, so that has to be reported first.
        Events.fireNow_?.();
        change(block, () => {
            block.scopeVariables = block.scopeVariables.filter((variable) => variable.id !== id);
            show(block);
        });
    };
    const extendScope = (given) => ({
        ...given,
        init() {
            given.init.call(this);
            this.scopeVariables = [];
            this.scopeInputs = [];
            this.appendDummyInput(BUTTONS).appendField(button('+', add))
                .appendField(button('-', (block) => remove(block, block.scopeVariables.at(-1)?.id)));
            this.moveInputBefore(BUTTONS, SCOPE_BODY);
        },
        mutationToDom() {
            const mutation = document.createElement('mutation');
            for (const [name, value] of Object.entries(writeVariables(this.scopeVariables)))
                mutation.setAttribute(name, value);
            return mutation;
        },
        domToMutation(mutation) {
            // The fields hold on to their variables, so these stay the same objects.
            const known = new Map(this.scopeVariables.map((variable) => [variable.id, variable]));
            this.scopeVariables = readVariables(mutation.getAttribute('ids'), mutation.getAttribute('names'))
                .map((variable) => Object.assign(known.get(variable.id) ?? {}, variable));
            show(this);
        },
        customContextMenu(options) {
            if (this.isInFlyout || this.scopeVariables.length < 2)
                return;
            for (const { id, name } of this.scopeVariables) {
                options.push({ text: texts().remove(name), enabled: true, callback: () => together(() => remove(this, id)) });
            }
        }
    });
    const extendUse = (given) => ({
        ...given,
        init() {
            given.init.call(this);
            const field = this.getField(FIELD);
            if (!field)
                return;
            const { showEditor_ } = field;
            let opening = false;
            field.showEditor_ = function (...args) {
                opening = true;
                try {
                    showEditor_.apply(this, args);
                }
                finally {
                    opening = false;
                }
            };
            field.menuGenerator_ = () => {
                const name = field.getValue();
                // The menu is also asked for the text of a saved name, before the block is in its place.
                if (!opening)
                    return [[name, name]];
                const names = [...new Set(scopesFor(this).flatMap((scope) => scope.scopeVariables.map((variable) => variable.name)))];
                return names.length ? names.map((item) => [item, item]) : [[texts().noScope, name]];
            };
        },
        onchange(event) {
            if (this.isInFlyout || this.isInsertionMarker() || !this.rendered)
                return;
            if (event.type === 'create' && event.ids?.includes(this.id) && !this.getParent())
                this.scopeFresh = true;
            const scopes = scopesFor(this);
            const name = this.getFieldValue(FIELD);
            const meant = scopesAround(this).find((scope) => has(scope, name));
            let problem = meant && scopes.includes(meant) ? null :
                meant && opcodes.reachesFunctions() ? 'readOnly' : 'missing';
            const first = scopes.find(({ scopeVariables }) => scopeVariables.length)?.scopeVariables[0];
            if (this.scopeFresh && first) {
                // The palette cannot know the names of a scope, so a new block takes the nearest.
                this.scopeFresh = false;
                if (problem)
                    together(() => this.setFieldValue(first.name, FIELD), event.group || true);
                problem = null;
            }
            if (this.scopeProblem === problem)
                return;
            this.scopeProblem = problem;
            const box = this.getField(FIELD)?.box_;
            box?.setAttribute('stroke', problem ? '#ffeb3b' : this.getColourTertiary());
            box?.setAttribute('stroke-width', problem ? '3' : '1');
            box?.setAttribute('stroke-dasharray', problem ? '5 3' : 'none');
            this.setTooltip(problem ? texts()[problem] : '');
        }
    });
    /** The editor defines its blocks again after a change of language or colours, so every definition is extended. */
    const extend = (type, wrap) => {
        const extended = (definition) => {
            if (!definition)
                return undefined;
            const given = definition[GIVEN] ?? definition;
            return Object.assign(wrap(given), { [GIVEN]: given });
        };
        let current = extended(Blocks[type]);
        Object.defineProperty(Blocks, type, {
            configurable: true, enumerable: true,
            get: () => current,
            set: (definition) => {
                current = extended(definition);
            }
        });
    };
    extend(opcodes.scope, extendScope);
    for (const type of opcodes.uses)
        extend(type, extendUse);
}
