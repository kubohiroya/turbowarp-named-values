/**
 * The state of the stage or of a sprite, as text: its variables and lists, position and looks, and all its clones.
 * It is like an object whose fields are saved: a variable that is marked as transient is left out, and stays as it is
 * when a state is put back. Scope variables are never part of it, so they are the place for the text itself.
 */
import {readMenuValue, type DefinitionStore, type OwnedDefinition} from './definition-store.js';
import {holdValue} from './held-values.js';
import type {StateTexts} from './state-texts.js';

export const STATE_KIND = 'state';
export const PROJECT = '_project_';
export const STAGE = '_stage_';
/** The use of a name for a state that scripts record while the project runs. It has no value in the project. */
export const RECORD_USE = '_record_';

export interface Variable {
  id: string;
  name: string;
  type: string;
  value: unknown;
  isCloud?: boolean;
  _monitorUpToDate?: boolean;
}
interface StateBlock {opcode: string; fields?: Record<string, {value: unknown} | undefined>}
export interface StateTarget {
  id: string;
  isOriginal?: boolean;
  isStage?: boolean;
  sprite: object;
  getName(): string;
  variables: Record<string, Variable | undefined>;
  extensionStorage?: Record<string, unknown>;
  blocks: {_blocks: Record<string, StateBlock | undefined>; resetCache?(): void};
  x: number;
  y: number;
  direction: number;
  size: number;
  visible: boolean;
  draggable: boolean;
  rotationStyle: string;
  currentCostume: number;
  volume: number;
  tempo?: number;
  effects: Record<string, number>;
  getCostumes(): {name: string; assetId?: string}[];
  getLayerOrder(): number | null;
  setCostume(index: number): void;
  setRotationStyle(style: string): void;
  setDirection(direction: number): void;
  setSize(size: number): void;
  setXY(x: number, y: number, force: boolean): void;
  setVisible(visible: boolean): void;
  setDraggable(draggable: boolean): void;
  setEffect(name: string, value: number): void;
  goToFront(): void;
  makeClone(): StateTarget | null;
  updateAllDrawableProperties?(): void;
  dispose?(): void;
}
export interface StateRuntime {
  targets: StateTarget[];
  runtimeOptions?: {maxClones?: number};
  changeCloneCounter?(by: number): void;
  on(event: string, listener: () => void): unknown;
  addTarget(target: StateTarget): void;
  disposeTarget(target: StateTarget): void;
  stopForTarget(target: StateTarget): void;
  startHats(opcode: string, fields: null, target: StateTarget): unknown;
  requestTargetsUpdate?(target: StateTarget): void;
  emitProjectChanged?(): void;
  ext_scratch3_sound?: {_syncEffectsForTarget?(target: StateTarget): void};
}

type Values = Record<string, unknown>;
type Part = 'variables' | 'lists';
/** What a clone has of its own, as the sprite has. Numbers are as `encode` makes them. */
interface SavedBody extends Record<Part, Values> {
  x?: unknown; y?: unknown; direction?: unknown; size?: unknown; volume?: unknown; tempo?: unknown;
  visible?: boolean; draggable?: boolean; rotationStyle?: string; effects?: Values;
  costume?: string;
  /** Of its picture, to find a costume that was renamed. */
  costumeId?: string;
  /** Where it is among all sprites and clones, counted from the back. */
  order?: number;
}
interface SavedTarget extends SavedBody {
  name: string;
  isStage: boolean;
  /** By name, as the values are. */
  ids: Record<Part, Values>;
  clones?: SavedBody[];
}

/** What a target had before a state was put back. */
interface Before {
  values: (readonly [Variable, unknown])[];
  looks: Partial<StateTarget>;
  effects: Record<string, number>;
  clones: readonly StateTarget[];
}
const LOOK_FIELDS = ['x', 'y', 'direction', 'size', 'visible', 'draggable', 'rotationStyle', 'currentCostume', 'volume', 'tempo'] as const;

