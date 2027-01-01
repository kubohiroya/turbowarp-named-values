import type { ExtensionHost } from '@kubohiroya/turbowarp-runtime-adapter/extension';
export type { ExtensionModuleMetadata, ScratchTranslate, TurboWarpExtension } from '@kubohiroya/turbowarp-runtime-adapter/extension';
export interface ScratchApi extends ExtensionHost {
    vm?: {
        runtime?: unknown;
        editingTarget?: {
            id: string;
        } | null;
        refreshWorkspace?(): void;
    };
    /** Only in an editor. */
    gui?: {
        getBlockly?(): Promise<unknown>;
    };
}
