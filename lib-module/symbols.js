/** A symbol is a definition with nothing but its identity: two are equal only when they are the same one. */
export const SYMBOL_KIND = 'symbol';
export const GENERAL_USE = 'general';
export const EVENT_USE = 'event';
/** The value of a symbol in scripts. It has no name in it: a kept value must stay equal after a rename. */
export const symbolText = (id) => JSON.stringify({ $symbol: id });
/** The id in a symbol's value; undefined for any other value. */
export function readSymbol(value) {
    let found = value;
    if (typeof value === 'string') {
        if (!value.trimStart().startsWith('{'))
            return undefined;
        try {
            found = JSON.parse(value);
        }
        catch {
            return undefined;
        }
    }
    const id = typeof found === 'object' && found !== null ? found.$symbol : undefined;
    return typeof id === 'string' ? id : undefined;
}