const KIND = 'project-state';
const VERSION = 1;
const isRecord = (value: unknown): value is Values => typeof value === 'object' && value !== null && !Array.isArray(value);
const parse = (text: unknown): unknown => {
  try {
    return JSON.parse(String(text)) as unknown;
  } catch {
    return undefined;
  }
};

const NUMBERS: Readonly<Record<string, number>> = {NaN: Number.NaN, Infinity, '-Infinity': -Infinity, '-0': -0};
const INVALID = Symbol('invalid');
/** Whether JSON keeps all of a value: not a function, an object of another extension, or one that contains itself. */
function isJson(value: unknown, around: readonly unknown[] = []): boolean {
  if (typeof value !== 'object' || value === null) return value === null || ['string', 'boolean'].includes(typeof value) || Number.isFinite(value);
  const prototype: unknown = Object.getPrototypeOf(value);
  return !around.includes(value) && (Array.isArray(value) || prototype === Object.prototype || prototype === null) &&
    Object.values(value).every((part) => isJson(part, [...around, value]));
}
const canSave = (value: unknown) => value === undefined || typeof value === 'number' || isJson(value);
/** JSON has no such numbers. Objects are marked, to tell them from these. */
function encode(value: unknown): unknown {
  if (typeof value === 'number' && (!Number.isFinite(value) || Object.is(value, -0))) return {$number: Object.is(value, -0) ? '-0' : String(value)};
  return typeof value === 'object' && value !== null ? {$value: value} : value ?? '';
}
function decode(value: unknown): unknown {
  if (['string', 'number', 'boolean'].includes(typeof value)) return value;
  if (isRecord(value) && Object.keys(value).length === 1) {
    if ('$value' in value) return holdValue(value.$value);
    if (Object.hasOwn(NUMBERS, String(value.$number))) return NUMBERS[String(value.$number)];
  }
  return INVALID;
}
/** INVALID when the value is none of that type. */
function decodeAny(value: unknown, type: string): unknown {
  if (type !== 'list') return decode(value);
  if (!Array.isArray(value)) return INVALID;
  const items = value.map(decode);
  return items.includes(INVALID) ? INVALID : items;
}
const partOf = (type: string): Part => type === 'list' ? 'lists' : 'variables';
/** A variable can have any name, also `__proto__`. */
const put = (record: Values, name: string, value: unknown) =>
  Object.defineProperty(record, name, {value, configurable: true, enumerable: true, writable: true});
const get = (record: unknown, key: string): unknown => isRecord(record) && Object.hasOwn(record, key) ? record[key] : undefined;

const isNumber = (value: unknown) => typeof decode(value) === 'number';
/** Two records with the same content are the same text, whatever was made first. */
const inOrder = (value: unknown): unknown => isRecord(value) ?
  Object.keys(value).sort().map((key) => [key, inOrder(value[key])]) : value;
const LOOKS: Readonly<Record<string, (value: unknown) => boolean>> = {
  ...Object.fromEntries(['x', 'y', 'direction', 'size', 'volume', 'tempo'].map((name) => [name, isNumber])),
  ...Object.fromEntries(['rotationStyle', 'costume', 'costumeId'].map((name) => [name, (value: unknown) => typeof value === 'string'])),
  ...Object.fromEntries(['visible', 'draggable'].map((name) => [name, (value: unknown) => typeof value === 'boolean'])),
  order: Number.isInteger,
  effects: (value) => isRecord(value) && Object.values(value).every(isNumber)
};
const isBody = (item: unknown): item is SavedBody => isRecord(item) && isRecord(item.variables) && isRecord(item.lists) &&
  Object.entries(LOOKS).every(([key, fits]) => item[key] === undefined || fits(item[key])) &&
  Object.values(item.variables).every((value) => decode(value) !== INVALID) &&
  Object.values(item.lists).every((value) => decodeAny(value, 'list') !== INVALID);
