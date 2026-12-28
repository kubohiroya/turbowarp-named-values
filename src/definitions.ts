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
  targets: readonly {isOriginal: boolean; blocks: {_blocks: Record<string, ProjectBlock | undefined>}}[];
  on(event: string, listener: () => void): unknown;
}

export interface Definitions {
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
  block: ProjectBlock;
  blocks: Record<string, ProjectBlock | undefined>;
}
interface Index {
  constants: Map<string, Placed>;
  choices: Map<string, Placed>;
  variables: Map<string, string>;
  constantValues: Map<string, string | undefined>;
  choiceValues: Map<string, readonly string[] | undefined>;
}

function inputOf({block, blocks}: Placed, name: string): Placed | undefined {
  const id = block.inputs[name]?.block;
  const found = id ? blocks[id] : undefined;
  return found && {block: found, blocks};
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
      constants: new Map(), choices: new Map(), variables: new Map(), constantValues: new Map(), choiceValues: new Map()
    };
    const [constant, choices, variable] = ['defineConstant', 'defineChoices', 'declareVariable'].map(opcodeOf);
    for (const target of runtime.targets) {
      if (!target.isOriginal) continue;
      const blocks = target.blocks._blocks;
      for (const block of Object.values(blocks)) {
        if (!block) continue;
        const placed = {block, blocks};
        if (block.opcode === constant || block.opcode === choices) {
          const found = block.opcode === constant ? made.constants : made.choices;
          const name = typedText(inputOf(placed, 'NAME'))?.trim();
          if (name && !found.has(name)) found.set(name, placed);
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
    constantValues.set(name, value);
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
