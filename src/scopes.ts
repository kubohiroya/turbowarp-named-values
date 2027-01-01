/**
 * The variables of `scope` blocks while a project runs.
 *
 * A value belongs to one entry into one scope block by one thread. Nothing else can reach it: neither another
 * script, nor the same script in another clone, nor a custom block that is called from inside. The blocks save
 * only the name of a variable; which one it is follows from the scopes around the block.
 */
import {holdValue} from './held-values.js';
import {closuresOf} from './scopes-port.js';
import {ANONYMOUS_FUNCTION, isObject, readVariables, SCOPE_BODY, type ScopeVariable} from './scope-shape.js';

export interface ScopeBlock {
  id: string;
  opcode: string;
  next?: string | null;
  parent?: string | null;
  inputs: Record<string, {block: string | null} | undefined>;
  fields?: Record<string, {value?: unknown} | undefined>;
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

/** The scopes around a block, from the inside out. */
interface Chain {
  scopes: readonly {id: string; names: ReadonlySet<string>}[];
  /** The scopes end at an anonymous function, which has a copy of what is outside. */
  inFunction: boolean;
}
export interface ScopeProblem {
  name: string;
  /** The variable is outside an anonymous function, and the function wants to change it. */
  readOnly: boolean;
}

export class Scopes {
  private readonly threads = new WeakMap<object, Entries>();
  private readonly chains = new WeakMap<object, Map<string, Chain>>();

  /** `uses` are the opcodes of the blocks that name a variable in their field `NAME`. */
  public constructor(
    private readonly opcode: string,
    private readonly uses: ReadonlySet<string>,
    private readonly report: (problem: ScopeProblem) => void
  ) {}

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

  public get(name: string, {thread}: ScopeUtility): unknown {
    const found = this.find(name, thread, thread.peekStack());
    if (!found) return this.stop({name, readOnly: false}, thread);
    return found.values.get(name) ?? '';
  }

  public update(name: string, {thread}: ScopeUtility, next: (value: unknown) => unknown): void {
    const found = this.find(name, thread, thread.peekStack());
    if (!found || found.copy) this.stop({name, readOnly: found !== undefined}, thread);
    else found.values.set(name, next(found.values.get(name)));
  }

  /** The variables around an anonymous function that the blocks in it use, with their values now. */
  public capture(functionId: string, thread: Thread): Record<string, unknown> | undefined {
    const blocks = blocksOf(thread);
    const free = new Set<string>();
    const visit = (id: string | null | undefined, bound: ReadonlySet<string>): void => {
      for (let block = id ? blocks.getBlock(id) : undefined; block; block = block.next ? blocks.getBlock(block.next) : undefined) {
        const name = this.uses.has(block.opcode) ? block.fields?.NAME?.value : undefined;
        if (typeof name === 'string' && !bound.has(name)) free.add(name);
        const inner = block.opcode === this.opcode ? new Set([...bound, ...variablesOf(block).map((variable) => variable.name)]) : bound;
        for (const [input, value] of Object.entries(block.inputs)) visit(value?.block, input === SCOPE_BODY ? inner : bound);
      }
    };
    visit(blocks.getBlock(functionId)?.inputs[SCOPE_BODY]?.block, new Set());
    const values = this.read([...free], functionId, thread);
    return Object.keys(values).length ? values : undefined;
  }

  /** What these names mean at a block, with their values now. A name that no scope around the block has is left out. */
  public read(names: readonly string[], blockId: string, thread: Thread): Record<string, unknown> {
    return Object.fromEntries(names.flatMap((name) => {
      const found = this.find(name, thread, blockId);
      return found ? [[name, found.values.get(name) ?? ''] as const] : [];
    }));
  }

  /** The values that a name means at a block. A copy cannot be changed. */
  private find(name: string, thread: Thread, blockId: string): {values: Map<string, unknown>; copy: boolean} | undefined {
    const {scopes, inFunction} = this.chainOf(thread, blockId);
    const scope = scopes.find(({names}) => names.has(name));
    if (scope) {
      const entry = this.entriesOf(thread, scope.id).at(-1);
      return entry && {values: entry.values, copy: false};
    }
    const kept = inFunction ? closuresOf(thread.target.runtime)?.scopeVariables(thread) : undefined;
    return kept && Object.hasOwn(kept, name) ? {values: new Map([[name, holdValue(kept[name])]]), copy: true} : undefined;
  }

  /** Going on would work with a value that nobody set. Only this script stops. */
  private stop(problem: ScopeProblem, thread: Thread): '' {
    this.report(problem);
    thread.target.runtime?.sequencer?.retireThread(thread);
    return '';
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

  /** The first values of a scope are outside it. */
  private chainOf(thread: Thread, id: string): Chain {
    const blocks = blocksOf(thread);
    const key = blocks._cache?.inputs;
    let known = key && this.chains.get(key);
    if (key && !known) this.chains.set(key, known = new Map());
    const found = known?.get(id);
    if (found) return found;
    const scopes: {id: string; names: ReadonlySet<string>}[] = [];
    let inFunction = false;
    for (let block = blocks.getBlock(id); block?.parent && !inFunction;) {
      const parent = blocks.getBlock(block.parent);
      if (parent?.inputs[SCOPE_BODY]?.block === block.id) {
        inFunction = parent.opcode.endsWith(ANONYMOUS_FUNCTION);
        if (parent.opcode === this.opcode) scopes.push({id: parent.id, names: new Set(variablesOf(parent).map(({name}) => name))});
      }
      block = parent;
    }
    const chain = {scopes, inFunction};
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
