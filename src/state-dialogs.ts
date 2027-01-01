import {extensionConfig} from './config.js';
import {Dialog, make, note} from './definition-dialogs.js';
import type {DefinitionStore} from './definition-store.js';
import {extendBlock} from '@kubohiroya/turbowarp-runtime-adapter/block-editor';
import type {StateTexts} from './state-texts.js';
import {countState, PROJECT, RECORD_USE, STAGE, STATE_KIND, type States, type StateTarget} from './states.js';

interface Options {document: Document; texts: StateTexts; states: States; store: DefinitionStore}

export const whoItems = (states: States, texts: StateTexts) => [
  {text: texts.project, value: PROJECT}, {text: texts.stage, value: STAGE},
  ...states.originals().filter(({isStage}) => !isStage).map((target) => ({text: target.getName(), value: target.getName()}))
];
const summary = (text: string | undefined, texts: StateTexts) => {
  const {variables, sprites, clones} = countState(text);
  return texts.summary(variables, sprites, clones);
};

export function openMakeState({document, texts, states, store}: Options): void {
  const dialog = new Dialog(document);
  const owner = store.stageId();
  if (owner === undefined) return dialog.close();
  const who = make(document, 'select', {}, ...whoItems(states, texts).map(({text, value}) => make(document, 'option', {value}, text)));
  // Taken now, as the project can go on while the dialog is open.
  const taken = new Map(whoItems(states, texts).map(({value}) => [value, states.capture(value)]));
  const about = note(document, '');
  const tell = () => void (about.textContent = summary(taken.get(who.value), texts));
  who.addEventListener('change', tell);
  tell();
  const name = make(document, 'input', {type: 'text', value: states.prepared().length ? '' : texts.first, autocomplete: 'off'});
  const problem = make(document, 'p', {className: 'problem'});
  problem.setAttribute('role', 'alert');
  name.addEventListener('input', () => void (problem.textContent = ''));
  const form = make(document, 'form', {noValidate: true}, note(document, texts.explain),
    make(document, 'label', {}, texts.name, name), problem, make(document, 'label', {}, texts.where, who), about,
    make(document, 'menu', {}, make(document, 'button', {type: 'button', onclick: () => dialog.close()}, texts.cancel),
      make(document, 'button', {type: 'submit', className: 'main'}, texts.ok)));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const found = store.nameProblem(owner, STATE_KIND, name.value);
    if (found) return void (problem.textContent = found === 'empty' ? texts.empty : texts.taken);
    store.create(owner, {kind: STATE_KIND, name: name.value, scope: 'global', use: who.value === PROJECT || who.value === STAGE ? who.value : 'sprite', value: taken.get(who.value)!});
    dialog.close();
  });
  dialog.show(texts.make, form);
  name.select();
}

export function openMakeRecord({document, texts, store}: Options): void {
  const dialog = new Dialog(document);
  const owner = store.stageId();
  if (owner === undefined) return dialog.close();
  const name = make(document, 'input', {type: 'text', autocomplete: 'off'});
  const problem = make(document, 'p', {className: 'problem'});
  problem.setAttribute('role', 'alert');
  name.addEventListener('input', () => void (problem.textContent = ''));
  const form = make(document, 'form', {noValidate: true}, note(document, texts.explainRecord), make(document, 'label', {}, texts.name, name), problem,
    make(document, 'menu', {}, make(document, 'button', {type: 'button', onclick: () => dialog.close()}, texts.cancel),
      make(document, 'button', {type: 'submit', className: 'main'}, texts.ok)));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const found = store.nameProblem(owner, STATE_KIND, name.value);
    if (found) return void (problem.textContent = found === 'empty' ? texts.empty : texts.taken);
    store.create(owner, {kind: STATE_KIND, name: name.value, scope: 'global', use: RECORD_USE, value: ''});
    dialog.close();
  });
  dialog.show(texts.makeRecord, form);
  name.focus();
}

