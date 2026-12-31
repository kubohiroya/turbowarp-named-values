export const SCOPE_BODY = 'SUBSTACK';
/** The end of the opcode of Named Functions' anonymous function, in a bundle as well. */
export const ANONYMOUS_FUNCTION = '_anonymousFunction';
export const isObject = (value) => typeof value === 'object' && value !== null;
/** The variables that the mutation of a block saves, as two JSON lists. A broken one has none. */
export function readVariables(ids, names) {
    const texts = readTexts(names);
    return readTexts(ids).flatMap((id, index) => {
        const name = texts[index];
        return name === undefined ? [] : [{ id, name }];
    });
}
export const writeVariables = (variables) => ({ ids: JSON.stringify(variables.map(({ id }) => id)), names: JSON.stringify(variables.map(({ name }) => name)) });
function readTexts(text) {
    if (typeof text !== 'string')
        return [];
    try {
        const list = JSON.parse(text);
        return Array.isArray(list) && list.every((item) => typeof item === 'string') ? list : [];
    }
    catch {
        return [];
    }
}
