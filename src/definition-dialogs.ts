import type {DefinitionScope, DefinitionStore, DefinitionUse, OwnedDefinition} from './definition-store.js';
import {GENERAL_USE} from './symbols.js';
import {drawIcon, type IconName} from './icons.js';
import type {DefinitionTexts} from './definition-texts.js';

export interface Choice {value: string; label: string; icon: IconName}
export interface DialogOptions {
  store: DefinitionStore;
  kind: string;
  texts: DefinitionTexts;
  /** Whether this kind has a value. */
  hasValue: boolean;
  /** The uses to choose from. The first is chosen at the start. Empty for a kind that has one use only. */
  uses: readonly Choice[];
  /** The sprite or stage that is edited. */
  owner: {id: string; isStage: boolean; name: string};
  document: Document;
}

const STYLE = `
.kubohiroya-definitions{box-sizing:border-box;width:min(440px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;padding:20px;border:0;border-radius:8px;background:#fff;color:#2e3440;color-scheme:light;font:14px/1.5 "Helvetica Neue",Helvetica,Arial,sans-serif;box-shadow:0 8px 32px rgba(0,0,0,.35)}
.kubohiroya-definitions::backdrop{background:rgba(0,0,0,.45)}
.kubohiroya-definitions h2{margin:0 0 12px;font-size:18px}
.kubohiroya-definitions h3{margin:14px 0 4px;font-size:14px}
.kubohiroya-definitions p{margin:8px 0}
.kubohiroya-definitions .note{color:#5b6472;font-size:12px}
.kubohiroya-definitions .problem{min-height:1.5em;margin:4px 0;color:#b3261e}
.kubohiroya-definitions label{display:block}
.kubohiroya-definitions input[type=text]{box-sizing:border-box;width:100%;margin-top:4px;padding:8px;border:1px solid #8a93a3;border-radius:4px;background:#fff;color:inherit;font:inherit}
.kubohiroya-definitions fieldset{margin:12px 0;padding:0;border:0}
.kubohiroya-definitions legend{padding:0;font-weight:bold}
.kubohiroya-definitions .marked{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.kubohiroya-definitions .marked svg{flex:none}
.kubohiroya-definitions fieldset label{display:inline-flex;align-items:center;gap:6px;margin-inline-end:18px;padding:4px 0}
.kubohiroya-definitions menu{display:flex;justify-content:flex-end;gap:8px;margin:16px 0 0;padding:0}
.kubohiroya-definitions button{padding:7px 14px;border:1px solid #8a93a3;border-radius:4px;background:#fff;color:inherit;font:inherit;cursor:pointer}
.kubohiroya-definitions button.main{border-color:#9c4725;background:#9c4725;color:#fff}
.kubohiroya-definitions ul{margin:0;padding:0;list-style:none}
.kubohiroya-definitions li{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;padding:6px 0;border-top:1px solid #dde1e8}
.kubohiroya-definitions li>span{flex:1 1 150px;overflow-wrap:anywhere}
.kubohiroya-definitions li small{display:flex;flex-wrap:wrap;gap:0 12px;color:#5b6472}
.kubohiroya-definitions li button{padding:4px 10px}
.kubohiroya-definitions:has(.initial-values){width:min(560px,calc(100vw - 32px))}
.kubohiroya-definitions .row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) auto;align-items:center;gap:4px 10px;padding:6px 0;border-top:1px solid #dde1e8}
.kubohiroya-definitions .row label{display:flex;align-items:center;gap:8px;overflow-wrap:anywhere}
.kubohiroya-definitions .row label span{min-width:0}
.kubohiroya-definitions .row small{color:#5b6472}
.kubohiroya-definitions .row input[type=text]{margin:0}
.kubohiroya-definitions .row button{white-space:nowrap}
.kubohiroya-definitions .row :disabled{opacity:.5}
.kubohiroya-definitions textarea{box-sizing:border-box;width:100%;padding:8px;border:1px solid #8a93a3;border-radius:4px;background:#fff;color:inherit;font:inherit;resize:vertical}`;

type Child = Node | string;
export function make<K extends keyof HTMLElementTagNameMap>(
  document: Document, tag: K, set: Partial<HTMLElementTagNameMap[K]> = {}, ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element: HTMLElement = document.createElement(tag);
  Object.assign(element, set);
  element.append(...children);
  return element as HTMLElementTagNameMap[K];
}