export function openManageStates(options: Options, dialog = new Dialog(options.document)): void {
  const {document, texts, states, store} = options;
  const removeButton = (id: string) => {
    const remove = make(document, 'button', {type: 'button'}, texts.remove);
    let sure = false;
    remove.addEventListener('click', () => {
      if (!sure) {
        sure = true;
        remove.textContent = texts.reallyRemove;
        return;
      }
      store.remove(id);
      openManageStates(options, dialog);
    });
    return remove;
  };
  const records = states.recordNames().map(({id, name}) => make(document, 'li', {}, make(document, 'span', {}, name, make(document, 'small', {},
    make(document, 'span', {}, texts.isRecord), make(document, 'span', {}, texts.used(store.placesOf(id).length)))), removeButton(id)));
  const items = states.prepared().map((state) => {
    const {different, still} = states.review(state);
    const about = make(document, 'span', {}, summary(state.value, texts));
    const stale = make(document, 'span', {}, different.length ? texts.different(different.join(', ')) : '');
    const again = make(document, 'button', {type: 'button'}, texts.again);
    again.addEventListener('click', () => {
      // A state of one sprite is made again from that sprite, also after a rename.
      const who = state.use === PROJECT || state.use === STAGE ? state.use : states.spriteOf(state.value);
      if (who === undefined) return;
      const value = states.capture(who);
      store.update(state.id, {name: state.name, value});
      about.textContent = summary(value, texts);
      stale.textContent = texts.done;
    });
    return make(document, 'li', {className: 'tall'}, make(document, 'span', {}, state.name, make(document, 'small', {}, about,
      make(document, 'span', {}, texts.used(store.placesOf(state.id).length)), stale,
      ...(still.length ? [make(document, 'span', {className: 'warning'}, texts.still(still.join(', ')))] : []))), again, removeButton(state.id));
  });
  const close = make(document, 'button', {type: 'button', onclick: () => dialog.close(), autofocus: true}, texts.close);
  dialog.show(texts.manage, ...(items.length + records.length ? [make(document, 'ul', {}, ...items, ...records)] : [make(document, 'p', {}, texts.none)]),
    ...(items.length ? [note(document, texts.staleNote)] : []),
    make(document, 'menu', {}, close));
}

export function openTransient({document, texts, states}: Options): void {
  const dialog = new Dialog(document);
  const boxes: {target: StateTarget; id: string; box: HTMLInputElement}[] = [];
  const groups = states.originals().flatMap((target) => {
    const variables = states.variables(target);
    if (!variables.length) return [];
    return [make(document, 'h3', {}, target.isStage ? texts.everySprite : target.getName()),
      make(document, 'ul', {}, ...variables.map(({id, name, type}) => {
        const box = make(document, 'input', {type: 'checkbox', checked: states.isTransient(target, id)});
        boxes.push({target, id, box});
        return make(document, 'li', {}, make(document, 'label', {className: 'marked'}, box, name, ...(type === 'list' ? [make(document, 'small', {}, texts.list)] : [])));
      }))];
  });
  const form = make(document, 'form', {}, note(document, texts.transientNote), ...(groups.length ? groups : [make(document, 'p', {}, texts.noVariables)]),
    note(document, texts.automatic),
    make(document, 'menu', {}, make(document, 'button', {type: 'button', onclick: () => dialog.close()}, texts.cancel),
      make(document, 'button', {type: 'submit', className: 'main'}, texts.ok)));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    for (const target of new Set(boxes.map((item) => item.target))) {
      const own = boxes.filter((item) => item.target === target);
      if (own.every(({id, box}) => box.checked === states.isTransient(target, id))) continue;
      states.setTransient(target, own.map(({id}) => id), false);
      states.setTransient(target, own.filter(({box}) => box.checked).map(({id}) => id), true);
    }
    dialog.close();
  });
  dialog.show(texts.transient, form);
}

interface MenuOption {text: string; enabled: boolean; callback(): void}
interface VariableBlock {
  getFieldValue(name: string): string | null;
  customContextMenu?: (this: VariableBlock, options: MenuOption[]) => void;
}
interface BlockDefinition {init(this: VariableBlock): void}

/** Adds the mark to the menu that a right-click on a variable opens. */
export function installTransientMenu(blocks: Record<string, BlockDefinition | undefined>, states: States, texts: () => StateTexts): void {
  for (const [type, field] of [['data_variable', 'VARIABLE'], ['data_listcontents', 'LIST']] as const) {
    extendBlock(blocks, type, extensionConfig.id, (given) => ({...given, init() {
      given.init.call(this);
      const before = this.customContextMenu;
      this.customContextMenu = function (options) {
        before?.call(this, options);
        const id = this.getFieldValue(field);
        const target = states.originals().find((item) => states.variables(item).some((variable) => variable.id === id));
        if (!target || id === null) return;
        const on = states.isTransient(target, id);
        options.push({text: on ? texts().include : texts().exclude, enabled: true, callback: () => states.setTransient(target, [id], !on)});
      };
    }}));
  }
}
