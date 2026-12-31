/** The definition that the editor gave, kept on the extended one. */
const GIVEN = Symbol.for('@kubohiroya/turbowarp-named-values/scope-definition');
/** The editor defines its blocks again after a change of language or colours, so every definition is extended. */
export function extendBlock(blocks, type, wrap) {
    const extended = (definition) => {
        if (!definition)
            return undefined;
        const given = definition[GIVEN] ?? definition;
        return Object.assign(wrap(given), { [GIVEN]: given });
    };
    let current = extended(blocks[type]);
    Object.defineProperty(blocks, type, {
        configurable: true, enumerable: true,
        get: () => current,
        set: (definition) => {
            current = extended(definition);
        }
    });
}
