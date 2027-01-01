/**
 * Definitions that are made in the editor, not by blocks: each has an id of its own, a name to show, the sprite or
 * stage that it belongs to, and whether other sprites are offered it. They are data of the project, so they are there
 * before any script runs. A block refers to one by its id; the name goes along only to tell what a lost one was.
 *
 * What a definition stands for depends on its kind. This part knows nothing about that.
 */
export type DefinitionScope = 'global' | 'sprite';

export interface Definition {
  readonly id: string;
  readonly kind: string;
  readonly name: string;
  readonly scope: DefinitionScope;
  /** What it is for, when a kind has several uses. */
  readonly use: string;
  /** Only for a kind that has one. */
  readonly value?: string;
}

export interface OwnedDefinition extends Definition {
  readonly ownerId: string;
  /** Undefined for the stage. */
  readonly ownerName: string | undefined;
}

interface StoreBlock {
  opcode: string;
  fields?: Record<string, {value: unknown} | undefined>;
}
export interface StoreTarget {
  id: string;
  isOriginal?: boolean;
  isStage?: boolean;
  getName?(): string;
  extensionStorage?: Record<string, unknown>;
  blocks: {_blocks: Record<string, StoreBlock | undefined>; resetCache?(): void};
  /** Shared with the clones. The VM has the original first. */
  sprite?: object;
}
export interface StoreRuntime {
  targets: readonly StoreTarget[];
  on(event: string, listener: () => void): unknown;
  emitProjectChanged?(): void;
}

/** A menu of a block that holds a definition. `opcode` is the one in the project, with the extension id. */
export interface DefinitionField {
  readonly opcode: string;
  readonly field: string;
  readonly kind: string;
  /** Undefined when it holds definitions of any use. */
  readonly use: string | undefined;
}

/** The blocks that refer to one id. */
export interface DefinitionUse {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  /** What the blocks need it for; undefined when none tells. */
  readonly use: string | undefined;
  readonly places: readonly {readonly targetId: string; readonly blockId: string; readonly field: string}[];
}

/** Why a script cannot use what a value stands for. */
export type LookupProblem = 'NO_TARGET' | 'NOT_FOUND' | 'OUT_OF_SCOPE' | 'WRONG_USE';
export type Lookup<Problem extends string = LookupProblem> =
  {readonly ok: true; readonly value: OwnedDefinition} | {readonly ok: false; readonly code: Problem};

export type NameProblem = 'empty' | 'taken';
export interface NewDefinition {
  kind: string;
  name: string;
  scope: DefinitionScope;
  use: string;
  value?: string;
}

interface Repair {defined: boolean; pointed: boolean}

const FORMAT_VERSION = 1;
const isVisible = ({scope, ownerId}: OwnedDefinition, originalId: string | undefined): boolean =>
  scope === 'global' || ownerId === originalId;
const isFor = (item: Definition, use: string | undefined): boolean => use === undefined || item.use === use;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isDefinition = (value: unknown): value is Definition =>
  isRecord(value) && ['id', 'kind', 'name', 'use'].every((key) => typeof value[key] === 'string') &&
  value.id !== '' && (value.value === undefined || typeof value.value === 'string') && (value.scope === 'global' || value.scope === 'sprite');

/** The sprite or stage whose blocks a target runs. Undefined for a clone that the VM no longer has one for. */
function originalOf(target: StoreTarget): StoreTarget | undefined {
  if (target.isOriginal !== false) return target;
  const first = (target.sprite as {clones?: readonly StoreTarget[]} | undefined)?.clones?.[0];
  return first?.isOriginal === false ? undefined : first;
}

/** What a menu saves: the id, and the name for when the definition is not there. */
export const menuValue = ({id, name}: Pick<Definition, 'id' | 'name'>): string => `${id}:${name}`;

export function readMenuValue(value: unknown): {id: string; name: string} | undefined {
  const text = typeof value === 'string' ? value : '';
  const end = text.indexOf(':');
  return end > 0 ? {id: text.slice(0, end), name: text.slice(end + 1)} : undefined;
}

