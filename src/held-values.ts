/**
 * Objects and arrays that a list or a variable holds as they are, instead of as JSON text.
 *
 * The blocks of Scratch turn a value into text to join, compare and look for it. For an object that is
 * `[object Object]`, so that all objects are equal. A value held here is its JSON instead. That is not saved with the
 * project, so it is added again after loading.
 */
type Json = null | boolean | number | string | Json[] | {[key: string]: Json};

/** Only what JSON has: an extension may keep objects of its own in a list, and rely on changing them. */
function isPlain(value: unknown): value is unknown[] | Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  if (Array.isArray(value)) return true;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function asJsonText(this: unknown): string {
  return JSON.stringify(this);
}

/** The same value, as a list may hold it. It is frozen, because clones and other lists share it. */
export function holdValue(value: unknown): unknown {
  // TurboWarp Plus Editor makes such values, too, so they are known by what they do.
  if (!isPlain(value) || Symbol.toPrimitive in value) return value;
  const copy = Array.isArray(value)
    ? value.map(holdValue)
    : Object.fromEntries(Object.entries(value).map(([key, part]) => [key, holdValue(part)]));
  // Not `toString`, which can be the name of a key.
  Object.defineProperty(copy, Symbol.toPrimitive, {value: asJsonText});
  return Object.freeze(copy);
}

/** Whether JSON.parse would silently round a number, such as a 20-digit id. */
const losesDigits = (text: string) =>
  (text.replace(/"(?:[^"\\]|\\.)*"/g, '""').match(/-?\d[\d.eE+-]*/g) ?? [])
    .some((token) => /^-?\d+$/.test(token) && !Number.isSafeInteger(Number(token)));

/** The value that JSON text stands for. Undefined when it cannot be read as it is written. */
export function readValue(text: string): Json | undefined {
  try {
    const value = JSON.parse(text) as Json;
    return losesDigits(text) ? undefined : holdValue(value) as Json;
  } catch {
    return undefined;
  }
}

interface Variable {
  type?: string;
  value?: unknown;
}
export interface HoldingRuntime {
  targets: readonly {id: string; variables?: Record<string, Variable | undefined>}[];
  on(event: string, listener: () => void): unknown;
}

/**
 * Keeps the values of a project held. The project is looked through before the scripts of a frame run, and only after
 * it changed. Right after loading, everything is held. Later that is only so for the lists that the project says hold
 * values, since anything else may belong to another extension. Such a list may also get other items without the project
 * changing, for example from the same project in another tab. That gives it another array, which is looked at each frame.
 */
export function keepHeld(runtime: HoldingRuntime, project: {
  usesValues(): boolean;
  holdsValues(targetId: string, listId: string): boolean;
}): void {
  let loaded = true;
  let changed = true;
  let watched: {variable: Variable; items: unknown[]}[] = [];
  runtime.on('PROJECT_LOADED', () => {
    loaded = true;
  });
  runtime.on('PROJECT_CHANGED', () => {
    changed = true;
  });
  runtime.on('BEFORE_EXECUTE', () => {
    if (!loaded && !changed) {
      for (const list of watched) {
        const {value} = list.variable;
        if (value === list.items || !Array.isArray(value)) continue;
        list.items = value;
        holdItems(value);
      }
      return;
    }
    const all = loaded;
    loaded = changed = false;
    watched = [];
    if (!project.usesValues()) return;
    for (const {id, variables = {}} of runtime.targets) {
      for (const [variableId, variable] of Object.entries(variables)) {
        if (!variable) continue;
        const items: unknown = variable.value;
        if (variable.type === 'list' && Array.isArray(items)) {
          const holds = project.holdsValues(id, variableId);
          if (holds) watched.push({variable, items});
          if (all || holds) holdItems(items);
        } else if (all && variable.type === '') {
          variable.value = holdSafely(items);
        }
      }
    }
  });
}

function holdItems(items: unknown[]): void {
  items.forEach((item, index) => {
    const held = holdSafely(item);
    if (held !== item) items[index] = held;
  });
}

/** A value that contains itself is not from a file, and stays as it is. */
function holdSafely(value: unknown): unknown {
  try {
    return holdValue(value);
  } catch {
    return value;
  }
}
