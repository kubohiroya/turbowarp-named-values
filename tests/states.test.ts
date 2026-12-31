import {expect, it} from 'vitest';
import {extensionConfig} from '../src/config.js';
import {DefinitionStore, type StoreRuntime} from '../src/definition-store.js';
import {stateTexts} from '../src/state-texts.js';
import {countState, readState, RECORD_USE, STATE_KIND, States, type StateRuntime, type StateTarget, type Variable} from '../src/states.js';

type Values = Record<string, unknown>;
/** A target that does what the VM does, as far as states need it. The id of a variable is its name in capitals. */
class Target {
  public isOriginal = true;
  public x = 0;
  public y = 0;
  public direction = 90;
  public size = 100;
  public visible = true;
  public draggable = false;
  public rotationStyle = 'all around';
  public currentCostume = 0;
  public volume = 100;
  public tempo = 60;
  public effects: Record<string, number> = {ghost: 0};
  public extensionStorage: Record<string, unknown> = {};
  public blocks: StateTarget['blocks'] = {_blocks: {}};
  public variables: Record<string, Variable | undefined>;
  public readonly isStage: boolean;

  public constructor(private readonly project: Project, public readonly id: string, public sprite: {name: string; costumes: {name: string; assetId: string}[]}, values: Values) {
    this.isStage = sprite.name === 'Stage';
    this.variables = Object.fromEntries(Object.entries(values).map(([name, value]) =>
      [name.toUpperCase(), {id: name.toUpperCase(), name, type: Array.isArray(value) ? 'list' : '', value, isCloud: name.startsWith('☁')}]));
  }
  public getName() { return this.sprite.name; }
  public getCostumes() { return this.sprite.costumes; }
  public getLayerOrder() { return this.isStage ? 0 : this.project.layers.indexOf(this); }
  public setCostume(index: number) { this.currentCostume = index; }
  public setRotationStyle(style: string) { this.rotationStyle = style; }
  public setDirection(direction: number) { this.direction = direction; }
  public setSize(size: number) { this.size = size; }
  public setXY(x: number, y: number) { Object.assign(this, {x, y}); }
  public setVisible(visible: boolean) { this.visible = visible; }
  public setDraggable(draggable: boolean) { this.draggable = draggable; }
  public setEffect(name: string, value: number) { this.effects[name] = value; }
  public goToFront() { this.project.layers = [...this.project.layers.filter((target) => target !== this), this]; }
  public makeClone(): Target {
    const clone = new Target(this.project, `clone${this.project.count += 1}`, this.sprite, {});
    const {x, y, visible} = this;
    Object.assign(clone, {isOriginal: false, x, y, visible, blocks: this.blocks, effects: {...this.effects},
      variables: Object.fromEntries(Object.entries(this.variables).map(([id, variable]) => [id, {...variable!, value: structuredClone(variable!.value)}]))});
    this.project.layers.push(clone);
    this.project.log.push(`cloned ${clone.id}`);
    return clone;
  }
  public get(name: string) { return Object.values(this.variables).find((variable) => variable!.name === name)!.value; }
  public set(name: string, value: unknown) { Object.values(this.variables).find((variable) => variable!.name === name)!.value = value; }
}

class Project {
  public targets: Target[] = [];
  public layers: Target[] = [];
  public count = 0;
  public log: string[] = [];
  public shown: string[] = [];
  public runtimeOptions = {maxClones: 300};
  public readonly states: States;
  public readonly store: DefinitionStore;
  private readonly listeners: Record<string, (() => void)[]> = {};

  public constructor() {
    this.store = new DefinitionStore(this as unknown as StoreRuntime, extensionConfig.id, 'general', new Set([STATE_KIND]));
    this.states = new States(this as unknown as StateRuntime, {
      store: this.store, storageKey: extensionConfig.id, atFlag: 'x_restoreAtFlag', whenCloneRestored: 'x_whenCloneRestored', who: new Set(['x_captureState', 'x_recordState']),
      texts: () => stateTexts(false), onChange: (what) => this.shown.push(what)
    });
  }
  public on(event: string, listener: () => void) { (this.listeners[event] ??= []).push(listener); }
  public emit(event: string) { this.listeners[event]?.forEach((listener) => listener()); }
  public emitProjectChanged() { this.emit('PROJECT_CHANGED'); }
  public addTarget(target: StateTarget) { this.targets.push(target as unknown as Target); }
  public disposeTarget(target: StateTarget) {
    this.targets = this.targets.filter((each) => each as unknown !== target);
    this.layers = this.layers.filter((each) => each as unknown !== target);
  }
  public stopForTarget({id}: StateTarget) { this.log.push(`stopped ${id}`); }
  public startHats(opcode: string, _fields: null, {id}: StateTarget) { this.log.push(`${opcode} ${id}`); }