function isSavedTarget(item: unknown): item is SavedTarget {
  if (!isBody(item)) return false;
  const {name, isStage, ids, clones} = item as Partial<Record<keyof SavedTarget, unknown>>;
  return typeof name === 'string' && typeof isStage === 'boolean' && isRecord(ids) && isRecord(ids.variables) && isRecord(ids.lists) &&
    (clones === undefined || Array.isArray(clones) && clones.every(isBody));
}

/** `newer` when a later version of this extension wrote it. */
export function readState(text: unknown): SavedTarget[] | 'newer' | undefined {
  const state = parse(text);
  if (!isRecord(state) || state.kind !== KIND || typeof state.version !== 'number') return undefined;
  if (state.version > VERSION) return 'newer';
  return Array.isArray(state.targets) && state.targets.every(isSavedTarget) ? state.targets : undefined;
}
const savedTargets = (text: unknown): SavedTarget[] => {
  const saved = readState(text);
  return Array.isArray(saved) ? saved : [];
};
export function countState(text: unknown): {variables: number; sprites: number; clones: number} {
  const saved = savedTargets(text);
  const size = (values: object) => Object.keys(values).length;
  return {
    variables: saved.reduce((sum, {variables, lists}) => sum + size(variables) + size(lists), 0),
    sprites: saved.filter(({isStage}) => !isStage).length,
    clones: saved.reduce((sum, {clones}) => sum + (clones?.length ?? 0), 0)
  };
}

export interface StateOptions {
  store: DefinitionStore;
  storageKey: string;
  /** The opcodes in the project. */
  atFlag: string;
  whenCloneRestored: string;
  /** The opcodes of blocks whose field WHO names a sprite. */
  who: ReadonlySet<string>;
  texts(): StateTexts;
  /** Called when blocks show something that changed: a name in a menu, or only the marks in the palette. */
  onChange(what: 'names' | 'marks'): void;
}

export class States {
  /** Why the last state was not taken or put back, or what of it did not match. */
  public lastProblem = '';
  /** False when nothing was taken or put back. What did not match is a problem, but the rest was done. */
  public lastWorked = true;
  private names = new Map<object, string>();
  /** The clones of these sprites have yet to come back. */
  private readonly pending = new Map<StateTarget, SavedTarget>();
  /** To undo it all when something fails, until the clones are back. */
  private before = new Map<StateTarget, Before>();
  private layersBefore: readonly StateTarget[] = [];
  private problems = {refused: new Set<string>(), absent: new Set<string>(), reset: new Set<string>(), kept: new Set<string>()};
  /** By the id of their names. They end with the run, and are never saved. */
  private readonly records = new Map<string, string>();

  public constructor(private readonly runtime: StateRuntime, private readonly options: StateOptions) {
    // The VM has deleted the clones, and has not started a script yet.
    runtime.on('PROJECT_START', () => {
      this.begin();
      for (const target of this.originals()) {
        for (const block of Object.values(target.blocks._blocks)) {
          if (block?.opcode === options.atFlag && !this.putBack(this.preparedText(block.fields?.STATE?.value))) return;
        }
      }
    });
    // The green flag stops all, too.
    runtime.on('PROJECT_STOP_ALL', () => {
      this.pending.clear();
      this.before.clear();
      this.records.clear();
    });
    runtime.on('RUNTIME_DISPOSED', () => {
      this.pending.clear();
      this.before.clear();
      this.records.clear();
      this.names.clear();
    });
    runtime.on('BEFORE_EXECUTE', () => {
      this.followSprites();
      // The green flag would start "when flag clicked" in clones that are already there. No script has run until now.
      if (this.pending.size) this.finish();
    });
  }

  public originals(): StateTarget[] {
    return this.runtime.targets.filter((target) => target.isOriginal !== false);
  }

