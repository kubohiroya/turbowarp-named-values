/** The editor defines its blocks again after a change of language or colours, so every definition is extended. */
export declare function extendBlock<Definition extends object>(blocks: Record<string, Definition | undefined>, type: string, wrap: (given: Definition) => Definition): void;
