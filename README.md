# TurboWarp-Named-Values

<img src="assets/block-icon.svg" alt="" width="48" height="48">

English | [日本語](README.ja.md)

A TurboWarp extension that gives names to constants and choices, for use anywhere in a project. It also has variables that exist only inside a scope, events with data, and blocks that save and restore the state of the project.

**User guide:** [English](https://kubohiroya.github.io/turbowarp-named-values/) | [日本語](https://kubohiroya.github.io/turbowarp-named-values/ja/)

## Runnable sample

[**Open the demo in TurboWarp Plus Editor**](https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=en&project_url=https%3A%2F%2Fkubohiroya.github.io%2Fturbowarp-named-values%2Fsamples%2Fchoose-direction.sb3) · [Download the SB3](https://kubohiroya.github.io/turbowarp-named-values/samples/choose-direction.sb3)

Click the green flag. `heading` shows `east`, `choices` shows `4`, and `last choice` shows `west`. See [`samples/README.md`](samples/README.md) for the sources.

[**Open "Save and load"**](https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=en&project_url=https%3A%2F%2Fkubohiroya.github.io%2Fturbowarp-named-values%2Fsamples%2Fsave-and-load.sb3) · [Download SB3](https://kubohiroya.github.io/turbowarp-named-values/samples/save-and-load.sb3)

Space adds points, an item and a star, S saves, and L loads. The green flag starts again and keeps `best score`.

## What it does

- Define a [constant](#constants) once, in a dialog of the editor, and use it anywhere in the project.
- Define a set of choices by splitting text, or a constant, at a separator.
- Pick one choice from a menu, so scripts need no typed copies of the value.
- Check whether a value is one of the choices, count them, or take one by position.
- Declare which set of choices a variable takes its values from.
- Use [scope variables](#scope-variables): variables that exist only inside one block of a script, so nothing else can change them.
- Make [symbols](#symbols) in a dialog of the editor. Two never mix, also with the same name.
- Send [events](#events) with data to other sprites, which handle them in order
- Take the whole [state](#saving-and-restoring-the-state) of the project or a sprite, to start again or to save and load a game
- Declare the shape of the items of a list with a schema of [Named Functions](https://github.com/kubohiroya/turbowarp-named-functions) (0.20.0 or later), for the list table of TurboWarp Plus Editor.
- Put arrays and objects in lists and variables as they are, instead of as JSON text.
- See every constant with its value, beside the variables, in the Properties panel of TurboWarp Plus Editor.

## Requirements and safety

- TurboWarp Desktop or TurboWarp Web with custom extensions

> [!IMPORTANT]
> This extension must run unsandboxed because it reads the definition blocks of the project through the VM runtime.
> Load only extensions from a source you trust.

## Installation

1. Download [`dist/turbowarp-named-values.js`](dist/turbowarp-named-values.js?raw=1).
2. Open **Extensions** in TurboWarp.
3. Load the file as a **Custom Extension**.
4. Enable **Run extension without sandbox**.

To use the npm package, pin an exact version:

```bash
pnpm add --save-exact @kubohiroya/turbowarp-named-values@0.11.5
```

## Quick start

```text
define choices [direction] as [north,east,south,west] split by [,]
value of (heading) is one of [direction]

when green flag clicked
set [heading] to ([direction: east])
if <(heading) is one of [direction]?> then
```

## How definitions work

| Case | Behavior |
|---|---|
| Where a definition block is placed | Anywhere, attached to a script or not. It is read, not run, and holds for the whole project. |
| Values of a definition | Typed text, a `constant` or `named constant` block, or the `function [FUNCTION]` block of [Named Functions](https://github.com/kubohiroya/turbowarp-named-functions) 0.17.0 or later. A named constant that holds a function can be plugged into the blocks that call one. A definition with any other reporter, or named constants that refer to each other in a circle, has no value. |
| Two definition blocks with the same name | One is used: the first found, looking at the stage and then the sprites. |
| A constant, set or choice that no longer exists | Reporters return empty text, the count is 0, and the check is false. |
| Renaming a definition block | Blocks that chose the old name keep it. Choose the new name in their menus. |
| A choice picked from the menu | Saved by its name and value. When that value is edited out of the set, the block returns empty text. |
| A declared variable | The declaration records the choices. It does not stop scripts from setting another value; use `is one of` to check. |
| A declared list | The declaration records the schema of one item, for the list table of TurboWarp Plus Editor. It does not stop scripts from adding other items. Without Named Functions the schema is not read. If a list is declared twice, the first declaration in the same sprite counts. |
| Constants and choices | Plain text, so they work with every other block, and in lists and saved projects. |

## How a list holds arrays and objects

A list can hold arrays and objects in two ways. Choose one for each list.

| Held as | An item is | Use it |
|---|---|---|
| JSON text (also without the block) | text such as `{"score":10}` | Usually. It is only text, so every block can use it |
| values | the object or array itself | For very many items, or to tell text that starts with `{` from an object |

```text
hold the items of [players] as [values]

when green flag clicked
add (value of JSON [{"name":"A","score":10}]) to [players]
```

- Adding the text `{"score":10}` to a list that holds values adds text. Use `value of JSON [TEXT]` to add a value.
- Blocks that need text, such as `join`, `=` and `contains`, use the JSON of a value. Objects with their keys in another order are not equal.
- A value cannot be changed in part. Replace it with a new one, because clones and other lists share it.
- `value of JSON [TEXT]` returns empty text for text that is not JSON, and for a whole number too large to keep all its digits.
- The block that chooses does not change the items that are already in the list.
- Where this extension is missing, blocks use the text `[object Object]` for a value.

## Constants

1. Press **Make a Constant** in the palette and enter its name, value and scope.
2. Choose it in the menu of `constant [CONSTANT]`. **Manage Constants** changes the name and the value, for every block that uses it.

There are also **named constants**, which a block defines. Use them only for what the others cannot hold, such as a function or another constant. They are referred to by name, so a rename means choosing again, and of two with the same name only one is used. Existing projects keep working.

[Which constant to use](docs/symbols.md#which-constant-to-use-policy) has the details.

## Symbols

A symbol is a value that stands only for itself, to mark a kind of event or a state. Unlike text, two symbols that were made separately are never equal, also with the same name.

1. Press **Make a Symbol** in the palette and choose its name, use and scope: for all sprites, or for this sprite only.
2. In the menu of `symbol [SYMBOL]`, choose the stage or sprite that defines it, then the symbol.

- After a rename, the blocks and kept values still work. Rename and delete under **Manage Symbols**.
- Duplicating a sprite makes new symbols for those of this sprite only. Those for all sprites are shared.
- Symbols and constants are saved only while the project has at least one block of this extension.

The saved format, the use from other extensions and the reasons for the design are in [Symbols and definitions](docs/symbols.md).

## Events

An event tells scripts of other sprites that something happened, with data. Unlike with the messages of Scratch, none is lost when they follow each other quickly, and nothing is restarted while it is being handled.

```text
Stage:
  when green flag clicked
  parse JSON [{"score":80}] as [info]
  send event [score changed] with data [info]

Sprite:
  when event [score changed] arrives, up to [1] at once
    say ([score] of the received event) for (2) seconds
```

1. Press **Make an Event** in the palette, and name it. An event is a [symbol](#symbols) whose use is "event".
2. Put `when event [EVENT] arrives` into the sprite that receives it, with what to do inside. It needs no green flag.
3. Send it with `send event [EVENT] with data [DATA]`. It reaches the receivers of all sprites, clones and the stage.

- `[DATA]` is the name of a value of [Structured Data](https://github.com/kubohiroya/turbowarp-structured-data) (0.19.0 or later). Leave it empty for an event without data. The data is not turned into text, so a large one is fast, too.
- In a receiver, the blocks of Structured Data also read the event under the name `@event`, with the data at `$.detail`. A receiver cannot change it.
- An event that arrives while another is handled waits for its turn. Raise the number in `up to [LIMIT] at once` to handle some side by side.
- `send event` goes on at once. Only when 256 events wait for one receiver does it wait for a place. `send event … and wait` waits until all receivers are done.
- `make [FUNCTION] receiver [NAME] of event [EVENT]` adds a receiver while the project runs. Plug in a function or an anonymous function of [Named Functions](https://github.com/kubohiroya/turbowarp-named-functions). Its first argument is the event: if that is called `event`, read it with `function argument [event.detail.score]`. Named Functions 0.30.0 or later is needed.
- When an event could not be sent, `last event error` says why.

The details are in [Events: design and development](docs/events.md).

## Saving and restoring the state

Get the **state** of the whole project, the stage or a sprite as one text, and put it back later. It has variables and lists, position, direction, size, costume, visibility, effects, volume and layers. The state of a sprite also has all its clones.

**Variables that are left out.** Right-click a variable that should stay, such as a best score, and choose **Leave out of states**. **Variables Not in States** in the palette does the same. All other variables and lists of Scratch are in every state.

**Start again, and keep the best score.**

1. Bring the project to its start, press **Prepare the Current State** in the palette, and call it "start".
2. Put this one block anywhere. It connects to nothing, and works before any script starts.

```text
each time the green flag is clicked, first go back to [start]
```

After you edit positions or values, press **Replace with the current state** in **Manage States**.

**Save and load.** Keep the saved game in a [scope variable](#scope-variables), which is never in a state. [TurboWarp-Browser-Storage](https://github.com/kubohiroya/turbowarp-browser-storage) keeps it in the browser.

```text
when [s] key pressed
  scope [saved game]
    set [saved game] to (state of [the whole project])
    save value [saved game] in storage [save] as [slot 1]

when [l] key pressed
  scope [saved game]
    set [saved game] to (value of [slot 1] in storage [save])
    go back to state [saved game]
```

In a variable of Scratch, the next save would have the one before in it, and each would be larger. If you use one, always choose **Leave out of states** for it.

**Record a state on the way, and go back.** For a state that is only needed while the project runs, such as a checkpoint, press **Make a Name for a Record** in the palette. Any script can use the name.

```text
when I receive [checkpoint reached]
  record the state of [the whole project] as [at the gate]

when I receive [failed]
  if <[at the gate] is recorded?> then
    go back to [at the gate]
```

Recording again replaces the record. Records end with the green flag or when all stops, and are saved neither in the project nor in the browser.

**What happens then.**

- Clones that come back start with `when I come back as a clone`, not with "when I start as a clone". Without that block they do nothing. Event receivers that a clone made for itself, and its key of Clones, do not come back, so make them again there.
- The scripts of the stage and the sprites themselves go on. To continue from a scene, broadcast a message after going back, and use "stop other scripts in sprite" where it is received.
- `the last state worked?` tells whether it was put back, for example to start a new game when it was not. It is also true when only some of it did not match.
- Variables that are not in the state become 0 or empty. `problem with the last state` tells which.
- A variable whose value could not be saved, such as an object of another extension, stays as it is. The same block tells which.
- A text that is not a state changes nothing. When putting back a state fails on the way, everything stays as it was.

**Named data, too.** Data of [Structured Data](https://github.com/kubohiroya/turbowarp-structured-data) is not in a state. Keep `to JSON [bag]` in another scope variable and save it, and read it with `parse JSON […] as [bag]` when you load.

The details are in [States: design and development](docs/states.md).

## Scope variables

A `scope` block has variables that exist only inside it. Use them for values that one script needs while it works.

```text
scope [total] = [0] [count] = [0] (+)(-)
  repeat (10)
    change [count] by (1)
    change [total] by (count)
  say (total)
```

- **+** adds a variable. **-** removes the last one. To remove another, right-click the block, or hold a finger on it. Click a name to change it: the blocks that use the variable follow.
- The menus of the other blocks have only the variables of the scopes around them. With the same name in two scopes, the inner one is meant.
- Every run has its own values: two scripts at the same time, every clone, and every call of a custom block, also when it calls itself.
- A custom block that is called from inside a scope cannot see its variables. Pass the values as inputs.
- First values are worked out outside the scope, so `[x] = (x)` takes the `x` of the scope around it.
- A block without a scope that has its variable gets a dashed yellow frame. When a script reaches it, that script stops, and the console of the browser says why.
- An anonymous function of [Named Functions](https://github.com/kubohiroya/turbowarp-named-functions) can read the variables around it. It has the values from when the function was made, also after they change or the scope has ended. It cannot change them: such a block gets the yellow frame too. For a value that changes inside, put a scope in the function. This needs Named Functions 0.29.0 or later.

| Value | Use |
|---|---|
| Needed only while one script works | Scope variable |
| Kept by a sprite, or shared by the project | Variable of Scratch. Saved and restored together as a [state](#saving-and-restoring-the-state) |
| Never changes | [Constant](#constants) |

The details are in [Scope variables: design](docs/scopes.md).

## Block reference

This section is generated from [`src/block-definitions.json`](src/block-definitions.json). Do not edit it by hand.

<!-- BEGIN GENERATED BLOCKS -->

### `constant [CONSTANT]`

Returns the value of a constant made in the editor, or empty text when it is not defined. It keeps its constant after a rename, and constants with the same name in different sprites do not mix.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `symbolConstant` |
| `CONSTANT` | String, menu |

### `symbol [SYMBOL]`

Returns a value that stands for a symbol made in the editor. It equals the value of the same symbol only, also after a rename, and never that of another symbol with the same name.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `symbol` |
| `SYMBOL` | String, menu |

### `name of symbol [VALUE]`

Returns the name that a symbol has now, or empty text when the value is not a symbol or the symbol is not defined.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `symbolName` |
| `VALUE` | String, default: empty text |

### `scope`

Runs the blocks inside it once, with variables of its own. The + and - on the block set how many there are; each has a name and a first value, which is worked out outside the scope. Nothing else can read or change them: not another script, not another clone, not a custom block called from inside. They are gone after the block.

| Property | Value |
|---|---|
| Type | Loop |
| Opcode | `scope` |

### `[NAME]`

Returns the value of a variable of a scope around this block. The menu has the variables that can be used in that place. With the same name in two scopes, the inner one is meant. Without a scope that has the variable, the block is marked and the script stops.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `scopeVariable` |
| `NAME` | String, menu |

### `set [NAME] to [VALUE]`

Sets a variable of a scope around this block.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `setScopeVariable` |
| `NAME` | String, menu |
| `VALUE` | String, default: `0` |

### `change [NAME] by [VALUE]`

Adds a number to a variable of a scope around this block.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `changeScopeVariable` |
| `NAME` | String, menu |
| `VALUE` | Number, default: `1` |

### `each time the green flag is clicked, first go back to [STATE]`

With every green flag, puts back a prepared state before any script starts. It connects to nothing, and works in any sprite or the stage. A click on the block does it at once.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `restoreAtFlag` |
| `STATE` | String, menu |

### `go back to [STATE]`

Puts back a state that was prepared in the editor with "Prepare the Current State", or one that `record the state of` took. Without a record it changes nothing.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `restorePrepared` |
| `STATE` | String, menu |

### `state of [WHO]`

Returns the present state of the whole project, the stage, or a sprite with its clones, as one text: variables and lists, position and looks. Variables that were marked to be left out are not in it. Keep the text in a scope variable, and save it with TurboWarp-Browser-Storage.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `captureState` |
| `WHO` | String, menu |

### `go back to state [TEXT]`

Puts back a state that `state of` returned. The clones are made again. The scripts of the stage and sprites go on; only those of the old clones end. Variables that are not in the state become 0 or empty. A text that is not a state changes nothing.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `restoreState` |
| `TEXT` | String, default: empty text |

### `when I come back as a clone`

Starts in each clone that a state brought back, in place of "when I start as a clone", after its variables and looks came back.

| Property | Value |
|---|---|
| Type | Event |
| Opcode | `whenCloneRestored` |

### `record the state of [WHO] as [STATE]`

Records the present state under a name, so that any script can go back to it with `go back to [STATE]`. Recording again replaces it. Records end with the green flag or when all stops, and are not saved in the project.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `recordState` |
| `WHO` | String, menu |
| `STATE` | String, menu |

### `[STATE] is recorded?`

Tells whether a state was recorded under the name since the project started.

| Property | Value |
|---|---|
| Type | Boolean |
| Opcode | `isRecorded` |
| `STATE` | String, menu |

### `the last state worked?`

Tells whether the last state was taken, recorded or put back. It is also true when some of it did not match: `problem with the last state` then has the names. When it is false, nothing was changed. After the green flag it tells about all blocks that ran for the flag: one that failed makes it false.

| Property | Value |
|---|---|
| Type | Boolean |
| Opcode | `didLastState` |

### `problem with the last state`

Tells why the last state was not taken or put back, or what of it did not match. Empty when all went well.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `lastStateProblem` |

### `when event [EVENT] arrives, up to [LIMIT] at once`

Runs the blocks inside it once for each event of this kind, in the order the events were sent. It works wherever it is placed, without a green flag, in every sprite, clone and the stage. An event that arrives while LIMIT others are handled waits for its turn: nothing is restarted or lost. `stop this script` ends only the event that is handled.

| Property | Value |
|---|---|
| Type | Loop |
| Opcode | `whenEvent` |
| `EVENT` | String, menu |
| `LIMIT` | Number, default: `1` |

### `[PATH] of the received event`

Returns a part of the data that came with the event that this script handles, such as `score` or `items[0].name`. An empty PATH is all the data. It returns empty text for what is not there. With Structured Data, its blocks read the whole event under the name `@event`.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `eventData` |
| `PATH` | String, default: `score` |

### `keep the received event as [NAME]`

Stores the event as named data of Structured Data, for use after it was handled or in other scripts. The data is at `$.detail`.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `keepEvent` |
| `NAME` | String, default: `received` |

### `send event [EVENT] with data [DATA]`

Sends an event to every sprite, clone and the stage. DATA is the name of structured data of this sprite, or empty for an event without data. Receivers get the same data, not a copy as text, and cannot change it. The script goes on at once, unless 256 events already wait for one of the receivers; then it waits until there is a place.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `sendEvent` |
| `EVENT` | String, menu |
| `DATA` | String, default: empty text |

### `send event [EVENT] with data [DATA] and wait`

Sends an event as `send event` does, and waits until all receivers are done with it. When a receiver would in turn wait for this script, the event is not sent, and `last event error` tells so.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `sendEventAndWait` |
| `EVENT` | String, menu |
| `DATA` | String, default: empty text |

### `make [FUNCTION] receiver [NAME] of event [EVENT] [TIMES], up to [LIMIT] at once`

Adds a function of Named Functions as a receiver while the project runs. It gets the event as its first argument, with the data in `detail`. A receiver of this sprite or clone with the same name for the same event is replaced. It stays until it is removed, the clone is deleted or the project stops.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `addEventHandler` |
| `EVENT` | String, menu |
| `NAME` | String, default: `receiver 1` |
| `FUNCTION` | String, default: empty text |
| `TIMES` | String, menu |
| `LIMIT` | Number, default: `1` |

### `remove receiver [NAME] of event [EVENT]`

Removes a receiver that this sprite or clone added. Events that it has not started on are dropped.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `removeEventHandler` |
| `EVENT` | String, menu |
| `NAME` | String, default: `receiver 1` |

### `last event error`

Returns why the last event block or added function failed, or empty text after an event block that worked. Read it right after the block to check. In `try` of Named Functions, an event block that fails goes to `if it fails` instead.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `lastEventError` |

### `define choices [NAME] as [TEXT] split by [SEPARATOR]`

Gives a set of values (an enum) a name. The definition is read, not run. Choices are trimmed; empty and repeated ones are left out. TEXT and SEPARATOR are typed text or a constant.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `defineChoices` |
| `NAME` | String, default: `direction` |
| `TEXT` | String, default: `north,east,south,west` |
| `SEPARATOR` | String, default: `,` |

### `value of [VARIABLE] is one of [CHOICES]`

Declares that a variable takes its values from a set of choices. Put the variable's own block in VARIABLE. The declaration is read, not run, and does not stop the variable from taking another value.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `declareVariable` |
| `VARIABLE` | String, default: `variable` |
| `CHOICES` | String, menu |

### `each item of [LIST] follows schema [SCHEMA]`

Declares the shape of the items of a list. Put the list's own block in LIST. SCHEMA is the name of a `define schema` block of Named Functions, optionally pinned as Name@1.0.0, or JSON Schema text; typed text or a constant. The declaration is read, not run, and does not stop the list from taking other items. TurboWarp Plus Editor uses it when it shows the list as a table.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `declareList` |
| `LIST` | String, default: `list` |
| `SCHEMA` | String, default: `Player` |

### `hold the items of [LIST] as [STORAGE]`

Says how a list holds objects and arrays. Put the list's own block in LIST. As `JSON text`, which is also what a list without this block uses, an item is text such as {"score":10}. As `values`, an item is the object or array itself, and text is only ever text. The block is read, not run. It does not change the items that are already there; TurboWarp Plus Editor follows it when it edits the list as a table.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `holdList` |
| `LIST` | String, default: `list` |
| `STORAGE` | String, menu |

### `[CHOICE]`

Returns one value of a set of choices, picked from the menu. Returns empty text when the set no longer has it.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `choice` |
| `CHOICE` | String, menu |

### `[VALUE] is one of [CHOICES]?`

Reports whether a value is in a set of choices. Like the = block, it ignores case.

| Property | Value |
|---|---|
| Type | Boolean |
| Opcode | `isChoice` |
| `VALUE` | String, default: `north` |
| `CHOICES` | String, menu |

### `item [INDEX] of [CHOICES]`

Returns the choice at a position counted from 1, or empty text outside the set.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `choiceAt` |
| `INDEX` | Number, default: `1` |
| `CHOICES` | String, menu |

### `number of choices in [CHOICES]`

Returns how many choices a set has, or 0 when it has no definition.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `choiceCount` |
| `CHOICES` | String, menu |

### `value of JSON [TEXT]`

Returns the object, array or other value that JSON text stands for, to put it in a list or a variable as it is. Where a block needs text, the value is its JSON again. Returns empty text when TEXT is not JSON, or has a whole number too large to keep all its digits.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `jsonValue` |
| `TEXT` | String, default: `{"name":"A","score":10}` |

### `define named constant [NAME] as [VALUE]`

Gives one value a name. Use it only for what a constant made in the editor cannot hold: the `function` block of Named Functions, or another constant. The definition is read, not run: it holds for the whole project, wherever the block is placed. NAME is typed text.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `defineConstant` |
| `NAME` | String, default: `max players` |
| `VALUE` | String, default: `5` |

### `named constant [NAME]`

Returns the value of a named constant, or empty text when it has no definition.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `constant` |
| `NAME` | String, menu |

<!-- END GENERATED BLOCKS -->

## Development

```bash
pnpm install
pnpm run check         # types, lint, unit tests, docs, build, package contents, samples
pnpm run test:browser  # the built extension in a headless browser with the real VM
```

Commit the regenerated `dist/`, `lib-module/` and `samples/*.sb3` with a source change.

## License

[MPL-2.0](LICENSE)
