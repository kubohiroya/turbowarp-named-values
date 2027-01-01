import {SYMBOLS_PORT} from '@kubohiroya/turbowarp-runtime-adapter/ports';
import type {DefinitionStore, OwnedDefinition} from './definition-store.js';
import {SYMBOL_KIND, symbolText} from './symbols.js';

/** Where another extension finds, on the VM's runtime, the symbols of the project. */
export {SYMBOLS_PORT};

/**
 * Why a value is no symbol for a caller, checked in this order: the caller is gone; the value has no id of a symbol;
 * no symbol has the id; only another sprite can use it; it is made for another use.
 */
export type SymbolProblem = 'NO_TARGET' | 'INVALID_SYMBOL' | 'NOT_FOUND' | 'OUT_OF_SCOPE' | 'WRONG_USE';
export type SymbolResult =
  | {readonly ok: true; readonly value: OwnedDefinition}
  | {readonly ok: false; readonly code: SymbolProblem};

export interface SymbolsPort {
  /**
   * Declares a menu that holds a symbol, for one use such as `event` or for any. The menu then opens by sprite, and
   * its blocks follow a rename and count as uses. `opcode` is the one saved in the project.
   */
  registerMenu(menu: {opcode: string; field: string; use?: string}): void;
  /** The items for such a menu. */
  menuItems(targetId: string, use?: string): {text: string; value: string}[];
  /**
   * The symbol that a value of a menu or of the `symbol` block stands for, in a script of the sprite, clone or stage
   * `callerTargetId`. With a use, only for that one.
   */
  resolveFor(value: unknown, request: {callerTargetId: string; use?: string}): SymbolResult;
  /** The value of a symbol in scripts. */
  valueOf(id: string): string;
  onChange(listener: () => void): () => void;
}

export function offerSymbols(runtime: object, store: DefinitionStore, parts: {
  menuItems: SymbolsPort['menuItems'];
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

