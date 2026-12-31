/** The texts of the dialogs and menus of symbols. */
export interface SymbolTexts {
  make: string;
  manage: string;
  makeTitle(where: string): string;
  name: string;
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
  rename: string;
  renameTitle(name: string): string;
  remove: string;
  removeTitle(name: string): string;
  removeInUse(count: number): string;
  removeUnused: string;
  missing(name: string): string;
  missingGroup: string;
  missingNote: string;
  restore: string;
}

const english: SymbolTexts = {
  make: 'Make a Symbol',
  manage: 'Manage Symbols',
  makeTitle: (where) => `New Symbol in ${where}`,
  name: 'Name',
  use: 'Use',
  general: 'General',
  event: 'Event',
  scope: 'Scope',
  everySprite: 'For all sprites',
  onlyThisSprite: 'For this sprite only',
  stageScope: 'A symbol of the stage is for all sprites.',
  scopeOf: (scope) => `Scope: ${scope}`,
  scopeFixed: 'The scope cannot be changed later.',
  savedOnlyInUse: 'Symbols are saved only while the project has a block of this extension.',
  ok: 'OK',
  cancel: 'Cancel',
  close: 'Close',
  empty: 'Enter a name.',
  taken: (name) => `"${name}" is already defined here.`,
  stage: 'Stage',
  within: (owner, name) => `${owner}: ${name}`,
  none: 'There are no symbols yet.',
  uses: (count) => count === 1 ? 'used by 1 block' : `used by ${count} blocks`,
  rename: 'Rename',
  renameTitle: (name) => `Rename "${name}"`,
  remove: 'Delete',
  removeTitle: (name) => `Delete "${name}"?`,
  removeInUse: (count) => `${count === 1 ? '1 block uses' : `${count} blocks use`} this symbol. They stay, without a definition.`,
  removeUnused: 'No block uses this symbol.',
  missing: (name) => `⚠ ${name} (not defined)`,
  missingGroup: 'Not defined',
  missingNote: 'Blocks use these symbols, but they were deleted, or the sprite that defined them was.',
  restore: 'Define on the stage'
};

const japanese: SymbolTexts = {
  make: 'シンボルを作る',
  manage: 'シンボルを管理',
  makeTitle: (where) => `新しいシンボル（${where}）`,
  name: '名前',
  use: '用途',
  general: '一般',
  event: 'イベント',
  scope: '範囲',
  everySprite: 'すべて',
  onlyThisSprite: 'このスプライトのみ',
  stageScope: 'ステージのシンボルの範囲は、いつも「すべて」です。',
  scopeOf: (scope) => `範囲：${scope}`,
  scopeFixed: '範囲は、あとから変えられません。',
  savedOnlyInUse: 'シンボルが保存されるのは、この拡張機能のブロックがプロジェクトにある間だけです。',
  ok: 'OK',
  cancel: 'キャンセル',
  close: '閉じる',
  empty: '名前を入れてください。',
  taken: (name) => `「${name}」は、ここにもう定義されています。`,
  stage: 'ステージ',
  within: (owner, name) => `${owner}：${name}`,
  none: 'シンボルはまだありません。',
  uses: (count) => `${count}個のブロックで使用`,
  rename: '名前を変える',
  renameTitle: (name) => `「${name}」の名前を変える`,
  remove: '削除',
  removeTitle: (name) => `「${name}」を削除しますか？`,
  removeInUse: (count) => `${count}個のブロックがこのシンボルを使っています。ブロックは、定義がないまま残ります。`,
  removeUnused: 'このシンボルを使っているブロックはありません。',
  missing: (name) => `⚠ ${name}（定義なし）`,
  missingGroup: '定義なし',
  missingNote: 'ブロックで使われていますが、シンボルか、それを定義したスプライトが削除されています。',
  restore: 'ステージに定義する'
};

export const symbolTexts = (inJapanese: boolean): SymbolTexts => inJapanese ? japanese : english;
