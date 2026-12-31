export interface InitialValueTexts {
  title: string;
  explain: string;
  everySprite: string;
  onlySprite(name: string): string;
  noVariables: string;
  cloud: string;
  list: string;
  emptyList: string;
  valueOf(name: string): string;
  current: string;
  useCurrent: string;
  notText: string;
  ok: string;
  cancel: string;
  /** In the menus of blocks. */
  edit: string;
  editOf(name: string): string;
  /** On the block. */
  pair(name: string, value: string): string;
  items(count: number): string;
  noItems: string;
  noText: string;
  and: string;
  more(count: number): string;
  none: string;
}

export const initialValueTexts = (inJapanese: boolean): InitialValueTexts => inJapanese ? {
  title: '変数の初期値',
  explain: '印を付けた変数は、緑の旗が押されるたびに、どのスクリプトよりも先に初期値に戻ります。印のない変数は、前の値が残ります。',
  everySprite: 'すべてのスプライト用',
  onlySprite: (name) => `「${name}」だけ`,
  noVariables: '変数もリストもありません。',
  cloud: 'クラウド変数は、ほかの人と共有する値なので、ここには出ません。',
  list: 'リスト・1行に1項目',
  emptyList: '（空のリスト）',
  valueOf: (name) => `${name}の初期値`,
  current: 'いまの値',
  useCurrent: 'いまの中身を初期値にする',
  notText: 'ここでは書き換えられない値です。「いまの値」で変えます。',
  ok: 'OK',
  cancel: 'キャンセル',
  edit: '初期値を変える…',
  editOf: (name) => `「${name}」の初期値…`,
  pair: (name, value) => `${name}＝${value}`,
  items: (count) => `${count}項目`,
  noItems: '空',
  noText: '（空）',
  and: '、',
  more: (count) => `ほか${count}つ`,
  none: '（変数がありません）'
} : {
  title: 'Initial values of variables',
  explain: 'Each time the green flag is clicked, the variables you tick go back to their initial value before any script starts. The others keep what they had.',
  everySprite: 'For all sprites',
  onlySprite: (name) => `Only for "${name}"`,
  noVariables: 'There are no variables or lists.',
  cloud: 'Cloud variables are not here, because their values are shared with other people.',
  list: 'list, one item on each line',
  emptyList: '(empty list)',
  valueOf: (name) => `Initial value of ${name}`,
  current: 'Current value',
  useCurrent: 'Take what it has now as the initial value',
  notText: 'This value cannot be edited here. Change it with "Current value".',
  ok: 'OK',
  cancel: 'Cancel',
  edit: 'Change initial values…',
  editOf: (name) => `Initial value of "${name}"…`,
  pair: (name, value) => `${name} = ${value}`,
  items: (count) => count === 1 ? '1 item' : `${count} items`,
  noItems: 'empty',
  noText: '(empty)',
  and: ', ',
  more: (count) => `${count} more`,
  none: '(no variables)'
};
