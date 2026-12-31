type Variable = {
    type?: string;
    name?: string;
    value?: unknown;
    isCloud?: boolean;
};
interface Target {
    id: string;
    isStage?: boolean;
    isOriginal?: boolean;
    sprite?: object;
    variables?: Record<string, Variable | undefined>;
    extensionStorage?: Record<string, unknown>;
}
interface Runtime {
    targets: readonly Target[];
    on(event: string, listener: () => void): unknown;
    emitProjectChanged?(): void;
}
export declare const PUBLIC_VARIABLES: unique symbol;
export interface PublicVariablesPort {
    list(callerId: string, ownerId: string): readonly {
        variableId: string;
        name: string;
    }[];
    read(callerId: string, instanceId: string, variableId: string): {
        ok: true;
        value: unknown;
    } | {
        ok: false;
        code: 'NO_TARGET' | 'PRIVATE' | 'INVALID_VALUE';
    };
    onChange(listener: () => void): () => void;
}
export declare function setVariablePublic(runtime: Runtime, ownerId: string, variableId: string, visible: boolean): boolean;
export declare function offerPublicVariables(runtime: Runtime): PublicVariablesPort;
export {};
