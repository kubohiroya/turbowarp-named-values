import { Dialog, make, note } from './definition-dialogs.js';
import { canReset, variableOf } from './initial-values.js';
/** More lines than this are slow to show and to edit. */
const MOST_LINES = 1000;
const SHOWN = 4;
const isText = (value) => (typeof value !== 'object' || value === null) && !/[\r\n]/.test(String(value));
const asText = (value) => {
    if (typeof value !== 'object' || value === null)
        return String(value);
    try {
        return JSON.stringify(value);
    }
    catch {
        return Object.prototype.toString.call(value);
    }
};
/** What was typed. Only what a number looks like in Scratch is one, so `010` and `1e3` stay as they are. */
export const typedValue = (text) => {
    const number = Number(text);
    return Number.isFinite(number) && String(number) === text ? number : text;
};
/** Whether the text of the field gives the same value back. A list with one empty text looks like one without items. */
const canType = (value) => Array.isArray(value)
    ? value.length <= MOST_LINES && value.every(isText) && !(value.length === 1 && value[0] === '') : isText(value);
const short = (text) => {
    const letters = [...text];
    return letters.length > 12 ? `${letters.slice(0, 12).join('')}…` : text;
};
/** The values as the block shows them. */
export function describeValues(target, entries, texts) {
    const all = entries.flatMap((entry) => {
        const variable = variableOf(target, entry);
        if (!variable)
            return [];
        const { value } = entry;
        return [texts.pair(short(variable.name), entry.type === 'list' && Array.isArray(value) ?
                (value.length ? texts.items(value.length) : texts.noItems) : value === '' ? texts.noText : short(asText(value)))];
    });
    if (!all.length)
        return texts.none;
    return [...all.slice(0, SHOWN), ...(all.length > SHOWN ? [texts.more(all.length - SHOWN)] : [])].join(texts.and);
}
export function openInitialValues({ document, texts, groups, chosen, onDone }) {
    const dialog = new Dialog(document);
    const rows = groups.map(({ target, values }) => ({
        target,
        rows: Object.values(target.variables).filter(canReset)
            .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name))
            .map((variable) => row(document, texts, variable, values.has(variable), values.get(variable)))
    }));
    const hasCloud = groups.some(({ target }) => Object.values(target.variables).some((variable) => variable?.isCloud));
    const form = make(document, 'form', { noValidate: true, className: 'initial-values' }, note(document, texts.explain), ...rows.flatMap(({ target, rows: own }) => [
        make(document, 'h3', {}, target.isStage ? texts.everySprite : texts.onlySprite(target.getName())),
        ...(own.length ? own.map(({ element }) => element) : [note(document, texts.noVariables)])
    ]), ...(hasCloud ? [note(document, texts.cloud)] : []), make(document, 'menu', {}, make(document, 'button', { type: 'button', onclick: () => dialog.close() }, texts.cancel), make(document, 'button', { type: 'submit', className: 'main' }, texts.ok)));
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const entered = rows.map(({ target, rows: own }) => ({ target, entries: own.flatMap(({ entry }) => entry()) }));
        dialog.close();
        onDone(entered);
    });
    dialog.show(texts.title, form);
    rows.flatMap(({ rows: own }) => own).find(({ id }) => id === chosen)?.choose();
}
function row(document, texts, variable, saved, initial) {
    const { id, name, type } = variable;
    const now = () => Array.isArray(variable.value) ? [...variable.value] : variable.value;
    let value = saved ? initial : now();
    let typed = false;
    const check = make(document, 'input', { type: 'checkbox', checked: saved });
    const input = type === 'list' ? make(document, 'textarea', { rows: 2, placeholder: texts.emptyList }) :
        make(document, 'input', { type: 'text', autocomplete: 'off' });
    input.setAttribute('aria-label', texts.valueOf(name));
    const use = make(document, 'button', { type: 'button', title: texts.useCurrent }, texts.current);
    const fill = () => {
        typed = false;
        const lines = Array.isArray(value) ? value : [value];
        input.value = lines.slice(0, MOST_LINES).map(asText).join('\n') + (lines.length > MOST_LINES ? '\n…' : '');
        input.readOnly = !canType(value);
        input.title = input.readOnly ? texts.notText : '';
    };
    const enable = () => {
        input.disabled = use.disabled = !check.checked;
    };
    check.addEventListener('change', enable);
    input.addEventListener('input', () => {
        typed = true;
    });
    use.addEventListener('click', () => {
        value = now();
        fill();
    });
    fill();
    enable();
    return {
        id,
        element: make(document, 'div', { className: 'row' }, make(document, 'label', {}, check, make(document, 'span', {}, name, ...(type === 'list' ? [' ', make(document, 'small', {}, texts.list)] : []))), input, use),
        choose() {
            check.checked = true;
            enable();
            input.scrollIntoView({ block: 'center' });
            input.focus();
            input.select();
        },
        entry() {
            if (!check.checked)
                return [];
            if (typed)
                value = type !== 'list' ? typedValue(input.value) : input.value === '' ? [] : input.value.replace(/\n$/, '').split('\n').map(typedValue);
            return [{ id, name, type, value }];
        }
    };
}
