/** The texts of the dialogs and menus of one kind of definition. */
export interface DefinitionTexts {
  make: string;
  manage: string;
  makeTitle(where: string): string;
  name: string;
  value: string;
  valueIs(value: string): string;
  use: string;
  general: string;
  event: string;
  scope: string;
  everySprite: string;
  onlyThisSprite: string;
  stageScope: string;
  scopeOf(scope: string): string;
  scopeFixed: string;
  savedOnlyInUse: string;
  ok: string;
  cancel: string;
  close: string;
  empty: string;
  taken(name: string): string;
  stage: string;
  within(owner: string, name: string): string;
  none: string;
  uses(count: number): string;
  change: string;
  changeTitle(name: string): string;
  remove: string;
  removeTitle(name: string): string;
  removeInUse(count: number): string;
  removeUnused: string;
  missing(name: string): string;
  missingGroup: string;
  missingNote: string;
  restore: string;
}

const english = (noun: string, change: string, plural = `${noun}s`): DefinitionTexts => ({
  make: `Make a ${noun}`,
  manage: `Manage ${plural}`,
  makeTitle: (where) => `New ${noun} in ${where}`,
  name: 'Name',
  value: 'Value',
  valueIs: (value) => `Value: ${value}`,
  use: 'Use',
  general: 'General',
  event: 'Event',
  scope: 'Scope',
  everySprite: 'For all sprites',
  onlyThisSprite: 'For this sprite only',
  stageScope: `A ${noun.toLowerCase()} of the stage is for all sprites.`,
  scopeOf: (scope) => `Scope: ${scope}`,
  scopeFixed: 'The scope cannot be changed later.',
  savedOnlyInUse: `${plural} are saved only while the project has a block of this extension.`,
  ok: 'OK',
  cancel: 'Cancel',
  close: 'Close',
  empty: 'Enter a name.',
  taken: (name) => `"${name}" is already defined here.`,
  stage: 'Stage',
  within: (owner, name) => `${owner}: ${name}`,
  none: `There are no ${plural.toLowerCase()} yet.`,
  uses: (count) => count === 1 ? 'used by 1 block' : `used by ${count} blocks`,
  change,
  changeTitle: (name) => `${change} "${name}"`,
  remove: 'Delete',
  removeTitle: (name) => `Delete "${name}"?`,
  removeInUse: (count) => `${count === 1 ? '1 block uses' : `${count} blocks use`} this ${noun.toLowerCase()}. They stay, without a definition.`,
  removeUnused: `No block uses this ${noun.toLowerCase()}.`,
  missing: (name) => `⚠ ${name} (not defined)`,
  missingGroup: 'Not defined',
  missingNote: `Blocks use these ${plural.toLowerCase()}, but they were deleted, or the sprite that defined them was.`,
  restore: 'Define on the stage'
});

const japanese = (noun: string, change: string): DefinitionTexts => ({
  make: `${noun}を作る`,
  manage: `${noun}を管理`,
  makeTitle: (where) => `新しい${noun}（${where}）`,
  name: '名前',
  value: '値',
  valueIs: (value) => `値：${value}`,
  use: '用途',
  general: '一般',
  event: 'イベント',
  scope: '範囲',
  everySprite: 'すべて',
  onlyThisSprite: 'このスプライトのみ',
  stageScope: `ステージの${noun}の範囲は、いつも「すべて」です。`,
  scopeOf: (scope) => `範囲：${scope}`,
  scopeFixed: '範囲は、あとから変えられません。',
  savedOnlyInUse: `${noun}が保存されるのは、この拡張機能のブロックがプロジェクトにある間だけです。`,
  ok: 'OK',
  cancel: 'キャンセル',
  close: '閉じる',
  empty: '名前を入れてください。',
  taken: (name) => `「${name}」は、ここにもう定義されています。`,
  stage: 'ステージ',
  within: (owner, name) => `${owner}：${name}`,
  none: `${noun}はまだありません。`,
  uses: (count) => `${count}個のブロックで使用`,
  change: `${change}を変える`,
  changeTitle: (name) => `「${name}」の${change}を変える`,
  remove: '削除',
  removeTitle: (name) => `「${name}」を削除しますか？`,
  removeInUse: (count) => `${count}個のブロックがこの${noun}を使っています。ブロックは、定義がないまま残ります。`,
  removeUnused: `この${noun}を使っているブロックはありません。`,
  missing: (name) => `⚠ ${name}（定義なし）`,
  missingGroup: '定義なし',
  missingNote: `ブロックで使われていますが、${noun}か、それを定義したスプライトが削除されています。`,
  restore: 'ステージに定義する'
});

export const symbolTexts = (inJapanese: boolean): DefinitionTexts =>
  inJapanese ? japanese('シンボル', '名前') : english('Symbol', 'Rename');
export const constantTexts = (inJapanese: boolean): DefinitionTexts =>
  inJapanese ? japanese('定数', '名前と値') : english('Constant', 'Change');
