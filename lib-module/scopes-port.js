/**
 * How the variables of scopes get into the anonymous functions of Named Functions. Such a function runs later, as a
 * script of its own. So its value keeps a copy of the variables that its blocks use, from when the function was made.
 * Each extension offers one half on the VM's runtime. Without the other half, a function has none of the variables.
 */
export const SCOPES_PORT = Symbol.for('@kubohiroya/turbowarp-named-values/scopes/v1');
/** Offered by Named Functions. */
export const CLOSURES_PORT = Symbol.for('@kubohiroya/turbowarp-named-functions/closures/v1');
export function offerScopes(runtime, port) {
    Object.assign(runtime, { [SCOPES_PORT]: Object.freeze(port) });
}
/** Looked up at each use, as the other extension can be loaded later. */
export const closuresOf = (runtime) => runtime?.[CLOSURES_PORT];