/** A dialog that takes its content again and again, so that steps do not lie over each other. */
export class Dialog {
  private readonly element: HTMLDialogElement;
  private readonly style: HTMLStyleElement;

  public constructor(public readonly document: Document) {
    this.style = make(document, 'style', {textContent: STYLE});
    this.element = make(document, 'dialog', {className: 'kubohiroya-definitions'});
    // The keys are for the dialog, not for the project or the block editor.
    for (const event of ['keydown', 'keyup', 'keypress'] as const) {
      this.element.addEventListener(event, (given) => given.stopPropagation());
    }
    this.element.addEventListener('close', () => this.element.remove());
    document.body.append(this.element);
    this.element.showModal();
  }

  public show(title: string, ...children: Child[]): void {
    const heading = make(this.document, 'h2', {id: 'kubohiroya-definitions-title'}, title);
    this.element.setAttribute('aria-labelledby', heading.id);
    this.element.replaceChildren(this.style, heading, ...children);
    this.element.querySelector<HTMLElement>('input,[autofocus]')?.focus();
  }

  public close(): void {
    this.element.close();
    // The event comes later, when another dialog may be open.
    this.element.remove();
  }
}

export function openMakeDialog(options: DialogOptions, onMade: (definition: OwnedDefinition) => void, firstUse?: string): void {
  const {store, kind, texts, uses, owner, document} = options;
  const dialog = new Dialog(document);
  const use = radios(document, texts.use, 'use', uses, firstUse);
  const scope = radios(document, texts.scope, 'scope', [
    scopeChoice('global', texts), scopeChoice('sprite', texts)
  ]);
  const extra = [
    ...(uses.length ? [use.element] : []),
    ...(owner.isStage ? [note(document, texts.stageScope)] : [scope.element, note(document, texts.scopeFixed)]),
    note(document, texts.savedOnlyInUse)
  ];
  nameForm(dialog, options, texts.makeTitle(owner.isStage ? texts.stage : owner.name), {name: '', value: ''}, undefined, extra, (entered) => {
    const made = store.create(owner.id, {
      kind, ...entered, use: uses.length ? use.value() : GENERAL_USE, scope: owner.isStage ? 'global' : scope.value() as DefinitionScope
    });
    dialog.close();
    onMade(made);
  }, () => dialog.close());
}

export function openManageDialog(options: DialogOptions): void {
  const {store, kind, texts, uses, hasValue, document} = options;
  const dialog = new Dialog(document);
  const button = (text: string, onclick: () => void) => make(document, 'button', {type: 'button', onclick}, text);
  const row = (name: string, detail: Child[], ...buttons: HTMLElement[]) =>
    make(document, 'li', {}, make(document, 'span', {}, name, make(document, 'small', {}, ...detail)), ...buttons);

  const showList = () => {
    const groups = new Map<string, {title: string; rows: HTMLElement[]}>();
    for (const definition of store.all().filter((item) => item.kind === kind)) {
      const {id, name, ownerId, ownerName, scope, use, value: content} = definition;
      const group = groups.get(ownerId) ?? {title: ownerName ?? texts.stage, rows: []};
      groups.set(ownerId, group);
      group.rows.push(row(name, [
        ...(hasValue ? [make(document, 'span', {}, texts.valueIs(content ?? ''))] : []),
        ...(uses.length ? [marked(document, uses.find(({value}) => value === use) ?? {label: use, icon: 'general'})] : []),
        marked(document, {...scopeChoice(scope, texts), label: texts.scopeOf(scopeChoice(scope, texts).label)}),
        make(document, 'span', {}, texts.uses(store.placesOf(id).length))
      ], button(texts.change, () => showChange(definition)), button(texts.remove, () => showRemove(definition))));
    }
    const sections: Child[] = [...groups.values()].flatMap(({title, rows}) =>
      [make(document, 'h3', {}, title), make(document, 'ul', {}, ...rows)]);
    const missing = store.missing().filter((lost) => lost.kind === kind);
    if (missing.length) {
      sections.push(make(document, 'h3', {}, texts.missingGroup), note(document, texts.missingNote),
        make(document, 'ul', {}, ...missing.map((lost: DefinitionUse) => row(lost.name, [texts.uses(lost.places.length)],
          button(texts.restore, () => showRestore(lost))))));
    }
    const close = button(texts.close, () => dialog.close());
    close.autofocus = true;
    dialog.show(texts.manage, ...(sections.length ? sections : [make(document, 'p', {}, texts.none)]), make(document, 'menu', {}, close));
  };
  const showChange = ({id, name, value = '', ownerId}: OwnedDefinition) =>
    nameForm(dialog, {...options, owner: {...options.owner, id: ownerId}}, texts.changeTitle(name), {name, value}, id, [], (entered) => {
      store.update(id, entered);
      showList();
    }, showList);
  /** Nobody knows the value of a lost one, so it is asked for. */
  const showRestore = ({id, name}: DefinitionUse) => {
    const restore = (entered?: Entered) => {
      store.restore(id, entered);
      showList();
    };
    const stage = store.stageId();
    if (!hasValue || stage === undefined) return restore();
    nameForm(dialog, {...options, owner: {...options.owner, id: stage}}, texts.changeTitle(name), {name, value: ''}, undefined, [], restore, showList);
  };
  const showRemove = ({id, name}: OwnedDefinition) => {
    const count = store.placesOf(id).length;
    const cancel = button(texts.cancel, showList);
    cancel.autofocus = true;
    const remove = button(texts.remove, () => {
      store.remove(id);
      showList();
    });
    remove.className = 'main';
    dialog.show(texts.removeTitle(name), make(document, 'p', {}, count ? texts.removeInUse(count) : texts.removeUnused),
      make(document, 'menu', {}, cancel, remove));
  };
  showList();
}

