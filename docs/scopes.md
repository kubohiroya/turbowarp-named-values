# Scope variables: design

English | [日本語](ja/scopes.md)

For people who work on the editor or on blocks that deal with scope variables. How to use them is in the [README](../README.md#scope-variables). Everything specified here is implemented.

## Rules

| Subject | Rule |
|---|---|
| Owner of a value | One entry into one scope block by one thread |
| Where it is visible | In the `SUBSTACK` of the scope. The first values count as outside |
| What a name means | The first variable of that name, looking from the inner scope outwards |
| The same name | Refused in one scope, allowed in nested scopes |
| Rename | The blocks that mean the variable follow. A name that would make a block mean another variable is refused |
| A new block | Takes the first variable of the nearest scope, unless the scopes there have the name from the palette |
| Removing a variable | The blocks that use it stay, and are marked as missing. The last variable cannot be removed |
| A missing variable | At run time, the console says why, and only that thread stops |
| Leaving early | After `stop this script` or `return` inside a scope, the values of the caller are as before |

They are not in the shared list of definitions (`DefinitionStore`): the scope block itself is the definition, and needs neither a unique id nor a dialog.

## Saved format

| Block | What it saves |
|---|---|
| `scope` | `ids` and `names` in the mutation, two JSON arrays of the same length. The first values are inputs named after the ids (`v1`, `v2`…) |
| `scopeVariable`, `setScopeVariable`, `changeScopeVariable` | The name of the variable in the field `NAME` |

- The name of an input stays after a rename, so the first value stays in place.
- After a variable is removed, the VM can keep an empty input. It is not in `ids`, so it changes neither a run nor what is shown.
- The names are in the mutation because the VM does not save a change to a field that the block definition does not have.

## Implementation

| File | What it does |
|---|---|
| `src/scopes.ts` | The values at run time |
| `src/scope-editor.ts` | The number of inputs, the + and - buttons, rename, menus, the mark for a missing variable |
| `src/scope-shape.ts` | Reads and writes the saved format, for both |

- Which scope is meant follows from the parents of the block that runs. The answer is kept until a block changes.
- Without the compiler, values of a scope that is no longer on the stack of the thread are dropped at the next use.
- With the compiler, when a script first enters a scope, each function in `thread.procedures` is wrapped in one that restores the depth of the scopes at its end. Scripts without scopes are not affected.
- The editor defines its blocks again after a change of language or colours. So the entries of `Blockly.Blocks` become a getter and setter that extend each new definition.

`thread.procedures` and the stack are internals of the VM. After an update of the VM, run `tests/scopes.browser.ts`.

## Limits

- An anonymous function of Named Functions cannot use the scopes around it. The idea is to give it a read-only copy of the values from when the function is made. That needs work in Named Functions, and does not exist yet.
- Names made at run time do not work. The Temporary Variables extension of TurboWarp is for that.
- An editor without this extension cannot open these blocks.

## Compared with Temporary Variables

A thread variable of that extension is shared by the whole thread: a custom block that uses the same name changes the value of its caller. A scope variable is not changed. Temporary Variables stays for existing projects and other extensions.