  /** What `who` in a menu stands for. */
  private chosen(who: string): StateTarget[] {
    const originals = this.originals();
    return who === PROJECT ? originals : originals.filter((target) => who === STAGE ? target.isStage : !target.isStage && target.getName() === who);
  }

  public variables(target: StateTarget): Variable[] {
    return Object.values(target.variables).filter((variable): variable is Variable =>
      (variable?.type === '' || variable?.type === 'list') && !variable.isCloud);
  }

  /** The names of all marked ones, to show them. */
  public transientNames(): string[] {
    return this.originals().flatMap((target) => this.variables(target).filter(({id}) => this.isTransient(target, id)).map(({name}) => name));
  }

  public isTransient(target: StateTarget, id: string): boolean {
    return this.marks(target).includes(id);
  }

  /** The mark is with the sprite, so it goes along when the sprite is saved in a file. */
  public setTransient(target: StateTarget, ids: readonly string[], on: boolean): void {
    const marks = [...this.marks(target).filter((id) => target.variables[id] && !ids.includes(id)), ...(on ? ids : [])];
    const storage = target.extensionStorage ??= {};
    const saved = storage[this.options.storageKey];
    // Preserve definitions and unrecognized fields in the same versioned record.
    const {transient, version, ...rest} = isRecord(saved) ? saved : {};
    void transient;
    storage[this.options.storageKey] = marks.length || Object.keys(rest).length ?
      {version: version ?? 1, ...rest, ...(marks.length ? {transient: marks} : {})} : undefined;
    this.runtime.emitProjectChanged?.();
    this.options.onChange('marks');
  }

  private marks(target: StateTarget): string[] {
    const saved = target.extensionStorage?.[this.options.storageKey];
    return isRecord(saved) && Array.isArray(saved.transient) ? saved.transient as string[] : [];
  }

  /** From the back. */
  private layers(): StateTarget[] {
    const sprites = this.runtime.targets.filter((target) => !target.isStage);
    const at = new Map(sprites.map((target, index) => [target, target.getLayerOrder() ?? index]));
    return sprites.sort((one, other) => at.get(one)! - at.get(other)!);
  }

  /** Empty when there is no such sprite. */
  public capture(who: string): string {
    const texts = this.options.texts();
    const chosen = this.chosen(who);
    if (!chosen.length) {
      this.lastProblem = texts.noSprite(who);
      this.lastWorked = false;
      return '';
    }
    const layers = this.layers();
    const unsaved = new Set<string>();
    const body = (target: StateTarget, original: StateTarget): SavedBody => {
      const saved: SavedBody = {variables: {}, lists: {}};
      for (const {id, name, type, value} of this.variables(target)) {
        if (this.isTransient(original, id)) continue;
        if (type === 'list' ? (value as unknown[]).every(canSave) : canSave(value)) {
          put(saved[partOf(type)], name, type === 'list' ? (value as unknown[]).map(encode) : encode(value));
        } else unsaved.add(name);
      }
      const costume = target.getCostumes()[target.currentCostume];
      return Object.assign(saved, target.isStage ? {tempo: encode(target.tempo ?? 60)} : {
        x: encode(target.x), y: encode(target.y), direction: encode(target.direction), size: encode(target.size),
        visible: target.visible, draggable: target.draggable, rotationStyle: target.rotationStyle, order: layers.indexOf(target)
      }, costume && {costume: costume.name, costumeId: costume.assetId}, {
        volume: encode(target.volume), effects: Object.fromEntries(Object.entries(target.effects).map(([name, value]) => [name, encode(value)]))
      });
    };
    const targets = chosen.map((target): SavedTarget => {
      const ids: Record<Part, Values> = {variables: {}, lists: {}};
      for (const {id, name, type} of this.variables(target)) put(ids[partOf(type)], name, id);
      return {
        name: target.getName(), isStage: target.isStage === true, ...body(target, target), ids,
        ...(target.isStage ? {} : {clones: this.clonesOf(target).map((clone) => body(clone, target))})
      };
    });
    this.lastWorked = true;
    this.lastProblem = unsaved.size ? texts.unsaved([...unsaved].join(', ')) : '';
    return JSON.stringify({kind: KIND, version: VERSION, targets});
  }

