# Symbols and definitions: design and developer reference

English | [日本語](ja/symbols.md)

For people who extend the editor or make new blocks that use symbols. To only use them, the [README](../README.md#symbols) is enough.

Each part of this document is one of these:

- **Implemented**: in the code and tests of this repository.
- **Planned**: a design only. There is no code, and it can change.

## 1. What a symbol is

A symbol is a value that means only itself. It has no content. Use it to mark a kind of event, a state or a role.

When text is the mark, two sprites can pick the same text by accident. Symbols are told apart by a unique id, so two that were made separately are different, also with the same name.

### Definitions, the shared idea

A symbol is one kind of definition. A definition has five parts:

| Part | Meaning |
|---|---|
| Unique id | The definition itself. Blocks and values refer to this |
| Name | What people see. Changing it breaks no reference |
| Owner | The stage or sprite that was edited when it was made |
| Scope | For all sprites (`global`), or for this sprite only (`sprite`) |
| Content | Depends on the kind |

| Kind | Content | State |
|---|---|---|
| Symbol | None | Implemented |
| Event | None. It is a symbol whose use is "event" | Implemented. [Events](events.md) has the blocks that send and receive |
| Constant | A value that does not change (text) | Implemented |
| Choices | A row of values | Made with definition blocks today. Making them in a dialog is planned |
| Variable | A value that changes | Still the variables of Scratch. Choosing across sprites is planned. [Scope variables](scopes.md) are not definitions in this sense: their block is the definition |
| Function | Blocks | Still the definitions of Named Functions |

A variable or function is not "a symbol that holds a value or blocks". All of them are definitions, and only the content differs. The dialogs, the check for a repeated name, the menu by owner, renaming and what happens on duplication do not depend on the kind, so they are shared parts.

### Which constant to use (policy)

There are two ways to make a constant. **A constant made in the editor, which is referred to by id like a symbol, is the standard one.** Use a named constant only for what the other cannot hold.

| | Constant | Named constant |
|---|---|---|
| Made with | The **Make a Constant** dialog | The `define named constant [NAME] as [VALUE]` block |
| Referred to by | Unique id. A rename breaks nothing | Name. After a rename it must be chosen again |
| The same name twice | Two constants, if their owners differ | Only the first one found is used |
| Scope | All sprites, or this sprite only | Always the whole project |
| Values | Text | Text, another constant, or a function of Named Functions |

| For | Use |
|---|---|
| A fixed value, such as a number or text | Constant |
| A mark that is only told apart, with no meaningful value | Symbol |
| A function, or something that takes over the value of another constant | Named constant |

Rules for authors:

- Use constants wherever they can do the job in new projects, samples, lessons and documents.
- New blocks and extensions take a constant or have a menu of symbols, not a typed name. Do not make anything that works with named constants only.
- The palette has constants first and named constants last, under a line that tells when to use them.
- Named constants are not removed. Existing projects keep working, and nothing is converted by itself.

## 2. Behavior (implemented)

This section describes symbols. Constants follow the same rules, except for [these](#only-for-constants).

### Making, changing and deleting

- Done in the dialogs that the **Make a Symbol** and **Manage Symbols** buttons of the palette open. No block defines a symbol.
- A new symbol gets a name, a use (general or event) and a scope. The scope starts as "For all sprites". On the stage there is no choice: a symbol of the stage is always for all sprites.
- The use and the scope cannot be changed later.
- A name must be unique **only within one owner**. Spaces around it are removed. Upper and lower case differ.
- Deleting a symbol that blocks use tells how many and asks first. The blocks stay and show `⚠ name (not defined)`.

### Choosing

- The first level lists "For this sprite only", the stage and each sprite. The second lists the symbols defined there. Places without symbols are left out. With only one place, the menu is an ordinary one.
- The block then shows `Scoreboard: scoreChanged`, or only the name when the edited sprite is the owner.
- Symbols that are only for another sprite are not offered.
- Where the editor cannot show two levels, the menu has one, with items like `Scoreboard: scoreChanged`. What is saved is the same.

### Words and icons

The dialogs and the menu by owner have the same icon beside each word. The word is never left out. New screens should use `drawIcon` of `src/icons.ts` too, with the same pairs.

| English | Japanese | Icon (`IconName`) |
|---|---|---|
| General | 一般 | Tag (`general`) |
| Event | イベント | Flash (`event`) |
| For all sprites | すべて | Several figures (`all`). In the menu by owner, other sprites have it too |
| For this sprite only | このスプライトのみ | One figure (`sprite`) |
| Stage | ステージ | Screen (`stage`) |
| Not defined | 定義なし | Warning triangle (`missing`) |

The one-level menu and the text on a block are the ordinary dropdown of the editor, so they have words only.

### The value in scripts

- `symbol [SYMBOL]` returns the text `{"$symbol":"<unique id>"}`. It can be kept in variables and lists and compared with `=`.
- The name is not in the value, so a kept value stays equal after a rename.
- The value is the same without a definition. Only `name of symbol [VALUE]` becomes empty text.
- Clones use the same symbols as their sprite.
- No block makes a symbol while the project runs. Use a UUID for a unique value of the moment.

### Only for constants

- A new constant also gets a value. It has no use. **Manage Constants** changes the name and the value, for every block that uses it.
- `constant [CONSTANT]` returns the value itself, or empty text without a definition.
- It also works in `[TEXT]` and `[SEPARATOR]` of choices, in the schema of a list and in `[VALUE]` of a named constant.
- **Define on the stage** asks for the value of a constant that is not defined. For the same reason, a sprite from another project does not bring back constants that it lacks. They show `⚠`.
- Symbols and constants are different kinds, so one owner can have both under one name.

### When sprites and blocks move

| Action | For this sprite only | For all sprites |
|---|---|---|
| Duplicate a sprite | The duplicate gets one with a new id, and only its blocks are changed to it | The original is shared |
| Add the same sprite file twice | The later one gets a new id | The one that is there is shared, and the later definition is dropped |
| Move blocks to another sprite | They use its own one with the same name and use (for constants, also the same value). If there is none, it is made | No change |
| Add a sprite from another project | Comes with the sprite | What the sprite defines comes with it. What was defined elsewhere is made on the stage under the same id |
| Delete the owner | Goes with it | Blocks that use it show `⚠`. **Define on the stage** in **Manage Symbols** brings it back under the same id |

If a name is taken where one is made, it gets a number, such as `start2`.

## 3. Saved format (implemented)

Definitions are in the `extensionStorage` of their owner, global ones too, not on the stage.

```json
{
  "kubohiroyanamedvalues": {
    "version": 1,
    "definitions": [
      {"id": "6f0c…", "kind": "symbol", "name": "scoreChanged", "scope": "global", "use": "event"},
      {"id": "c4a1…", "kind": "constant", "name": "maxPlayers", "scope": "global", "use": "general", "value": "5"}
    ]
  }
}
```

- Only kinds with a value have `value`.
- Items that cannot be read and unknown keys are kept.
- The menu of a block saves `<unique id>:<name>`. Only the id has a meaning. The name is there to tell what it was when the definition is gone.

> [!WARNING]
> The VM saves `extensionStorage` **only when the project has a block of that extension**. If only blocks of another extension use symbols, and there is no block of Named Values, the definitions are lost on saving. So the blocks for events are in this extension ([section 7](#7-planned-and-undecided)).

## 4. Making blocks that use symbols

Another extension uses the port on the VM's runtime:

```js
const port = runtime[Symbol.for('@kubohiroya/turbowarp-named-values/symbols/v1')];
```

| Function | Purpose |
|---|---|
| `registerMenu({opcode, field, use})` | Declares a menu that holds a symbol. `opcode` is the one in the project, with the extension id. Without `use`, any use |
| `menuItems(targetId, use)` | The items, `{text, value}[]`. Empty without definitions |
| `resolve(value)` | The definition for a value of a menu or of a script, or `undefined`. Does not look at who asks |
| `resolveFor(value, {callerTargetId, use})` | The same, when a script of that sprite, clone or stage may use it for `use`. Without `use`, for any. Since 0.11.0 |
| `valueOf(id)` | The value in scripts |
| `onChange(listener)` | Calls back when definitions change. Returns a function that stops it |

`resolve` returns `{id, kind, name, scope, use, ownerId, ownerName}`. `ownerName` is `undefined` for the stage.

**Use `resolveFor` in blocks.** The menu offers only what the sprite may use, but a value can also come from a variable or a function. `resolveFor` applies the rules of the menu to it, so an extension needs no check of its own. `callerTargetId` is the target that runs the script (`util.target.id`), not the edited one. It returns `{ok: true, value}` with what `resolve` returns, or `{ok: false, code}`:

| `code` | Meaning |
|---|---|
| `INVALID_SYMBOL` | The value stands for no symbol, such as text or an empty menu |
| `NO_TARGET` | The sprite or clone that asks is gone |
| `NOT_FOUND` | There is no symbol with this id. One that was made again with the same name is another one |
| `OUT_OF_SCOPE` | It is only for another sprite. A clone may use those of its original |
| `WRONG_USE` | It is for another use, such as a general one where an event is needed |

They are tried in this order. The key of the port is still `v1`. To tell whether the version has it, check `typeof port.resolveFor === 'function'`. Without it, treat the version as unsupported: with `resolve` alone, nobody checks the scope.

The port is for symbols only. To take a constant, have an input and let people put `constant [CONSTANT]` in it.

After `registerMenu`, the menu by owner, the count of uses, renaming, the changes on duplication and the mark for a missing definition also work for that block.

```js
class SendExtension {
  getInfo() {
    this.port();
    return {
      id: 'example',
      name: 'Example',
      blocks: [{
        opcode: 'send',
        blockType: Scratch.BlockType.COMMAND,
        text: 'send [EVENT]',
        arguments: {EVENT: {type: Scratch.ArgumentType.STRING, menu: 'events'}}
      }],
      menus: {events: {acceptReporters: false, items: 'eventMenu'}}
    };
  }

  // Named Values can be loaded later, so look for it at each use.
  port() {
    const port = Scratch.vm.runtime[Symbol.for('@kubohiroya/turbowarp-named-values/symbols/v1')];
    // Registering the same menu again does nothing.
    port?.registerMenu({opcode: 'example_send', field: 'EVENT', use: 'event'});
    return port;
  }

  eventMenu() {
    const id = Scratch.vm.runtime.getEditingTarget()?.id;
    const items = (id && this.port()?.menuItems(id, 'event')) || [];
    return items.length ? items : [{text: '(no events)', value: ''}];
  }

  send({EVENT}, util) {
    const found = this.port()?.resolveFor?.(EVENT, {callerTargetId: util.target.id, use: 'event'});
    if (!found?.ok) return; // found.code tells why. Undefined: not loaded, or older than 0.11.0.
    const symbol = found.value;
    // Tell symbols apart by symbol.id. symbol.name is only for display.
  }
}
```

Rules:

- **Compare and store ids.** With names as keys, collisions and broken renames are back.
- Set `acceptReporters: false` on the menu. A menu that takes other blocks is a shadow block, and then the block that holds the value has another `opcode`.
- An input that takes any value gets the value of `symbol [SYMBOL]`, not that of a menu. `resolve` and `resolveFor` read both.
- Add an item yourself when `menuItems` is empty. A menu cannot have none.
- In a bundle, opcodes in the project are different. If `Scratch.extensions.projectOpcode` exists, register the name that it gives.

## 5. Extending the editor, and adding a kind

| File | Role | For any kind |
|---|---|---|
| `src/definition-store.ts` | Saving, finding, checking names, renaming, deleting, uses, repair after duplication | Yes |
| `src/definition-menu.ts` | Items by owner, and in one level | Yes |
| `src/cascading-menu.ts` | The menu by owner on screen | Yes |
| `src/icons.ts` | The icons of uses and scopes | Yes |
| `src/definition-dialogs.ts` | The dialogs that make and manage | Yes |
| `src/definition-texts.ts` | The texts of each kind | No |
| `src/symbols.ts` | The kind, the uses and the value of symbols | No |
| `src/constants.ts` | The kind of constants | No |
| `src/definition-tools.ts` | Joins the parts, and decides when to repair and to draw again. Has the list of kinds, `KINDS` | Yes, except `KINDS` |
| `src/definitions.ts` | Reads the definition blocks: named constants, choices and the rest | – |
| `src/definitions-port.ts` | The port for other extensions | No |

To add a kind, choose its `kind` name and texts, add it to `KINDS` in `definition-tools.ts`, and register the menus of its blocks with `registerMenu`. If its content is one text, `hasValue: true` is enough for saving it and for the dialog. Other content needs a field in `Definition` and an input in the dialog.

How it works with the editor:

- **The menu by owner** wraps `FieldDropdown.prototype.showEditor_` of ScratchBlocks and replaces only registered menus. It does not use `customFieldTypes`: a custom field is a shadow block, and in an editor without support nothing could be chosen. With the wrapper, what is saved and the one-level menu stay those of an ordinary dropdown.
- **When it repairs**: the VM has no event for a duplicated sprite, so each `BEFORE_EXECUTE` checks only whether targets were added or removed. Blocks are read again only after that or after `PROJECT_CHANGED`.
- **Drawing again**: `vm.refreshWorkspace()` is called only when a name that is shown has changed. It waits while a block is dragged.
- **The palette** is updated with `refreshBlocks`. A symbol that can be chosen is the default, so the palette has a block with the one just made.
- `duplicate()` and `makeClone()` of the VM do not copy `extensionStorage`. The repair relies on this.
- The `extensionStorage` object is never replaced, only its key is set, because a bundle can have given it an alias.

To check changes:

```bash
pnpm exec vitest run tests/definition-store.test.ts  # the rules
pnpm run build && pnpm run test:browser               # the real VM and ScratchBlocks
```

`tests/symbols.browser.ts` covers making symbols and constants, the menu by owner, renaming, saving and loading, duplicating, adding from a file, moving blocks and deleting a sprite.

## 6. Why it is designed this way

| Decision | Reason | Not chosen |
|---|---|---|
| Made in a dialog | The same as variables. It exists without running anything, and nobody has to ask whether it must be under the green flag. A repeated name is refused at once | Definition blocks: a name can be repeated, and the first is used without a word |
| Referred to by id | Renaming breaks nothing, and equal names do not mix | By name: events could still collide by accident |
| Names unique per owner | They are shown with their owner. No other sprite can take a name away | Unique in the project: adding a sprite would cause conflicts |
| Global ones have an owner too | They can be found when there are many, and go along when the sprite is exported | All on the stage: nobody can tell what belongs where |
| Named constants stay | Nothing else can hold a function, and existing projects use them | Removing them: some uses would have no replacement |
| The scope is fixed | Narrowing it would break references in other sprites | |
| The value is text | Ordinary variables, lists and `=` work with it, and it can be saved | The `Symbol` of JavaScript: cannot be saved |
| No name in the value | It stays equal across a rename | |
| Global ones are shared on duplication | A duplicate keeps receiving the same events | A new one per duplicate: it would be cut off from the sender |

## 7. Planned and undecided

**None of this is implemented.**

### Choices

To be made with the same dialog and scopes as symbols and constants. Today's definition blocks will still be read.

### Variables

An idea: variables that a sprite makes public can be chosen from the same menu by owner, normally read-only from outside. Where to save that they are public is not decided.

### To be decided

- **How to save symbols that only blocks of other extensions use** (the warning in section 3). Events do not need this, as their blocks are here. The options are that the using extension keeps a copy too, or that the VM saves under another condition.
- **Open definition** in the Properties panel of TurboWarp Plus Editor. A constant has no block (its `blockId` is empty text), so `turbowarp-plus-editor-sprite-panes` needs a change to open the dialog instead.
- What to do when pasted blocks, such as from the backpack, have a symbol that the project does not. Today they show `⚠`, and **Define on the stage** is chosen by hand.