  public add(name: string, values: Values = {}, costumes = ['one', 'two']): Target {
    const target = new Target(this, name, {name, costumes: costumes.map((each) => ({name: each, assetId: `picture of ${each}`}))}, values);
    this.targets.push(target);
    if (!target.isStage) this.layers.push(target);
    return target;
  }
  public clone(of: Target, values: Partial<Target> = {}): Target {
    const clone = of.makeClone();
    Object.assign(clone, values);
    this.targets.push(clone);
    return clone;
  }
  public clones() { return this.targets.filter(({isOriginal}) => !isOriginal); }
  public prepare(name: string, who = '_project_') {
    return `${this.store.create('Stage', {kind: STATE_KIND, name, scope: 'global', use: who, value: this.states.capture(who)}).id}:${name}`;
  }
  public flag() {
    for (const clone of this.clones()) this.disposeTarget(clone as unknown as StateTarget);
    this.emit('PROJECT_STOP_ALL');
    this.emit('PROJECT_START');
    this.log.push('flag');
    this.emit('BEFORE_EXECUTE');
  }
}
function game() {
  const project = new Project();
  const stage = project.add('Stage', {score: 7, best: 120, bag: ['a'], '☁ world': 5}, ['room', 'sea']);
  const cat = project.add('Cat', {life: 3});
  project.states.setTransient(stage as unknown as StateTarget, ['BEST'], true);
  return {project, stage, cat, states: project.states};
}
const parsed = (text: string) => JSON.parse(text) as {version: number; targets: Record<string, unknown>[]};

it('brings back variables, looks, layers and clones, but not what is marked', () => {
  const {project, stage, cat, states} = game();
  const dog = project.add('Dog');
  const clone = project.clone(cat, {x: 50, visible: false});
  clone.set('life', 1);
  Object.assign(cat, {x: 10, y: -5, direction: 45, size: 80, currentCostume: 1, draggable: true, rotationStyle: 'left-right', volume: 30, effects: {ghost: 40}});
  Object.assign(stage, {tempo: 90, currentCostume: 1});
  cat.goToFront();
  expect(project.layers).toEqual([dog, clone, cat]);
  const text = states.capture('_project_');
  expect(text).not.toMatch(/"best":\d|world/);

  for (const [target, name, value] of [[stage, 'score', 0], [stage, 'best', 130], [stage, 'bag', []], [stage, '☁ world', 6], [cat, 'life', 9]] as const) target.set(name, value);
  Object.assign(cat, {x: 0, y: 0, direction: 90, size: 100, currentCostume: 0, draggable: false, rotationStyle: 'all around', volume: 100, effects: {ghost: 0}});
  Object.assign(stage, {tempo: 60, currentCostume: 0});
  project.clone(cat);
  dog.goToFront();
  project.log = [];
  states.restore(text);

  expect(['score', 'best', 'bag', '☁ world'].map((name) => stage.get(name))).toEqual([7, 130, ['a'], 6]);
  expect(cat).toMatchObject({x: 10, y: -5, direction: 45, size: 80, currentCostume: 1, draggable: true, rotationStyle: 'left-right', volume: 30, effects: {ghost: 40}});
  expect(stage).toMatchObject({tempo: 90, currentCostume: 1});
  expect(project.clones()).toHaveLength(1);
  const [back] = project.clones();
  expect([back!.x, back!.visible, back!.get('life'), cat.get('life')]).toEqual([50, false, 1, 3]);
  expect(project.layers).toEqual([dog, back, cat]);
  // Only scripts of clones are stopped, and only when the new ones are there. A new one does not start as a clone, but as one that came back.
  expect(project.log).toEqual([`cloned ${back!.id}`, `stopped ${back!.id}`, `stopped ${clone.id}`, 'stopped clone2', `x_whenCloneRestored ${back!.id}`]);
  expect(states.lastProblem).toBe('');
});

