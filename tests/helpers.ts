import type {ProjectBlock, ProjectRuntime} from '../src/definitions.js';
import type {ScratchApi, TurboWarpExtension} from '../src/runtime-api.js';

export const ID = 'kubohiroyanamedvalues';
export type Input = string | {constant: string} | {variable: string} | {list: string} | {function: string} | {running: true};
export type Script = [opcode: string, inputs: Record<string, Input>, fields?: Record<string, string>];
type Target = ProjectRuntime['targets'][number];

/** A target holding the given blocks of this extension. */
export function target(scripts: Script[], {isOriginal = true, id = ID, targetId = 'cat'} = {}): Target {
  const blocks: Record<string, ProjectBlock> = {};
  const add = (opcode: string, fields: ProjectBlock['fields'] = {}, inputs: ProjectBlock['inputs'] = {}) => {
    const key = String(Object.keys(blocks).length);
    blocks[key] = {opcode, fields, inputs};
    return key;
  };
  const input = (value: Input) =>
    typeof value === 'string' ? add('text', {TEXT: {value}}) :
    'constant' in value ? add(`${id}_constant`, {NAME: {value: value.constant}}) :
    'function' in value ? add('functions_functionReference', {FUNCTION: {value: value.function}}) :
    'list' in value ? add('data_listcontents', {LIST: {id: value.list, value: 'x'}}) :
    'variable' in value ? add('data_variable', {VARIABLE: {id: value.variable, value: 'x'}}) : add('sensing_answer');
  for (const [opcode, inputs, fields = {}] of scripts) {
    add(`${id}_${opcode}`,
      Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, {value}])),
      Object.fromEntries(Object.entries(inputs).map(([name, value]) => [name, {block: input(value)}])));
  }
  return Object.assign({id: targetId, isOriginal, blocks: {_blocks: blocks}}, {sprite: {}, variables: {}, getName: () => targetId});
}

export function runtime(...targets: Target[]) {
  const listeners: Record<string, (() => void)[]> = {};
  const emit = (event: string) => listeners[event]?.forEach((listener) => listener());
  return {
    targets,
    on(event: string, listener: () => void) {
      (listeners[event] ??= []).push(listener);
    },
    changed: () => emit('PROJECT_CHANGED'),
    loaded: () => emit('PROJECT_LOADED'),
    frame: () => emit('BEFORE_EXECUTE')
  };
}

export function host(project: ProjectRuntime, language = 'en', projectOpcode?: (opcode: string) => string) {
  const registered: TurboWarpExtension[] = [];
  const translate = Object.assign((message: string | {default: string}) => typeof message === 'string' ? message : message.default, {language});
  const scratch: ScratchApi = {
    extensions: {unsandboxed: true, register: (extension) => void registered.push(extension), ...(projectOpcode ? {projectOpcode} : {})},
    vm: {runtime: project},
    BlockType: {COMMAND: 'command', REPORTER: 'reporter', BOOLEAN: 'Boolean', HAT: 'hat', LOOP: 'loop'},
    ArgumentType: {STRING: 'string', NUMBER: 'number', BOOLEAN: 'Boolean'},
    Cast: {toString: String, toNumber: (value) => Number(value) || 0, toBoolean: Boolean},
    translate
  };
  return {scratch, registered};
}
