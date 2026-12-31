/**
 * The variables of `scope` blocks while a project runs.
 *
 * A value belongs to one entry into one scope block by one thread. Nothing else can reach it: neither another
 * script, nor the same script in another clone, nor a custom block that is called from inside. The blocks save
 * only the name of a variable; which one it is follows from the scopes around the block.
 */
import { ANONYMOUS_FUNCTION, isObject, readVariables, SCOPE_BODY } from './scope-shape.js';
export class Scopes {
    constructor(opcode, undeclared) {
        this.opcode = opcode;
        this.undeclared = undeclared;
        this.threads = new WeakMap();
        this.chains = new WeakMap();
    }
    /** The `scope` block: it runs once before its blocks, and once after them. */
    run(args, util) {
        const { thread, stackFrame } = util;
        const id = thread.peekStack();
        const entries = this.entriesOf(thread, id);
        if (stackFrame.scopeDepth !== undefined) {
            entries.length = stackFrame.scopeDepth;
            return;
        }
        const block = blocksOf(thread).getBlock(id);
        const values = new Map(variablesOf(block).map((variable) => [variable.name, args[variable.id] ?? '']));
        stackFrame.scopeDepth = entries.length;
        entries.push(thread.isCompiled ? { values } :
            { values, place: { depth: thread.stackFrames?.length ?? 0, context: stackFrame } });
        util.startBranch(1, true);
    }
    get(name, util) {
        return this.find(name, util)?.get(name) ?? '';
    }
    update(name, util, next) {
        const values = this.find(name, util);
        values?.set(name, next(values.get(name)));
    }
    find(name, { thread }) {
        for (const { id, names } of this.chainOf(thread)) {
            if (!names.has(name))
                continue;
            const entry = this.entriesOf(thread, id).at(-1);
            if (entry)
                return entry.values;
            break;
        }
        // Going on would work with a value that nobody set. Only this script stops.
        this.undeclared(name);
        thread.target.runtime?.sequencer?.retireThread(thread);
        return undefined;
    }
    entriesOf(thread, id) {
        let all = this.threads.get(thread);
        if (!all) {
            this.threads.set(thread, all = new Map());
            if (thread.isCompiled)
                leaveWithCalls(thread, all);
        }
        let entries = all.get(id);
        if (!entries)
            all.set(id, entries = []);
        // `stop this script` and `return` leave a scope without a word, so entries that are off the stack go here.
        for (let last = entries.at(-1); last?.place; last = entries.at(-1)) {
            if (thread.stackFrames?.[last.place.depth - 1]?.executionContext === last.place.context)
                break;
            entries.pop();
        }
        return entries;
    }
    /** The scopes around the block that runs, from the inside out. The first values of a scope are outside it. */
    chainOf(thread) {
        const blocks = blocksOf(thread);
        const id = thread.peekStack();
        const key = blocks._cache?.inputs;
        let known = key && this.chains.get(key);
        if (key && !known)
            this.chains.set(key, known = new Map());
        const found = known?.get(id);
        if (found)
            return found;
        const chain = [];
        for (let block = blocks.getBlock(id); block?.parent;) {
            const parent = blocks.getBlock(block.parent);
            if (parent?.inputs[SCOPE_BODY]?.block === block.id) {
                // It runs later, in a thread of its own.
                if (parent.opcode.endsWith(ANONYMOUS_FUNCTION))
                    break;
                if (parent.opcode === this.opcode)
                    chain.push({ id: parent.id, names: new Set(variablesOf(parent).map(({ name }) => name)) });
            }
            block = parent;
        }
        known?.set(id, chain);
        return chain;
    }
}
const blocksOf = (thread) => thread.blockContainer ?? thread.target.blocks;
const variablesOf = (block) => isObject(block?.mutation) ? readVariables(block.mutation.ids, block.mutation.names) : [];
/**
 * A compiled custom block that ends early skips the end of its scopes, and in a recursion the caller would then see
 * the values of the call that ended. So each call puts the scopes back to how they were. Only generators can hold a scope.
 */
function leaveWithCalls(thread, all) {
    const { procedures } = thread;
    for (const [name, procedure] of Object.entries(procedures ?? {})) {
        if (typeof procedure !== 'function' || procedure.constructor.name !== 'GeneratorFunction')
            continue;
        const run = procedure;
        procedures[name] = function* (...args) {
            const before = new Map([...all].map(([id, { length }]) => [id, length]));
            const result = yield* run.apply(this, args);
            for (const [id, entries] of all)
                entries.length = Math.min(entries.length, before.get(id) ?? 0);
            return result;
        };
    }
}
