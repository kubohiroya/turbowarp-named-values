# States: design and development

English | [日本語](ja/states.md)

How the state of a project or sprite is taken and put back later: the rules, and how it is built. How to use it is in the [README](../README.md#saving-and-restoring-the-state). Everything here is implemented.

## The idea

The stage and each sprite are like a class whose objects can be saved. The stage is one object, a sprite is itself and its clones. Variables are the fields: all of them are saved, except those that are marked as transient.

## What is in a state

| In it | Not in it |
|---|---|
| Variables and lists of Scratch | Variables marked "Leave out of states", cloud variables |
| Position, direction, size, rotation style, visibility, dragging, layer | Where scripts are |
| Costume or backdrop, effects, volume, tempo | Playing sounds, pitch, speech bubbles, pen, video, timer |
| All clones of a sprite | Scope variables, waiting events, event receivers that a clone made, data of other extensions |

The author writes data of other extensions as text, and saves it next to the state.

## Rules

| Subject | Rule |
|---|---|
| Variables not in the state | Become 0 or an empty list. A value left from before would make every load different |
| Variables that were there when the state was taken, but without a value in it: it could not be saved, or the variable was marked | Stay, and their names are returned. A clone that comes back has the value of the sprite itself |
| Sprites not in the state | Stay as they are |
| Marked variables | Stay. A clone that comes back has the value of the sprite itself |
| A text that is not a state, a state of a newer version, too many clones | Change nothing. `the last state worked?` is false, and `problem with the last state` returns the reason |
| Something fails on the way, also in another extension | Everything is as it was, and the reason is returned. The clones that were there go on, with their scripts. Several blocks for the green flag are undone together |
| The state of a sprite that is not there | Is empty text. The same block returns the reason |
| Values that cannot be saved: functions, objects of other extensions, objects that contain themselves | The variable is not in the state, and its name is returned |
| Scripts of the stage and sprites themselves | Go on. The author decides what to stop |
| Clones | New ones are made, and then those of now are deleted, with their scripts. The new ones start with `when I come back as a clone`, not with "when I start as a clone" |
| Records while the project runs | One for each name. Recording again replaces it, and one that cannot be taken leaves the earlier one. They end with the green flag, when all stops, and when a project is loaded |
| Going back to a name without a record | Changes nothing. The same block returns the reason |
| Recording under the name of a prepared state | Records nothing. The same block returns the reason |
| The block for the green flag | Works before any script. Clones are made at the start of the first frame, so "when flag clicked" does not run in them |
| Several blocks for the green flag | All work. For the same sprite, the later one counts |
| Renaming a variable or sprite | Older states still work. Variables are found by id, sprites by the ids of their variables and by name |
| Renaming a costume | It is found by the id of its picture when the name is not there |
| Duplicating a sprite | The copy has the marks, too, and so does a sprite from a file |

## Format

```json
{"kind": "project-state", "version": 1, "targets": [{
  "name": "Cat", "isStage": false,
  "variables": {"life": 3}, "lists": {"bag": ["sword"]},
  "x": 0, "y": 0, "direction": 90, "size": 100, "visible": true, "draggable": false,
  "rotationStyle": "all around", "order": 0, "costume": "costume1", "costumeId": "id of the picture",
  "volume": 100, "effects": {"color": 0},
  "ids": {"variables": {"life": "id of the variable"}, "lists": {"bag": "id of the list"}},
  "clones": [{"variables": {"life": 1}, "x": 50}]
}]}
```

- An item of `clones` has what a sprite has, except `name`, `isStage`, `ids` and `clones`. The example is shortened.
- `order` is the layer among all sprites and clones, counted from 0 at the back.
- Numbers that JSON does not have are `{"$number": "Infinity"}`, arrays and objects are `{"$value": …}`.
- `version` goes up when older versions can no longer read the format.

## In the project

- Prepared states are [definitions](symbols.md) of the stage, of the kind `state`. `value` is the text of the state, and `use` is what it is of: `_project_`, `_stage_` or `sprite`.
- Names for records are definitions of the same kind. Their `use` is `_record_`, and their `value` is empty text: what was recorded is not in the project.
- The marks are in the `extensionStorage` of the sprite or stage that has the variables, as `transient`, an array of their ids.
- The VM saves an extension, with its settings, only when the project has a block of it. Marks and prepared states are lost when the project is saved without any.

## Code

| File | Part |
|---|---|
| `src/states.ts` | Taking and putting back states, and the marks. It works without an editor |
| `src/state-dialogs.ts` | The four dialogs, and the menu of a right-click on a variable |
| `src/state-texts.ts` | The words |

The VM has no event for a duplicated sprite, and follows a rename only in the menus of its own blocks. Both are found by comparing names at `BEFORE_EXECUTE`.

Variables, looks and layers are remembered before a state is put back. The clones of now are deleted only when all new ones are there, and do not count for the limit until then.

## Reasons

| Decision | Reason | Not chosen |
|---|---|---|
| Marking what is left out | A new variable cannot be forgotten | Choosing what is saved, in sets with names |
| A saved game is in a scope variable | It is not in a state, so states do not grow | Finding variables that hold a state, and leaving them out |
| The author writes the data of other extensions | The code shows what is saved | Extensions that exchange it by themselves |
| Scripts of sprites are not stopped | There is one rule, and stopping can be seen in the code | Stopping only sprites with a certain hat |
| Names for records are not prepared states | The name tells what ends with the flag, and a running project does not replace a prepared state | Recording over a prepared state until the flag |
| One block to go back | It does the same for both, so there is less to choose | Another block for records |
| No blocks that save in the browser | TurboWarp-Browser-Storage has them | The same blocks again |

## Not there yet

- Prepared states as documents whose changes can be read in Git
- Giving the state of one sprite to another
- Blocks for the difference of two states, or for one value of a state
