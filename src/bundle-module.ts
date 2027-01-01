import {moduleMetadata} from '@kubohiroya/turbowarp-runtime-adapter/extension';
import {extensionConfig} from './config.js';
import {NamedValuesExtension} from './extension.js';
import type {ExtensionModuleMetadata, ScratchApi} from './runtime-api.js';

export type {
  ExtensionModuleMetadata,
  ScratchApi,
  ScratchTranslate,
  TurboWarpExtension
} from './runtime-api.js';

/** Readable before any host API is available. */
export const bundleModuleMetadata: ExtensionModuleMetadata = moduleMetadata(extensionConfig);

/** The caller owns initialization order and registration; this function does not register. */
export function createExtension(scratch: ScratchApi): NamedValuesExtension {
  return new NamedValuesExtension(scratch);
}
