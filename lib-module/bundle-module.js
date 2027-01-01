import { moduleMetadata } from '@kubohiroya/turbowarp-runtime-adapter/extension';
import { extensionConfig } from './config.js';
import { NamedValuesExtension } from './extension.js';
/** Readable before any host API is available. */
export const bundleModuleMetadata = moduleMetadata(extensionConfig);
/** The caller owns initialization order and registration; this function does not register. */
export function createExtension(scratch) {
    return new NamedValuesExtension(scratch);
}