/** Not `randomUUID`, which a page without HTTPS does not have. */
function randomId(): string {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export class DefinitionStore {
  private readonly fields: DefinitionField[] = [];
  private readonly listeners = new Set<() => void>();
  private index: Map<string, OwnedDefinition> | undefined;
  private uses: Map<string, DefinitionUse> | undefined;
  /** The sprites that were there at the last check. Undefined while a project is being loaded. */
  private known: ReadonlySet<StoreTarget> | undefined;
  /** The targets by id, and the list of the VM that they were read from. */
  private readonly byId = new Map<string, StoreTarget>();
  private listed: readonly StoreTarget[] | undefined;
  private listedCount = 0;

  public constructor(
    private readonly runtime: StoreRuntime,
    /** Where a target keeps them. The VM saves only what is under the id of an extension that the project uses. */
    private readonly storageKey: string,
    /** The use of a definition that is made again when no block tells it. */
    private readonly defaultUse: string,
    /** Kinds with a value. One that is missing cannot be made again without asking for its value. */
    private readonly valueKinds: ReadonlySet<string> = new Set(),
    private readonly newId: () => string = randomId
  ) {
    for (const event of ['PROJECT_CHANGED', 'PROJECT_LOADED', 'targetWasRemoved']) runtime.on(event, () => this.forget());
    runtime.on('RUNTIME_DISPOSED', () => {
      this.forget();
      this.known = undefined;
    });
  }

  /** Tells the store which menus hold definitions, so that it can count, rename and repair what they refer to. */
  public registerField(field: DefinitionField): void {
    if (this.fieldFor(field.opcode, field.field)) return;
    this.fields.push(field);
    this.uses = undefined;
  }

  public fieldFor(opcode: string, field: string): DefinitionField | undefined {
    return this.fields.find((item) => item.opcode === opcode && item.field === field);
  }

  /** Called after a definition was made, changed or removed, also by a repair. */
  public onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  /** All definitions: those of the stage, then sprite by sprite. */
  public all(): OwnedDefinition[] {
    return [...this.read().values()];
  }

  public find(id: string): OwnedDefinition | undefined {
    const found = this.read().get(id);
    if (found) return found;
    // A sprite can be added without an event, so a missing one is looked for again.
    this.index = undefined;
    return this.read().get(id);
  }

  /** What the menus of a sprite or the stage offer: its own ones, and the global ones of the others. */
  public visibleTo(targetId: string, kind: string, use?: string): OwnedDefinition[] {
    this.index = undefined;
    return this.all().filter((item) =>
      item.kind === kind && isFor(item, use) && isVisible(item, targetId));
  }

  /**
   * The definition with this id, when a script of the target may use it: by the same rules as the menus, but also for an
   * id from a variable or a function. A clone has those of its original. The id alone decides, never the name.
   */
  public usableBy(targetId: string, id: string, kind: string, use?: string): Lookup {
    const target = this.target(targetId);
    if (!target) return {ok: false, code: 'NO_TARGET'};
    const found = this.find(id);
    if (found?.kind !== kind) return {ok: false, code: 'NOT_FOUND'};
    if (!isVisible(found, originalOf(target)?.id)) return {ok: false, code: 'OUT_OF_SCOPE'};
    return isFor(found, use) ? {ok: true, value: found} : {ok: false, code: 'WRONG_USE'};
  }

  /** A name is unique among the definitions of one kind in one sprite or the stage. */
  public nameProblem(ownerId: string, kind: string, name: string, exceptId?: string): NameProblem | undefined {
    const wanted = name.trim();
    if (!wanted) return 'empty';
    return this.all().some((item) =>
      item.ownerId === ownerId && item.kind === kind && item.name === wanted && item.id !== exceptId) ? 'taken' : undefined;
  }

  public create(ownerId: string, {kind, name, scope, use, value}: NewDefinition): OwnedDefinition {
    this.requireName(ownerId, kind, name);
    const id = this.add(this.original(ownerId), {
      id: this.newId(), kind, name: name.trim(), scope, use, ...(value === undefined ? {} : {value})
    });
    this.changed();
    return this.find(id)!;
  }

  /** The id stays, so blocks and values that were kept still mean the same definition. */
  public update(id: string, {name, value}: {name: string; value?: string | undefined}): void {
    const before = this.require(id);
    this.requireName(before.ownerId, before.kind, name, id);
    const owner = this.original(before.ownerId);
    const next = name.trim();
    this.write(owner, this.stored(owner).map((item) => isDefinition(item) && item.id === id ?
      {...item, name: next, ...(value === undefined ? {} : {value})} : item));
    this.point(this.references().get(id)?.places ?? [], {id, name: next});
    this.changed();
  }

  /** Blocks that refer to it stay, and do so without a definition. */
  public remove(id: string): void {
    const owner = this.original(this.require(id).ownerId);
    this.write(owner, this.stored(owner).filter((item) => !isDefinition(item) || item.id !== id));
    this.changed();
  }

  /** What blocks refer to without a definition, such as after its sprite was deleted. */
  public missing(): DefinitionUse[] {
    return [...this.references().values()].filter(({id}) => !this.find(id));
  }

  /** What blocks show for each definition that they refer to: its name and its owner's, or nothing when missing. */
  public shownNames(): Map<string, string> {
    return new Map([...this.references().keys()].map((id) => {
      const found = this.find(id);
      return [id, found ? JSON.stringify([found.name, found.ownerName]) : ''];
    }));
  }

  /** Defines a missing one again, on the stage, under the id that the blocks have. */
  public restore(id: string, details: {name?: string; value?: string | undefined} = {}): OwnedDefinition {
    const lost = this.missing().find((item) => item.id === id);
    if (!lost) throw new Error('Nothing refers to this definition, or it is defined.');
    this.restoreOnStage({...lost, name: details.name ?? lost.name}, details.value);
    this.changed();
    return this.find(id)!;
  }

  public stageId(): string | undefined {
    return this.originals().find((target) => target.isStage)?.id;
  }

  /** The values that menus have for one id: the name in them can differ while it is missing. */
  public savedValues({places}: DefinitionUse): string[] {
    return [...new Set(places.map(({targetId, blockId, field}) =>
      String(this.original(targetId).blocks._blocks[blockId]?.fields?.[field]?.value)))];
  }

  /** The blocks that refer to a definition. */
  public placesOf(id: string): DefinitionUse['places'] {
    return this.references().get(id)?.places ?? [];
  }

  /**
   * Puts the definitions right after sprites or blocks came from elsewhere, as the VM does for variables:
   *
   * - The VM duplicates a sprite without what extensions store in it, and blocks can be dragged to another sprite.
   *   A sprite whose blocks refer to a definition only for another sprite gets one of its own.
   * - The same sprite file can be added twice. The later sprite gets new ids for the definitions only for it. Of a
   *   global one there is only one, so the later sprite uses that of the earlier, as a duplicate does.
   * - A sprite that was added can refer to definitions of the project it comes from. They are made on the stage,
   *   except those with a value, which nobody here knows.
   * - Blocks that were kept elsewhere can have an old name.
   *
   * Returns whether blocks were changed.
   */
  public reconcile(): boolean {
    const targets = this.originals();
    // While a project is being loaded there is no stage, and nothing to compare its sprites with.
    if (!targets.some((target) => target.isStage)) return false;
    this.forget();
    const before = this.known;
    this.known = new Set(targets);
    const renewed = this.renewRepeated(targets);
    const own = this.giveOwn();
    const restored = before ? this.restoreFor(targets, before) : {defined: false, pointed: false};
    let pointed = renewed.pointed || own.pointed || restored.pointed;
    for (const {id, places} of [...this.references().values()]) {
      const definition = this.find(id);
      if (definition) pointed = this.point(places, definition) || pointed;
    }
    if (renewed.defined || own.defined || restored.defined || pointed) this.changed();
    return pointed;
  }

  /** Whether sprites were added or removed since the last `reconcile`. Cheap enough to ask at every frame. */
  public targetsChanged(): boolean {
    const {known} = this;
    if (!known) return true;
    let count = 0;
    for (const target of this.runtime.targets) {
      if (target.isOriginal === false) continue;
      if (!known.has(target)) return true;
      count += 1;
    }
    return count !== known.size;
  }

  private renewRepeated(targets: readonly StoreTarget[]): Repair {
    const repair = {defined: false, pointed: false};
    const seen = new Map<string, DefinitionScope>();
    for (const target of targets) {
      const renewed = new Map<string, Definition>();
      const items = this.stored(target).flatMap((item) => {
        if (!isDefinition(item)) return [item];
        const first = seen.get(item.id);
        if (!first) {
          seen.set(item.id, item.scope);
          return [item];
        }
        if (first === 'global' && item.scope === 'global') return [];
        const next = {...item, id: this.newId()};
        renewed.set(item.id, next);
        seen.set(next.id, next.scope);
        return [next];
      });
      if (items.length === this.stored(target).length && !renewed.size) continue;
      const references = this.references();
      for (const [old, next] of renewed) {
        const places = references.get(old)?.places.filter(({targetId}) => targetId === target.id) ?? [];
        repair.pointed = this.point(places, next) || repair.pointed;
      }
      this.write(target, items);
      repair.defined = true;
    }
    return repair;
  }

  private giveOwn(): Repair {
    const repair = {defined: false, pointed: false};
    for (const {id, places} of [...this.references().values()]) {
      const definition = this.find(id);
      if (definition?.scope !== 'sprite') continue;
      const {kind, name, use, value} = definition;
      for (const targetId of new Set(places.map((place) => place.targetId))) {
        if (targetId === definition.ownerId) continue;
        const target = this.original(targetId);
        const same = this.all().find((item) =>
          item.ownerId === targetId && item.kind === kind && item.use === use && item.name === name && item.value === value);
        const own = same?.id ?? this.add(target, {
          id: this.newId(), kind, use, name: this.freeName(targetId, kind, name), scope: target.isStage ? 'global' : 'sprite', ...(value === undefined ? {} : {value})
        });
        repair.pointed = this.point(places.filter((place) => place.targetId === targetId), this.find(own)!) || repair.pointed;
        repair.defined ||= !same;
      }
    }
    return repair;
  }

  private restoreFor(targets: readonly StoreTarget[], before: ReadonlySet<StoreTarget>): Repair {
    const repair = {defined: false, pointed: false};
    const old = new Set(targets.filter((target) => before.has(target)).map(({id}) => id));
    if (old.size === targets.length) return repair;
    for (const lost of this.missing()) {
      // One that other sprites miss as well was removed on purpose.
      if (this.valueKinds.has(lost.kind) || lost.places.some(({targetId}) => old.has(targetId))) continue;
      repair.pointed = this.restoreOnStage(lost) || repair.pointed;
      repair.defined = true;
    }
    return repair;
  }

  private restoreOnStage({id, kind, name, use, places}: DefinitionUse, value?: string): boolean {
    const stage = this.originals().find((target) => target.isStage);
    if (!stage) return false;
    const free = this.freeName(stage.id, kind, name || '?');
    this.add(stage, {id, kind, use: use ?? this.defaultUse, scope: 'global', name: free, ...(value === undefined ? {} : {value})});
    return this.point(places, {id, name: free});
  }

  private read(): Map<string, OwnedDefinition> {
    if (this.index) return this.index;
    const index = new Map<string, OwnedDefinition>();
    for (const target of this.originals()) {
      for (const item of this.stored(target)) {
        if (!isDefinition(item) || index.has(item.id)) continue;
        const {id, kind, name, scope, use, value} = item;
        index.set(id, {id, kind, name, scope, use, ...(value === undefined ? {} : {value}), ownerId: target.id, ownerName: target.isStage ? undefined : target.getName?.() ?? ''});
      }
    }
    this.index = index;
    return index;
  }

  private references(): Map<string, DefinitionUse> {
    if (this.uses) return this.uses;
    const uses = new Map<string, Omit<DefinitionUse, 'use' | 'places'> & {use: string | undefined; places: {targetId: string; blockId: string; field: string}[]}>();
    const byOpcode = new Map<string, DefinitionField[]>();
    for (const item of this.fields) byOpcode.set(item.opcode, [...byOpcode.get(item.opcode) ?? [], item]);
    for (const target of this.originals()) {
      for (const [blockId, block] of Object.entries(target.blocks._blocks)) {
        for (const {field, kind, use} of (block && byOpcode.get(block.opcode)) || []) {
          const found = readMenuValue(block!.fields?.[field]?.value);
          if (!found) continue;
          const known = uses.get(found.id) ?? {...found, kind, use, places: []};
          known.use ??= use;
          known.places.push({targetId: target.id, blockId, field});
          uses.set(found.id, known);
        }
      }
    }
    this.uses = uses;
    return uses;
  }

  /** Makes blocks refer to a definition. Returns whether any did not already. */
  private point(places: DefinitionUse['places'], definition: Pick<Definition, 'id' | 'name'>): boolean {
    const value = menuValue(definition);
    let changed = false;
    for (const {targetId, blockId, field} of places) {
      const {blocks} = this.original(targetId);
      const saved = blocks._blocks[blockId]?.fields?.[field];
      if (!saved || saved.value === value) continue;
      saved.value = value;
      // Compiled scripts have the old value in them.
      blocks.resetCache?.();
      changed = true;
    }
    this.uses = undefined;
    return changed;
  }

  /**
   * A clone too. Scripts ask for each event they send, so the list is not read again while it is the same: the VM makes
   * a new one to remove a target, and adds at the end.
   */
  private target(id: string): StoreTarget | undefined {
    const {targets} = this.runtime;
    const read = (from: number) => {
      for (let index = from; index < targets.length; index += 1) this.byId.set(targets[index]!.id, targets[index]!);
      this.listed = targets;
      this.listedCount = targets.length;
    };
    const again = () => {
      this.byId.clear();
      read(0);
    };
    if (targets !== this.listed || targets.length < this.listedCount) again();
    else if (targets.length > this.listedCount) read(this.listedCount);
    if (!this.byId.has(id)) again();
    return this.byId.get(id);
  }

  private originals(): StoreTarget[] {
    const targets = this.runtime.targets.filter((target) => target.isOriginal !== false);
    return [...targets.filter((target) => target.isStage), ...targets.filter((target) => !target.isStage)];
  }

  private original(id: string): StoreTarget {
    const target = this.originals().find((item) => item.id === id);
    if (!target) throw new Error('The sprite is gone.');
    return target;
  }

  /** Also what this version cannot read, so that it is not lost when the project is saved. */
  private stored(target: StoreTarget): readonly unknown[] {
    const saved = target.extensionStorage?.[this.storageKey];
    return isRecord(saved) && Array.isArray(saved.definitions) ? saved.definitions : [];
  }

  private write(target: StoreTarget, definitions: readonly unknown[]): void {
    const storage = target.extensionStorage ??= {};
    const saved = storage[this.storageKey];
    const {version, ...rest}: Record<string, unknown> = isRecord(saved) ? {...saved} : {};
    delete rest.definitions;
    // The VM saves no undefined value. The key stays: a bundle of extensions can have made it an alias.
    storage[this.storageKey] = definitions.length === 0 && Object.keys(rest).length === 0 ? undefined :
      {...rest, version: version ?? FORMAT_VERSION, definitions};
    this.index = undefined;
  }

  private add(target: StoreTarget, definition: Definition): string {
    this.write(target, [...this.stored(target), definition]);
    return definition.id;
  }

  private freeName(ownerId: string, kind: string, name: string): string {
    let free = name;
    for (let count = 2; this.nameProblem(ownerId, kind, free) === 'taken'; count += 1) free = `${name}${count}`;
    return free;
  }

  private require(id: string): OwnedDefinition {
    const found = this.find(id);
    if (!found) throw new Error('The definition is gone.');
    return found;
  }

  private requireName(ownerId: string, kind: string, name: string, exceptId?: string): void {
    const problem = this.nameProblem(ownerId, kind, name, exceptId);
    if (problem) throw new Error(problem === 'empty' ? 'A definition needs a name.' : `"${name.trim()}" is already defined here.`);
  }

  private forget(): void {
    this.index = undefined;
    this.uses = undefined;
  }

  private changed(): void {
    this.forget();
    this.runtime.emitProjectChanged?.();
    for (const listener of this.listeners) listener();
  }
}