interface Entered {name: string; value?: string}

function nameForm(
  dialog: Dialog, {store, kind, texts, owner, hasValue, document}: DialogOptions, title: string, initial: Required<Entered>,
  exceptId: string | undefined, extra: Child[], onEntered: (entered: Entered) => void, onCancel: () => void
): void {
  const input = make(document, 'input', {type: 'text', value: initial.name, autocomplete: 'off'});
  const content = make(document, 'input', {type: 'text', value: initial.value, autocomplete: 'off'});
  const problem = make(document, 'p', {className: 'problem', id: 'kubohiroya-definitions-problem'});
  problem.setAttribute('role', 'alert');
  input.setAttribute('aria-describedby', problem.id);
  input.addEventListener('input', () => {
    problem.textContent = store.nameProblem(owner.id, kind, input.value, exceptId) === 'taken' ? texts.taken(input.value.trim()) : '';
  });
  const form = make(document, 'form', {noValidate: true},
    make(document, 'label', {}, texts.name, input), problem,
    ...(hasValue ? [make(document, 'label', {}, texts.value, content)] : []), ...extra,
    make(document, 'menu', {},
      make(document, 'button', {type: 'button', onclick: onCancel}, texts.cancel),
      make(document, 'button', {type: 'submit', className: 'main'}, texts.ok)));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const found = store.nameProblem(owner.id, kind, input.value, exceptId);
    if (!found) return onEntered({name: input.value, ...(hasValue ? {value: content.value} : {})});
    problem.textContent = found === 'empty' ? texts.empty : texts.taken(input.value.trim());
    input.focus();
  });
  dialog.show(title, form);
  input.select();
}

export const note = (document: Document, text: string) => make(document, 'p', {className: 'note'}, text);

const scopeChoice = (scope: DefinitionScope, texts: DefinitionTexts): Choice => scope === 'global' ?
  {value: scope, label: texts.everySprite, icon: 'all'} : {value: scope, label: texts.onlyThisSprite, icon: 'sprite'};

/** Words with their picture, kept on one line. */
const marked = (document: Document, {label, icon}: Omit<Choice, 'value'>) =>
  make(document, 'span', {className: 'marked'}, drawIcon(document, icon), label);

function radios(document: Document, label: string, name: string, choices: readonly Choice[], first = choices[0]?.value) {
  const inputs = choices.map(({value}) => make(document, 'input', {type: 'radio', name, value, checked: value === first}));
  return {
    element: make(document, 'fieldset', {}, make(document, 'legend', {}, label),
      ...inputs.map((input, index) => make(document, 'label', {}, input, marked(document, choices[index]!)))),
    value: () => inputs.find((input) => input.checked)?.value ?? ''
  };
}