it('has one sprite or the stage only, and tells when there is none', () => {
  const {project, stage, cat, states} = game();
  const dog = project.add('Dog');
  const text = states.capture('Cat');
  expect(parsed(text).targets.map(({name}) => name)).toEqual(['Cat']);
  expect(parsed(states.capture('_stage_')).targets.map(({name}) => name)).toEqual(['Stage']);
  stage.set('score', 1);
  cat.x = 5;
  cat.goToFront();
  states.restore(text);
  expect([stage.get('score'), cat.x, project.layers[0], project.layers[1]]).toEqual([1, 0, cat, dog]);
  expect([states.capture('Nobody'), states.lastProblem]).toEqual(['', 'There is no sprite Nobody']);
  states.capture('Cat');
  expect(states.lastProblem).toBe('');
});

it('changes nothing with a text that is no state, or has too much', () => {
  const {project, stage, cat, states} = game();
  const clone = project.clone(cat);
  const good = parsed(states.capture('_project_'));
  const changed = (change: (state: typeof good) => void) => {
    const state = structuredClone(good);
    state.targets[0]!.variables = {score: 0};
    change(state);
    return JSON.stringify(state);
  };
  const unreadable = ['', '{', '[]', '{"targets":[]}', changed((state) => { state.targets[1]!.x = 'left'; }), changed((state) => { state.targets[1]!.variables = {life: [1]}; }),
    changed((state) => { state.targets[1]!.clones = [{}]; }), changed((state) => { delete state.targets[1]!.ids; }), changed((state) => { state.targets[1]!.effects = {ghost: 'x'}; })];
  for (const text of unreadable) {
    states.lastProblem = '';
    states.restore(text);
    expect([text, states.lastProblem]).toEqual([text, 'The state could not be read. Nothing was changed.']);
  }
  states.restore(changed((state) => { state.version = 2; }));
  expect(states.lastProblem).toMatch(/^A newer version/);
  states.restorePrepared('gone:start');
  expect(states.lastProblem).toBe('The state is not defined. Nothing was changed.');
  project.runtimeOptions.maxClones = 1;
  states.restore(changed((state) => { state.targets[1]!.clones = Array(2).fill({variables: {}, lists: {}}); }));
  expect(states.lastProblem).toBe('There are too many clones. Nothing was changed.');
  expect([stage.get('score'), project.clones()]).toEqual([7, [clone]]);
});

it('makes variables that the state does not have 0 or empty, and tells what is not there', () => {
  const {project, stage, cat, states} = game();
  const old = project.add('Dog');
  const text = states.capture('_project_');
  Object.assign(stage.variables, new Target(project, 'n', {name: 'n', costumes: []}, {added: 4, notes: ['x']}).variables);
  project.disposeTarget(old as unknown as StateTarget);
  cat.sprite.costumes = [{name: 'new', assetId: 'new'}];
  states.restore(text);
  expect([stage.get('added'), stage.get('notes'), stage.get('best')]).toEqual([0, [], 120]);
  expect(states.lastProblem).toBe('Not in the project now: Dog, one. Not in the state, so set to 0 or empty: added, notes.');
});

it('finds what was renamed', () => {
  const {project, stage, cat, states} = game();
  cat.currentCostume = 1;
  const text = states.capture('_project_');
  cat.sprite.name = 'Tiger';
  cat.sprite.costumes = [{name: 'first', assetId: 'picture of one'}, {name: 'second', assetId: 'picture of two'}];
  cat.variables.LIFE!.name = 'energy';
  // A new variable and a new sprite have the old names now.
  cat.variables.NEW = {id: 'NEW', name: 'life', type: '', value: 50};
  const other = project.add('Cat');
  other.x = 77;
  Object.assign(cat, {x: 9, currentCostume: 0});
  cat.set('energy', 0);
  stage.set('score', 0);
  states.restore(text);
  expect([cat.get('energy'), cat.get('life'), cat.x, cat.currentCostume, other.x, stage.get('score')]).toEqual([3, 0, 0, 1, 77, 7]);
});

it('uses names when the ids are new, and the right one of two sprites with the same ids', () => {
  const {project, cat, states} = game();
  const twin = project.add('Cat2', {life: 8});
  const text = states.capture('_project_');
  cat.set('life', 0);
  twin.set('life', 0);
  states.restore(text);
  expect([cat.get('life'), twin.get('life')]).toEqual([3, 8]);
  cat.variables = {OTHER: {id: 'OTHER', name: 'life', type: '', value: 0}};
  states.restore(text);
  expect([cat.get('life'), states.lastProblem]).toEqual([3, '']);
});

