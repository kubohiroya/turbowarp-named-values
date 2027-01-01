/**
 * How the variables of scopes get into the anonymous functions of Named Functions. Such a function runs later, as a
 * script of its own. So its value keeps a copy of the variables that its blocks use, from when the function was made.
 * Each extension offers one half on the VM's runtime. Without the other half, a function has none of the variables.
 */
export const SCOPES_PORT = Symbol.for('@kubohiroya/turbowarp-named-values/scopes/v1');
/** Offered by Named Functions. */
export const CLOSURES_PORT = Symbol.for('@kubohiroya/turbowarp-named-functions/closures/v1');

export interface ScopesPort {
  /**
   * The variables of the scopes around an anonymous function that the blocks inside it use, at any depth. `thread`
   * runs the block of the function. Undefined when there are none. The values can be plain arrays and objects.
   */
  capture(functionBlockId: string, thread: object): Record<string, unknown> | undefined;
  /**
   * The values that these names have at a block which `thread` runs, for an extension whose block takes what it needs
   * from the scopes around it. A name that no scope has is left out. Later changes of a variable do not arrive.
   */
  read(names: readonly string[], blockId: string, thread: object): Record<string, unknown>;
}
export interface ClosuresPort {
  /** What `capture` gave for the function that this thread runs. */
  scopeVariables(thread: object): Record<string, unknown> | undefined;
}

export function offerScopes(runtime: object, port: ScopesPort): void {
  Object.assign(runtime, {[SCOPES_PORT]: Object.freeze(port)});
}

/** Looked up at each use, as the other extension can be loaded later. */
export const closuresOf = (runtime: object | undefined): ClosuresPort | undefined =>
  (runtime as Record<symbol, ClosuresPort | undefined> | undefined)?.[CLOSURES_PORT];