  private clonesOf(original: StateTarget): StateTarget[] {
    return this.runtime.targets.filter((target) => target.sprite === original.sprite && target !== original);
  }

  /** Which target is which saved one: by the ids of its variables, as sprites can be renamed, and then by name. */
  private match(saved: readonly SavedTarget[]): Map<StateTarget, SavedTarget> {
    const found = new Map<StateTarget, SavedTarget>();
    const open = new Set(saved);
    const originals = this.originals();
    const named = (target: StateTarget, item: SavedTarget) => item.name === target.getName();
    const shares = (target: StateTarget, item: SavedTarget) =>
      [item.ids.variables, item.ids.lists].some((ids) => Object.values(ids).some((id) => target.variables[String(id)]));
    const passes: ((target: StateTarget, item: SavedTarget) => boolean)[] =
      [(target, item) => named(target, item) && shares(target, item), shares, named];
    for (const fits of passes) {
      for (const target of originals) {
        if (found.has(target)) continue;
        const item = [...open].find((each) => target.isStage ? each.isStage : !each.isStage && fits(target, each));
        if (!item) continue;
        found.set(target, item);
        open.delete(item);
      }
    }
    return found;
  }

  /** `value` is what a menu of prepared states has. */
  public restorePrepared(value: unknown): void {
    this.begin();
    this.putBack(this.preparedText(value), this.definition(value)?.use === RECORD_USE ? this.options.texts().notRecorded : undefined);
    this.finish();
  }

  /** Reads and checks all before it changes any. Undefined stands for a state that is not defined. */
  public restore(text: string | undefined): void {
    this.begin();
    this.putBack(text);
    this.finish();
  }

  private preparedText(value: unknown): string | undefined {
    const state = this.definition(value);
    return state?.use === RECORD_USE ? this.records.get(state.id) : state && (state.value ?? '');
  }

  private definition(menuValue: unknown): OwnedDefinition | undefined {
    const id = readMenuValue(menuValue)?.id;
    const state = id === undefined ? undefined : this.options.store.find(id);
    return state?.kind === STATE_KIND ? state : undefined;
  }

  /** Keeps the present state under a name. One that cannot be taken leaves the earlier one. */
  public record(who: string, menuValue: unknown): void {
    const name = this.definition(menuValue);
    if (name?.use !== RECORD_USE) {
      this.lastProblem = this.options.texts().noRecordName;
      this.lastWorked = false;
      return;
    }
    const text = this.capture(who);
    if (text !== '') this.records.set(name.id, text);
  }

  public isRecorded(menuValue: unknown): boolean {
    return this.records.has(this.definition(menuValue)?.id ?? '');
  }

  private begin(): void {
    this.pending.clear();
    this.before.clear();
    this.layersBefore = this.layers();
    this.problems = {refused: new Set(), absent: new Set(), reset: new Set(), kept: new Set()};
    this.lastProblem = '';
    this.lastWorked = true;
  }

  /** The stage and sprites themselves. Of two states with the same sprite, the later one counts. False when it failed and all was undone. */
  private putBack(text: string | undefined, without = this.options.texts().noState): boolean {
    const texts = this.options.texts();
    const saved = readState(text);
    const matched = Array.isArray(saved) ? this.match(saved) : new Map<StateTarget, SavedTarget>();
    const next = new Map([...this.pending, ...matched]);
    const others = this.runtime.targets.filter((target) => target.isOriginal === false && ![...next.keys()].some(({sprite}) => sprite === target.sprite)).length;
    const clones = [...next.values()].reduce((sum, item) => sum + (item.clones?.length ?? 0), others);
    const refused = text === undefined ? without : saved === 'newer' ? texts.newer : !saved ? texts.unreadable :
      clones > (this.runtime.runtimeOptions?.maxClones ?? 300) ? texts.tooMany : undefined;
    if (refused !== undefined) this.problems.refused.add(refused);
    else {
      const found = new Set(matched.values());
      for (const item of saved as SavedTarget[]) if (!found.has(item)) this.problems.absent.add(item.name);
      const done = this.attempt(() => {
        for (const [target, item] of matched) {
          this.remember(target);
          this.pending.set(target, item);
          this.apply(target, target, item, item);
        }
      });
      if (!done) return false;
    }
    this.tell();
    return true;
  }