it('keeps every value that text can keep, and tells which it cannot', () => {
  const {project, stage, cat, states} = game();
  const values = [NaN, Infinity, -Infinity, -0, 1.5, '1', '', true, {$number: 'NaN'}, {$value: 1}, [1, [2]]];
  Object.assign(stage.variables, {P: {id: 'P', name: '__proto__', type: 'list', value: values}});
  Object.assign(cat, {x: Infinity, effects: {ghost: NaN}});
  const text = states.capture('_project_');
  expect(states.lastProblem).toBe('');
  Object.assign(cat, {x: 0, effects: {ghost: 0}});
  stage.set('__proto__', []);
  states.restore(text);
  expect(stage.get('__proto__')).toEqual(values);
  expect([cat.x, cat.effects.ghost]).toEqual([Infinity, NaN]);

  const round: Record<string, unknown> = {};
  round.self = round;
  stage.set('score', round);
  stage.set('bag', [() => 1]);
  cat.set('life', new Date());
  expect(countState(states.capture('_project_')).variables).toBe(1);
  expect(states.lastProblem).toBe('Not in the state, as their values cannot be saved: score, bag, life');
  expect(project.states.review({use: '_project_', value: text}).different).toEqual(['Stage', 'Cat']);
  // A look at a prepared state is not a state that a script took.
  expect(states.lastProblem).toMatch(/^Not in the state, as/);
});

it('works with the green flag before any script, and makes clones after "when flag clicked" started', () => {
  const {project, stage, cat} = game();
  project.clone(cat, {x: 20});
  const start = project.prepare('start');
  const sprite = project.prepare('Cat only', 'Cat');
  stage.blocks._blocks.one = {opcode: 'x_restoreAtFlag', fields: {STATE: {value: start}}};
  stage.set('score', 0);
  project.log = [];
  project.flag();
  expect([stage.get('score'), project.clones().map(({x}) => x)]).toEqual([7, [20]]);
  expect(project.log).toEqual(['flag', 'cloned clone2', 'stopped clone2', 'x_whenCloneRestored clone2']);
  // Two blocks do not make the clones twice.
  cat.blocks._blocks.two = {opcode: 'x_restoreAtFlag', fields: {STATE: {value: sprite}}};
  project.flag();
  expect(project.clones()).toHaveLength(1);
  // One that is not defined does not keep the other from working.
  cat.blocks._blocks.two.fields!.STATE!.value = 'gone:x';
  stage.set('score', 0);
  project.flag();
  expect([stage.get('score'), project.clones().length, project.states.lastProblem]).toEqual([7, 1, 'The state is not defined. Nothing was changed.']);
  // Stopped before the first frame.
  project.emit('PROJECT_START');
  for (const clone of project.clones()) project.disposeTarget(clone as unknown as StateTarget);
  project.emit('PROJECT_STOP_ALL');
  project.emit('BEFORE_EXECUTE');
  expect(project.clones()).toEqual([]);
});

it('marks go along with a duplicate, and menus with a new name', () => {
  const {project, stage, cat, states} = game();
  const asTarget = (target: Target) => target as unknown as StateTarget;
  states.setTransient(asTarget(cat), ['LIFE'], true);
  stage.blocks._blocks.who = {opcode: 'x_captureState', fields: {WHO: {value: 'Cat'}}};
  project.emit('BEFORE_EXECUTE');
  const copy = project.add('Cat2');
  copy.variables = {COPY: {id: 'COPY', name: 'life', type: '', value: 3}};
  const other = project.add('Dog', {life: 1});
  project.emit('BEFORE_EXECUTE');
  expect([states.isTransient(asTarget(copy), 'COPY'), states.isTransient(asTarget(other), 'LIFE')]).toEqual([true, false]);
  expect(states.transientNames()).toEqual(['best', 'life', 'life']);

  project.shown = [];
  cat.sprite.name = 'Tiger';
  project.emit('BEFORE_EXECUTE');
  project.emit('BEFORE_EXECUTE');
  expect([stage.blocks._blocks.who.fields!.WHO!.value, project.shown]).toEqual(['Tiger', ['names']]);
  states.setTransient(asTarget(cat), ['LIFE'], false);
  expect([cat.extensionStorage, project.shown]).toEqual([{[extensionConfig.id]: undefined}, ['names', 'marks']]);

  // After loading another project, nothing is a copy.
  project.emit('RUNTIME_DISPOSED');
  states.setTransient(asTarget(copy), ['COPY'], false);
  states.setTransient(asTarget(cat), ['LIFE'], true);
  cat.sprite.name = 'Cat';
  project.emit('BEFORE_EXECUTE');
  expect(states.isTransient(asTarget(copy), 'COPY')).toBe(false);
});

