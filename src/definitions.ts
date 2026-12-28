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
  targets: readonly {id: string; isOriginal: boolean; blocks: {_blocks: Record<string, ProjectBlock | undefined>}}[];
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

function inputOf({block, blocks, targetId}: Placed, name: string): Placed | undefined {
  const id = block.inputs[name]?.block;
  const found = id ? blocks[id] : undefined;
  return found && {id: id!, targetId, block: found, blocks};
}

function typedText(placed: Placed | undefined): string | undefined {
  return placed?.block.opcode === 'text' ? String(placed.block.fields.TEXT?.value ?? '') : undefined;
}

/** `opcodeOf` turns an opcode of this extension into the one its blocks have in the project. */
export function readDefinitions(runtime: ProjectRuntime, opcodeOf: (opcode: string) => string): Definitions {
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
      constants: new Map(), reads: new Map(), choices: new Map(), variables: new Map(), constantValues: new Map(), choiceValues: new Map()
    };
    const [constant, choices, variable, reader] = ['defineConstant', 'defineChoices', 'declareVariable', 'constant'].map(opcodeOf);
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
    }
  };
}
