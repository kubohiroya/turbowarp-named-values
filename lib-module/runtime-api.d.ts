/** Structural host contract; owners may extend it for optional TurboWarp capabilities. */
export interface TurboWarpExtension {
    getInfo(): Record<string, unknown>;
}
export interface ScratchTranslate {
    /** The language the editor shows, when the host tells it. */
    readonly language?: string;
    (text: string): string;
    (message: {
        default: string;
        description?: string;
    }, placeholders?: Record<string, string | number>): string;
}
export interface ScratchApi {
    extensions: {
        unsandboxed: boolean;
        register(extension: TurboWarpExtension): void;
        /** Only in a bundle made by sb3-toolchain: the opcode a block of this extension has in the project. */
        projectOpcode?(opcode: string): string;
    };
    vm?: {
        runtime?: unknown;
        editingTarget?: {
            id: string;
        } | null;
        refreshWorkspace?(): void;
        on?(event: string, listener: () => void): unknown;
    };
    /** Only in an editor. */
    gui?: {
        getBlockly?(): Promise<unknown>;
    };
    BlockType: Record<'COMMAND' | 'REPORTER' | 'BOOLEAN' | 'HAT', string> & {
        readonly BUTTON?: string;
        readonly LABEL?: string;
        readonly LOOP?: string;
        readonly XML?: string;
    };
    ArgumentType: Record<'STRING' | 'NUMBER' | 'BOOLEAN', string>;
    Cast: {
        toString(value: unknown): string;
        toNumber(value: unknown): number;
        toBoolean(value: unknown): boolean;
    };
    translate: ScratchTranslate;
}
export interface ExtensionModuleMetadata {
    readonly formatVersion: 1;
    readonly id: string;
    readonly unsandboxed: 'required' | 'optional' | 'not-needed';
}