it('preserves retired variable declarations as inert data when editing state marks', () => {
  const {cat, states} = game();
  const asTarget = (target: Target) => target as unknown as StateTarget;
  const legacy = {version: 1, publicVariables: [{variableId: 'LIFE', access: 'read'}], extra: 1};
  cat.extensionStorage[extensionConfig.id] = structuredClone(legacy);
  states.setTransient(asTarget(cat), ['LIFE'], true);
  expect(cat.extensionStorage[extensionConfig.id]).toEqual({...legacy, transient: ['LIFE']});
  states.setTransient(asTarget(cat), ['LIFE'], false);
  expect(cat.extensionStorage[extensionConfig.id]).toEqual(legacy);
});

it('tells what a prepared state lacks', () => {
  const {project, cat, states} = game();
  project.clone(cat);
  const value = states.capture('Cat');
  expect(countState(value)).toEqual({variables: 1, sprites: 1, clones: 1});
  expect(states.review({use: 'sprite', value})).toEqual({different: [], still: ['Cat']});
  const {targets: [saved], ...rest} = parsed(value);
  const reordered = JSON.stringify({...rest, targets: [Object.fromEntries(Object.entries(saved!).reverse())]});
  expect(states.review({use: 'sprite', value: reordered}).different).toEqual([]);
  cat.blocks._blocks.hat = {opcode: 'x_whenCloneRestored'};
  cat.sprite.name = 'Tiger';
  cat.x = 3;
  expect(states.review({use: 'sprite', value})).toEqual({different: ['Tiger'], still: []});
  expect(states.spriteOf(value)).toBe('Tiger');
  expect(readState(value)).toHaveLength(1);
});

it('records a state under a name for any script, until the flag or a stop', () => {
  const {project, stage, cat, states} = game();
  const make = (name: string) => `${project.store.create('Stage', {kind: STATE_KIND, name, scope: 'global', use: RECORD_USE, value: ''}).id}:${name}`;
  const gate = make('gate');
  const other = make('other');
  states.restorePrepared(gate);
  expect(states.lastProblem).toBe('Nothing is recorded yet. Nothing was changed.');
  expect(states.isRecorded(gate)).toBe(false);

  states.record('_project_', gate);
  expect([states.isRecorded(gate), states.isRecorded(other), states.lastProblem]).toEqual([true, false, '']);
  project.clone(cat);
  for (let turn = 0; turn < 2; turn += 1) {
    stage.set('score', 0);
    cat.set('life', 0);
    states.restorePrepared(gate);
    expect([stage.get('score'), cat.get('life'), project.clones().length, states.lastProblem]).toEqual([7, 3, 0, '']);
  }
  stage.set('score', 8);
  states.record('_project_', gate);
  // A state that cannot be taken leaves the one before.
  states.record('Nobody', gate);
  expect(states.lastProblem).toBe('There is no sprite Nobody');
  stage.set('score', 0);
  states.restorePrepared(gate);
  expect(stage.get('score')).toBe(8);

  // It is no prepared state, and nothing of it is saved in the project.
  expect([states.prepared().length, states.recordNames().map(({name, value}) => [name, value])]).toEqual([0, [['gate', ''], ['other', '']]]);
  states.record('_project_', project.prepare('start'));
  expect(states.lastProblem).toBe('There is no such name for a record. Nothing was recorded.');
  project.flag();
  expect(states.isRecorded(gate)).toBe(false);
  states.record('_project_', gate);
  project.emit('PROJECT_STOP_ALL');
  expect(states.isRecorded(gate)).toBe(false);
  states.record('_project_', gate);
  project.store.remove(gate.split(':')[0]!);
  expect(states.isRecorded(gate)).toBe(false);
});

