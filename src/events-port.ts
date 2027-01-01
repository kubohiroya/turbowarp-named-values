/**
 * What events need from two other extensions. Each offers its half on the VM's runtime, and is looked up at each use, as
 * it can be loaded later. Without them, events work but have no data, and functions cannot receive them.
 */
import type {EventObject} from './event-queue.js';

/** Offered here, for the name `@event` of Structured Data. */
export const EVENTS_PORT = Symbol.for('@kubohiroya/turbowarp-named-values/events/v1');
export const DATA_PORT = Symbol.for('@kubohiroya/turbowarp-structured-data/data/v1');
export const FUNCTION_CALLS_PORT = Symbol.for('@kubohiroya/turbowarp-named-functions/function-calls/v1');

export interface EventsPort {
  /** The event that this thread handles. All receivers share the object, so it must not be changed. */
  eventOf(thread: object): EventObject | undefined;
}
export interface DataPort {
  /** The value itself, not a copy. Undefined without one. */
  read(target: object, name: string): unknown;
  write(target: object, name: string, value: unknown): void;
}
export interface FunctionCallsPort {
  resolve(callee: string, targetId: string): {parameters: {properties?: object}} | undefined;
  callResult(callee: string, args: unknown, targetId: string, options?: {onThread?(thread: object): void}):
    Promise<{ok: true; value: unknown} | {ok: false; code: string; message: string}>;
}

export function offerEvents(runtime: object, port: EventsPort): void {
  Object.assign(runtime, {[EVENTS_PORT]: Object.freeze(port)});
}
export const dataOf = (runtime: object): DataPort | undefined =>
  (runtime as Record<symbol, DataPort | undefined>)[DATA_PORT];
/** Undefined also for Named Functions before 0.30.0, which has no `callResult`. */
export function functionsOf(runtime: object): FunctionCallsPort | undefined {
  const port = (runtime as Record<symbol, Partial<FunctionCallsPort> | undefined>)[FUNCTION_CALLS_PORT];
  return port?.callResult ? port as FunctionCallsPort : undefined;
}
