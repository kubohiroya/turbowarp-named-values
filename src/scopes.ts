/**
 * The variables of `scope` blocks while a project runs.
 *
 * A value belongs to one entry into one scope block by one thread. Nothing else can reach it: neither another
 * script, nor the same script in another clone, nor a custom block that is called from inside. The blocks save
 * only the name of a variable; which one it is follows from the scopes around the block.
 */
import {ANONYMOUS_FUNCTION, isObject, readVariables, SCOPE_BODY, type ScopeVariable} from './scope-shape.js';

export interface ScopeBlock {
  id: string;
  opcode: string;
  parent?: string | null;
  inputs: Record<string, {block: string | null} | undefined>;
  mutation?: {ids?: unknown; names?: unknown};
}
interface Blocks {
  getBlock(id: string): ScopeBlock | undefined;
  /** The VM makes this object again whenever a block changes. */
  _cache?: {inputs?: object};
}
interface Thread {
  target: {blocks: Blocks; runtime?: {sequencer?: {retireThread(thread: Thread): void}}};
  blockContainer?: Blocks | null;
  isCompiled?: boolean;
  /** The custom blocks of a compiled script, by name. Each call looks its function up here. */
  procedures?: Record<string, (...args: unknown[]) => unknown> | null;
  stackFrames?: readonly {executionContext?: unknown}[];
  peekStack(): string;
}
/** The part of the VM's BlockUtility that is used. */
export interface ScopeUtility {
  thread: Thread;
  stackFrame: {scopeDepth?: number};
  startBranch(branch: number, isLoop: boolean): void;
}

interface Entry {
  values: Map<string, unknown>;
  /** Without the compiler: where the scope is on the stack of the thread. */
  place?: {depth: number; context: object};
}
type Entries = Map<string, Entry[]>;

export class Scopes {
  private readonly threads = new WeakMap<object, Entries>();
  private readonly chains = new WeakMap<object, Map<string, readonly {id: string; names: ReadonlySet<string>}[]>>();

  public constructor(private readonly opcode: string, private readonly undeclared: (name: string) => void) {}

  /** The `scope` block: it runs once before its blocks, and once after them. */
  public run(args: Record<string, unknown>, util: ScopeUtility): void {
    const {thread, stackFrame} = util;
    const id = thread.peekStack();
    const entries = this.entriesOf(thread, id);
    if (stackFrame.scopeDepth !== undefined) {
      entries.length = stackFrame.scopeDepth;
      return;
    }
    const block = blocksOf(thread).getBlock(id);
    const values = new Map(variablesOf(block).map((variable) => [variable.name, args[variable.id] ?? '']));
    stackFrame.scopeDepth = entries.length;
    entries.push(thread.isCompiled ? {values} :
      {values, place: {depth: thread.stackFrames?.length ?? 0, context: stackFrame}});
    util.startBranch(1, true);
  }

  public get(name: string, util: ScopeUtility): unknown {
    return this.find(name, util)?.get(name) ?? '';
  }

  public update(name: string, util: ScopeUtility, next: (value: unknown) => unknown): void {
    const values = this.find(name, util);
    values?.set(name, next(values.get(name)));
  }

  private find(name: string, {thread}: ScopeUtility): Map<string, unknown> | undefined {
    for (const {id, names} of this.chainOf(thread)) {
      if (!names.has(name)) continue;
      const entry = this.entriesOf(thread, id).at(-1);
      if (entry) return entry.values;
      break;
    }
    // Going on would work with a value that nobody set. Only this script stops.
    this.undeclared(name);
    thread.target.runtime?.sequencer?.retireThread(thread);
    return undefined;
  }

  private entriesOf(thread: Thread, id: string): Entry[] {
    let all = this.threads.get(thread);
    if (!all) {
      this.threads.set(thread, all = new Map());
      if (thread.isCompiled) leaveWithCalls(thread, all);
    }
    let entries = all.get(id);
    if (!entries) all.set(id, entries = []);
    // `stop this script` and `return` leave a scope without a word, so entries that are off the stack go here.
    for (let last = entries.at(-1); last?.place; last = entries.at(-1)) {
      if (thread.stackFrames?.[last.place.depth - 1]?.executionContext === last.place.context) break;
      entries.pop();
    }
    return entries;
  }

  /** The scopes around the block that runs, from the inside out. The first values of a scope are outside it. */
  private chainOf(thread: Thread): readonly {id: string; names: ReadonlySet<string>}[] {
    const blocks = blocksOf(thread);
    const id = thread.peekStack();
    const key = blocks._cache?.inputs;
    let known = key && this.chains.get(key);
    if (key && !known) this.chains.set(key, known = new Map());
    const found = known?.get(id);
    if (found) return found;
    const chain: {id: string; names: ReadonlySet<string>}[] = [];
    for (let block = blocks.getBlock(id); block?.parent;) {
      const parent = blocks.getBlock(block.parent);
      if (parent?.inputs[SCOPE_BODY]?.block === block.id) {
        // It runs later, in a thread of its own.
        if (parent.opcode.endsWith(ANONYMOUS_FUNCTION)) break;
        if (parent.opcode === this.opcode) chain.push({id: parent.id, names: new Set(variablesOf(parent).map(({name}) => name))});
      }
      block = parent;
    }
    known?.set(id, chain);
    return chain;
  }
}

const blocksOf = (thread: Thread): Blocks => thread.blockContainer ?? thread.target.blocks;
const variablesOf = (block: ScopeBlock | undefined): ScopeVariable[] =>
  isObject(block?.mutation) ? readVariables(block.mutation.ids, block.mutation.names) : [];

/**
 * A compiled custom block that ends early skips the end of its scopes, and in a recursion the caller would then see
 * the values of the call that ended. So each call puts the scopes back to how they were. Only generators can hold a scope.
 */
function leaveWithCalls(thread: Thread, all: Entries): void {
  const {procedures} = thread;
  for (const [name, procedure] of Object.entries(procedures ?? {})) {
    if (typeof procedure !== 'function' || procedure.constructor.name !== 'GeneratorFunction') continue;
    const run = procedure as (...args: unknown[]) => Generator<unknown, unknown>;
    procedures![name] = function* (this: unknown, ...args: unknown[]): Generator<unknown, unknown> {
      const before = new Map([...all].map(([id, {length}]) => [id, length]));
      const result = yield* run.apply(this, args);
      for (const [id, entries] of all) entries.length = Math.min(entries.length, before.get(id) ?? 0);
      return result;
    };
  }
}