it('tells apart what did not work and what only did not match', () => {
  const {project, stage, states} = game();
  const both = () => [states.lastWorked, states.lastProblem !== ''];
  expect(both()).toEqual([true, false]);
  const saved = states.capture('_project_');
  states.restore('broken');
  expect(both()).toEqual([false, true]);
  // Looking at a state in the dialog is no use of one.
  states.review({use: '_project_', value: saved});
  expect(both()).toEqual([false, true]);
  states.restore(saved);
  expect(both()).toEqual([true, false]);
  states.capture('Nobody');
  expect(both()).toEqual([false, true]);
  stage.set('score', {toString: null, run: () => 1});
  states.capture('_project_');
  expect(both()).toEqual([true, true]);
  states.record('_project_', 'none:none');
  expect(both()).toEqual([false, true]);
  states.restore(JSON.stringify({kind: 'project-state', version: 1, targets: [{...JSON.parse(saved).targets[1], name: 'Gone', ids: {variables: {}, lists: {}}}]}));
  expect(both()).toEqual([true, true]);
  states.restorePrepared('none:none');
  project.flag();
  expect(both()).toEqual([true, false]);
});

it('leaves a variable as it is when the state had no value for it', () => {
  const {stage, cat, states} = game();
  class Other { public readonly a = 1; }
  const value = new Other();
  cat.set('life', value);
  const text = states.capture('_project_');
  states.restore(text);
  expect(cat.get('life')).toBe(value);
  expect(states.lastProblem).toBe('Left as they were, as the state has no value for them: life.');
  // The best score was marked when the state was taken, and is not any more.
  cat.set('life', 3);
  const marked = states.capture('_project_');
  states.setTransient(stage as unknown as StateTarget, ['BEST'], false);
  stage.set('best', 500);
  states.restore(marked);
  expect(stage.get('best')).toBe(500);
});

it('leaves everything as it was when putting back a state fails', () => {
  const {project, stage, cat, states} = game();
  project.clone(cat, {x: 40});
  project.clone(cat, {x: 41});
  const text = states.capture('_project_');
  for (const clone of project.clones()) project.disposeTarget(clone as unknown as StateTarget);
  const bag = ['now'];
  stage.set('score', 1);
  stage.set('bag', bag);
  stage.currentCostume = 1;
  Object.assign(cat, {x: -5, direction: 10, size: 50, visible: false, currentCostume: 1, volume: 3, effects: {ghost: 9}});
  const old = project.clone(cat, {x: 77});
  project.layers = [old, cat];
  const now = () => JSON.stringify([stage, cat, old].map(({variables, x, y, direction, size, visible, currentCostume, volume, effects}) =>
    [Object.values(variables).map((variable) => variable!.value), x, y, direction, size, visible, currentCostume, volume, effects]));
  const before = now();
  const {length} = project.log;

  const failures: [string, () => () => void][] = [
    ['the sprite itself', () => {
      cat.setEffect = () => { throw new Error('no effect'); };
      return () => delete (cat as Partial<Target>).setEffect;
    }],
    ['the second clone', () => {
      const add = project.addTarget.bind(project);
      let count = 0;
      project.addTarget = (target) => {
        add(target);
        if ((count += 1) === 2) throw new Error('no clone');
      };
      return () => void (project.addTarget = add);
    }],
    ['the layers', () => {
      let count = 0;
      const front = cat.goToFront.bind(cat);
      cat.goToFront = () => {
        if ((count += 1) === 1) throw new Error('no layer');
        front();
      };
      return () => delete (cat as Partial<Target>).goToFront;
    }]
  ];
  for (const [what, fail] of failures) {
    const repair = fail();
    states.restore(text);
    repair();
    expect(states.lastProblem, what).toMatch(/^Putting back the state failed, so everything is as it was: no /);
    expect(states.lastWorked, what).toBe(false);
    expect(now(), what).toBe(before);
    expect(stage.get('bag'), what).toBe(bag);
    expect([project.clones(), project.layers], what).toEqual([[old], [old, cat]]);
  }
  // The script of the clone that was there goes on, and no new one starts.
  expect(project.log.slice(length).filter((line) => line === `stopped ${old.id}` || line.startsWith('x_whenCloneRestored'))).toEqual([]);

  // The green flag still starts.
  cat.setEffect = () => { throw new Error('no effect'); };
  const state = project.prepare('start');
  cat.blocks._blocks.flag = {opcode: 'x_restoreAtFlag', fields: {STATE: {value: state}}};
  project.flag();
  expect([project.log.at(-1), states.lastWorked, states.lastProblem.includes('no effect')]).toEqual(['flag', false, true]);
  delete cat.blocks._blocks.flag;
  delete (cat as Partial<Target>).setEffect;
  states.restore(text);
  expect([states.lastProblem, stage.get('score'), project.clones().map(({x}) => x)]).toEqual(['', 7, [40, 41]]);
});
