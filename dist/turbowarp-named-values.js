// Name: TurboWarp-Named-Values
// ID: kubohiroyanamedvalues
// Description: Named constants and named sets of choices (enums) for scripts and variables.
// By: Hiroya Kubo
// License: MPL-2.0

(function (Scratch) {
  'use strict';

// src/config.ts
var extensionConfig = Object.freeze({
	id: "kubohiroyanamedvalues",
	slug: "turbowarp-named-values",
	name: "TurboWarp-Named-Values",
	description: "Named constants and named sets of choices (enums) for scripts and variables.",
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
			"opcode": "defineConstant",
			"blockType": "COMMAND",
			"text": "define constant [NAME] as [VALUE]",
			"description": "Gives one value a name. The definition is read, not run: it holds for the whole project, wherever the block is placed. NAME is typed text. VALUE is typed text, another constant, or the `function` block of Named Functions.",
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
			"opcode": "constant",
			"blockType": "REPORTER",
			"text": "constant [NAME]",
			"description": "Returns the value of a constant, or empty text when it has no definition.",
			"arguments": { "NAME": {
				"type": "STRING",
				"menu": "constants"
			} }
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
function readDefinitions(runtime, opcodeOf) {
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
	defineConstant: "定数 [NAME] = [VALUE]",
	defineChoices: "選択肢 [NAME] = [TEXT] を [SEPARATOR] で区切る",
	declareVariable: "[VARIABLE] の値は [CHOICES] から選ぶ",
	declareList: "[LIST] の各項目は Schema [SCHEMA] に従う",
	holdList: "[LIST] の項目を [STORAGE] 持つ",
	constant: "定数 [NAME]",
	choice: "[CHOICE]",
	isChoice: "[VALUE] は [CHOICES] のどれか",
	choiceAt: "[CHOICES] の [INDEX] 番目",
	choiceCount: "[CHOICES] の個数",
	jsonValue: "JSON [TEXT] の値"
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
	isChoice: { VALUE: "北" }
};
// src/extension.ts
var blockDefinitions = block_definitions_default.blocks;
/** One choice as the block saves it, the same in every language. */
var choiceKey = (name, value) => `${name}: ${value}`;
var NamedValuesExtension = class {
	constructor(scratch) {
		this.scratch = scratch;
		const runtime = scratch.vm?.runtime;
		if (!runtime) throw new Error(`${extensionConfig.name} needs the TurboWarp VM.`);
		Object.assign(runtime, { [`ext_${extensionConfig.id}`]: this });
		this.definitions = readDefinitions(runtime, (opcode) => scratch.extensions.projectOpcode?.(opcode) ?? `${extensionConfig.id}_${opcode}`);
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
			blocks: blockDefinitions.flatMap((block) => block.opcode === "constant" ? ["---", this.toScratchBlock(block)] : [this.toScratchBlock(block)]),
			menus: block_definitions_default.menus
		};
	}
	defineConstant() {}
	defineChoices() {}
	declareVariable() {}
	declareList() {}
	holdList() {}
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
	/** TurboWarp Plus Editor lists these in its Properties panel. */
	getInspectorConstants() {
		return this.definitions.inspectConstants();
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
		return /^ja(?:-|$)/i.test(this.scratch.translate.language ?? "");
	}
	toScratchBlock(block) {
		const japanese = this.isJapanese();
		return {
			opcode: block.opcode,
			blockType: this.scratch.BlockType[block.blockType],
			text: (japanese ? japaneseLabels[block.opcode] : void 0) ?? this.scratch.translate(block.text),
			...block.blockType === "REPORTER" ? { disableMonitor: true } : {},
			arguments: Object.fromEntries(Object.entries(block.arguments).map(([name, argument]) => {
				const defaultValue = (japanese ? japaneseDefaults[block.opcode]?.[name] : void 0) ?? argument.defaultValue;
				return [name, {
					type: this.scratch.ArgumentType[argument.type],
					...argument.menu === void 0 ? {} : { menu: argument.menu },
					...defaultValue === void 0 ? {} : { defaultValue }
				}];
			}))
		};
	}
};
Object.freeze({
	formatVersion: 1,
	id: extensionConfig.id,
	unsandboxed: extensionConfig.unsandboxed ? "required" : "not-needed"
});
/** The caller owns initialization order and registration; this function does not register. */
function createExtension(scratch) {
	return new NamedValuesExtension(scratch);
}
// src/index.ts
if (extensionConfig.unsandboxed && !Scratch.extensions.unsandboxed) throw new Error(`${extensionConfig.name} must run unsandboxed.`);
Scratch.extensions.register(createExtension(Scratch));

})(Scratch);
