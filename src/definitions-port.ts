import {SYMBOLS_PORT} from '@kubohiroya/turbowarp-runtime-adapter/ports';
import type {DefinitionStore, Lookup, LookupProblem, OwnedDefinition} from './definition-store.js';
import {SYMBOL_KIND, symbolText} from './symbols.js';

/** Where another extension finds, on the VM's runtime, the symbols of the project. */
export {SYMBOLS_PORT};

/** `INVALID_SYMBOL` is for a value that stands for no symbol at all, such as text or an empty menu. */
export type SymbolProblem = LookupProblem | 'INVALID_SYMBOL';

export interface SymbolsPort {
  /**
   * Declares a menu that holds a symbol, for one use such as `event` or for any. The menu then opens by sprite, and
   * its blocks follow a rename and count as uses. `opcode` is the one saved in the project.
   */
  registerMenu(menu: {opcode: string; field: string; use?: string}): void;
  /** The items for such a menu. */
  menuItems(targetId: string, use?: string): {text: string; value: string}[];
  /** The symbol that a value of a menu or of the `symbol` block stands for, wherever it may be used. */
  resolve(value: unknown): OwnedDefinition | undefined;
  /**
   * The same for a script of one sprite, clone or the stage, and for one use or for any. `callerTargetId` is the one that
   * runs the script, not the edited one. Since 0.11.0: where this function is missing, the version is older.
   */
  resolveFor(value: unknown, caller: {callerTargetId: string; use?: string | undefined}): Lookup<SymbolProblem>;
  /** The value of a symbol in scripts. */
  valueOf(id: string): string;
  onChange(listener: () => void): () => void;
}

export function offerSymbols(runtime: object, store: DefinitionStore, parts: {
  menuItems: SymbolsPort['menuItems'];
  resolve: SymbolsPort['resolve'];
  resolveFor: SymbolsPort['resolveFor'];
}): void {
  const port: SymbolsPort = Object.freeze({
    ...parts,
    registerMenu: ({opcode, field, use}: {opcode: string; field: string; use?: string}) =>
      store.registerField({opcode, field, kind: SYMBOL_KIND, use}),
    valueOf: symbolText,
    onChange: (listener: () => void) => store.onChange(listener)
  });
  Object.assign(runtime, {[SYMBOLS_PORT]: port});
}

