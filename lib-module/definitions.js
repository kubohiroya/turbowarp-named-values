/** The choices in a text: trimmed, without empty or repeated ones. */
export function splitChoices(text, separator) {
    const parts = separator ? text.split(separator) : [text];
    return [...new Set(parts.map((part) => part.trim()).filter(Boolean))];
}
/**
 * Where the Named Functions extension offers the value of the function that its `function` block names, so
 * that a constant can hold it. The block itself only works while the project runs.
 */
export const FUNCTION_VALUES_PORT = Symbol.for('@kubohiroya/turbowarp-named-functions/function-values/v1');
/** Where the Named Functions extension offers the JSON Schema that a name or JSON text stands for. */
export const SCHEMAS_PORT = Symbol.for('@kubohiroya/turbowarp-named-functions/schemas/v1');
function inputOf({ block, blocks, targetId }, name) {
    const id = block.inputs[name]?.block;
    const found = id ? blocks[id] : undefined;
    return found && { id: id, targetId, block: found, blocks };
}
function typedText(placed) {
    return placed?.block.opcode === 'text' ? String(placed.block.fields.TEXT?.value ?? '') : undefined;
}
/** `opcodeOf` turns an opcode of this extension into the one its blocks have in the project. */
export function readDefinitions(runtime, opcodeOf, 
/** The value of a constant made in the editor, by what the menu of its block has. */
constantOf = () => undefined) {
    // Scripts read constants while they run, so the blocks are looked through once for each change of the project.
    let index;
    for (const event of ['PROJECT_CHANGED', 'PROJECT_LOADED', 'RUNTIME_DISPOSED']) {
        runtime.on(event, () => {
            index = undefined;
        });
    }
    function read() {
        if (index)
            return index;
        const made = {
            constants: new Map(), reads: new Map(), choices: new Map(), variables: new Map(), lists: new Map(), listSchemas: new Map(),
            storages: new Map(), usesValues: false,
            constantValues: new Map(), choiceValues: new Map()
        };
        const [constant, choices, variable, list, storage, maker, reader] = ['defineConstant', 'defineChoices', 'declareVariable', 'declareList', 'holdList', 'jsonValue', 'constant'].map(opcodeOf);
        for (const target of runtime.targets) {
            if (!target.isOriginal)
                continue;
            const blocks = target.blocks._blocks;
            for (const [id, block] of Object.entries(blocks)) {
                if (!block)
                    continue;
                const placed = { id, targetId: target.id, block, blocks };
                if (block.opcode === constant || block.opcode === choices) {
                    const found = block.opcode === constant ? made.constants : made.choices;
                    const name = typedText(inputOf(placed, 'NAME'))?.trim();
                    if (name && !found.has(name))
                        found.set(name, placed);
                }
                else if (block.opcode === reader) {
                    const name = String(block.fields.NAME?.value ?? '');
                    made.reads.set(name, (made.reads.get(name) ?? 0) + 1);
                }
                else if (block.opcode === variable) {
                    const reporter = inputOf(placed, 'VARIABLE')?.block;
                    const id = reporter?.opcode === 'data_variable' ? reporter.fields.VARIABLE?.id : undefined;
                    if (id && !made.variables.has(id))
                        made.variables.set(id, String(block.fields.CHOICES?.value ?? ''));
                }
                else if (block.opcode === maker) {
                    made.usesValues = true;
                }
                else if (block.opcode === list || block.opcode === storage) {
                    const reporter = inputOf(placed, 'LIST')?.block;
                    const id = reporter?.opcode === 'data_listcontents' ? reporter.fields.LIST?.id : undefined;
                    const found = block.opcode === list ? made.lists : made.storages;
                    if (id)
                        found.set(id, [...found.get(id) ?? [], placed]);
                    if (block.opcode === storage)
                        made.usesValues || (made.usesValues = block.fields.STORAGE?.value === 'native');
                }
            }
        }
        index = made;
        return made;
    }
    /** The text in an input: typed there, or a constant. `within` holds the constants being read, so a circle ends. */
    function textOf(placed, within = []) {
        const functions = runtime[FUNCTION_VALUES_PORT];
        if (placed && functions && placed.block.opcode === functions.opcode) {
            return functions.functionValue(placed.targetId, String(placed.block.fields.FUNCTION?.value ?? ''));
        }
        if (placed?.block.opcode === opcodeOf('symbolConstant'))
            return constantOf(placed.block.fields.CONSTANT?.value);
        return placed?.block.opcode === opcodeOf('constant')
            ? constantValue(String(placed.block.fields.NAME?.value ?? ''), within)
            : typedText(placed);
    }
    function constantValue(name, within) {
        const { constants, constantValues } = read();
        if (constantValues.has(name))
            return constantValues.get(name);
        const definition = constants.get(name);
        if (!definition || within.includes(name))
            return undefined;
        const value = textOf(inputOf(definition, 'VALUE'), [...within, name]);
        // Named Functions may be loaded later, so a missing value is looked for again.
        if (value !== undefined)
            constantValues.set(name, value);
        return value;
    }
    function choiceValues(name) {
        const { choices, choiceValues: known } = read();
        if (known.has(name))
            return known.get(name);
        const definition = choices.get(name);
        const text = definition && textOf(inputOf(definition, 'TEXT'));
        const separator = definition && textOf(inputOf(definition, 'SEPARATOR'));
        const values = text === undefined || separator === undefined ? undefined : splitChoices(text, separator);
        known.set(name, values);
        return values;
    }
    /** The block of the sprite's own code, or else the first one. */
    const ownOf = (placed, targetId) => placed?.find((item) => item.targetId === targetId) ?? placed?.[0];
    function listDeclaration(placed) {
        const { listSchemas } = read();
        // Named Functions may be loaded later, so its answer is kept only while it is the same.
        const port = runtime[SCHEMAS_PORT];
        const known = listSchemas.get(placed);
        if (known && known.port === port)
            return known.declaration;
        const text = textOf(inputOf(placed, 'SCHEMA'));
        const at = { text: text ?? '', targetId: placed.targetId, blockId: placed.id };
        let declaration = at;
        if (port) {
            try {
                if (text === undefined)
                    throw new Error('schema must be typed text or a constant');
                declaration = { ...at, schema: port.schema(text) };
            }
            catch (error) {
                declaration = { ...at, error: error instanceof Error ? error.message : String(error) };
            }
        }
        listSchemas.set(placed, { port, declaration });
        return declaration;
    }
    return {
        inspectConstants() {
            const { constants, reads } = read();
            return [...constants].map(([name, { id, targetId }]) => {
                const value = constantValue(name, []);
                return { name, ...(value === undefined ? {} : { value }), targetId, blockId: id, read: reads.get(name) ?? 0 };
            });
        },
        constantNames: () => [...read().constants.keys()],
        constant: (name) => constantValue(name, []),
        choiceNames: () => [...read().choices.keys()],
        choices: choiceValues,
        choicesOfVariable(variableId) {
            const name = read().variables.get(variableId);
            return name === undefined ? undefined : choiceValues(name);
        },
        schemaOfList(targetId, listId) {
            const own = ownOf(read().lists.get(listId), targetId);
            return own && listDeclaration(own);
        },
        storageOfList(targetId, listId) {
            const value = ownOf(read().storages.get(listId), targetId)?.block.fields.STORAGE?.value;
            return value === 'native' || value === 'json-text' ? value : undefined;
        },
        usesValues: () => read().usesValues
    };
}
