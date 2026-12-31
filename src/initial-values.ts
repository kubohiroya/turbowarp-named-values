/**
 * Variables and lists that go back to an initial value with every green flag, before any script starts.
 *
 * Which ones, and to what, is saved in a block of the sprite or stage that has them. The VM saves an extension only
 * when the project has a block of it, and does not copy what extensions store when it duplicates a sprite. A block is
 * saved, duplicated and exported with everything it has.
 */
import {holdValue} from './held-values.js';

export type VariableType = '' | 'list';
export interface InitialValue {
  id: string;
  name: string;
  type: VariableType;
  value: unknown;
}
export interface Variable {
  id: string;
  name: string;
  type: string;
  value: unknown;
  isCloud?: boolean;
  _monitorUpToDate?: boolean;
}
export interface MarkerBlock {
  id: string;
  opcode: string;
  x?: number;
  y?: number;
  mutation?: {tagName: string; children: unknown[]; [name: string]: unknown};
}
export interface VariablesTarget {
  id: string;
  isOriginal?: boolean;
  isStage?: boolean;
  getName(): string;
  variables: Record<string, Variable | undefined>;
  blocks: {
    _blocks: Record<string, MarkerBlock | undefined>;
    /** The VM makes these anew whenever the blocks change. */
    _cache?: {inputs?: object};
    getScripts(): string[];
    createBlock(block: object): void;
    deleteBlock(id: string): void;
    resetCache(): void;
  };
}
export interface VariablesRuntime {
  targets: readonly VariablesTarget[];
  on(event: string, listener: () => void): unknown;
  emitProjectChanged?(): void;
}

export const readValues = (text: unknown): InitialValue[] => {
  if (typeof text !== 'string') return [];
  try {
    const entries = JSON.parse(text) as unknown;
    return Array.isArray(entries) ? (entries as unknown[]).filter(isEntry) : [];
  } catch {
    return [];
  }
};
export const writeValues = (entries: readonly InitialValue[]): string =>
  // JSON has no such numbers. As text they mean the same to the blocks of Scratch.
  JSON.stringify(entries, (_key, value: unknown) => typeof value === 'number' && !Number.isFinite(value) ? String(value) : value);

function isEntry(entry: unknown): entry is InitialValue {
  if (typeof entry !== 'object' || entry === null) return false;
  const {id, name, type, value} = entry as Partial<InitialValue>;
  return typeof id === 'string' && typeof name === 'string' && (type === 'list' ? Array.isArray(value) : type === '' && value !== undefined);
}

/** Cloud variables are shared with others, so a green flag must not change them. */
export const canReset = (variable: Variable | undefined): variable is Variable & {type: VariableType} =>
  (variable?.type === '' || variable?.type === 'list') && !variable.isCloud;

/** By id. The variables of a duplicated or imported sprite have new ids, so then by name. */
export function variableOf(target: VariablesTarget, {id, name, type}: InitialValue): Variable | undefined {
  const known = target.variables[id];
  if (canReset(known) && known.type === type) return known;
  return Object.values(target.variables).find((variable) => canReset(variable) && variable.type === type && variable.name === name);
}

/** The same with the present ids and names. After a duplicate has its new ids, a rename does not lose the variable. */
export function upToDate(target: VariablesTarget, text: unknown): string {
  const entries = readValues(text);
  let changed = false;
  const after = entries.map((entry) => {
    const {id, name} = variableOf(target, entry) ?? entry;
    changed ||= id !== entry.id || name !== entry.name;
    return {...entry, id, name};
  });
  return changed || typeof text !== 'string' ? writeValues(after) : text;
}

export class InitialValues {
  private changed = true;
  private readonly found = new WeakMap<object, MarkerBlock[]>();

  public constructor(private readonly runtime: VariablesRuntime, public readonly opcode: string) {
    // The VM has deleted the clones, and has not started a script yet.
    runtime.on('PROJECT_START', () => {
      for (const target of runtime.targets) if (target.isOriginal !== false) this.reset(target);
    });
    for (const event of ['PROJECT_CHANGED', 'PROJECT_LOADED']) {
      runtime.on(event, () => {
        this.changed = true;
      });
    }
    runtime.on('BEFORE_EXECUTE', () => {
      if (!this.changed) return;
      this.changed = false;
      for (const target of runtime.targets) {
        if (target.isOriginal === false) continue;
        for (const {mutation} of this.markers(target)) if (mutation) mutation.values = upToDate(target, mutation.values);
      }
    });
  }

  /** The blocks of a target that have initial values. The dialog makes one, but blocks can be copied. */
  public markers({blocks}: VariablesTarget): MarkerBlock[] {
    const find = () => Object.values(blocks._blocks).filter((block): block is MarkerBlock => block?.opcode === this.opcode);
    const key = blocks._cache?.inputs;
    if (!key) return find();
    const known = this.found.get(key) ?? find();
    this.found.set(key, known);
    return known;
  }

  /** The first block that has a variable counts. */
  public of(target: VariablesTarget): Map<Variable, unknown> {
    const values = new Map<Variable, unknown>();
    for (const {mutation} of this.markers(target)) {
      for (const entry of readValues(mutation?.values)) {
        const variable = variableOf(target, entry);
        if (variable && !values.has(variable)) values.set(variable, entry.value);
      }
    }
    return values;
  }

  /** A clone has the blocks of its sprite and variables of its own. */
  public reset(target: VariablesTarget): void {
    for (const [variable, value] of this.of(target)) {
      if (Array.isArray(value) && variable.type === 'list') {
        variable.value = value.map(holdValue);
        variable._monitorUpToDate = false;
      } else {
        variable.value = holdValue(value);
      }
    }
  }

  public resetIn(scope: string, target: VariablesTarget): void {
    const {targets} = this.runtime;
    const chosen = scope === 'all' ? targets : scope === 'stage' ? targets.filter(({isStage}) => isStage) : [target];
    for (const each of chosen) this.reset(each);
  }

  /** Saves the values for a target that the editor does not show. */
  public save(target: VariablesTarget, entries: readonly InitialValue[]): void {
    const {blocks} = target;
    const [first, ...others] = this.markers(target);
    if (!first && !entries.length) return;
    for (const {id} of others) blocks.deleteBlock(id);
    const mutation = {tagName: 'mutation', children: [], values: writeValues(entries)};
    if (first && entries.length) first.mutation = mutation;
    else if (first) blocks.deleteBlock(first.id);
    else {
      const {x, y} = placeAbove(blocks.getScripts().map((id) => blocks._blocks[id]));
      blocks.createBlock({
        id: `${this.opcode}_${crypto.randomUUID()}`, opcode: this.opcode, inputs: {}, fields: {}, next: null, parent: null,
        shadow: false, topLevel: true, x, y, mutation
      });
    }
    blocks.resetCache();
    this.runtime.emitProjectChanged?.();
  }
}

/** Where a new block does not lie over a script. */
export function placeAbove(places: readonly ({x?: number; y?: number} | undefined)[]): {x: number; y: number} {
  const least = (values: (number | undefined)[]) => Math.min(...values.map((value) => Number(value) || 0));
  return places.length ? {x: least(places.map((place) => place?.x)), y: least(places.map((place) => place?.y)) - 120} : {x: 40, y: 40};
}
