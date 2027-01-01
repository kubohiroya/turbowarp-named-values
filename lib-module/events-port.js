import { FUNCTION_CALLS_PORT } from '@kubohiroya/turbowarp-runtime-adapter/ports';
/** Offered here, for the name `@event` of Structured Data. */
export const EVENTS_PORT = Symbol.for('@kubohiroya/turbowarp-named-values/events/v1');
export const DATA_PORT = Symbol.for('@kubohiroya/turbowarp-structured-data/data/v1');
export { FUNCTION_CALLS_PORT };
export function offerEvents(runtime, port) {
    Object.assign(runtime, { [EVENTS_PORT]: Object.freeze(port) });
}
export const dataOf = (runtime) => runtime[DATA_PORT];
export const functionsOf = (runtime) => runtime[FUNCTION_CALLS_PORT];
