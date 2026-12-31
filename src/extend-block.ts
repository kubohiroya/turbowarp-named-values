/** The definition that the editor gave, kept on the extended one. */
const GIVEN = Symbol.for('@kubohiroya/turbowarp-named-values/scope-definition');

/** The editor defines its blocks again after a change of language or colours, so every definition is extended. */
export function extendBlock<Definition extends object>(
  blocks: Record<string, Definition | undefined>, type: string, wrap: (given: Definition) => Definition
): void {
  const extended = (definition: Definition | undefined) => {
    if (!definition) return undefined;
    const given = (definition as {[GIVEN]?: Definition})[GIVEN] ?? definition;
    return Object.assign(wrap(given), {[GIVEN]: given});
  };
  let current = extended(blocks[type]);
  Object.defineProperty(blocks, type, {
    configurable: true, enumerable: true,
    get: () => current,
    set: (definition: Definition | undefined) => {
      current = extended(definition);
    }
  });
}
