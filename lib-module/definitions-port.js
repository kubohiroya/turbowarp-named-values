import { SYMBOLS_PORT } from '@kubohiroya/turbowarp-runtime-adapter/ports';
import { SYMBOL_KIND, symbolText } from './symbols.js';
/** Where another extension finds, on the VM's runtime, the symbols of the project. */
export { SYMBOLS_PORT };
export function offerSymbols(runtime, store, parts) {
    const port = Object.freeze({
        ...parts,
        registerMenu: ({ opcode, field, use }) => store.registerField({ opcode, field, kind: SYMBOL_KIND, use }),
        valueOf: symbolText,
        onChange: (listener) => store.onChange(listener)
    });
    Object.assign(runtime, { [SYMBOLS_PORT]: port });
}
