/**
 * The variables of `scope` blocks while a project runs.
 *
 * A value belongs to one entry into one scope block by one thread. Nothing else can reach it: neither another
 * script, nor the same script in another clone, nor a custom block that is called from inside. The blocks save
 * only the name of a variable; which one it is follows from the scopes around the block.
 */
import { holdValue } from './held-values.js';
import { closuresOf } from './scopes-port.js';
import { ANONYMOUS_FUNCTION, isObject, readVariables, SCOPE_BODY } from './scope-shape.js';
export class Scopes {
    /** `uses` are the opcodes of the blocks that name a variable in their field `NAME`. */
    constructor(opcode, uses, report) {
        this.opcode = opcode;
        this.uses = uses;
        this.report = report;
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
    get(name, { thread }) {
        const found = this.find(name, thread, thread.peekStack());
        if (!found)
            return this.stop({ name, readOnly: false }, thread);
        return found.values.get(name) ?? '';
    }
    update(name, { thread }, next) {
        const found = this.find(name, thread, thread.peekStack());
        if (!found || found.copy)
            this.stop({ name, readOnly: found !== undefined }, thread);
        else
            found.values.set(name, next(found.values.get(name)));
    }
    /** The variables around an anonymous function that the blocks in it use, with their values now. */
    capture(functionId, thread) {
        const blocks = blocksOf(thread);
        const free = new Set();
        const visit = (id, bound) => {
            for (let block = id ? blocks.getBlock(id) : undefined; block; block = block.next ? blocks.getBlock(block.next) : undefined) {
                const name = this.uses.has(block.opcode) ? block.fields?.NAME?.value : undefined;
                if (typeof name === 'string' && !bound.has(name))
                    free.add(name);
                const inner = block.opcode === this.opcode ? new Set([...bound, ...variablesOf(block).map((variable) => variable.name)]) : bound;
                for (const [input, value] of Object.entries(block.inputs))
                    visit(value?.block, input === SCOPE_BODY ? inner : bound);
            }
        };
        visit(blocks.getBlock(functionId)?.inputs[SCOPE_BODY]?.block, new Set());
        const values = this.read([...free], functionId, thread);
        return Object.keys(values).length ? values : undefined;
    }
    /** What these names mean at a block, with their values now. A name that no scope around the block has is left out. */
    read(names, blockId, thread) {
        return Object.fromEntries(names.flatMap((name) => {
            const found = this.find(name, thread, blockId);
            return found ? [[name, found.values.get(name) ?? '']] : [];
        }));
    }
    /** The values that a name means at a block. A copy cannot be changed. */
    find(name, thread, blockId) {
        const { scopes, inFunction } = this.chainOf(thread, blockId);
        const scope = scopes.find(({ names }) => names.has(name));
        if (scope) {
            const entry = this.entriesOf(thread, scope.id).at(-1);
            return entry && { values: entry.values, copy: false };
        }
        const kept = inFunction ? closuresOf(thread.target.runtime)?.scopeVariables(thread) : undefined;
        return kept && Object.hasOwn(kept, name) ? { values: new Map([[name, holdValue(kept[name])]]), copy: true } : undefined;
    }
    /** Going on would work with a value that nobody set. Only this script stops. */
    stop(problem, thread) {
        this.report(problem);
        thread.target.runtime?.sequencer?.retireThread(thread);
        return '';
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
    /** The first values of a scope are outside it. */
    chainOf(thread, id) {
        const blocks = blocksOf(thread);
        const key = blocks._cache?.inputs;
        let known = key && this.chains.get(key);
        if (key && !known)
            this.chains.set(key, known = new Map());
        const found = known?.get(id);
        if (found)
            return found;
        const scopes = [];
        let inFunction = false;
        for (let block = blocks.getBlock(id); block?.parent && !inFunction;) {
            const parent = blocks.getBlock(block.parent);
            if (parent?.inputs[SCOPE_BODY]?.block === block.id) {
                inFunction = parent.opcode.endsWith(ANONYMOUS_FUNCTION);
                if (parent.opcode === this.opcode)
                    scopes.push({ id: parent.id, names: new Set(variablesOf(parent).map(({ name }) => name)) });
            }
            block = parent;
        }
        const chain = { scopes, inFunction };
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
