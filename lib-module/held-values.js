/** Only what JSON has: an extension may keep objects of its own in a list, and rely on changing them. */
function isPlain(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    if (Array.isArray(value))
        return true;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}
function asJsonText() {
    return JSON.stringify(this);
}
/** The same value, as a list may hold it. It is frozen, because clones and other lists share it. */
export function holdValue(value) {
    // TurboWarp Plus Editor makes such values, too, so they are known by what they do.
    if (!isPlain(value) || Symbol.toPrimitive in value)
        return value;
    const copy = Array.isArray(value)
        ? value.map(holdValue)
        : Object.fromEntries(Object.entries(value).map(([key, part]) => [key, holdValue(part)]));
    // Not `toString`, which can be the name of a key.
    Object.defineProperty(copy, Symbol.toPrimitive, { value: asJsonText });
    return Object.freeze(copy);
}
/** Whether JSON.parse would silently round a number, such as a 20-digit id. */
const losesDigits = (text) => (text.replace(/"(?:[^"\\]|\\.)*"/g, '""').match(/-?\d[\d.eE+-]*/g) ?? [])
    .some((token) => /^-?\d+$/.test(token) && !Number.isSafeInteger(Number(token)));
/** The value that JSON text stands for. Undefined when it cannot be read as it is written. */
export function readValue(text) {
    try {
        const value = JSON.parse(text);
        return losesDigits(text) ? undefined : holdValue(value);
    }
    catch {
        return undefined;
    }
}
/**
 * Keeps the values of a project held. The project is looked through before the scripts of a frame run, and only after
 * it changed. Right after loading, everything is held. Later that is only so for the lists that the project says hold
 * values, since anything else may belong to another extension. Such a list may also get other items without the project
 * changing, for example from the same project in another tab. That gives it another array, which is looked at each frame.
 */
export function keepHeld(runtime, project) {
    let loaded = true;
    let changed = true;
    let watched = [];
    runtime.on('PROJECT_LOADED', () => {
        loaded = true;
    });
    runtime.on('PROJECT_CHANGED', () => {
        changed = true;
    });
    runtime.on('BEFORE_EXECUTE', () => {
        if (!loaded && !changed) {
            for (const list of watched) {
                const { value } = list.variable;
                if (value === list.items || !Array.isArray(value))
                    continue;
                list.items = value;
                holdItems(value);
            }
            return;
        }
        const all = loaded;
        loaded = changed = false;
        watched = [];
        if (!project.usesValues())
            return;
        for (const { id, variables = {} } of runtime.targets) {
            for (const [variableId, variable] of Object.entries(variables)) {
                if (!variable)
                    continue;
                const items = variable.value;
                if (variable.type === 'list' && Array.isArray(items)) {
                    const holds = project.holdsValues(id, variableId);
                    if (holds)
                        watched.push({ variable, items });
                    if (all || holds)
                        holdItems(items);
                }
                else if (all && variable.type === '') {
                    variable.value = holdSafely(items);
                }
            }
        }
    });
}
function holdItems(items) {
    items.forEach((item, index) => {
        const held = holdSafely(item);
        if (held !== item)
            items[index] = held;
    });
}
/** A value that contains itself is not from a file, and stays as it is. */
function holdSafely(value) {
    try {
        return holdValue(value);
    }
    catch {
        return value;
    }
}
