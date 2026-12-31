/** What the editor and the running project share about a `scope` block. */
export interface ScopeVariable {
  /** The input that holds the first value. It stays the same when the variable is renamed. */
  id: string;
  name: string;
}
export const SCOPE_BODY = 'SUBSTACK';
/** The end of the opcode of Named Functions' anonymous function, in a bundle as well. */
export const ANONYMOUS_FUNCTION = '_anonymousFunction';

export const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** The variables that the mutation of a block saves, as two JSON lists. A broken one has none. */
export function readVariables(ids: unknown, names: unknown): ScopeVariable[] {
  const texts = readTexts(names);
  return readTexts(ids).flatMap((id, index) => {
    const name = texts[index];
    return name === undefined ? [] : [{id, name}];
  });
}

export const writeVariables = (variables: readonly ScopeVariable[]): {ids: string; names: string} =>
  ({ids: JSON.stringify(variables.map(({id}) => id)), names: JSON.stringify(variables.map(({name}) => name))});

function readTexts(text: unknown): string[] {
  if (typeof text !== 'string') return [];
  try {
    const list = JSON.parse(text) as unknown;
    return Array.isArray(list) && list.every((item) => typeof item === 'string') ? list : [];
  } catch {
    return [];
  }
}
