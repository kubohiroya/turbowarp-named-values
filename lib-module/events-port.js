/** Offered here, for the name `@event` of Structured Data. */
export const EVENTS_PORT = Symbol.for('@kubohiroya/turbowarp-named-values/events/v1');
export const DATA_PORT = Symbol.for('@kubohiroya/turbowarp-structured-data/data/v1');
export const FUNCTION_CALLS_PORT = Symbol.for('@kubohiroya/turbowarp-named-functions/function-calls/v1');
export function offerEvents(runtime, port) {
    Object.assign(runtime, { [EVENTS_PORT]: Object.freeze(port) });
}
export const dataOf = (runtime) => runtime[DATA_PORT];
/** Undefined also for Named Functions before 0.30.0, which has no `callResult`. */
export function functionsOf(runtime) {
    const port = runtime[FUNCTION_CALLS_PORT];
    return port?.callResult ? port : undefined;
}
