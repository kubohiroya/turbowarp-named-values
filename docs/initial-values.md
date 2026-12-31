# Initial values of variables: design and development

English | [日本語](ja/initial-values.md)

How variables and lists go back to an initial value with the green flag: the rules, and how it is built. How to use it is in the [README](../README.md#initial-values-of-variables). Everything here is implemented.

## Rules

| Subject | Rule |
|---|---|
| When | After the green flag was clicked and the clones are gone, before any script starts |
| What | Variables and lists of Scratch, only those ticked in the dialog. A new variable is not ticked |
| Cloud variables | Never, because that would delete a value shared with other people |
| Clones | Start with the values that the sprite has at that time, as in Scratch. Resetting "variables of this sprite" in a clone changes only that clone |
| Rename | The setting and the text on the block follow |
| Duplicating, exporting and importing a sprite | The setting goes along |
| Deleting a variable | It disappears from the block, and is back when the deletion is undone |
| Two blocks with settings | The first one found counts for each variable. OK in the dialog makes them one |
| Deleting the block | The variables of that sprite or stage are no longer reset |

## Values

- Typed text becomes a number only when Scratch would show that number in the same way: `10` is one, `010` and `1e3` are text.
- A list has one item on each line.
- Arrays, objects, text with line breaks and lists of more than 1,000 items cannot be edited in the dialog. **Current value** takes them as they are.
- Infinity and "not a number" are saved as text, because JSON does not have them.
- The project has a copy of the initial values, so a large list makes the file larger by that much.

## Saved format

The settings are in an `initialValues` block of the sprite or stage that has the variables. `values` in its `mutation` is JSON of this form:

```json
[{"id": "id of the variable", "name": "life", "type": "", "value": 3}, {"id": "…", "name": "bag", "type": "list", "value": ["sword"]}]
```

A variable is looked for by its id, then by name and type, because the VM gives the variables of a duplicated sprite new ids. In the first frame after the project changed, the saved ids and names are brought up to date.

## Implementation

| File | Role |
|---|---|
| `src/initial-values.ts` | The saved format, finding the variables, and resetting them. It works without an editor |
| `src/initial-value-editor.ts` | The text and the pencil on the block, the menus of variables, and saving with undo |
| `src/initial-value-dialog.ts` | The dialog, and the short text for the block |
| `src/initial-value-texts.ts` | The words |
| `src/extend-block.ts` | Extends block definitions of the editor. Scope variables use it, too |

The values are reset at `PROJECT_START` of the VM, which comes after it deleted the clones and before it starts the scripts of the green flag.

## Reasons

| Decision | Reason | Not chosen |
|---|---|---|
| The settings are in a block | The VM does not save an extension, nor what it stores, when the project has no block of it. And it does not copy what extensions store when it duplicates a sprite | Only the storage of the extension |
| A dialog sets them, and places the block | All are set in one place, and nothing has to be connected | A block for each variable: no less work than `set [score] to 0` |
| Before any script | The order in which scripts of the green flag run does not matter | A block below the green flag |
| Only what is ticked | A value to keep, such as a high score, is not lost by surprise | Resetting all variables, or ticking new ones |

## Not in the first version

- Choosing a constant or symbol as the initial value
- Showing and changing them in the Properties panel of TurboWarp Plus Editor
