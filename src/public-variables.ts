import {extensionConfig} from './config.js';

type Variable = {type?: string; name?: string; value?: unknown; isCloud?: boolean};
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

export const PUBLIC_VARIABLES = Symbol.for('@kubohiroya/turbowarp-named-values/public-variables/v1');
export interface PublicVariablesPort {
  list(callerId: string, ownerId: string): readonly {variableId: string; name: string}[];
  read(callerId: string, instanceId: string, variableId: string):
    {ok: true; value: unknown} | {ok: false; code: 'NO_TARGET' | 'PRIVATE' | 'INVALID_VALUE'};
  onChange(listener: () => void): () => void;
}

const record = (item: unknown): item is Record<string, unknown> =>
  typeof item === 'object' && item !== null && !Array.isArray(item);
const declaration = (item: unknown): item is {variableId: string; access: 'read'} =>
  record(item) && item.access === 'read' && typeof item.variableId === 'string' && item.variableId !== '';
const original = (target: Target) => target.isOriginal === true && !target.isStage && !!target.sprite;
const local = (target: Target, id: string) => {
  const variable = target.variables && Object.hasOwn(target.variables, id) ? target.variables[id] : undefined;
  return variable?.type === '' && !variable.isCloud && typeof variable.name === 'string' ? variable : undefined;
};
const key = extensionConfig.id;
function entries(owner: Target): unknown[] {
  const data = owner.extensionStorage?.[key];
  return record(data) && data.version === 1 && Array.isArray(data.publicVariables) ? data.publicVariables : [];
}

// Only the editor changes the declaration. No value setter is exposed to scripts.
export function setVariablePublic(runtime: Runtime, ownerId: string, variableId: string, visible: boolean): boolean {
  const owner = runtime.targets.find(t => t.id === ownerId && original(t));
  if (!owner || !variableId || typeof visible !== 'boolean' || (visible && !local(owner, variableId))) return false;
  const saved = owner.extensionStorage?.[key];
  if (saved !== undefined && (!record(saved) || saved.version !== 1 ||
    (saved.publicVariables !== undefined && !Array.isArray(saved.publicVariables)))) return false;
  const previous = entries(owner);
  const next = previous.filter(item => !declaration(item) || item.variableId !== variableId);
  if ((previous.length !== next.length) === visible) return true;
  if (visible) next.push({variableId, access: 'read'});
  const data = {...(record(saved) ? saved : {version: 1}), publicVariables: next};
  (owner.extensionStorage ??= {})[key] = data;
  runtime.emitProjectChanged?.();
  return true;
}

export function offerPublicVariables(runtime: Runtime): PublicVariablesPort {
  const existing = Reflect.get(runtime, PUBLIC_VARIABLES);
  if (existing) return existing;
  const listeners = new Set<() => void>();
  const notify = () => { for (const listener of listeners) listener(); };
  for (const event of ['PROJECT_CHANGED', 'PROJECT_LOADED', 'targetWasRemoved']) runtime.on(event, notify);
  const target = (id: string) => runtime.targets.find(t => t.id === id);
  const port: PublicVariablesPort = {
    list(callerId, ownerId) {
      const owner = target(ownerId);
      if (!target(callerId) || !owner || !original(owner)) return [];
      const ids = new Set(entries(owner).filter(declaration).map(item => item.variableId));
      return [...ids].flatMap(variableId => {
        const variable = local(owner, variableId);
        return variable ? [{variableId, name: variable.name!}] : [];
      });
    },
    read(callerId, instanceId, variableId) {
      const instance = target(instanceId);
      if (!target(callerId) || !instance || instance.isStage || !instance.sprite) return {ok: false, code: 'NO_TARGET'};
      const owner = runtime.targets.find(t => original(t) && t.sprite === instance.sprite);
      const variable = local(instance, variableId);
      if (!owner || !variable || !local(owner, variableId) ||
          !entries(owner).some(item => declaration(item) && item.variableId === variableId)) {
        return {ok: false, code: 'PRIVATE'};
      }
      try {
        return {ok: true, value: structuredClone(variable.value)};
      } catch {
        return {ok: false, code: 'INVALID_VALUE'};
      }
    },
    onChange(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    }
  };
  Object.assign(runtime, {[PUBLIC_VARIABLES]: Object.freeze(port)});
  return port;
}
