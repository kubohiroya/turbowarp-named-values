// Name: TurboWarp-Named-Values
// ID: kubohiroyanamedvalues
// Description: Named constants and choices, scope variables, events with data, and saving and restoring the state of a project.
// By: Hiroya Kubo
// License: MPL-2.0

(function (Scratch) {
  'use strict';

// node_modules/.pnpm/@kubohiroya+turbowarp-runtime-adapter@0.8.4/node_modules/@kubohiroya/turbowarp-runtime-adapter/dist/extension.js
/** What every extension of the family needs to describe itself to TurboWarp. No DOM and no VM. */
/** What an entry for bundles says about the extension before there is a host. */
var moduleMetadata = ({ id, unsandboxed }) => Object.freeze({
	formatVersion: 1,
	id,
	unsandboxed: unsandboxed ? "required" : "not-needed"
});
/** For a standalone script, before it registers an extension that cannot work in the sandbox. */
function requireUnsandboxed({ extensions }, { name, unsandboxed }) {
	if (unsandboxed && !extensions.unsandboxed) throw new Error(`${name} must run unsandboxed. When TurboWarp asks to load it, choose to run it without the sandbox.`);
}
var isJapanese = ({ translate }) => /^ja(?:-|$)/i.test(translate?.language ?? "");
/** The opcode that a block has in a project, also in a bundle that renames it. */
var projectOpcode = ({ extensions }, id, opcode) => extensions.projectOpcode?.(opcode) ?? `${id}_${opcode}`;
// src/config.ts
var extensionConfig = Object.freeze({
	id: "kubohiroyanamedvalues",
	slug: "turbowarp-named-values",
	name: "TurboWarp-Named-Values",
	description: "Named constants and choices, scope variables, events with data, and saving and restoring the state of a project.",
	author: "Hiroya Kubo",
	license: "MPL-2.0",
	unsandboxed: true,
	docsURI: "https://kubohiroya.github.io/turbowarp-named-values/",
	blockIconURI: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0OCA0OCI+PHJlY3QgeD0iNCIgeT0iNSIgd2lkdGg9IjQwIiBoZWlnaHQ9IjM4IiByeD0iNiIgZmlsbD0iI0I1NTQyQyIvPjxjaXJjbGUgY3g9IjEzIiBjeT0iMTUiIHI9IjMuNSIgZmlsbD0iI2ZmZiIvPjxjaXJjbGUgY3g9IjEzIiBjeT0iMjQiIHI9IjMiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIyIi8+PGNpcmNsZSBjeD0iMTMiIGN5PSIzMyIgcj0iMyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiLz48cGF0aCBkPSJNMjEgMTVoMTdNMjEgMjRoMTdNMjEgMzNoMTciIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSI0IiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L3N2Zz4="
});
var block_definitions_default = {
	extensionName: "Named Values",
	blocks: [
		{
			"opcode": "symbolConstant",
			"blockType": "REPORTER",
			"text": "constant [CONSTANT]",
			"description": "Returns the value of a constant made in the editor, or empty text when it is not defined. It keeps its constant after a rename, and constants with the same name in different sprites do not mix.",
			"arguments": { "CONSTANT": {
				"type": "STRING",
				"menu": "symbolConstants"
			} }
		},
		{
			"opcode": "symbol",
			"blockType": "REPORTER",
			"text": "symbol [SYMBOL]",
			"description": "Returns a value that stands for a symbol made in the editor. It equals the value of the same symbol only, also after a rename, and never that of another symbol with the same name.",
			"arguments": { "SYMBOL": {
				"type": "STRING",
				"menu": "symbols"
			} }
		},
		{
			"opcode": "symbolName",
			"blockType": "REPORTER",
			"text": "name of symbol [VALUE]",
			"description": "Returns the name that a symbol has now, or empty text when the value is not a symbol or the symbol is not defined.",
			"arguments": { "VALUE": {
				"type": "STRING",
				"defaultValue": ""
			} }
		},
		{
			"opcode": "scope",
			"blockType": "LOOP",
			"text": "scope",
			"description": "Runs the blocks inside it once, with variables of its own. The + and - on the block set how many there are; each has a name and a first value, which is worked out outside the scope. Nothing else can read or change them: not another script, not another clone, not a custom block called from inside. They are gone after the block.",
			"arguments": {}
		},
		{
			"opcode": "scopeVariable",
			"blockType": "REPORTER",
			"text": "[NAME]",
			"description": "Returns the value of a variable of a scope around this block. The menu has the variables that can be used in that place. With the same name in two scopes, the inner one is meant. Without a scope that has the variable, the block is marked and the script stops.",
			"arguments": { "NAME": {
				"type": "STRING",
				"menu": "scopeVariables",
				"defaultValue": "x"
			} }
		},
		{
			"opcode": "setScopeVariable",
			"blockType": "COMMAND",
			"text": "set [NAME] to [VALUE]",
			"description": "Sets a variable of a scope around this block.",
			"arguments": {
				"NAME": {
					"type": "STRING",
					"menu": "scopeVariables",
					"defaultValue": "x"
				},
				"VALUE": {
					"type": "STRING",
					"defaultValue": "0"
				}
			}
		},
		{
			"opcode": "changeScopeVariable",
			"blockType": "COMMAND",
			"text": "change [NAME] by [VALUE]",
			"description": "Adds a number to a variable of a scope around this block.",
			"arguments": {
				"NAME": {
					"type": "STRING",
					"menu": "scopeVariables",
					"defaultValue": "x"
				},
				"VALUE": {
					"type": "NUMBER",
					"defaultValue": 1
				}
			}
		},
		{
			"opcode": "restoreAtFlag",
			"blockType": "COMMAND",
			"text": "each time the green flag is clicked, first go back to [STATE]",
			"description": "With every green flag, puts back a prepared state before any script starts. It connects to nothing, and works in any sprite or the stage. A click on the block does it at once.",
			"arguments": { "STATE": {
				"type": "STRING",
				"menu": "preparedStates"
			} }
		},
		{
			"opcode": "restorePrepared",
			"blockType": "COMMAND",
			"text": "go back to [STATE]",
			"description": "Puts back a state that was prepared in the editor with \"Prepare the Current State\", or one that `record the state of` took. Without a record it changes nothing.",
			"arguments": { "STATE": {
				"type": "STRING",
				"menu": "states"
			} }
		},
		{
			"opcode": "captureState",
			"blockType": "REPORTER",
			"text": "state of [WHO]",
			"description": "Returns the present state of the whole project, the stage, or a sprite with its clones, as one text: variables and lists, position and looks. Variables that were marked to be left out are not in it. Keep the text in a scope variable, and save it with TurboWarp-Browser-Storage.",
			"arguments": { "WHO": {
				"type": "STRING",
				"menu": "stateOwners",
				"defaultValue": "_project_"
			} }
		},
		{
			"opcode": "restoreState",
			"blockType": "COMMAND",
			"text": "go back to state [TEXT]",
			"description": "Puts back a state that `state of` returned. The clones are made again. The scripts of the stage and sprites go on; only those of the old clones end. Variables that are not in the state become 0 or empty. A text that is not a state changes nothing.",
			"arguments": { "TEXT": {
				"type": "STRING",
				"defaultValue": ""
			} }
		},
		{
			"opcode": "whenCloneRestored",
			"blockType": "EVENT",
			"text": "when I come back as a clone",
			"description": "Starts in each clone that a state brought back, in place of \"when I start as a clone\", after its variables and looks came back.",
			"arguments": {}
		},
		{
			"opcode": "recordState",
			"blockType": "COMMAND",
			"text": "record the state of [WHO] as [STATE]",
			"description": "Records the present state under a name, so that any script can go back to it with `go back to [STATE]`. Recording again replaces it. Records end with the green flag or when all stops, and are not saved in the project.",
			"arguments": {
				"WHO": {
					"type": "STRING",
					"menu": "stateOwners",
					"defaultValue": "_project_"
				},
				"STATE": {
					"type": "STRING",
					"menu": "records"
				}
			}
		},
		{
			"opcode": "isRecorded",
			"blockType": "BOOLEAN",
			"text": "[STATE] is recorded?",
			"description": "Tells whether a state was recorded under the name since the project started.",
			"arguments": { "STATE": {
				"type": "STRING",
				"menu": "records"
			} }
		},
		{
			"opcode": "didLastState",
			"blockType": "BOOLEAN",
			"text": "the last state worked?",
			"description": "Tells whether the last state was taken, recorded or put back. It is also true when some of it did not match: `problem with the last state` then has the names. When it is false, nothing was changed. After the green flag it tells about all blocks that ran for the flag: one that failed makes it false.",
			"arguments": {}
		},
		{
			"opcode": "lastStateProblem",
			"blockType": "REPORTER",
			"text": "problem with the last state",
			"description": "Tells why the last state was not taken or put back, or what of it did not match. Empty when all went well.",
			"arguments": {}
		},
		{
			"opcode": "whenEvent",
			"blockType": "LOOP",
			"text": "when event [EVENT] arrives, up to [LIMIT] at once",
			"description": "Runs the blocks inside it once for each event of this kind, in the order the events were sent. It works wherever it is placed, without a green flag, in every sprite, clone and the stage. An event that arrives while LIMIT others are handled waits for its turn: nothing is restarted or lost. `stop this script` ends only the event that is handled.",
			"arguments": {
				"EVENT": {
					"type": "STRING",
					"menu": "eventNames"
				},
				"LIMIT": {
					"type": "NUMBER",
					"defaultValue": 1
				}
			}
		},
		{
			"opcode": "eventData",
			"blockType": "REPORTER",
			"text": "[PATH] of the received event",
			"description": "Returns a part of the data that came with the event that this script handles, such as `score` or `items[0].name`. An empty PATH is all the data. It returns empty text for what is not there. With Structured Data, its blocks read the whole event under the name `@event`.",
			"arguments": { "PATH": {
				"type": "STRING",
				"defaultValue": "score"
			} }
		},
		{
			"opcode": "keepEvent",
			"blockType": "COMMAND",
			"text": "keep the received event as [NAME]",
			"description": "Stores the event as named data of Structured Data, for use after it was handled or in other scripts. The data is at `$.detail`.",
			"arguments": { "NAME": {
				"type": "STRING",
				"defaultValue": "received"
			} }
		},
		{
			"opcode": "sendEvent",
			"blockType": "COMMAND",
			"text": "send event [EVENT] with data [DATA]",
			"description": "Sends an event to every sprite, clone and the stage. DATA is the name of structured data of this sprite, or empty for an event without data. Receivers get the same data, not a copy as text, and cannot change it. The script goes on at once, unless 256 events already wait for one of the receivers; then it waits until there is a place.",
			"arguments": {
				"EVENT": {
					"type": "STRING",
					"menu": "events"
				},
				"DATA": {
					"type": "STRING",
					"defaultValue": ""
				}
			}
		},
		{
			"opcode": "sendEventAndWait",
			"blockType": "COMMAND",
			"text": "send event [EVENT] with data [DATA] and wait",
			"description": "Sends an event as `send event` does, and waits until all receivers are done with it. When a receiver would in turn wait for this script, the event is not sent, and `last event error` tells so.",
			"arguments": {
				"EVENT": {
					"type": "STRING",
					"menu": "events"
				},
				"DATA": {
					"type": "STRING",
					"defaultValue": ""
				}
			}
		},
		{
			"opcode": "addEventHandler",
			"blockType": "COMMAND",
			"text": "make [FUNCTION] receiver [NAME] of event [EVENT] [TIMES], up to [LIMIT] at once",
			"description": "Adds a function of Named Functions as a receiver while the project runs. It gets the event as its first argument, with the data in `detail`. A receiver of this sprite or clone with the same name for the same event is replaced. It stays until it is removed, the clone is deleted or the project stops.",
			"arguments": {
				"EVENT": {
					"type": "STRING",
					"menu": "events"
				},
				"NAME": {
					"type": "STRING",
					"defaultValue": "receiver 1"
				},
				"FUNCTION": {
					"type": "STRING",
					"defaultValue": ""
				},
				"TIMES": {
					"type": "STRING",
					"menu": "eventTimes",
					"defaultValue": "always"
				},
				"LIMIT": {
					"type": "NUMBER",
					"defaultValue": 1
				}
			}
		},
		{
			"opcode": "removeEventHandler",
			"blockType": "COMMAND",
			"text": "remove receiver [NAME] of event [EVENT]",
			"description": "Removes a receiver that this sprite or clone added. Events that it has not started on are dropped.",
			"arguments": {
				"EVENT": {
					"type": "STRING",
					"menu": "events"
				},
				"NAME": {
					"type": "STRING",
					"defaultValue": "receiver 1"
				}
			}
		},
		{
			"opcode": "lastEventError",
			"blockType": "REPORTER",
			"text": "last event error",
			"description": "Returns why the last event block or added function failed, or empty text after an event block that worked. Read it right after the block to check. In `try` of Named Functions, an event block that fails goes to `if it fails` instead.",
			"arguments": {}
		},
		{
			"opcode": "defineChoices",
			"blockType": "COMMAND",
			"text": "define choices [NAME] as [TEXT] split by [SEPARATOR]",
			"description": "Gives a set of values (an enum) a name. The definition is read, not run. Choices are trimmed; empty and repeated ones are left out. TEXT and SEPARATOR are typed text or a constant.",
			"arguments": {
				"NAME": {
					"type": "STRING",
					"defaultValue": "direction"
				},
				"TEXT": {
					"type": "STRING",
					"defaultValue": "north,east,south,west"
				},
				"SEPARATOR": {
					"type": "STRING",
					"defaultValue": ","
				}
			}
		},
		{
			"opcode": "declareVariable",
			"blockType": "COMMAND",
			"text": "value of [VARIABLE] is one of [CHOICES]",
			"description": "Declares that a variable takes its values from a set of choices. Put the variable's own block in VARIABLE. The declaration is read, not run, and does not stop the variable from taking another value.",
			"arguments": {
				"VARIABLE": {
					"type": "STRING",
					"defaultValue": "variable"
				},
				"CHOICES": {
					"type": "STRING",
					"menu": "choiceSets"
				}
			}
		},
		{
			"opcode": "declareList",
			"blockType": "COMMAND",
			"text": "each item of [LIST] follows schema [SCHEMA]",
			"description": "Declares the shape of the items of a list. Put the list's own block in LIST. SCHEMA is the name of a `define schema` block of Named Functions, optionally pinned as Name@1.0.0, or JSON Schema text; typed text or a constant. The declaration is read, not run, and does not stop the list from taking other items. TurboWarp Plus Editor uses it when it shows the list as a table.",
			"arguments": {
				"LIST": {
					"type": "STRING",
					"defaultValue": "list"
				},
				"SCHEMA": {
					"type": "STRING",
					"defaultValue": "Player"
				}
			}
		},
		{
			"opcode": "holdList",
			"blockType": "COMMAND",
			"text": "hold the items of [LIST] as [STORAGE]",
			"description": "Says how a list holds objects and arrays. Put the list's own block in LIST. As `JSON text`, which is also what a list without this block uses, an item is text such as {\"score\":10}. As `values`, an item is the object or array itself, and text is only ever text. The block is read, not run. It does not change the items that are already there; TurboWarp Plus Editor follows it when it edits the list as a table.",
			"arguments": {
				"LIST": {
					"type": "STRING",
					"defaultValue": "list"
				},
				"STORAGE": {
					"type": "STRING",
					"menu": "storages",
					"defaultValue": "native"
				}
			}
		},
		{
			"opcode": "choice",
			"blockType": "REPORTER",
			"text": "[CHOICE]",
			"description": "Returns one value of a set of choices, picked from the menu. Returns empty text when the set no longer has it.",
			"arguments": { "CHOICE": {
				"type": "STRING",
				"menu": "choices"
			} }
		},
		{
			"opcode": "isChoice",
			"blockType": "BOOLEAN",
			"text": "[VALUE] is one of [CHOICES]?",
			"description": "Reports whether a value is in a set of choices. Like the = block, it ignores case.",
			"arguments": {
				"VALUE": {
					"type": "STRING",
					"defaultValue": "north"
				},
				"CHOICES": {
					"type": "STRING",
					"menu": "choiceSets"
				}
			}
		},
		{
			"opcode": "choiceAt",
			"blockType": "REPORTER",
			"text": "item [INDEX] of [CHOICES]",
			"description": "Returns the choice at a position counted from 1, or empty text outside the set.",
			"arguments": {
				"INDEX": {
					"type": "NUMBER",
					"defaultValue": 1
				},
				"CHOICES": {
					"type": "STRING",
					"menu": "choiceSets"
				}
			}
		},
		{
			"opcode": "choiceCount",
			"blockType": "REPORTER",
			"text": "number of choices in [CHOICES]",
			"description": "Returns how many choices a set has, or 0 when it has no definition.",
			"arguments": { "CHOICES": {
				"type": "STRING",
				"menu": "choiceSets"
			} }
		},
		{
			"opcode": "jsonValue",
			"blockType": "REPORTER",
			"text": "value of JSON [TEXT]",
			"description": "Returns the object, array or other value that JSON text stands for, to put it in a list or a variable as it is. Where a block needs text, the value is its JSON again. Returns empty text when TEXT is not JSON, or has a whole number too large to keep all its digits.",
			"arguments": { "TEXT": {
				"type": "STRING",
				"defaultValue": "{\"name\":\"A\",\"score\":10}"
			} }
		},
		{
			"opcode": "defineConstant",
			"blockType": "COMMAND",
			"text": "define named constant [NAME] as [VALUE]",
			"description": "Gives one value a name. Use it only for what a constant made in the editor cannot hold: the `function` block of Named Functions, or another constant. The definition is read, not run: it holds for the whole project, wherever the block is placed. NAME is typed text.",
			"arguments": {
				"NAME": {
					"type": "STRING",
					"defaultValue": "max players"
				},
				"VALUE": {
					"type": "STRING",
					"defaultValue": "5"
				}
			}
		},
		{
			"opcode": "constant",
			"blockType": "REPORTER",
			"text": "named constant [NAME]",
			"description": "Returns the value of a named constant, or empty text when it has no definition.",
			"arguments": { "NAME": {
				"type": "STRING",
				"menu": "constants"
			} }
		}
	],
	menus: {
		"constants": {
			"acceptReporters": false,
			"items": "constantMenu"
		},
		"choiceSets": {
			"acceptReporters": false,
			"items": "choiceSetMenu"
		},
		"choices": {
			"acceptReporters": false,
			"items": "choiceMenu"
		},
		"storages": {
			"acceptReporters": false,
			"items": "storageMenu"
		},
		"symbols": {
			"acceptReporters": false,
			"items": "symbolMenu"
		},
		"symbolConstants": {
			"acceptReporters": false,
			"items": "symbolConstantMenu"
		},
		"scopeVariables": {
			"acceptReporters": false,
			"items": "scopeVariableMenu"
		},
		"events": {
			"acceptReporters": true,
			"items": "eventMenu"
		},
		"eventNames": {
			"acceptReporters": false,
			"items": "eventMenu"
		},
		"eventTimes": {
			"acceptReporters": false,
			"items": "eventTimesMenu"
		},
		"states": {
			"acceptReporters": false,
			"items": "stateMenu"
		},
		"stateOwners": {
			"acceptReporters": false,
			"items": "whoMenu"
		},
		"preparedStates": {
			"acceptReporters": false,
			"items": "preparedMenu"
		},
		"records": {
			"acceptReporters": false,
			"items": "recordMenu"
		}
	}
};
// src/definitions.ts
/** The choices in a text: trimmed, without empty or repeated ones. */
function splitChoices(text, separator) {
	const parts = separator ? text.split(separator) : [text];
	return [...new Set(parts.map((part) => part.trim()).filter(Boolean))];
}
/**
* Where the Named Functions extension offers the value of the function that its `function` block names, so
* that a constant can hold it. The block itself only works while the project runs.
*/
var FUNCTION_VALUES_PORT = Symbol.for("@kubohiroya/turbowarp-named-functions/function-values/v1");
/** Where the Named Functions extension offers the JSON Schema that a name or JSON text stands for. */
var SCHEMAS_PORT = Symbol.for("@kubohiroya/turbowarp-named-functions/schemas/v1");
function inputOf({ block, blocks, targetId }, name) {
	const id = block.inputs[name]?.block;
	const found = id ? blocks[id] : void 0;
	return found && {
		id,
		targetId,
		block: found,
		blocks
	};
}
function typedText(placed) {
	return placed?.block.opcode === "text" ? String(placed.block.fields.TEXT?.value ?? "") : void 0;
}
/** `opcodeOf` turns an opcode of this extension into the one its blocks have in the project. */
function readDefinitions(runtime, opcodeOf, constantOf = () => void 0) {
	let index;
	for (const event of [
		"PROJECT_CHANGED",
		"PROJECT_LOADED",
		"RUNTIME_DISPOSED"
	]) runtime.on(event, () => {
		index = void 0;
	});
	function read() {
		if (index) return index;
		const made = {
			constants: /* @__PURE__ */ new Map(),
			reads: /* @__PURE__ */ new Map(),
			choices: /* @__PURE__ */ new Map(),
			variables: /* @__PURE__ */ new Map(),
			lists: /* @__PURE__ */ new Map(),
			listSchemas: /* @__PURE__ */ new Map(),
			storages: /* @__PURE__ */ new Map(),
			usesValues: false,
			constantValues: /* @__PURE__ */ new Map(),
			choiceValues: /* @__PURE__ */ new Map()
		};
		const [constant, choices, variable, list, storage, maker, reader] = [
			"defineConstant",
			"defineChoices",
			"declareVariable",
			"declareList",
			"holdList",
			"jsonValue",
			"constant"
		].map(opcodeOf);
		for (const target of runtime.targets) {
			if (!target.isOriginal) continue;
			const blocks = target.blocks._blocks;
			for (const [id, block] of Object.entries(blocks)) {
				if (!block) continue;
				const placed = {
					id,
					targetId: target.id,
					block,
					blocks
				};
				if (block.opcode === constant || block.opcode === choices) {
					const found = block.opcode === constant ? made.constants : made.choices;
					const name = typedText(inputOf(placed, "NAME"))?.trim();
					if (name && !found.has(name)) found.set(name, placed);
				} else if (block.opcode === reader) {
					const name = String(block.fields.NAME?.value ?? "");
					made.reads.set(name, (made.reads.get(name) ?? 0) + 1);
				} else if (block.opcode === variable) {
					const reporter = inputOf(placed, "VARIABLE")?.block;
					const id = reporter?.opcode === "data_variable" ? reporter.fields.VARIABLE?.id : void 0;
					if (id && !made.variables.has(id)) made.variables.set(id, String(block.fields.CHOICES?.value ?? ""));
				} else if (block.opcode === maker) made.usesValues = true;
				else if (block.opcode === list || block.opcode === storage) {
					const reporter = inputOf(placed, "LIST")?.block;
					const id = reporter?.opcode === "data_listcontents" ? reporter.fields.LIST?.id : void 0;
					const found = block.opcode === list ? made.lists : made.storages;
					if (id) found.set(id, [...found.get(id) ?? [], placed]);
					if (block.opcode === storage) made.usesValues || (made.usesValues = block.fields.STORAGE?.value === "native");
				}
			}
		}
		index = made;
		return made;
	}
	/** The text in an input: typed there, or a constant. `within` holds the constants being read, so a circle ends. */
	function textOf(placed, within = []) {
		const functions = runtime[FUNCTION_VALUES_PORT];
		if (placed && functions && placed.block.opcode === functions.opcode) return functions.functionValue(placed.targetId, String(placed.block.fields.FUNCTION?.value ?? ""));
		if (placed?.block.opcode === opcodeOf("symbolConstant")) return constantOf(placed.block.fields.CONSTANT?.value);
		return placed?.block.opcode === opcodeOf("constant") ? constantValue(String(placed.block.fields.NAME?.value ?? ""), within) : typedText(placed);
	}
	function constantValue(name, within) {
		const { constants, constantValues } = read();
		if (constantValues.has(name)) return constantValues.get(name);
		const definition = constants.get(name);
		if (!definition || within.includes(name)) return void 0;
		const value = textOf(inputOf(definition, "VALUE"), [...within, name]);
		if (value !== void 0) constantValues.set(name, value);
		return value;
	}
	function choiceValues(name) {
		const { choices, choiceValues: known } = read();
		if (known.has(name)) return known.get(name);
		const definition = choices.get(name);
		const text = definition && textOf(inputOf(definition, "TEXT"));
		const separator = definition && textOf(inputOf(definition, "SEPARATOR"));
		const values = text === void 0 || separator === void 0 ? void 0 : splitChoices(text, separator);
		known.set(name, values);
		return values;
	}
	/** The block of the sprite's own code, or else the first one. */
	const ownOf = (placed, targetId) => placed?.find((item) => item.targetId === targetId) ?? placed?.[0];
	function listDeclaration(placed) {
		const { listSchemas } = read();
		const port = runtime[SCHEMAS_PORT];
		const known = listSchemas.get(placed);
		if (known && known.port === port) return known.declaration;
		const text = textOf(inputOf(placed, "SCHEMA"));
		const at = {
			text: text ?? "",
			targetId: placed.targetId,
			blockId: placed.id
		};
		let declaration = at;
		if (port) try {
			if (text === void 0) throw new Error("schema must be typed text or a constant");
			declaration = {
				...at,
				schema: port.schema(text)
			};
		} catch (error) {
			declaration = {
				...at,
				error: error instanceof Error ? error.message : String(error)
			};
		}
		listSchemas.set(placed, {
			port,
			declaration
		});
		return declaration;
	}
	return {
		inspectConstants() {
			const { constants, reads } = read();
			return [...constants].map(([name, { id, targetId }]) => {
				const value = constantValue(name, []);
				return {
					name,
					...value === void 0 ? {} : { value },
					targetId,
					blockId: id,
					read: reads.get(name) ?? 0
				};
			});
		},
		constantNames: () => [...read().constants.keys()],
		constant: (name) => constantValue(name, []),
		choiceNames: () => [...read().choices.keys()],
		choices: choiceValues,
		choicesOfVariable(variableId) {
			const name = read().variables.get(variableId);
			return name === void 0 ? void 0 : choiceValues(name);
		},
		schemaOfList(targetId, listId) {
			const own = ownOf(read().lists.get(listId), targetId);
			return own && listDeclaration(own);
		},
		storageOfList(targetId, listId) {
			const value = ownOf(read().storages.get(listId), targetId)?.block.fields.STORAGE?.value;
			return value === "native" || value === "json-text" ? value : void 0;
		},
		usesValues: () => read().usesValues
	};
}
// src/held-values.ts
/** Only what JSON has: an extension may keep objects of its own in a list, and rely on changing them. */
function isPlain(value) {
	if (typeof value !== "object" || value === null) return false;
	if (Array.isArray(value)) return true;
	const prototype = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
}
function asJsonText() {
	return JSON.stringify(this);
}
/** The same value, as a list may hold it. It is frozen, because clones and other lists share it. */
function holdValue(value) {
	if (!isPlain(value) || Symbol.toPrimitive in value) return value;
	const copy = Array.isArray(value) ? value.map(holdValue) : Object.fromEntries(Object.entries(value).map(([key, part]) => [key, holdValue(part)]));
	Object.defineProperty(copy, Symbol.toPrimitive, { value: asJsonText });
	return Object.freeze(copy);
}
/** Whether JSON.parse would silently round a number, such as a 20-digit id. */
var losesDigits = (text) => (text.replace(/"(?:[^"\\]|\\.)*"/g, "\"\"").match(/-?\d[\d.eE+-]*/g) ?? []).some((token) => /^-?\d+$/.test(token) && !Number.isSafeInteger(Number(token)));
/** The value that JSON text stands for. Undefined when it cannot be read as it is written. */
function readValue(text) {
	try {
		const value = JSON.parse(text);
		return losesDigits(text) ? void 0 : holdValue(value);
	} catch {
		return;
	}
}
/**
* Keeps the values of a project held. The project is looked through before the scripts of a frame run, and only after
* it changed. Right after loading, everything is held. Later that is only so for the lists that the project says hold
* values, since anything else may belong to another extension. Such a list may also get other items without the project
* changing, for example from the same project in another tab. That gives it another array, which is looked at each frame.
*/
function keepHeld(runtime, project) {
	let loaded = true;
	let changed = true;
	let watched = [];
	runtime.on("PROJECT_LOADED", () => {
		loaded = true;
	});
	runtime.on("PROJECT_CHANGED", () => {
		changed = true;
	});
	runtime.on("BEFORE_EXECUTE", () => {
		if (!loaded && !changed) {
			for (const list of watched) {
				const { value } = list.variable;
				if (value === list.items || !Array.isArray(value)) continue;
				list.items = value;
				holdItems(value);
			}
			return;
		}
		const all = loaded;
		loaded = changed = false;
		watched = [];
		if (!project.usesValues()) return;
		for (const { id, variables = {} } of runtime.targets) for (const [variableId, variable] of Object.entries(variables)) {
			if (!variable) continue;
			const items = variable.value;
			if (variable.type === "list" && Array.isArray(items)) {
				const holds = project.holdsValues(id, variableId);
				if (holds) watched.push({
					variable,
					items
				});
				if (all || holds) holdItems(items);
			} else if (all && variable.type === "") variable.value = holdSafely(items);
		}
	});
}
function holdItems(items) {
	items.forEach((item, index) => {
		const held = holdSafely(item);
		if (held !== item) items[index] = held;
	});
}
/** A value that contains itself is not from a file, and stays as it is. */
function holdSafely(value) {
	try {
		return holdValue(value);
	} catch {
		return value;
	}
}
// src/japanese-labels.ts
/**
* The Japanese labels, by opcode. They are chosen here rather than registered with `Scratch.translate.setup`, which
* replaces every registered message: extensions bundled into one share that function, and would erase each other's.
*/
var japaneseLabels = {
	defineConstant: "名前付き定数 [NAME] = [VALUE]",
	defineChoices: "選択肢 [NAME] = [TEXT] を [SEPARATOR] で区切る",
	declareVariable: "[VARIABLE] の値は [CHOICES] から選ぶ",
	declareList: "[LIST] の各項目は Schema [SCHEMA] に従う",
	holdList: "[LIST] の項目を [STORAGE] 持つ",
	constant: "名前付き定数 [NAME]",
	symbolConstant: "定数 [CONSTANT]",
	choice: "[CHOICE]",
	isChoice: "[VALUE] は [CHOICES] のどれか",
	choiceAt: "[CHOICES] の [INDEX] 番目",
	choiceCount: "[CHOICES] の個数",
	jsonValue: "JSON [TEXT] の値",
	symbol: "シンボル [SYMBOL]",
	symbolName: "シンボル [VALUE] の名前",
	scope: "スコープ",
	scopeVariable: "[NAME]",
	setScopeVariable: "[NAME] を [VALUE] にする",
	changeScopeVariable: "[NAME] を [VALUE] ずつ変える",
	restoreAtFlag: "緑の旗が押されるたびに、最初に [STATE] に戻す",
	restorePrepared: "[STATE] に戻す",
	captureState: "[WHO] の状態",
	restoreState: "状態 [TEXT] に戻す",
	whenCloneRestored: "クローンが復元されたとき",
	recordState: "[WHO] の状態を [STATE] に記録する",
	isRecorded: "[STATE] が記録されている",
	didLastState: "直前の状態の操作ができた",
	lastStateProblem: "直前の状態の問題",
	whenEvent: "イベント [EVENT] が届くたびに 同時に [LIMIT] 件まで",
	eventData: "届いたイベントの [PATH]",
	keepEvent: "届いたイベントを [NAME] として残す",
	sendEvent: "イベント [EVENT] をデータ [DATA] 付きで送る",
	sendEventAndWait: "イベント [EVENT] をデータ [DATA] 付きで送って待つ",
	addEventHandler: "イベント [EVENT] の受け手 [NAME] を [FUNCTION] にする [TIMES] 同時に [LIMIT] 件まで",
	removeEventHandler: "イベント [EVENT] の受け手 [NAME] を外す",
	lastEventError: "直前のイベントのエラー"
};
/** The Japanese default of an argument, by opcode and name. */
var japaneseDefaults = {
	defineConstant: { NAME: "最大人数" },
	defineChoices: {
		NAME: "方向",
		TEXT: "北,東,南,西"
	},
	declareVariable: { VARIABLE: "変数" },
	declareList: { LIST: "リスト" },
	holdList: { LIST: "リスト" },
	isChoice: { VALUE: "北" },
	addEventHandler: { NAME: "受け手1" },
	removeEventHandler: { NAME: "受け手1" }
};
// src/constants.ts
/** A constant made in a dialog: a definition with a value that stays the same, referred to by its id. */
var CONSTANT_KIND = "constant";
// node_modules/.pnpm/@kubohiroya+turbowarp-runtime-adapter@0.8.4/node_modules/@kubohiroya/turbowarp-runtime-adapter/dist/definition-icons.js
/** Drawn in a box of 16 by 16, in the colour of the text beside it. */
var PATHS = {
	general: { d: "M2.5 2.5h5l6 6-5 5-6-6zM5.4 5.4h.01" },
	event: {
		d: "M9.2 1.5 3.5 9h3.7l-.9 5.5L12.5 7H8.6z",
		filled: true
	},
	all: { d: "M6 7.5a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6M1.7 13.2c0-2.6 1.8-4 4.3-4s4.3 1.4 4.3 4M10.4 3.1a2.3 2.3 0 0 1 0 4.2M11.7 9.5c1.6.5 2.6 1.8 2.6 3.7" },
	sprite: { d: "M8 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M3.3 13.5c0-2.8 1.9-4.2 4.7-4.2s4.7 1.4 4.7 4.2" },
	stage: { d: "M2 3h12v8H2zM5.5 13.7h5M8 11v2.7" },
	missing: { d: "M8 2.2 14.3 13.3H1.7zM8 6.3v3.4M8 11.6h.01" }
};
var SVG = "http://www.w3.org/2000/svg";
function drawIcon(document, name) {
	const { d, filled } = PATHS[name];
	const svg = document.createElementNS(SVG, "svg");
	const path = document.createElementNS(SVG, "path");
	const set = (element, attributes) => {
		for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
	};
	set(svg, {
		viewBox: "0 0 16 16",
		width: "16",
		height: "16",
		"aria-hidden": "true",
		"data-icon": name
	});
	set(path, {
		d,
		fill: filled ? "currentColor" : "none",
		stroke: "currentColor",
		"stroke-width": "1.5",
		"stroke-linecap": "round",
		"stroke-linejoin": "round"
	});
	svg.append(path);
	return svg;
}
// node_modules/.pnpm/@kubohiroya+turbowarp-runtime-adapter@0.8.4/node_modules/@kubohiroya/turbowarp-runtime-adapter/dist/cascading-menu.js
var STYLE$1 = `
.kubohiroya-cascade{display:flex;max-height:300px;color:#fff;font:bold 13px "Helvetica Neue",Helvetica,sans-serif}
.kubohiroya-cascade ul{list-style:none;margin:0;padding:4px 0;overflow-y:auto;min-width:96px;max-width:240px}
.kubohiroya-cascade ul+ul{border-inline-start:1px solid rgba(255,255,255,.4)}
.kubohiroya-cascade li{padding:7px 12px;cursor:pointer;white-space:nowrap;border-radius:4px;outline:none}
.kubohiroya-cascade li{display:flex;align-items:center;gap:7px}
.kubohiroya-cascade li span{flex:1;overflow:hidden;text-overflow:ellipsis}
.kubohiroya-cascade svg{flex:none}
.kubohiroya-cascade li[aria-expanded]::after{content:"\\25B8";padding-inline-start:10px;opacity:.8}
.kubohiroya-cascade li[aria-expanded=true],.kubohiroya-cascade li[aria-checked]:hover,.kubohiroya-cascade li[aria-checked]:focus{background:rgba(0,0,0,.22)}
.kubohiroya-cascade li[aria-checked]::before{content:"";width:12px}
.kubohiroya-cascade li[aria-checked=true]::before{content:"\\2713"}`;
/**
* Opens the menus that hold definitions by owner: the owners on one side, and beside them what the chosen one
* defines. The menu itself, what it saves and what it shows stay those of ScratchBlocks, so a project is the same in an
* editor without this. Returns how to undo it, or undefined where ScratchBlocks does not have what this needs.
*/
function installCascadingMenus(blockly, read) {
	const { FieldDropdown, DropDownDiv } = blockly ?? {};
	const prototype = FieldDropdown?.prototype;
	if (typeof prototype?.showEditor_ !== "function" || typeof DropDownDiv?.show !== "function") return void 0;
	const original = prototype.showEditor_;
	let installed = true;
	const showEditor = function(...args) {
		const { sourceBlock_: block, name, fieldGroup_ } = this;
		const groups = installed && block && name && fieldGroup_ ? read(block.type, name) : void 0;
		if (!groups || groups.length < 2) return original.apply(this, args);
		open(this, block, fieldGroup_, groups, blockly);
	};
	prototype.showEditor_ = showEditor;
	return () => {
		installed = false;
		if (prototype.showEditor_ === showEditor) prototype.showEditor_ = original;
	};
}
function open(field, block, anchor, groups, { DropDownDiv, Events }) {
	DropDownDiv.hideWithoutAnimation();
	DropDownDiv.clearContent();
	const content = DropDownDiv.getContentDiv();
	const { ownerDocument: document } = content;
	const current = field.getValue();
	const style = document.createElement("style");
	style.textContent = STYLE$1;
	const menu = document.createElement("div");
	menu.className = "kubohiroya-cascade";
	menu.dir = block.RTL ? "rtl" : "ltr";
	const owners = list(document, menu);
	const items = list(document, menu);
	const choose = (value) => {
		const valid = field.callValidator ? field.callValidator(value) : value;
		if (valid !== null) field.setValue(valid);
		DropDownDiv.hide();
		Events?.setGroup(false);
	};
	const ownerRows = groups.map((group) => {
		const row = add(owners, group.text, "aria-expanded", group.icon);
		const show = () => {
			if (row.getAttribute("aria-expanded") === "true") return;
			for (const other of ownerRows) other.setAttribute("aria-expanded", String(other === row));
			items.replaceChildren();
			items.setAttribute("aria-label", group.text);
			for (const { text, value, icon } of group.items) {
				const item = add(items, text, "aria-checked", icon);
				item.setAttribute("role", "menuitemradio");
				item.setAttribute("aria-checked", String(value === current));
				item.addEventListener("click", () => choose(value));
			}
		};
		row.addEventListener("pointerenter", (event) => {
			if (event.pointerType === "mouse") row.focus();
		});
		row.addEventListener("click", show);
		row.addEventListener("focus", show);
		return row;
	});
	menu.addEventListener("keydown", (event) => {
		const row = document.activeElement;
		const inItems = row?.parentElement === items;
		const step = (to) => to?.focus();
		const [forward, back] = block.RTL ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
		if (event.key === "ArrowDown") step(row?.nextElementSibling);
		else if (event.key === "ArrowUp") step(row?.previousElementSibling);
		else if (event.key === back && inItems) step(owners.querySelector("[aria-expanded=true]"));
		else if ([
			forward,
			"Enter",
			" "
		].includes(event.key) && !inItems) step(items.querySelector("[aria-checked=true]") ?? items.firstElementChild);
		else if (event.key === "Enter" || event.key === " ") row?.click();
		else if (event.key === "Escape") DropDownDiv.hide();
		else return;
		event.preventDefault();
		event.stopPropagation();
	});
	content.append(style, menu);
	const chosen = Math.max(0, groups.findIndex((group) => group.items.some(({ value }) => value === current)));
	let width = 0;
	let height = 0;
	for (const row of [...ownerRows, ownerRows[chosen]]) {
		row.click();
		width = Math.max(width, items.offsetWidth);
		height = Math.max(height, items.offsetHeight);
	}
	items.style.minWidth = `${width}px`;
	menu.style.minHeight = `${Math.max(height, owners.offsetHeight)}px`;
	field.dropDownOpen_ = true;
	DropDownDiv.setColour(block.getColour(), block.getColourTertiary());
	DropDownDiv.setCategory?.(block.getCategory?.() ?? null);
	DropDownDiv.setBoundsElement(block.workspace.getParentSvg().parentNode);
	const { left, top, width: across, bottom } = anchor.getBoundingClientRect();
	DropDownDiv.show(field, left + across / 2, bottom, left + across / 2, top, () => field.onHide?.());
	ownerRows[chosen].focus();
	if (block.getColourQuaternary) field.box_?.setAttribute("fill", block.getColourQuaternary());
}
function list(document, menu) {
	const element = document.createElement("ul");
	element.setAttribute("role", "menu");
	menu.append(element);
	return element;
}
function add(parent, text, state, icon) {
	const row = parent.ownerDocument.createElement("li");
	const label = parent.ownerDocument.createElement("span");
	label.textContent = text;
	if (icon) row.append(drawIcon(parent.ownerDocument, icon));
	row.append(label);
	row.title = text;
	row.tabIndex = -1;
	row.setAttribute("role", "menuitem");
	row.setAttribute(state, "false");
	parent.append(row);
	return row;
}
// node_modules/.pnpm/@kubohiroya+turbowarp-runtime-adapter@0.8.4/node_modules/@kubohiroya/turbowarp-runtime-adapter/dist/block-editor.js
/** Changes of blocks that the VM and undo have to follow. */
function blockEdits({ Events, Xml }) {
	return {
		/** Without telling anyone. */
		quietly(run) {
			Events.disable();
			try {
				run();
			} finally {
				Events.enable();
			}
		},
		/** One step for undo. */
		together(run, group = true) {
			const outer = Events.getGroup();
			if (!outer) Events.setGroup(group);
			try {
				run();
			} finally {
				if (!outer) Events.setGroup(false);
			}
		},
		/** Changes what a block saves, and tells the VM and undo. */
		change(block, run) {
			const before = Xml.domToText(block.mutationToDom());
			run();
			const after = Xml.domToText(block.mutationToDom());
			if (before !== after && Events.isEnabled()) Events.fire(new Events.BlockChange(block, "mutation", null, before, after));
		},
		/** Takes what is in inputs out of them. What someone put there stays beside the block. */
		empty(block, inputs) {
			for (const input of inputs) {
				const connection = block.getInput(input)?.connection;
				const child = connection?.targetBlock();
				connection?.setShadowDom(null);
				if (child?.isShadow()) child.dispose();
				else if (child) {
					child.unplug();
					child.bumpNeighbours_?.();
				}
			}
			Events.fireNow_?.();
		}
	};
}
/** The definition that the editor gave, kept on the extended one. */
var GIVEN = Symbol.for("@kubohiroya/turbowarp-runtime-adapter/given-definition");
/** What extends each block, kept on the blocks for other extensions that have a copy of this. */
var EXTENSIONS = Symbol.for("@kubohiroya/turbowarp-runtime-adapter/block-extensions");
/**
* The editor defines its blocks again after a change of language or colours, so every definition is extended. `owner` is
* the extension: loaded again, it takes the place of what it did before, while other extensions of the block stay.
*/
function extendBlock(blocks, type, owner, wrap) {
	const holder = blocks;
	if (!holder[EXTENSIONS]) Object.defineProperty(blocks, EXTENSIONS, {
		value: /* @__PURE__ */ new Map(),
		configurable: true
	});
	const all = holder[EXTENSIONS];
	const known = all.get(type);
	if (known && Object.getOwnPropertyDescriptor(blocks, type)?.set === known.set) {
		known.wraps.set(owner, wrap);
		blocks[type] = blocks[type];
		return;
	}
	const wraps = /* @__PURE__ */ new Map([[owner, wrap]]);
	let current;
	const set = (definition) => {
		const given = definition && (Reflect.get(definition, GIVEN) ?? definition);
		current = given && Object.assign([...wraps.values()].reduce((before, next) => next(before), given), { [GIVEN]: given });
	};
	set(blocks[type]);
	all.set(type, {
		wraps,
		set
	});
	Object.defineProperty(blocks, type, {
		configurable: true,
		enumerable: true,
		get: () => current,
		set
	});
}
// src/symbols.ts
/** A symbol is a definition with nothing but its identity: two are equal only when they are the same one. */
var SYMBOL_KIND = "symbol";
var GENERAL_USE = "general";
var EVENT_USE = "event";
/** The value of a symbol in scripts. It has no name in it: a kept value must stay equal after a rename. */
var symbolText = (id) => JSON.stringify({ $symbol: id });
/** The id in a symbol's value; undefined for any other value. */
function readSymbol(value) {
	let found = value;
	if (typeof value === "string") {
		if (!value.trimStart().startsWith("{")) return void 0;
		try {
			found = JSON.parse(value);
		} catch {
			return;
		}
	}
	const id = typeof found === "object" && found !== null ? found.$symbol : void 0;
	return typeof id === "string" ? id : void 0;
}
// src/definition-dialogs.ts
var STYLE = `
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
.kubohiroya-definitions select{display:block;box-sizing:border-box;width:100%;margin-top:4px;padding:8px;border:1px solid #8a93a3;border-radius:4px;background:#fff;color:inherit;font:inherit}
.kubohiroya-definitions li.tall>span{flex-basis:100%}
.kubohiroya-definitions .warning{color:#b3261e}
.kubohiroya-definitions li label{flex:1;padding:2px 0;cursor:pointer}`;
function make(document, tag, set = {}, ...children) {
	const element = document.createElement(tag);
	Object.assign(element, set);
	element.append(...children);
	return element;
}
/** A dialog that takes its content again and again, so that steps do not lie over each other. */
var Dialog = class {
	constructor(document) {
		this.document = document;
		this.style = make(document, "style", { textContent: STYLE });
		this.element = make(document, "dialog", { className: "kubohiroya-definitions" });
		for (const event of [
			"keydown",
			"keyup",
			"keypress"
		]) this.element.addEventListener(event, (given) => given.stopPropagation());
		this.element.addEventListener("close", () => this.element.remove());
		document.body.append(this.element);
		this.element.showModal();
	}
	show(title, ...children) {
		const heading = make(this.document, "h2", { id: "kubohiroya-definitions-title" }, title);
		this.element.setAttribute("aria-labelledby", heading.id);
		this.element.replaceChildren(this.style, heading, ...children);
		this.element.querySelector("input,[autofocus]")?.focus();
	}
	close() {
		this.element.close();
		this.element.remove();
	}
};
function openMakeDialog(options, onMade, firstUse) {
	const { store, kind, texts, uses, owner, document } = options;
	const dialog = new Dialog(document);
	const use = radios(document, texts.use, "use", uses, firstUse);
	const scope = radios(document, texts.scope, "scope", [scopeChoice("global", texts), scopeChoice("sprite", texts)]);
	const extra = [
		...uses.length ? [use.element] : [],
		...owner.isStage ? [note(document, texts.stageScope)] : [scope.element, note(document, texts.scopeFixed)],
		note(document, texts.savedOnlyInUse)
	];
	nameForm(dialog, options, texts.makeTitle(owner.isStage ? texts.stage : owner.name), {
		name: "",
		value: ""
	}, void 0, extra, (entered) => {
		const made = store.create(owner.id, {
			kind,
			...entered,
			use: uses.length ? use.value() : GENERAL_USE,
			scope: owner.isStage ? "global" : scope.value()
		});
		dialog.close();
		onMade(made);
	}, () => dialog.close());
}
function openManageDialog(options) {
	const { store, kind, texts, uses, hasValue, document } = options;
	const dialog = new Dialog(document);
	const button = (text, onclick) => make(document, "button", {
		type: "button",
		onclick
	}, text);
	const row = (name, detail, ...buttons) => make(document, "li", {}, make(document, "span", {}, name, make(document, "small", {}, ...detail)), ...buttons);
	const showList = () => {
		const groups = /* @__PURE__ */ new Map();
		for (const definition of store.all().filter((item) => item.kind === kind)) {
			const { id, name, ownerId, ownerName, scope, use, value: content } = definition;
			const group = groups.get(ownerId) ?? {
				title: ownerName ?? texts.stage,
				rows: []
			};
			groups.set(ownerId, group);
			group.rows.push(row(name, [
				...hasValue ? [make(document, "span", {}, texts.valueIs(content ?? ""))] : [],
				...uses.length ? [marked(document, uses.find(({ value }) => value === use) ?? {
					label: use,
					icon: "general"
				})] : [],
				marked(document, {
					...scopeChoice(scope, texts),
					label: texts.scopeOf(scopeChoice(scope, texts).label)
				}),
				make(document, "span", {}, texts.uses(store.placesOf(id).length))
			], button(texts.change, () => showChange(definition)), button(texts.remove, () => showRemove(definition))));
		}
		const sections = [...groups.values()].flatMap(({ title, rows }) => [make(document, "h3", {}, title), make(document, "ul", {}, ...rows)]);
		const missing = store.missing().filter((lost) => lost.kind === kind);
		if (missing.length) sections.push(make(document, "h3", {}, texts.missingGroup), note(document, texts.missingNote), make(document, "ul", {}, ...missing.map((lost) => row(lost.name, [texts.uses(lost.places.length)], button(texts.restore, () => showRestore(lost))))));
		const close = button(texts.close, () => dialog.close());
		close.autofocus = true;
		dialog.show(texts.manage, ...sections.length ? sections : [make(document, "p", {}, texts.none)], make(document, "menu", {}, close));
	};
	const showChange = ({ id, name, value = "", ownerId }) => nameForm(dialog, {
		...options,
		owner: {
			...options.owner,
			id: ownerId
		}
	}, texts.changeTitle(name), {
		name,
		value
	}, id, [], (entered) => {
		store.update(id, entered);
		showList();
	}, showList);
	/** Nobody knows the value of a lost one, so it is asked for. */
	const showRestore = ({ id, name }) => {
		const restore = (entered) => {
			store.restore(id, entered);
			showList();
		};
		const stage = store.stageId();
		if (!hasValue || stage === void 0) return restore();
		nameForm(dialog, {
			...options,
			owner: {
				...options.owner,
				id: stage
			}
		}, texts.changeTitle(name), {
			name,
			value: ""
		}, void 0, [], restore, showList);
	};
	const showRemove = ({ id, name }) => {
		const count = store.placesOf(id).length;
		const cancel = button(texts.cancel, showList);
		cancel.autofocus = true;
		const remove = button(texts.remove, () => {
			store.remove(id);
			showList();
		});
		remove.className = "main";
		dialog.show(texts.removeTitle(name), make(document, "p", {}, count ? texts.removeInUse(count) : texts.removeUnused), make(document, "menu", {}, cancel, remove));
	};
	showList();
}
function nameForm(dialog, { store, kind, texts, owner, hasValue, document }, title, initial, exceptId, extra, onEntered, onCancel) {
	const input = make(document, "input", {
		type: "text",
		value: initial.name,
		autocomplete: "off"
	});
	const content = make(document, "input", {
		type: "text",
		value: initial.value,
		autocomplete: "off"
	});
	const problem = make(document, "p", {
		className: "problem",
		id: "kubohiroya-definitions-problem"
	});
	problem.setAttribute("role", "alert");
	input.setAttribute("aria-describedby", problem.id);
	input.addEventListener("input", () => {
		problem.textContent = store.nameProblem(owner.id, kind, input.value, exceptId) === "taken" ? texts.taken(input.value.trim()) : "";
	});
	const form = make(document, "form", { noValidate: true }, make(document, "label", {}, texts.name, input), problem, ...hasValue ? [make(document, "label", {}, texts.value, content)] : [], ...extra, make(document, "menu", {}, make(document, "button", {
		type: "button",
		onclick: onCancel
	}, texts.cancel), make(document, "button", {
		type: "submit",
		className: "main"
	}, texts.ok)));
	form.addEventListener("submit", (event) => {
		event.preventDefault();
		const found = store.nameProblem(owner.id, kind, input.value, exceptId);
		if (!found) return onEntered({
			name: input.value,
			...hasValue ? { value: content.value } : {}
		});
		problem.textContent = found === "empty" ? texts.empty : texts.taken(input.value.trim());
		input.focus();
	});
	dialog.show(title, form);
	input.select();
}
var note = (document, text) => make(document, "p", { className: "note" }, text);
var scopeChoice = (scope, texts) => scope === "global" ? {
	value: scope,
	label: texts.everySprite,
	icon: "all"
} : {
	value: scope,
	label: texts.onlyThisSprite,
	icon: "sprite"
};
/** Words with their picture, kept on one line. */
var marked = (document, { label, icon }) => make(document, "span", { className: "marked" }, drawIcon(document, icon), label);
function radios(document, label, name, choices, first = choices[0]?.value) {
	const inputs = choices.map(({ value }) => make(document, "input", {
		type: "radio",
		name,
		value,
		checked: value === first
	}));
	return {
		element: make(document, "fieldset", {}, make(document, "legend", {}, label), ...inputs.map((input, index) => make(document, "label", {}, input, marked(document, choices[index])))),
		value: () => inputs.find((input) => input.checked)?.value ?? ""
	};
}
// src/definition-store.ts
var FORMAT_VERSION = 1;
var isRecord$1 = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
var isDefinition = (value) => isRecord$1(value) && [
	"id",
	"kind",
	"name",
	"use"
].every((key) => typeof value[key] === "string") && value.id !== "" && (value.value === void 0 || typeof value.value === "string") && (value.scope === "global" || value.scope === "sprite");
/** What a menu saves: the id, and the name for when the definition is not there. */
var menuValue = ({ id, name }) => `${id}:${name}`;
function readMenuValue(value) {
	const text = typeof value === "string" ? value : "";
	const end = text.indexOf(":");
	return end > 0 ? {
		id: text.slice(0, end),
		name: text.slice(end + 1)
	} : void 0;
}
/** Not `randomUUID`, which a page without HTTPS does not have. */
function randomId() {
	return [...crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
var DefinitionStore = class {
	constructor(runtime, storageKey, defaultUse, valueKinds = /* @__PURE__ */ new Set(), newId = randomId) {
		this.runtime = runtime;
		this.storageKey = storageKey;
		this.defaultUse = defaultUse;
		this.valueKinds = valueKinds;
		this.newId = newId;
		this.fields = [];
		this.listeners = /* @__PURE__ */ new Set();
		this.byId = /* @__PURE__ */ new Map();
		this.removed = /* @__PURE__ */ new WeakSet();
		this.listedCount = 0;
		for (const event of ["PROJECT_CHANGED", "PROJECT_LOADED"]) runtime.on(event, () => this.forget());
		runtime.on("targetWasRemoved", (target) => {
			if (target) this.removed.add(target);
			this.forget();
			this.forgetTargets();
		});
		runtime.on("RUNTIME_DISPOSED", () => {
			this.forget();
			this.known = void 0;
			this.forgetTargets();
		});
	}
	/** Tells the store which menus hold definitions, so that it can count, rename and repair what they refer to. */
	registerField(field) {
		if (this.fieldFor(field.opcode, field.field)) return;
		this.fields.push(field);
		this.uses = void 0;
	}
	fieldFor(opcode, field) {
		return this.fields.find((item) => item.opcode === opcode && item.field === field);
	}
	/** Called after a definition was made, changed or removed, also by a repair. */
	onChange(listener) {
		this.listeners.add(listener);
		return () => void this.listeners.delete(listener);
	}
	/** All definitions: those of the stage, then sprite by sprite. */
	all() {
		return [...this.read().values()];
	}
	find(id) {
		const found = this.read().get(id);
		if (found) return found;
		this.index = void 0;
		return this.read().get(id);
	}
	/** What the menus of a sprite or the stage offer: its own ones, and the global ones of the others. */
	visibleTo(targetId, kind, use) {
		this.index = void 0;
		return this.all().filter((item) => item.kind === kind && (use === void 0 || item.use === use) && (item.scope === "global" || item.ownerId === targetId));
	}
	/** A name is unique among the definitions of one kind in one sprite or the stage. */
	nameProblem(ownerId, kind, name, exceptId) {
		const wanted = name.trim();
		if (!wanted) return "empty";
		return this.all().some((item) => item.ownerId === ownerId && item.kind === kind && item.name === wanted && item.id !== exceptId) ? "taken" : void 0;
	}
	create(ownerId, { kind, name, scope, use, value }) {
		this.requireName(ownerId, kind, name);
		const id = this.add(this.original(ownerId), {
			id: this.newId(),
			kind,
			name: name.trim(),
			scope,
			use,
			...value === void 0 ? {} : { value }
		});
		this.changed();
		return this.find(id);
	}
	/** The id stays, so blocks and values that were kept still mean the same definition. */
	update(id, { name, value }) {
		const before = this.require(id);
		this.requireName(before.ownerId, before.kind, name, id);
		const owner = this.original(before.ownerId);
		const next = name.trim();
		this.write(owner, this.stored(owner).map((item) => isDefinition(item) && item.id === id ? {
			...item,
			name: next,
			...value === void 0 ? {} : { value }
		} : item));
		this.point(this.references().get(id)?.places ?? [], {
			id,
			name: next
		});
		this.changed();
	}
	/** Blocks that refer to it stay, and do so without a definition. */
	remove(id) {
		const owner = this.original(this.require(id).ownerId);
		this.write(owner, this.stored(owner).filter((item) => !isDefinition(item) || item.id !== id));
		this.changed();
	}
	/** What blocks refer to without a definition, such as after its sprite was deleted. */
	missing() {
		return [...this.references().values()].filter(({ id }) => !this.find(id));
	}
	/** What blocks show for each definition that they refer to: its name and its owner's, or nothing when missing. */
	shownNames() {
		return new Map([...this.references().keys()].map((id) => {
			const found = this.find(id);
			return [id, found ? JSON.stringify([found.name, found.ownerName]) : ""];
		}));
	}
	/** Defines a missing one again, on the stage, under the id that the blocks have. */
	restore(id, details = {}) {
		const lost = this.missing().find((item) => item.id === id);
		if (!lost) throw new Error("Nothing refers to this definition, or it is defined.");
		this.restoreOnStage({
			...lost,
			name: details.name ?? lost.name
		}, details.value);
		this.changed();
		return this.find(id);
	}
	stageId() {
		return this.originals().find((target) => target.isStage)?.id;
	}
	/** The values that menus have for one id: the name in them can differ while it is missing. */
	savedValues({ places }) {
		return [...new Set(places.map(({ targetId, blockId, field }) => String(this.original(targetId).blocks._blocks[blockId]?.fields?.[field]?.value)))];
	}
	/** The blocks that refer to a definition. */
	placesOf(id) {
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
	reconcile() {
		const targets = this.originals();
		if (!targets.some((target) => target.isStage)) return false;
		this.forget();
		const before = this.known;
		this.known = new Set(targets);
		const renewed = this.renewRepeated(targets);
		const own = this.giveOwn();
		const restored = before ? this.restoreFor(targets, before) : {
			defined: false,
			pointed: false
		};
		let pointed = renewed.pointed || own.pointed || restored.pointed;
		for (const { id, places } of [...this.references().values()]) {
			const definition = this.find(id);
			if (definition) pointed = this.point(places, definition) || pointed;
		}
		if (renewed.defined || own.defined || restored.defined || pointed) this.changed();
		return pointed;
	}
	/** Whether sprites were added or removed since the last `reconcile`. Cheap enough to ask at every frame. */
	targetsChanged() {
		const { known } = this;
		if (!known) return true;
		let count = 0;
		for (const target of this.runtime.targets) {
			if (target.isOriginal === false) continue;
			if (!known.has(target)) return true;
			count += 1;
		}
		return count !== known.size;
	}
	renewRepeated(targets) {
		const repair = {
			defined: false,
			pointed: false
		};
		const seen = /* @__PURE__ */ new Map();
		for (const target of targets) {
			const renewed = /* @__PURE__ */ new Map();
			const items = this.stored(target).flatMap((item) => {
				if (!isDefinition(item)) return [item];
				const first = seen.get(item.id);
				if (!first) {
					seen.set(item.id, item.scope);
					return [item];
				}
				if (first === "global" && item.scope === "global") return [];
				const next = {
					...item,
					id: this.newId()
				};
				renewed.set(item.id, next);
				seen.set(next.id, next.scope);
				return [next];
			});
			if (items.length === this.stored(target).length && !renewed.size) continue;
			const references = this.references();
			for (const [old, next] of renewed) {
				const places = references.get(old)?.places.filter(({ targetId }) => targetId === target.id) ?? [];
				repair.pointed = this.point(places, next) || repair.pointed;
			}
			this.write(target, items);
			repair.defined = true;
		}
		return repair;
	}
	giveOwn() {
		const repair = {
			defined: false,
			pointed: false
		};
		for (const { id, places } of [...this.references().values()]) {
			const definition = this.find(id);
			if (definition?.scope !== "sprite") continue;
			const { kind, name, use, value } = definition;
			for (const targetId of new Set(places.map((place) => place.targetId))) {
				if (targetId === definition.ownerId) continue;
				const target = this.original(targetId);
				const same = this.all().find((item) => item.ownerId === targetId && item.kind === kind && item.use === use && item.name === name && item.value === value);
				const own = same?.id ?? this.add(target, {
					id: this.newId(),
					kind,
					use,
					name: this.freeName(targetId, kind, name),
					scope: target.isStage ? "global" : "sprite",
					...value === void 0 ? {} : { value }
				});
				repair.pointed = this.point(places.filter((place) => place.targetId === targetId), this.find(own)) || repair.pointed;
				repair.defined || (repair.defined = !same);
			}
		}
		return repair;
	}
	restoreFor(targets, before) {
		const repair = {
			defined: false,
			pointed: false
		};
		const old = new Set(targets.filter((target) => before.has(target)).map(({ id }) => id));
		if (old.size === targets.length) return repair;
		for (const lost of this.missing()) {
			if (this.valueKinds.has(lost.kind) || lost.places.some(({ targetId }) => old.has(targetId))) continue;
			repair.pointed = this.restoreOnStage(lost) || repair.pointed;
			repair.defined = true;
		}
		return repair;
	}
	restoreOnStage({ id, kind, name, use, places }, value) {
		const stage = this.originals().find((target) => target.isStage);
		if (!stage) return false;
		const free = this.freeName(stage.id, kind, name || "?");
		this.add(stage, {
			id,
			kind,
			use: use ?? this.defaultUse,
			scope: "global",
			name: free,
			...value === void 0 ? {} : { value }
		});
		return this.point(places, {
			id,
			name: free
		});
	}
	read() {
		if (this.index) return this.index;
		const index = /* @__PURE__ */ new Map();
		for (const target of this.originals()) for (const item of this.stored(target)) {
			if (!isDefinition(item) || index.has(item.id)) continue;
			const { id, kind, name, scope, use, value } = item;
			index.set(id, {
				id,
				kind,
				name,
				scope,
				use,
				...value === void 0 ? {} : { value },
				ownerId: target.id,
				ownerName: target.isStage ? void 0 : target.getName?.() ?? ""
			});
		}
		this.index = index;
		return index;
	}
	references() {
		if (this.uses) return this.uses;
		const uses = /* @__PURE__ */ new Map();
		const byOpcode = /* @__PURE__ */ new Map();
		for (const item of this.fields) byOpcode.set(item.opcode, [...byOpcode.get(item.opcode) ?? [], item]);
		for (const target of this.originals()) for (const [blockId, block] of Object.entries(target.blocks._blocks)) for (const { field, kind, use } of block && byOpcode.get(block.opcode) || []) {
			const found = readMenuValue(block.fields?.[field]?.value);
			if (!found) continue;
			const known = uses.get(found.id) ?? {
				...found,
				kind,
				use,
				places: []
			};
			known.use ?? (known.use = use);
			known.places.push({
				targetId: target.id,
				blockId,
				field
			});
			uses.set(found.id, known);
		}
		this.uses = uses;
		return uses;
	}
	/** Makes blocks refer to a definition. Returns whether any did not already. */
	point(places, definition) {
		const value = menuValue(definition);
		let changed = false;
		for (const { targetId, blockId, field } of places) {
			const { blocks } = this.original(targetId);
			const saved = blocks._blocks[blockId]?.fields?.[field];
			if (!saved || saved.value === value) continue;
			saved.value = value;
			blocks.resetCache?.();
			changed = true;
		}
		this.uses = void 0;
		return changed;
	}
	/**
	* A clone too. Scripts ask for each event they send, so the list is not read again while it is the same: the VM makes
	* a new one to remove a target, and adds at the end.
	*/
	target(id) {
		const { targets } = this.runtime;
		if (targets !== this.listed || targets.length < this.listedCount) {
			this.forgetTargets();
			this.listed = targets;
		}
		for (; this.listedCount < targets.length; this.listedCount += 1) {
			const target = targets[this.listedCount];
			if (!this.removed.has(target)) this.byId.set(target.id, target);
		}
		return this.byId.get(id);
	}
	forgetTargets() {
		this.byId.clear();
		this.listed = void 0;
		this.listedCount = 0;
	}
	originals() {
		const targets = this.runtime.targets.filter((target) => target.isOriginal !== false);
		return [...targets.filter((target) => target.isStage), ...targets.filter((target) => !target.isStage)];
	}
	original(id) {
		const target = this.originals().find((item) => item.id === id);
		if (!target) throw new Error("The sprite is gone.");
		return target;
	}
	/** Also what this version cannot read, so that it is not lost when the project is saved. */
	stored(target) {
		const saved = target.extensionStorage?.[this.storageKey];
		return isRecord$1(saved) && Array.isArray(saved.definitions) ? saved.definitions : [];
	}
	write(target, definitions) {
		const storage = target.extensionStorage ?? (target.extensionStorage = {});
		const saved = storage[this.storageKey];
		const { version, ...rest } = isRecord$1(saved) ? { ...saved } : {};
		delete rest.definitions;
		storage[this.storageKey] = definitions.length === 0 && Object.keys(rest).length === 0 ? void 0 : {
			...rest,
			version: version ?? FORMAT_VERSION,
			definitions
		};
		this.index = void 0;
	}
	add(target, definition) {
		this.write(target, [...this.stored(target), definition]);
		return definition.id;
	}
	freeName(ownerId, kind, name) {
		let free = name;
		for (let count = 2; this.nameProblem(ownerId, kind, free) === "taken"; count += 1) free = `${name}${count}`;
		return free;
	}
	require(id) {
		const found = this.find(id);
		if (!found) throw new Error("The definition is gone.");
		return found;
	}
	requireName(ownerId, kind, name, exceptId) {
		const problem = this.nameProblem(ownerId, kind, name, exceptId);
		if (problem) throw new Error(problem === "empty" ? "A definition needs a name." : `"${name.trim()}" is already defined here.`);
	}
	forget() {
		this.index = void 0;
		this.uses = void 0;
	}
	changed() {
		this.forget();
		this.runtime.emitProjectChanged?.();
		for (const listener of this.listeners) listener();
	}
};
// src/definition-menu.ts
/**
* What a menu offers in a sprite, by owner: first the ones only for this sprite, then the global ones of the stage and
* of each sprite that has any. `text` is the short name; the menu shows it under that of its owner.
*/
function menuGroups(store, targetId, kind, use, texts, useIcon) {
	const visible = store.visibleTo(targetId, kind, use);
	const item = (definition) => ({
		text: definition.name,
		value: menuValue(definition),
		icon: useIcon?.(definition.use)
	});
	const groups = [{
		text: texts.onlyThisSprite,
		icon: "sprite",
		items: visible.filter(({ scope }) => scope === "sprite").map(item)
	}];
	const owners = /* @__PURE__ */ new Map();
	for (const definition of visible) {
		if (definition.scope === "sprite") continue;
		let group = owners.get(definition.ownerId);
		if (!group) {
			group = definition.ownerName === void 0 ? {
				text: texts.stage,
				icon: "stage",
				items: []
			} : {
				text: definition.ownerName,
				icon: "all",
				items: []
			};
			owners.set(definition.ownerId, group);
			groups.push(group);
		}
		group.items.push(item(definition));
	}
	const missing = store.missing().filter((lost) => lost.kind === kind && (use === void 0 || lost.use === use) && lost.places.some((place) => place.targetId === targetId));
	groups.push({
		text: texts.missingGroup,
		icon: "missing",
		items: missing.flatMap((lost) => store.savedValues(lost).map((value) => ({
			text: texts.missing(readMenuValue(value).name),
			value
		})))
	});
	return groups.filter(({ items }) => items.length > 0);
}
/** The same in one level: what a block shows, and the whole menu where the editor cannot show it by owner. */
function menuItems(store, targetId, kind, use, texts) {
	return menuGroups(store, targetId, kind, use, texts).flatMap(({ text: owner, items }) => items.map(({ text, value }) => {
		const definition = store.find(readMenuValue(value).id);
		return {
			value,
			text: definition && definition.ownerId !== targetId ? texts.within(owner, text) : text
		};
	}));
}
// node_modules/.pnpm/@kubohiroya+turbowarp-runtime-adapter@0.8.4/node_modules/@kubohiroya/turbowarp-runtime-adapter/dist/ports.js
/**
* How an extension uses the symbols of Named Values and the functions of Named Functions. Those two decide who may use
* what; nothing here repeats their rules. Ports are looked up at each use, so the order of loading does not matter.
*/
var SYMBOLS_PORT = Symbol.for("@kubohiroya/turbowarp-named-values/symbols/v1");
var FUNCTION_CALLS_PORT = Symbol.for("@kubohiroya/turbowarp-named-functions/function-calls/v1");
var ERRORS_PORT = Symbol.for("@kubohiroya/turbowarp-named-functions/errors/v1");
/** Undefined when Named Functions is missing or too old to report failure and cancellation. */
function functionsOf(runtime) {
	const port = runtime && Reflect.get(runtime, FUNCTION_CALLS_PORT);
	return typeof port?.callResult === "function" ? port : void 0;
}
/**
* Whether the `try` block of Named Functions 0.36.0 or later would catch an error of a block that this thread runs now.
* An extension that keeps its failures for a block such as `last error` throws the error instead, or rejects its
* promise, when this is true. Ask when the block fails: after a wait, the script can have left the `try`.
*/
function catchesErrors(runtime, thread) {
	const port = runtime && Reflect.get(runtime, ERRORS_PORT);
	return thread !== void 0 && port?.catches?.(thread) === true;
}
// src/definitions-port.ts
function offerSymbols(runtime, store, parts) {
	const port = Object.freeze({
		...parts,
		registerMenu: ({ opcode, field, use }) => store.registerField({
			opcode,
			field,
			kind: SYMBOL_KIND,
			use
		}),
		valueOf: symbolText,
		onChange: (listener) => store.onChange(listener)
	});
	Object.assign(runtime, { [SYMBOLS_PORT]: port });
}
// src/definition-texts.ts
var english$2 = (noun, change, plural = `${noun}s`) => ({
	make: `Make a ${noun}`,
	manage: `Manage ${plural}`,
	makeTitle: (where) => `New ${noun} in ${where}`,
	name: "Name",
	value: "Value",
	valueIs: (value) => `Value: ${value}`,
	use: "Use",
	general: "General",
	event: "Event",
	scope: "Scope",
	everySprite: "For all sprites",
	onlyThisSprite: "For this sprite only",
	stageScope: `A ${noun.toLowerCase()} of the stage is for all sprites.`,
	scopeOf: (scope) => `Scope: ${scope}`,
	scopeFixed: "The scope cannot be changed later.",
	savedOnlyInUse: `${plural} are saved only while the project has a block of this extension.`,
	ok: "OK",
	cancel: "Cancel",
	close: "Close",
	empty: "Enter a name.",
	taken: (name) => `"${name}" is already defined here.`,
	stage: "Stage",
	within: (owner, name) => `${owner}: ${name}`,
	none: `There are no ${plural.toLowerCase()} yet.`,
	uses: (count) => count === 1 ? "used by 1 block" : `used by ${count} blocks`,
	change,
	changeTitle: (name) => `${change} "${name}"`,
	remove: "Delete",
	removeTitle: (name) => `Delete "${name}"?`,
	removeInUse: (count) => `${count === 1 ? "1 block uses" : `${count} blocks use`} this ${noun.toLowerCase()}. They stay, without a definition.`,
	removeUnused: `No block uses this ${noun.toLowerCase()}.`,
	missing: (name) => `⚠ ${name} (not defined)`,
	missingGroup: "Not defined",
	missingNote: `Blocks use these ${plural.toLowerCase()}, but they were deleted, or the sprite that defined them was.`,
	restore: "Define on the stage"
});
var japanese$2 = (noun, change) => ({
	make: `${noun}を作る`,
	manage: `${noun}を管理`,
	makeTitle: (where) => `新しい${noun}（${where}）`,
	name: "名前",
	value: "値",
	valueIs: (value) => `値：${value}`,
	use: "用途",
	general: "一般",
	event: "イベント",
	scope: "範囲",
	everySprite: "すべて",
	onlyThisSprite: "このスプライトのみ",
	stageScope: `ステージの${noun}の範囲は、いつも「すべて」です。`,
	scopeOf: (scope) => `範囲：${scope}`,
	scopeFixed: "範囲は、あとから変えられません。",
	savedOnlyInUse: `${noun}が保存されるのは、この拡張機能のブロックがプロジェクトにある間だけです。`,
	ok: "OK",
	cancel: "キャンセル",
	close: "閉じる",
	empty: "名前を入れてください。",
	taken: (name) => `「${name}」は、ここにもう定義されています。`,
	stage: "ステージ",
	within: (owner, name) => `${owner}：${name}`,
	none: `${noun}はまだありません。`,
	uses: (count) => `${count}個のブロックで使用`,
	change: `${change}を変える`,
	changeTitle: (name) => `「${name}」の${change}を変える`,
	remove: "削除",
	removeTitle: (name) => `「${name}」を削除しますか？`,
	removeInUse: (count) => `${count}個のブロックがこの${noun}を使っています。ブロックは、定義がないまま残ります。`,
	removeUnused: `この${noun}を使っているブロックはありません。`,
	missing: (name) => `⚠ ${name}（定義なし）`,
	missingGroup: "定義なし",
	missingNote: `ブロックで使われていますが、${noun}か、それを定義したスプライトが削除されています。`,
	restore: "ステージに定義する"
});
var symbolTexts = (inJapanese) => inJapanese ? japanese$2("シンボル", "名前") : english$2("Symbol", "Rename");
var constantTexts = (inJapanese) => inJapanese ? japanese$2("定数", "名前と値") : english$2("Constant", "Change");
// src/states.ts
/**
* The state of the stage or of a sprite, as text: its variables and lists, position and looks, and all its clones.
* It is like an object whose fields are saved: a variable that is marked as transient is left out, and stays as it is
* when a state is put back. Scope variables are never part of it, so they are the place for the text itself.
*/
var STATE_KIND = "state";
var PROJECT = "_project_";
var STAGE = "_stage_";
/** The use of a name for a state that scripts record while the project runs. It has no value in the project. */
var RECORD_USE = "_record_";
var LOOK_FIELDS = [
	"x",
	"y",
	"direction",
	"size",
	"visible",
	"draggable",
	"rotationStyle",
	"currentCostume",
	"volume",
	"tempo"
];
var KIND = "project-state";
var VERSION = 1;
var isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
var parse = (text) => {
	try {
		return JSON.parse(String(text));
	} catch {
		return;
	}
};
var NUMBERS = {
	NaN: NaN,
	Infinity: Infinity,
	"-Infinity": -Infinity,
	"-0": -0
};
var INVALID = Symbol("invalid");
/** Whether JSON keeps all of a value: not a function, an object of another extension, or one that contains itself. */
function isJson(value, around = []) {
	if (typeof value !== "object" || value === null) return value === null || ["string", "boolean"].includes(typeof value) || Number.isFinite(value);
	const prototype = Object.getPrototypeOf(value);
	return !around.includes(value) && (Array.isArray(value) || prototype === Object.prototype || prototype === null) && Object.values(value).every((part) => isJson(part, [...around, value]));
}
var canSave = (value) => value === void 0 || typeof value === "number" || isJson(value);
/** JSON has no such numbers. Objects are marked, to tell them from these. */
function encode(value) {
	if (typeof value === "number" && (!Number.isFinite(value) || Object.is(value, -0))) return { $number: Object.is(value, -0) ? "-0" : String(value) };
	return typeof value === "object" && value !== null ? { $value: value } : value ?? "";
}
function decode(value) {
	if ([
		"string",
		"number",
		"boolean"
	].includes(typeof value)) return value;
	if (isRecord(value) && Object.keys(value).length === 1) {
		if ("$value" in value) return holdValue(value.$value);
		if (Object.hasOwn(NUMBERS, String(value.$number))) return NUMBERS[String(value.$number)];
	}
	return INVALID;
}
/** INVALID when the value is none of that type. */
function decodeAny(value, type) {
	if (type !== "list") return decode(value);
	if (!Array.isArray(value)) return INVALID;
	const items = value.map(decode);
	return items.includes(INVALID) ? INVALID : items;
}
var partOf = (type) => type === "list" ? "lists" : "variables";
/** A variable can have any name, also `__proto__`. */
var put = (record, name, value) => Object.defineProperty(record, name, {
	value,
	configurable: true,
	enumerable: true,
	writable: true
});
var get = (record, key) => isRecord(record) && Object.hasOwn(record, key) ? record[key] : void 0;
var isNumber = (value) => typeof decode(value) === "number";
/** Two records with the same content are the same text, whatever was made first. */
var inOrder = (value) => isRecord(value) ? Object.keys(value).sort().map((key) => [key, inOrder(value[key])]) : value;
var LOOKS = {
	...Object.fromEntries([
		"x",
		"y",
		"direction",
		"size",
		"volume",
		"tempo"
	].map((name) => [name, isNumber])),
	...Object.fromEntries([
		"rotationStyle",
		"costume",
		"costumeId"
	].map((name) => [name, (value) => typeof value === "string"])),
	...Object.fromEntries(["visible", "draggable"].map((name) => [name, (value) => typeof value === "boolean"])),
	order: Number.isInteger,
	effects: (value) => isRecord(value) && Object.values(value).every(isNumber)
};
var isBody = (item) => isRecord(item) && isRecord(item.variables) && isRecord(item.lists) && Object.entries(LOOKS).every(([key, fits]) => item[key] === void 0 || fits(item[key])) && Object.values(item.variables).every((value) => decode(value) !== INVALID) && Object.values(item.lists).every((value) => decodeAny(value, "list") !== INVALID);
function isSavedTarget(item) {
	if (!isBody(item)) return false;
	const { name, isStage, ids, clones } = item;
	return typeof name === "string" && typeof isStage === "boolean" && isRecord(ids) && isRecord(ids.variables) && isRecord(ids.lists) && (clones === void 0 || Array.isArray(clones) && clones.every(isBody));
}
/** `newer` when a later version of this extension wrote it. */
function readState(text) {
	const state = parse(text);
	if (!isRecord(state) || state.kind !== KIND || typeof state.version !== "number") return void 0;
	if (state.version > VERSION) return "newer";
	return Array.isArray(state.targets) && state.targets.every(isSavedTarget) ? state.targets : void 0;
}
var savedTargets = (text) => {
	const saved = readState(text);
	return Array.isArray(saved) ? saved : [];
};
function countState(text) {
	const saved = savedTargets(text);
	const size = (values) => Object.keys(values).length;
	return {
		variables: saved.reduce((sum, { variables, lists }) => sum + size(variables) + size(lists), 0),
		sprites: saved.filter(({ isStage }) => !isStage).length,
		clones: saved.reduce((sum, { clones }) => sum + (clones?.length ?? 0), 0)
	};
}
var States = class {
	constructor(runtime, options) {
		this.runtime = runtime;
		this.options = options;
		this.lastProblem = "";
		this.lastWorked = true;
		this.names = /* @__PURE__ */ new Map();
		this.pending = /* @__PURE__ */ new Map();
		this.before = /* @__PURE__ */ new Map();
		this.layersBefore = [];
		this.problems = {
			refused: /* @__PURE__ */ new Set(),
			absent: /* @__PURE__ */ new Set(),
			reset: /* @__PURE__ */ new Set(),
			kept: /* @__PURE__ */ new Set()
		};
		this.records = /* @__PURE__ */ new Map();
		runtime.on("PROJECT_START", () => {
			this.begin();
			for (const target of this.originals()) for (const block of Object.values(target.blocks._blocks)) if (block?.opcode === options.atFlag && !this.putBack(this.preparedText(block.fields?.STATE?.value))) return;
		});
		runtime.on("PROJECT_STOP_ALL", () => {
			this.pending.clear();
			this.before.clear();
			this.records.clear();
		});
		runtime.on("RUNTIME_DISPOSED", () => {
			this.pending.clear();
			this.before.clear();
			this.records.clear();
			this.names.clear();
		});
		runtime.on("BEFORE_EXECUTE", () => {
			this.followSprites();
			if (this.pending.size) this.finish();
		});
	}
	originals() {
		return this.runtime.targets.filter((target) => target.isOriginal !== false);
	}
	/** What `who` in a menu stands for. */
	chosen(who) {
		const originals = this.originals();
		return who === "_project_" ? originals : originals.filter((target) => who === "_stage_" ? target.isStage : !target.isStage && target.getName() === who);
	}
	variables(target) {
		return Object.values(target.variables).filter((variable) => (variable?.type === "" || variable?.type === "list") && !variable.isCloud);
	}
	/** The names of all marked ones, to show them. */
	transientNames() {
		return this.originals().flatMap((target) => this.variables(target).filter(({ id }) => this.isTransient(target, id)).map(({ name }) => name));
	}
	isTransient(target, id) {
		return this.marks(target).includes(id);
	}
	/** The mark is with the sprite, so it goes along when the sprite is saved in a file. */
	setTransient(target, ids, on) {
		const marks = [...this.marks(target).filter((id) => target.variables[id] && !ids.includes(id)), ...on ? ids : []];
		const storage = target.extensionStorage ?? (target.extensionStorage = {});
		const saved = storage[this.options.storageKey];
		const { transient, version, ...rest } = isRecord(saved) ? saved : {};
		storage[this.options.storageKey] = marks.length || Object.keys(rest).length ? {
			version: version ?? 1,
			...rest,
			...marks.length ? { transient: marks } : {}
		} : void 0;
		this.runtime.emitProjectChanged?.();
		this.options.onChange("marks");
	}
	marks(target) {
		const saved = target.extensionStorage?.[this.options.storageKey];
		return isRecord(saved) && Array.isArray(saved.transient) ? saved.transient : [];
	}
	/** From the back. */
	layers() {
		const sprites = this.runtime.targets.filter((target) => !target.isStage);
		const at = new Map(sprites.map((target, index) => [target, target.getLayerOrder() ?? index]));
		return sprites.sort((one, other) => at.get(one) - at.get(other));
	}
	/** Empty when there is no such sprite. */
	capture(who) {
		const texts = this.options.texts();
		const chosen = this.chosen(who);
		if (!chosen.length) {
			this.lastProblem = texts.noSprite(who);
			this.lastWorked = false;
			return "";
		}
		const layers = this.layers();
		const unsaved = /* @__PURE__ */ new Set();
		const body = (target, original) => {
			const saved = {
				variables: {},
				lists: {}
			};
			for (const { id, name, type, value } of this.variables(target)) {
				if (this.isTransient(original, id)) continue;
				if (type === "list" ? value.every(canSave) : canSave(value)) put(saved[partOf(type)], name, type === "list" ? value.map(encode) : encode(value));
				else unsaved.add(name);
			}
			const costume = target.getCostumes()[target.currentCostume];
			return Object.assign(saved, target.isStage ? { tempo: encode(target.tempo ?? 60) } : {
				x: encode(target.x),
				y: encode(target.y),
				direction: encode(target.direction),
				size: encode(target.size),
				visible: target.visible,
				draggable: target.draggable,
				rotationStyle: target.rotationStyle,
				order: layers.indexOf(target)
			}, costume && {
				costume: costume.name,
				costumeId: costume.assetId
			}, {
				volume: encode(target.volume),
				effects: Object.fromEntries(Object.entries(target.effects).map(([name, value]) => [name, encode(value)]))
			});
		};
		const targets = chosen.map((target) => {
			const ids = {
				variables: {},
				lists: {}
			};
			for (const { id, name, type } of this.variables(target)) put(ids[partOf(type)], name, id);
			return {
				name: target.getName(),
				isStage: target.isStage === true,
				...body(target, target),
				ids,
				...target.isStage ? {} : { clones: this.clonesOf(target).map((clone) => body(clone, target)) }
			};
		});
		this.lastWorked = true;
		this.lastProblem = unsaved.size ? texts.unsaved([...unsaved].join(", ")) : "";
		return JSON.stringify({
			kind: KIND,
			version: VERSION,
			targets
		});
	}
	clonesOf(original) {
		return this.runtime.targets.filter((target) => target.sprite === original.sprite && target !== original);
	}
	/** Which target is which saved one: by the ids of its variables, as sprites can be renamed, and then by name. */
	match(saved) {
		const found = /* @__PURE__ */ new Map();
		const open = new Set(saved);
		const originals = this.originals();
		const named = (target, item) => item.name === target.getName();
		const shares = (target, item) => [item.ids.variables, item.ids.lists].some((ids) => Object.values(ids).some((id) => target.variables[String(id)]));
		const passes = [
			(target, item) => named(target, item) && shares(target, item),
			shares,
			named
		];
		for (const fits of passes) for (const target of originals) {
			if (found.has(target)) continue;
			const item = [...open].find((each) => target.isStage ? each.isStage : !each.isStage && fits(target, each));
			if (!item) continue;
			found.set(target, item);
			open.delete(item);
		}
		return found;
	}
	/** `value` is what a menu of prepared states has. */
	restorePrepared(value) {
		this.begin();
		this.putBack(this.preparedText(value), this.definition(value)?.use === "_record_" ? this.options.texts().notRecorded : void 0);
		this.finish();
	}
	/** Reads and checks all before it changes any. Undefined stands for a state that is not defined. */
	restore(text) {
		this.begin();
		this.putBack(text);
		this.finish();
	}
	preparedText(value) {
		const state = this.definition(value);
		return state?.use === "_record_" ? this.records.get(state.id) : state && (state.value ?? "");
	}
	definition(menuValue) {
		const id = readMenuValue(menuValue)?.id;
		const state = id === void 0 ? void 0 : this.options.store.find(id);
		return state?.kind === "state" ? state : void 0;
	}
	/** Keeps the present state under a name. One that cannot be taken leaves the earlier one. */
	record(who, menuValue) {
		const name = this.definition(menuValue);
		if (name?.use !== "_record_") {
			this.lastProblem = this.options.texts().noRecordName;
			this.lastWorked = false;
			return;
		}
		const text = this.capture(who);
		if (text !== "") this.records.set(name.id, text);
	}
	isRecorded(menuValue) {
		return this.records.has(this.definition(menuValue)?.id ?? "");
	}
	begin() {
		this.pending.clear();
		this.before.clear();
		this.layersBefore = this.layers();
		this.problems = {
			refused: /* @__PURE__ */ new Set(),
			absent: /* @__PURE__ */ new Set(),
			reset: /* @__PURE__ */ new Set(),
			kept: /* @__PURE__ */ new Set()
		};
		this.lastProblem = "";
		this.lastWorked = true;
	}
	/** The stage and sprites themselves. Of two states with the same sprite, the later one counts. False when it failed and all was undone. */
	putBack(text, without = this.options.texts().noState) {
		const texts = this.options.texts();
		const saved = readState(text);
		const matched = Array.isArray(saved) ? this.match(saved) : /* @__PURE__ */ new Map();
		const next = new Map([...this.pending, ...matched]);
		const others = this.runtime.targets.filter((target) => target.isOriginal === false && ![...next.keys()].some(({ sprite }) => sprite === target.sprite)).length;
		const clones = [...next.values()].reduce((sum, item) => sum + (item.clones?.length ?? 0), others);
		const refused = text === void 0 ? without : saved === "newer" ? texts.newer : !saved ? texts.unreadable : clones > (this.runtime.runtimeOptions?.maxClones ?? 300) ? texts.tooMany : void 0;
		if (refused !== void 0) this.problems.refused.add(refused);
		else {
			const found = new Set(matched.values());
			for (const item of saved) if (!found.has(item)) this.problems.absent.add(item.name);
			if (!this.attempt(() => {
				for (const [target, item] of matched) {
					this.remember(target);
					this.pending.set(target, item);
					this.apply(target, target, item, item);
				}
			})) return false;
		}
		this.tell();
		return true;
	}
	remember(target) {
		if (this.before.has(target)) return;
		this.before.set(target, {
			values: Object.values(target.variables).flatMap((variable) => variable ? [[variable, variable.value]] : []),
			looks: Object.fromEntries(LOOK_FIELDS.map((name) => [name, target[name]])),
			effects: { ...target.effects },
			clones: this.clonesOf(target)
		});
	}
	/** All or nothing: when something fails, also in another extension that is told of a new clone, everything is as it was. */
	attempt(change) {
		try {
			change();
			return true;
		} catch (error) {
			console.error("Named Values could not put back a state.", error);
			this.undo();
			this.problems = {
				refused: /* @__PURE__ */ new Set([this.options.texts().failed(error instanceof Error ? error.message : String(error))]),
				absent: /* @__PURE__ */ new Set(),
				reset: /* @__PURE__ */ new Set(),
				kept: /* @__PURE__ */ new Set()
			};
			this.tell();
			return false;
		}
	}
	undo() {
		const each = (steps) => {
			for (const step of steps) try {
				step();
			} catch (error) {
				console.error("Named Values could not undo all of a state.", error);
			}
		};
		for (const [target, { values, looks, effects, clones }] of this.before) {
			const known = /* @__PURE__ */ new Set([target, ...clones]);
			each([...new Set([...this.clonesOf(target), ...target.sprite.clones ?? []].filter((clone) => !known.has(clone)))].map((clone) => () => this.runtime.targets.includes(clone) ? this.runtime.disposeTarget(clone) : clone.dispose?.()));
			for (const [variable, value] of values) {
				variable.value = value;
				if (variable.type === "list") variable._monitorUpToDate = false;
			}
			Object.assign(target, looks);
			Object.assign(target.effects, effects);
			each([
				() => target.updateAllDrawableProperties?.(),
				() => this.runtime.ext_scratch3_sound?._syncEffectsForTarget?.(target),
				() => this.runtime.requestTargetsUpdate?.(target)
			]);
		}
		each(this.layersBefore.filter((target) => this.runtime.targets.includes(target)).map((target) => () => target.goToFront()));
		this.before.clear();
		this.pending.clear();
	}
	/** The clones, and what is in front of what. */
	finish() {
		const orders = /* @__PURE__ */ new Map();
		const clones = [];
		const old = [...this.before.values()].flatMap((before) => before.clones);
		if (!this.attempt(() => {
			this.runtime.changeCloneCounter?.(-old.length);
			try {
				for (const [target, item] of this.pending) {
					if (item.order !== void 0) orders.set(target, item.order);
					for (const body of target.isStage ? [] : item.clones ?? []) {
						const clone = target.makeClone();
						if (!clone) throw new Error(this.options.texts().tooMany);
						this.runtime.addTarget(clone);
						this.runtime.stopForTarget(clone);
						this.apply(clone, target, body, item);
						if (body.order !== void 0) orders.set(clone, body.order);
						clones.push(clone);
					}
				}
			} finally {
				this.runtime.changeCloneCounter?.(old.length);
			}
			if (orders.size) {
				const layers = this.layers().filter((target) => !orders.has(target) && !old.includes(target));
				for (const [target, order] of [...orders].sort(([, one], [, other]) => one - other)) layers.splice(order, 0, target);
				for (const target of layers) target.goToFront();
			}
		})) return;
		this.pending.clear();
		this.before.clear();
		for (const clone of old) {
			this.runtime.disposeTarget(clone);
			this.runtime.stopForTarget(clone);
		}
		this.tell();
		for (const clone of clones) this.runtime.startHats(this.options.whenCloneRestored, null, clone);
	}
	tell() {
		const texts = this.options.texts();
		const { refused, absent, reset, kept } = this.problems;
		this.lastWorked = !refused.size;
		this.lastProblem = [
			...refused,
			...absent.size ? [texts.absent([...absent].join(", "))] : [],
			...reset.size ? [texts.reset([...reset].join(", "))] : [],
			...kept.size ? [texts.kept([...kept].join(", "))] : []
		].join(" ");
	}
	apply(target, original, body, item) {
		for (const variable of this.variables(target)) {
			if (this.isTransient(original, variable.id)) continue;
			const part = partOf(variable.type);
			const old = Object.entries(item.ids[part]).find(([, id]) => id === variable.id)?.[0];
			const owner = get(item.ids[part], variable.name);
			const saved = old !== void 0 ? get(body[part], old) : typeof owner === "string" && target.variables[owner] ? void 0 : get(body[part], variable.name);
			if (saved === void 0 && old !== void 0) {
				this.problems.kept.add(variable.name);
				continue;
			}
			if (saved === void 0) this.problems.reset.add(variable.name);
			variable.value = saved === void 0 ? variable.type === "list" ? [] : 0 : decodeAny(saved, variable.type);
			if (variable.type === "list") variable._monitorUpToDate = false;
		}
		const costumes = target.getCostumes();
		const named = costumes.findIndex(({ name }) => name === body.costume);
		const costume = named >= 0 ? named : body.costumeId === void 0 ? -1 : costumes.findIndex(({ assetId }) => assetId === body.costumeId);
		if (costume >= 0) target.setCostume(costume);
		else if (body.costume !== void 0) this.problems.absent.add(body.costume);
		const number = (value, otherwise) => value === void 0 ? otherwise : decode(value);
		if (target.isStage) target.tempo = number(body.tempo, target.tempo ?? 60);
		else {
			if (body.rotationStyle !== void 0) target.setRotationStyle(body.rotationStyle);
			target.setDirection(number(body.direction, target.direction));
			target.setSize(number(body.size, target.size));
			target.setXY(number(body.x, target.x), number(body.y, target.y), true);
			if (body.visible !== void 0) target.setVisible(body.visible);
			if (body.draggable !== void 0) target.setDraggable(body.draggable);
		}
		for (const [name, value] of Object.entries(body.effects ?? {})) target.setEffect(name, decode(value));
		target.volume = number(body.volume, target.volume);
		this.runtime.ext_scratch3_sound?._syncEffectsForTarget?.(target);
		this.runtime.requestTargetsUpdate?.(target);
	}
	/** The sprite that a state of one sprite is of. */
	spriteOf(text) {
		return [...this.match(savedTargets(text)).keys()][0]?.getName();
	}
	/** What to tell about a prepared state: the names of what differs from now, and of sprites whose clones would do nothing. */
	review({ use, value }) {
		const saved = savedTargets(value);
		const [problem, worked] = [this.lastProblem, this.lastWorked];
		const now = savedTargets(this.capture(use === "_project_" || use === "_stage_" ? use : this.spriteOf(value) ?? ""));
		this.lastProblem = problem;
		this.lastWorked = worked;
		const matched = this.match(saved);
		const content = (item) => item && JSON.stringify([item, ...item.clones ?? []].map((body) => inOrder(Object.fromEntries(Object.entries(body).filter(([key]) => ![
			"ids",
			"name",
			"clones",
			"order",
			"costumeId"
		].includes(key))))));
		const different = now.filter((item) => {
			const target = this.originals().find((each) => each.isStage ? item.isStage : !item.isStage && each.getName() === item.name);
			return content(target && matched.get(target)) !== content(item);
		}).map(({ name, isStage }) => isStage ? this.options.texts().stage : name);
		const found = new Set(matched.values());
		const still = [...matched].filter(([target, { clones }]) => clones?.length && !Object.values(target.blocks._blocks).some((block) => block?.opcode === this.options.whenCloneRestored)).map(([target]) => target.getName());
		return {
			different: [...different, ...saved.filter((item) => !found.has(item)).map(({ name }) => name)],
			still
		};
	}
	prepared() {
		return this.options.store.all().filter(({ kind, use }) => kind === "state" && use !== "_record_");
	}
	/** The names for states that scripts record. */
	recordNames() {
		return this.options.store.all().filter(({ kind, use }) => kind === "state" && use === "_record_");
	}
	/**
	* The VM renames sprites only in the menus of its own blocks, and duplicates them without what extensions store.
	* It has no event for a duplicate, so this is called with every frame.
	*/
	followSprites() {
		const originals = this.originals().filter(({ isStage }) => !isStage);
		if (originals.length === this.names.size && originals.every((target) => this.names.get(target.sprite) === target.getName())) return;
		const before = this.names;
		this.names = new Map(originals.map((target) => [target.sprite, target.getName()]));
		const renamed = new Map(originals.flatMap((target) => {
			const old = before.get(target.sprite);
			return old === void 0 || old === target.getName() ? [] : [[old, target.getName()]];
		}));
		if (before.size) {
			for (const target of originals) if (!before.has(target.sprite)) this.copyMarks(target, originals.filter(({ sprite }) => before.has(sprite)));
		}
		if (!renamed.size) return;
		let changed = false;
		for (const { blocks } of this.originals()) for (const block of Object.values(blocks._blocks)) {
			const field = block && this.options.who.has(block.opcode) ? block.fields?.WHO : void 0;
			const name = renamed.get(String(field?.value));
			if (name === void 0) continue;
			field.value = name;
			blocks.resetCache?.();
			changed = true;
		}
		if (changed) this.options.onChange("names");
	}
	/** A copy has other ids, and the name of its sprite with another number. */
	copyMarks(copy, others) {
		const base = (target) => target.getName().replace(/\d+$/, "");
		const names = (target) => JSON.stringify(this.variables(target).map(({ name, type }) => [name, type]).sort());
		const from = this.marks(copy).length ? void 0 : others.find((target) => this.marks(target).length && base(target) === base(copy) && names(target) === names(copy));
		if (!from) return;
		const marked = this.variables(from).filter(({ id }) => this.isTransient(from, id));
		this.setTransient(copy, this.variables(copy).filter(({ name, type }) => marked.some((each) => each.name === name && each.type === type)).map(({ id }) => id), true);
	}
};
// src/definition-tools.ts
var KINDS = {
	[SYMBOL_KIND]: {
		texts: symbolTexts,
		hasValue: false,
		uses: (texts) => [{
			value: GENERAL_USE,
			label: texts.general,
			icon: "general"
		}, {
			value: EVENT_USE,
			label: texts.event,
			icon: "event"
		}]
	},
	[CONSTANT_KIND]: {
		texts: constantTexts,
		hasValue: true,
		uses: () => []
	}
};
var latestKey = (kind, use = "") => `${kind}/${use}`;
var isKind = (kind) => Object.hasOwn(KINDS, kind);
/** What the extension and the editor need for the definitions that are made in dialogs: their menus, values and dialogs. */
var DefinitionTools = class {
	constructor(scratch, runtime, extensionId, isJapanese) {
		this.scratch = scratch;
		this.runtime = runtime;
		this.extensionId = extensionId;
		this.isJapanese = isJapanese;
		this.latest = /* @__PURE__ */ new Map();
		this.shown = /* @__PURE__ */ new Map();
		this.check = true;
		this.refresh = false;
		this.refreshPalette = false;
		this.store = new DefinitionStore(runtime, extensionId, GENERAL_USE, /* @__PURE__ */ new Set([STATE_KIND, ...Object.entries(KINDS).filter(([, { hasValue }]) => hasValue).map(([kind]) => kind)]));
		this.store.onChange(() => {
			this.check = this.refreshPalette = true;
		});
		for (const event of [
			"PROJECT_CHANGED",
			"PROJECT_LOADED",
			"targetWasRemoved"
		]) runtime.on(event, () => {
			this.check = true;
		});
		runtime.on("BEFORE_EXECUTE", () => this.step());
		offerSymbols(runtime, this.store, {
			menuItems: (targetId, use) => menuItems(this.store, targetId, SYMBOL_KIND, use, this.texts(SYMBOL_KIND)),
			resolveFor: (value, { callerTargetId, use }) => this.symbolFor(value, callerTargetId, use)
		});
		const { gui } = scratch;
		gui?.getBlockly?.().then((blockly) => this.attach(blockly)).catch(() => void 0);
	}
	/** Declares a menu of this extension's own blocks. */
	registerMenu(kind, opcode, field, use) {
		this.store.registerField({
			opcode,
			field,
			kind,
			use
		});
	}
	menu(kind, use) {
		const id = this.editedId();
		return id === void 0 ? [] : menuItems(this.store, id, kind, use, this.texts(kind));
	}
	/** What a new block from the palette has. Undefined when the edited sprite has none to offer. */
	paletteValue(kind, use) {
		const items = this.menu(kind, use).filter(({ value }) => this.store.find(readMenuValue(value).id));
		return (items.find(({ value }) => readMenuValue(value).id === this.latest.get(latestKey(kind, use))) ?? items[0])?.value;
	}
	/** The value of the constant that a menu has. Undefined without a definition. */
	constant(menuValue) {
		const id = readMenuValue(menuValue)?.id;
		const found = id === void 0 ? void 0 : this.store.find(id);
		return found?.kind === "constant" ? found.value ?? "" : void 0;
	}
	/** The constants, with the number of blocks that read each. */
	constants() {
		return this.store.all().filter(({ kind }) => kind === CONSTANT_KIND).map(({ id, name, value, ownerId }) => ({
			name,
			value: value ?? "",
			targetId: ownerId,
			read: this.store.placesOf(id).length
		}));
	}
	/** The value in scripts of the symbol that a menu has. It is the same with and without a definition. */
	valueOf(menuValue) {
		const found = readMenuValue(menuValue);
		return found ? symbolText(found.id) : "";
	}
	nameOf(value) {
		const id = readSymbol(value);
		return id && this.store.find(id)?.name || "";
	}
	/** With a use, the dialog has it chosen. */
	openMake(kind, use) {
		this.withOptions(kind, (options) => openMakeDialog(options, (made) => {
			this.latest.set(latestKey(kind), made.id).set(latestKey(kind, made.use), made.id);
		}, use));
	}
	openManage(kind) {
		this.withOptions(kind, (options) => openManageDialog(options));
	}
	buttonTexts(kind) {
		return this.texts(kind);
	}
	/** The id in the value of a menu or of a script, with and without a definition. */
	symbolId(value) {
		return readSymbol(value) ?? readMenuValue(value)?.id;
	}
	/** The symbol, if a script of the caller can use it for this. */
	symbolFor(value, callerId, use) {
		const failed = (code) => ({
			ok: false,
			code
		});
		const caller = this.store.target(callerId);
		if (!caller) return failed("NO_TARGET");
		const id = typeof value === "string" && value.trimStart().startsWith("{") ? readSymbol(value) : this.symbolId(value);
		if (!id) return failed("INVALID_SYMBOL");
		const found = this.store.find(id);
		if (!found) return failed("NOT_FOUND");
		if (found.kind !== "symbol") return failed("INVALID_SYMBOL");
		if (found.scope !== "global" && found.ownerId !== callerId) {
			const owner = this.store.target(found.ownerId);
			if (!caller.sprite || owner?.sprite !== caller.sprite) return failed("OUT_OF_SCOPE");
		}
		return use === void 0 || found.use === use ? {
			ok: true,
			value: found
		} : failed("WRONG_USE");
	}
	/** For when only what the palette tells has changed. */
	showPaletteAgain() {
		this.refreshPalette = true;
	}
	/** Has the blocks made again, for when their shape changed. */
	showAgain() {
		this.refresh = this.refreshPalette = true;
	}
	texts(kind) {
		return KINDS[kind].texts(this.isJapanese());
	}
	/** The VM shows the blocks of another sprite before it tells the runtime, so its own answer comes first. */
	editedId() {
		return (this.scratch.vm?.editingTarget ?? this.runtime.getEditingTarget?.())?.id;
	}
	withOptions(kind, open) {
		const target = this.runtime.targets.find(({ id }) => id === this.editedId());
		if (!target || typeof document === "undefined") return;
		const texts = this.texts(kind);
		open({
			store: this.store,
			kind,
			texts,
			document,
			hasValue: KINDS[kind].hasValue,
			uses: KINDS[kind].uses(texts),
			owner: {
				id: target.id,
				isStage: target.isStage === true,
				name: target.getName?.() ?? ""
			}
		});
	}
	attach(blockly) {
		this.blockly = blockly;
		installCascadingMenus(blockly, (opcode, field) => {
			const known = this.store.fieldFor(opcode, field);
			const id = this.editedId();
			if (!known || !isKind(known.kind) || id === void 0) return void 0;
			const texts = this.texts(known.kind);
			const uses = KINDS[known.kind].uses(texts);
			return menuGroups(this.store, id, known.kind, known.use, texts, (use) => uses.find(({ value }) => value === use)?.icon);
		});
	}
	step() {
		if (this.check || this.store.targetsChanged()) {
			this.check = false;
			if (this.store.reconcile()) this.refresh = true;
			const shown = this.store.shownNames();
			for (const [id, name] of shown) if ((this.shown.get(id) ?? name) !== name) this.refresh = true;
			this.shown = shown;
		}
		const editing = this.editedId();
		if (editing !== this.editing) {
			this.editing = editing;
			this.refreshPalette = true;
		}
		if (editing === void 0 || !this.refresh && !this.refreshPalette) return;
		if (this.blockly?.getMainWorkspace?.()?.isDragging?.()) return;
		const { refresh } = this;
		this.refresh = this.refreshPalette = false;
		const show = () => {
			if (refresh) this.scratch.vm?.refreshWorkspace?.();
		};
		const palette = this.runtime.extensionManager?.refreshBlocks?.(this.extensionId);
		if (palette) palette.then(show, show);
		else show();
	}
};
// src/scope-shape.ts
var SCOPE_BODY = "SUBSTACK";
/** The end of the opcode of Named Functions' anonymous function, in a bundle as well. */
var ANONYMOUS_FUNCTION = "_anonymousFunction";
var isObject = (value) => typeof value === "object" && value !== null;
/** The variables that the mutation of a block saves, as two JSON lists. A broken one has none. */
function readVariables(ids, names) {
	const texts = readTexts(names);
	return readTexts(ids).flatMap((id, index) => {
		const name = texts[index];
		return name === void 0 ? [] : [{
			id,
			name
		}];
	});
}
var writeVariables = (variables) => ({
	ids: JSON.stringify(variables.map(({ id }) => id)),
	names: JSON.stringify(variables.map(({ name }) => name))
});
function readTexts(text) {
	if (typeof text !== "string") return [];
	try {
		const list = JSON.parse(text);
		return Array.isArray(list) && list.every((item) => typeof item === "string") ? list : [];
	} catch {
		return [];
	}
}
// src/scope-editor.ts
/**
* The `scope` block in the editor: a C block that takes any number of variables, and the menus of the blocks that
* use them. The block definitions of the editor are extended here, so neither TurboWarp nor TurboWarp Plus Editor
* has to know about them.
*/
var scopeTexts = (inJapanese) => inJapanese ? {
	noScope: "（スコープの中で選べます）",
	missing: "この場所を囲むスコープに、この名前の変数がありません。ここに来るとスクリプトが止まります。",
	readOnly: "無名関数の外側の変数は、読むだけで変えられません。ここに来るとスクリプトが止まります。",
	remove: (name) => `変数「${name}」を削除する`
} : {
	noScope: "(choose inside a scope)",
	missing: "No scope around this block has a variable of this name. The script stops when it gets here.",
	readOnly: "An anonymous function can read a variable from around it, but not change it. The script stops when it gets here.",
	remove: (name) => `Delete the variable "${name}"`
};
var BUTTONS = "SCOPE_BUTTONS";
var FIELD = "NAME";
var SHADOW = "<shadow type=\"text\"><field name=\"TEXT\">0</field></shadow>";
var escapeXml = (text) => text.replace(/[&<>"']/g, (found) => `&#${found.charCodeAt(0)};`);
/** The `scope` block in the palette. */
function scopeXml(opcode) {
	const { ids, names } = writeVariables([{
		id: "v1",
		name: "x"
	}]);
	return `<block type="${escapeXml(opcode)}"><mutation ids="${escapeXml(ids)}" names="${escapeXml(names)}"></mutation><value name="v1">${SHADOW}</value></block>`;
}
var picture = (sign) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><circle cx="12" cy="12" r="10" fill="#fff" fill-opacity=".25" stroke="#fff" stroke-width="1.5"/><path d="M7 12h10${sign === "+" ? "M12 7v10" : ""}" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>`)}`;
/** Extends the blocks in this editor. Does nothing where ScratchBlocks does not have what this needs. */
function installScopeBlocks(blockly, opcodes, texts) {
	const editor = blockly;
	if (!editor?.Blocks || !editor.FieldTextInput || !editor.FieldImage || !editor.Events || !editor.Xml) return;
	const { Blocks, Xml } = editor;
	const { quietly, together, change, empty } = blockEdits(editor);
	/** The scopes around a block from the inside out. With `own`, only as far as the anonymous function that it is in. */
	const scopesAround = (block, own = false) => {
		const scopes = [];
		let child = block;
		for (let parent = child.getParent(); parent; child = parent, parent = child.getParent()) {
			if (parent.getInput("SUBSTACK")?.connection.targetBlock() !== child) continue;
			if (own && parent.type.endsWith("_anonymousFunction")) break;
			if (parent.type === opcodes.scope) scopes.push(parent);
		}
		return scopes;
	};
	const has = (scope, name) => scope.scopeVariables.some((variable) => variable.name === name);
	const isUse = (block) => opcodes.uses.includes(block.type);
	/** The scopes whose variables a block can use for what it does. */
	const scopesFor = (block) => scopesAround(block, block.type !== opcodes.reads || !opcodes.reachesFunctions());
	const usesIn = (scope) => scope.getDescendants(false).filter(isUse);
	/** The blocks that use a variable, without those that mean an inner one of the same name. */
	const usesOf = (scope, name) => usesIn(scope).filter((block) => block.getFieldValue(FIELD) === name && scopesAround(block).find((around) => has(around, name)) === scope);
	/** Whether a new name would make a block mean another variable than before. */
	const confuses = (scope, variable, name) => {
		if (scope.scopeVariables.some((other) => other !== variable && other.name === name)) return true;
		const inner = (block) => {
			const scopes = scopesAround(block);
			return scopes.slice(0, scopes.indexOf(scope));
		};
		return usesOf(scope, variable.name).some((block) => inner(block).some((other) => has(other, name))) || usesIn(scope).some((block) => {
			const scopes = scopesAround(block);
			const at = scopes.indexOf(scope);
			return at >= 0 && block.getFieldValue(FIELD) === name && variable.name !== name && !scopes.slice(0, at).some((other) => has(other, name)) && scopes.slice(at + 1).some((other) => has(other, name));
		});
	};
	const nameField = (block, variable) => {
		const field = new editor.FieldTextInput(variable.name);
		const { setText, showEditor_, widgetDispose_ } = field;
		let editing = false;
		field.setText = function(text) {
			if (text !== null) quietly(() => setText.call(this, text));
			if (text === null || editing || !this.sourceBlock_ || String(text) === variable.name) return;
			together(() => {
				const uses = usesOf(block, variable.name);
				change(block, () => {
					variable.name = String(text);
				});
				for (const use of uses) use.setFieldValue(variable.name, FIELD);
			});
		};
		field.setValidator((text) => {
			const name = String(text).trim();
			return name && (name === variable.name || !confuses(block, variable, name)) ? name : null;
		});
		field.showEditor_ = function(...args) {
			if (block.isInFlyout) return;
			editing = true;
			showEditor_.apply(this, args);
		};
		field.widgetDispose_ = function() {
			const dispose = widgetDispose_.call(this);
			return () => {
				editing = false;
				dispose();
			};
		};
		return field;
	};
	const button = (sign, press) => {
		const field = new editor.FieldImage(picture(sign), 24, 24, sign);
		const { init } = field;
		field.EDITABLE = true;
		field.SERIALIZABLE = false;
		field.CURSOR = "pointer";
		field.init = function() {
			if (this.fieldGroup_) return;
			init.call(this);
			if (!this.fieldGroup_) return;
			this.fieldGroup_.setAttribute("data-scope-button", sign);
			this.updateEditable();
			this.mouseDownWrapper_ = editor.bindEventWithChecks_(this.fieldGroup_, "mousedown", this, this.onMouseDown_);
		};
		field.showEditor_ = function() {
			const block = this.sourceBlock_;
			if (block && !block.isInFlyout) together(() => press(block));
		};
		return field;
	};
	/** Makes the inputs follow the variables. What is in the others stays. */
	const show = (block) => {
		const { rendered } = block;
		block.rendered = false;
		const wanted = block.scopeVariables.map(({ id }) => id);
		for (const id of block.scopeInputs) if (!wanted.includes(id)) block.removeInput(id);
		for (const variable of block.scopeVariables) {
			if (block.scopeInputs.includes(variable.id)) quietly(() => block.getInput(variable.id).fieldRow[0].setValue(variable.name));
			else block.appendValueInput(variable.id).appendField(nameField(block, variable)).appendField("=");
			block.moveInputBefore(variable.id, BUTTONS);
		}
		block.scopeInputs = wanted;
		block.rendered = rendered;
		if (rendered && !block.isInsertionMarker()) {
			block.initSvg();
			block.render();
		}
	};
	const add = (block) => {
		const inside = block.getDescendants(false);
		const taken = /* @__PURE__ */ new Set([...[
			block,
			...scopesAround(block),
			...inside.filter(({ type }) => type === opcodes.scope)
		].flatMap(({ scopeVariables }) => scopeVariables.map(({ name }) => name)), ...inside.filter(isUse).map((use) => use.getFieldValue(FIELD))]);
		let name = [
			"x",
			"y",
			"z"
		].find((candidate) => !taken.has(candidate));
		for (let number = 1; !name; number += 1) if (!taken.has(`v${number}`)) name = `v${number}`;
		const id = `v${Math.max(0, ...block.scopeVariables.map((variable) => Number(variable.id.slice(1)) || 0)) + 1}`;
		const added = {
			id,
			name
		};
		change(block, () => {
			block.scopeVariables = [...block.scopeVariables, added];
			show(block);
		});
		const { connection } = block.getInput(id);
		connection.setShadowDom(Xml.textToDom(`<xml>${SHADOW}</xml>`).firstElementChild);
		connection.respawnShadow_();
	};
	const remove = (block, id) => {
		if (id === void 0 || block.scopeVariables.length < 2) return;
		empty(block, [id]);
		change(block, () => {
			block.scopeVariables = block.scopeVariables.filter((variable) => variable.id !== id);
			show(block);
		});
	};
	const extendScope = (given) => ({
		...given,
		init() {
			given.init.call(this);
			this.scopeVariables = [];
			this.scopeInputs = [];
			this.appendDummyInput(BUTTONS).appendField(button("+", add)).appendField(button("-", (block) => remove(block, block.scopeVariables.at(-1)?.id)));
			this.moveInputBefore(BUTTONS, SCOPE_BODY);
		},
		mutationToDom() {
			const mutation = document.createElement("mutation");
			for (const [name, value] of Object.entries(writeVariables(this.scopeVariables))) mutation.setAttribute(name, value);
			return mutation;
		},
		domToMutation(mutation) {
			const known = new Map(this.scopeVariables.map((variable) => [variable.id, variable]));
			this.scopeVariables = readVariables(mutation.getAttribute("ids"), mutation.getAttribute("names")).map((variable) => Object.assign(known.get(variable.id) ?? {}, variable));
			show(this);
		},
		customContextMenu(options) {
			if (this.isInFlyout || this.scopeVariables.length < 2) return;
			for (const { id, name } of this.scopeVariables) options.push({
				text: texts().remove(name),
				enabled: true,
				callback: () => together(() => remove(this, id))
			});
		}
	});
	const extendUse = (given) => ({
		...given,
		init() {
			given.init.call(this);
			const field = this.getField(FIELD);
			if (!field) return;
			const { showEditor_ } = field;
			let opening = false;
			field.showEditor_ = function(...args) {
				opening = true;
				try {
					showEditor_.apply(this, args);
				} finally {
					opening = false;
				}
			};
			field.menuGenerator_ = () => {
				const name = field.getValue();
				if (!opening) return [[name, name]];
				const names = [...new Set(scopesFor(this).flatMap((scope) => scope.scopeVariables.map((variable) => variable.name)))];
				return names.length ? names.map((item) => [item, item]) : [[texts().noScope, name]];
			};
		},
		onchange(event) {
			if (this.isInFlyout || this.isInsertionMarker() || !this.rendered) return;
			if (event.type === "create" && event.ids?.includes(this.id) && !this.getParent()) this.scopeFresh = true;
			const scopes = scopesFor(this);
			const name = this.getFieldValue(FIELD);
			const meant = scopesAround(this).find((scope) => has(scope, name));
			let problem = meant && scopes.includes(meant) ? null : meant && opcodes.reachesFunctions() ? "readOnly" : "missing";
			const first = scopes.find(({ scopeVariables }) => scopeVariables.length)?.scopeVariables[0];
			if (this.scopeFresh && first) {
				this.scopeFresh = false;
				if (problem) together(() => this.setFieldValue(first.name, FIELD), event.group || true);
				problem = null;
			}
			if (this.scopeProblem === problem) return;
			this.scopeProblem = problem;
			const box = this.getField(FIELD)?.box_;
			box?.setAttribute("stroke", problem ? "#ffeb3b" : this.getColourTertiary());
			box?.setAttribute("stroke-width", problem ? "3" : "1");
			box?.setAttribute("stroke-dasharray", problem ? "5 3" : "none");
			this.setTooltip(problem ? texts()[problem] : "");
		}
	});
	extendBlock(Blocks, opcodes.scope, extensionConfig.id, extendScope);
	for (const type of opcodes.uses) extendBlock(Blocks, type, extensionConfig.id, extendUse);
}
/** Only reached by scripts that send to themselves for ever. Such senders cannot wait, as nothing would go on. */
var QUEUE_MAX = 1e4;
var EventQueue = class {
	constructor(limit) {
		this.limit = limit;
		this.workers = /* @__PURE__ */ new Set();
		this.waiting = [];
		this.senders = [];
	}
	get length() {
		return this.waiting.length;
	}
	get idle() {
		return !this.workers.size && !this.waiting.length && !this.senders.length;
	}
	/** Whether a sender has to wait for a place. */
	get full() {
		return this.senders.length > 0 || this.waiting.length >= 256;
	}
	/** With `now`, the event goes in although the queue is full. Otherwise a promise tells when it is in. */
	add(delivery, now) {
		if (this.full && !now) return new Promise((entered) => this.senders.push({
			delivery,
			entered
		}));
		this.waiting.push(delivery);
		this.fill();
	}
	/** Drops all events that nothing handles yet. */
	clear() {
		for (const { finish } of this.waiting.splice(0)) finish();
		for (const { delivery, entered } of this.senders.splice(0)) {
			delivery.finish();
			entered();
		}
	}
	take() {
		const delivery = this.waiting.shift();
		while (this.senders.length && this.waiting.length < 256) {
			const next = this.senders.shift();
			this.waiting.push(next.delivery);
			next.entered();
		}
		return delivery;
	}
};
/**
* The queues among `needed` that would never go on if `sender` waited for them, because all that they do waits in turn
* for the sender. `waits` has the queues that each waiting thread needs.
*/
function stuckQueues(sender, needed, waits) {
	const waitsOf = ({ thread }) => thread === sender ? needed : thread && waits.get(thread);
	const reached = new Set(needed);
	for (const queue of reached) for (const worker of queue.workers) for (const next of waitsOf(worker) ?? []) reached.add(next);
	const going = /* @__PURE__ */ new Set();
	for (let found = true; found;) {
		found = false;
		for (const queue of reached) {
			if (going.has(queue)) continue;
			const goesOn = (worker) => [...waitsOf(worker) ?? []].every((next) => going.has(next));
			if (queue.workers.size >= queue.limit && ![...queue.workers].some(goesOn)) continue;
			going.add(queue);
			found = true;
		}
	}
	return new Set([...needed].filter((queue) => !going.has(queue)));
}
// src/events-port.ts
/** Offered here, for the name `@event` of Structured Data. */
var EVENTS_PORT = Symbol.for("@kubohiroya/turbowarp-named-values/events/v1");
var DATA_PORT = Symbol.for("@kubohiroya/turbowarp-structured-data/data/v1");
function offerEvents(runtime, port) {
	Object.assign(runtime, { [EVENTS_PORT]: Object.freeze(port) });
}
var dataOf = (runtime) => runtime[DATA_PORT];
// src/event-texts.ts
var english$1 = {
	notDefined: "The event is not defined.",
	notAnEvent: (name) => `"${name}" is a symbol, but not one for events.`,
	notForThisSprite: "The event is only for the sprite that defines it.",
	noEvent: "This script does not handle an event.",
	noData: (name) => `There is no structured data called "${name}".`,
	needsData: "Data needs the extension Structured Data 0.19.0 or later.",
	needsFunctions: "A function as a receiver needs the extension Named Functions 0.30.0 or later.",
	noFunction: (callee) => `The function to receive the event was not found: ${callee}`,
	tooMany: (name, count) => `"${name}" was not sent, as ${count} events already wait for one receiver.`,
	endless: (name) => `"${name}" was not sent, as this script and a receiver would wait for each other for ever. Send it without waiting.`
};
var japanese$1 = {
	notDefined: "イベントが定義されていません。",
	notAnEvent: (name) => `「${name}」は、用途が「イベント」のシンボルではありません。`,
	notForThisSprite: "このイベントは、定義したスプライトだけが使えます。",
	noEvent: "このスクリプトは、イベントを処理していません。",
	noData: (name) => `「${name}」という名前付きデータがありません。`,
	needsData: "データを扱うには、構造化データ（Structured Data）の拡張機能の0.19.0以降が必要です。",
	needsFunctions: "関数を受け手にするには、名前付き関数（Named Functions）の拡張機能の0.30.0以降が必要です。",
	noFunction: (callee) => `受け手にする関数が見つかりません：${callee}`,
	tooMany: (name, count) => `1つの受け手に${count}件のイベントが溜まっているため、「${name}」を送りませんでした。`,
	endless: (name) => `このスクリプトと受け手が互いを待ち続けるため、「${name}」を送りませんでした。待たずに送ってください。`
};
var eventTexts = (inJapanese) => inJapanese ? japanese$1 : english$1;
// src/events.ts
/**
* Sends events from one script to others. An event is an object that all its receivers share, and what kind it is follows
* from a symbol. The receivers are the `when event` blocks of all sprites and clones, and functions that scripts added.
*/
/** `Thread.STATUS_DONE` of the VM. */
var DONE = 4;
/** A `when event` block of one sprite or clone. Its threads go on to the next event, and end when there is none. */
var BlockQueue = class extends EventQueue {
	constructor(target, blockId, start) {
		super(1);
		this.target = target;
		this.blockId = blockId;
		this.start = start;
		this.starting = 0;
		this.current = /* @__PURE__ */ new Map();
	}
	fill() {
		while (this.workers.size < this.limit && this.length > this.starting) {
			const worker = this.start(this);
			this.workers.add(worker);
			this.current.set(worker, void 0);
			this.starting += 1;
		}
	}
	/** The worker is done with its event and gets another. Undefined when it has to end. */
	next(worker) {
		this.done(worker);
		const delivery = this.workers.size < this.limit ? this.take() : void 0;
		if (!delivery) return void 0;
		this.workers.add(worker);
		this.current.set(worker, delivery);
		return delivery;
	}
	/** The thread of the worker ended, whatever it was doing. */
	done(worker) {
		if (!this.workers.delete(worker)) return;
		const delivery = this.current.get(worker);
		this.current.delete(worker);
		if (delivery) delivery.finish();
		else this.starting -= 1;
	}
};
/** A function that a script added. Each event is a call. */
var FunctionQueue = class extends EventQueue {
	constructor(limit, target, call) {
		super(limit);
		this.target = target;
		this.call = call;
	}
	fill() {
		while (this.workers.size < this.limit) {
			const delivery = this.take();
			if (!delivery) return;
			const worker = {};
			this.workers.add(worker);
			this.call(delivery, worker).then(() => {
				this.workers.delete(worker);
				delivery.finish();
				this.fill();
			});
		}
	}
};
var Events = class {
	constructor(runtime, host) {
		this.runtime = runtime;
		this.host = host;
		this.blocks = /* @__PURE__ */ new Map();
		this.handlers = /* @__PURE__ */ new Map();
		this.functions = /* @__PURE__ */ new Set();
		this.workers = /* @__PURE__ */ new WeakMap();
		this.events = /* @__PURE__ */ new WeakMap();
		this.waits = /* @__PURE__ */ new Map();
		this.found = /* @__PURE__ */ new WeakMap();
		this.shown = /* @__PURE__ */ new WeakMap();
		this.failure = "";
		this.lastId = 0;
		runtime.on("AFTER_EXECUTE", () => this.tidy());
		runtime.on("PROJECT_STOP_ALL", () => this.reset());
		offerEvents(runtime, { eventOf: (thread) => this.events.get(thread) });
	}
	get lastError() {
		return this.failure;
	}
	/** The `when event` block. Only a thread that an event started has something to do. */
	receive(limit, util) {
		const { thread } = util;
		const work = this.workers.get(thread);
		if (!work) return;
		const { queue, worker } = work;
		queue.limit = atLeastOne(limit);
		const delivery = queue.next(worker);
		if (delivery) {
			this.events.set(thread, delivery.event);
			util.startBranch(1, true);
		} else {
			this.workers.delete(thread);
			this.events.delete(thread);
		}
		queue.fill();
	}
	/** A part of the data that came with the event. Empty text for what is not there. */
	read(path, thread) {
		const value = valueAt(this.events.get(thread)?.detail, path);
		if (typeof value !== "object" || value === null) return value ?? "";
		if (!this.shown.has(value)) this.shown.set(value, holdValue(value));
		return this.shown.get(value);
	}
	keep(name, { thread, target }) {
		this.attempt(thread, (texts) => {
			const event = this.events.get(thread);
			if (!event) throw new Error(texts.noEvent);
			const data = dataOf(this.runtime);
			if (!data) throw new Error(texts.needsData);
			data.write(target, name, event);
		});
	}
	send(event, dataName, util) {
		return this.attempt(util.thread, (texts) => {
			const { symbol, object } = this.make(event, dataName, util, texts);
			const queues = this.receivers(symbol.id);
			const full = new Set(queues.filter((queue) => queue.full));
			const stuck = full.size ? stuckQueues(util.thread, full, this.waits) : full;
			if ([...stuck].some(({ length }) => length >= 1e4)) throw new Error(texts.tooMany(symbol.name, QUEUE_MAX));
			const places = queues.flatMap((queue) => queue.add(deliver(object), stuck.has(queue)) ?? []);
			return places.length ? this.wait(util.thread, Promise.all(places), full) : void 0;
		});
	}
	sendAndWait(event, dataName, util) {
		return this.attempt(util.thread, (texts) => {
			const { symbol, object } = this.make(event, dataName, util, texts);
			const queues = this.receivers(symbol.id, (found) => {
				if (stuckQueues(util.thread, new Set(found), this.waits).size) throw new Error(texts.endless(symbol.name));
			});
			if (!queues.length) return void 0;
			const ends = queues.map((queue) => new Promise((finish) => void queue.add(deliver(object, finish), false)));
			return this.wait(util.thread, Promise.all(ends), new Set(queues));
		});
	}
	addHandler(event, name, callee, options, target, thread) {
		this.attempt(thread, (texts) => {
			const { id: symbolId } = this.eventSymbol(event, target, texts);
			const functions = functionsOf(this.runtime);
			if (!functions) throw new Error(texts.needsFunctions);
			if (!functions.resolve(callee, target.id)) throw new Error(texts.noFunction(callee));
			const key = handlerKey(target, symbolId, name);
			this.drop(key);
			const queue = new FunctionQueue(atLeastOne(options.limit), target, ({ event: object }, worker) => this.call(callee, object, target, worker));
			this.functions.add(queue);
			this.handlers.set(key, {
				symbolId,
				once: options.once,
				queue
			});
		});
	}
	removeHandler(event, name, target, thread) {
		this.attempt(thread, (texts) => this.drop(handlerKey(target, this.eventSymbol(event, target, texts).id, name)));
	}
	/** The function gets the event as its first argument, whatever the name. It may also take none. */
	async call(callee, event, target, worker) {
		const texts = eventTexts(this.host.inJapanese());
		const functions = functionsOf(this.runtime);
		if (!functions) return this.fail(texts.needsFunctions);
		const takesEvent = Object.keys(functions.resolve(callee, target.id)?.parameters?.properties ?? {}).length > 0;
		const result = await functions.callResult(callee, takesEvent ? [event] : [], target.id, { onThread: (thread) => {
			worker.thread = thread;
			this.events.set(thread, event);
		} });
		if (worker.thread) this.waits.delete(worker.thread);
		if (result.ok || result.code === "CANCELLED" || result.code === "NO_TARGET") return;
		this.fail(result.code === "NOT_FOUND" ? texts.noFunction(callee) : result.message);
	}
	eventSymbol(value, { id }, texts) {
		const result = this.host.symbolFor(value, id);
		if (!result.ok) throw new Error(result.code === "OUT_OF_SCOPE" ? texts.notForThisSprite : texts.notDefined);
		if (result.value.use !== "event") throw new Error(texts.notAnEvent(result.value.name));
		return result.value;
	}
	make(value, dataName, { thread, target: sender }, texts) {
		const symbol = this.eventSymbol(value, sender, texts);
		const name = dataName.trim();
		let detail = null;
		if (name) {
			const data = dataOf(this.runtime);
			if (!data) throw new Error(texts.needsData);
			detail = name === "@event" ? this.events.get(thread) : data.read(sender, name);
			if (detail === void 0) throw new Error(name === "@event" ? texts.noEvent : texts.noData(name));
		}
		this.lastId += 1;
		return {
			symbol,
			object: Object.freeze({
				type: symbol.name,
				detail,
				sender: sender.getName(),
				source: symbol.ownerName ?? "Stage",
				id: String(this.lastId),
				timestamp: Date.now()
			})
		};
	}
	/** The queues that get an event sent now. `check` can refuse before a handler for one event is used up. */
	receivers(symbolId, check) {
		const queues = this.runtime.targets.flatMap((target) => (this.blocksFor(target).get(symbolId) ?? []).map((blockId) => {
			const key = `${target.id}/${blockId}`;
			let queue = this.blocks.get(key);
			if (!queue) this.blocks.set(key, queue = new BlockQueue(target, blockId, (own) => this.start(own)));
			return queue;
		}));
		const handlers = [...this.handlers].filter(([, handler]) => handler.symbolId === symbolId);
		queues.push(...handlers.map(([, { queue }]) => queue));
		check?.(queues);
		for (const [key, { once }] of handlers) if (once) this.handlers.delete(key);
		return queues;
	}
	/** The `when event` blocks of a sprite, by event. Clones have the blocks of their sprite. */
	blocksFor({ blocks }) {
		const key = blocks._cache?.inputs;
		const known = key && this.found.get(key);
		if (known) return known;
		const found = /* @__PURE__ */ new Map();
		for (const blockId of blocks.getScripts()) {
			const block = blocks.getBlock(blockId);
			const symbolId = block?.opcode === this.host.receiver ? this.host.symbolId(block.fields.EVENT?.value) : void 0;
			if (symbolId !== void 0) found.set(symbolId, [...found.get(symbolId) ?? [], blockId]);
		}
		if (key) this.found.set(key, found);
		return found;
	}
	start(queue) {
		const thread = this.runtime._pushThread(queue.blockId, queue.target);
		const worker = { thread };
		this.workers.set(thread, {
			queue,
			worker
		});
		return worker;
	}
	wait(thread, promise, queues) {
		this.waits.set(thread, queues);
		return promise.then(() => {
			if (this.waits.get(thread) === queues) this.waits.delete(thread);
		});
	}
	drop(key) {
		this.handlers.get(key)?.queue.clear();
		this.handlers.delete(key);
	}
	/** A script can end in the middle of an event, such as with `stop this script`. Another then goes on with the queue. */
	tidy() {
		if (!this.blocks.size && !this.functions.size) return;
		const targets = new Set(this.runtime.targets);
		for (const [key, queue] of this.blocks) {
			for (const worker of [...queue.workers]) {
				const thread = worker.thread;
				if (thread.status !== DONE && !thread.isKilled) continue;
				this.waits.delete(thread);
				queue.done(worker);
			}
			if (targets.has(queue.target) && queue.target.blocks.getBlock(queue.blockId)) queue.fill();
			else {
				queue.clear();
				this.blocks.delete(key);
			}
		}
		for (const [key, { queue }] of this.handlers) if (!targets.has(queue.target)) this.handlers.delete(key);
		for (const queue of this.functions) if (!targets.has(queue.target)) queue.clear();
		const kept = new Set([...this.handlers.values()].map(({ queue }) => queue));
		for (const queue of this.functions) if (queue.idle && !kept.has(queue)) this.functions.delete(queue);
	}
	reset() {
		for (const queue of [...this.blocks.values(), ...this.functions]) queue.clear();
		this.blocks.clear();
		this.handlers.clear();
		this.functions.clear();
		this.waits.clear();
	}
	attempt(thread, run) {
		try {
			const result = run(eventTexts(this.host.inJapanese()));
			this.failure = "";
			return result;
		} catch (error) {
			if (catchesErrors(this.runtime, thread)) throw error;
			this.fail(error);
			return;
		}
	}
	fail(error) {
		this.failure = error instanceof Error ? error.message : String(error);
		console.warn(`Named Values: ${this.failure}`);
	}
};
var atLeastOne = (limit) => Math.max(1, Math.floor(limit) || 1);
var handlerKey = (target, symbolId, name) => JSON.stringify([
	target.id,
	symbolId,
	name
]);
function deliver(event, finished) {
	return {
		event,
		finish: () => finished?.()
	};
}
/** The part at a path such as `items[0].name`. A leading `$` stands for the whole. */
function valueAt(value, path) {
	let at = value;
	for (const [, key, index, quoted] of path.trim().replace(/^\$/, "").matchAll(/([^.[\]]+)|\[(\d+)\]|\["((?:[^"\\]|\\.)*)"\]/g)) {
		const name = quoted === void 0 ? key ?? index : JSON.parse(`"${quoted}"`);
		if (typeof at !== "object" || at === null || !Object.prototype.propertyIsEnumerable.call(at, name)) return void 0;
		at = at[name];
	}
	return at;
}
// src/event-shape.ts
/** The `when event` block starts a script. A `LOOP` block has a place for a block above it, so the editor takes that away. */
var RECEIVER_SHAPE = "kubohiroyanamedvalues_starts_script";
/** Whether blocks can name the shape from now on. A block that names an unknown one cannot be made. */
function installReceiverShape(blockly) {
	const extensions = blockly?.Extensions;
	if (typeof extensions?.register !== "function") return false;
	if (!extensions.ALL_ || !("kubohiroyanamedvalues_starts_script" in extensions.ALL_)) extensions.register(RECEIVER_SHAPE, function() {
		this.setPreviousStatement(false);
	});
	return true;
}
// src/state-dialogs.ts
var whoItems = (states, texts) => [
	{
		text: texts.project,
		value: PROJECT
	},
	{
		text: texts.stage,
		value: STAGE
	},
	...states.originals().filter(({ isStage }) => !isStage).map((target) => ({
		text: target.getName(),
		value: target.getName()
	}))
];
var summary = (text, texts) => {
	const { variables, sprites, clones } = countState(text);
	return texts.summary(variables, sprites, clones);
};
function openMakeState({ document, texts, states, store }) {
	const dialog = new Dialog(document);
	const owner = store.stageId();
	if (owner === void 0) return dialog.close();
	const who = make(document, "select", {}, ...whoItems(states, texts).map(({ text, value }) => make(document, "option", { value }, text)));
	const taken = new Map(whoItems(states, texts).map(({ value }) => [value, states.capture(value)]));
	const about = note(document, "");
	const tell = () => void (about.textContent = summary(taken.get(who.value), texts));
	who.addEventListener("change", tell);
	tell();
	const name = make(document, "input", {
		type: "text",
		value: states.prepared().length ? "" : texts.first,
		autocomplete: "off"
	});
	const problem = make(document, "p", { className: "problem" });
	problem.setAttribute("role", "alert");
	name.addEventListener("input", () => void (problem.textContent = ""));
	const form = make(document, "form", { noValidate: true }, note(document, texts.explain), make(document, "label", {}, texts.name, name), problem, make(document, "label", {}, texts.where, who), about, make(document, "menu", {}, make(document, "button", {
		type: "button",
		onclick: () => dialog.close()
	}, texts.cancel), make(document, "button", {
		type: "submit",
		className: "main"
	}, texts.ok)));
	form.addEventListener("submit", (event) => {
		event.preventDefault();
		const found = store.nameProblem(owner, STATE_KIND, name.value);
		if (found) return void (problem.textContent = found === "empty" ? texts.empty : texts.taken);
		store.create(owner, {
			kind: STATE_KIND,
			name: name.value,
			scope: "global",
			use: who.value === "_project_" || who.value === "_stage_" ? who.value : "sprite",
			value: taken.get(who.value)
		});
		dialog.close();
	});
	dialog.show(texts.make, form);
	name.select();
}
function openMakeRecord({ document, texts, store }) {
	const dialog = new Dialog(document);
	const owner = store.stageId();
	if (owner === void 0) return dialog.close();
	const name = make(document, "input", {
		type: "text",
		autocomplete: "off"
	});
	const problem = make(document, "p", { className: "problem" });
	problem.setAttribute("role", "alert");
	name.addEventListener("input", () => void (problem.textContent = ""));
	const form = make(document, "form", { noValidate: true }, note(document, texts.explainRecord), make(document, "label", {}, texts.name, name), problem, make(document, "menu", {}, make(document, "button", {
		type: "button",
		onclick: () => dialog.close()
	}, texts.cancel), make(document, "button", {
		type: "submit",
		className: "main"
	}, texts.ok)));
	form.addEventListener("submit", (event) => {
		event.preventDefault();
		const found = store.nameProblem(owner, STATE_KIND, name.value);
		if (found) return void (problem.textContent = found === "empty" ? texts.empty : texts.taken);
		store.create(owner, {
			kind: STATE_KIND,
			name: name.value,
			scope: "global",
			use: RECORD_USE,
			value: ""
		});
		dialog.close();
	});
	dialog.show(texts.makeRecord, form);
	name.focus();
}
function openManageStates(options, dialog = new Dialog(options.document)) {
	const { document, texts, states, store } = options;
	const removeButton = (id) => {
		const remove = make(document, "button", { type: "button" }, texts.remove);
		let sure = false;
		remove.addEventListener("click", () => {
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
	const records = states.recordNames().map(({ id, name }) => make(document, "li", {}, make(document, "span", {}, name, make(document, "small", {}, make(document, "span", {}, texts.isRecord), make(document, "span", {}, texts.used(store.placesOf(id).length)))), removeButton(id)));
	const items = states.prepared().map((state) => {
		const { different, still } = states.review(state);
		const about = make(document, "span", {}, summary(state.value, texts));
		const stale = make(document, "span", {}, different.length ? texts.different(different.join(", ")) : "");
		const again = make(document, "button", { type: "button" }, texts.again);
		again.addEventListener("click", () => {
			const who = state.use === "_project_" || state.use === "_stage_" ? state.use : states.spriteOf(state.value);
			if (who === void 0) return;
			const value = states.capture(who);
			store.update(state.id, {
				name: state.name,
				value
			});
			about.textContent = summary(value, texts);
			stale.textContent = texts.done;
		});
		return make(document, "li", { className: "tall" }, make(document, "span", {}, state.name, make(document, "small", {}, about, make(document, "span", {}, texts.used(store.placesOf(state.id).length)), stale, ...still.length ? [make(document, "span", { className: "warning" }, texts.still(still.join(", ")))] : [])), again, removeButton(state.id));
	});
	const close = make(document, "button", {
		type: "button",
		onclick: () => dialog.close(),
		autofocus: true
	}, texts.close);
	dialog.show(texts.manage, ...items.length + records.length ? [make(document, "ul", {}, ...items, ...records)] : [make(document, "p", {}, texts.none)], ...items.length ? [note(document, texts.staleNote)] : [], make(document, "menu", {}, close));
}
function openTransient({ document, texts, states }) {
	const dialog = new Dialog(document);
	const boxes = [];
	const groups = states.originals().flatMap((target) => {
		const variables = states.variables(target);
		if (!variables.length) return [];
		return [make(document, "h3", {}, target.isStage ? texts.everySprite : target.getName()), make(document, "ul", {}, ...variables.map(({ id, name, type }) => {
			const box = make(document, "input", {
				type: "checkbox",
				checked: states.isTransient(target, id)
			});
			boxes.push({
				target,
				id,
				box
			});
			return make(document, "li", {}, make(document, "label", { className: "marked" }, box, name, ...type === "list" ? [make(document, "small", {}, texts.list)] : []));
		}))];
	});
	const form = make(document, "form", {}, note(document, texts.transientNote), ...groups.length ? groups : [make(document, "p", {}, texts.noVariables)], note(document, texts.automatic), make(document, "menu", {}, make(document, "button", {
		type: "button",
		onclick: () => dialog.close()
	}, texts.cancel), make(document, "button", {
		type: "submit",
		className: "main"
	}, texts.ok)));
	form.addEventListener("submit", (event) => {
		event.preventDefault();
		for (const target of new Set(boxes.map((item) => item.target))) {
			const own = boxes.filter((item) => item.target === target);
			if (own.every(({ id, box }) => box.checked === states.isTransient(target, id))) continue;
			states.setTransient(target, own.map(({ id }) => id), false);
			states.setTransient(target, own.filter(({ box }) => box.checked).map(({ id }) => id), true);
		}
		dialog.close();
	});
	dialog.show(texts.transient, form);
}
/** Adds the mark to the menu that a right-click on a variable opens. */
function installTransientMenu(blocks, states, texts) {
	for (const [type, field] of [["data_variable", "VARIABLE"], ["data_listcontents", "LIST"]]) extendBlock(blocks, type, extensionConfig.id, (given) => ({
		...given,
		init() {
			given.init.call(this);
			const before = this.customContextMenu;
			this.customContextMenu = function(options) {
				before?.call(this, options);
				const id = this.getFieldValue(field);
				const target = states.originals().find((item) => states.variables(item).some((variable) => variable.id === id));
				if (!target || id === null) return;
				const on = states.isTransient(target, id);
				options.push({
					text: on ? texts().include : texts().exclude,
					enabled: true,
					callback: () => states.setTransient(target, [id], !on)
				});
			};
		}
	}));
}
// src/state-texts.ts
var japanese = {
	make: "いまの状態を用意する",
	manage: "状態の管理",
	transient: "状態に入れない変数",
	explain: "変数・リスト・位置・見た目と、クローンをまるごと入れておき、あとで戻せます。",
	makeRecord: "記録の名前を作る",
	explainRecord: "作品が動いている間に状態を記録しておく名前です。例：門の前。記録は、旗を押すか止めると消え、作品には保存されません。",
	isRecord: "作品が動いている間に記録する名前",
	where: "範囲",
	project: "作品全体",
	stage: "ステージ",
	name: "名前",
	first: "はじめ",
	empty: "名前を入れてください。",
	taken: "同じ名前の状態があります。",
	summary: (variables, sprites, clones) => `変数とリスト ${variables}、スプライト ${sprites}、クローン ${clones}`,
	used: (n) => `${n}か所で使用中`,
	again: "いまの状態で作り直す",
	done: "作り直しました",
	remove: "削除する",
	reallyRemove: "本当に削除する",
	none: "状態はまだありません。",
	staleNote: "スプライトの位置や変数の値を編集したら、「いまの状態で作り直す」を押してください。",
	transientNote: "最高点のように、状態を戻しても変えたくない変数に印を付けます。ほかの変数は、あとで作るものも、すべて状態に入ります。",
	automatic: "クラウド変数は、いつも状態に入りません。セーブデータは、変数ではなくスコープ変数に入れてください。",
	everySprite: "すべて",
	noVariables: "変数もリストもありません。",
	list: "リスト",
	exclude: "状態に入れない",
	include: "状態に入れる",
	ok: "OK",
	cancel: "キャンセル",
	close: "閉じる",
	missing: (name) => `${name}（定義がありません）`,
	missingGroup: "定義がありません",
	newer: "新しい版の「名前付きの値」で作られた状態なので、読めません。何も変えていません。",
	noSprite: (name) => `スプライトがありません：${name}`,
	unsaved: (names) => `保存できない値が入っているので、状態に入れなかった変数：${names}`,
	unreadable: "状態を読めませんでした。何も変えていません。",
	noState: "状態の定義がありません。何も変えていません。",
	notRecorded: "まだ記録されていません。何も変えていません。",
	noRecordName: "記録の名前がありません。何も記録していません。",
	kept: (names) => `状態に値がないので、変えなかった変数：${names}。`,
	tooMany: "クローンが多すぎます。何も変えていません。",
	failed: (why) => `状態を戻す途中で失敗したので、元のままにしました：${why}`,
	absent: (names) => `いまの作品にないもの：${names}。`,
	reset: (names) => `状態になかったので、0か空にした変数：${names}。`,
	different: (names) => `いまと違うもの：${names}`,
	still: (names) => `「クローンが復元されたとき」のブロックがないので、クローンが動きません：${names}`,
	marked: (names) => `入れない：${names.slice(0, 2).join("、")}${names.length > 2 ? ` ほか${names.length - 2}` : ""}`
};
var english = {
	make: "Prepare the Current State",
	manage: "Manage States",
	transient: "Variables Not in States",
	explain: "Keeps variables, lists, positions, looks and all clones as they are now, to put them back later.",
	makeRecord: "Make a Name for a Record",
	explainRecord: "A name to record the state under while the project runs, such as \"at the gate\". Records end with the green flag or when all stops, and are not saved in the project.",
	isRecord: "a name to record under while the project runs",
	where: "What",
	project: "the whole project",
	stage: "Stage",
	name: "Name",
	first: "start",
	empty: "Enter a name.",
	taken: "There is a state with this name.",
	summary: (variables, sprites, clones) => `variables and lists: ${variables}, sprites: ${sprites}, clones: ${clones}`,
	used: (n) => n === 1 ? "used in 1 place" : `used in ${n} places`,
	again: "Replace with the current state",
	done: "Replaced",
	remove: "Delete",
	reallyRemove: "Really delete",
	none: "There are no states yet.",
	staleNote: "After you edit positions or values, press \"Replace with the current state\".",
	transientNote: "Tick what should stay when a state is put back, such as a best score. All others are in every state, also those that you make later.",
	automatic: "Cloud variables are never in a state. Keep a saved game in a scope variable, not in one of these.",
	everySprite: "For all sprites",
	noVariables: "There are no variables or lists.",
	list: "list",
	exclude: "Leave out of states",
	include: "Put in states",
	ok: "OK",
	cancel: "Cancel",
	close: "Close",
	missing: (name) => `${name} (not defined)`,
	missingGroup: "Not defined",
	newer: "A newer version of Named Values made this state, so it cannot be read. Nothing was changed.",
	noSprite: (name) => `There is no sprite ${name}`,
	unsaved: (names) => `Not in the state, as their values cannot be saved: ${names}`,
	unreadable: "The state could not be read. Nothing was changed.",
	noState: "The state is not defined. Nothing was changed.",
	notRecorded: "Nothing is recorded yet. Nothing was changed.",
	noRecordName: "There is no such name for a record. Nothing was recorded.",
	kept: (names) => `Left as they were, as the state has no value for them: ${names}.`,
	tooMany: "There are too many clones. Nothing was changed.",
	failed: (why) => `Putting back the state failed, so everything is as it was: ${why}`,
	absent: (names) => `Not in the project now: ${names}.`,
	reset: (names) => `Not in the state, so set to 0 or empty: ${names}.`,
	different: (names) => `Different now: ${names}`,
	still: (names) => `Clones will do nothing, as there is no block "when I come back as a clone": ${names}`,
	marked: (names) => `left out: ${names.slice(0, 2).join(", ")}${names.length > 2 ? ` and ${names.length - 2} more` : ""}`
};
var stateTexts = (inJapanese) => inJapanese ? japanese : english;
// src/scopes-port.ts
/**
* How the variables of scopes get into the anonymous functions of Named Functions. Such a function runs later, as a
* script of its own. So its value keeps a copy of the variables that its blocks use, from when the function was made.
* Each extension offers one half on the VM's runtime. Without the other half, a function has none of the variables.
*/
var SCOPES_PORT = Symbol.for("@kubohiroya/turbowarp-named-values/scopes/v1");
/** Offered by Named Functions. */
var CLOSURES_PORT = Symbol.for("@kubohiroya/turbowarp-named-functions/closures/v1");
function offerScopes(runtime, port) {
	Object.assign(runtime, { [SCOPES_PORT]: Object.freeze(port) });
}
/** Looked up at each use, as the other extension can be loaded later. */
var closuresOf = (runtime) => runtime?.[CLOSURES_PORT];
// src/scopes.ts
/**
* The variables of `scope` blocks while a project runs.
*
* A value belongs to one entry into one scope block by one thread. Nothing else can reach it: neither another
* script, nor the same script in another clone, nor a custom block that is called from inside. The blocks save
* only the name of a variable; which one it is follows from the scopes around the block.
*/
var Scopes = class {
	/** `uses` are the opcodes of the blocks that name a variable in their field `NAME`. */
	constructor(opcode, uses, report) {
		this.opcode = opcode;
		this.uses = uses;
		this.report = report;
		this.threads = /* @__PURE__ */ new WeakMap();
		this.chains = /* @__PURE__ */ new WeakMap();
	}
	/** The `scope` block: it runs once before its blocks, and once after them. */
	run(args, util) {
		const { thread, stackFrame } = util;
		const id = thread.peekStack();
		const entries = this.entriesOf(thread, id);
		if (stackFrame.scopeDepth !== void 0) {
			entries.length = stackFrame.scopeDepth;
			return;
		}
		const block = blocksOf(thread).getBlock(id);
		const values = new Map(variablesOf(block).map((variable) => [variable.name, args[variable.id] ?? ""]));
		stackFrame.scopeDepth = entries.length;
		entries.push(thread.isCompiled ? { values } : {
			values,
			place: {
				depth: thread.stackFrames?.length ?? 0,
				context: stackFrame
			}
		});
		util.startBranch(1, true);
	}
	get(name, { thread }) {
		const found = this.find(name, thread, thread.peekStack());
		if (!found) return this.stop({
			name,
			readOnly: false
		}, thread);
		return found.values.get(name) ?? "";
	}
	update(name, { thread }, next) {
		const found = this.find(name, thread, thread.peekStack());
		if (!found || found.copy) this.stop({
			name,
			readOnly: found !== void 0
		}, thread);
		else found.values.set(name, next(found.values.get(name)));
	}
	/** The variables around an anonymous function that the blocks in it use, with their values now. */
	capture(functionId, thread) {
		const blocks = blocksOf(thread);
		const free = /* @__PURE__ */ new Set();
		const visit = (id, bound) => {
			for (let block = id ? blocks.getBlock(id) : void 0; block; block = block.next ? blocks.getBlock(block.next) : void 0) {
				const name = this.uses.has(block.opcode) ? block.fields?.NAME?.value : void 0;
				if (typeof name === "string" && !bound.has(name)) free.add(name);
				const inner = block.opcode === this.opcode ? /* @__PURE__ */ new Set([...bound, ...variablesOf(block).map((variable) => variable.name)]) : bound;
				for (const [input, value] of Object.entries(block.inputs)) visit(value?.block, input === "SUBSTACK" ? inner : bound);
			}
		};
		visit(blocks.getBlock(functionId)?.inputs[SCOPE_BODY]?.block, /* @__PURE__ */ new Set());
		const values = this.read([...free], functionId, thread);
		return Object.keys(values).length ? values : void 0;
	}
	/** What these names mean at a block, with their values now. A name that no scope around the block has is left out. */
	read(names, blockId, thread) {
		return Object.fromEntries(names.flatMap((name) => {
			const found = this.find(name, thread, blockId);
			return found ? [[name, found.values.get(name) ?? ""]] : [];
		}));
	}
	/** The values that a name means at a block. A copy cannot be changed. */
	find(name, thread, blockId) {
		const { scopes, inFunction } = this.chainOf(thread, blockId);
		const scope = scopes.find(({ names }) => names.has(name));
		if (scope) {
			const entry = this.entriesOf(thread, scope.id).at(-1);
			return entry && {
				values: entry.values,
				copy: false
			};
		}
		const kept = inFunction ? closuresOf(thread.target.runtime)?.scopeVariables(thread) : void 0;
		return kept && Object.hasOwn(kept, name) ? {
			values: /* @__PURE__ */ new Map([[name, holdValue(kept[name])]]),
			copy: true
		} : void 0;
	}
	/** Going on would work with a value that nobody set. Only this script stops. */
	stop(problem, thread) {
		this.report(problem);
		thread.target.runtime?.sequencer?.retireThread(thread);
		return "";
	}
	entriesOf(thread, id) {
		let all = this.threads.get(thread);
		if (!all) {
			this.threads.set(thread, all = /* @__PURE__ */ new Map());
			if (thread.isCompiled) leaveWithCalls(thread, all);
		}
		let entries = all.get(id);
		if (!entries) all.set(id, entries = []);
		for (let last = entries.at(-1); last?.place; last = entries.at(-1)) {
			if (thread.stackFrames?.[last.place.depth - 1]?.executionContext === last.place.context) break;
			entries.pop();
		}
		return entries;
	}
	/** The first values of a scope are outside it. */
	chainOf(thread, id) {
		const blocks = blocksOf(thread);
		const key = blocks._cache?.inputs;
		let known = key && this.chains.get(key);
		if (key && !known) this.chains.set(key, known = /* @__PURE__ */ new Map());
		const found = known?.get(id);
		if (found) return found;
		const scopes = [];
		let inFunction = false;
		for (let block = blocks.getBlock(id); block?.parent && !inFunction;) {
			const parent = blocks.getBlock(block.parent);
			if (parent?.inputs["SUBSTACK"]?.block === block.id) {
				inFunction = parent.opcode.endsWith(ANONYMOUS_FUNCTION);
				if (parent.opcode === this.opcode) scopes.push({
					id: parent.id,
					names: new Set(variablesOf(parent).map(({ name }) => name))
				});
			}
			block = parent;
		}
		const chain = {
			scopes,
			inFunction
		};
		known?.set(id, chain);
		return chain;
	}
};
var blocksOf = (thread) => thread.blockContainer ?? thread.target.blocks;
var variablesOf = (block) => isObject(block?.mutation) ? readVariables(block.mutation.ids, block.mutation.names) : [];
/**
* A compiled custom block that ends early skips the end of its scopes, and in a recursion the caller would then see
* the values of the call that ended. So each call puts the scopes back to how they were. Only generators can hold a scope.
*/
function leaveWithCalls(thread, all) {
	const { procedures } = thread;
	for (const [name, procedure] of Object.entries(procedures ?? {})) {
		if (typeof procedure !== "function" || procedure.constructor.name !== "GeneratorFunction") continue;
		const run = procedure;
		procedures[name] = function* (...args) {
			const before = new Map([...all].map(([id, { length }]) => [id, length]));
			const result = yield* run.apply(this, args);
			for (const [id, entries] of all) entries.length = Math.min(entries.length, before.get(id) ?? 0);
			return result;
		};
	}
}
// src/extension.ts
var blockDefinitions = block_definitions_default.blocks;
var SECTION_STARTS = /* @__PURE__ */ new Set([
	"scope",
	"sendEvent",
	"addEventHandler",
	"defineChoices"
]);
/** One choice as the block saves it, the same in every language. */
var choiceKey = (name, value) => `${name}: ${value}`;
var NamedValuesExtension = class {
	constructor(scratch) {
		this.scratch = scratch;
		this.shapesReceivers = false;
		const runtime = scratch.vm?.runtime;
		if (!runtime) throw new Error(`${extensionConfig.name} needs the TurboWarp VM.`);
		Object.assign(runtime, { [`ext_${extensionConfig.id}`]: this });
		const opcodeOf = (opcode) => projectOpcode(scratch, extensionConfig.id, opcode);
		this.opcodeOf = opcodeOf;
		this.definitions = readDefinitions(runtime, opcodeOf, (menuValue) => this.made.constant(menuValue));
		this.made = new DefinitionTools(scratch, runtime, extensionConfig.id, () => this.isJapanese());
		this.made.registerMenu(SYMBOL_KIND, opcodeOf("symbol"), "SYMBOL");
		this.made.registerMenu(CONSTANT_KIND, opcodeOf("symbolConstant"), "CONSTANT");
		this.made.registerMenu(SYMBOL_KIND, opcodeOf("whenEvent"), "EVENT", EVENT_USE);
		this.made.registerMenu(SYMBOL_KIND, opcodeOf("menu_events"), "events", EVENT_USE);
		this.events = new Events(runtime, {
			receiver: opcodeOf("whenEvent"),
			symbolFor: (value, callerId) => this.made.symbolFor(value, callerId),
			symbolId: (menuValue) => this.made.symbolId(menuValue),
			inJapanese: () => this.isJapanese()
		});
		const uses = [
			"scopeVariable",
			"setScopeVariable",
			"changeScopeVariable"
		].map(opcodeOf);
		this.scopes = new Scopes(opcodeOf("scope"), new Set(uses), ({ name, readOnly }) => console.error(`${extensionConfig.name}: a script stopped, as ${readOnly ? "an anonymous function cannot change the variable" : "no scope around the block has the variable"} ${JSON.stringify(name)}${readOnly ? " of a scope around it" : ""}.`));
		offerScopes(runtime, {
			capture: (blockId, thread) => this.scopes.capture(blockId, thread),
			read: (names, blockId, thread) => this.scopes.read(names, blockId, thread)
		});
		const { store } = this.made;
		this.states = new States(runtime, {
			store,
			storageKey: extensionConfig.id,
			atFlag: opcodeOf("restoreAtFlag"),
			whenCloneRestored: opcodeOf("whenCloneRestored"),
			who: new Set(["captureState", "recordState"].map(opcodeOf)),
			texts: () => stateTexts(this.isJapanese()),
			onChange: (what) => what === "names" ? this.made.showAgain() : this.made.showPaletteAgain()
		});
		store.registerField({
			opcode: opcodeOf("restorePrepared"),
			field: "STATE",
			kind: STATE_KIND,
			use: void 0
		});
		store.registerField({
			opcode: opcodeOf("restoreAtFlag"),
			field: "STATE",
			kind: STATE_KIND,
			use: void 0
		});
		for (const opcode of ["recordState", "isRecorded"]) store.registerField({
			opcode: opcodeOf(opcode),
			field: "STATE",
			kind: STATE_KIND,
			use: RECORD_USE
		});
		scratch.gui?.getBlockly?.().then((blockly) => {
			installScopeBlocks(blockly, {
				scope: opcodeOf("scope"),
				uses,
				reads: opcodeOf("scopeVariable"),
				reachesFunctions: () => closuresOf(runtime) !== void 0
			}, () => scopeTexts(this.isJapanese()));
			const { Blocks } = blockly ?? {};
			if (Blocks) extendBlock(Blocks, opcodeOf("restoreAtFlag"), extensionConfig.id, (given) => ({
				...given,
				init() {
					given.init.call(this);
					this.setPreviousStatement(false);
				}
			}));
			if (Blocks) installTransientMenu(Blocks, this.states, () => stateTexts(this.isJapanese()));
			this.shapesReceivers = installReceiverShape(blockly);
			if (this.shapesReceivers) this.made.showAgain();
		}).catch(() => void 0);
		keepHeld(runtime, {
			usesValues: () => this.definitions.usesValues(),
			holdsValues: (targetId, listId) => this.definitions.storageOfList(targetId, listId) === "native"
		});
	}
	getInfo() {
		return {
			id: extensionConfig.id,
			name: this.isJapanese() ? "名前付きの値" : this.scratch.translate(block_definitions_default.extensionName),
			color1: "#b5542c",
			color2: "#9c4725",
			color3: "#7f391d",
			docsURI: extensionConfig.docsURI,
			blockIconURI: extensionConfig.blockIconURI,
			blocks: blockDefinitions.flatMap((block) => [
				...block.opcode === "symbolConstant" ? this.buttons(CONSTANT_KIND, "makeConstant", "manageConstants") : [],
				...block.opcode === "symbol" ? ["---", ...this.buttons(SYMBOL_KIND, "makeSymbol", "manageSymbols")] : [],
				...block.opcode === "restoreAtFlag" ? ["---", ...this.stateButtons()] : [],
				...block.opcode === "recordState" ? ["---", ...this.recordButton()] : [],
				...block.opcode === "whenEvent" ? ["---", ...this.eventButton()] : [],
				...SECTION_STARTS.has(block.opcode) ? ["---"] : [],
				...block.opcode === "scope" ? this.scopeInPalette() : [],
				...block.opcode === "defineConstant" ? ["---", ...this.namedConstantLabel()] : [],
				this.toScratchBlock(block)
			]),
			menus: block_definitions_default.menus
		};
	}
	defineConstant() {}
	defineChoices() {}
	declareVariable() {}
	declareList() {}
	holdList() {}
	symbolConstant(args) {
		return this.made.constant(this.text(args.CONSTANT)) ?? "";
	}
	constant(args) {
		return this.definitions.constant(this.text(args.NAME)) ?? "";
	}
	choice(args) {
		const key = this.text(args.CHOICE);
		return this.choiceItems().find((item) => choiceKey(item.name, item.value) === key)?.value ?? "";
	}
	isChoice(args) {
		const value = this.text(args.VALUE).toLowerCase();
		return this.choicesOf(args).some((choice) => choice.toLowerCase() === value);
	}
	choiceAt(args) {
		return this.choicesOf(args)[Math.floor(this.scratch.Cast.toNumber(args.INDEX)) - 1] ?? "";
	}
	choiceCount(args) {
		return this.choicesOf(args).length;
	}
	jsonValue(args) {
		const value = readValue(this.text(args.TEXT));
		return value === void 0 ? "" : value;
	}
	symbol(args) {
		return this.made.valueOf(this.text(args.SYMBOL));
	}
	symbolName(args) {
		return this.made.nameOf(args.VALUE);
	}
	scope(args, util) {
		this.scopes.run(args, util);
	}
	scopeVariable(args, util) {
		return this.scopes.get(this.text(args.NAME), util);
	}
	setScopeVariable(args, util) {
		this.scopes.update(this.text(args.NAME), util, () => args.VALUE);
	}
	changeScopeVariable(args, util) {
		const { toNumber } = this.scratch.Cast;
		this.scopes.update(this.text(args.NAME), util, (value) => toNumber(value) + toNumber(args.VALUE));
	}
	whenEvent(args, util) {
		this.events.receive(this.scratch.Cast.toNumber(args.LIMIT), util);
	}
	eventData(args, util) {
		return this.events.read(this.text(args.PATH), util.thread);
	}
	keepEvent(args, util) {
		this.events.keep(this.text(args.NAME), util);
	}
	sendEvent(args, util) {
		return this.events.send(args.EVENT, this.text(args.DATA), util);
	}
	sendEventAndWait(args, util) {
		return this.events.sendAndWait(args.EVENT, this.text(args.DATA), util);
	}
	addEventHandler(args, util) {
		this.events.addHandler(args.EVENT, this.text(args.NAME), this.text(args.FUNCTION), {
			limit: this.scratch.Cast.toNumber(args.LIMIT),
			once: args.TIMES === "once"
		}, util.target, util.thread);
	}
	removeEventHandler(args, util) {
		this.events.removeHandler(args.EVENT, this.text(args.NAME), util.target, util.thread);
	}
	lastEventError() {
		return this.events.lastError;
	}
	captureState(args) {
		return this.states.capture(this.text(args.WHO));
	}
	restoreState(args) {
		this.states.restore(this.text(args.TEXT));
	}
	restorePrepared(args) {
		this.states.restorePrepared(args.STATE);
	}
	/** The green flag does this. Here it is for a click on the block. */
	restoreAtFlag(args) {
		this.states.restorePrepared(args.STATE);
	}
	recordState(args) {
		this.states.record(this.text(args.WHO), args.STATE);
	}
	isRecorded(args) {
		return this.states.isRecorded(args.STATE);
	}
	didLastState() {
		return this.states.lastWorked;
	}
	lastStateProblem() {
		return this.states.lastProblem;
	}
	/** For the button in the palette. */
	makeState() {
		if (typeof document !== "undefined") openMakeState(this.stateOptions());
	}
	/** For the button in the palette. */
	makeRecord() {
		if (typeof document !== "undefined") openMakeRecord(this.stateOptions());
	}
	/** For the button in the palette. */
	manageStates() {
		if (typeof document !== "undefined") openManageStates(this.stateOptions());
	}
	/** For the button in the palette. */
	chooseTransient() {
		if (typeof document !== "undefined") openTransient(this.stateOptions());
	}
	/** For the button in the palette. */
	makeEvent() {
		this.made.openMake(SYMBOL_KIND, EVENT_USE);
	}
	/** For the button in the palette. */
	makeSymbol() {
		this.made.openMake(SYMBOL_KIND);
	}
	/** For the button in the palette. */
	manageSymbols() {
		this.made.openManage(SYMBOL_KIND);
	}
	/** For the button in the palette. */
	makeConstant() {
		this.made.openMake(CONSTANT_KIND);
	}
	/** For the button in the palette. */
	manageConstants() {
		this.made.openManage(CONSTANT_KIND);
	}
	/** TurboWarp Plus Editor lists these in its Properties panel. */
	getInspectorConstants() {
		return [...this.made.constants().map((constant) => ({
			...constant,
			blockId: ""
		})), ...this.definitions.inspectConstants()];
	}
	/** TurboWarp Plus Editor shows a list as a table with this. Asked often, so the answer is the same object until it changes. */
	getListDeclaration(targetId, listId) {
		return this.definitions.schemaOfList(targetId, listId);
	}
	/** TurboWarp Plus Editor follows this when it edits a list. Undefined when the project does not say. */
	getListStorage(targetId, listId) {
		return this.definitions.storageOfList(targetId, listId);
	}
	storageMenu() {
		return this.isJapanese() ? [{
			text: "値のまま",
			value: "native"
		}, {
			text: "JSONの文字列で",
			value: "json-text"
		}] : [{
			text: this.scratch.translate("values"),
			value: "native"
		}, {
			text: this.scratch.translate("JSON text"),
			value: "json-text"
		}];
	}
	constantMenu() {
		return this.menu(this.definitions.constantNames().map((name) => ({
			text: name,
			value: name
		})));
	}
	choiceSetMenu() {
		return this.menu(this.definitions.choiceNames().map((name) => ({
			text: name,
			value: name
		})));
	}
	choiceMenu() {
		return this.menu(this.choiceItems().map(({ name, value }) => ({
			text: this.isJapanese() ? `${name}：${value}` : choiceKey(name, value),
			value: choiceKey(name, value)
		})));
	}
	symbolMenu() {
		return this.menu(this.made.menu(SYMBOL_KIND));
	}
	eventMenu() {
		return this.menu(this.made.menu(SYMBOL_KIND, EVENT_USE));
	}
	eventTimesMenu() {
		return this.isJapanese() ? [{
			text: "毎回",
			value: "always"
		}, {
			text: "一度だけ",
			value: "once"
		}] : [{
			text: this.scratch.translate("each time"),
			value: "always"
		}, {
			text: this.scratch.translate("once"),
			value: "once"
		}];
	}
	stateMenu() {
		return this.menu(this.stateItems());
	}
	/** Records end with the green flag, so its block has only what is in the project. */
	preparedMenu() {
		const ids = new Set(this.states.recordNames().map(({ id }) => id));
		return this.menu(this.stateItems().filter(({ value }) => !ids.has(readMenuValue(value)?.id ?? "")));
	}
	recordMenu() {
		return this.menu(this.stateItems(RECORD_USE));
	}
	whoMenu() {
		return whoItems(this.states, stateTexts(this.isJapanese()));
	}
	/** The editor fills the menu from the scopes around each block. */
	scopeVariableMenu() {
		return [{
			text: "x",
			value: "x"
		}];
	}
	symbolConstantMenu() {
		return this.menu(this.made.menu(CONSTANT_KIND));
	}
	buttons(kind, makeFunc, manageFunc) {
		const { BUTTON } = this.scratch.BlockType;
		if (!BUTTON) return [];
		const { make, manage } = this.made.buttonTexts(kind);
		return [{
			blockType: BUTTON,
			text: make,
			func: makeFunc
		}, {
			blockType: BUTTON,
			text: manage,
			func: manageFunc
		}];
	}
	stateItems(use) {
		const { store } = this.made;
		const texts = stateTexts(this.isJapanese());
		const id = this.scratch.vm?.editingTarget?.id ?? store.stageId();
		return id === void 0 ? [] : menuItems(store, id, STATE_KIND, use, {
			stage: "",
			onlyThisSprite: "",
			missing: texts.missing,
			missingGroup: texts.missingGroup,
			within: (_owner, name) => name
		});
	}
	stateOptions() {
		return {
			document,
			texts: stateTexts(this.isJapanese()),
			states: this.states,
			store: this.made.store
		};
	}
	/** The marks are on variables, which do not show them, so the palette tells which there are. */
	stateButtons() {
		const { BUTTON, LABEL } = this.scratch.BlockType;
		const { make, manage, transient, marked } = stateTexts(this.isJapanese());
		const names = this.states.transientNames();
		return BUTTON ? [
			{
				blockType: BUTTON,
				text: make,
				func: "makeState"
			},
			{
				blockType: BUTTON,
				text: manage,
				func: "manageStates"
			},
			{
				blockType: BUTTON,
				text: transient,
				func: "chooseTransient"
			},
			...LABEL && names.length ? [{
				blockType: LABEL,
				text: marked(names)
			}] : []
		] : [];
	}
	recordButton() {
		const { BUTTON } = this.scratch.BlockType;
		return BUTTON ? [{
			blockType: BUTTON,
			text: stateTexts(this.isJapanese()).makeRecord,
			func: "makeRecord"
		}] : [];
	}
	eventButton() {
		const { BUTTON } = this.scratch.BlockType;
		return BUTTON ? [{
			blockType: BUTTON,
			text: this.isJapanese() ? "イベントを作る" : this.scratch.translate("Make an Event"),
			func: "makeEvent"
		}] : [];
	}
	/** The block needs its first variable, which only XML can give it. */
	scopeInPalette() {
		const { XML } = this.scratch.BlockType;
		return XML ? [{
			blockType: XML,
			xml: scopeXml(this.opcodeOf("scope"))
		}] : [];
	}
	/** Tells when a named constant is the right one. The other kind is safer, and comes first. */
	namedConstantLabel() {
		const { LABEL } = this.scratch.BlockType;
		return LABEL ? [{
			blockType: LABEL,
			text: this.isJapanese() ? "名前付き定数（関数などを入れるときだけ）" : this.scratch.translate("Named constants (only for functions and the like)")
		}] : [];
	}
	choiceItems() {
		return this.definitions.choiceNames().flatMap((name) => (this.definitions.choices(name) ?? []).map((value) => ({
			name,
			value
		})));
	}
	choicesOf(args) {
		return this.definitions.choices(this.text(args.CHOICES)) ?? [];
	}
	/** A menu must have an item, so one without definitions says so. */
	menu(items) {
		return items.length ? items : [{
			text: this.isJapanese() ? "（定義がありません）" : this.scratch.translate("(nothing defined)"),
			value: ""
		}];
	}
	text(value) {
		return this.scratch.Cast.toString(value);
	}
	isJapanese() {
		return isJapanese(this.scratch);
	}
	toScratchBlock(block) {
		const japanese = this.isJapanese();
		return {
			opcode: block.opcode,
			blockType: this.scratch.BlockType[block.blockType],
			text: (japanese ? japaneseLabels[block.opcode] : void 0) ?? this.scratch.translate(block.text),
			...block.blockType === "REPORTER" ? { disableMonitor: true } : {},
			...block.opcode === "scopeVariable" ? { allowDropAnywhere: true } : {},
			...block.opcode === "scope" ? {
				branchIconURI: "",
				hideFromPalette: this.scratch.BlockType.XML !== void 0
			} : {},
			...block.opcode === "restoreAtFlag" ? { isTerminal: true } : block.opcode === "whenCloneRestored" ? { isEdgeActivated: false } : {},
			...block.opcode === "whenEvent" ? {
				branchIconURI: "",
				isTerminal: true,
				...this.shapesReceivers ? { extensions: [RECEIVER_SHAPE] } : {}
			} : {},
			arguments: Object.fromEntries(Object.entries(block.arguments).map(([name, argument]) => {
				const defaultValue = (japanese ? japaneseDefaults[block.opcode]?.[name] : void 0) ?? (argument.menu === "states" ? this.stateItems()[0]?.value : argument.menu === "preparedStates" ? this.preparedMenu()[0]?.value : argument.menu === "records" ? this.recordMenu()[0]?.value : argument.menu === "events" || argument.menu === "eventNames" ? this.made.paletteValue("symbol", "event") : argument.menu === "symbols" ? this.made.paletteValue("symbol") : argument.menu === "symbolConstants" ? this.made.paletteValue("constant") : argument.defaultValue);
				return [name, {
					type: this.scratch.ArgumentType[argument.type],
					...argument.menu === void 0 ? {} : { menu: argument.menu },
					...defaultValue === void 0 ? {} : { defaultValue }
				}];
			}))
		};
	}
};
moduleMetadata(extensionConfig);
/** The caller owns initialization order and registration; this function does not register. */
function createExtension(scratch) {
	return new NamedValuesExtension(scratch);
}
// src/index.ts
requireUnsandboxed(Scratch, extensionConfig);
Scratch.extensions.register(createExtension(Scratch));

})(Scratch);