  private remember(target: StateTarget): void {
    if (this.before.has(target)) return;
    this.before.set(target, {
      values: Object.values(target.variables).flatMap((variable) => variable ? [[variable, variable.value] as const] : []),
      looks: Object.fromEntries(LOOK_FIELDS.map((name) => [name, target[name]])), effects: {...target.effects}, clones: this.clonesOf(target)
    });
  }

  /** All or nothing: when something fails, also in another extension that is told of a new clone, everything is as it was. */
  private attempt(change: () => void): boolean {
    try {
      change();
      return true;
    } catch (error) {
      console.error('Named Values could not put back a state.', error);
      this.undo();
      this.problems = {refused: new Set([this.options.texts().failed(error instanceof Error ? error.message : String(error))]), absent: new Set(), reset: new Set(), kept: new Set()};
      this.tell();
      return false;
    }
  }

  private undo(): void {
    // What failed can fail again, and must not keep the rest from coming back.
    const each = (steps: (() => void)[]) => {
      for (const step of steps) {
        try {
          step();
        } catch (error) {
          console.error('Named Values could not undo all of a state.', error);
        }
      }
    };
    for (const [target, {values, looks, effects, clones}] of this.before) {
      const known = new Set([target, ...clones]);
      // One that failed while it was made is only known to its sprite.
      const made = new Set([...this.clonesOf(target), ...(target.sprite as {clones?: StateTarget[]}).clones ?? []].filter((clone) => !known.has(clone)));
      each([...made].map((clone) => () => this.runtime.targets.includes(clone) ? this.runtime.disposeTarget(clone) : clone.dispose?.()));
      for (const [variable, value] of values) {
        variable.value = value;
        if (variable.type === 'list') variable._monitorUpToDate = false;
      }
      // Not with the methods, as one of these may be what failed.
      Object.assign(target, looks);
      Object.assign(target.effects, effects);
      each([() => target.updateAllDrawableProperties?.(), () => this.runtime.ext_scratch3_sound?._syncEffectsForTarget?.(target),
        () => this.runtime.requestTargetsUpdate?.(target)]);
    }
    each(this.layersBefore.filter((target) => this.runtime.targets.includes(target)).map((target) => () => target.goToFront()));
    this.before.clear();
    this.pending.clear();
  }

  /** The clones, and what is in front of what. */
  private finish(): void {
    const orders = new Map<StateTarget, number>();
    const clones: StateTarget[] = [];
    // These stay until all new ones are there, and then go. They do not count for the limit.
    const old = [...this.before.values()].flatMap((before) => before.clones);
    const done = this.attempt(() => {
      this.runtime.changeCloneCounter?.(-old.length);
      try {
        for (const [target, item] of this.pending) {
          if (item.order !== undefined) orders.set(target, item.order);
          for (const body of target.isStage ? [] : item.clones ?? []) {
            const clone = target.makeClone();
            if (!clone) throw new Error(this.options.texts().tooMany);
            this.runtime.addTarget(clone);
            // The VM starts "when I start as a clone", which would set up what is about to come back.
            this.runtime.stopForTarget(clone);
            this.apply(clone, target, body, item);
            if (body.order !== undefined) orders.set(clone, body.order);
            clones.push(clone);
          }
        }
      } finally {
        this.runtime.changeCloneCounter?.(old.length);
      }
      if (orders.size) {
        const layers = this.layers().filter((target) => !orders.has(target) && !old.includes(target));
        for (const [target, order] of [...orders].sort(([, one], [, other]) => one - other)) layers.splice(order, 0, target);
        for (const target of layers) target.goToFront();
      }
    });
    if (!done) return;
    this.pending.clear();
    this.before.clear();
    for (const clone of old) {
      this.runtime.disposeTarget(clone);
      this.runtime.stopForTarget(clone);
    }
    this.tell();
    for (const clone of clones) this.runtime.startHats(this.options.whenCloneRestored, null, clone);
  }

