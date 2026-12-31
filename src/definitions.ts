/**
 * What the definition blocks of a project say. They are read, never run: a constant or a set of choices is the same
 * everywhere in the project and at every moment, wherever its definition is placed.
 */
export interface ProjectBlock {
  opcode: string;
  fields: Record<string, {id?: string | null; value: unknown} | undefined>;
  inputs: Record<string, {block: string | null} | undefined>;
}
export interface ProjectRuntime {
  targets: readonly {id: string; isOriginal: boolean; variables?: Record<string, {type?: string; value?: unknown} | undefined>; blocks: {_blocks: Record<string, ProjectBlock | undefined>}}[];
  on(event: string, listener: () => void): unknown;
}

/**
 * A constant as TurboWarp Plus Editor lists it among the variables of a sprite or the stage. The editor finds the
 * extension by its `getInspectorConstants`, so the shape is shared with its sprite panes.
 */
export interface InspectorConstant {
  name: string;
  value?: string;
  targetId: string;
  blockId: string;
  read: number;
}

export interface Definitions {
  /** Every constant with the block that defines it and the number of blocks that read it. */
  inspectConstants(): InspectorConstant[];
  constantNames(): string[];
  /** The value of a constant. Undefined without a definition that can be read before the project runs. */
  constant(name: string): string | undefined;
  choiceNames(): string[];
  /** The values of a set of choices. Undefined without a definition that can be read. */
  choices(name: string): readonly string[] | undefined;
  /** The declared choices of a variable, by the variable's id. */
  choicesOfVariable(variableId: string): readonly string[] | undefined;
  /** The schema declared for the items of a list. Undefined without a declaration. */
  schemaOfList(targetId: string, listId: string): ListDeclaration | undefined;
  /** How the project says a list holds objects and arrays. */
  storageOfList(targetId: string, listId: string): ListStorage | undefined;
  /** Whether a block of the project makes or keeps objects and arrays as they are. */
  usesValues(): boolean;
}

/** As JSON text, or as the objects and arrays themselves. */
export type ListStorage = 'json-text' | 'native';

/** What a project declares for the items of one list. */
export interface ListDeclaration {
  /** The schema as the block names it: a `define schema` name or JSON text. Empty when it is known only when running. */
  readonly text: string;
  readonly targetId: string;
  readonly blockId: string;
  readonly schema?: Readonly<Record<string, unknown>>;
  /** Why there is no schema. Without either, the Named Functions extension that reads schemas is missing. */
  readonly error?: string;
}

/** The choices in a text: trimmed, without empty or repeated ones. */
export function splitChoices(text: string, separator: string): string[] {
  const parts = separator ? text.split(separator) : [text];
  return [...new Set(parts.map((part) => part.trim()).filter(Boolean))];
}

interface Placed {
  id: string;
  targetId: string;
  block: ProjectBlock;
  blocks: Record<string, ProjectBlock | undefined>;
}
interface Index {
  constants: Map<string, Placed>;
  reads: Map<string, number>;
  choices: Map<string, Placed>;
  variables: Map<string, string>;
  /** The declarations of each list id. Sprites from the same file have lists of the same id. */
  lists: Map<string, Placed[]>;
  storages: Map<string, Placed[]>;
  usesValues: boolean;
  listSchemas: Map<Placed, {port: SchemasPort | undefined; declaration: ListDeclaration}>;
  constantValues: Map<string, string | undefined>;
  choiceValues: Map<string, readonly string[] | undefined>;
}

/**
 * Where the Named Functions extension offers the value of the function that its `function` block names, so
 * that a constant can hold it. The block itself only works while the project runs.
 */
export const FUNCTION_VALUES_PORT = Symbol.for('@kubohiroya/turbowarp-named-functions/function-values/v1');
interface FunctionValuesPort {
  /** Opcode of the block as saved in the project. */
  readonly opcode: string;
  /** The value of a function that scripts of this sprite or stage can call. */
  functionValue(targetId: string, name: string): string | undefined;
}

/** Where the Named Functions extension offers the JSON Schema that a name or JSON text stands for. */
export const SCHEMAS_PORT = Symbol.for('@kubohiroya/turbowarp-named-functions/schemas/v1');
interface SchemasPort {
  /** Throws with the reason when the text stands for no schema. */
  schema(text: string): Record<string, unknown>;
}

function inputOf({block, blocks, targetId}: Placed, name: string): Placed | undefined {
  const id = block.inputs[name]?.block;
  const found = id ? blocks[id] : undefined;
  return found && {id: id!, targetId, block: found, blocks};
}

function typedText(placed: Placed | undefined): string | undefined {
  return placed?.block.opcode === 'text' ? String(placed.block.fields.TEXT?.value ?? '') : undefined;
}