  private tell(): void {
    const texts = this.options.texts();
    const {refused, absent, reset, kept} = this.problems;
    this.lastWorked = !refused.size;
    this.lastProblem = [...refused, ...(absent.size ? [texts.absent([...absent].join(', '))] : []),
      ...(reset.size ? [texts.reset([...reset].join(', '))] : []), ...(kept.size ? [texts.kept([...kept].join(', '))] : [])].join(' ');
  }

  private apply(target: StateTarget, original: StateTarget, body: SavedBody, item: SavedTarget): void {
    for (const variable of this.variables(target)) {
      if (this.isTransient(original, variable.id)) continue;
      const part = partOf(variable.type);
      const old = Object.entries(item.ids[part]).find(([, id]) => id === variable.id)?.[0];
      // By name only when the name did not belong to another variable that is still there.
      const owner = get(item.ids[part], variable.name);
      const saved = old !== undefined ? get(body[part], old) :
        typeof owner === 'string' && target.variables[owner] ? undefined : get(body[part], variable.name);
      // The state tells that it had the variable, but not the value: it could not be saved, or the variable was marked then.
      if (saved === undefined && old !== undefined) {
        this.problems.kept.add(variable.name);
        continue;
      }
      // As a new variable of Scratch. A value that is left from before would make every load different.
      if (saved === undefined) this.problems.reset.add(variable.name);
      variable.value = saved === undefined ? (variable.type === 'list' ? [] : 0) : decodeAny(saved, variable.type);
      if (variable.type === 'list') variable._monitorUpToDate = false;
    }
    const costumes = target.getCostumes();
    const named = costumes.findIndex(({name}) => name === body.costume);
    const costume = named >= 0 ? named : body.costumeId === undefined ? -1 : costumes.findIndex(({assetId}) => assetId === body.costumeId);
    if (costume >= 0) target.setCostume(costume);
    else if (body.costume !== undefined) this.problems.absent.add(body.costume);
    const number = (value: unknown, otherwise: number) => value === undefined ? otherwise : decode(value) as number;
    if (target.isStage) target.tempo = number(body.tempo, target.tempo ?? 60);
    else {
      if (body.rotationStyle !== undefined) target.setRotationStyle(body.rotationStyle);
      target.setDirection(number(body.direction, target.direction));
      target.setSize(number(body.size, target.size));
      // Forced, so that a pen that is down draws no line.
      target.setXY(number(body.x, target.x), number(body.y, target.y), true);
      if (body.visible !== undefined) target.setVisible(body.visible);
      if (body.draggable !== undefined) target.setDraggable(body.draggable);
    }
    for (const [name, value] of Object.entries(body.effects ?? {})) target.setEffect(name, decode(value) as number);
    target.volume = number(body.volume, target.volume);
    this.runtime.ext_scratch3_sound?._syncEffectsForTarget?.(target);
    this.runtime.requestTargetsUpdate?.(target);
  }

  /** The sprite that a state of one sprite is of. */
  public spriteOf(text: unknown): string | undefined {
    return [...this.match(savedTargets(text)).keys()][0]?.getName();
  }

  /** What to tell about a prepared state: the names of what differs from now, and of sprites whose clones would do nothing. */
  public review({use, value}: Pick<OwnedDefinition, 'use' | 'value'>): {different: string[]; still: string[]} {
    const saved = savedTargets(value);
    const [problem, worked] = [this.lastProblem, this.lastWorked];
    const now = savedTargets(this.capture(use === PROJECT || use === STAGE ? use : this.spriteOf(value) ?? ''));
    this.lastProblem = problem;
    this.lastWorked = worked;
    const matched = this.match(saved);
    const content = (item: SavedTarget | undefined) => item && JSON.stringify([item, ...item.clones ?? []].map((body) =>
      inOrder(Object.fromEntries(Object.entries(body).filter(([key]) => !['ids', 'name', 'clones', 'order', 'costumeId'].includes(key))))));
    const different = now.filter((item) => {
      const target = this.originals().find((each) => each.isStage ? item.isStage : !item.isStage && each.getName() === item.name);
      return content(target && matched.get(target)) !== content(item);
    }).map(({name, isStage}) => isStage ? this.options.texts().stage : name);
    const found = new Set(matched.values());
    const still = [...matched].filter(([target, {clones}]) => clones?.length &&
      !Object.values(target.blocks._blocks).some((block) => block?.opcode === this.options.whenCloneRestored)).map(([target]) => target.getName());
    return {different: [...different, ...saved.filter((item) => !found.has(item)).map(({name}) => name)], still};
  }

  public prepared(): OwnedDefinition[] {
    return this.options.store.all().filter(({kind, use}) => kind === STATE_KIND && use !== RECORD_USE);
  }

  /** The names for states that scripts record. */
  public recordNames(): OwnedDefinition[] {
    return this.options.store.all().filter(({kind, use}) => kind === STATE_KIND && use === RECORD_USE);
  }

  /**
   * The VM renames sprites only in the menus of its own blocks, and duplicates them without what extensions store.
   * It has no event for a duplicate, so this is called with every frame.
   */
  private followSprites(): void {
    const originals = this.originals().filter(({isStage}) => !isStage);
    if (originals.length === this.names.size && originals.every((target) => this.names.get(target.sprite) === target.getName())) return;
    const before = this.names;
    this.names = new Map(originals.map((target) => [target.sprite, target.getName()]));
    const renamed = new Map(originals.flatMap((target) => {
      const old = before.get(target.sprite);
      return old === undefined || old === target.getName() ? [] : [[old, target.getName()] as const];
    }));
    // After loading, all sprites are new, and none is a copy.
    if (before.size) for (const target of originals) if (!before.has(target.sprite)) this.copyMarks(target, originals.filter(({sprite}) => before.has(sprite)));
    if (!renamed.size) return;
    let changed = false;
    for (const {blocks} of this.originals()) {
      for (const block of Object.values(blocks._blocks)) {
        const field = block && this.options.who.has(block.opcode) ? block.fields?.WHO : undefined;
        const name = renamed.get(String(field?.value));
        if (name === undefined) continue;
        field!.value = name;
        blocks.resetCache?.();
        changed = true;
      }
    }
    if (changed) this.options.onChange('names');
  }

  /** A copy has other ids, and the name of its sprite with another number. */
  private copyMarks(copy: StateTarget, others: readonly StateTarget[]): void {
    const base = (target: StateTarget) => target.getName().replace(/\d+$/, '');
    const names = (target: StateTarget) => JSON.stringify(this.variables(target).map(({name, type}) => [name, type]).sort());
    const from = this.marks(copy).length ? undefined :
      others.find((target) => this.marks(target).length && base(target) === base(copy) && names(target) === names(copy));
    if (!from) return;
    const marked = this.variables(from).filter(({id}) => this.isTransient(from, id));
    this.setTransient(copy, this.variables(copy).filter(({name, type}) => marked.some((each) => each.name === name && each.type === type)).map(({id}) => id), true);
  }
}