/** `opcodeOf` turns an opcode of this extension into the one its blocks have in the project. */
export function readDefinitions(
  runtime: ProjectRuntime, opcodeOf: (opcode: string) => string,
  /** The value of a constant made in the editor, by what the menu of its block has. */
  constantOf: (menuValue: unknown) => string | undefined = () => undefined
): Definitions {
  // Scripts read constants while they run, so the blocks are looked through once for each change of the project.
  let index: Index | undefined;
  for (const event of ['PROJECT_CHANGED', 'PROJECT_LOADED', 'RUNTIME_DISPOSED']) {
    runtime.on(event, () => {
      index = undefined;
    });
  }

  function read(): Index {
    if (index) return index;
    const made: Index = {
      constants: new Map(), reads: new Map(), choices: new Map(), variables: new Map(), lists: new Map(), listSchemas: new Map(),
      storages: new Map(), usesValues: false,
      constantValues: new Map(), choiceValues: new Map()
    };
    const [constant, choices, variable, list, storage, maker, reader] =
      ['defineConstant', 'defineChoices', 'declareVariable', 'declareList', 'holdList', 'jsonValue', 'constant'].map(opcodeOf);
    for (const target of runtime.targets) {
      if (!target.isOriginal) continue;
      const blocks = target.blocks._blocks;
      for (const [id, block] of Object.entries(blocks)) {
        if (!block) continue;
        const placed = {id, targetId: target.id, block, blocks};
        if (block.opcode === constant || block.opcode === choices) {
          const found = block.opcode === constant ? made.constants : made.choices;
          const name = typedText(inputOf(placed, 'NAME'))?.trim();
          if (name && !found.has(name)) found.set(name, placed);
        } else if (block.opcode === reader) {
          const name = String(block.fields.NAME?.value ?? '');
          made.reads.set(name, (made.reads.get(name) ?? 0) + 1);
        } else if (block.opcode === variable) {
          const reporter = inputOf(placed, 'VARIABLE')?.block;
          const id = reporter?.opcode === 'data_variable' ? reporter.fields.VARIABLE?.id : undefined;
          if (id && !made.variables.has(id)) made.variables.set(id, String(block.fields.CHOICES?.value ?? ''));
        } else if (block.opcode === maker) {
          made.usesValues = true;
        } else if (block.opcode === list || block.opcode === storage) {
          const reporter = inputOf(placed, 'LIST')?.block;
          const id = reporter?.opcode === 'data_listcontents' ? reporter.fields.LIST?.id : undefined;
          const found = block.opcode === list ? made.lists : made.storages;
          if (id) found.set(id, [...found.get(id) ?? [], placed]);
          if (block.opcode === storage) made.usesValues ||= block.fields.STORAGE?.value === 'native';
        }
      }
    }
    index = made;
    return made;
  }

  /** The text in an input: typed there, or a constant. `within` holds the constants being read, so a circle ends. */
  function textOf(placed: Placed | undefined, within: readonly string[] = []): string | undefined {
    const functions = (runtime as {[FUNCTION_VALUES_PORT]?: FunctionValuesPort})[FUNCTION_VALUES_PORT];
    if (placed && functions && placed.block.opcode === functions.opcode) {
      return functions.functionValue(placed.targetId, String(placed.block.fields.FUNCTION?.value ?? ''));
    }
    if (placed?.block.opcode === opcodeOf('symbolConstant')) return constantOf(placed.block.fields.CONSTANT?.value);
    return placed?.block.opcode === opcodeOf('constant')
      ? constantValue(String(placed.block.fields.NAME?.value ?? ''), within)
      : typedText(placed);
  }

  function constantValue(name: string, within: readonly string[]): string | undefined {
    const {constants, constantValues} = read();
    if (constantValues.has(name)) return constantValues.get(name);
    const definition = constants.get(name);
    if (!definition || within.includes(name)) return undefined;
    const value = textOf(inputOf(definition, 'VALUE'), [...within, name]);
    // Named Functions may be loaded later, so a missing value is looked for again.
    if (value !== undefined) constantValues.set(name, value);
    return value;
  }

  function choiceValues(name: string): readonly string[] | undefined {
    const {choices, choiceValues: known} = read();
    if (known.has(name)) return known.get(name);
    const definition = choices.get(name);
    const text = definition && textOf(inputOf(definition, 'TEXT'));
    const separator = definition && textOf(inputOf(definition, 'SEPARATOR'));
    const values = text === undefined || separator === undefined ? undefined : splitChoices(text, separator);
    known.set(name, values);
    return values;
  }

  /** The block of the sprite's own code, or else the first one. */
  const ownOf = (placed: Placed[] | undefined, targetId: string) => placed?.find((item) => item.targetId === targetId) ?? placed?.[0];

  function listDeclaration(placed: Placed): ListDeclaration {
    const {listSchemas} = read();
    // Named Functions may be loaded later, so its answer is kept only while it is the same.
    const port = (runtime as {[SCHEMAS_PORT]?: SchemasPort})[SCHEMAS_PORT];
    const known = listSchemas.get(placed);
    if (known && known.port === port) return known.declaration;
    const text = textOf(inputOf(placed, 'SCHEMA'));
    const at = {text: text ?? '', targetId: placed.targetId, blockId: placed.id};
    let declaration: ListDeclaration = at;
    if (port) {
      try {
        if (text === undefined) throw new Error('schema must be typed text or a constant');
        declaration = {...at, schema: port.schema(text)};
      } catch (error) {
        declaration = {...at, error: error instanceof Error ? error.message : String(error)};
      }
    }
    listSchemas.set(placed, {port, declaration});
    return declaration;
  }

  return {
    inspectConstants() {
      const {constants, reads} = read();
      return [...constants].map(([name, {id, targetId}]) => {
        const value = constantValue(name, []);
        return {name, ...(value === undefined ? {} : {value}), targetId, blockId: id, read: reads.get(name) ?? 0};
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
